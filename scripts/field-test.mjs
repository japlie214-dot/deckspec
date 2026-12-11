#!/usr/bin/env node
// Field test: a fresh, headless Claude Code agent with this repo's deckspec plugin makes a deck from a real Wikipedia
// article, the way a user would ask. The agent is not told it is being tested on deckspec. Afterwards the deck is
// rendered for judging (see evals/field/RUBRIC.md) and the agent's tool calls and its own feedback are kept.
//
//   node scripts/field-test.mjs L1-science-cafe [--model haiku] [--effort medium] [--out DIR]
//
// Isolation: runs in a new folder outside the repo; the installed deckspec plugin is switched off for the run so
// only this checkout loads; memb gets a temporary data folder; nothing is published (artifact tools are disallowed).
import { spawn } from "node:child_process";
import { cpSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const levelId = args[0];
const model = opt("--model", "haiku");
const effort = opt("--effort", "medium");
const levels = JSON.parse(readFileSync(join(root, "evals", "field", "levels.json"), "utf8")).levels;
const level = levels.find((l) => l.id === levelId);
if (!level) { console.error(`Unknown level. Levels: ${levels.map((l) => l.id).join(", ")}`); process.exit(2); }

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const runDir = resolve(opt("--out", join(tmpdir(), "deckspec-field")), `${level.id}-${model}-${stamp}`);
const work = join(runDir, "work");
mkdirSync(work, { recursive: true });

// 1. The source: the article's plain text, from Wikipedia's API.
async function article(title) {
  const u = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&explaintext=1&redirects=1&format=json&titles=${encodeURIComponent(title)}`;
  const r = await fetch(u, { headers: { "user-agent": "deckspec-field-test/0.7 (local test harness)" } });
  const page = Object.values((await r.json()).query.pages)[0];
  if (!page.extract) throw new Error(`No article text for ${title}`);
  return `# ${page.title}\n\nSource: ${page.fullurl} (Wikipedia, CC BY-SA 4.0), retrieved ${new Date().toISOString().slice(0, 10)}\n\n${page.extract}\n`;
}
writeFileSync(join(work, "article.md"), await article(level.article));
const fixtures = join(root, "evals", "field", "fixtures", level.id);
if (existsSync(fixtures)) cpSync(fixtures, work, { recursive: true });

// 2. The agent.
const prompt = `${level.brief}

When you are done, also write FEEDBACK.md in this folder: frank notes on the tools, skills and plugins you used for this, what helped, what confused you or cost you time, and what you wished they did.`;
writeFileSync(join(runDir, "prompt.md"), prompt);
const membData = mkdtempSync(join(tmpdir(), "deckspec-field-memb-"));
const claudeArgs = [
  "-p", prompt, "--model", model, "--effort", effort,
  "--plugin-dir", root,
  "--settings", JSON.stringify({ enabledPlugins: { "deckspec@deckspec-plugins": false } }),
  "--output-format", "stream-json", "--verbose", "--no-session-persistence",
  "--permission-mode", "acceptEdits",
  "--allowedTools", "Bash", "PowerShell", "Read", "Write", "Edit", "Glob", "Grep", "Skill", "ToolSearch", "WebFetch", "WebSearch", "mcp__plugin_deckspec_deckspec",
  "--disallowedTools", "mcp__claude-artifacts", "mcp__plugin_kanban-board_kanban", "mcp__browser-use", "mcp__claude_ai_Claude_Docs", "mcp__powerpoint",
];
const started = Date.now();
const log = createWriteStream(join(runDir, "transcript.jsonl"));
const child = spawn(process.env.CLAUDE_BIN || "claude", claudeArgs, {
  cwd: work,
  env: { ...process.env, MEMB_DATA_DIR: membData, DECKSPEC_MEMB: "off", DECKSPEC_WEB: "off", CLAUDE_PROJECT_DIR: work },
  stdio: ["ignore", "pipe", "pipe"],
});
child.stdout.pipe(log);
let stderr = "";
child.stderr.on("data", (d) => { stderr += d; });
const limitMin = Number(opt("--minutes", 40));
const timer = setTimeout(() => { stderr += `\n[field-test] killed after ${limitMin} minutes`; child.kill(); }, limitMin * 60000);
const code = await new Promise((ok) => child.on("close", ok));
clearTimeout(timer);
await new Promise((ok) => log.end(ok));
writeFileSync(join(runDir, "stderr.txt"), stderr);

// 3. What it did: every tool call in order, the final message, cost and time.
const events = readFileSync(join(runDir, "transcript.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const calls = [];
let final = null;
for (const ev of events) {
  if (ev.type === "assistant") for (const c of ev.message?.content || []) if (c.type === "tool_use") {
    const a = c.input || {};
    const brief = a.command || a.q || a.id || a.file_path || a.skill || a.pattern || a.url || a.topic || "";
    calls.push(`${c.name}${brief ? `: ${String(brief).replace(/\s+/g, " ").slice(0, 160)}` : ""}${a.format ? ` (${a.format})` : ""}`);
  }
  if (ev.type === "result") final = ev;
}
const outputs = readdirSync(work).filter((f) => f !== "article.md");
const summary = {
  level: level.id, model, effort, exit: code, minutes: Math.round((Date.now() - started) / 600) / 100,
  cost_usd: final?.total_cost_usd ?? null, turns: final?.num_turns ?? null, result: final?.result?.slice(0, 2000) ?? null,
  deckspec_calls: calls.filter((c) => c.includes("deckspec")), tool_calls: calls, outputs, run: runDir,
};
writeFileSync(join(runDir, "summary.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ ...summary, tool_calls: `${calls.length} calls (see summary.json)` }, null, 2));

#!/usr/bin/env node
// deckspec MCP server. One process, two doors:
//   stdio  : Claude Code / Cowork start it from the plugin's .mcp.json
//   HTTP   : http://127.0.0.1:47291 serves the web app and the same tools at POST /mcp (MCP over HTTP, JSON responses)
// Usage: node server/deckspec.mjs            (stdio + web app)
//        node server/deckspec.mjs --web      (web app only, for using deckspec in a browser)
//        options: --port N, --no-web, --project DIR
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { Engine } from "./engine.mjs";
import { loadLibrary } from "./library.mjs";
import { Memb } from "./memb.mjs";
import { PptMcp } from "./pptmcp.mjs";
import { callTool, toolDefinitions } from "./tools.mjs";
import { validateArgs } from "./validate.mjs";

const VERSION = "0.10.1";
const here = dirname(fileURLToPath(import.meta.url));
const pluginRoot = resolve(here, "..");
const skillRoot = join(pluginRoot, "skills", "deckspec");
const builtInLibrary = join(skillRoot, "library");
const appRoot = join(pluginRoot, "app");

const argv = process.argv.slice(2);
const opt = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const webOnly = argv.includes("--web");
const noWeb = argv.includes("--no-web") || process.env.DECKSPEC_WEB === "off";
const port = Number(opt("--port", process.env.DECKSPEC_PORT || 47291));
const projectDir = resolve(opt("--project", process.env.DECKSPEC_PROJECT_DIR || process.env.CLAUDE_PROJECT_DIR || process.cwd()));
const projectLibrary = join(projectDir, ".deckspec", "library");
const stateDir = process.env.CLAUDE_PLUGIN_DATA || join(homedir(), ".deckspec");
const log = (...a) => process.stderr.write(`[deckspec] ${a.join(" ")}\n`);

/* ---------- engine ---------- */
let webUrl = null;
const ctx = {
  skillRoot, projectLibrary, projectDir,
  get baseUrl() { return webUrl || `http://127.0.0.1:${port}`; },
  engine: null,
  memb: new Memb({ stateDir }),
  pptMcp: new PptMcp({ pluginRoot }),
  reload() {
    const items = [...loadLibrary(builtInLibrary, "built-in"), ...loadLibrary(projectLibrary, "project")];
    this.engine = new Engine(items);
    if (this.memb.status === "connected") this.memb.syncing = this.memb.sync(items.filter((i) => !i.error)).catch((e) => log("memb sync:", e.message));
    return items;
  },
  status() {
    const e = this.engine;
    return {
      deckspec: VERSION,
      engine: this.memb.status === "connected" ? "memb vector search (meaning) + SQLite FTS5 (keywords)" : "SQLite FTS5 (keywords); memb adds meaning when installed",
      inspirations: e.items.length,
      libraries: { "built-in": builtInLibrary, project: existsSync(projectLibrary) ? projectLibrary : `${projectLibrary} (none yet)` },
      broken: e.errors.map((x) => ({ id: x.id, source: x.source, error: x.error })),
      memb: { status: this.memb.status, why: this.memb.why || undefined, pocket: this.memb.status === "connected" ? "deckspec" : undefined, server: this.memb.serverInfo, mapped: Object.keys(this.memb.nodes || {}).length },
      ppt_mcp: this.pptMcp.get(),
      web_app: webUrl || (noWeb ? "off" : "not running (port busy or failed)"),
    };
  },
};
const items = ctx.reload();
ctx.memb.start(items.filter((i) => !i.error)).then(() => log("memb:", ctx.memb.status, ctx.memb.why || ""));

/* ---------- JSON-RPC / MCP ---------- */
const PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const INSTRUCTIONS = "deckspec makes any deck quicker to build and better designed. Before building slides in any format, call inspiration_search with the deck in plain words (or, when the user names an Inspiration, as in 'use Civic', go straight to inspiration_get with that name): it returns the curated sample deck that fits, with a ready, editable template (template_copy: a .pptx for PowerPoint or a /slides project) and the design lessons behind it. Adapting a template is less work than building from scratch. Then inspiration_get the chosen one, template_copy it, and replace its content with the user's storyline, keeping its look. With a user brand guide, pass the brand to template_copy and the template comes out in the brand's colours and fonts. deckspec_guide workflow has the full steps.";

// Claude Code shows an agent only structuredContent (and images) when a reply has it, and drops the words, which are
// where the advice is. So the words are the reply, and the same data rides in _meta for the web app and scripts.
function spoken({ structuredContent, ...result }) {
  return structuredContent === undefined ? result : { ...result, _meta: { "deckspec/data": structuredContent } };
}

async function handle(msg) {
  const { id, method, params } = msg;
  const reply = (result) => (id === undefined ? null : { jsonrpc: "2.0", id, result });
  const fail = (code, message) => (id === undefined ? null : { jsonrpc: "2.0", id, error: { code, message } });
  try {
    switch (method) {
      case "initialize":
        return reply({
          protocolVersion: PROTOCOLS.includes(params?.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "deckspec", title: "deckspec", version: VERSION },
          instructions: INSTRUCTIONS,
        });
      case "notifications/initialized": case "notifications/cancelled": return null;
      case "ping": return reply({});
      case "tools/list": return reply({ tools: toolDefinitions(ctx) });
      case "tools/call": {
        const tool = toolDefinitions(ctx).find((t) => t.name === params?.name);
        if (!tool) return reply({ content: [{ type: "text", text: `Unknown tool ${params?.name}.` }], isError: true });
        const problems = validateArgs(tool.inputSchema, params.arguments);
        if (problems.length) {
          const message = `Invalid arguments for ${tool.name}: ${problems.join("; ")}.`;
          return reply({ content: [{ type: "text", text: message }], isError: true });
        }
        return reply(spoken(await callTool(tool.name, params.arguments, ctx)));
      }
      default: return fail(-32601, `Method not found: ${method}`);
    }
  } catch (e) {
    log("error in", method, e.stack || e.message);
    return method === "tools/call" ? reply({ content: [{ type: "text", text: JSON.stringify({ error: e.message }) }], isError: true }) : fail(-32603, e.message);
  }
}

/* ---------- stdio ---------- */
if (!webOnly) {
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buf += chunk;
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n"); continue; }
      Promise.all([].concat(msg).map(handle)).then((outs) => {
        const res = outs.filter(Boolean);
        if (res.length) process.stdout.write(JSON.stringify(Array.isArray(msg) ? res : res[0]) + "\n");
      });
    }
  });
  process.stdin.on("end", () => { ctx.memb.close(); process.exit(0); });
}

/* ---------- HTTP: web app + /mcp ---------- */
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml", ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation" };
function sendFile(res, root, rel) {
  const full = normalize(join(root, rel));
  if (!full.startsWith(normalize(root) + sep) && full !== normalize(root)) { res.writeHead(403).end(); return; }
  if (!existsSync(full) || !statSync(full).isFile()) { res.writeHead(404, { "content-type": "text/plain" }).end("Not found"); return; }
  res.writeHead(200, { "content-type": TYPES[extname(full).toLowerCase()] || "application/octet-stream", "cache-control": "no-cache" });
  res.end(readFileSync(full));
}
function localOnly(req) { // guard against DNS rebinding and cross-site calls: only this machine's own pages
  const host = (req.headers.host || "").split(":")[0];
  if (!["127.0.0.1", "localhost"].includes(host)) return false;
  const origin = req.headers.origin;
  return !origin || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
}
if (!noWeb) {
  const server = createServer(async (req, res) => {
    if (!localOnly(req)) { res.writeHead(403).end("deckspec only serves this machine"); return; }
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname === "/mcp") {
      if (req.method !== "POST") { res.writeHead(405, { allow: "POST" }).end(); return; }
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) { body += chunk; if (body.length > 1e6) { res.writeHead(413).end(); return; } }
      let msg;
      try { msg = JSON.parse(body); } catch { res.writeHead(400, { "content-type": "application/json" }).end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })); return; }
      const outs = (await Promise.all([].concat(msg).map(handle))).filter(Boolean);
      if (!outs.length) { res.writeHead(202).end(); return; }
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(Array.isArray(msg) ? outs : outs[0]));
      return;
    }
    const lib = url.pathname.match(/^\/library\/(built-in|project)\/(.+)$/);
    if (lib) return sendFile(res, join(lib[1] === "built-in" ? builtInLibrary : projectLibrary, "inspirations"), decodeURIComponent(lib[2]));
    return sendFile(res, appRoot, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1)));
  });
  server.on("error", (e) => {
    if (e.code === "EADDRINUSE") log(`port ${port} is busy; another deckspec is probably serving the web app there`);
    else log("web app error:", e.message);
    if (webOnly) process.exit(1);
  });
  server.listen(port, "127.0.0.1", () => { webUrl = `http://127.0.0.1:${port}`; log(`web app at ${webUrl}`); });
}

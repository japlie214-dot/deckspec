// deckspec wraps memb: when the memb plugin is installed, deckspec starts memb's own MCP server as a child
// process and keeps a "deckspec" pocket in it. The pocket maps the library (one node per Inspiration) and
// lets deckspec search it by meaning. The agent only ever calls deckspec.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

const POCKET = "deckspec";
const FORM_INSPIRATION = "deckspec-inspiration";

/** Finds memb's executable: DECKSPEC_MEMB_EXE, else the installed memb plugin in Claude Code's plugin registry. */
export function findMemb() {
  if (process.env.DECKSPEC_MEMB === "off") return { exe: null, why: "switched off with DECKSPEC_MEMB=off" };
  if (process.env.DECKSPEC_MEMB_EXE) return existsSync(process.env.DECKSPEC_MEMB_EXE) ? { exe: process.env.DECKSPEC_MEMB_EXE } : { exe: null, why: `DECKSPEC_MEMB_EXE not found: ${process.env.DECKSPEC_MEMB_EXE}` };
  const config = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
  const registry = join(config, "plugins", "installed_plugins.json");
  if (!existsSync(registry)) return { exe: null, why: "no Claude Code plugin registry found" };
  try {
    const data = JSON.parse(readFileSync(registry, "utf8"));
    const plugins = data.plugins || data;
    for (const [key, installs] of Object.entries(plugins)) {
      if (!/^memb@/.test(key)) continue;
      for (const inst of [].concat(installs)) {
        for (const name of ["memb.exe", "memb"]) {
          const exe = join(inst.installPath || "", "server", name);
          if (existsSync(exe)) return { exe };
        }
      }
    }
  } catch (err) { return { exe: null, why: `could not read the plugin registry: ${err.message}` }; }
  return { exe: null, why: "the memb plugin is not installed" };
}

export class StdioClient {
  constructor(exe, args, name = "memb") {
    this.name = name;
    this.stderr = ""; // the last of it, to say why a server did not start
    this.proc = spawn(exe, args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true, env: process.env });
    this.pending = new Map();
    this.nextId = 1;
    this.buf = "";
    this.closed = false;
    this.proc.stdout.setEncoding("utf8");
    this.proc.stdout.on("data", (chunk) => {
      this.buf += chunk;
      let nl;
      while ((nl = this.buf.indexOf("\n")) >= 0) {
        const line = this.buf.slice(0, nl).trim();
        this.buf = this.buf.slice(nl + 1);
        if (!line) continue;
        let msg; try { msg = JSON.parse(line); } catch { continue; }
        const p = this.pending.get(msg.id);
        if (p) { this.pending.delete(msg.id); clearTimeout(p.timer); msg.error ? p.reject(new Error(msg.error.message || `${name} error`)) : p.resolve(msg.result); }
      }
    });
    this.proc.stderr.on("data", (d) => { this.stderr = (this.stderr + d).slice(-4000); });
    this.proc.stdin.on("error", () => {}); // a server that is gone is reported by exit or error
    const fail = (err) => { this.closed = err; for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(err); } this.pending.clear(); };
    this.proc.on("error", fail);
    this.proc.on("close", () => fail(this.closed || new Error(`${name} exited`)));
  }
  request(method, params, timeoutMs = 20000) {
    if (this.closed) return Promise.reject(this.closed);
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`${this.name} timed out on ${method}`)); }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }
  notify(method, params) { if (!this.closed) this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n"); }
  close() { try { this.proc.kill(); } catch {} }
  /** Closes its input so it can shut down in its own order (uvx runs the real server as a child); killed if it stays. */
  end() {
    try { this.proc.stdin.end(); } catch {}
    const t = setTimeout(() => this.close(), 5000);
    t.unref();
    this.proc.on("close", () => clearTimeout(t));
  }
}

export class Memb {
  constructor({ stateDir }) {
    this.stateDir = stateDir;
    this.status = "not started";
    this.why = "";
    this.client = null;
    this.schemas = {};
    this.nodes = {}; // inspiration key -> { node, hash }
    this.ready = null;
  }

  statePath() {
    const scope = createHash("sha1").update(`${this.exe}|${process.env.MEMB_DATA_DIR || ""}`).digest("hex").slice(0, 12);
    return join(this.stateDir, `memb-map-${scope}.json`);
  }

  /** Starts memb and syncs the library into the deckspec pocket. Never throws: on failure deckspec stays deterministic. */
  start(inspirations) {
    this.ready = this._start(inspirations).catch((err) => { this.status = "unavailable"; this.why = String(err.message || err); this.client?.close(); this.client = null; });
    return this.ready;
  }

  async _start(inspirations) {
    const found = findMemb();
    if (!found.exe) { this.status = "not installed"; this.why = found.why; return; }
    this.exe = found.exe;
    this.status = "starting";
    this.client = new StdioClient(found.exe, ["mcp"]);
    const init = await this.client.request("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "deckspec", version: "0.11.0" } });
    this.client.notify("notifications/initialized", {});
    this.serverInfo = init.serverInfo;
    const { tools } = await this.client.request("tools/list", {});
    for (const t of tools) this.schemas[t.name] = t.inputSchema || {};
    for (const need of ["search", "remember", "create_pocket", "define_form", "list_pockets"]) if (!this.schemas[need]) throw new Error(`memb has no ${need} tool`);
    await this.ensurePocket();
    try { this.nodes = JSON.parse(readFileSync(this.statePath(), "utf8")).nodes || {}; } catch { this.nodes = {}; }
    await this.sync(inspirations);
    this.status = "connected";
  }

  /** Calls a memb tool, adding confirmed:true only where memb's schema asks for it. */
  async call(name, args) {
    const props = this.schemas[name]?.properties || {};
    const full = "confirmed" in props ? { ...args, confirmed: true } : args;
    const res = await this.client.request("tools/call", { name, arguments: full });
    const text = (res.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
    if (res.isError) throw new Error(`memb ${name}: ${text.slice(0, 300)}`);
    return text;
  }

  async ensurePocket() {
    const pockets = JSON.parse(await this.call("list_pockets", {}));
    if ((pockets.pockets || []).some((p) => p.id === POCKET)) return;
    const base = { schema: 1, fields: [], desc: { mode: "required", max_bytes: 4096 }, title: { max_bytes: 160 }, extra_properties: "allow" };
    await this.call("define_form", { definition: { ...base, name: FORM_INSPIRATION, instruction: "One deckspec Inspiration: a curated sample deck, its character and its tags.", edges: [] } });
    await this.call("create_pocket", { id: POCKET, title: "deckspec", description: "deckspec's map of its Inspiration library, for search by meaning.", attach: [FORM_INSPIRATION] });
  }

  async sync(inspirations) {
    let changed = false;
    // an Inspiration whose folder was deleted takes its description out of the pocket with it
    for (const [key, n] of Object.entries(this.nodes)) {
      if (!n.folder || existsSync(n.folder) || inspirations.some((i) => `${i.source}:${i.id}` === key)) continue;
      if (this.schemas.retract) await this.call("retract", { pocket: POCKET, id: n.node });
      delete this.nodes[key];
      changed = true;
    }
    for (const i of inspirations) {
      const key = `${i.source}:${i.id}`;
      const desc = [i.summary, `Tags: ${i.tags.join(", ")}.`, `Density: ${i.density}.`,
        `Believes: ${i.believes.join(" ")}`, `Shows: ${i.shows.join(" ")}`, `Slides: ${i.slides.map((x) => x.title).join("; ")}`].join("\n").slice(0, 4000);
      const hash = createHash("sha1").update(i.name + desc).digest("hex");
      const known = this.nodes[key];
      if (known?.hash === hash) { if (known.folder !== i.folder) { known.folder = i.folder; changed = true; } continue; }
      const props = { inspiration: i.id, source: i.source };
      if (known?.node && this.schemas.update) {
        await this.call("update", { pocket: POCKET, id: known.node, title: i.name, desc, properties: props });
        this.nodes[key] = { node: known.node, hash, folder: i.folder };
      } else {
        const out = JSON.parse(await this.call("remember", { pocket: POCKET, form: FORM_INSPIRATION, title: i.name, desc, properties: props }));
        this.nodes[key] = { node: out.node.id, hash, folder: i.folder };
      }
      changed = true;
    }
    if (changed) this.save();
  }

  /** Vector search in the pocket. Returns { meaning: Map(inspiration key -> 0..1) }. */
  async search(q) {
    const out = { meaning: new Map() };
    if (this.status !== "connected" || !q) return out;
    const text = await this.call("search", { pocket: POCKET, query: q.slice(0, 500) });
    const byNode = new Map(Object.entries(this.nodes).map(([key, v]) => [v.node, key]));
    for (const m of text.matchAll(/^#(\d+)\s+(\S+)\s+·\s+.*?·\s+(\S+)\s+([\d.]+)\s*$/gm)) {
      const node = Number(m[1]), form = m[2], how = m[3], score = Math.min(1, Number(m[4]));
      if (form === FORM_INSPIRATION) {
        if (how !== "meaning" && how !== "both") continue; // keyword-only hits: FTS5 already covers keywords
        const key = byNode.get(node);
        if (key) out.meaning.set(key, Math.max(out.meaning.get(key) || 0, score));
      }
    }
    return out;
  }

  save() {
    mkdirSync(dirname(this.statePath()), { recursive: true });
    writeFileSync(this.statePath(), JSON.stringify({ pocket: POCKET, nodes: this.nodes }, null, 1));
  }

  close() { this.client?.close(); }
}

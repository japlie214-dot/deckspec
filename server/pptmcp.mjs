// Is the bundled ppt-mcp usable here? The plugin's .mcp.json registers it and Claude Code runs its own copy; this starts
// a second one for a moment, asks it who it is, and closes it. PowerPoint is looked for but never opened.
// Offline on purpose: looking at a status page must not download a package.
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { StdioClient } from "./memb.mjs";

const FRESH_MS = 60_000;
const run = (cmd, args) => new Promise((res) => execFile(cmd, args, { windowsHide: true, timeout: 10_000 }, (err, out) => res(err ? null : String(out))));

/** True or false where PowerPoint can be looked for, null on a system ppt-mcp does not support. */
export async function hasPowerPoint() {
  if (process.platform === "darwin") return ["/Applications", join(homedir(), "Applications")].some((d) => existsSync(join(d, "Microsoft PowerPoint.app")));
  if (process.platform !== "win32") return null;
  for (const hive of ["HKLM", "HKCU"]) if (await run("reg", ["query", `${hive}\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\powerpnt.exe`, "/ve"])) return true;
  return false;
}

export class PptMcp {
  constructor({ pluginRoot, command, powerPoint = hasPowerPoint }) {
    this.command = command || (() => {
      const { command: cmd, args = [] } = JSON.parse(readFileSync(join(pluginRoot, ".mcp.json"), "utf8")).mcpServers.powerpoint;
      return [cmd, ...(cmd === "uvx" ? ["--offline"] : []), ...args];
    })();
    this.powerPoint = powerPoint;
    this.state = { status: "checking" };
    this.at = 0;
  }

  /** The last answer at once; asks again in the background when it is over a minute old. */
  get() {
    if (!this.checking && Date.now() - this.at > FRESH_MS) {
      this.checking = this.check().catch((e) => ({ status: "not answering", why: String(e.message || e) }))
        .then((s) => { this.state = s; this.at = Date.now(); this.checking = null; });
    }
    return this.state;
  }

  async check() {
    const office = await this.powerPoint();
    if (office === null) return { status: "not supported", why: "ppt-mcp needs Windows or macOS" };
    const [cmd, ...args] = this.command;
    const client = new StdioClient(cmd, args, "ppt-mcp");
    try {
      const init = await client.request("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "deckspec-status", version: "1" } }, 30_000);
      const server = init.serverInfo;
      return office ? { status: "ready", server, powerpoint: true } : { status: "no PowerPoint", server, powerpoint: false, why: "ppt-mcp runs, but Microsoft PowerPoint was not found on this computer" };
    } catch (e) {
      if (e.code === "ENOENT") return { status: "needs uv", powerpoint: office, why: `${cmd} was not found: install uv (https://docs.astral.sh/uv/), then restart Claude Code` };
      if (/not found in the cache|offline|No solution found|network/i.test(client.stderr)) return { status: "not downloaded yet", powerpoint: office, why: "uv downloads it the first time Claude Code starts it" };
      return { status: "not answering", powerpoint: office, why: String(e.message || e) };
    } finally { client.end(); }
  }
}

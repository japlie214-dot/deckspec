// A headless Chrome or Edge driven over the DevTools protocol, with a private profile so it never touches the
// user's own browser windows. Used by deck_render and by the maintainer scripts that build templates.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const CANDIDATES = [
  process.env.DECKSPEC_BROWSER,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch() {
  const exe = CANDIDATES.find((p) => existsSync(p));
  if (!exe) throw new Error("No Chrome or Edge found. Set DECKSPEC_BROWSER to its path.");
  const profile = mkdtempSync(join(tmpdir(), "deckspec-cdp-"));
  const proc = spawn(exe, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
    "--no-default-browser-check", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
  if (!existsSync(portFile)) { proc.kill(); throw new Error("Browser did not start."); }
  await sleep(100);
  const port = readFileSync(portFile, "utf8").split("\n")[0].trim();
  let pages = [];
  for (let i = 0; i < 50 && !pages.length; i++) {
    pages = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter((t) => t.type === "page");
    if (!pages.length) await sleep(100);
  }
  const ws = new WebSocket(pages[0].webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
  let seq = 0;
  const pending = new Map(), waiters = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { ok, bad } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? bad(new Error(msg.error.message)) : ok(msg.result);
    } else if (msg.method) {
      for (const w of waiters.filter((w) => w.method === msg.method)) { waiters.splice(waiters.indexOf(w), 1); w.ok(msg.params); }
    }
  };
  const send = (method, params = {}) => new Promise((ok, bad) => { const id = ++seq; pending.set(id, { ok, bad }); ws.send(JSON.stringify({ id, method, params })); });
  const once = (method) => new Promise((ok) => waiters.push({ method, ok }));
  await send("Page.enable");
  await send("Runtime.enable");

  const page = {
    send,
    async open(file, { width = 1920, height = 1080 } = {}) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      const loaded = once("Page.loadEventFired");
      await send("Page.navigate", { url: pathToFileURL(file).href });
      await loaded;
      await page.eval("document.fonts.ready.then(() => true)");
      // stills show the finished slide: builds (CSS animations) and transitions jump to their end state
      await page.eval("(() => { const st = document.createElement('style'); st.id = 'ds-still'; st.textContent = ':not(.ds-live),:not(.ds-live)::before,:not(.ds-live)::after{animation:none!important;transition:none!important}'; document.head.appendChild(st); return true; })()");
    },
    async eval(expression) {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    /** PNG buffer of a page region in CSS px; transparent where the page paints nothing if transparent is set. */
    async shot({ x, y, w, h }, { scale = 1, transparent = false } = {}) {
      if (transparent) await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
      const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x, y, width: w, height: h, scale } });
      if (transparent) await send("Emulation.setDefaultBackgroundColorOverride", {});
      return Buffer.from(r.data, "base64");
    },
    async close() {
      try { await send("Browser.close"); } catch {}
      ws.close();
      for (let i = 0; i < 30 && proc.exitCode === null; i++) await sleep(100);
      if (proc.exitCode === null) proc.kill();
      for (let i = 0; i < 10; i++) { try { rmSync(profile, { recursive: true, force: true }); break; } catch { await sleep(200); } }
    },
  };
  return page;
}

// Renders a finished deck to one PNG per slide so an agent can look at what the audience will see.
// .pptx: PowerPoint on Windows (read-only, no window), else LibreOffice + pdftoppm. /slides project or HTML: headless Chrome or Edge.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { launch } from "./browser.mjs";
import { coverage, readText } from "./deckread.mjs";

const ROOT = resolve(import.meta.dirname, "..");

// The browser view of a /slides project: what the Slides artifact shows, as one plain HTML file.
export const PREVIEW = `html{background:#7A7F87}
body{margin:0;padding:48px 0;display:flex;flex-direction:column;align-items:center;gap:48px}
body > section{width:1920px;height:1080px;box-sizing:border-box;position:relative;overflow:hidden;flex:none}
body > section *{box-sizing:border-box;margin:0}
body > section aside{display:none}
body > section div{position:relative}`;

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** One HTML file from a /slides project folder (deck.json, deck.css, slides/<id>.html). */
export function assembleHtml(projectDir, note = "", base = "") {
  const deck = JSON.parse(readText(join(projectDir, "deck.json")));
  const css = existsSync(join(projectDir, "deck.css")) ? readText(join(projectDir, "deck.css")) : "";
  const links = [...new Set(Object.values(deck.faces || {}).map((f) => f.href).filter(Boolean))].map((h) => `<link rel="stylesheet" href="${h}">`).join("\n");
  const slides = deck.order.map((id) => readText(join(projectDir, "slides", `${id}.html`)).trim()).join("\n\n");
  const html = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${esc(deck.title || "deck")}</title>\n${base ? `<base href="${esc(base)}">\n` : ""}${note}${links}\n<style>\n${PREVIEW}\n</style>\n<style>\n${css}\n</style>\n</head>\n<body>\n${slides}\n</body>\n</html>\n`;
  return { html, deck };
}

const has = (cmd) => { try { execFileSync(process.platform === "win32" ? "where" : "which", [cmd], { stdio: "ignore" }); return true; } catch { return false; } };
const byNumber = (dir) => readdirSync(dir).filter((f) => /\.png$/i.test(f)).sort((a, b) => (parseInt(a.replace(/\D/g, "")) || 0) - (parseInt(b.replace(/\D/g, "")) || 0)).map((f) => join(dir, f));

function renderPptx(file, outDir, width) {
  const height = Math.round((width * 9) / 16);
  if (process.platform === "win32") {
    try {
      execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(ROOT, "scripts", "render-pptx.ps1"), "-Pptx", file, "-OutDir", outDir, "-Width", String(width), "-Height", String(height)], { stdio: "pipe", timeout: 180000 });
      const files = byNumber(outDir);
      if (files.length) return { via: "PowerPoint", files };
    } catch { /* no PowerPoint: try LibreOffice */ }
  }
  const soffice = ["soffice", "libreoffice"].find(has);
  if (soffice && has("pdftoppm")) {
    const work = mkdtempSync(join(tmpdir(), "deckspec-render-"));
    try {
      execFileSync(soffice, ["--headless", "--convert-to", "pdf", "--outdir", work, file], { stdio: "pipe", timeout: 180000 });
      const pdf = join(work, basename(file).replace(/\.pptx$/i, ".pdf"));
      execFileSync("pdftoppm", ["-png", "-scale-to-x", String(width), "-scale-to-y", "-1", pdf, join(work, "s")], { stdio: "pipe", timeout: 180000 });
      const files = byNumber(work).map((f, i) => { const to = join(outDir, `s${i + 1}.png`); renameSync(f, to); return to; });
      return { via: "LibreOffice", files };
    } finally { rmSync(work, { recursive: true, force: true }); }
  }
  throw new Error("Rendering a .pptx needs PowerPoint (Windows) or LibreOffice with pdftoppm, and neither was found. Check the deck by reading it instead (deck_check), or render an HTML or /slides version.");
}

// Runs in the page: each slide's pictures, drawings, charts and painted blocks as fractions of the slide, and its largest type.
const MEASURE = `(() => [...document.querySelectorAll("body > section, section.slide")].filter((s, i, a) => !a.slice(0, i).some((p) => p.contains(s))).map((sec) => {
  const S = sec.getBoundingClientRect(), shown = [...sec.querySelectorAll("*")].filter((e) => !e.closest("aside"));
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: (r.left - S.left) / S.width, y: (r.top - S.top) / S.height, w: r.width / S.width, h: r.height / S.height }; };
  const art = shown.filter((e) => e.matches("img, svg, canvas, video, [data-chart]") && !e.parentElement.closest("svg, div[aria-hidden=true]")).map(box).filter((b) => b.w * b.h > 0.0005);
  const ground = getComputedStyle(sec).backgroundColor;
  const painted = shown.filter((e) => !e.closest("svg")).filter((e) => { const c = getComputedStyle(e); const a = /rgba\\(.*, ([\\d.]+)\\)/.exec(c.backgroundColor); return (!(a && a[1] < 0.25) && c.backgroundColor !== ground) || c.backgroundImage !== "none"; }).map(box).filter((b) => b.w * b.h > 0.0005 && b.w * b.h < 0.98);
  const type = shown.filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize) || 0);
  return { art: art.length, boxes: [...art, ...painted], largest_text: Math.round(1000 * Math.max(0, ...type) / S.height) / 10 };
}))()`;

async function renderHtml(file, outDir, width) {
  const page = await launch();
  try {
    await page.open(file);
    const rects = await page.eval(`[...document.querySelectorAll("body > section, section.slide")].filter((s, i, a) => !a.slice(0, i).some((p) => p.contains(s))).map((s) => { const r = s.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })`);
    if (!rects.length) throw new Error("No <section> slides found in the deck.");
    const visuals = (await page.eval(MEASURE)).map((m, i) => ({ n: i + 1, pictures: m.art, charts: 0, visual: coverage(m.boxes), largest_text: m.largest_text }));
    const files = [];
    for (const [i, r] of rects.entries()) {
      const to = join(outDir, `s${i + 1}.png`);
      writeFileSync(to, await page.shot(r, { scale: width / r.w }));
      files.push(to);
    }
    return { via: "headless browser", files, visuals };
  } finally { await page.close(); }
}

/** Renders a deck to outDir/s1.png… Returns { via, files }, plus visuals (how much of each slide its visual fills) for HTML and /slides. */
export async function renderDeck(path, outDir, { width = 960 } = {}) {
  if (!existsSync(path)) throw new Error(`No file or folder ${path}`);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  if (/\.pptx$/i.test(path)) return renderPptx(path, outDir, width);
  let html = path;
  if (statSync(path).isDirectory() || /deck\.json$/i.test(path)) {
    let dir = statSync(path).isDirectory() ? path : dirname(path);
    if (existsSync(join(dir, "project", "deck.json"))) dir = join(dir, "project");
    if (!existsSync(join(dir, "deck.json"))) throw new Error(`${path} is not a /slides project (no deck.json).`);
    html = join(dir, ".deckspec-preview.html"); // beside the slides so relative image paths resolve
    writeFileSync(html, assembleHtml(dir).html);
    try { return await renderHtml(html, outDir, width); } finally { rmSync(html, { force: true }); }
  }
  if (!/\.html?$/i.test(path)) throw new Error("Give a .pptx, a /slides project folder or an .html deck.");
  return renderHtml(html, outDir, width);
}

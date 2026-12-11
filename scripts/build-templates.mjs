#!/usr/bin/env node
// Maintainer script: turns each Inspiration's HTML deck (template.html) into an editable template.pptx,
// and renders its slides to PNG (slides/sN.png at 960x540 and thumb.png).
//   node scripts/build-templates.mjs                 all built-in Inspirations
//   node scripts/build-templates.mjs granary ledger  only these
//   node scripts/build-templates.mjs --html <deck.html> --out <dir>   any HTML deck (used by inspiration_save tests)
// Text, boxes and rules become native, editable PowerPoint shapes; charts and drawings (SVG) become pictures.
// Needs Chrome or Edge, and Python with python-pptx and Pillow.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "./lib/browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const library = join(root, "skills", "deckspec", "library", "inspirations");
const EXTRACT = readFileSync(join(here, "lib", "extract.js"), "utf8");
const PIC_ONLY = `html.ds-pic-only body > section, html.ds-pic-only body > section *{visibility:hidden!important}
html.ds-pic-only body > section [data-ds-pic], html.ds-pic-only body > section [data-ds-pic] *{visibility:visible!important}
html.ds-pic-only, html.ds-pic-only body, html.ds-pic-only body > section{background:transparent!important}`;

// The browser view of a /slides project: what the Slides artifact shows, as one plain HTML file.
const PREVIEW = `html{background:#7A7F87}
body{margin:0;padding:48px 0;display:flex;flex-direction:column;align-items:center;gap:48px}
body > section{width:1920px;height:1080px;box-sizing:border-box;position:relative;overflow:hidden;flex:none}
body > section *{box-sizing:border-box;margin:0}
body > section aside{display:none}
body > section div{position:relative}`;

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** Writes template.html from a /slides project folder (project/deck.json, deck.css, slides/<id>.html). */
export function assemble(projectDir, outFile) {
  const deck = JSON.parse(readFileSync(join(projectDir, "deck.json"), "utf8"));
  const css = readFileSync(join(projectDir, "deck.css"), "utf8");
  const links = [...new Set(Object.values(deck.faces || {}).map((f) => f.href).filter(Boolean))]
    .map((h) => `<link rel="stylesheet" href="${h}">`).join("\n");
  const slides = deck.order.map((id) => readFileSync(join(projectDir, "slides", `${id}.html`), "utf8").trim()).join("\n\n");
  writeFileSync(outFile, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(deck.title || "deck")}</title>
<!-- Generated from template/project/ (a /slides deck) by scripts/build-templates.mjs. Edit the project, not this file. -->
${links}
<style>
${PREVIEW}
</style>
<style>
${css}
</style>
</head>
<body>
${slides}
</body>
</html>
`);
  return deck;
}

/** Converts one HTML deck. Writes deck.pptx into outDir, plus slides/sN.png (960x540) and thumb.png when renders is true. */
export async function convert(page, html, outDir, { renders = true, title, featured, theme } = {}) {
  await page.open(html);
  const slides = await page.eval(EXTRACT);
  if (!slides.length) throw new Error(`${html}: no <section class="slide"> found`);
  const work = mkdtempSync(join(tmpdir(), "deckspec-tpl-"));
  try {
    // Full-slide renders, before pictures are isolated.
    if (renders) {
      mkdirSync(join(outDir, "slides"), { recursive: true });
      for (const s of slides) writeFileSync(join(work, `${s.id}-full.png`), await page.shot({ x: s.left, y: s.top, w: 1920, h: 1080 }));
    }
    // Pictures: everything hidden except the picture, transparent background, 2x.
    await page.eval(`(() => { const st = document.createElement('style'); st.textContent = ${JSON.stringify(PIC_ONLY)}; document.head.appendChild(st); document.documentElement.classList.add('ds-pic-only'); return true; })()`);
    for (const s of slides) for (const it of s.items) if (it.type === "picture") {
      const file = join(work, `${it.id}.png`);
      writeFileSync(file, await page.shot({ x: s.left + it.x, y: s.top + it.y, w: Math.max(1, it.w), h: Math.max(1, it.h) }, { scale: 2, transparent: true }));
      it.file = file;
    }
    const layout = join(work, "layout.json");
    writeFileSync(layout, JSON.stringify({ title: title || "", featured: featured || null, theme: theme || null, slides }, null, 1));
    mkdirSync(outDir, { recursive: true });
    execFileSync("python", ["-I", join(here, "lib", "pptx_writer.py"), layout, join(outDir, "template.pptx"),
      ...(renders ? ["--renders", work, "--slides-out", join(outDir, "slides")] : [])], { stdio: "inherit" });
    return slides;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const page = await launch();
  try {
    if (args[0] === "--html") {
      const out = args[args.indexOf("--out") + 1];
      await convert(page, resolve(args[1]), resolve(out), { renders: !args.includes("--no-renders") });
      console.log(`wrote ${join(out, "template.pptx")}`);
    } else {
      const ids = args.length ? args : readdirSync(library).filter((d) => existsSync(join(library, d, "template.html")));
      for (const id of ids) {
        const dir = join(library, id);
        const meta = JSON.parse(readFileSync(join(dir, "inspiration.json"), "utf8"));
        if (existsSync(join(dir, "template", "project", "deck.json"))) assemble(join(dir, "template", "project"), join(dir, "template.html"));
        const slides = await convert(page, join(dir, "template.html"), dir, { title: meta.name || id, featured: meta.featured, theme: meta.theme });
        console.log(`${id}: ${slides.length} slides -> template.pptx, slides/, thumb.png`);
      }
    }
  } finally {
    await page.close();
  }
}

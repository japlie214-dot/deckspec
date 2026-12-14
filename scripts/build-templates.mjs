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
import { dirname, join, resolve, basename, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "./lib/browser.mjs";
import { assembleHtml } from "../server/render.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const library = join(root, "skills", "deckspec", "library", "inspirations");
const EXTRACT = readFileSync(join(here, "lib", "extract.js"), "utf8");
const PIC_ONLY = `html.ds-pic-only body > section, html.ds-pic-only body > section *{visibility:hidden!important}
html.ds-pic-only body > section [data-ds-pic], html.ds-pic-only body > section [data-ds-pic] *{visibility:visible!important}
html.ds-pic-only [data-out]{opacity:1!important}
html.ds-pic-only, html.ds-pic-only body, html.ds-pic-only body > section{background:transparent!important}`;

/** Writes template.html from a /slides project folder (project/deck.json, deck.css, slides/<id>.html). */
export function assemble(projectDir, outFile) {
  // a <base> so the project's own images (images/x.jpg) resolve from template.html
  const base = relative(dirname(outFile), projectDir).split("\\").join("/") + "/";
  const { html, deck } = assembleHtml(projectDir, "<!-- Generated from template/project/ (a /slides deck) by scripts/build-templates.mjs. Edit the project, not this file. -->\n", existsSync(join(projectDir, "images")) ? base : "");
  writeFileSync(outFile, html);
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
      if (it.src) { it.file = it.src; continue; } // photos go in as themselves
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
      // --dir <inspiration folder> builds one Inspiration anywhere (a project or personal library); ids build built-ins.
      const dirs = args[0] === "--dir" ? [resolve(args[1])]
        : (args.length ? args : readdirSync(library).filter((d) => existsSync(join(library, d, "template.html")) || existsSync(join(library, d, "template", "project")))).map((id) => join(library, id));
      for (const dir of dirs) {
        const id = basename(dir);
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

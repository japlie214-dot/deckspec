#!/usr/bin/env node
// Maintainer script: turns a single-file HTML deck into a /slides project (project/deck.json, deck.css, slides/<id>.html)
// that looks the same. Used to move the built-in Inspirations to the /slides format; also works on any such deck.
//   node scripts/migrate-to-slides.mjs <deck.html> <out-dir> --ids old1=new1,old2=new2 --title "…" [--fonts "Old=New,…"]
// --fonts swaps a CSS font family for a Slides-loadable one (a Google Fonts family or a basic face), e.g. Cambria=Caladea.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "./lib/browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const [, , input, outDir, ...rest] = process.argv;
const opt = (k) => (rest.includes(k) ? rest[rest.indexOf(k) + 1] : null);
const pairs = (s) => Object.fromEntries((s || "").split(",").filter(Boolean).map((p) => p.split("=").map((x) => x.trim())));
const ids = pairs(opt("--ids"));
const fonts = pairs(opt("--fonts"));
const GOOGLE = { Caladea: "400;700", Carlito: "400;700", Arimo: "400;700", Tinos: "400;700", Cousine: "400;700", "Archivo Black": "400", "Barlow Semi Condensed": "300;400;600;700", "Open Sans": "300;400;600;700", "Source Sans 3": "400;600;700" };

const page = await launch();
let res;
try {
  await page.open(resolve(input));
  res = await page.eval(readFileSync(join(here, "lib", "to-slides.js"), "utf8"));
} finally { await page.close(); }

let css = res.css
  .replace(/^\s*\*\s*\{[^}]*\}\s*$/m, "")
  .replace(/^\s*body\s*\{[^}]*\}\s*$/m, "")
  .replace(/\.slide(?![\w-])/g, "section")
  .replace(/section\s*\{([^}]*)\}/, (m, body) => `section{${body.replace(/\b(width|height):\s*\d+px;?/g, "").replace(/position:relative;?/, "").replace(/overflow:hidden;?/, "")}}`);
let html = res.slides;
for (const [from, to] of Object.entries(fonts)) {
  const re = new RegExp(`(^|[\\s,:"'])${from.replace(/ /g, "\\s")}(?=["']?\\s*[,;"'}])`, "g");
  css = css.replace(re, (m, pre) => `${pre}'${to}'`.replace(/''/g, "'"));
  html = html.map((s) => ({ ...s, html: s.html.replace(new RegExp(from, "g"), to) }));
}
css = css.replace(/'+/g, "'").replace(/"'([^']+)'"/g, "'$1'");
// A face is loaded only where it leads a font stack; later names in a stack are fallbacks.
const leading = [css, ...html.map((s) => s.html)].flatMap((t) => [...t.matchAll(/(?:font-family|--font-[\w-]+)\s*:\s*['"]?([^,;'"}]+)/g)]).map((m) => m[1].trim());
const used = Object.keys(GOOGLE).filter((f) => leading.includes(f));
const project = join(outDir, "project");
mkdirSync(join(project, "slides"), { recursive: true });
const order = [];
for (const s of html) {
  const id = ids[s.id] || s.id;
  order.push(id);
  writeFileSync(join(project, "slides", `${id}.html`), s.html.replace(/^<section([^>]*?) id="[^"]+"/, `<section$1 id="${id}"`).replace(/^<section(?![^>]*\bid=)/, `<section id="${id}"`) + "\n");
}
writeFileSync(join(project, "deck.css"), css.trim() + "\n");
const faces = Object.fromEntries(used.map((f) => [f.toLowerCase().replace(/ /g, "-"), { family: f, href: `https://fonts.googleapis.com/css2?family=${f.replace(/ /g, "+")}:wght@${GOOGLE[f]}&display=swap` }]));
writeFileSync(join(project, "deck.json"), JSON.stringify({ v: 5, createdOnFiles: { v: 1, at: new Date().toISOString().slice(0, 19) + "Z" }, lists: "css", format: { v: 1, shared: ["project/deck.css"] }, title: opt("--title") || "Deck", order, sections: { s1: { description: opt("--title") || "Deck", start: order[0] } }, cover: order[0], faces, designSystems: [] }) + "\n");
console.log(`${input} -> ${project} (${order.length} slides: ${order.join(", ")}; Google faces: ${used.join(", ") || "none"})`);

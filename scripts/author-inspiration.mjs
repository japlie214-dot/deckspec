#!/usr/bin/env node
// Maintainer script: applies an authoring file to one Inspiration, so its teaching text, slide lessons, speaker notes,
// theme and chart data are written in one reviewed place and land in the right files.
//   node scripts/author-inspiration.mjs <authoring.json>
// authoring.json: { id, name?, featured?, theme?, text?, slides: { <slideId>: { lesson?, notes?, chart?: { index?, spec } } } }
// - text       -> inspiration.md (the full teaching text)
// - lesson     -> inspiration.json slides[].lesson
// - notes      -> the slide's <aside> in template/project/slides/<id>.html (replaced if present)
// - chart.spec -> data-chart on the slide's index-th .chart element (default 0): the PPTX writer builds a native chart from it
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const a = JSON.parse(readFileSync(process.argv[2], "utf8"));
const dir = join(root, "skills", "deckspec", "library", "inspirations", a.id);
const jf = join(dir, "inspiration.json");
const j = JSON.parse(readFileSync(jf, "utf8"));
if (a.name) j.name = a.name;
if (a.featured) j.featured = a.featured;
if (a.theme) j.theme = { ...j.theme, ...a.theme, colors: { ...(j.theme?.colors || {}), ...(a.theme.colors || {}) } };
if (a.tags) j.tags = a.tags;
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (t) => t.replace(/&/g, "&amp;").replace(/'/g, "&#39;");
for (const [sid, s] of Object.entries(a.slides || {})) {
  const meta = j.slides.find((x) => x.id === sid);
  if (!meta) throw new Error(`${a.id}: no slide ${sid}`);
  if (s.lesson) meta.lesson = s.lesson;
  if (s.title) meta.title = s.title;
  if (s.kind) meta.kind = s.kind;
  const file = join(dir, "template", "project", "slides", `${sid}.html`);
  let html = readFileSync(file, "utf8");
  if (s.notes) {
    html = html.replace(/\s*<aside>[\s\S]*?<\/aside>/, "");
    html = html.replace(/\s*<\/section>\s*$/, `\n<aside>${esc(s.notes.trim())}</aside>\n</section>\n`);
  }
  if (s.chart) {
    let n = -1;
    html = html.replace(/<div class="chart"( data-chart='[^']*')?/g, (m) => (++n === (s.chart.index || 0) ? `<div class="chart" data-chart='${attr(JSON.stringify(s.chart.spec))}'` : m));
    if (n < (s.chart.index || 0)) throw new Error(`${a.id}/${sid}: no .chart #${s.chart.index || 0}`);
  }
  writeFileSync(file, html);
}
if (a.text) writeFileSync(join(dir, "inspiration.md"), a.text.trim() + "\n");
writeFileSync(jf, JSON.stringify(j, null, 2) + "\n");
console.log(`${a.id}: ${Object.keys(a.slides || {}).length} slides authored${a.text ? ", inspiration.md written" : ""}`);

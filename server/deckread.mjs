// Reads a finished deck's words, slide by slide, with no dependencies: a .pptx (zip of XML), a /slides project
// (project/deck.json + slides/<id>.html) or a single HTML file of <section> slides.
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { createHash } from "node:crypto";

/** A text file without the byte-order mark Windows PowerShell 5 writes. */
export const readText = (p) => readFileSync(p, "utf8").replace(/^\uFEFF/, "");

/** Minimal zip reader: { name -> Buffer } for every entry. */
export function unzip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("not a zip file");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = {};
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nlen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + csize);
    out[name] = method === 8 ? inflateRawSync(data) : Buffer.from(data);
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

export const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&");
const paras = (xml) => [...xml.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map((m) => decode([...m[1].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((t) => t[1]).join(""))).filter((t) => t.trim());

/** Share of the slide (0-100) that a set of boxes covers together, each { x, y, w, h } as fractions of the slide. */
export function coverage(boxes, cols = 64, rows = 36) {
  let hit = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c + 0.5) / cols, y = (r + 0.5) / rows;
    if (boxes.some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)) hit++;
  }
  return Math.round((100 * hit) / (cols * rows));
}
/** A visual that covers little of its slide, where no oversized words carry the slide instead. */
export const isSmallVisual = (s) => (s.pictures > 0 || s.charts > 0 || s.drawings > 0) && s.visual !== null && s.visual !== undefined && s.visual < 30 && (s.largest_text || 0) < 6;
/** A rendered slide with no picture, drawing or chart where no words are large either: boxes and lists at reading size. */
export const isAllSmall = (s) => !(s.pictures > 0 || s.charts > 0 || s.drawings > 0) && (s.largest_text || 0) < 7;
export const allSmallLine = (slides) => `Nothing large on slide ${slides.map((s) => s.n).join(", ")}: no picture, drawing or chart, and no words bigger than a title. Shown in a room, that reads as a page. Give each one its picture, drawn as large as the template draws its own, or one huge word or number with the rest cut to labels. A table or a deck made to be read alone can stay as it is.`;
export const smallVisualLine = (slides) => `Small visual on ${slides.map((s) => `slide ${s.n} (${s.visual}% of the slide)`).join(", ")}. A picture that matters is drawn large: give it the slide (edge to edge, cropped, or most of the area under the title), thicken its lines, cut the words around it to labels. If it is only a logo or a deliberately quiet slide, leave it; if it adds nothing, drop it.`;

const isBackground = (pic) => /<p:cNvPr [^>]*name="Background"/.test(pic); // art the template builder marked as behind the slide
/** Bars or columns drawn from plain rectangles: same thickness, same baseline, different lengths, and no sentences on them.
 *  Returns the box the whole chart takes, or null. */
function drawnBars(xml, W, H) {
  const shapes = [...xml.matchAll(/<p:sp>([\s\S]*?)<\/p:sp>/g)].map(([, body]) => {
    const m = body.match(/<a:off x="(-?\d+)" y="(-?\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"/);
    const words = paras(body).join(" ").split(/\s+/).filter(Boolean).length;
    return m && { x: m[1] / W, y: m[2] / H, w: m[3] / W, h: m[4] / H, words, filled: /prst="(rect|roundRect|round2SameRect)"/.test(body) && /<p:spPr[^>]*>(?:(?!<\/p:spPr>|<a:ln[ >])[\s\S])*<a:solidFill/.test(body) };
  }).filter(Boolean);
  const holds = (b, t) => t !== b && t.words > 6 && t.x + t.w / 2 > b.x && t.x + t.w / 2 < b.x + b.w && t.y + t.h / 2 > b.y && t.y + t.h / 2 < b.y + b.h;
  const bars = shapes.filter((b) => b.filled && b.words <= 6 && !shapes.some((t) => holds(b, t)));
  const near = (a, b, by) => Math.abs(a - b) < by;
  const chart = bars.filter((a) => bars.some((b) => a !== b && (
    (near(a.y + a.h, b.y + b.h, 0.005) && near(a.w, b.w, 0.005) && a.w > 0.02 && Math.max(a.h, b.h) > 0.15 && !near(a.h, b.h, 0.02) && !near(a.x, b.x, a.w * 0.9)) ||
    (near(a.x, b.x, 0.005) && near(a.h, b.h, 0.005) && a.h > 0.02 && Math.max(a.w, b.w) > 0.2 && !near(a.w, b.w, 0.02) && !near(a.y, b.y, a.h * 0.9)))));
  if (!chart.length) return null;
  const span = (list) => {
    const x = Math.min(...list.map((b) => b.x)), y = Math.min(...list.map((b) => b.y));
    return { x, y, w: Math.max(...list.map((b) => b.x + b.w)) - x, h: Math.max(...list.map((b) => b.y + b.h)) - y };
  };
  // its labels belong to it, as they do in a native chart's frame: short texts level with a bar, or just above or below a column
  const rows = near(chart[0].x, chart[1].x, 0.005);
  const labels = shapes.filter((t) => t.words && t.words <= 6 && !t.filled && chart.some((b) => (rows
    ? t.y + t.h / 2 > b.y && t.y + t.h / 2 < b.y + b.h
    : t.x + t.w / 2 > b.x && t.x + t.w / 2 < b.x + b.w && t.y + t.h > b.y - 0.03 && t.y < b.y + b.h + 0.03)));
  return span([...chart, ...labels]);
}

/** A figure built from many like marks: a crowd of a hundred, a wall of bricks, a grid of dots. Twelve or more filled shapes of
 *  one size with at most a word on each. Returns the box they take together, or null. */
const MARKS = 12;
function drawnMarks(xml, W, H) {
  const sizes = new Map();
  for (const [, body] of xml.matchAll(/<p:sp>([\s\S]*?)<\/p:sp>/g)) {
    const m = body.match(/<a:off x="(-?\d+)" y="(-?\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"/);
    if (!m || +m[3] < W * 0.01 || +m[4] < H * 0.015 || +m[3] * +m[4] > W * H * 0.04 || paras(body).join(" ").split(/\s+/).filter(Boolean).length > 1) continue;
    if (!/<p:spPr[^>]*>(?:(?!<\/p:spPr>|<a:ln[ >])[\s\S])*<a:solidFill/.test(body)) continue;
    const key = `${Math.round(m[3] / 2000)} ${Math.round(m[4] / 2000)}`;
    sizes.set(key, [...(sizes.get(key) || []), { x: m[1] / W, y: m[2] / H, r: (+m[1] + +m[3]) / W, b: (+m[2] + +m[4]) / H }]);
  }
  const all = [...sizes.values()].filter((l) => l.length >= MARKS).flat();
  if (!all.length) return null;
  const x = Math.min(...all.map((s) => s.x)), y = Math.min(...all.map((s) => s.y));
  return { x, y, w: Math.max(...all.map((s) => s.r)) - x, h: Math.max(...all.map((s) => s.b)) - y };
}
/** The same in a /slides or HTML deck: twelve or more empty or one-word boxes given one width and height. */
const htmlMarks = (body) => {
  const n = new Map();
  for (const [, st, inner] of body.matchAll(/<div\b[^>]*style="([^"]*)"[^>]*>((?:(?!<\/?div)[\s\S])*)<\/div>/gi)) {
    const w = /(?:^|;)\s*width:\s*([\d.]+)px/.exec(st)?.[1], h = /(?:^|;)\s*height:\s*([\d.]+)px/.exec(st)?.[1];
    if (w && h && w * h < 1920 * 1080 * 0.04 && /background/.test(st) && stripHtml(inner).split(/\s+/).filter(Boolean).length <= 1) n.set(`${w} ${h}`, (n.get(`${w} ${h}`) || 0) + 1);
  }
  return [...n.values()].some((c) => c >= MARKS);
};

// Pictures, charts, drawn shapes and filled blocks of a slide, and its largest type as a share of slide height.
function pptxVisual(xml, W, H) {
  const boxes = [];
  let drawings = 0;
  // a group counts as one drawing, at the group's own box
  const flat = xml.replace(/<p:grpSp>[\s\S]*?<\/p:grpSp>/g, (g) => `<p:pic>${(g.match(/<p:grpSpPr[\s\S]*?<\/p:grpSpPr>/) || [""])[0]}</p:pic>`);
  for (const [, tag, body] of flat.matchAll(/<p:(pic|sp|graphicFrame)>([\s\S]*?)<\/p:\1>/g)) {
    if (tag === "pic" && isBackground(body)) continue;
    const m = body.match(/<a:off x="(-?\d+)" y="(-?\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"/);
    if (!m) continue;
    const b = { x: m[1] / W, y: m[2] / H, w: m[3] / W, h: m[4] / H };
    const drawn = tag === "sp" && (/<a:custGeom>/.test(body) || /<p:spPr[^>]*>(?:(?!<\/p:spPr>|<a:ln[ >])[\s\S])*<a:(solid|grad|blip)Fill/.test(body));
    if (tag === "sp" && (!drawn || b.w * b.h > 0.98)) continue; // plain text, or a painted background
    if (tag === "sp" && Number((/<p:spPr[\s\S]*?<a:alpha val="(\d+)"/.exec(body) || [])[1] ?? 100000) < 25000) continue; // a faint tint is background, not the visual
    if (tag === "graphicFrame" && !/c:chart /.test(body)) continue;
    if (tag === "sp" && /<a:custGeom>/.test(body)) drawings++;
    boxes.push(b);
  }
  if (/<p:bg>[\s\S]*?<a:blip [\s\S]*?<\/p:bg>/.test(xml)) boxes.push({ x: 0, y: 0, w: 1, h: 1 });
  const bars = drawnBars(xml, W, H), marks = drawnMarks(xml, W, H);
  if (marks) boxes.push(marks);
  if (bars) boxes.push(bars); // a chart is as large as its plot, however thin its bars
  const sizes = [...xml.matchAll(/<a:rPr[^>]*\bsz="(\d+)"/g)].map((m) => +m[1]);
  drawings += (xml.match(/<p:grpSp>/g) || []).length;
  return { drawings, visual: coverage(boxes), largest_text: sizes.length ? Math.round((1000 * Math.max(...sizes) * 127) / H) / 10 : 0 };
}

function readPptx(file) {
  const z = unzip(readFileSync(file));
  const pres = z["ppt/presentation.xml"]?.toString() || "";
  const rels = z["ppt/_rels/presentation.xml.rels"]?.toString() || "";
  const target = Object.fromEntries([...rels.matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  const size = pres.match(/<p:sldSz [^>]*cx="(\d+)"[^>]*cy="(\d+)"/) || [0, 12192000, 6858000];
  const ids = [...pres.matchAll(/<p:sldId [^>]*r:id="([^"]+)"/g)].map((m) => target[m[1]]);
  return ids.map((t, i) => {
    const path = `ppt/${t.replace(/^\/?ppt\//, "")}`;
    const xml = z[path]?.toString() || "";
    const srels = z[path.replace(/slides\/(slide\d+\.xml)$/, "slides/_rels/$1.rels")]?.toString() || "";
    const notesT = (srels.match(/Target="([^"]*notesSlide\d+\.xml)"/) || [])[1];
    const notesXml = notesT ? z[`ppt/${notesT.replace(/^\.\.\//, "")}`]?.toString() || "" : "";
    const shapes = [...xml.matchAll(/<p:sp>([\s\S]*?)<\/p:sp>/g)].map((m) => m[1]);
    const titleShape = shapes.find((s) => /<p:ph[^>]*type="(title|ctrTitle)"/.test(s));
    const texts = shapes.flatMap(paras);
    const notes = notesXml ? [...notesXml.matchAll(/<p:sp>([\s\S]*?)<\/p:sp>/g)].map((m) => m[1]).filter((s) => /type="body"/.test(s)).flatMap(paras).join("\n") : "";
    const tables = [...xml.matchAll(/<a:tbl>([\s\S]*?)<\/a:tbl>/g)].flatMap((m) => paras(m[1]));
    const pictures = (xml.match(/<p:pic>[\s\S]*?<\/p:pic>/g) || []).filter((x) => !isBackground(x)).length + (/<p:bg>[\s\S]*?<a:blip [\s\S]*?<\/p:bg>/.test(xml) ? 1 : 0); // a photo set as the background counts
    const charts = (xml.match(/c:chart /g) || []).length || (drawnBars(xml, +size[1], +size[2]) || drawnMarks(xml, +size[1], +size[2]) ? 1 : 0);
    // each picture by the content of its image, so the same photo embedded twice under two names still matches
    const relT = Object.fromEntries([...srels.matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]));
    const media = [...xml.matchAll(/<a:blip [^>]*r:embed="([^"]+)"/g)].map((m) => relT[m[1]]).filter(Boolean).map((t) => {
      const data = z[`ppt/${t.replace(/^\.\.\//, "")}`];
      return { name: t.split("/").pop(), id: data ? createHash("sha1").update(data).digest("hex") : t };
    });
    // what each picture is of, so a drawing left over from a template can be named
    const alts = [...xml.matchAll(/<p:pic>([\s\S]*?)<\/p:pic>/g)].map(([, b]) => ({ embed: (/<a:blip [^>]*r:embed="([^"]+)"/.exec(b) || [])[1], alt: decode((/<p:cNvPr [^>]*descr="([^"]*)"/.exec(b) || [])[1] || "") }));
    const art = alts.filter((a) => relT[a.embed]).map((a) => ({ alt: a.alt, id: sha(z[`ppt/${relT[a.embed].replace(/^\.\.\//, "")}`] || a.embed) }));
    return { n: i + 1, art, title: titleShape ? paras(titleShape).join(" ") : texts[0] || "", titleIsPlaceholder: !!titleShape, text: [...texts, ...tables].join("\n"), notes, pictures, charts, media, ...pptxVisual(xml, +size[1], +size[2]) };
  });
}

const stripHtml = (h) => decode(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|h\d|li|tr|td|th)>/gi, "\n").replace(/<[^>]+>/g, " ")).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
const sha = (data) => createHash("sha1").update(data).digest("hex");
/** A drawing by its shapes alone: recoloured, or moved or scaled as a whole svg, it is still the same drawing. Shapes moved inside it make a new one. */
const shapesOf = (svg) => [...svg.matchAll(/\s(?:d|points|cx|cy|r|rx|ry|x|y|x1|x2|y1|y2|width|height)="([^"]*)"/g)].slice(/^<svg[^>]*>/.exec(svg)[0].match(/\s(?:x|y|width|height)="/g)?.length || 0).map((m) => m[1].replace(/\s+/g, " ")).join("|");
const svgArt = (body) => [...body.matchAll(/<svg\b[\s\S]*?<\/svg>/gi)].map(([svg]) => ({ alt: decode((/aria-label="([^"]*)"/.exec(svg) || [])[1] || ""), shapes: shapesOf(svg) })).filter((s) => s.shapes.length > 40).map((s) => ({ alt: s.alt, id: sha(s.shapes) }));
function readSections(htmls) {
  return htmls.map((h, i) => {
    // the closing </aside> is optional in HTML: the notes then run to the end of the section
    const aside = (h.match(/<aside[^>]*>([\s\S]*?)(?:<\/aside>|<\/section>|$)/i) || [])[1] || "";
    const body = h.replace(/<aside[\s\S]*?(?:<\/aside>|(?=<\/section>)|$)/gi, "");
    const t = (body.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i) || [])[1];
    // a slide whose lead text is a question or a statement may have no heading: use its first line of text
    const lead = t ? "" : stripHtml(body).split("\n").find((l) => l.trim().length > 3) || "";
    return { n: i + 1, art: svgArt(body), title: t ? stripHtml(t) : lead, titleIsPlaceholder: !!t, text: stripHtml(body), notes: stripHtml(aside), pictures: (body.match(/<img\b/gi) || []).length, media: [...body.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map((m) => ({ name: m[1].split("/").pop(), id: m[1] })), charts: (body.replace(/<div\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/div>/gi, "").match(/data-chart=|<svg\b/gi) || []).length || (htmlMarks(body) ? 1 : 0) };
  });
}

/** Words a slide shows on screen: every token with a letter or digit in its title and body (notes excluded). */
export const countWords = (text) => (String(text).match(/[^\s]*[\p{L}\p{N}][^\s]*/gu) || []).length;
const withWords = (slides) => slides.map((s) => ({ ...s, words: countWords(s.text) }));

/** Slides of a deck: [{ n, title, text, notes, pictures, charts, media, words }]. */
export function readDeck(path) { return withWords(readDeckRaw(path)); }

function readDeckRaw(path) {
  if (!existsSync(path)) throw new Error(`No file or folder ${path}`);
  if (/\.pptx$/i.test(path)) return readPptx(path);
  let dir = statSync(path).isDirectory() ? path : dirname(path);
  if (/\.json$/i.test(path) || statSync(path).isDirectory()) {
    if (existsSync(join(dir, "project", "deck.json"))) dir = join(dir, "project");
    const deck = JSON.parse(readText(join(dir, "deck.json")));
    return readSections(deck.order.map((id) => readText(join(dir, "slides", `${id}.html`))));
  }
  if (/\.html?$/i.test(path)) return readSections([...readText(path).matchAll(/<section\b[\s\S]*?<\/section>/gi)].map((m) => m[0]));
  throw new Error("Give a .pptx, a /slides project folder (or its deck.json) or an .html deck.");
}

/** Pictures a deck still carries from a template: [{ n, template, art: [what it shows] }]. templates: [{ name, slides }], read with readDeck. */
export function leftoverArt(slides, templates) {
  const from = new Map();
  for (const t of templates) for (const s of t.slides) for (const a of s.art || []) if (!from.has(a.id)) from.set(a.id, { template: t.name, alt: a.alt });
  return slides.flatMap((s) => {
    const hits = (s.art || []).map((a) => from.get(a.id)).filter(Boolean);
    return hits.length ? [{ n: s.n, template: hits[0].template, art: [...new Set(hits.map((h) => h.alt || "a drawing"))] }] : [];
  });
}

const SCALE = { thousand: 1e3, k: 1e3, million: 1e6, m: 1e6, mn: 1e6, billion: 1e9, b: 1e9, bn: 1e9, trillion: 1e12, t: 1e12, tn: 1e12 };
const NUM = /(?<![\w.])(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*(thousand|million|billion|trillion|bn|mn|tn|[kmbt](?![a-z]))?/gi;

/** Every number in a text: { raw, value, scaled } (scaled applies million/billion/M/B words). */
export function numbers(text) {
  const t = String(text);
  const out = [];
  for (const m of t.matchAll(NUM)) {
    const value = parseFloat(m[1].replace(/,/g, "") + (m[2] ? "." + m[2] : ""));
    let w = m[3] ? m[3].toLowerCase() : "";
    // a lone m or k means million or thousand only after a currency sign; otherwise it is metres or a unit
    if ((w === "m" || w === "k") && !/[$€£¥]\s*$/.test(t.slice(Math.max(0, m.index - 3), m.index))) w = "";
    out.push({ raw: m[0].trim(), value, scaled: value * (SCALE[w] || 1) });
  }
  return out;
}

/** Figures on the slides (not the notes) that the source does not contain, slide by slide. */
export function traceFigures(slides, sourceText) {
  const src = numbers(sourceText);
  const have = new Set();
  for (const n of src) { have.add(n.value); have.add(n.scaled); }
  const close = (v) => [...have].some((h) => h !== 0 && Math.abs(h - v) / Math.abs(h) < 0.0005);
  const report = [];
  for (const s of slides) {
    const missing = [];
    for (const n of numbers(`${s.title}\n${s.text}`)) {
      if (n.scaled <= 10 && Number.isInteger(n.scaled)) continue; // small counts and slide numbers
      if (have.has(n.value) || have.has(n.scaled) || close(n.scaled) || close(n.value)) continue;
      if (!missing.includes(n.raw)) missing.push(n.raw);
    }
    report.push({ n: s.n, title: s.title, missing });
  }
  return report;
}

/** Pictures that appear on more than one slide: [{ name, slides: [n, ...] }]. */
export function repeatedPictures(slides) {
  const seen = new Map();
  for (const s of slides) for (const p of s.media || []) {
    const e = seen.get(p.id) || { name: p.name, slides: [] };
    if (!e.slides.includes(s.n)) e.slides.push(s.n);
    seen.set(p.id, e);
  }
  return [...seen.values()].filter((e) => e.slides.length > 1);
}

/** Plain text of a source file: markdown, text, HTML, JSON or CSV. */
export function readSource(path) {
  if (!existsSync(path)) throw new Error(`No source file ${path}`);
  const raw = readText(path);
  return /\.html?$/i.test(path) ? stripHtml(raw) : raw;
}

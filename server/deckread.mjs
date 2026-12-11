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

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&");
const paras = (xml) => [...xml.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map((m) => decode([...m[1].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((t) => t[1]).join(""))).filter((t) => t.trim());

function readPptx(file) {
  const z = unzip(readFileSync(file));
  const pres = z["ppt/presentation.xml"]?.toString() || "";
  const rels = z["ppt/_rels/presentation.xml.rels"]?.toString() || "";
  const target = Object.fromEntries([...rels.matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]));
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
    const pictures = (xml.match(/<p:pic>/g) || []).length;
    const charts = (xml.match(/c:chart /g) || []).length;
    // each picture by the content of its image, so the same photo embedded twice under two names still matches
    const relT = Object.fromEntries([...srels.matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]));
    const media = [...xml.matchAll(/<a:blip [^>]*r:embed="([^"]+)"/g)].map((m) => relT[m[1]]).filter(Boolean).map((t) => {
      const data = z[`ppt/${t.replace(/^\.\.\//, "")}`];
      return { name: t.split("/").pop(), id: data ? createHash("sha1").update(data).digest("hex") : t };
    });
    return { n: i + 1, title: titleShape ? paras(titleShape).join(" ") : texts[0] || "", titleIsPlaceholder: !!titleShape, text: [...texts, ...tables].join("\n"), notes, pictures, charts, media };
  });
}

const stripHtml = (h) => decode(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|h\d|li|tr|td|th)>/gi, "\n").replace(/<[^>]+>/g, " ")).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
function readSections(htmls) {
  return htmls.map((h, i) => {
    // the closing </aside> is optional in HTML: the notes then run to the end of the section
    const aside = (h.match(/<aside[^>]*>([\s\S]*?)(?:<\/aside>|<\/section>|$)/i) || [])[1] || "";
    const body = h.replace(/<aside[\s\S]*?(?:<\/aside>|(?=<\/section>)|$)/gi, "");
    const t = (body.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i) || [])[1];
    // a slide whose lead text is a question or a statement may have no heading: use its first line of text
    const lead = t ? "" : stripHtml(body).split("\n").find((l) => l.trim().length > 3) || "";
    return { n: i + 1, title: t ? stripHtml(t) : lead, titleIsPlaceholder: !!t, text: stripHtml(body), notes: stripHtml(aside), pictures: (body.match(/<img\b/gi) || []).length, media: [...body.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map((m) => ({ name: m[1].split("/").pop(), id: m[1] })), charts: (body.match(/data-chart=|<svg\b/gi) || []).length };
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

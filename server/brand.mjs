// Re-skin a copied template in the user's brand: each brand role (background, text, accent...) replaces the
// template colour that plays that role, and the brand's heading and body fonts replace the template's.
// A .pptx gets its theme rewritten (slides refer to theme colours and fonts, so every slide follows);
// a /slides project gets a :root block at the end of deck.css. Node built-ins only.
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as zlib from "node:zlib";
const { deflateRawSync } = zlib;
// zlib.crc32 arrived in Node 20.15 / 22.2; older Nodes use this table-driven CRC-32
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = zlib.crc32 || ((buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; });
import { unzip } from "./deckread.mjs";

export const ROLES = { background: "--bg", text: "--ink", muted: "--muted", rule: "--rule", accent: "--accent", data: "--data", surface: "--surface", dark: "--dark" };
const SLOTS = ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6"];
const hex = (v) => String(v).replace(/^#/, "").toUpperCase();

/** Checks a brand object; returns an error message or null. */
export function brandError(brand) {
  const known = [...Object.keys(ROLES), "heading", "body"];
  for (const k of Object.keys(brand)) if (!known.includes(k)) return `brand.${k} is not a brand field; use ${known.join(", ")}.`;
  for (const k of Object.keys(ROLES)) if (brand[k] != null && !/^#?[0-9a-fA-F]{6}$/.test(brand[k])) return `brand.${k} must be a hex colour like #005A4C, not "${brand[k]}".`;
  for (const k of ["heading", "body"]) if (brand[k] != null && !/^[\w .'-]{1,64}$/.test(brand[k])) return `brand.${k} must be a font name, not "${brand[k]}".`;
  return null;
}

/** The template's colour for each role, from the :root block of its deck.css. */
export function templateRoles(cssFile) {
  const css = readFileSync(cssFile, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const root = /:root\s*\{([^}]*)\}/.exec(css)?.[1] || "";
  const vars = Object.fromEntries([...root.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)].map((m) => [m[1], m[2].trim()]));
  const out = {};
  for (const [role, v] of Object.entries(ROLES)) { const m = /^#([0-9a-fA-F]{6})$/.exec(vars[v] || ""); if (m) out[role] = m[1].toUpperCase(); }
  return { colors: out, vars };
}

/** Re-skins a /slides project: colours written directly in deck.css and the slides (hex or rgb/rgba, alpha kept)
 *  that equal a template role colour become the brand's, then a :root block sets the variables and fonts.
 *  Returns the list of changes. */
export function brandSlides(projectDir, brand) {
  const cssFile = join(projectDir, "deck.css");
  const { vars, colors: roles } = templateRoles(cssFile);
  const map = new Map(), hits = new Map();
  for (const role of Object.keys(ROLES)) if (brand[role] && roles[role] && !map.has(roles[role])) map.set(roles[role], { to: hex(brand[role]), role });
  const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hit = (role) => hits.set(role, (hits.get(role) || 0) + 1);
  const recolor = (text) => text
    .replace(/#([0-9a-fA-F]{6})\b/g, (m, h) => { const f = map.get(h.toUpperCase()); if (!f) return m; hit(f.role); return `#${f.to}`; })
    .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,[^)]*)?\)/g, (m, r, g, b2, alpha) => {
      const h = [r, g, b2].map((v) => Number(v).toString(16).padStart(2, "0")).join("").toUpperCase();
      const f = map.get(h); if (!f) return m;
      hit(f.role);
      const [R, G, B] = rgb(f.to);
      return alpha ? `rgba(${R},${G},${B}${alpha})` : `rgb(${R},${G},${B})`;
    });
  const css = readFileSync(cssFile, "utf8");
  const root = /:root\s*\{[^}]*\}/.exec(css);
  // the template's own :root stays as it was; the brand :root appended below overrides it
  writeFileSync(cssFile, root ? css.slice(0, root.index + root[0].length) + recolor(css.slice(root.index + root[0].length)) : recolor(css));
  const slidesDir = join(projectDir, "slides");
  if (existsSync(slidesDir)) for (const f of readdirSync(slidesDir)) if (f.endsWith(".html")) { const p2 = join(slidesDir, f); writeFileSync(p2, recolor(readFileSync(p2, "utf8"))); }
  const set = [], changed = [];
  for (const [role, v] of Object.entries(ROLES)) if (brand[role] && (v in vars || hits.get(role))) {
    if (v in vars) set.push(`${v}:#${hex(brand[role])}`);
    const n = hits.get(role);
    changed.push(`${role} #${hex(brand[role])}${n ? ` (also ${n} colour${n > 1 ? "s" : ""} written directly in the slides or CSS)` : ""}`);
  }
  const font = (name, fallback) => `${JSON.stringify(name)}, ${fallback}`;
  if (brand.heading && "--font-display" in vars) { set.push(`--font-display:${font(brand.heading, "sans-serif")}`); changed.push(`heading font ${brand.heading}`); }
  if (brand.body) for (const v of ["--font-body", "--font"]) if (v in vars) { set.push(`${v}:${font(brand.body, "sans-serif")}`); changed.push(`body font ${brand.body}`); }
  if (set.length) appendFileSync(cssFile, `\n/* The user's brand, set by template_copy: it overrides the template's colours and fonts above. */\n:root{${set.join(";")}}\n`);
  for (const role of Object.keys(ROLES)) if (brand[role] && !changed.some((c) => c.startsWith(role + " "))) changed.push(`${role}: not used by this template`);
  return changed;
}

/** Rewrites a .pptx's theme in the brand. roles: the template's colour per role. Returns the list of changes. */
export function brandPptx(file, roles, brand) {
  const entries = unzip(readFileSync(file));
  const rels = entries["ppt/slideMasters/_rels/slideMaster1.xml.rels"]?.toString("utf8") || "";
  const themePath = "ppt/" + (/Target="\.\.\/(theme\/theme\d+\.xml)"/.exec(rels)?.[1] || "theme/theme1.xml");
  let xml = entries[themePath].toString("utf8");
  const slotHex = Object.fromEntries(SLOTS.map((s) => [s, new RegExp(`<a:${s}>\\s*<a:srgbClr val="([0-9A-Fa-f]{6})"`).exec(xml)?.[1]?.toUpperCase()]));
  const changed = [], missed = [], claimed = new Set(), fixed = new Map(), themed = new Set();
  for (const role of Object.keys(ROLES)) {
    if (!brand[role] || !roles[role]) continue;
    // a slot already set for another brand role stays with it (a template may use one colour for two roles)
    const slots = SLOTS.filter((s) => slotHex[s] === roles[role] && !claimed.has(s));
    slots.forEach((s) => claimed.add(s));
    for (const s of slots) xml = xml.replace(new RegExp(`(<a:${s}>\\s*<a:srgbClr val=")[0-9A-Fa-f]{6}`), `$1${hex(brand[role])}`);
    if (slots.length) themed.add(role);
    // the same colour painted directly (scrims, chart bars, drawn shapes) follows too, keeping its transparency
    if (!fixed.has(roles[role])) fixed.set(roles[role], { to: hex(brand[role]), role, n: 0 });
  }
  for (const name of Object.keys(entries)) {
    if (!/^ppt\/(slides|slideLayouts|slideMasters|charts)\/[^/]+\.xml$/.test(name)) continue;
    entries[name] = Buffer.from(entries[name].toString("utf8").replace(/(srgbClr val=")([0-9A-Fa-f]{6})"/g, (m, a, h) => {
      const f = fixed.get(h.toUpperCase());
      if (!f) return m;
      f.n++;
      return `${a}${f.to}"`;
    }), "utf8");
  }
  for (const role of Object.keys(ROLES)) {
    if (!brand[role]) continue;
    const f = [...fixed.values()].find((x) => x.role === role);
    if (themed.has(role) || f?.n) changed.push(`${role} #${hex(brand[role])}`);
    else missed.push(role);
  }
  if (brand.heading) { xml = xml.replace(/(<a:majorFont>\s*<a:latin typeface=")[^"]*/, `$1${brand.heading}`); changed.push(`heading font ${brand.heading}`); }
  if (brand.body) { xml = xml.replace(/(<a:minorFont>\s*<a:latin typeface=")[^"]*/, `$1${brand.body}`); changed.push(`body font ${brand.body}`); }
  entries[themePath] = Buffer.from(xml, "utf8");
  writeFileSync(file, zip(entries));
  return { changed, missed };
}

/** A zip of { name: Buffer } entries, deflated, in the given order. */
export function zip(entries) {
  const locals = [], centrals = [];
  let offset = 0;
  for (const [name, data] of Object.entries(entries)) {
    const n = Buffer.from(name, "utf8"), comp = deflateRawSync(data), crc = crc32(data) >>> 0;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8);
    h.writeUInt32LE(0x00210000, 10); h.writeUInt32LE(crc, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(data.length, 22);
    h.writeUInt16LE(n.length, 26); h.writeUInt16LE(0, 28);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
    c.writeUInt32LE(0x00210000, 12); c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(n.length, 28); c.writeUInt32LE(offset, 42);
    locals.push(h, n, comp); centrals.push(c, n);
    offset += 30 + n.length + comp.length;
  }
  const cd = Buffer.concat(centrals), end = Buffer.alloc(22);
  const count = Object.keys(entries).length;
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

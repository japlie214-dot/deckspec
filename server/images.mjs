// Free-to-use images for slides: Wikimedia Commons (free licences and public domain, including simple logos)
// and Openverse (openly licensed images from many sites). Only runs when an agent calls image_search or image_save;
// the search words go to those two services and nothing else is sent.
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { inProject } from "./paths.mjs";

const UA = "deckspec/0.7 (+https://github.com/japlie214-dot/deckspec)";
const strip = (h) => String(h || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const TIMEOUT = 15000;

async function getJson(url) {
  const r = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT) });
  if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
  return r.json();
}

async function commons(q, kind, limit) {
  const words = kind === "logo" ? `${q} logo` : q;
  const filter = kind === "photo" ? " filetype:bitmap" : kind === "logo" || kind === "icon" ? " filetype:drawing|bitmap" : "";
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=${limit * 2}` +
    `&gsrsearch=${encodeURIComponent(words + filter)}&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=500&origin=*`;
  const pages = Object.values((await getJson(u)).query?.pages || {}).sort((a, b) => a.index - b.index);
  if (kind === "logo") { // drawn logos named as logos first
    const score = (p) => (/logo/i.test(p.title) ? 0 : 2) + (/\.svg$/i.test(p.title) ? 0 : 1);
    pages.sort((a, b) => score(a) - score(b) || a.index - b.index);
  }
  const out = [];
  for (const p of pages) {
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    const m = ii.extmetadata || {};
    const license = strip(m.LicenseShortName?.value) || "see source page";
    if (/fair use|non-free/i.test(license)) continue;
    const vector = ii.mime === "image/svg+xml";
    if (!/^image\/(jpeg|png|svg\+xml|gif)$/.test(ii.mime)) continue;
    const author = strip(m.Artist?.value) || "unknown";
    out.push({
      source: "Wikimedia Commons", title: strip(m.ObjectName?.value) || p.title.replace(/^File:/, "").replace(/\.\w+$/, ""),
      author, license, license_url: m.LicenseUrl?.value || null, page_url: ii.descriptionurl,
      // SVGs and very large files come as a 1600 px PNG/JPEG render that every builder can place
      download_url: vector || ii.width > 3000 ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.title.replace(/^File:/, ""))}?width=1600` : ii.url,
      thumb_url: ii.thumburl, width: ii.width, height: ii.height,
      notes: /trademark/i.test(m.Categories?.value || "") || kind === "logo" ? "trademark: use only to refer to its owner, unaltered" : undefined,
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function openverse(q, kind, limit) {
  if (kind === "logo") return []; // Openverse is photos and illustrations; logos come from Commons
  const cat = kind === "photo" ? "&category=photograph" : kind === "icon" ? "&category=illustration" : "";
  const u = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=${limit}&license_type=commercial,modification&mature=false${cat}`;
  const res = (await getJson(u)).results || [];
  return res.map((r) => ({
    source: `Openverse (${r.source})`, title: r.title || "untitled", author: r.creator || "unknown",
    license: `${String(r.license).toUpperCase() === "CC0" || r.license === "pdm" ? r.license.toUpperCase() : `CC ${String(r.license).toUpperCase()}`} ${r.license_version || ""}`.trim(),
    license_url: r.license_url, page_url: r.foreign_landing_url, download_url: r.url, thumb_url: `https://api.openverse.org/v1/images/${r.id}/thumb/`,
    width: r.width, height: r.height,
  }));
}

const credit = (r) => `"${r.title}" by ${r.author}, ${r.license}${r.license_url ? ` (${r.license_url})` : ""}, via ${r.source}: ${r.page_url}`;

export async function imageSearch({ q, kind = "any", limit = 6, thumbnails = 4 }, cache) {
  const per = Math.max(2, Math.ceil(limit / (kind === "logo" ? 1 : 2)));
  const settled = await Promise.allSettled([commons(q, kind, per), openverse(q, kind, per)]);
  const errors = settled.filter((s) => s.status === "rejected").map((s) => s.reason.message);
  const all = [];
  const [a, b] = settled.map((s) => (s.status === "fulfilled" ? s.value : []));
  for (let i = 0; all.length < limit && (i < a.length || i < b.length); i++) { if (a[i]) all.push(a[i]); if (b[i] && all.length < limit) all.push(b[i]); }
  const results = all.map((r, i) => {
    const id = `img-${Date.now().toString(36)}-${i + 1}`;
    const item = { id, ...r, credit: credit(r) };
    cache.set(id, item);
    return item;
  });
  const thumbs = [];
  for (const r of results.slice(0, thumbnails)) {
    try {
      const t = await fetch(r.thumb_url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(TIMEOUT) });
      const type = (t.headers.get("content-type") || "").split(";")[0];
      if (t.ok && /^image\/(png|jpeg|gif|webp)$/.test(type)) thumbs.push({ id: r.id, data: Buffer.from(await t.arrayBuffer()).toString("base64"), mimeType: type });
    } catch { /* a missing thumbnail is fine */ }
  }
  return { q, kind, results, errors, thumbs };
}

const EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/gif": ".gif", "image/webp": ".webp", "image/svg+xml": ".svg" };

export async function imageSave({ id, url, credit: given, to = "deck/images", name }, cache, projectDir) {
  const hit = id ? cache.get(id) : null;
  if (id && !hit) throw new Error(`No search result ${id} in this session. Search again, or pass url and credit.`);
  const src = hit?.download_url || url;
  if (!src || !/^https:\/\//.test(src)) throw new Error("Give the id of an image_search result, or an https url with its credit.");
  const base = resolve(projectDir);
  const dir = inProject(base, to, "deck/images");
  const rel = relative(base, dir);
  if (rel.startsWith("..") || isAbsolute(rel)) throw new Error(`"${to}" is outside the project folder ${base}.`);
  const r = await fetch(src, { headers: { "user-agent": UA }, redirect: "follow", signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`Download failed: ${r.status}`);
  const type = (r.headers.get("content-type") || "").split(";")[0];
  if (!EXT[type]) throw new Error(`Not an image (${type || "unknown type"}).`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 25e6) throw new Error("Image is over 25 MB.");
  mkdirSync(dir, { recursive: true });
  const stem = (name || hit?.title || "image").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "image";
  let file = join(dir, stem + EXT[type]);
  for (let i = 2; existsSync(file); i++) file = join(dir, `${stem}-${i}${EXT[type]}`);
  writeFileSync(file, buf);
  const line = hit?.credit || given || `Source: ${src}`;
  appendFileSync(join(dir, "CREDITS.md"), `- ${file.slice(dir.length + 1)}: ${line}\n`);
  return { file, credit: line, bytes: buf.length, type, license: hit?.license || null, notes: hit?.notes };
}

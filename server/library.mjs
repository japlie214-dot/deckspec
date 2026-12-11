// Loads deckspec libraries (built-in and the project's own) into plain objects.
// An Inspiration lives in <library>/inspirations/<id>/ with inspiration.json (free tags, density, and each
// slide's title and kind), character.md (what it believes, how it shows), slides/s<N>.png and thumb.png.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const KINDS = [ // slide kind from the specimen's slide comment; first match wins
  ["cover", ["cover"]],
  ["section opener", ["section", "divider"]],
  ["hero number", ["hero number"]],
  ["headline figures", ["kpi", "outcome", "results", "method"]],
  ["line over time", ["trend", "annotated line", "small multiples"]],
  ["bridge", ["bridge"]],
  ["ranked bars", ["ranked", "burn and runway"]],
  ["table", ["table", "p&l"]],
  ["comparison", ["comparison", "before / after", "plans", "honest review"]],
  ["2x2 matrix", ["matrix"]],
  ["timeline", ["timeline", "roadmap"]],
  ["process", ["process", "how it works", "the steps"]],
  ["specialist chart", ["heat strip", "dumbbell", "segments", "uncertainty"]],
  ["quote", ["quote", "voice"]],
  ["people", ["people"]],
  ["teaching", ["worked example", "check yourself", "answer", "goals"]],
  ["showcase", ["selected work", "case study"]],
  ["list of points", ["limits", "asks"]],
  ["closing and ask", ["closing", "close", "the ask", "contact", "practice", "next experiment", "recommendation"]],
];
export const SLIDE_KINDS = KINDS.map(([k]) => k);

export function slideKind(label) {
  const low = label.toLowerCase();
  for (const [name, keys] of KINDS) if (keys.some((k) => low.includes(k))) return name;
  return "other";
}

const read = (p) => readFileSync(p, "utf8");
const section = (md, heading) => {
  const m = md.match(new RegExp(`^## ${heading}\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m"));
  return m ? m[1].trim() : "";
};
const bullets = (block) => block.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2).trim());
const strip = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

export function parseCharacter(md) {
  const paras = md.split(/\n\s*\n/);
  const palette = (md.match(/\*\*The (?:specimen's )?palette:\*\*(.*)/) || [, ""])[1].replace(/`/g, "").trim();
  return {
    name: paras[0].replace(/^#\s*/, "").trim(),
    summary: (paras.find((p, i) => i > 0 && !p.startsWith("**") && !p.startsWith("#")) || "").trim(),
    believes: bullets(section(md, "What it believes")),
    shows: bullets(section(md, "How it shows")),
    palette,
  };
}

export function parseDeck(html) {
  const labels = {};
  for (const m of html.matchAll(/<!--\s*\d+\s*·\s*(.*?)\s*-->\s*<section[^>]*id="(s\d+)"/g)) labels[m[2]] = m[1];
  const slides = [];
  for (const m of html.matchAll(/<section class="[^"]*" id="(s\d+)"[^>]*>([\s\S]*?)<\/section>/g)) {
    const t = m[2].match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>|<blockquote>([\s\S]*?)<cite/);
    slides.push({ id: m[1], title: t ? strip(t[1] || t[2] || "") : "", kind: slideKind(labels[m[1]] || "") });
  }
  const swatches = [...html.matchAll(/--(bg|surface|ink|muted|accent|data|dark):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => ({ role: m[1], hex: m[2].toUpperCase() }));
  return { slides, swatches };
}

/** Loads one library folder. source is "built-in" or "project". Missing folders give an empty list. */
export function loadLibrary(root, source) {
  const dir = join(root, "inspirations");
  if (!existsSync(dir)) return [];
  const out = [];
  for (const id of readdirSync(dir).sort()) {
    const folder = join(dir, id);
    if (!statSync(folder).isDirectory() || !existsSync(join(folder, "inspiration.json"))) continue;
    try {
      const tags = JSON.parse(read(join(folder, "inspiration.json")));
      // inspiration.md is the full teaching text; character.md is the older, shorter form.
      const textFile = ["inspiration.md", "character.md"].map((f) => join(folder, f)).find(existsSync);
      const text = textFile ? read(textFile) : "";
      const character = text ? parseCharacter(text) : { name: id, summary: "", believes: [], shows: [], palette: "" };
      const lessons = bullets(section(text, "Design lessons"));
      const slideDir = join(folder, "slides");
      const pngs = existsSync(slideDir) ? readdirSync(slideDir).filter((f) => f.endsWith(".png")).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : [];
      const slides = tags.slides?.length ? tags.slides : pngs.map((f) => ({ id: f.replace(/\.png$/, ""), title: "", kind: "other" }));
      const ids = slides.map((s) => s.id);
      const featured = (tags.featured || []).filter((f) => ids.includes(f));
      const file = (...p) => (existsSync(join(folder, ...p)) ? join(folder, ...p) : null);
      out.push({
        id, source, folder,
        name: tags.name || character.name,
        summary: tags.summary || character.summary,
        believes: character.believes, shows: character.shows.length ? character.shows : lessons, palette: character.palette, lessons,
        swatches: tags.swatches?.length ? tags.swatches : themeSwatches(tags.theme),
        theme: tags.theme || null, argument: tags.argument || null,
        tags: (tags.tags || []).map(String), density: ["dense", "medium", "sparse"].includes(tags.density) ? tags.density : "medium",
        slides: slides.map((s) => ({ ...s, image: pngs.includes(`${s.id}.png`) ? join(slideDir, `${s.id}.png`) : null })),
        featured: featured.length ? featured : ids.slice(0, 4),
        thumb: file("thumb.png"),
        templates: { pptx: file("template.pptx"), html: file("template.html"), slides: file("template", "project") },
        characterText: text,
      });
    } catch (err) {
      out.push({ id, source, error: String(err.message || err) });
    }
  }
  return out;
}


const ROLE = { dk1: "ink", lt1: "ground", dk2: "deep", lt2: "light", accent1: "accent", accent2: "second", accent3: "third", accent4: "fourth" };
/** Palette chips from a schema-3 theme when inspiration.json lists no swatches. */
function themeSwatches(theme) {
  const c = theme?.colors || {};
  const out = Object.entries(ROLE).filter(([k]) => c[k]).map(([k, role]) => ({ role, hex: `#${String(c[k]).toUpperCase()}` }));
  if (theme?.ground && !out.some((s) => s.hex === `#${theme.ground.toUpperCase()}`)) out.unshift({ role: "ground", hex: `#${theme.ground.toUpperCase()}` });
  return out;
}

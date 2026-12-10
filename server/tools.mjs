// deckspec's MCP tools. The same handlers serve Claude (stdio) and the web app (HTTP /mcp).
// Claude reads `content`: short text plus images, written for an agent. The web app reads `structuredContent`:
// the same answer as data, with URLs and a tag cloud an agent doesn't need.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";

const png = (path) => ({ type: "image", data: readFileSync(path).toString("base64"), mimeType: "image/png" });
const text = (t) => ({ type: "text", text: t });
const err = (message) => ({ content: [text(message)], structuredContent: { error: message }, isError: true });
const READ = { readOnlyHint: true, idempotentHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const DENSITY = { type: "string", enum: ["dense", "medium", "sparse"], description: "dense: read closely. sparse: one point at a time." };

export function toolDefinitions() {
  return [
    {
      name: "inspiration_search",
      title: "Find deck inspiration",
      description: "Search deckspec's curated sample decks (Inspirations) before designing a deck. Describe the deck in plain words: what it is for, who sees it, how it is seen, how it should feel. Returns a best fit and a deliberate contrast with their thumbnails and why each matched, then other matches.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          q: { type: "string", description: "The deck in plain words, e.g. 'investor update for the board, read before the meeting, calm and exact'." },
          limit: { type: "integer", minimum: 1, maximum: 24, default: 5 },
          source: { type: "string", enum: ["built-in", "project"], description: "Search one library only." },
          images: { type: "boolean", default: true, description: "Thumbnails of the best fit and contrast." },
        },
      },
      annotations: READ,
    },
    {
      name: "inspiration_get",
      title: "Study an Inspiration",
      description: "Open one Inspiration to study before building: what it believes, how it shows, its palette, and its slides as images. Take its temperament and where it spends emphasis; never copy coordinates.",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["id"],
        properties: {
          id: { type: "string", description: "From inspiration_search." },
          source: { type: "string", enum: ["built-in", "project"] },
          slides: { type: "array", items: { type: "string" }, description: "Only these slides as images, e.g. [\"s1\",\"s4\"]. Default: all." },
          images: { type: "boolean", default: true },
        },
      },
      annotations: READ,
    },
    {
      name: "inspiration_save",
      title: "Save a deck as an Inspiration",
      description: "Add a deck the user owns to this project's library so it is recommended alongside the built-in ones. Ask the user to confirm the deck is theirs, render its slides to PNG with the builder, then describe and tag it in plain words.",
      inputSchema: {
        type: "object", additionalProperties: false,
        required: ["id", "name", "summary", "slides_dir", "tags", "density", "owner_confirmed"],
        properties: {
          id: { type: "string", pattern: "^[a-z][a-z0-9-]{1,40}$", description: "Short kebab-case id." },
          name: { type: "string", minLength: 1 },
          summary: { type: "string", minLength: 1, description: "Its character in one or two sentences." },
          slides_dir: { type: "string", description: "Folder of the slide images (PNG), named in slide order, anywhere on this machine (e.g. a PowerPoint export). Only PNGs are copied." },
          slide_titles: { type: "array", items: { type: "string" }, description: "Each slide's title, in order." },
          tags: { type: "array", minItems: 3, items: { type: "string", minLength: 1 }, description: "Words people would search with: occasions, audiences, how it is seen, mood, look. E.g. 'partner briefing', 'customers', 'presented live', 'calm', 'dark slides'." },
          density: DENSITY,
          believes: { type: "array", items: { type: "string" }, description: "What it believes, a few lines." },
          shows: { type: "array", items: { type: "string" }, description: "How that shows on the slides." },
          palette: { type: "string", description: "Colours and typefaces in words." },
          owner_confirmed: { type: "boolean", description: "true once the user has confirmed the deck is theirs to keep." },
        },
      },
      annotations: WRITE,
    },
    {
      name: "deckspec_guide",
      title: "deckspec guide",
      description: "deckspec's guidance by topic. workflow: the steps for a deck. storyline, titles, evidence: planning the argument. speaker-notes: the notes format. principles: design reasoning. tells: machine-made patterns, for reviewing finished slides only. curation: what earns a place in a library. status: search engine, libraries and memb.",
      inputSchema: { type: "object", additionalProperties: false, required: ["topic"], properties: { topic: { type: "string", enum: Object.keys(GUIDES) } } },
      annotations: READ,
    },
  ];
}

const GUIDES = {
  workflow: null, storyline: ["references/storyline/template.md", "storylines"], titles: ["references/storyline/title-rewrites.md"],
  evidence: ["references/storyline/evidence.md"], "speaker-notes": null, principles: ["../principles/SKILL.md"],
  tells: ["../principles/references/tells.md"], curation: ["references/curation.md"], status: null,
};

export const WORKFLOW = `# Making a deck with deckspec

1. Work in the user's slide builder (/slides or /pptx) by its own rules.
2. Storyline: write one action title per slide (a claim the slide proves) and the evidence that proves it. Show the user the titles alone, in order, and ask once whether the argument lands. Topics storyline, titles and evidence help.
3. Search: inspiration_search with the deck described in plain words. Show the best fit and the contrast with their thumbnails and why. Take the best fit if the user has no preference.
4. Study: inspiration_get the chosen one.
5. Build every slide in the builder, in the Inspiration's spirit, with each slide's notes in its speaker notes.
6. Review the rendered slides: each proves its title, the deck has a direction of its own, nothing looks machine-made (topic tells, read only now). Fix and re-render.`;

export const SPEAKER_NOTES = `# Speaker notes

Each slide's notes go in the builder's speaker notes:

<What the presenter says: 2 to 4 plain sentences that walk the audience to the claim.>

Evidence: <what the slide shows that proves the title> · Source: <where the figures come from, or [placeholder]>

The talk track comes first. Missing figures stay as [placeholders] and are listed for the user.`;

const ref = (r) => `${r.name} (id ${r.id}${r.source === "project" ? ", your library" : ""})`;
const unknown = (engine, id) => err(`No Inspiration "${id}". Ids: ${engine.items.map((i) => i.id).join(", ")}.`);
const settle = (memb) => (memb ? Promise.race([memb.ready, new Promise((r) => setTimeout(r, 3000))]) : null);

export async function callTool(name, args, ctx) {
  const { engine, memb } = ctx;
  args = args || {};

  if (name === "inspiration_search") {
    let found = { meaning: new Map() }, membNote;
    if (memb) {
      try { await settle(memb); found = await memb.search(args.q); }
      catch (e) { membNote = `memb search failed, keywords only: ${e.message}`; }
    }
    const result = engine.search(args, found);
    if (membNote) result.note = membNote;
    result.tag_cloud = engine.tagCloud();
    for (const r of result.results) r.thumb_url = `/library/${r.source}/${r.id}/thumb.png`;

    const lines = [];
    if (!result.q) lines.push("Describe the deck in q: what it is for, who sees it, how it is seen, how it should feel. Listing all Inspirations:");
    else if (!result.results.length) lines.push(`No Inspiration matches "${result.q}". Describe the deck differently, or more broadly.`);
    for (const r of result.results) {
      const head = r.role === "best fit" ? "Best fit" : r.role === "contrast" ? "Contrast" : "Also";
      lines.push(`${head}: ${ref(r)}, ${r.density}. ${r.summary}\n  Why: ${r.why.join("; ")}.`);
    }
    lines.push(`${result.total} of ${engine.items.length} matched by ${result.ranking}.${membNote ? ` ${membNote}.` : ""} Next: inspiration_get an id to study it.`);
    const content = [text(lines.join("\n"))];
    if (args.images !== false) {
      for (const r of result.results.filter((x) => x.role)) {
        const item = engine.get(r.id, r.source);
        if (item?.thumb) { content.push(text(`${r.role === "best fit" ? "Best fit" : "Contrast"}: ${r.name}`)); content.push(png(item.thumb)); }
      }
    }
    return { content, structuredContent: result };
  }

  if (name === "inspiration_get") {
    const item = engine.get(args.id, args.source);
    if (!item) return unknown(engine, args.id);
    const data = {
      id: item.id, source: item.source, name: item.name, summary: item.summary, believes: item.believes, shows: item.shows,
      palette: item.palette, swatches: item.swatches, tags: item.tags, density: item.density,
      slides: item.slides.map((s) => ({ id: s.id, title: s.title, kind: s.kind, image_url: s.image ? `/library/${item.source}/${item.id}/slides/${s.id}.png` : null })),
    };
    const body = [
      `# ${ref(item)}`, item.summary, `${item.density} · ${item.tags.join(", ")}`,
      item.believes.length && `What it believes:\n${item.believes.map((b) => `- ${b}`).join("\n")}`,
      item.shows.length && `How it shows:\n${item.shows.map((b) => `- ${b}`).join("\n")}`,
      item.palette && `Palette: ${item.palette}`,
      `Slides:\n${item.slides.map((s) => `- ${s.id} ${s.kind}: ${s.title}`).join("\n")}`,
      "Take its temperament and where it spends emphasis, through your builder's own means. Notes go in each slide's speaker notes (deckspec_guide speaker-notes).",
    ].filter(Boolean).join("\n\n");
    const content = [text(body)];
    if (args.images !== false) {
      const wanted = args.slides?.length ? item.slides.filter((s) => args.slides.includes(s.id)) : item.slides;
      for (const s of wanted) if (s.image) { content.push(text(`${s.id} · ${s.kind}`)); content.push(png(s.image)); }
    }
    return { content, structuredContent: data };
  }

  if (name === "inspiration_save") return saveInspiration(args, ctx);

  if (name === "deckspec_guide") {
    if (args.topic === "status") { const s = ctx.status(); return { content: [text(JSON.stringify(s))], structuredContent: s }; }
    if (args.topic === "workflow") return { content: [text(WORKFLOW)], structuredContent: { topic: "workflow", text: WORKFLOW } };
    if (args.topic === "speaker-notes") return { content: [text(SPEAKER_NOTES)], structuredContent: { topic: "speaker-notes", text: SPEAKER_NOTES } };
    const paths = GUIDES[args.topic];
    if (!paths) return err(`Unknown topic. Topics: ${Object.keys(GUIDES).join(", ")}.`);
    const parts = [];
    for (const p of paths) {
      if (p === "storylines") {
        const dir = join(ctx.skillRoot, "library", "storylines");
        for (const f of readdirSync(dir).sort()) parts.push(readFileSync(join(dir, f), "utf8"));
      } else parts.push(readFileSync(join(ctx.skillRoot, p), "utf8").replace(/^---\n[\s\S]*?\n---\n+/, "")); // no skill frontmatter
    }
    const out = parts.join("\n\n---\n\n");
    return { content: [text(out)], structuredContent: { topic: args.topic, text: out } };
  }

  return err(`Unknown tool ${name}.`);
}

async function saveInspiration(a, ctx) {
  if (a.owner_confirmed !== true) return err("Ask the user to confirm the deck is theirs to keep, then call again with owner_confirmed: true.");
  // The schema check runs first; these keep the write safe even if it is bypassed.
  if (!/^[a-z][a-z0-9-]{1,40}$/.test(a.id || "")) return err(`id "${a.id}" must be kebab-case, e.g. harbor-house.`);
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(a.id)) return err(`id "${a.id}" is a reserved device name on Windows. Pick another id.`);
  if (!a.name?.trim() || !a.summary?.trim()) return err("Give a name and a one- or two-sentence summary.");
  const tags = [...new Set((a.tags || []).map((t) => String(t).trim()).filter(Boolean))];
  if (tags.length < 3) return err("Give at least three tags: words people would search with.");
  if (!["dense", "medium", "sparse"].includes(a.density)) return err("density must be dense, medium or sparse.");
  if (!a.slides_dir || !existsSync(a.slides_dir)) return err(`No folder ${a.slides_dir}. Render the deck's slides to PNG with the builder first.`);
  const imgs = readdirSync(a.slides_dir).filter((f) => f.toLowerCase().endsWith(".png")).sort((x, y) => x.localeCompare(y, undefined, { numeric: true }));
  if (!imgs.length) return err(`No PNG images in ${a.slides_dir}.`);
  const base = resolve(ctx.projectLibrary, "inspirations");
  const folder = resolve(base, a.id);
  const rel = relative(base, folder);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) return err(`id "${a.id}" would leave the library folder.`);
  if (existsSync(folder)) return err(`The project library already has "${a.id}". Pick another id.`);
  mkdirSync(join(folder, "slides"), { recursive: true });
  imgs.forEach((f, i) => copyFileSync(join(a.slides_dir, f), join(folder, "slides", `s${i + 1}.png`)));
  copyFileSync(join(a.slides_dir, imgs[0]), join(folder, "thumb.png"));
  const slides = imgs.map((f, i) => ({ id: `s${i + 1}`, title: a.slide_titles?.[i] || "", kind: "other" }));
  writeFileSync(join(folder, "inspiration.json"), JSON.stringify({ schema: 2, id: a.id, name: a.name, summary: a.summary, tags, density: a.density, slides }, null, 2) + "\n");
  writeFileSync(join(folder, "character.md"), `# ${a.name}\n\n${a.summary}\n\n## What it believes\n${(a.believes || []).map((b) => `- ${b}`).join("\n")}\n\n## How it shows\n${(a.shows || []).map((b) => `- ${b}`).join("\n")}\n\n**The palette:** ${a.palette || ""}\n`);
  ctx.reload();
  await ctx.memb?.syncing;
  return { content: [text(`Saved ${a.name} to the project library (${imgs.length} slides). inspiration_search now finds it, marked as your library; inspiration_get ${a.id} shows it.`)], structuredContent: { saved: a.id, folder, slides: imgs.length } };
}

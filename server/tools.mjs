// deckspec's MCP tools. The same handlers serve Claude (stdio) and the web app (HTTP /mcp).
// Claude reads `content`: short text plus images, written for an agent. The web app reads `structuredContent`:
// the same answer as data, with URLs and a tag cloud an agent doesn't need.
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, isAbsolute, join, relative, resolve } from "node:path";
import { imageSave, imageSearch } from "./images.mjs";
import { checkLayout, layoutLines } from "./layout.mjs";
import { allSmallLine, isAllSmall, isSmallVisual, smallVisualLine, leftoverArt, readDeck, readSource, repeatedPictures, traceFigures } from "./deckread.mjs";
import { renderDeck } from "./render.mjs";
import { inProject } from "./paths.mjs";
import { brandError, brandPptx, brandSlides, templateRoles } from "./brand.mjs";

const png = (path) => ({ type: "image", data: readFileSync(path).toString("base64"), mimeType: "image/png" });
const text = (t) => ({ type: "text", text: t });
const err = (message) => ({ content: [text(message)], structuredContent: { error: message }, isError: true });
const READ = { readOnlyHint: true, idempotentHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const DENSITY = { type: "string", enum: ["dense", "medium", "sparse"], description: "dense: read closely. sparse: one point at a time." };

export function toolDefinitions(ctx = {}) {
  const proj = ctx.projectDir ? ` (${ctx.projectDir})` : "";
  return [
    {
      name: "inspiration_search",
      title: "Find deck inspiration",
      description: "Search deckspec's curated sample decks (Inspirations) before designing a deck. Describe the deck in plain words: what it is for, who sees it, how it is seen, how it should feel, and the shape of its main evidence (parts of one whole, a flow from here to there, a ranking that changed, two groups compared, people out of a hundred, how often, one long trend, a process, or none). Returns a best fit and a deliberate contrast with their thumbnails and why each matched, then other matches.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          q: { type: "string", description: "The deck in plain words, e.g. 'investor update for the board, read before the meeting, calm and exact; main evidence: where the money goes, a flow from revenue to costs'. Not needed when the user already named an Inspiration: open that one with inspiration_get." },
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
      description: "Open one Inspiration before building. When the user names one ('use Civic'), start here with that name and skip the search. Returns its full teaching text (what it believes, the design lessons behind its layout, type and colour, slide by slide), four featured slides as images, and the paths to its templates: an editable .pptx for /pptx and a /slides project (plus one HTML file).",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["id"],
        properties: {
          id: { type: "string", description: "The Inspiration's id or name, e.g. civic or Town Hall: from inspiration_search, or as the user named it." },
          source: { type: "string", enum: ["built-in", "project"] },
          slides: { type: "array", items: { type: "string" }, description: "Slide ids to show as images instead of the four featured ones, e.g. [\"margin-bridge\"], or [\"all\"]." },
          images: { type: "boolean", default: true },
        },
      },
      annotations: READ,
    },
    {
      name: "deck_render",
      title: "Render a /slides or HTML deck to images",
      description: "Render every slide of a finished /slides project or .html deck to a PNG through a headless browser and show them, so you can look at what the audience will see. For a .pptx use ppt-mcp (bundled with deckspec): ppt_export_images, or ppt_get_slide_preview for one slide. Look at each image for overflow, collisions, unreadable text and anything machine-made (deckspec_guide review), fix, and render again.",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["deck"],
        properties: {
          deck: { type: "string", description: `Path to the deck, absolute or relative to the project folder${proj}.` },
          to: { type: "string", description: "Folder for the PNGs, relative to the project folder. Default: deck-render" },
          slides: { type: "array", items: { type: "integer", minimum: 1 }, description: "Slide numbers to show as images (all are rendered to files). Default: all, up to 16." },
          width: { type: "integer", minimum: 480, maximum: 1920, default: 960 },
        },
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    {
      name: "deck_check",
      title: "Check a finished deck",
      description: "Read a finished deck back for a last check: its titles alone (do they make the argument?), which slides lack speaker notes, and, given the source file, every figure on the slides that the source does not contain. For a .pptx it also has PowerPoint measure the layout (a copy, opened without a window) and lists text that runs into other text, off its panel or off the slide: run it again after fixing. Takes a .pptx, a /slides project folder or an .html deck. A flagged figure is not necessarily wrong (it may be your own arithmetic or rounding), but each one should be one you can defend.",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["deck"],
        properties: {
          deck: { type: "string", description: `Path to the deck, absolute or relative to the project folder${proj}.` },
          source: { type: "string", description: "Path to the source material (markdown, text or HTML) to trace figures against." },
          max_words: { type: "integer", minimum: 1, maximum: 500, description: "A word budget per slide (on screen, notes excluded): slides over it are listed." },
        },
      },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    {
      name: "image_search",
      title: "Find free-to-use images",
      description: "Find photos, illustrations and logos that may be used in slides, from Wikimedia Commons and Openverse (free licences, public domain, commercial use allowed). Each result has its licence and a ready credit line; the first few come with thumbnails. Use a real photo only where it helps the point; credit it on the slide or in the notes.",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["q"],
        properties: {
          q: { type: "string", minLength: 2, description: "What the picture shows, in plain words, e.g. 'James Webb telescope mirror' or 'Nvidia'." },
          kind: { type: "string", enum: ["any", "photo", "logo", "icon"], default: "any" },
          limit: { type: "integer", minimum: 1, maximum: 12, default: 6 },
          thumbnails: { type: "integer", minimum: 0, maximum: 6, default: 4 },
        },
      },
      annotations: { readOnlyHint: true, idempotentHint: false, openWorldHint: true },
    },
    {
      name: "image_save",
      title: "Save a found image into the project",
      description: "Download an image_search result into the user's project folder (default deck/images) and add its credit line to CREDITS.md there. Returns the file path and the credit to show.",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          id: { type: "string", description: "An image_search result id." },
          url: { type: "string", description: "Instead of id: an https image url you have the right to use." },
          credit: { type: "string", description: "With url: its credit line." },
          to: { type: "string", description: `A folder relative to the project folder${proj}. Default: deck/images` },
          name: { type: "string", description: "File name without extension." },
        },
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    {
      name: "template_copy",
      title: "Copy an Inspiration's template into the project",
      description: "Copy an Inspiration's template into the user's project folder to adapt it: format pptx (an editable PowerPoint for /pptx), slides (a /slides project folder) or html (one file). Returns the new paths. Never overwrites. If the user has a brand (a brand guide, colours, fonts), pass it as brand and the copy comes out in the brand's colours and fonts, ready to adapt.",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["id", "format"],
        properties: {
          id: { type: "string", description: "The Inspiration's id or name, e.g. civic or Town Hall: from inspiration_search, or as the user named it." },
          source: { type: "string", enum: ["built-in", "project"] },
          format: { type: "string", enum: ["pptx", "slides", "html"] },
          to: { type: "string", description: `A folder relative to the project folder${proj}, e.g. "deck". Default: deck` },
          brand: {
            type: "object", additionalProperties: false,
            description: "The user's brand. Each colour replaces the template colour playing that role; roles left out keep the template's. Hex colours like #005A4C.",
            properties: {
              heading: { type: "string", description: "Font for titles, e.g. Trebuchet MS." },
              body: { type: "string", description: "Font for text, e.g. Verdana." },
              background: { type: "string" }, text: { type: "string" }, muted: { type: "string", description: "Secondary text, sources." },
              rule: { type: "string", description: "Hairlines and dividers." }, accent: { type: "string", description: "The one highlight colour." },
              data: { type: "string", description: "Context bars and secondary marks." }, surface: { type: "string", description: "Panels and cards." },
              dark: { type: "string", description: "Ground of dark slides such as a full-colour cover." },
            },
          },
        },
      },
      annotations: WRITE,
    },
    {
      name: "inspiration_save",
      title: "Save a deck as an Inspiration",
      description: "Add a deck the user owns to this project's library so it is recommended alongside the built-in ones. Ask the user to confirm the deck is theirs, render its slides to PNG with the builder, then describe and tag it in plain words.",
      inputSchema: {
        type: "object", additionalProperties: false,
        required: ["id", "name", "summary", "tags", "density", "owner_confirmed"],
        properties: {
          id: { type: "string", pattern: "^[a-z][a-z0-9-]{1,40}$", description: "Short kebab-case id." },
          name: { type: "string", minLength: 1 },
          summary: { type: "string", minLength: 1, description: "Its character in one or two sentences." },
          deck: { type: "string", description: "The deck itself: a .pptx, a /slides project folder or an .html deck. deckspec renders its slides and keeps a copy as the Inspiration's template, so the team can start new decks from it. Give this or slides_dir." },
          slides_dir: { type: "string", description: "Instead of deck: a folder of slide images (PNG), named in slide order (e.g. a PowerPoint export). Only PNGs are copied." },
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
      description: "deckspec's guidance by topic. workflow: the steps for a deck. arguments: the five ways a deck can argue (pyramid, narrative, instructional, showcase, briefing). storyline, titles, evidence: planning the argument. review: checking rendered slides. speaker-notes: the notes format. principles: design reasoning. tells: machine-made patterns, for reviewing finished slides only. curation: what earns a place in a library. status: search engine, libraries and memb.",
      inputSchema: { type: "object", additionalProperties: false, required: ["topic"], properties: { topic: { type: "string", enum: Object.keys(GUIDES) } } },
      annotations: READ,
    },
  ];
}

const GUIDES = {
  workflow: null, arguments: ["references/storyline/arguments.md"], storyline: ["references/storyline/template.md", "storylines"], titles: ["references/storyline/title-rewrites.md"], review: ["references/review.md"],
  evidence: ["references/storyline/evidence.md"], "speaker-notes": null, principles: ["../principles/SKILL.md"],
  tells: ["../principles/references/tells.md"], curation: ["references/curation.md"], status: null,
};

export const WORKFLOW = `# Making a deck with deckspec

For a short deck (up to about 8 slides) do steps 2 to 6 quickly; never skip 3 and 5, they are where the deck gets its look.

1. Work in the user's slide builder (/slides, /pptx, or python-pptx) by its own rules.
2. Storyline: decide how the deck argues (topic arguments: pyramid, narrative, instructional, showcase or briefing), then write one action title per slide (a claim the slide proves) and under it one line, "Picture: what fills this slide". Every claim has one, abstract ones too: topic evidence, "Find the picture", shows how. Boxes with sentences in them are still a list. Digest the source: pick what this audience needs, turn comparisons into charts, scale into analogies, sequences into paths, a thing into a photo or drawing, a mechanism into one case of it happening. Show the user the titles alone and ask once whether the argument lands. Topics storyline, titles and evidence help.
3. Search: inspiration_search with the deck described in plain words, the shape of its main evidence included (parts of a whole, a flow, a ranking, two groups, people out of a hundred, how often, a long trend). Show the best fit and the contrast with their thumbnails and why. Take the best fit if the user has no preference.
4. Study: inspiration_get the chosen one: its design lessons, type, four featured slides and templates.
5. Build from its template: template_copy (pptx for PowerPoint builds, slides for /slides). Adapt its slides or use it as a skeleton, keep its theme, and make every word, figure and chart datum the user's. Charts: native charts in PowerPoint (ppt-mcp's ppt_add_chart, or python-pptx); in /slides, the builder's own chart. Either way drawn from zero, with the one value the title is about in the accent. Each slide's notes go in its speaker notes (topic speaker-notes). Where a real photo or logo helps the point, image_search and image_save; credit each one.
6. Check: render every slide and look at it (topic review): deck_render for /slides or HTML, ppt-mcp's ppt_export_images for a .pptx. Then deck_check the deck against the source: titles alone, notes, every figure traced and, for a .pptx, the layout measured in PowerPoint (text on text, off its panel, too faint to see). Fix, then run deck_check again until it lists no layout fault you did not intend.`;

export const SPEAKER_NOTES = `# Speaker notes

Each slide's notes go in the builder's speaker notes:

<What the presenter says: 2 to 4 plain sentences that walk the audience to the claim.>

Evidence: <what the slide shows that proves the title> · Source: <where the figures come from, or [placeholder]>

The talk track comes first. Missing figures stay as [placeholders] and are listed for the user.`;

// Google Fonts the /slides templates load -> the Office font PowerPoint templates use (same widths where noted).
const OFFICE = { Caladea: "Cambria", Carlito: "Calibri", Arimo: "Arial", Tinos: "Times New Roman", Cousine: "Courier New", "Archivo Black": "Arial Black", "Barlow Semi Condensed": "Bahnschrift", "Open Sans": "Segoe UI" };
// The template's type scale in both units: /slides is 1920 px wide, PowerPoint 960 pt, so pt = px / 2.
function typeScale(item) {
  try {
    const css = readFileSync(join(item.templates.slides, "deck.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const size = (sel) => { const m = css.match(new RegExp("(^|\\})\\s*" + sel.replace(/[.]/g, "\\.") + "\\s*\\{[^}]*?font-size:\\s*(\\d+)px")); return m ? +m[2] : null; };
    const first = (...sels) => sels.map(size).find(Boolean);
    const rows = [["cover title", first(".cover .title", ".cover h1", ".cover h2")], ["slide title", first(".title", "h2", "h1")], ["body text", first("section", "p", "body")]].filter(([, v]) => v);
    if (!rows.length) return "";
    return `\nScale: ${rows.map(([k, v]) => `${k} ${v / 2} pt in PowerPoint (${v} px in /slides)`).join(", ")}. Nothing below 12 pt (24 px). Long titles: cut words before shrinking type.`;
  } catch { return ""; }
}

function typeLine(item) {
  const th = item.theme;
  if (!th?.heading) return "";
  const pair = (f) => (OFFICE[f] ? `${OFFICE[f]} in PowerPoint, ${f} in /slides and HTML` : `${f} everywhere`);
  return `## Type\nTitles: ${pair(th.heading)}. Text: ${pair(th.body || th.heading)}. The pptx template's theme already sets the PowerPoint fonts; a python-pptx or pptxgenjs build should name those, not the web ones.${typeScale(item)}`;
}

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
      let extra = "";
      if (r.role) {
        const it = engine.get(r.id, r.source);
        const th = it?.theme;
        const tpl = Object.entries({ pptx: it?.templates?.pptx, slides: it?.templates?.slides }).filter(([, v]) => v).map(([k]) => k);
        const office = (fnt) => (OFFICE[fnt] ? `${OFFICE[fnt]} (${fnt} on the web)` : fnt);
        if (th) extra += `\n  Look: ${office(th.heading)}${th.body && th.body !== th.heading ? ` + ${office(th.body)}` : ""}; accent #${th.colors?.accent1} on #${th.ground || th.colors?.lt1}.`;
        if (tpl.length) extra += ` Templates (${it.slides.length} slides; keep the kinds you need): ${tpl.join(", ")}.`;
      }
      lines.push(`${head}: ${ref(r)}, ${r.density}${r.argument ? `, ${r.argument}` : ""}. ${r.role ? r.summary : r.summary.split(/(?<=\.)\s/)[0]}\n  Why: ${r.why.join("; ")}.${extra}`);
    }
    lines.push(`${result.total} of ${engine.items.length} matched by ${result.ranking}.${membNote ? ` ${membNote}.` : ""} Next: inspiration_get the chosen id for its design lessons, four slides and templates, also when the user has a brand: template_copy with brand re-skins the template in the brand's colours and fonts, and the Inspiration still teaches the layouts and visual moves. Before you build, write for each slide "Picture: what fills it": a thing, an amount, a path, two sides of a choice, one case of a mechanism. Abstract claims have one too (deckspec_guide evidence). Draw it large, with the words as labels; boxes of sentences are still a list.`);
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
    const wantAll = args.slides?.includes("all");
    const shownIds = wantAll ? item.slides.map((s) => s.id) : args.slides?.length ? args.slides : item.featured;
    const url = (p) => `/library/${item.source}/${item.id}/${p}`;
    const t = item.templates || {};
    const data = {
      id: item.id, source: item.source, name: item.name, summary: item.summary, believes: item.believes, shows: item.shows, lessons: item.lessons,
      palette: item.palette, swatches: item.swatches, theme: item.theme, tags: item.tags, density: item.density, argument: item.argument || null, featured: item.featured, text: item.characterText,
      slides: item.slides.map((s) => ({ id: s.id, title: s.title, kind: s.kind, lesson: s.lesson || null, image_url: s.image ? url(`slides/${s.id}.png`) : null })),
      templates: { pptx: t.pptx, html: t.html, slides_project: t.slides, pptx_url: t.pptx ? url("template.pptx") : null, html_url: t.html ? url("template.html") : null },
    };
    const textBody = (item.characterText || `# ${item.name}\n\n${item.summary}`).trim();
    const slideList = item.slides.map((s) => `- ${s.id} (${s.kind})${shownIds.includes(s.id) ? " [image below]" : ""}: ${s.title}${s.lesson ? `\n  Why it works: ${s.lesson}` : ""}`).join("\n");
    const tpl = [];
    if (t.pptx) tpl.push(`- pptx, for /pptx: an editable PowerPoint. Its theme holds the palette and fonts, titles are title placeholders, charts are native with their data, and each slide's speaker notes show the format. Adapt it with the /pptx skill's template steps.\n  ${t.pptx}`);
    if (t.slides) tpl.push(`- slides, for /slides: a complete /slides project (deck.json, deck.css with the whole look as classes and --variables, one file per slide with an <aside> of speaker notes). Rewrite the slides' content and keep deck.css.\n  ${t.slides}`);
    if (t.html) tpl.push(`- html: the same deck as one file, for any HTML builder or a browser.\n  ${t.html}`);
    const body = [
      `${ref(item)} · ${item.density}${item.argument ? ` · ${item.argument} argument (deckspec_guide arguments)` : ""}`,
      textBody,
      `## Slides\n${slideList}`,
      typeLine(item),
      tpl.length ? `## Templates\n${tpl.join("\n")}\nTo use one, call template_copy with this id and the format: it copies the template into the user's project and returns the path to work on. Two ways to use it:\n- Adapt: keep the slides whose kinds your storyline needs (duplicate them for more), delete the rest, then replace every word, figure, chart datum and note.\n- Skeleton: delete all its slides and build new ones on its Title Only layout, with each title in the slide's title placeholder (python-pptx: slide.shapes.title), so outline view, screen readers and deck_check read the titles; the theme keeps the palette and fonts.\nEither way the look comes from the template; the storyline, words and numbers are always the user's.` : "",
      "Make the deck your own: take what it teaches, keep its discipline, change what the user's brand or content asks for. Notes go in each slide's speaker notes (deckspec_guide speaker-notes).",
    ].filter(Boolean).join("\n\n");
    const content = [text(body)];
    if (args.images !== false) {
      for (const s of item.slides.filter((x) => shownIds.includes(x.id))) if (s.image) { content.push(text(`${s.id} · ${s.kind}: ${s.title}`)); content.push(png(s.image)); }
    }
    return { content, structuredContent: data };
  }

  if (name === "inspiration_save") return saveInspiration(args, ctx);
  if (name === "template_copy") return copyTemplate(args, ctx);

  if (name === "deck_render") {
    try {
      if (/\.(pptx|potx|ppt)$/i.test(args.deck)) return err("deck_render renders /slides projects and HTML decks. For a .pptx use ppt-mcp, bundled with deckspec: open it with ppt_open_presentation, then ppt_export_images (every slide) or ppt_get_slide_preview (one slide).");
      const base = resolve(ctx.projectDir || process.cwd());
      const deck = isAbsolute(args.deck) ? args.deck : resolve(base, args.deck);
      const out = inProject(base, args.to, "deck-render");
      const rel = relative(base, out);
      if (!rel || rel.startsWith("..") || isAbsolute(rel)) return err(`"${args.to}" must be a folder inside the project folder ${base}, other than the project folder itself.`);
      const r = await renderDeck(deck, out, { width: args.width || 960 });
      const show = new Set(args.slides?.length ? args.slides : r.files.map((_, i) => i + 1).slice(0, 16));
      const content = [text(`${r.files.length} slides rendered with ${r.via} into ${out} (s1.png, s2.png and so on). Look at each one now: does it prove its title, does anything overflow, collide or go unread? (deckspec_guide review)`)];
      const small = (r.visuals || []).filter(isSmallVisual);
      if (small.length) content.push(text(smallVisualLine(small)));
      const allSmall = (r.visuals || []).filter(isAllSmall);
      if (allSmall.length) content.push(text(allSmallLine(allSmall)));
      r.files.forEach((f, i) => { if (show.has(i + 1)) { content.push(text(`Slide ${i + 1}`)); content.push(png(f)); } });
      return { content, structuredContent: { via: r.via, folder: out, files: r.files, small_visuals: small.map((s) => ({ n: s.n, visual: s.visual })), all_small: allSmall.map((s) => s.n) } };
    } catch (e) { return err(e.message); }
  }

  if (name === "deck_check") {
    try {
      const at = (p) => (isAbsolute(p) ? p : resolve(ctx.projectDir || process.cwd(), p));
      const slides = readDeck(at(args.deck));
      const trace = args.source ? traceFigures(slides, readSource(at(args.source))) : null;
      const noNotes = slides.filter((s) => !s.notes.trim()).map((s) => s.n);
      const lines = [`${slides.length} slides in ${args.deck}.`, "", "Titles alone (read them in order: they should make the whole argument):"];
      for (const s of slides) lines.push(`${s.n}. ${s.title || "(no title)"} · ${s.words} words${s.titleIsPlaceholder ? "" : s.title ? " [first text: the slide has no heading]" : ""}${s.charts ? ` · ${s.charts} chart` : ""}${s.pictures ? ` · ${s.pictures} picture` : ""}`);
      // first, because it decides what the audience gets; the rest is tidying
      const wordsOnly = slides.filter((s) => !s.pictures && !s.charts).map((s) => s.n);
      const most = wordsOnly.length * 2 > slides.length;
      if (wordsOnly.length) lines.push("", `${most ? "Change this first. Most of this deck will be read, not seen: no" : "No"} picture, drawing or chart on slide ${wordsOnly.join(", ")}. For each, name its picture (a thing, an amount, a path, two sides of a choice, one case of a mechanism) and draw it across most of the slide, with the words cut to its labels: deckspec_guide evidence, "Find the picture". Boxes, rows and thin timelines holding sentences are still words. Leave a slide that is one big statement, a table, or a diagram you drew from shapes.`);
      const small = slides.filter(isSmallVisual);
      if (small.length) lines.push("", smallVisualLine(small));
      const left = leftoverArt(slides, templateArt(ctx, at(args.deck)));
      if (left.length) lines.push("", "Still the template's own pictures. Keep one only if it shows your subject; otherwise draw yours at the same size and place, or delete it:", ...left.map((l) => `- slide ${l.n}: ${l.art.join("; ")} (${l.template})`));
      lines.push("", noNotes.length ? `No speaker notes on slide ${noNotes.join(", ")}.` : "Every slide has speaker notes.");
      const over = args.max_words ? slides.filter((s) => s.words > args.max_words).map((s) => ({ n: s.n, words: s.words })) : null;
      if (over) lines.push("", over.length ? `Over ${args.max_words} words on screen (move the detail into the speaker notes): ${over.map((o) => `slide ${o.n} (${o.words})`).join(", ")}.` : `Every slide is within ${args.max_words} words on screen.`);
      const repeats = repeatedPictures(slides);
      if (repeats.length) lines.push("", "Pictures used on more than one slide (each photo once reads better: use another photo, or a chart or words, on the repeat):", ...repeats.map((r) => `- ${r.name}: slides ${r.slides.join(", ")}`));
      if (trace) {
        const flagged = trace.filter((r) => r.missing.length);
        lines.push("", flagged.length ? "Figures on the slides that the source does not contain (check each: a typo, rounding, your own arithmetic, or a fact from elsewhere):" : "Every number on the slides appears in the source.");
        for (const r of flagged) lines.push(`- slide ${r.n}: ${r.missing.join(", ")}`);
        lines.push("This checks numbers, not claims. For each one, find its sentence in the source and match the period (a year, or in total), the place, the group, and which option it belongs to.");
      }
      const layout = /\.pptx$/i.test(args.deck) ? await checkLayout(at(args.deck), ctx.pptMcp) : null;
      if (layout) lines.push("", ...layoutLines(layout));
      lines.push("", "This reads words, not pixels: still look at every rendered slide (deckspec_guide review).");
      return { content: [text(lines.join("\n"))], structuredContent: { slides: slides.map(({ text: _t, media: _m, art: _a, ...s }) => s), template_pictures: left, layout, no_notes: noNotes, words_only: wordsOnly, small_visuals: small.map((s) => ({ n: s.n, visual: s.visual })), over_budget: over, repeated_pictures: repeatedPictures(slides), figures_not_in_source: trace?.filter((r) => r.missing.length) || null } };
    } catch (e) { return err(e.message); }
  }

  if (name === "image_search") {
    ctx.imageCache ||= new Map();
    const r = await imageSearch(args, ctx.imageCache);
    const lines = r.results.map((x) => `- ${x.id} · ${x.title} · ${x.width}×${x.height} · ${x.license} · ${x.source}${x.notes ? ` · ${x.notes}` : ""}\n  Credit: ${x.credit}`);
    const head = r.results.length ? `${r.results.length} free-to-use images for "${r.q}":` : `No free-to-use images found for "${r.q}". Try plainer words, or kind any.`;
    const tail = r.results.length ? "Next: image_save with an id puts the file in the project and records its credit. Show the credit on the slide or in its speaker notes." : "";
    const content = [text([head, ...lines, r.errors.length ? `(Some sources failed: ${r.errors.join("; ")})` : "", tail].filter(Boolean).join("\n"))];
    for (const t of r.thumbs) { content.push(text(t.id)); content.push({ type: "image", data: t.data, mimeType: t.mimeType }); }
    return { content, structuredContent: { q: r.q, kind: r.kind, results: r.results, errors: r.errors } };
  }

  if (name === "image_save") {
    ctx.imageCache ||= new Map();
    try {
      const s = await imageSave(args, ctx.imageCache, ctx.projectDir);
      return { content: [text(`Saved ${s.file} (${Math.round(s.bytes / 1024)} KB). Credit: ${s.credit}${s.notes ? `\nNote: ${s.notes}.` : ""}`)], structuredContent: s };
    } catch (e) { return err(e.message); }
  }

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

// What each slide file is built from: its kind and the deck.css classes it uses, so an agent can write new slides without reading every sample.
function pptxBlocks(item) {
  if (!item.slides?.length) return "";
  const lines = item.slides.map((x, i) => `${i + 1}. ${x.id}${x.kind && x.kind !== "other" ? ` (${x.kind})` : ""}${x.title ? `: "${x.title}"` : ""}`);
  return `\n\nSlides in the copy (keep the ones your storyline needs, in your order; duplicate one to get another of its kind):\n${lines.join("\n")}\nEdit the copy in place: with python-pptx open it, change each shape's text (and a drawn shape's width or a chart's data), delete or reorder slides; or with ppt-mcp in PowerPoint. Drawings are native shapes and text, so they stay editable. Page numbers are live fields: leave them alone. Three things to set yourself: chart labels follow this computer's number format, so if one shows 2,6 beside text that says 2.6, type that label in; a bar chart's value axis has a fixed maximum, so after changing its data set it about a fifth above your largest value; a short label sized to its own words does not wrap, so for longer words widen it or turn wrapping on. Text that takes more lines than the template's pushes into what is below it: shorten it or move that down.${item.tags?.includes("animation") ? " Motion belongs to the shape, not to what it shows: an animated shape keeps its motion when you change its text, picture, colour, size or place, so turn the template's moving shapes into yours. New shapes have none; add it with ppt-mcp's ppt_add_animation." : ""}`;
}

function slideBlocks(project, item) {
  try {
    const deck = JSON.parse(readFileSync(join(project, "deck.json"), "utf8"));
    const lines = deck.order.map((id) => {
      const html = readFileSync(join(project, "slides", `${id}.html`), "utf8").replace(/<aside[\s\S]*?<\/aside>/gi, "");
      const classes = [...new Set([...html.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)))].slice(0, 12);
      const kind = item.slides.find((x) => x.id === id)?.kind || "";
      return `- slides/${id}.html${kind ? ` (${kind})` : ""}: ${classes.map((c) => "." + c).join(" ")}`;
    });
    return `\n\nBuilding blocks (copy a file to make another slide of that kind; every class is styled in deck.css):\n${lines.join("\n")}\nEvery slide is one <section id> with its speaker notes in an <aside>. To start from a clean skeleton, keep the files whose kinds you need and replace all their text.`;
  } catch { return ""; }
}

/** The pictures in deckspec's own templates, of the same format as the deck being checked; read once. The team's own decks are left out: their art is theirs to reuse. */
function templateArt(ctx, deck) {
  const kind = /\.pptx$/i.test(deck) ? "pptx" : "slides";
  ctx.templateArt ||= {};
  return (ctx.templateArt[kind] ||= ctx.engine.items.filter((i) => i.source === "built-in" && i.templates[kind]).map((i) => ({ name: i.name, slides: readDeck(i.templates[kind]).map(({ art }) => ({ art })) })));
}

function copyTemplate(a, ctx) {
  const item = ctx.engine.get(a.id, a.source);
  if (!item) return unknown(ctx.engine, a.id);
  const t = item.templates || {};
  const src = a.format === "pptx" ? t.pptx : a.format === "html" ? t.html : t.slides;
  if (!src) return err(`${item.name} has no ${a.format} template. It has: ${Object.entries({ pptx: t.pptx, slides: t.slides, html: t.html }).filter(([, v]) => v).map(([k]) => k).join(", ") || "none"}.`);
  const bad = a.brand && brandError(a.brand);
  if (bad) return err(bad);
  const base = resolve(ctx.projectDir);
  const dest = inProject(base, a.to, "deck");
  const rel = relative(base, dest);
  if (rel.startsWith("..") || isAbsolute(rel)) return err(`"${a.to}" is outside the project folder ${base}. Give a folder inside it.`);
  mkdirSync(dest, { recursive: true });
  const written = [];
  if (a.format === "slides") {
    // to: "x/project" means that folder is the project; any other folder gets a project/ inside it
    const target = basename(dest) === "project" ? dest : join(dest, "project");
    if (existsSync(join(target, "deck.json"))) return err(`${target} already holds a deck. Pick another folder with to.`);
    cpSync(src, target, { recursive: true });
    written.push(target);
  } else {
    const target = join(dest, `${item.id}-template.${a.format}`);
    if (existsSync(target)) return err(`${target} already exists. Pick another folder with to.`);
    copyFileSync(src, target);
    written.push(target);
  }
  const keep = "\nKeep and replace: the template's topic, words, numbers and photos are an example, so replace all of them with the user's. Its layouts, drawings, diagrams, charts and builds are what to keep: change their labels, sizes and data rather than rebuilding them. Rebuilding from scratch loses them. A drawing of the template's own subject (its heart, its leaf, its ploughed field) becomes a drawing of yours, at the same size and place. That includes the shapes behind the slides and on the dividers: keep their size, place and faintness, and draw them from your subject. Anything drawn to scale (a curve, bars, ribbons, areas, a crowd) takes its sizes from figures in the source; where the source has none, use words or a plain drawing, because an invented shape is read as data even when a caption says illustrative.";
  const how = a.format === "pptx"
    ? "Adapt it with the /pptx skill's template steps: thumbnail and read it, duplicate or delete slides first, then replace the text, chart data and notes. Keep the theme. Save the finished deck under a new name."
    : a.format === "slides"
      ? "project/ holds deck.json, deck.css and slides/<id>.html. Rewrite the slides' content for your deck (keep deck.css's classes), update deck.json's title, order and sections, then publish or render it the /slides way."
      : "Open it in a browser to see the deck; reuse its CSS and markup in your builder.";
  let branded = null;
  if (a.brand && Object.keys(a.brand).length) {
    const css = t.slides && join(t.slides, "deck.css");
    if (a.format === "pptx") { const r = brandPptx(written[0], css && existsSync(css) ? templateRoles(css).colors : {}, a.brand); branded = r.changed; if (r.missed.length) branded.push(`not separable in this template's theme (absent, or sharing a colour with another role), so set by hand: ${r.missed.join(", ")}`); }
    else if (a.format === "slides") branded = brandSlides(written[0], a.brand);
    else branded = ["html copies are not re-skinned: use format pptx or slides"];
  }
  const brandLine = branded ? `\nIn the user's brand: ${branded.join(", ") || "nothing matched"}. Put the logo where the brand's rules say. Brand fonts can be wider than the template's: render every slide and fix any text that now overflows. The Inspiration's layouts and lessons still apply: the brand sets the look, the template shows how to arrange and picture the material.` : "";
  const blocks = a.format === "slides" ? slideBlocks(written[0], item) : a.format === "pptx" ? pptxBlocks(item) : "";
  // the copy arrives with a picture of itself: an agent that never saw the slides redraws them small
  const seen = item.thumb && existsSync(item.thumb) ? [text("Four of its slides, as they look. Keep yours this large: pictures and key words fill the slide under the title."), png(item.thumb)] : [];
  return { content: [text(`Copied ${item.name}'s ${a.format} template to ${written[0]}\n${how}${a.format === "html" ? "" : keep}${brandLine}${blocks}`), ...seen], structuredContent: { copied: written, format: a.format, id: item.id, branded } };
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
  let titles = a.slide_titles, rendered = null;
  if (a.deck) {
    const deckPath = isAbsolute(a.deck) ? a.deck : resolve(ctx.projectDir || process.cwd(), a.deck);
    if (!existsSync(deckPath)) return err(`No deck at ${deckPath}.`);
    rendered = mkdtempSync(join(tmpdir(), "deckspec-save-"));
    try { await renderDeck(deckPath, rendered, { width: 960 }); } catch (e) { rmSync(rendered, { recursive: true, force: true }); return err(`Could not render the deck: ${e.message} Export its slides to PNG and give slides_dir instead.`); }
    try { titles ||= readDeck(deckPath).map((x) => x.title); } catch { /* titles are optional */ }
    a = { ...a, slides_dir: rendered, deckPath };
  }
  if (!a.slides_dir || !existsSync(a.slides_dir)) return err(`Give deck (a .pptx, /slides project or .html), or slides_dir with the slides as PNGs.`);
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
  const slides = imgs.map((f, i) => ({ id: `s${i + 1}`, title: titles?.[i] || "", kind: "other" }));
  let kept = "";
  if (a.deckPath) {
    if (/\.pptx$/i.test(a.deckPath)) { copyFileSync(a.deckPath, join(folder, "template.pptx")); kept = "template.pptx"; }
    else if (/\.html?$/i.test(a.deckPath)) { copyFileSync(a.deckPath, join(folder, "template.html")); kept = "template.html"; }
    else {
      const proj = existsSync(join(a.deckPath, "project", "deck.json")) ? join(a.deckPath, "project") : a.deckPath;
      cpSync(proj, join(folder, "template", "project"), { recursive: true }); kept = "template/project";
    }
    rmSync(rendered, { recursive: true, force: true });
  }
  writeFileSync(join(folder, "inspiration.json"), JSON.stringify({ schema: 2, id: a.id, name: a.name, summary: a.summary, tags, density: a.density, slides }, null, 2) + "\n");
  writeFileSync(join(folder, "character.md"), `# ${a.name}\n\n${a.summary}\n\n## What it believes\n${(a.believes || []).map((b) => `- ${b}`).join("\n")}\n\n## How it shows\n${(a.shows || []).map((b) => `- ${b}`).join("\n")}\n\n**The palette:** ${a.palette || ""}\n`);
  ctx.reload();
  await ctx.memb?.syncing;
  return { content: [text(`Saved ${a.name} to the project library (${imgs.length} slides${kept ? `, with the deck kept as ${kept} for template_copy` : ""}). inspiration_search now finds it, marked as your library; inspiration_get ${a.id} shows it.`)], structuredContent: { saved: a.id, folder, slides: imgs.length, template: kept || null } };
}

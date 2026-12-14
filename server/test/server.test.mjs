// End-to-end tests: start the real server over stdio, as Claude Code does, and over HTTP, as the web app does.
// memb runs against a temporary data folder so a real memory store is never touched.
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { Engine } from "../engine.mjs";
import { Memb, findMemb } from "../memb.mjs";
import { PptMcp } from "../pptmcp.mjs";
import { allSmallLine, coverage, isAllSmall, isSmallVisual, readDeck, smallVisualLine, unzip } from "../deckread.mjs";

const root = resolve(import.meta.dirname, "..", "..");
const tmp = mkdtempSync(join(tmpdir(), "deckspec-test-"));
const PORT = 47391;
let proc, buf = "", nextId = 1;
const pending = new Map();

function rpc(method, params) {
  const id = nextId++;
  return new Promise((res, rej) => {
    pending.set(id, { res, rej });
    proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    setTimeout(() => pending.has(id) && rej(new Error(`timeout ${method}`)), 30000);
  });
}
const call = async (name, args) => (await rpc("tools/call", { name, arguments: args })).result;
const json = (result) => result._meta["deckspec/data"];
const said = (result) => result.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");

before(async () => {
  proc = spawn(process.execPath, [join(root, "server", "deckspec.mjs"), "--port", String(PORT), "--project", join(tmp, "project")], {
    env: { ...process.env, MEMB_DATA_DIR: join(tmp, "memb"), CLAUDE_PLUGIN_DATA: join(tmp, "data") }, stdio: ["pipe", "pipe", "pipe"],
  });
  proc.stdout.setEncoding("utf8");
  proc.stdout.on("data", (c) => {
    buf += c;
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const m = JSON.parse(buf.slice(0, nl)); buf = buf.slice(nl + 1);
      pending.get(m.id)?.res(m); pending.delete(m.id);
    }
  });
  proc.stderr.on("data", () => {});
  const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } });
  assert.equal(init.result.serverInfo.name, "deckspec");
  proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
});
after(() => { proc?.kill(); rmSync(tmp, { recursive: true, force: true }); });

test("tools/list exposes nine tools, and search takes a plain description", async () => {
  const { result } = await rpc("tools/list", {});
  assert.deepEqual(result.tools.map((t) => t.name).sort(), ["deck_check", "deck_render", "deckspec_guide", "image_save", "image_search", "inspiration_get", "inspiration_save", "inspiration_search", "template_copy"]);
  const search = result.tools.find((t) => t.name === "inspiration_search");
  assert.deepEqual(Object.keys(search.inputSchema.properties).sort(), ["images", "limit", "q", "source"], "no tag lists for the agent to learn");
});

test("a plain description finds the right Inspiration, with a contrast and thumbnails", async () => {
  const r = await call("inspiration_search", { q: "investor update for the board, read before the meeting" });
  const d = json(r);
  assert.equal(d.results[0].id, "ledger");
  assert.equal(d.results[0].role, "best fit");
  const contrast = d.results.find((x) => x.role === "contrast");
  assert.ok(contrast && contrast.density !== "dense", "contrast has another density");
  assert.equal(r.content.filter((c) => c.type === "image").length, 2, "best fit and contrast thumbnails");
  assert.match(said(r), /^Best fit: Ledger \(id ledger\)/m, "Claude reads a short answer, not JSON");
  assert.ok(said(r).length < 2500, `reply stays short (${said(r).length} chars)`);
});

test("everyday words work without any synonym list", async () => {
  const cases = { "runway and burn for our VCs": "ledger", "keynote for the press": "obsidian-keynote", "training for new hires with a quiz": "field-guide", "swiss poster": "swiss-grid", "all hands for everyone, upbeat": "town-hall" };
  for (const [q, id] of Object.entries(cases)) assert.equal(json(await call("inspiration_search", { q, images: false })).results[0].id, id, q);
});

test("search is deterministic", async () => {
  const a = json(await call("inspiration_search", { q: "a calm dark launch", images: false }));
  const b = json(await call("inspiration_search", { q: "a calm dark launch", images: false }));
  assert.deepEqual(a.results.map((x) => x.id), b.results.map((x) => x.id));
});

test("nothing relevant gives an empty answer that says what to do", async () => {
  const r = await call("inspiration_search", { q: "zebra xylophone quokka" });
  assert.equal(json(r).total, 0);
  assert.match(said(r), /Describe the deck differently/);
});

test("inspiration_get returns character and slide images", async () => {
  const r = await call("inspiration_get", { id: "town-hall", slides: ["cover", "people"] });
  const data = json(r);
  assert.equal(data.name, "Town Hall");
  assert.equal(data.slides.length, 7);
  assert.ok(data.believes.length > 0 && data.tags.length >= 3);
  assert.equal(r.content.filter((c) => c.type === "image").length, 2);
  assert.match(said(r), /What it believes/);
});

test("inspiration_get teaches, shows four featured slides and points at its templates", async () => {
  const r = await call("inspiration_get", { id: "consulting-slate" });
  const data = json(r);
  assert.equal(r.content.filter((c) => c.type === "image").length, 4, "four featured slides by default");
  assert.deepEqual(data.featured.length, 4);
  assert.match(said(r), /## Design lessons/, "the full teaching text");
  assert.match(said(r), /Why it works:/, "a lesson per slide");
  for (const f of ["pptx", "html", "slides_project"]) assert.ok(data.templates[f] && existsSync(data.templates[f]), `${f} template exists`);
  const all = await call("inspiration_get", { id: "consulting-slate", slides: ["all"] });
  assert.equal(all.content.filter((c) => c.type === "image").length, data.slides.length);
});

test("template_copy copies a template into the project, never outside it, never over a file", async () => {
  const r = json(await call("template_copy", { id: "consulting-slate", format: "pptx", to: "out" }));
  assert.ok(existsSync(r.copied[0]) && r.copied[0].startsWith(join(tmp, "project")), r.copied[0]);
  assert.equal((await call("template_copy", { id: "consulting-slate", format: "pptx", to: "out" })).isError, true, "no overwrite");
  const s = json(await call("template_copy", { id: "consulting-slate", format: "slides", to: "out" }));
  assert.ok(existsSync(join(s.copied[0], "deck.json")) && existsSync(join(s.copied[0], "slides", "cover.html")));
  assert.equal((await call("template_copy", { id: "consulting-slate", format: "html", to: "../../escape" })).isError, true, "stays in the project");
});

test("image_search finds free images and logos with credits; image_save files them with CREDITS.md", { skip: !process.env.DECKSPEC_NET_TESTS && "set DECKSPEC_NET_TESTS=1 (needs the internet)" }, async () => {
  const r = await call("image_search", { q: "James Webb Space Telescope mirror", limit: 4, thumbnails: 2 });
  const d = json(r);
  assert.ok(d.results.length >= 2, "found images");
  for (const x of d.results) assert.ok(x.license && x.credit && x.page_url && x.download_url, JSON.stringify(x));
  assert.ok(r.content.filter((c) => c.type === "image").length >= 1, "thumbnails");
  assert.ok(r.content.filter((c) => c.type === "image").every((c) => c.data.length < 400000), "thumbnails stay small");
  const logo = json(await call("image_search", { q: "Nvidia", kind: "logo", limit: 2, thumbnails: 0 }));
  assert.match(logo.results[0].title, /logo/i, "logos first for kind logo");
  const saved = json(await call("image_save", { id: logo.results[0].id, to: "deck/images" }));
  assert.ok(existsSync(saved.file) && saved.file.startsWith(join(tmp, "project")), saved.file);
  assert.ok(existsSync(join(tmp, "project", "deck", "images", "CREDITS.md")));
  assert.equal((await call("image_save", { id: logo.results[0].id, to: "../../out" })).isError, true, "stays in the project");
  assert.equal((await call("image_save", { url: "http://example.com/a.png" })).isError, true, "https only");
});

test("deck_check reads a pptx and a /slides project back, and traces figures to the source", async () => {
  const lib = join(root, "skills", "deckspec", "library", "inspirations", "consulting-slate");
  mkdirSync(join(tmp, "project"), { recursive: true });
  const src = join(tmp, "project", "source.md");
  writeFileSync(src, "Margin fell from 18.2% to 14.1% as freight doubled.");
  const r = await call("deck_check", { deck: join(lib, "template.pptx"), source: src });
  const d = json(r);
  assert.equal(d.slides.length, 7);
  assert.ok(d.slides.every((s) => s.title && s.titleIsPlaceholder), "titles are placeholders");
  assert.deepEqual(d.no_notes, []);
  assert.ok(d.figures_not_in_source.length > 0, "figures not in this short source are flagged");
  assert.match(r.content[0].text, /Titles alone/);
  const p = json(await call("deck_check", { deck: join(lib, "template", "project") }));
  assert.equal(p.slides.length, 7);
  assert.equal(p.figures_not_in_source, null);
  assert.equal((await call("deck_check", { deck: join(tmp, "nope.pptx") })).isError, true);
});

test("deck_render shows every slide of a /slides project inside the project, and sends a .pptx to ppt-mcp", { timeout: 240000 }, async () => {
  const lib = join(root, "skills", "deckspec", "library", "inspirations", "field-guide");
  const r = await call("deck_render", { deck: join(lib, "template", "project"), to: "render-html", slides: [1, 2] });
  const d = json(r);
  assert.equal(d.files.length, 8, JSON.stringify(d));
  assert.equal(r.content.filter((c) => c.type === "image").length, 2);
  assert.ok(d.files.every((f) => existsSync(f) && f.startsWith(join(tmp, "project"))));
  assert.equal((await call("deck_render", { deck: join(lib, "template", "project"), to: "../outside" })).isError, true);
  const p = await call("deck_render", { deck: join(lib, "template.pptx"), to: "render-pptx" });
  assert.equal(p.isError, true);
  assert.match(p.content[0].text, /ppt_export_images/);
  assert.equal(existsSync(join(tmp, "project", "render-pptx")), false, "nothing written for a pptx");
});

test("naming the project folder itself copies into it, not into a nested copy; type scale comes in pt and px", async () => {
  const d = json(await call("template_copy", { id: "ledger", format: "pptx", to: "project" }));
  assert.equal(d.copied[0], join(tmp, "project", "ledger-template.pptx"));
  const s = json(await call("template_copy", { id: "ledger", format: "slides", to: "project/ledger-slides/project" }));
  assert.equal(s.copied[0], join(tmp, "project", "ledger-slides", "project"));
  const g = await call("inspiration_get", { id: "consulting-slate", images: false });
  assert.match(g.content[0].text, /slide title 28 pt in PowerPoint \(56 px in \/slides\)/);
});

test("deck_check names pictures used on more than one slide", async () => {
  const lib = join(root, "skills", "deckspec", "library", "inspirations");
  // a pptx with one photo on slides 1 and 3
  const r = await call("deck_check", { deck: join(root, "server", "test", "fixtures", "repeat-photo.pptx") });
  assert.deepEqual(json(r).repeated_pictures.map((x) => x.slides.join(",")), ["1,3"]);
  assert.match(r.content[0].text, /Pictures used on more than one slide/);
  // a /slides project whose closing slide reuses the cover photo
  const proj = join(tmp, "project", "repeat-slides");
  cpSync(join(lib, "expedition", "template", "project"), proj, { recursive: true });
  const close = join(proj, "slides", "next-season.html");
  writeFileSync(close, readFileSync(close, "utf8").replace("images/reel-in.jpg", "images/diver-measures.jpg"));
  assert.deepEqual(json(await call("deck_check", { deck: proj })).repeated_pictures.map((x) => x.slides.join(",")), ["1,7"]);
  // the shipped Expedition uses each photo once; Ledger has none
  assert.deepEqual(json(await call("deck_check", { deck: join(lib, "expedition", "template.pptx") })).repeated_pictures, []);
  const none = await call("deck_check", { deck: join(lib, "ledger", "template.pptx") });
  assert.deepEqual(json(none).repeated_pictures, []);
  assert.doesNotMatch(none.content[0].text, /more than one slide/);
});

test("deck_check counts the words on screen and lists slides over a word budget", async () => {
  const deck = join(root, "skills", "deckspec", "library", "inspirations", "consulting-slate", "template.pptx");
  const plain = json(await call("deck_check", { deck }));
  // cover: "Hedging 60% of freight protects 2027 margin for €2.4M" (9) + "Board pre-read · Q3 2026 review · Northwind Freight (fictional)" (8)
  assert.equal(plain.slides[0].words, 17);
  assert.ok(plain.slides.every((s) => Number.isInteger(s.words) && s.words > 0));
  assert.equal(plain.over_budget, null);
  const r = await call("deck_check", { deck, max_words: 20 });
  assert.deepEqual(json(r).over_budget.map((o) => o.n), [2, 3, 4, 5, 6, 7]);
  assert.match(r.content[0].text, /Over 20 words on screen/);
  const roomy = json(await call("deck_check", { deck, max_words: 200 }));
  assert.deepEqual(roomy.over_budget, []);
});

test("Lightbox's PowerPoint template builds its pictures one click per step, in order", () => {
  const z = unzip(readFileSync(join(root, "skills", "deckspec", "library", "inspirations", "lightbox", "template.pptx")));
  const xml = (n) => z[`ppt/slides/slide${n}.xml`].toString("utf8");
  const clicks = (s) => (s.match(/nodeType="clickEffect"/g) || []).length;
  // cover: no builds; close-up: three labels; five jobs: five steps; chart: chart then the difference
  assert.ok(!/<p:timing/.test(xml(1)));
  assert.deepEqual([2, 3, 4, 5, 8].map((n) => clicks(xml(n))), [3, 5, 2, 3, 3]);
  const s3 = xml(3);
  const ids = [...s3.matchAll(/<p:cNvPr id="(\d+)" name="([^"]*)"/g)].map((m) => m[1]);
  const targets = [...s3.matchAll(/spTgt spid="(\d+)"/g)].map((m) => m[1]);
  assert.ok(targets.every((t) => ids.includes(t)), "every animation targets a shape on the slide");
  // the clicks reveal the steps left to right: each click's first shape comes later on the slide than the last
  const firsts = [...s3.matchAll(/nodeType="clickEffect">[\s\S]*?spTgt spid="(\d+)"/g)].map((m) => ids.indexOf(m[1]));
  assert.deepEqual([...firsts].sort((a, b) => a - b), firsts);
  // the title is never animated
  const title = /<p:cNvPr id="(\d+)" name="Title/.exec(s3)?.[1];
  assert.ok(title && !targets.includes(title));
});

test("search tells an agent that stops there to draw what can be seen; deck_check names words-only slides", async () => {
  const t = (await call("inspiration_search", { q: "council briefing on bike lanes in our own brand", images: false })).content[0].text;
  assert.match(t, /template_copy with brand re-skins the template .* the Inspiration still teaches the layouts/);
  assert.match(t, /write for each slide "Picture: what fills it".*Abstract claims have one too/);
  const lib = join(root, "skills", "deckspec", "library", "inspirations");
  const fixture = json(await call("deck_check", { deck: join(root, "server", "test", "fixtures", "repeat-photo.pptx") }));
  assert.deepEqual(fixture.words_only, [2], "the slide without the photo");
  assert.deepEqual(json(await call("deck_check", { deck: join(lib, "lightbox", "template.pptx") })).words_only, []);
  assert.deepEqual(json(await call("deck_check", { deck: join(lib, "lightbox", "template", "project") })).words_only, []);
  const r = await call("deck_check", { deck: join(lib, "ledger", "template.pptx") });
  assert.deepEqual(json(r).words_only, [1, 2, 5, 6, 7]);
  assert.match(r.content[0].text, /Change this first\. Most of this deck .* no picture, drawing or chart on slide 1, 2, 5, 6, 7/);
  assert.ok(r.content[0].text.indexOf("Change this first") < r.content[0].text.indexOf("speaker notes"), "what the audience sees comes before the tidying");
});

test("template_copy re-skins a template in the user's brand, pptx and /slides", async () => {
  const brand = { heading: "Trebuchet MS", body: "Verdana", background: "#FFFFFF", text: "1A1A1A", accent: "#005A4C" };
  const r = await call("template_copy", { id: "consulting-slate", format: "pptx", to: "branded", brand });
  const d = json(r);
  assert.ok(d.branded.includes("accent #005A4C") && d.branded.includes("heading font Trebuchet MS"), JSON.stringify(d.branded));
  assert.match(r.content[0].text, /In the user's brand: .*accent #005A4C/);
  const theme = unzip(readFileSync(d.copied[0]))["ppt/theme/theme1.xml"].toString("utf8");
  assert.match(theme, /<a:accent1><a:srgbClr val="005A4C"/);
  assert.match(theme, /<a:lt1><a:srgbClr val="FFFFFF"/);
  assert.match(theme, /<a:dk1><a:srgbClr val="1A1A1A"/);
  assert.match(theme, /<a:majorFont><a:latin typeface="Trebuchet MS"/);
  assert.match(theme, /<a:minorFont><a:latin typeface="Verdana"/);
  assert.match(theme, /<a:dk2><a:srgbClr val="5B6474"/, "roles the brand leaves out keep the template's colour");
  assert.equal(readDeck(d.copied[0]).length, 7, "the re-packed file is still a deck");
  const s = json(await call("template_copy", { id: "consulting-slate", format: "slides", to: "branded-slides", brand }));
  const css = readFileSync(join(s.copied[0], "deck.css"), "utf8");
  assert.match(css, /:root\{[^}]*--accent:#005A4C[^}]*--font-display:"Trebuchet MS", sans-serif[^}]*\}\s*$/);
  assert.equal((await call("template_copy", { id: "ledger", format: "pptx", to: "bad", brand: { accent: "green" } })).isError, true);
  assert.equal(existsSync(join(tmp, "project", "bad")), false, "a refused brand writes nothing");
  assert.equal((await call("template_copy", { id: "ledger", format: "pptx", to: "bad2", brand: { colour: "#005A4C" } })).isError, true, "unknown brand fields are refused");
  // a dark-ground template turned light: colours painted directly on slides (photo scrims) follow the brand too
  const e = json(await call("template_copy", { id: "expedition", format: "pptx", to: "exp-light", brand: { background: "#F4EFE6", text: "#1A1A1A", accent: "#C8102E" } }));
  const z = unzip(readFileSync(e.copied[0]));
  const slidesXml = Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).map((k) => z[k].toString("utf8")).join("");
  assert.equal((slidesXml.match(/srgbClr val="0C1A1E"/gi) || []).length, 0, "no dark scrim left under now-dark text");
  assert.match(slidesXml, /srgbClr val="F4EFE6"><a:alpha/, "scrims keep their transparency");
  // and in the /slides project: scrims written as rgba() in deck.css and colours inline in the slides follow the brand
  const es = json(await call("template_copy", { id: "expedition", format: "slides", to: "exp-light-slides", brand: { background: "#F4EFE6", text: "#1A1A1A", accent: "#C8102E" } }));
  const ecss = readFileSync(join(es.copied[0], "deck.css"), "utf8");
  assert.equal((ecss.match(/rgba\(12,\s*26,\s*30/g) || []).length, 0, "no dark scrim left in deck.css");
  assert.match(ecss, /rgba\(244,239,230,\s*\.9/, "scrims keep their transparency");
  assert.doesNotMatch(readFileSync(join(es.copied[0], "slides", "coral-cover.html"), "utf8"), /#EAF1F2/i, "inline text colours follow the brand");
  assert.ok(es.branded.some((c) => /^background #F4EFE6 \(also \d+ colours written directly/.test(c)), JSON.stringify(es.branded));
  const q = json(await call("template_copy", { id: "ledger", format: "slides", to: "quoted", brand: { heading: "O'Brien Sans" } }));
  assert.match(readFileSync(join(q.copied[0], "deck.css"), "utf8"), /--font-display:"O'Brien Sans", sans-serif/);
});

test("a council briefing finds Civic, whose street drawing is native shapes that build on click", async () => {
  const d = json(await call("inspiration_search", { q: "city council briefing arguing for a change to a street, in our own brand", images: false }));
  assert.equal(d.results[0].id, "civic");
  const z = unzip(readFileSync(join(root, "skills", "deckspec", "library", "inspirations", "civic", "template.pptx")));
  const street = z["ppt/slides/slide3.xml"].toString("utf8");
  for (const lane of ["Walk", "Parking", "Traffic", "Bus lane"]) assert.match(street, new RegExp(`<a:t>${lane}</a:t>`), `${lane} is editable text`);
  assert.equal((street.match(/<p:pic>/g) || []).length, 0, "the cross-section is drawn with shapes, not a picture");
  assert.equal((street.match(/nodeType="clickEffect"/g) || []).length, 2, "proposed row, then its notes");
});

test("template_copy says what to keep and what to replace, and maps the slides of a pptx", async () => {
  const r = await call("template_copy", { id: "civic", format: "pptx", to: "civic-keep" });
  const t = r.content[0].text;
  assert.match(t, /topic, words, numbers and photos are an example, so replace all of them/);
  assert.match(t, /layouts, drawings, diagrams, charts and builds are what to keep/);
  assert.match(t, /3\. the-street \(to-scale cross-section that builds\)/);
  assert.match(t, /Edit the copy in place: with python-pptx/);
  const sl = (await call("template_copy", { id: "civic", format: "slides", to: "civic-keep-slides" })).content[0].text;
  assert.match(sl, /are what to keep/);
  assert.match(sl, /Building blocks/);
  assert.doesNotMatch((await call("template_copy", { id: "civic", format: "html", to: "civic-keep-html" })).content[0].text, /what to keep/);
});

test("a native chart on a dark-ground template labels itself in the text colour, not the ground", () => {
  const z = unzip(readFileSync(join(root, "skills", "deckspec", "library", "inspirations", "expedition", "template.pptx")));
  const chart = Object.keys(z).filter((k) => /^ppt\/charts\/chart\d+\.xml$/.test(k)).map((k) => z[k].toString("utf8")).join("");
  assert.ok(chart, "Expedition has a native chart");
  assert.match(chart, /srgbClr val="EAF1F2"/, "labels in Expedition's near-white text");
  assert.doesNotMatch(chart, /srgbClr val="0C1A1E"/, "nothing in the chart is painted in the ground colour");
  const light = unzip(readFileSync(join(root, "skills", "deckspec", "library", "inspirations", "consulting-slate", "template.pptx")));
  const lc = Object.keys(light).filter((k) => /^ppt\/charts\/chart\d+\.xml$/.test(k)).map((k) => light[k].toString("utf8")).join("");
  assert.match(lc, /srgbClr val="14213D"/, "a light template still labels in its dark ink");
});

test("a small visual is named, with its share of the slide; a large one, a big number and a background photo are not", () => {
  const b = (x, y, w, h) => ({ x, y, w, h });
  assert.equal(coverage([b(0, 0, 1, 1)]), 100);
  assert.equal(coverage([b(0, 0, 0.5, 1), b(0.25, 0, 0.25, 1)]), 50, "overlap counts once");
  assert.equal(coverage([]), 0);
  assert.equal(isSmallVisual({ pictures: 1, charts: 0, visual: 8, largest_text: 5 }), true);
  assert.equal(isSmallVisual({ pictures: 1, charts: 0, visual: 60, largest_text: 5 }), false);
  assert.equal(isSmallVisual({ pictures: 1, charts: 0, visual: 8, largest_text: 22 }), false, "a huge number carries the slide");
  assert.equal(isSmallVisual({ pictures: 0, charts: 0, visual: 0, largest_text: 5 }), false, "no visual is words_only's business");
  assert.match(smallVisualLine([{ n: 5, visual: 8 }]), /slide 5 \(8% of the slide\)/);
  const lib = (id) => readDeck(join(root, "skills", "deckspec", "library", "inspirations", id, "template.pptx"));
  for (const id of ["lightbox", "field-guide", "granary", "civic", "editorial-ink", "warm-studio"]) assert.deepEqual(lib(id).filter(isSmallVisual).map((s) => s.n), [], `${id} shows its visuals large`);
});

test("a one-line title's box is as wide as its column, so a wider substitute font does not wrap it", () => {
  const z = unzip(readFileSync(join(root, "skills", "deckspec", "library", "inspirations", "civic", "template.pptx")));
  const title = z["ppt/slides/slide3.xml"].toString().match(/<p:sp>(?:(?!<\/p:sp>)[\s\S])*type="title"[\s\S]*?<\/p:sp>/)[0];
  assert.ok(+title.match(/<a:ext cx="(\d+)"/)[1] > 12192000 * 0.8);
});

test("errors are answers, not crashes", async () => {
  assert.equal((await call("inspiration_get", { id: "nope" })).isError, true);
  const empty = await call("inspiration_search", { images: false });
  assert.match(said(empty), /^Describe the deck in q/, "no description: a hint and the full list");
  assert.equal((await call("inspiration_search", { q: "x", limit: 99 })).isError, true, "schema limits apply");
  assert.equal((await call("inspiration_search", { q: "x", occasion: ["keynote"] })).isError, true, "no tag arguments any more");
  assert.equal((await call("inspiration_search", { q: "x", toString: 1 })).isError, true, "inherited names are not arguments");
});

test("deckspec_guide serves topics and status", async () => {
  assert.match((await call("deckspec_guide", { topic: "speaker-notes" })).content[0].text, /Evidence:/);
  assert.ok(json(await call("deckspec_guide", { topic: "status" })).inspirations >= 12);
});

test("inspiration_save adds a user's deck to the project library, and search finds it", async () => {
  const dir = join(tmp, "export");
  const { mkdirSync, writeFileSync, existsSync } = await import("node:fs");
  mkdirSync(dir, { recursive: true });
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkKPpfDwAEhwH/0x4w0QAAAABJRU5ErkJggg==", "base64");
  for (const n of [1, 2, 10]) writeFileSync(join(dir, `Slide${n}.png`), png);
  const base = { id: "harbor-house", name: "Harbor House", summary: "Our sea-blue partner look.", slides_dir: dir, slide_titles: ["One", "Two", "Ten"],
    tags: ["partner briefing", "clients", "presented live", "calm", "dark slides"], density: "medium" };
  assert.equal((await call("inspiration_save", { ...base, owner_confirmed: false })).isError, true, "refused without the owner's confirmation");
  for (const bad of [{ id: "../../escaped" }, { id: "Bad Id!" }, { id: "con" }, { density: "airy" }, { tags: ["one"] }, { name: "" }, { extra: 1 }, { constructor: 1 }]) {
    assert.equal((await call("inspiration_save", { ...base, ...bad, owner_confirmed: true })).isError, true, `refused ${JSON.stringify(bad)}`);
  }
  assert.equal(existsSync(join(tmp, "project", ".deckspec", "escaped")), false, "nothing written outside the library");
  const ok = await call("inspiration_save", { ...base, owner_confirmed: true });
  assert.equal(json(ok).slides, 3);
  const found = json(await call("inspiration_search", { q: "sea-blue partner briefing", images: false }));
  assert.equal(found.results[0].id, "harbor-house");
  assert.equal(found.results[0].source, "project");
  const got = json(await call("inspiration_get", { id: "harbor-house", images: false }));
  assert.deepEqual(got.slides.map((s) => s.title), ["One", "Two", "Ten"], "slides kept in numeric order");
});

test("the web app and /mcp answer over HTTP, and refuse other hosts", async () => {
  const page = await fetch(`http://127.0.0.1:${PORT}/`);
  assert.equal(page.status, 200);
  const res = await fetch(`http://127.0.0.1:${PORT}/mcp`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "inspiration_search", arguments: { q: "investor update read alone", images: false } } }) });
  const body = await res.json();
  assert.equal(body.result._meta["deckspec/data"].results[0].id, "ledger", "same answer as stdio");
  const evil = await fetch(`http://127.0.0.1:${PORT}/mcp`, { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: "{}" });
  assert.equal(evil.status, 403);
});

test("memb: deckspec maps its library into its own pocket", { skip: !findMemb().exe && "memb not installed" }, async () => {
  let status;
  for (let i = 0; i < 60; i++) { status = json(await call("deckspec_guide", { topic: "status" })).memb; if (status.status !== "starting" && status.status !== "not started") break; await new Promise((r) => setTimeout(r, 500)); }
  assert.equal(status.status, "connected", JSON.stringify(status));
  assert.ok(status.mapped >= 12, `mapped ${status.mapped}`);
  assert.ok(json(await call("inspiration_search", { q: "investor update", images: false })).results.length > 0, "search still answers with memb connected");
});

test("inspiration_save takes the deck itself, renders it, and keeps it as a template", { timeout: 120000 }, async () => {
  const deck = join(root, "skills", "deckspec", "library", "inspirations", "warm-studio", "template", "project");
  const r = json(await call("inspiration_save", { id: "team-warm", name: "Team warm", summary: "Our workshop deck.", tags: ["workshop", "team", "warm"], density: "medium", owner_confirmed: true, deck }));
  assert.equal(r.slides, 7);
  assert.equal(r.template, "template/project");
  const g = json(await call("inspiration_get", { id: "team-warm", source: "project", images: false }));
  assert.ok(g.slides[0].title.length > 10, "titles read from the deck");
  const c = json(await call("template_copy", { id: "team-warm", source: "project", format: "slides", to: "from-team" }));
  assert.ok(existsSync(join(c.copied[0], "deck.json")));
});

test("every native bar chart in the library leaves room past its longest bar for the value", () => {
  const lib = join(root, "skills", "deckspec", "library", "inspirations");
  let seen = 0;
  for (const id of readdirSync(lib)) {
    const z = unzip(readFileSync(join(lib, id, "template.pptx")));
    for (const k of Object.keys(z).filter((k) => /^ppt\/charts\/chart\d+\.xml$/.test(k))) {
      const x = z[k].toString("utf8");
      if (!/<c:barChart>/.test(x) || !/dLblPos val="outEnd"/.test(x)) continue;
      const values = [...x.matchAll(/<c:val>[\s\S]*?<\/c:val>/g)].flatMap((m) => [...m[0].matchAll(/<c:v>([^<]+)<\/c:v>/g)].map((v) => Number(v[1])));
      const top = Number(/<c:max val="([^"]+)"/.exec(x)?.[1]);
      assert.ok(!/<c:dLbl>[\s\S]*?<c:tx>/.test(x) && /<c:numFmt formatCode=/.test(x), `${id} ${k}: labels show the value, so they follow the data`);
      assert.ok(top > Math.max(...values) * 1.04, `${id} ${k}: axis ends at ${top}, longest bar ${Math.max(...values)}`);
      seen++;
    }
  }
  assert.ok(seen >= 5, `${seen} bar charts checked`);
});

test("Curtain plays from a start to an end, and Pulse loops, as native PowerPoint animation", () => {
  const lib = join(root, "skills", "deckspec", "library", "inspirations");
  const deck = (id) => { const z = unzip(readFileSync(join(lib, id, "template.pptx"))); return (n) => z[`ppt/slides/slide${n}.xml`].toString("utf8"); };
  const count = (s, re) => (s.match(re) || []).length;
  for (const id of ["curtain", "pulse"]) for (let n = 1; n <= 7; n++) {
    const x = deck(id)(n), shapes = new Set([...x.matchAll(/<p:cNvPr id="(\d+)"/g)].map((m) => m[1]));
    assert.ok([...x.matchAll(/spTgt spid="(\d+)"/g)].every((m) => shapes.has(m[1])), `${id} ${n}: every animation targets a shape on the slide`);
    const ids = [...x.matchAll(/<p:cTn id="(\d+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${id} ${n}: timing ids are unique`);
  }
  const c = deck("curtain"), p = deck("pulse");
  // eleven steps and the nurse arrive by themselves; eight leave on one click, staggered; the bar closes from its right end
  assert.equal(count(c(2), /presetClass="entr"/g), 36);
  assert.equal(count(c(2), /nodeType="clickEffect"/g), 0);
  assert.match(c(2), /evt="onBegin"/);
  assert.equal(count(c(3), /presetClass="exit"/g), 24);
  assert.equal(count(c(3), /nodeType="clickEffect"/g), 1);
  assert.match(c(5), /transition="out" filter="wipe\(right\)"/);
  assert.equal(count(c(6), /<p:animMotion/g), 4);
  assert.doesNotMatch([1, 2, 3, 4, 5, 6].map(c).join(""), /repeatCount/, "nothing in Curtain loops");
  // each heart's period is 60 / its rate; a flow is cut where it restarts so it never runs backwards in view
  const periods = [...p(3).matchAll(/repeatCount="indefinite"[\s\S]*?<p:cTn id="\d+" dur="(\d+)"[^>]*autoRev[\s\S]*?delay="(\d+)"/g)].map((m) => Math.round(60000 / (Number(m[2]) + 1)));
  assert.deepEqual(periods, [30, 70, 150]);
  assert.equal(count(p(4), /repeatCount="indefinite"/g), 10);
  assert.equal(count(p(4), /<p:animMotion/g), 20);
  for (const m of p(4).matchAll(/path="([^"]+)"/g)) {
    const xs = [...m[1].matchAll(/(-?[\d.]+) -?[\d.]+/g)].map((v) => Number(v[1]));
    assert.ok(xs.every((v, i) => !i || v >= xs[i - 1]), "a cell only ever moves forwards");
  }
  assert.doesNotMatch(p(5), /<p:timing/, "the slide to read holds still");
});

test("asking for motion finds the Inspiration that fits it", async () => {
  const best = async (q) => json(await call("inspiration_search", { q, images: false })).results[0].id;
  assert.equal(await best("looping animation for an unattended lobby screen"), "pulse");
  assert.equal(await best("announce a process change to all staff, animated before and after"), "curtain");
});

test("the agent gets the words of every reply: no structuredContent, the data rides in _meta", async () => {
  for (const [name, args] of [["inspiration_search", { q: "board review", images: false }], ["inspiration_get", { id: "atlas", images: false }], ["deckspec_guide", { topic: "workflow" }], ["deck_check", { deck: join(root, "skills", "deckspec", "library", "inspirations", "ledger", "template.pptx") }]]) {
    const r = await call(name, args);
    assert.equal(r.structuredContent, undefined, `${name}: Claude Code would show this and drop the words`);
    assert.ok(said(r).length > 200, `${name} says something`);
    assert.ok(json(r), `${name} still carries its data`);
  }
});

test("template_copy shows the slides it hands over; a slide where nothing is large is named", async () => {
  const r = await call("template_copy", { id: "pulse", format: "pptx", to: "pulse-seen" });
  assert.equal(r.content.filter((c) => c.type === "image").length, 1);
  assert.match(said(r), /Keep yours this large/);
  assert.match(said(r), /Motion belongs to the shape/);
  assert.doesNotMatch(said(await call("template_copy", { id: "ledger", format: "pptx", to: "ledger-seen" })), /Motion belongs/);
  assert.equal(isAllSmall({ pictures: 0, charts: 0, visual: 40, largest_text: 5.6 }), true, "boxes of sentences");
  assert.equal(isAllSmall({ pictures: 0, charts: 0, visual: 0, largest_text: 21 }), false, "one huge word");
  assert.equal(isAllSmall({ pictures: 1, charts: 0, visual: 8, largest_text: 5 }), false, "a small picture is the other check's business");
  assert.match(allSmallLine([{ n: 2 }, { n: 5 }]), /Nothing large on slide 2, 5/);
});

test("an element can arrive on one click and leave on the next", () => {
  const dir = join(tmp, "both"); mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "d.html"), `<!DOCTYPE html><style>body{margin:0}section{width:1920px;height:1080px;position:relative}[data-out]{opacity:0}
@keyframes a-in{from{opacity:0}to{opacity:1}}@keyframes b-out{from{opacity:1}to{opacity:0;transform:translateX(400px)}}.x{animation:a-in .5s both,b-out .6s 2s forwards}</style>
<section id="s1"><h2>Both</h2><div class="x" data-build="1" data-out="2" style="position:absolute;left:100px;top:300px;width:300px;height:300px;background:#c00"></div></section>`);
  execFileSync(process.execPath, [join(root, "scripts", "build-templates.mjs"), "--html", join(dir, "d.html"), "--out", join(dir, "out")], { stdio: "pipe" });
  const x = unzip(readFileSync(join(dir, "out", "template.pptx")))["ppt/slides/slide1.xml"].toString("utf8");
  assert.deepEqual([...x.matchAll(/presetClass="(\w+)"[^>]*nodeType="(\w+)"/g)].map((m) => `${m[1]} ${m[2]}`), ["entr clickEffect", "exit clickEffect"]);
});

test("deck_render names the slide where nothing is large, and only that one", async () => {
  const dir = join(tmp, "project", "quiet"); mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "deck.html"), `<!DOCTYPE html><style>body{margin:0}section{width:1920px;height:1080px;font-size:30px}h2{font-size:60px}</style>
<section id="a"><h2>Boxes of sentences</h2><div style="background:#eee;width:800px">A sentence that asks to be read.</div></section>
<section id="b"><h2>One number</h2><p style="font-size:240px">42</p></section>`);
  const r = await call("deck_render", { deck: join(dir, "deck.html"), to: "quiet-render" });
  assert.deepEqual(json(r).all_small, [1]);
  assert.match(said(r), /Nothing large on slide 1:/);
});

test("a named Inspiration is opened by its name, and wins a search that names it", async () => {
  assert.equal(json(await call("inspiration_get", { id: "Town Hall", images: false })).id, "town-hall");
  const top = async (q) => json(await call("inspiration_search", { q, images: false })).results[0];
  for (const [q, id] of [["Civic", "civic"], ["use Civic", "civic"], ["use Granary for the board's budget review", "granary"], ["a pitch in the style of Town Hall", "town-hall"], ["Ledger template please", "ledger"]]) {
    const r = await top(q);
    assert.equal(r.id, id, q); assert.equal(r.role, "best fit"); assert.ok(r.why.includes("you named it"), q);
  }
  // the same words used as words name nothing
  for (const q of ["keep a finger on the pulse of the market", "draw the curtain on the old process", "general ledger controls for auditors"]) assert.ok(!(await top(q)).why.includes("you named it"), q);
});

test("Granary's faint background sun is native, stays faint, and is not counted as the slide's visual", () => {
  const file = join(root, "skills", "deckspec", "library", "inspirations", "granary", "template.pptx");
  const x = unzip(readFileSync(file))["ppt/slides/slide4.xml"].toString("utf8");
  const alphas = [...x.matchAll(/<a:prstGeom prst="ellipse">[\s\S]*?<a:alpha val="(\d+)"/g)].map((m) => Number(m[1]));
  assert.equal(alphas.length, 3);
  assert.ok(alphas.every((a) => a >= 5000 && a <= 12000), alphas.join());
  assert.equal(readDeck(file)[3].visual, 0, "five reasons is still a slide of words");
});

test("deleting an Inspiration's folder takes its description out of memb", async () => {
  const gone = join(tmp, "lib-gone"), kept = join(tmp, "lib-kept"); mkdirSync(kept, { recursive: true });
  const m = new Memb({ stateDir: join(tmp, "memb-state") });
  const calls = [];
  m.schemas = { retract: {} }; m.exe = "x"; m.call = async (name, args) => { calls.push([name, args.id]); return "{}"; };
  // gone: deleted here. kept: another project's, not loaded now but still on disk
  m.nodes = { "project:gone": { node: 7, hash: "a", folder: gone }, "project:kept": { node: 8, hash: "b", folder: kept } };
  await m.sync([]);
  assert.deepEqual(calls, [["retract", 7]]);
  assert.deepEqual(Object.keys(m.nodes), ["project:kept"]);
});

test("a team's own names are safe: symbols in a name, capitals in an id", () => {
  const item = (id, name) => ({ id, name, source: "project", summary: "", believes: [], shows: [], tags: ["board"], density: "medium", slides: [], palette: "" });
  const e = new Engine([item("MyDeck", "C++ Board"), item("civic", "Civic"), item("q3", "Q3 (draft) [v2]")]);
  assert.equal(e.search({ q: "board update for the council" }).results.length > 0, true, "a name with symbols does not break search");
  assert.equal(e.search({ q: "use C++ Board" }).results[0].id, "MyDeck");
  assert.equal(e.search({ q: "use Q3 (draft) [v2]" }).results[0].id, "q3");
  assert.equal(e.get("MyDeck").id, "MyDeck");
  assert.equal(e.get("mydeck").id, "MyDeck");
  assert.equal(e.get("nothing"), undefined);
  assert.equal(e.get("Civic", "built-in").id, "civic", "falls back to another library, as before");
});

test("a slide added to a PowerPoint template starts with a title like its neighbours", () => {
  const lib = join(root, "skills", "deckspec", "library", "inspirations");
  for (const id of readdirSync(lib)) {
    const z = unzip(readFileSync(join(lib, id, "template.pptx")));
    const style = z["ppt/slideMasters/slideMaster1.xml"].toString("utf8").match(/<p:titleStyle>[\s\S]*?<\/a:lvl1pPr>/)[0];
    const size = style.match(/<a:defRPr[^>]* sz="(\d+)"/)[1], algn = style.match(/algn="(\w+)"/)[1];
    const own = Object.keys(z).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).flatMap((n) => z[n].toString("utf8").match(/<p:sp>[\s\S]*?<\/p:sp>/g) || []).filter((sp) => sp.includes('type="title"'));
    assert.ok(own.some((t) => t.includes(`sz="${size}"`) && (algn === "l" ? !/algn="(ctr|r)"/.test(t) : t.includes(`algn="${algn}"`))), `${id}: master title ${size} ${algn} is one the deck uses`);
  }
});

test("bars drawn from plain rectangles count as a chart; panels of sentences do not", () => {
  const [bars, panels] = readDeck(join(root, "server", "test", "fixtures", "drawn-bars.pptx"));
  assert.equal(bars.charts, 1);
  assert.equal(panels.charts, 0);
});

test("text with a column to itself wraps inside it when an agent makes it longer", () => {
  const z = unzip(readFileSync(join(root, "skills", "deckspec", "library", "inspirations", "civic", "template.pptx")));
  const box = (n, words) => z[`ppt/slides/slide${n}.xml`].toString("utf8").match(/<p:sp>[\s\S]*?<\/p:sp>/g).find((sp) => sp.includes(words));
  const wide = (sp) => Number(/<a:ext cx="(\d+)"/.exec(sp)[1]) / 6350; // px on the 1920 canvas
  const line = box(9, "Shops lose passing trade");
  assert.match(line, /wrap="square"/);
  assert.ok(wide(line) > 560, `the column's width, not the words': ${wide(line)}`);
  for (const words of ["Approve the Mill Street", "Require a six-month"]) assert.ok(Number(/<a:off x="(\d+)"/.exec(box(10, words))[1]) / 6350 > 180, `words after a number start after it, on one line or two: ${words}`);
  assert.match(box(5, "a bus, at any hour"), /wrap="square"/, "so do the labels on the rule slide");
  const lab = unzip(readFileSync(join(root, "skills", "deckspec", "library", "inspirations", "lab-notes", "template.pptx")))["ppt/slides/slide4.xml"].toString("utf8");
  assert.match(lab.match(/<p:sp>[\s\S]*?<\/p:sp>/g).find((sp) => sp.includes("First-time customers<")), /wrap="none"/, "a chart label marked nowrap stays on one line");
});

test("page numbers in the PowerPoint templates are live, so they follow when slides are deleted or moved", () => {
  const z = unzip(readFileSync(join(root, "skills", "deckspec", "library", "inspirations", "civic", "template.pptx")));
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9]) assert.match(z[`ppt/slides/slide${n}.xml`].toString("utf8"), new RegExp(`<a:fld [^>]*type="slidenum"[^>]*>[\\s\\S]*?<a:t>${n}</a:t></a:fld>`), `slide ${n}`);
  assert.match(z["ppt/slides/slide2.xml"].toString("utf8"), /<a:lstStyle>\s*<a:lvl1pPr>\s*<a:defRPr sz="1100">/, "a number typed over the field keeps its size");
});

test("status says whether the bundled ppt-mcp works here, and why not", async () => {
  assert.ok(json(await call("deckspec_guide", { topic: "status" })).ppt_mcp.status, "status carries it");
  const stub = (code) => [process.execPath, "-e", code];
  const answers = stub(`process.stdin.on("data", (d) => console.log(JSON.stringify({ jsonrpc: "2.0", id: JSON.parse(d).id, result: { serverInfo: { name: "ppt-mcp", version: "9.9" } } }))).on("end", () => process.exit())`);
  const check = (command, office = true) => new PptMcp({ command, powerPoint: async () => office }).check();
  assert.deepEqual(await check(answers), { status: "ready", server: { name: "ppt-mcp", version: "9.9" }, powerpoint: true });
  assert.equal((await check(answers, false)).status, "no PowerPoint");
  assert.equal((await check(answers, null)).status, "not supported");
  assert.equal((await check(["deckspec-no-such-command"])).status, "needs uv");
  assert.equal((await check(stub(`console.error("ppt-mcp was not found in the cache"); process.exit(1)`))).status, "not downloaded yet");
  assert.equal((await check(stub(`process.exit(1)`))).status, "not answering");
  const p = new PptMcp({ command: answers, powerPoint: async () => true });
  assert.equal(p.get().status, "checking", "the first look does not wait");
  await p.checking;
  assert.equal(p.get().status, "ready");
  // the real command comes from the plugin's own .mcp.json, and never downloads
  assert.deepEqual(new PptMcp({ pluginRoot: root }).command, ["uvx", "--offline", "ppt-mcp"]);
});

test("words under a letter in the same box stay under it in PowerPoint", () => {
  const z = unzip(readFileSync(join(root, "skills", "deckspec", "library", "inspirations", "field-guide", "template.pptx")));
  for (const n of [6, 7]) {
    const boxes = z[`ppt/slides/slide${n}.xml`].toString("utf8").match(/<p:sp>[\s\S]*?<\/p:sp>/g).map((sp) => ({ words: [...sp.matchAll(/<a:t>([^<]*)/g)].map((m) => m[1]).join(""), y: Number(/<a:off x="\d+" y="(\d+)"/.exec(sp)?.[1]) / 6350, h: Number(/<a:ext cx="\d+" cy="(\d+)"/.exec(sp)?.[1]) / 6350 }));
    const a = boxes.find((b) => b.words === "A"), answer = boxes.find((b) => b.words.startsWith("Approve it"));
    assert.ok(answer.y >= a.y + a.h * 0.8, `slide ${n}: the answer starts at ${answer.y}, the letter ends at ${a.y + a.h}`);
  }
});

test("no two texts start on the same spot in any PowerPoint template", () => {
  const lib = join(root, "skills", "deckspec", "library", "inspirations"), clashes = [];
  let seen = 0;
  for (const id of readdirSync(lib)) {
    const z = unzip(readFileSync(join(lib, id, "template.pptx")));
    for (const name of Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))) {
      const xml = z[name].toString("utf8");
      if (/<p:timing/.test(xml)) continue; // texts that take turns may share a place
      const boxes = (xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) || []).map((sp) => {
        const at = /<a:off x="(-?\d+)" y="(-?\d+)"/.exec(sp);
        return { words: [...sp.matchAll(/<a:t>([^<]*)/g)].map((m) => m[1]).join("").trim(), right: /algn="r"/.test(sp), x: at && at[1] / 6350, y: at && at[2] / 6350 };
      }).filter((b) => b.words && b.x !== null && !b.right); // a right-aligned text starts at its other end
      seen += boxes.length;
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (Math.abs(a.x - b.x) < 30 && Math.abs(a.y - b.y) < 24) clashes.push(`${id} ${name.match(/\d+/)[0]}: "${a.words.slice(0, 30)}" and "${b.words.slice(0, 30)}"`); }));
    }
  }
  assert.ok(seen > 600, `${seen} texts looked at`);
  assert.deepEqual(clashes, []);
});

test("deck_check names pictures left over from a template, in PowerPoint and /slides, recoloured or not", async () => {
  const lib = (id, ...p) => join(root, "skills", "deckspec", "library", "inspirations", id, ...p);
  const check = async (deck) => { const r = await call("deck_check", { deck }); return { text: r.content[0].text, left: json(r).template_pictures }; };
  const copy = join(tmp, "left.pptx"); copyFileSync(lib("civic", "template.pptx"), copy);
  const p = await check(copy);
  assert.match(p.text, /Still the template's own pictures[\s\S]*- slide 8: .*A parked car.* \(Civic\)/);
  const project = join(tmp, "left-slides"); cpSync(lib("granary", "template", "project"), join(project, "project"), { recursive: true });
  const divider = join(project, "project", "slides", "section-who.html");
  writeFileSync(divider, readFileSync(divider, "utf8").replaceAll("#E8622A", "#1B6E8C").replaceAll("#2A1F1A", "#0B2A3A"));
  assert.ok((await check(project)).left.some((l) => l.n === 2 && l.template === "Granary"), "a recoloured drawing is still the template's");
  // redrawn, it is yours
  writeFileSync(divider, readFileSync(divider, "utf8").replace(/<svg[\s\S]*?<\/svg>/, '<svg width="1920" height="1080" viewBox="0 0 1920 1080"><path d="M0 700C300 640 600 760 960 700S1600 640 1920 700V1080H0Z" fill="#1B6E8C"/></svg>'));
  assert.ok(!(await check(project)).left.some((l) => l.n === 2));
  // a deck with nothing of a template's says nothing
  const own = await check(join(root, "server", "test", "fixtures", "drawn-bars.pptx"));
  assert.deepEqual(own.left, []);
  assert.ok(!/template's own pictures/.test(own.text));
});

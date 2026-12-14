/* deckspec web app: an interface for the deckspec MCP server. Every action is a real MCP tool call to
   POST /mcp, the same tools Claude calls. "View as agent" shows those calls and replies, word for word. */
"use strict";

const STORE = "deckspec-app-v3";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const local = (url) => String(url || "").replace(/^https?:\/\/[^/]+/, ""); // same server, relative path

let state = (() => { try { return { q: "", compare: [], ...JSON.parse(localStorage.getItem(STORE) || "{}") }; } catch { return { q: "", compare: [] }; } })();
{ const shared = new URLSearchParams(location.search).get("q"); if (shared != null) state.q = shared; } // ?q= links open a search
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} };

/* ---------- MCP client ---------- */
const calls = []; // the latest tool calls, for View as agent
let nextId = 1;
async function mcp(name, args = {}) {
  const request = { jsonrpc: "2.0", id: nextId++, method: "tools/call", params: { name, arguments: args } };
  const res = await fetch("/mcp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(request) });
  if (!res.ok) throw new Error(`deckspec answered ${res.status}`);
  const response = await res.json();
  calls.unshift({ at: new Date(), request, response });
  calls.length = Math.min(calls.length, 12);
  if (response.error) throw new Error(response.error.message);
  const r = response.result;
  if (r.isError) throw new Error(r.content?.[0]?.text || "tool error");
  return { data: r._meta?.["deckspec/data"], result: r };
}
let cloud = null; // every tag in the library with its count, from inspiration_search: suggestions, not a vocabulary

/* ---------- tiny markdown for guide text ---------- */
function md(src) {
  const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|\W)\*([^*\s][^*]*)\*(?=\W|$)/g, "$1<em>$2</em>");
  const out = []; const lines = String(src).replace(/\r/g, "").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^```/.test(l)) { const buf = []; while (++i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i]); out.push(`<pre>${esc(buf.join("\n"))}</pre>`); continue; }
    if (/^#{1,3} /.test(l)) { const n = Math.min(4, l.match(/^#+/)[0].length + 1); out.push(`<h${n}>${inline(l.replace(/^#+ /, ""))}</h${n}>`); continue; }
    if (/^\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]); i--;
      const cells = (r) => r.replace(/^\||\|\s*$/g, "").split("|").map((c) => c.trim());
      const body = rows.filter((r) => !/^\|\s*:?-/.test(r));
      out.push(`<table class="md"><thead><tr>${cells(body[0]).map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.slice(1).map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
      continue;
    }
    if (/^(- |\d+\. )/.test(l)) {
      const ordered = /^\d+\. /.test(l); const items = [];
      while (i < lines.length && /^(- |\d+\. )/.test(lines[i])) items.push(lines[i++].replace(/^(- |\d+\. )/, "")); i--;
      out.push(`<${ordered ? "ol" : "ul"} class="list">${items.map((x) => `<li>${inline(x)}</li>`).join("")}</${ordered ? "ol" : "ul"}>`);
      continue;
    }
    if (/^---\s*$/.test(l)) { out.push("<hr>"); continue; }
    if (l.trim()) out.push(`<p>${inline(l)}</p>`);
  }
  return out.join("\n");
}

/* ---------- search ---------- */
function searchForm(tags) {
  const q = state.q || "";
  const has = (t) => q.toLowerCase().includes(t.toLowerCase());
  return `<form class="filters-side" onsubmit="return false" aria-label="Search">
    <div class="field"><label for="q">Describe your deck</label><input type="search" id="q" value="${esc(q)}" placeholder="investor update for the board, read before the meeting"></div>
    <fieldset class="facet"><legend>Add words</legend><div class="chips">${tags.slice(0, 30).map(({ tag, count }) =>
      `<button type="button" class="chip" data-tag="${esc(tag)}" aria-pressed="${has(tag)}">${esc(tag)} <span class="count">${count}</span></button>`).join("")}</div></fieldset>
    <p><button type="button" class="btn ghost small" data-clear>Clear</button></p>
  </form>`;
}

function resultCard(r) {
  const key = `${r.source}/${r.id}`;
  return `<article class="look-card card">
    ${r.role ? `<p class="role">${r.role === "best fit" ? "Best fit" : "A deliberate contrast"}</p>` : ""}
    <a href="#/inspiration/${key}" tabindex="-1" aria-hidden="true"><img src="${esc(local(r.thumb_url))}" alt="" loading="lazy"></a>
    <div class="body"><h3><a href="#/inspiration/${key}">${esc(r.name)}</a>${r.source === "project" ? ' <span class="badge">your library</span>' : ""}</h3>
      <p>${esc(r.summary)}</p>
      ${r.why?.length ? `<ul class="why">${r.why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
      <div class="actions"><label class="check"><input type="checkbox" data-compare="${key}" ${state.compare.includes(key) ? "checked" : ""}> Compare</label><a class="btn ghost small" href="#/inspiration/${key}">Open</a></div></div>
  </article>`;
}

async function searchView() {
  const args = { images: false, limit: 24 };
  if (state.q) args.q = state.q;
  const { data } = await mcp("inspiration_search", args);
  cloud = data.tag_cloud;
  const roles = data.results.filter((r) => r.role);
  const rest = data.results.filter((r) => !r.role);
  return `<div class="search-layout">
    ${searchForm(cloud)}
    <section aria-labelledby="res-h">
      <div class="spread"><h1 id="res-h">Find inspiration</h1><p class="muted" aria-live="polite">${data.q ? `${data.total} matched by ${esc(data.ranking)}` : `${data.total} Inspirations`}</p></div>
      <p class="lede">Describe the deck the way you would to a designer, as Claude does. Every result says why it matched.</p>
      ${data.note ? `<p class="note">${esc(data.note)}</p>` : ""}
      ${roles.length ? `<div class="recs">${roles.map(resultCard).join("")}</div>` : ""}
      ${rest.length ? `<h2 class="sub">${roles.length ? "Also worth a look" : "All Inspirations"}</h2><div class="look-grid">${rest.map(resultCard).join("")}</div>` : ""}
      ${data.q && !data.results.length ? `<p class="empty">Nothing matches. Describe the deck differently, or more broadly.</p>` : ""}
    </section>
  </div>${compareBar()}`;
}

function compareBar() {
  if (!state.compare.length) return "";
  return `<div class="compare-bar"><div class="card"><span>${state.compare.length} selected</span>${state.compare.length === 2 ? `<a class="btn small" href="#/compare/${state.compare.join("/")}">Compare</a>` : `<span class="muted">pick one more</span>`}<button type="button" class="btn ghost small" data-compare-clear>Clear</button></div></div>`;
}

/* ---------- one Inspiration ---------- */
const cache = new Map();
async function getItem(source, id) {
  const k = `${source}/${id}`;
  if (!cache.has(k)) cache.set(k, (await mcp("inspiration_get", { id, source, images: false })).data);
  return cache.get(k);
}
function slideFigure(it, s, i, withLesson) {
  const star = it.featured?.includes(s.id) ? ' <span class="badge">featured</span>' : "";
  return `<figure><button type="button" class="shot" data-view="${it.source}/${it.id}" data-index="${i}" aria-label="Open slide ${i + 1}: ${esc(s.title)}"><img src="${esc(local(s.image_url))}" alt="" loading="lazy"></button><figcaption>${i + 1}. ${esc(s.title)} <span class="muted">· ${esc(s.kind)}</span>${star}${withLesson && s.lesson ? `<span class="lesson">Why it works: ${esc(s.lesson)}</span>` : ""}</figcaption></figure>`;
}
function templatesCard(it) {
  const t = it.templates || {};
  if (!t.pptx && !t.slides_project && !t.html) return "";
  const row = (fmt, label, href, path) => `<li><b>${label}</b>${href ? ` · <a href="${esc(local(href))}" download>download</a>` : ""} · <button type="button" class="btn ghost small" data-copy-template="${esc(it.source)}/${esc(it.id)}/${fmt}">Copy into project</button><br><code class="small">${esc(path)}</code></li>`;
  return `<div class="card pad" style="margin-top:2rem"><h3>Templates</h3><p class="muted">Built by the builders' own rules. "Copy into project" runs the same <code>template_copy</code> tool Claude calls.</p><ul class="list">${[
    t.pptx && row("pptx", "PowerPoint (.pptx)", t.pptx_url, t.pptx),
    t.slides_project && row("slides", "/slides project", null, t.slides_project),
    t.html && row("html", "HTML", t.html_url, t.html),
  ].filter(Boolean).join("")}</ul><p class="small" data-copy-result></p></div>`;
}
function palette(it) {
  return `<ul class="palette" aria-label="Palette">${it.swatches.map((s) => `<li><span class="sw" style="background:${esc(s.hex)}"></span>${esc(s.role)}<br>${esc(s.hex)}</li>`).join("")}</ul><p class="muted small" style="margin-top:.6rem">${esc(it.palette)}</p>`;
}
async function inspirationView(source, id) {
  const it = await getItem(source, id);
  return `<p><a href="#/">← Find inspiration</a></p>
  <div class="look-head">
    <div><p class="eyebrow">${esc(it.density)}${it.argument ? ` · ${esc(it.argument)} argument` : ""}${it.source === "project" ? " · your library" : ""}</p><h1>${esc(it.name)}</h1><p class="lede">${esc(it.summary)}</p>
      <ul class="tags">${it.tags.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
    </div>
    <div>${palette(it)}</div>
  </div>
  <div class="slide-grid">${it.slides.map((s, i) => slideFigure(it, s, i, true)).join("")}</div>
  ${templatesCard(it)}
  ${it.text ? `<article class="card pad prose" style="margin-top:2rem">${md(it.text.replace(/^# .*\n/, ""))}</article>` : `<div class="card pad" style="margin-top:2rem"><div class="two"><div><h3>What it believes</h3><ul class="list">${(it.believes || []).map((b) => `<li>${esc(b)}</li>`).join("")}</ul></div><div><h3>How it shows</h3><ul class="list">${(it.shows || []).map((b) => `<li>${esc(b)}</li>`).join("")}</ul></div></div></div>`}`;
}

async function compareView(a, b) {
  const [A, B] = await Promise.all([getItem(...a.split("/")), getItem(...b.split("/"))]);
  const n = Math.max(A.slides.length, B.slides.length);
  let cells = "";
  for (let i = 0; i < n; i++) for (const it of [A, B]) cells += it.slides[i] ? slideFigure(it, it.slides[i], i) : "<div></div>";
  const head = (it) => `<div class="col-head"><h2><a href="#/inspiration/${it.source}/${it.id}">${esc(it.name)}</a></h2><p class="muted">${esc(it.density)} · ${esc(it.tags.slice(0, 4).join(", "))}</p></div>`;
  return `<p><a href="#/">← Find inspiration</a></p><h1 style="margin:1rem 0 1.5rem">${esc(A.name)} and ${esc(B.name)}</h1><div class="compare">${head(A)}${head(B)}${cells}</div>`;
}

/* ---------- guide, library, status ---------- */
const TOPICS = [["workflow", "How Claude makes a deck"], ["arguments", "Five ways to argue"], ["speaker-notes", "Speaker notes"], ["storyline", "Storyline"], ["titles", "Action titles"], ["evidence", "Evidence"], ["principles", "Principles"], ["review", "Reviewing rendered slides"], ["tells", "Tells (review only)"], ["curation", "Curation standard"]];
async function guideView(topic = "workflow") {
  const { data } = await mcp("deckspec_guide", { topic });
  return `<div class="search-layout"><nav class="filters-side" aria-label="Guide topics"><ul class="toc">${TOPICS.map(([id, label]) => `<li><a href="#/guide/${id}"${id === topic ? ' aria-current="page"' : ""}>${label}</a></li>`).join("")}</ul></nav>
  <article class="prose">${md(data.text)}</article></div>`;
}

async function libraryView() {
  const { data: st } = await mcp("deckspec_guide", { topic: "status" });
  return `<h1>Your library</h1><p class="lede">Decks your team owns, saved as Inspirations in this project's <code>.deckspec/library/</code>. Claude recommends them alongside the built-in ones and says which is which. You can also ask Claude to "save this deck as inspiration".</p>
  <p class="muted" style="margin-top:.6rem">Project library: <code>${esc(st.libraries.project)}</code></p>
  <form class="form card pad" data-save style="margin-top:1.5rem;max-width:none" onsubmit="return false">
    <div class="field"><label for="s-id">Id</label><input type="text" id="s-id" name="id" required pattern="[a-z][a-z0-9-]{1,40}" placeholder="harbor-house"></div>
    <div class="field"><label for="s-name">Name</label><input type="text" id="s-name" name="name" required placeholder="Harbor House"></div>
    <div class="field full"><label for="s-summary">Its character, in a sentence or two</label><input type="text" id="s-summary" name="summary" required></div>
    <div class="field full"><label for="s-tags">Tags, separated by commas: words people would search with</label><input type="text" id="s-tags" name="tags" required placeholder="partner briefing, customers, presented live, calm, dark slides"></div>
    <div class="field"><label for="s-density">Density</label><select id="s-density" name="density"><option>dense</option><option selected>medium</option><option>sparse</option></select></div>
    <div class="field full"><label for="s-slides">Folder of the deck's slide images (PNG, in slide order)</label><input type="text" id="s-slides" name="slides_dir" required></div>
    <label class="check full"><input type="checkbox" name="owner_confirmed"> This deck is ours to keep and reuse</label>
    <p class="full"><button type="submit" class="btn">Save as an Inspiration</button></p>
    <div class="full" id="save-out" role="status"></div>
  </form>`;
}

const PPT_NOTE = "Claude Code runs its own copy: /mcp there shows whether your session is connected.";
async function statusView() {
  const { data } = await mcp("deckspec_guide", { topic: "status" });
  const row = (k, v) => `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>`;
  const m = data.memb, p = data.ppt_mcp;
  // the server asks ppt-mcp in the background: look again until it has answered
  if (p.status === "checking") setTimeout(() => { if (location.hash === "#/status") route(); }, 1500);
  const pill = (s, ok) => `<span class="pill${ok ? " ok" : ""}">${esc(s)}</span>`;
  return `<h1>Status</h1><p class="lede">What the deckspec server is running, as Claude sees it through <code>deckspec_guide</code> with topic <code>status</code>.</p>
  <table class="scores" style="margin-top:1.5rem;max-width:60rem"><tbody>
    ${row("deckspec", esc(data.deckspec))}${row("Engine", esc(data.engine))}${row("Inspirations", esc(data.inspirations))}
    ${row("Built-in library", `<code>${esc(data.libraries["built-in"])}</code>`)}${row("Project library", `<code>${esc(data.libraries.project)}</code>`)}
    ${row("memb", `${pill(m.status, m.status === "connected")} ${m.pocket ? `pocket <code>${esc(m.pocket)}</code>, ${esc(m.mapped)} Inspirations mapped` : esc(m.why || "")}`)}
    ${row("ppt-mcp", `${pill(p.status, p.status === "ready")} ${p.status === "ready" ? `${p.server?.version ? `version ${esc(p.server.version)}. ` : ""}It starts, and PowerPoint is installed. ${PPT_NOTE}` : p.status === "checking" ? "asking it who it is" : esc(p.why || "")}`)}
    ${row("Web app", esc(data.web_app))}
    ${data.broken.length ? row("Broken Inspirations", esc(JSON.stringify(data.broken))) : ""}
  </tbody></table>`;
}

/* ---------- router ---------- */
async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const main = $("#main");
  let nav = "find";
  main.setAttribute("aria-busy", "true");
  try {
    let html;
    if (parts[0] === "inspiration") html = await inspirationView(parts[1], parts[2]);
    else if (parts[0] === "compare") html = await compareView(`${parts[1]}/${parts[2]}`, `${parts[3]}/${parts[4]}`);
    else if (parts[0] === "guide") { html = await guideView(parts[1]); nav = "guide"; }
    else if (parts[0] === "library") { html = await libraryView(); nav = "library"; }
    else if (parts[0] === "status") { html = await statusView(); nav = "status"; }
    else html = await searchView();
    main.innerHTML = html;
  } catch (e) {
    main.innerHTML = `<div class="card pad"><h1>deckspec isn't answering</h1><p class="lede">${esc(e.message)}</p><p style="margin-top:1rem">Start it with <code>node server/deckspec.mjs --web</code> in the plugin folder, or open a Claude Code session with the deckspec plugin, then reload.</p></div>`;
  }
  main.removeAttribute("aria-busy");
  $$("[data-nav]").forEach((a) => (a.dataset.nav === nav ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  document.title = `${$("h1", main)?.textContent || "deckspec"} · deckspec`;
}
addEventListener("hashchange", () => { route().then(() => { scrollTo(0, 0); $("#main").focus({ preventScroll: true }); }); });

/* ---------- events ---------- */
let debounce;
document.addEventListener("input", (e) => {
  if (e.target.id !== "q") return;
  clearTimeout(debounce);
  debounce = setTimeout(async () => {
    state.q = e.target.value || ""; save();
    await route();
    const q = $("#q"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }, 300);
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (!t.dataset.compare) return;
  const k = t.dataset.compare;
  state.compare = t.checked ? [...new Set([...state.compare, k])].slice(-2) : state.compare.filter((x) => x !== k);
  save(); route();
});
document.addEventListener("click", async (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.tag) {
    const tag = t.dataset.tag, q = state.q || "";
    const i = q.toLowerCase().indexOf(tag.toLowerCase());
    state.q = i >= 0 ? (q.slice(0, i) + q.slice(i + tag.length)).replace(/\s*,\s*,/g, ",").replace(/^[\s,]+|[\s,]+$/g, "") : q ? `${q}, ${tag}` : tag;
    save(); route(); return;
  }
  if (t.hasAttribute("data-clear")) { state.q = ""; save(); route(); return; }
  if (t.hasAttribute("data-compare-clear")) { state.compare = []; save(); route(); return; }
  if (t.dataset.view) { openViewer(t.dataset.view, Number(t.dataset.index)); return; }
  if (t.dataset.copyTemplate) {
    const [source, id, format] = t.dataset.copyTemplate.split('/');
    const out = t.closest('.card').querySelector('[data-copy-result]');
    try { const { data } = await mcp('template_copy', { id, source, format, to: 'deck' }); out.textContent = 'Copied to ' + data.copied[0]; }
    catch (err) { out.textContent = err.message; }
    return;
  }
  if (t.id === "agent-open") { openAgent(); return; }
  if (t.type === "submit" && t.closest("form[data-save]")) saveForm(t.closest("form"));
});

async function saveForm(form) {
  if (!form.reportValidity()) return;
  const fd = new FormData(form);
  const args = { id: fd.get("id"), name: fd.get("name"), summary: fd.get("summary"), owner_confirmed: fd.get("owner_confirmed") === "on",
    tags: String(fd.get("tags") || "").split(",").map((t) => t.trim()).filter(Boolean), density: fd.get("density"), slides_dir: fd.get("slides_dir") };
  const out = $("#save-out");
  try { const { data } = await mcp("inspiration_save", args); cloud = null; out.innerHTML = `<p><strong>Saved.</strong> <a href="#/inspiration/project/${esc(data.saved)}">Open ${esc(data.saved)}</a></p>`; }
  catch (err) { out.innerHTML = `<p class="note">${esc(err.message)}</p>`; }
}

/* ---------- slide viewer ---------- */
const viewer = $("#viewer");
let vItem = null, vIndex = 0;
async function openViewer(key, index) {
  vItem = await getItem(...key.split("/")); vIndex = index;
  $("#viewer-title").textContent = vItem.name; show();
  if (!viewer.open) viewer.showModal();
}
function show() {
  const s = vItem.slides[vIndex];
  $("#viewer-stage").innerHTML = `<img src="${esc(local(s.image_url))}" alt="${esc(`${vItem.name} slide ${vIndex + 1}: ${s.title}`)}">`;
  $("#viewer-count").textContent = `Slide ${vIndex + 1} of ${vItem.slides.length}`;
  $("#viewer-caption").textContent = `${s.title} · ${s.kind}`;
  $("#viewer-prev").disabled = vIndex === 0;
  $("#viewer-next").disabled = vIndex === vItem.slides.length - 1;
}
$("#viewer-prev").addEventListener("click", () => { if (vIndex > 0) { vIndex--; show(); } });
$("#viewer-next").addEventListener("click", () => { if (vIndex < vItem.slides.length - 1) { vIndex++; show(); } });
viewer.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") $("#viewer-next").click(); if (e.key === "ArrowLeft") $("#viewer-prev").click(); });

/* ---------- view as agent: the real MCP traffic ---------- */
function openAgent() {
  const seen = (r) => (r.content || []).map((c) => (c.type === "image" ? `[image: PNG, ${Math.round((c.data.length * 0.75) / 1024)} KB]` : c.text)).join("\n\n");
  const tokens = (r) => (r.content || []).reduce((n, c) => n + (c.type === "image" ? 1600 : Math.ceil(c.text.length / 4)), 0);
  $("#agent-body").innerHTML = calls.length
    ? `<p>The deckspec tool calls this page made, newest first, and the reply Claude reads for each. This page asks for replies without images; Claude gets the best fit and contrast thumbnails, or the slides, as images where marked. The page itself reads the same reply as data.</p>
      ${calls.map((c, i) => `<details${i === 0 ? " open" : ""}><summary><code>${esc(c.request.params.name)}</code> <span class="muted">· ${esc(c.at.toLocaleTimeString())} · ~${tokens(c.response.result || {}).toLocaleString("en")} tokens</span></summary>
        <p class="muted small" style="margin-top:.5rem">Arguments</p><pre>${esc(JSON.stringify(c.request.params.arguments, null, 1))}</pre><p class="muted small">What Claude reads</p><pre>${esc(c.response.result ? seen(c.response.result) : JSON.stringify(c.response.error))}</pre></details>`).join("")}`
    : "<p>No tool calls yet.</p>";
  $("#agent").showModal();
}
if (!("closedBy" in HTMLDialogElement.prototype)) { // light dismiss where <dialog closedby> is missing (Safari)
  for (const dlg of $$('dialog[closedby="any"]')) {
    const outside = (e) => { const r = dlg.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    let down = false;
    dlg.addEventListener("pointerdown", (e) => { down = outside(e); });
    dlg.addEventListener("pointerup", (e) => { if (down && outside(e)) dlg.close(); });
  }
}

route().then(() => { if (new URLSearchParams(location.search).has("agent")) openAgent(); });

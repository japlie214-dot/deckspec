// What an audience would see go wrong on a PowerPoint slide: text on text, text off its panel or the slide, text too
// faint to read. Measured by the bundled ppt-mcp (ppt_check_layout); deckspec runs it and passes on only those.
// It works on a copy with its own name, so a deck the agent has open in PowerPoint is never touched or closed.
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decode, unzip } from "./deckread.mjs";
import { StdioClient } from "./memb.mjs";

const SEEN = new Set(["overlap", "off_slide", "low_contrast", "chart_overlap", "sample_text"]);
const TOUCH_PT = 4; // boxes that graze each other by less look fine on screen
const AIR = 0.2; // the empty part of a line around its letters, as a share of their size: a huge number may lie this deep over its label
const FAINT = 2.5; // contrast below this is hard to see at any size; between this and the WCAG minimum is the designer's call
// how the templates and PowerPoint name shapes that carry no words; a text an agent calls "Line 2 title" is not one
const DECOR = /^(Dot|Background)$/, PICTURE = /^Picture( \d+|:.*)?$/, SHAPE = /^(Dot|Background|Panel|Rule|Picture( \d+|:.*)?)$/;

/** Per slide: the largest letters of each named shape in points, and whether shapes leave or travel on it, so that two may take turns in one place. Where shapes only arrive, the last picture holds them all. */
export function slideFacts(file) {
  const facts = {};
  for (const [name, data] of Object.entries(unzip(readFileSync(file)))) {
    const n = /^ppt\/slides\/slide(\d+)\.xml$/.exec(name)?.[1];
    if (!n) continue;
    const xml = data.toString("utf8"), sizes = {};
    for (const sp of xml.split("<p:sp>").slice(1)) {
      const id = decode(/<p:cNvPr\b[^>]*?\bname="([^"]*)"/.exec(sp)?.[1] || "");
      sizes[id] = Math.max(sizes[id] || 0, ...[...sp.matchAll(/\bsz="(\d+)"/g)].map((m) => m[1] / 100));
    }
    facts[n] = { animated: /presetClass="(exit|path)"/.test(xml), sizes };
  }
  return facts;
}

/** The faults worth an agent's time, in slide order: [{ n, type, what, fix }]. */
export function seenFaults(issues, facts = {}) {
  const forgiven = new Set(); // words allowed a little past their panel: their contrast is measured against the slide behind it
  const isSeen = (i) => {
    const { animated = false, sizes = {} } = facts[i.slide_index] || {}, names = i.shapes || [], first = `${i.slide_index} ${names[0]}`;
    if (!SEEN.has(i.type)) return false;
    if (i.type === "off_slide") return !SHAPE.test(names[0] || "");
    if (i.type === "low_contrast") return !animated && i.contrast < FAINT && !forgiven.has(first); // over a photo there is no one contrast: the render shows it
    if (i.type !== "overlap") return true;
    if (animated || names.some((s) => DECOR.test(s))) return false;
    if (names.some((s) => PICTURE.test(s)) && !/hidden under/.test(i.message)) return false; // a picture's empty parts hold labels
    const allowed = Math.max(TOUCH_PT, AIR * Math.max(0, ...names.map((s) => sizes[s] || 0)));
    const deep = i.past_edges ? Math.max(...Object.values(i.past_edges)) : i.overlap_pt ? Math.min(i.overlap_pt.width, i.overlap_pt.height) : Infinity;
    if (i.past_edges && deep <= allowed) forgiven.add(first);
    return deep > allowed;
  };
  const contrastLast = [...issues].sort((a, b) => (a.type === "low_contrast") - (b.type === "low_contrast"));
  return contrastLast.filter(isSeen).sort((a, b) => a.slide_index - b.slide_index).map((i) => ({ n: i.slide_index, type: i.type, what: i.message, fix: i.fix }));
}

export async function checkLayout(file, { command, powerPoint, timeoutMs = 90_000 }) {
  if (process.env.DECKSPEC_LAYOUT === "off") return { skipped: "switched off with DECKSPEC_LAYOUT=off" };
  if (!(await powerPoint())) return { skipped: "Microsoft PowerPoint was not found" };
  const dir = mkdtempSync(join(tmpdir(), "deckspec-layout-"));
  const copy = join(dir, `layout-${process.pid}-${Date.now()}.pptx`);
  let client, open = false, result;
  const run = async (tool, params, presentation) => {
    const res = await client.request("tools/call", { name: "ppt_run", arguments: { tool, params, ...(presentation ? { presentation } : {}) } }, timeoutMs);
    const body = (res.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
    if (res.isError) throw new Error(body.slice(0, 200));
    const out = JSON.parse(body);
    if (out.error) throw new Error(String(out.error).slice(0, 200));
    return out;
  };
  try {
    copyFileSync(file, copy);
    const facts = slideFacts(copy);
    const [cmd, ...args] = command;
    client = new StdioClient(cmd, args, "ppt-mcp");
    await client.request("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "deckspec-layout", version: "1" } }, 30_000);
    client.notify("notifications/initialized", {});
    await run("ppt_open_presentation", { file_path: copy, read_only: true, with_window: false });
    open = true;
    const { issues = [] } = await run("ppt_check_layout", {}, copy);
    result = { faults: seenFaults(issues, facts), closed: false, animated: Object.keys(facts).filter((n) => facts[n].animated).map(Number) };
  } catch (e) {
    result = { skipped: String(e.message || e) };
  } finally {
    if (open) result.closed = await run("ppt_close_presentation", { presentation_name: copy }).then((o) => o.success === true, () => false);
    client?.end();
    try { rmSync(dir, { recursive: true, force: true }); } catch { /* PowerPoint may hold it a moment longer: the system clears its temp folder */ }
  }
  return result;
}

/** The deck_check lines for a layout result. */
export function layoutLines(r) {
  if (r.skipped) return [`Layout not measured (${r.skipped}). Run ppt-mcp's ppt_check_layout on the deck yourself, or look hard at every render for text on text.`];
  const moving = r.animated?.length ? [`Slide ${r.animated.join(", ")}: shapes leave or move here, so overlaps and contrast were not judged. Play it and look.`] : [];
  if (!r.faults.length) return [`Layout, measured in PowerPoint: no text runs into other text, off its panel or off the slide${moving.length ? " on the slides judged" : ""}.`, ...moving];
  return [`Fix before you finish. Layout, measured in PowerPoint, as the audience will see it (${r.faults.length}). Shorten the words first; move or resize second:`, ...r.faults.map((f) => `- slide ${f.n}: ${f.what}${f.fix ? ` ${f.fix}` : ""}`), ...moving];
}

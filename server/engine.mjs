// The deckspec search engine. One input: a plain description of the deck.
// - Keywords: SQLite FTS5 over each Inspiration's name, tags and text (porter stemming, bm25). Always on, deterministic.
// - Meaning: when memb is installed, its vector search over deckspec's own pocket. Blended in and weighted higher.
// No phrase parser, synonym list or controlled vocabulary: the agent describes the deck in its own words.
import { DatabaseSync } from "node:sqlite";

const norm = (s) => String(s ?? "").trim().toLowerCase();
const STOP = new Set(["main", "evidence", "the", "and", "for", "with", "our", "your", "their", "deck", "decks", "slides", "slide", "presentation", "some", "that", "this", "about", "something", "like", "want", "need", "make", "from", "into", "will", "should", "who", "what", "are", "was", "its", "one", "very", "more", "less"]);
const wordsOf = (s) => norm(s).replace(/[^\p{L}\p{N}+#]+/gu, " ").trim(); // plain words, so any name compares safely
const BEFORE = ["use", "using", "like", "with", "pick", "choose", "style of", "based on", "from"]; // "use Civic"
const AFTER = ["template", "inspiration", "style", "look", "deck"]; // "the Civic template"
const W_MEANING = 0.65; // share of the score from memb when it is connected
const PHRASE = 0.4; // what a whole-phrase tag adds to the keyword score
const DENSITIES = ["dense", "medium", "sparse"];

export class Engine {
  constructor(inspirations) {
    this.items = inspirations.filter((i) => !i.error);
    this.errors = inspirations.filter((i) => i.error);
    this.db = new DatabaseSync(":memory:");
    this.db.exec("CREATE VIRTUAL TABLE docs USING fts5(key UNINDEXED, name, tags, body, tokenize='porter unicode61')");
    const ins = this.db.prepare("INSERT INTO docs (key, name, tags, body) VALUES (?, ?, ?, ?)");
    for (const i of this.items) {
      const body = [i.summary, ...i.believes, ...i.shows, ...(i.lessons || []), i.palette, ...i.slides.map((s) => `${s.title} ${s.kind} ${s.lesson || ""}`)].join(" ");
      ins.run(this.key(i), i.name, [...i.tags, i.density].join(" "), body);
    }
  }

  key(i) { return `${i.source}:${i.id}`; }
  get(name, source) { // the id, or the name as a person writes it: "Town Hall", "civic"
    const plain = wordsOf(name);
    for (const is of [(i) => i.id === name, (i) => wordsOf(i.id) === plain || wordsOf(i.name) === plain]) {
      const hit = this.items.find((i) => is(i) && (!source || i.source === source)) || this.items.find(is);
      if (hit) return hit;
    }
    return undefined;
  }

  /** The Inspiration a request names outright: "Civic", "use Civic for the council", "in the style of Town Hall". */
  named(q, source) {
    const asked = ` ${wordsOf(q)} `;
    return this.items.find((i) => {
      const name = wordsOf(i.name);
      if (!name || (source && i.source !== source)) return false;
      return asked === ` ${name} ` || BEFORE.some((w) => asked.includes(` ${w} ${name} `) || asked.includes(` ${w} the ${name} `)) || AFTER.some((w) => asked.includes(` ${name} ${w} `));
    }) || null;
  }

  /** Every tag in the library with how many Inspirations carry it: suggestions for people, not a vocabulary. */
  tagCloud() {
    const c = new Map();
    for (const i of this.items) for (const t of new Set(i.tags.map(norm))) c.set(t, (c.get(t) || 0) + 1);
    return [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag, count]) => ({ tag, count }));
  }

  /** The meaningful words of a text: lower case, no stop words, at least three letters. */
  words(q) {
    return [...new Set(norm(q).replace(/[^\p{L}\p{N}\s'-]/gu, " ").split(/[\s-]+/).filter((w) => w.length > 2 && !STOP.has(w)))];
  }

  /** FTS5 keyword relevance, 0..1 relative to the best hit. */
  keywordScores(q) {
    const words = this.words(q);
    if (!words.length) return new Map();
    const match = words.map((w) => (w.length >= 4 ? `"${w.replace(/"/g, "")}"*` : `"${w.replace(/"/g, "")}"`)).join(" OR ");
    const rows = this.db.prepare("SELECT key, bm25(docs, 0, 4.0, 3.0, 1.0) AS s FROM docs WHERE docs MATCH ? ORDER BY s").all(match);
    const best = rows.length ? -rows[0].s : 1;
    return new Map(rows.map((r) => [r.key, best > 0 ? -r.s / best : 0]));
  }

  /**
   * params: { q, limit, source }
   * extra: { meaning: Map(key -> 0..1) from memb }
   */
  search(params = {}, extra = {}) {
    const q = String(params.q || "").trim();
    const kw = this.keywordScores(q);
    const meaning = extra.meaning || new Map();
    const useMeaning = meaning.size > 0;
    const words = this.words(q);
    // a tag of several words that stands in the description word for word ("ranking that changed", "part to whole") says more than its words apart
    const said = ` ${wordsOf(q)} `;
    for (const i of this.items) {
      const whole = i.tags.filter((t) => wordsOf(t).includes(" ") && said.includes(` ${wordsOf(t)} `)).length;
      if (whole) kw.set(this.key(i), (kw.get(this.key(i)) || 0) + PHRASE * Math.min(2, whole));
    }
    const top = Math.max(1, ...kw.values());
    for (const [k, v] of kw) kw.set(k, v / top);

    const pool = this.items.filter((i) => !params.source || i.source === params.source);
    const scored = pool.map((i) => {
      const key = this.key(i);
      const k = kw.get(key) || 0;
      const m = meaning.get(key) || 0;
      const score = useMeaning ? W_MEANING * m + (1 - W_MEANING) * k : k;
      const tagHits = i.tags.filter((t) => this.words(t).some((w) => words.some((x) => x === w || (x.length >= 4 && w.startsWith(x)) || (w.length >= 4 && x.startsWith(w)))));
      const why = [];
      if (tagHits.length) why.push(`tagged ${tagHits.slice(0, 4).join(", ")}`);
      if (m >= 0.3) why.push(`close in meaning (${m.toFixed(2)})`);
      if (k > 0 && !tagHits.length) why.push("matches your words");
      return { item: i, score, keyword: k, meaning: m, why };
    });

    // relevant = a keyword hit, or close enough in meaning; with no query, everything in name order
    let relevant = !q ? scored : scored.filter((r) => r.keyword > 0 || r.meaning >= 0.35);
    relevant.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
    if (q && relevant.length) { const floor = 0.15 * relevant[0].score; while (relevant.length > 1 && relevant.at(-1).score < floor) relevant.pop(); }
    const asked = q && this.named(q, params.source);
    if (asked) { // asked for by name: it is the best fit, whatever the words score
      const hit = scored.find((r) => r.item === asked);
      relevant = [{ ...hit, score: Math.max(hit.score, relevant[0]?.score || 0), why: ["you named it", ...hit.why] }, ...relevant.filter((r) => r.item !== asked)];
    }
    const limit = Math.max(1, Math.min(24, params.limit || 5));
    const best = q ? relevant[0] || null : null;

    // A deliberate contrast: the most relevant Inspiration of a different density.
    let contrast = null;
    if (best) {
      const gap = (r) => Math.abs(DENSITIES.indexOf(r.item.density) - DENSITIES.indexOf(best.item.density));
      const others = scored.filter((r) => r !== best && r.item.density !== best.item.density);
      others.sort((a, b) => b.score - a.score || gap(a) - gap(b) || a.item.name.localeCompare(b.item.name));
      contrast = others[0] || null;
    }
    const page = relevant.slice(0, limit);
    if (contrast && !page.includes(contrast)) page.push(contrast);

    return {
      q, ranking: useMeaning ? "meaning (memb) + keywords (FTS5)" : "keywords (FTS5)",
      total: relevant.length,
      results: page.map((r) => ({
        id: r.item.id, source: r.item.source, name: r.item.name, summary: r.item.summary,
        role: r === best ? "best fit" : r === contrast ? "contrast" : undefined,
        score: Math.round(r.score * 100) / 100, why: r.why.length ? r.why : ["a different density, for contrast"],
        tags: r.item.tags, density: r.item.density, argument: r.item.argument || undefined,
      })),
    };
  }
}

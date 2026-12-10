# `deckspec` — Plugin Spec (v1.1)

> Describes deckspec as built at plugin version 0.6.0. Supersedes earlier versions of this file and the original draft (`deckspec_spec.v0.1-draft.md`); §8 lists what changed. Identity (SOUL, CRAFT, voice) lives on the kanban board.

## 0. Identity

| Field | Value |
| :--- | :--- |
| **Canonical name** | `deckspec` (plugin `name`, permanent) |
| **Display name** | `deckspec — curated deck inspiration` |
| **Repository** | `https://github.com/japlie214-dot/deckspec` (repo = plugin root = its own marketplace) |
| **Marketplace** | `deckspec-plugins`, declared in `.claude-plugin/marketplace.json` |
| **Install** | `claude plugin marketplace add japlie214-dot/deckspec` then `claude plugin install deckspec@deckspec-plugins` |
| **What it is** | A curated library of deck **Inspirations** behind a search engine, served as an MCP server with tools. A thin skill tells Claude when and how to use the tools. The web app is an interface to the same server. |
| **Builds on** | Whichever slide builder Claude uses: `/slides`, `/pptx`, or a future one. deckspec never builds slides and never overrides a builder. |
| **Surfaces** | Local Claude Code and Cowork. claude.ai chat is out of scope. |
| **Requires** | Node.js 22.5+ (built-in `node:sqlite`). Nothing else; no npm dependencies. memb is optional. |
| **One line** | deckspec is Claude's source of deck inspiration: a curated library of excellent decks, searched by tags, recommended with reasons, whichever builder makes the slides. |

### Principles
1. **Inspiration source.** The curated Inspirations are the product. Every feature either makes the library better or helps Claude find and use the right one.
2. **Inspire, never dictate.** An Inspiration shows what is possible; it is never a template to copy. No sizes, grids or coordinates in deckspec's instructions.
3. **Enhance, never replace.** The builder owns how slides are made. deckspec restates none of a builder's mechanics.
4. **Trust the agent.** No validators, scores or gates on Claude's output. When output is weak, improve the Inspirations.
5. **Tools, not files.** Claude calls deckspec's tools; it never browses deckspec's files. Search is a real engine over tags, not judgment over an index.
6. **One door for people and agents.** The web app calls the same MCP tools Claude calls; "View as agent" shows the actual calls and replies.

## 1. How it works

```text
 builder in context ─▶ storyline (titles, one stop) ─▶ inspiration_search ─▶ inspiration_get ─▶ builder builds, notes in speaker notes ─▶ review
```

| Step | What Claude does |
| :--- | :--- |
| Storyline | Writes one action title per slide plus the evidence that proves it; shows the titles in chat and asks once. No files written. `deckspec_guide` serves the storyline, titles and evidence guides. |
| Search | `inspiration_search` with tags it can infer (occasion, how it is seen, audience…). Shows best fit and contrast with thumbnails and the engine's reasons. Asks only for a tag it cannot infer that changes the answer. |
| Study | `inspiration_get` returns the character and the slide images. |
| Build | In the builder, by its own rules. Each slide's **speaker notes** carry the talk track and an `Evidence: … · Source: …` line. No `storyline.md`, no `brief.md`. |
| Review | Renders the builder's way, then `deckspec_guide tells`; checks story, own direction, tells; fixes in the builder. |

**Save as inspiration:** `inspiration_save` copies a deck the user owns, as slide images, into `.deckspec/library/inspirations/<id>/` with plain-word tags and a density, after the user confirms ownership.

## 2. The library

- **Inspiration** = `inspirations/<id>/` with `inspiration.json` (tags, each slide's title and kind, palette swatches), `character.md` (what it believes, how it shows, palette), `slides/s<N>.png` and `thumb.png`. Images only: no HTML, `.pptx` or scripts ship, so nothing invites copying and nothing ties deckspec to a builder. The built-in decks' HTML sources live in `specimens/`, used only by the maintainer's render script.
- **Tags are free, plain words** people would search with: occasions, audiences, how it is seen, mood, look. No controlled vocabulary, synonym list or phrase parser: the agent describes the deck in its own words, FTS5 matches words, and memb matches meaning.
- **Density** (dense, medium, sparse) is the one fixed property; it lets the contrast be a deliberately different density.
- Slide kinds (cover, bridge, table, timeline, hero number…) are stored per slide and indexed as words.
- 13 built-in Inspirations: consulting-slate, ledger, chartroom, lab-notes, swiss-grid, editorial-ink, signal-pitch, field-guide, warm-studio, town-hall, obsidian-keynote, gallery-mono, granary. 3 storylines serve as examples in `deckspec_guide storyline`.
- **Project library:** `.deckspec/library/inspirations/` in the user's project, same layout, searched together with the built-in one (`source: built-in | project`).
- **Curation standard** (`references/curation.md`) is unchanged in spirit: excellent, distinct, coherent, for a real occasion, honest, clean to share, and now *well tagged*.

## 3. The server

One Node process, `server/deckspec.mjs`, started by the plugin's `.mcp.json` (`node ${CLAUDE_PLUGIN_ROOT}/server/deckspec.mjs`). Two doors:

- **stdio** MCP for Claude Code and Cowork.
- **HTTP** on `127.0.0.1:47291`: the web app at `/`, the same tools at `POST /mcp` (MCP JSON-RPC, JSON responses), library images at `/library/…`. Only `localhost`/`127.0.0.1` hosts and origins are answered. If the port is taken (a second session), that process serves stdio only. `node server/deckspec.mjs --web` runs the web app without Claude.

Four tools. Claude reads `content`: short text plus images, written for an agent (a search reply is about 1–2k characters plus two thumbnails). The web app reads `structuredContent`: the same answer as data, with URLs and a tag cloud for suggestions.

| Tool | Does |
| :--- | :--- |
| `inspiration_search` | `q`: the deck in plain words (plus `limit`, `source`, `images`). No tag lists in the schema. Returns best fit, a contrast of another density and other matches, each with why, plus thumbnails of the two. Without `q` it lists everything and says to describe the deck. |
| `inspiration_get` | Character, palette, tags, each slide's id, kind and title, and the slides as images (all, or the ones named). |
| `inspiration_save` | A user-owned deck as slide PNGs plus at least three plain tags, a density and its character, into the project library. Refuses until `owner_confirmed` is true; the id is confined to the library folder. |
| `deckspec_guide` | Topics: workflow, storyline, titles, evidence, speaker-notes, principles, tells, curation, status. |

**Engine** (`server/engine.mjs`): an in-memory SQLite **FTS5** index (porter stemming, prefix matching, bm25 weighted name > tags > body). Without memb the score is keyword relevance. With memb the score is 65% memb meaning + 35% keywords, Results need a keyword hit or a meaning score of at least 0.35, and at least 15% of the best score. Every tool call is checked against its input schema (`server/validate.mjs`).

**memb, wrapped** (`server/memb.mjs`): if the memb plugin is installed (found through Claude Code's `installed_plugins.json`), deckspec starts `memb mcp` as its own child and keeps a **`deckspec` pocket** with one form, `deckspec-inspiration`: one node per Inspiration, re-synced when its tags or character change. Searches use memb's vector search in that pocket (only its `meaning` and `both` matches; keywords are FTS5's job). Past choices are deliberately not recorded: a pick can't be verified as right, and recorded picks would feed back into the ranking. The agent never calls memb for deckspec. `confirmed` is sent only if memb's schema asks for it. Without memb, or with `DECKSPEC_MEMB=off`, search is purely deterministic.

## 4. Package

```text
deckspec/
├── .claude-plugin/{plugin.json, marketplace.json}
├── .mcp.json                 starts server/deckspec.mjs
├── server/                   deckspec.mjs  engine.mjs  library.mjs  memb.mjs  tools.mjs  test/
├── skills/deckspec/
│   ├── SKILL.md              thin: when and how to use the tools
│   ├── library/              inspirations/<id>/{inspiration.json, character.md, slides/, thumb.png}  storylines/<id>.md
│   └── references/           curation.md  storyline/{template, title-rewrites, evidence}.md
├── skills/principles/        SKILL.md (direction, passes, review)  references/tells.md
├── app/                      index.html  app.js  app.css   (an MCP client, served by the server)
├── evals/                    one folder per case
├── specimens/<id>/           sample-deck.html: maintainer source for the built-in images, never read by the plugin
├── scripts/                  render-thumbs.ps1 (thumbs + per-slide PNGs)  check-library.py
└── docs/                     this spec
```

## 5. Testing

- `claude plugin validate --strict .`
- `node --test "server/test/*.test.mjs"`: starts the real server over stdio and HTTP; checks the four tools, plain-description ranking (investor update read alone → Ledger), a short text reply, determinism, an empty answer that says what to do, slide images, errors, saving a user deck (refused without confirmation, with a path outside the library or bad arguments; then found by search), same answer over HTTP as stdio, refusal of foreign origins, and the memb pocket end to end against a temporary memb store.
- `python scripts/check-library.py`: every Inspiration has its files, slide titles, at least three tags and a density, no slide image is blank, and no HTML sits in the shipped library.
- Behavioral evals (`claude plugin eval . --scaffold --allow-tools Write Edit`): storyline, titles, recommendation (graders now require the `inspiration_search` call), own library, save as inspiration (`inspiration_save`), no-trigger.

## 6. Roadmap

| Release | Theme | Status |
| :--- | :--- | :--- |
| 0.1.0 — Library | Skill re-centred on browse, recommend, draw inspiration | built |
| 0.2.0 — Breadth | 12 looks; curation standard | built |
| 0.3.0 — Your inspiration | Project libraries; save as inspiration | built |
| 0.4.0 — Marketplace | Repository installable as a marketplace | built |
| 0.5.0 — Browser app | Human-agent parity app | built, replaced by 0.6 |
| **0.6.0 — Search engine** | MCP server with tools; Inspirations with free tags; plain-language search on FTS5 + memb vector search; memb pocket wrapped; web app as an MCP client; speaker notes instead of storyline/brief files | **built** |

Next candidates: more Inspirations where the facet counts show gaps; a `.pptx` import for `inspiration_save`. **Not planned:** Anthropic directory submission, claude.ai chat. **Parked:** PowerPoint polish through `ppt-mcp`.

## 7. Privacy and credits

- Everything runs on the user's machine. The HTTP door binds to `127.0.0.1` only and refuses other hosts and origins. No telemetry, no network calls of deckspec's own.
- With memb installed, deckspec writes its `deckspec` pocket (one node per Inspiration) into the user's memb store. Nothing about the user's decks or requests is stored.
- Credits: `heydamir/unslop` (CC BY 4.0, method and tells adapted, attributed in the `principles` skill and `tells.md`), `ItsssssJack/power-design` (MIT, research re-expressed as reasons in the `principles` skill, principles re-expressed), Barbara Minto and Dan Galletta (storyline method), Tufte and Reynolds.

## 8. Changes

**v1.1 (plugin 0.6.0):** deckspec ships as an **MCP server with tools**; Claude no longer reads library files. Samples are now **Inspirations** with free tags; search takes a plain description and runs on SQLite FTS5, with memb's vector search for meaning when installed, returning a best fit and a contrast. Per-slide notes go into the builder's **speaker notes**; `storyline.md` and `brief.md` are gone. The **web app is an MCP client** of the same server. memb is wrapped: deckspec keeps its own pocket. Scope narrowed to local Claude Code and Cowork. `index.md`, `brief.md`, `save-inspiration.md`, `brand-template.md` and `build-app.py` removed.


**v1.0:** spec rewritten to match the built plugin (0.4.0): library of 12 looks and 3 storylines, project libraries and save-as-inspiration, repository as marketplace. Directory submission dropped from the roadmap.

**v0.6:** deckspec is an **inspiration source**. The curated samples are the core: Claude browses the library, recommends samples and draws inspiration from them. Roadmap rebuilt around the library (v0.1 Library, v0.2 Breadth, v0.3 Your inspiration, v0.4 Directory); PowerPoint polish parked. Identity rewritten to match.

**v0.5:** philosophy over prescription. deckspec no longer overrides or restates the builders: `builders.md`, `sizes.md`, `layouts.md` and `craft.md` are gone, replaced by `principles.md`; looks carry `character.md` (temperament and palette) instead of `style.md` (px tables, grids, theme objects); sample decks are specimens to study, not templates to copy; the brief is a short creative brief in plain words; `visual-picker.md` became `evidence.md`.

**v0.4:** deckspec is an enhancer read *after* the builder skill and doesn't care which builder (`/slides` or `/pptx`); one model-invoked `deckspec` skill replaces `storyline` + `design-direction`; templates live inside the skill folder so they reach every surface; the avoid-list became `tells.md`, read only at self-review; skills written per `writing-for-agents`.

**v0.3** (from v0.2):

1. **All deterministic checks removed**: storyline validator, scoring recommender, brand validator, budget tests. Claude judges; templates guide.
2. **No deckspec code**: the `deckspec` MCP server, Python package, `uv.lock` and launcher are gone. The plugin is skills, templates, one agent and `.mcp.json`.
3. **`/slides` is the named builder**; deckspec's output is a storyline + brief handed to it, and polish feedback flows back to it.
4. **`ppt-mcp` bundled via `uvx` with an exact pin**, now that its README confirms `uvx ppt-mcp` install, catalog mode as default, and **macOS support**. The earlier "Windows-only" limit was wrong.
5. **Templates expanded into the main deliverable**: full sample decks per look, storyline examples, title rewrites, layout pattern files, fix recipes.
6. `heal-pptx` renamed `polish-pptx`; releases reduced to three.

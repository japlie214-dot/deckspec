# `deckspec` — Plugin Spec (v1.2)

> Describes deckspec as built at plugin version 0.7.0. Supersedes earlier versions of this file and the original draft (`deckspec_spec.md` at the repository root, v0.1); §8 lists what changed. Identity (SOUL, CRAFT, voice) lives on the kanban board.

## 0. Identity

| Field | Value |
| :--- | :--- |
| **Canonical name** | `deckspec` (plugin `name`, permanent) |
| **Display name** | `deckspec — curated deck inspiration` |
| **Repository** | `https://github.com/japlie214-dot/deckspec` (repo = plugin root = its own marketplace) |
| **Marketplace** | `deckspec-plugins`, declared in `.claude-plugin/marketplace.json` |
| **Install** | `claude plugin marketplace add japlie214-dot/deckspec` then `claude plugin install deckspec@deckspec-plugins` |
| **What it is** | A curated library of deck **Inspirations** behind a search engine, served as an MCP server. Each Inspiration teaches design judgment and ships editable templates built by the builders' own rules. Around it: free image search, and render and read-back checks for the finished deck. The web app is an interface to the same server. |
| **Builds on** | Whichever slide builder Claude uses: `/slides`, `/pptx`, plain python-pptx, or a future one. deckspec never overrides a builder. |
| **Surfaces** | Local Claude Code and Cowork. claude.ai chat is out of scope. |
| **Requires** | Node.js 22.5+ (built-in `node:sqlite`). Optional: memb (meaning search), Chrome or Edge (rendering HTML decks), PowerPoint or LibreOffice (rendering .pptx). No npm dependencies. |
| **One line** | deckspec helps any Claude agent make slides that convey better than the raw text they came from: the right Inspiration, its template, the reasons behind it, and a check of the result. |

### Principles
1. **Inspiration source.** The curated Inspirations are the product. Every feature either makes the library better or helps Claude find, learn from and use the right one.
2. **Teach, then let the agent make it its own.** An Inspiration explains each of its choices as a reusable reason (why this layout pattern, type scale, pairing, accent). Its template is a starting point the agent adapts, never a form to fill.
3. **Enhance, never replace.** The builder owns how slides are made. Templates are built by the builders' rules so an ordinary agent adapts them by those same rules.
4. **Help, don't gate.** `deck_render` and `deck_check` show the agent what it made; they never block or score it.
5. **Tools, not files.** Claude calls deckspec's tools; it never browses deckspec's files.
6. **One door for people and agents.** The web app calls the same MCP tools Claude calls and has no powers of its own.

## 1. How it works

```text
storyline (argument + titles, one stop) ─▶ inspiration_search ─▶ inspiration_get ─▶ template_copy ─▶ builder builds, notes in speaker notes ─▶ deck_render + deck_check
```

| Step | What Claude does |
| :--- | :--- |
| Storyline | Picks how the deck argues (`deckspec_guide arguments`), writes one action title per slide plus its evidence, digests the source for this audience, shows the titles and asks once. |
| Search | `inspiration_search` with the deck in plain words. Best fit and contrast, each with thumbnail, look (fonts, accent, ground), argument, templates and why. |
| Learn | `inspiration_get`: the full teaching text, four featured slides with why each works, fonts in PowerPoint and on the web, template paths. |
| Build | `template_copy` (pptx or slides) into the project, then adapt its slides or use it as a skeleton. Every word, figure and chart datum is the user's. Speaker notes carry the talk track and an `Evidence: … · Source: …` line. `image_search` and `image_save` for photos and logos with credits. |
| Check | `deck_render` (or ppt-mcp for a .pptx) to look at every slide (`deckspec_guide review`), `deck_check` against the source for the titles alone, missing notes and untraced figures. Fix and render again. |

**Save as inspiration:** `inspiration_save` copies a deck the user owns, as slide images, into `.deckspec/library/inspirations/<id>/` with plain-word tags and a density, after the user confirms ownership.

## 2. The library

- **Inspiration** = `inspirations/<id>/` with `inspiration.json` (schema 3: tags, density, argument, four featured slide ids, theme, and per slide its id, kind, claim title and lesson), `inspiration.md` (what it believes, design lessons, adapting it, palette), `template/project/` (a `/slides` project), `template.html` and `template.pptx` (generated), `slides/<id>.png` and `thumb.png` (generated). The formula and its checks are in `references/curation.md`.
- **Templates** are built from the `/slides` project by `scripts/build-templates.mjs`: headless Chrome measures the slides (`scripts/lib/extract.js`), python-pptx writes the PPTX (`scripts/lib/pptx_writer.py`) with theme colours and fonts, Title Only placeholders, native charts from `data-chart` specs (line, bar, column, waterfall), pictures for drawings, and notes. Web fonts map to Office metric twins (Caladea→Cambria, Carlito→Calibri, Arimo→Arial…) and a per-font baseline table matches PowerPoint's line placement. `scripts/check-templates.ps1` renders each PPTX in PowerPoint and scores it against the HTML.
- **Tags are free, plain words**; density (dense, medium, sparse) lets the contrast differ deliberately; the argument (pyramid, narrative, instructional, showcase, briefing) is the other fixed property.
- 29 built-in Inspirations: allotment, atlas, brickwork, chartroom, civic, confluence, consulting-slate, counterpart, curtain, editorial-ink, expedition, field-guide, gallery-mono, granary, hundred, lab-notes, ledger, lightbox, long-haul, obsidian-keynote, pulse, relay, signal-pitch, spotlight, swiss-grid, tickover, town-hall, trace, warm-studio. 3 storylines serve as examples in `deckspec_guide storyline`. All original and fictional.
- **Project library:** `.deckspec/library/inspirations/` in the user's project, same layout, searched together with the built-in one (`source: built-in | project`). Templates there work the same way (`build-templates.mjs --dir`).

## 3. The server

One Node process, `server/deckspec.mjs`, started by the plugin's `.mcp.json`. Two doors: **stdio** MCP for Claude, and **HTTP** on `127.0.0.1:47291` (the web app at `/`, the same tools at `POST /mcp`, library files at `/library/…`; local hosts and origins only).

| Tool | Does |
| :--- | :--- |
| `inspiration_search` | `q`: the deck in plain words. Best fit, a contrast of another density, other matches, each with why, look, argument and templates, plus thumbnails of the two. |
| `inspiration_get` | Full teaching text, type, slides with lessons, four featured slide images (or named ones, or all), template paths. |
| `template_copy` | Copies an Inspiration's pptx, `/slides` project or html into the project folder; refuses paths outside it and never overwrites. |
| `image_search` | Wikimedia Commons and Openverse, free licences only, with licence, credit line and thumbnails; logos ranked first for `kind: logo`. |
| `image_save` | Downloads a result into the project and appends its credit to `CREDITS.md`. |
| `deck_render` | Every slide of a `/slides` project or HTML deck as a PNG, through headless Chrome or Edge (`server/render.mjs`, `server/browser.mjs`). A .pptx goes to ppt-mcp's `ppt_export_images`. |
| ppt-mcp (bundled) | `ykuwai/ppt-mcp` (MIT) as the plugin's second server, `uvx ppt-mcp`, in catalog mode: live PowerPoint for building, charts, previews and layout checks. deckspec does not rebuild what it does. |
| `deck_check` | Reads a .pptx (a dependency-free zip reader), `/slides` project or HTML deck back: titles alone, placeholder use, notes, and every figure on the slides not found in the source (`server/deckread.mjs`). |
| `inspiration_save` | A user-owned deck as slide PNGs plus tags, a density and its character, into the project library, after `owner_confirmed`. |
| `deckspec_guide` | Topics: workflow, arguments, storyline, titles, evidence, speaker-notes, principles, review, tells, curation, status. |

**Engine** (`server/engine.mjs`): in-memory SQLite FTS5 over name, tags and body (teaching text and slide lessons), with memb's vector search for meaning when installed (65% meaning, 35% keywords). **memb, wrapped** (`server/memb.mjs`): deckspec keeps its own `deckspec` pocket; the agent never calls memb for it.

## 4. Package

```text
deckspec/
├── .claude-plugin/{plugin.json, marketplace.json}
├── .mcp.json                 starts server/deckspec.mjs
├── server/                   deckspec.mjs engine.mjs library.mjs memb.mjs tools.mjs images.mjs render.mjs browser.mjs deckread.mjs validate.mjs test/
├── skills/deckspec/
│   ├── SKILL.md              when and how to use the tools
│   ├── library/              inspirations/<id>/{inspiration.json, inspiration.md, template/project/, template.html, template.pptx, slides/, thumb.png}  storylines/
│   └── references/           curation.md review.md storyline/{arguments, template, title-rewrites, evidence}.md
├── skills/principles/        SKILL.md  references/tells.md
├── app/                      the web app (an MCP client)
├── evals/                    plugin evals; field/ (levels, rubric, fixtures)
├── scripts/                  build-templates.mjs check-templates.ps1 render-pptx.ps1 check-library.py author-inspiration.mjs migrate-to-slides.mjs field-test.mjs lib/
└── docs/                     this spec
```

## 5. Testing

- `claude plugin validate --strict .`
- `node --test "server/test/*.test.mjs"`: the real server over stdio and HTTP: all nine tools, ranking, teaching text and templates in `inspiration_get`, `template_copy` confinement, `deck_check` on a pptx and a `/slides` project, `deck_render` through the browser (a .pptx is sent to ppt-mcp), saving, HTTP parity, origin refusal, memb in a temporary store. `DECKSPEC_NET_TESTS=1` adds the live image search.
- `python scripts/check-library.py`: the full formula for built-ins (files, schema, sections, notes, fonts ≥24px, template slide and note counts).
- `scripts/check-templates.ps1`: PowerPoint renders of every template against the HTML.
- **Field tests** (`node scripts/field-test.mjs <level>`): a fresh Haiku 5.5 agent with only deckspec loaded builds a deck from a real Wikipedia article; judged by `evals/field/RUBRIC.md` on truth, digestion, design and process; Sonnet 5.5 at medium effort is the one retry when the model, not deckspec, failed. Levels climb through audiences, builders, dense data, conflicting sources, brand rules, tight counts, the user's own library and vague briefs.

## 6. Roadmap

| Release | Theme | Status |
| :--- | :--- | :--- |
| 0.1–0.5 | Library, breadth, project libraries, marketplace, browser app | built |
| 0.6.0 — Search engine | MCP server, free tags, FTS5 + memb, web app as MCP client | built |
| **0.7.0 — Inspirations that teach** | Teaching text and lessons, editable templates for /pptx and /slides, image search, render and read-back checks, argument types, field tests | **built** |

Next candidates: more Inspirations where field tests show gaps; `.pptx` import for `inspiration_save`; a web app view of lessons and templates.

## 7. Privacy and credits

- Runs on the user's machine; the HTTP door binds to `127.0.0.1` only. No telemetry. Network only for `image_search` / `image_save` (Wikimedia Commons, Openverse and the image host) and Google Fonts when an HTML template renders.
- With memb installed, deckspec writes its `deckspec` pocket into the user's memb store. Nothing about the user's decks or requests is stored.
- Credits: `hugohe3/ppt-master` (MIT: argument types and the review structure), `heydamir/unslop` (CC BY 4.0), `ItsssssJack/power-design` (MIT), Barbara Minto and Dan Galletta (storyline method), Tufte and Reynolds.

## 8. Changes

**v1.2 (plugin 0.7.0):** Inspirations teach and ship templates. Schema 3 adds lessons, featured slides, theme and argument; `character.md` became `inspiration.md`; `specimens/` became `template/project/` per Inspiration, with generated `template.html` and `template.pptx`. Principle 2 changed from "inspire, never dictate; never a template" to "teach, then let the agent make it its own": field tests showed agents build faster and better from an adaptable template, and the lessons keep the judgment. New tools `template_copy`, `image_search`, `image_save`, `deck_render`, `deck_check`. Principle 4 changed from "no validators" to "help, don't gate". Network use added for image search only.

**v1.1 (plugin 0.6.0):** MCP server with tools; Inspirations with free tags; FTS5 + memb; speaker notes instead of storyline and brief files; web app as an MCP client.

**v1.0 and earlier:** see git history of this file.

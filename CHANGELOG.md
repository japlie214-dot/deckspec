# Changelog

## Unreleased
- New built-in Inspiration **Granary**: the house style of a large integrated food company: warm, sure-footed, grounded; a drawn sunrise over fields and a mill, a logo (a half-sun over furrows) that becomes the cover scene and the dividers and appears nowhere else, one orange per slide, a quieter technical register. Original and fictional (Kalimaya Agro), safe to publish.
- New skill **`principles`** (`/deckspec:principles`): a design lead's reasoning for slides. It sets a direction first (moment, character, moments, signature), then works through passes in order (argument, space, color, words, type, evidence, images), then reviews with squint, glance, grayscale and swap checks and the tells. Drawn from power-design (MIT), re-expressed as reasons without measurements, and from unslop (CC BY 4.0). It fires on its own for designing, critiquing or fixing slides.
- deckspec's principles and tells now live in that skill, so there's one source; `deckspec_guide` topics `principles` and `tells` serve them from there.

## 0.6.0 — Search engine
- deckspec is an **MCP server** (`server/deckspec.mjs`, Node 22.5+, no dependencies), started by the plugin's `.mcp.json`. Four tools: `inspiration_search`, `inspiration_get`, `inspiration_save`, `deckspec_guide`. Claude reads short text and images; the web app reads the same reply as structured data.
- Samples are **Inspirations**, each with free tags in plain words and a density in `inspiration.json`. No controlled vocabulary.
- Inspirations ship as **images only** (slide PNGs, thumbnail, character note, tags). The HTML sources of the built-in ones moved to `specimens/`, outside the shipped library.
- `inspiration_search` takes one thing: the deck described in plain words. SQLite FTS5 ranks by keywords; with memb installed, its vector search over deckspec's own `deckspec` pocket ranks by meaning and carries most of the weight. Best fit plus a contrast of another density, with reasons. No phrase parser or synonym list to maintain.
- Claude only ever calls deckspec; deckspec operates memb. Past choices are not recorded: ranking comes only from the request and the library.
- Per-slide notes go into **speaker notes**; `deck/storyline.md` and `deck/brief.md` are no longer written.
- The **web app** is an MCP client served by the server at `http://127.0.0.1:47291`; "View as agent" shows the real tool calls.
- Per-slide images rendered for every Inspiration. Removed `index.md`, `brief.md`, `save-inspiration.md`, `brand-template.md`, `build-app.py`, `app/data.js`. Scope is local Claude Code and Cowork.

## 0.5.0 — Browser app
- `app/`: a static browser app for going through deckspec like the agent. It covers plan a deck (your deck, storyline, recommend, inspiration, hand-off), a library with looks, palettes, slide kinds and your own library, side-by-side compare, a full-size slide viewer, storylines and principles.
- "View as agent" on every screen shows the exact skill files Claude reads at that point, with token estimates (human-agent parity from the original draft).
- Hand-off writes `deck/storyline.md`, `deck/brief.md` and a prompt for Claude to copy or download.
- `scripts/build-app.py` builds `app/data.js` from the skill. It replaces `gallery.html` and `scripts/build-gallery.py`.

## 0.4.0 — Marketplace
- The repository is its own plugin marketplace: `claude plugin marketplace add japlie214-dot/deckspec`, then `claude plugin install deckspec@deckspec-plugins`.
- README with install, use, the library at a glance and developer commands.

## 0.3.0 — Your inspiration
- Project libraries in `.deckspec/library/`, browsed alongside the built-in library; recommendations say which library a sample comes from.
- "Save this as inspiration": capture a deck the user owns as a sample (`references/save-inspiration.md`).
- Brand files live in the project library as `brands/<name>.md`.
- Evals for team-library recommendations and save-as-inspiration.

## 0.2.0 — Breadth
- Seven new looks: Signal Pitch, Ledger, Chartroom, Field Guide, Town Hall, Lab Notes, Gallery Mono (twelve in all).
- Curation standard (`references/curation.md`).
- `gallery.html` for browsing the library, built by `scripts/build-gallery.py`; `scripts/check-library.py` for library housekeeping.

## 0.1.0 — Library
- deckspec re-centred as an inspiration source: the `deckspec` skill browses a tagged library (`library/index.md`), recommends a best fit and a contrast with thumbnails and reasons, and draws inspiration from the chosen sample.
- Five looks (Consulting Slate, Editorial Ink, Swiss Grid, Obsidian Keynote, Warm Studio) and three sample storylines in the library.
- References: principles, review tells, creative brief, storyline template, title rewrites, evidence guide, brand template. deckspec never restates or overrides a builder's mechanics.
- Plugin manifest and marketplace (`deckspec-plugins`); eval suite.

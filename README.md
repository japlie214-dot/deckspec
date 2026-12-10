# deckspec

**Curated deck inspiration for Claude.** deckspec is a library of excellent sample decks, called Inspirations, behind a search engine. Claude searches it while it builds your slides with whichever builder it uses, such as `/slides` or `/pptx`.

Designers don't start from a blank page; they start from a wall of references. deckspec is that wall. It never overrides the builder and never dictates sizes or shapes: it shows Claude what good looks like and trusts it to make something of its own.

- **Search:** Claude describes the deck in plain words ("investor update for the board, read before the meeting") and `inspiration_search` returns a best fit and a deliberate contrast, with thumbnails and the reasons each matched. Keywords are matched by SQLite FTS5; with memb installed, meaning is matched by its vector search.
- **Inspire:** Claude opens the chosen Inspiration, studies its character and slides, and brings its spirit to your material in the builder's own way.
- **Storyline:** before any styling, Claude drafts the argument as claim-style titles and asks you to confirm it. Each slide's talk track and evidence go into its speaker notes.
- **Review:** Claude looks at the rendered slides as a design lead would and fixes what reads as machine-made.
- **Principles:** a second skill, `/deckspec:principles`, carries a design lead's reasoning for slides: set a direction, work through hierarchy, space, color, words, type, charts and images in order, then review. It also fires on its own whenever you ask Claude to design, critique or fix slides, with or without the library.
- **Your own library:** save your team's best decks as Inspirations in your project, and they are searched alongside the built-in ones.
- **Learns with memb:** if the memb plugin is installed, deckspec keeps its own memb pocket mapping the library, and uses memb's vector search to rank by meaning. You never operate memb for it.

## Install

Add this repository as a plugin marketplace, then install the plugin:

```bash
claude plugin marketplace add japlie214-dot/deckspec
claude plugin install deckspec@deckspec-plugins
```

Or inside Claude Code:

```text
/plugin marketplace add japlie214-dot/deckspec
/plugin install deckspec@deckspec-plugins
```

Update later with `claude plugin marketplace update deckspec-plugins`.

deckspec runs locally in Claude Code and Cowork. It needs Node.js 22.5 or later and nothing else.

## Use

Ask for a deck the way you normally would:

> Here are my Q3 notes. Build the investor update as a PowerPoint file.

Claude works in the builder (`/pptx` here) with deckspec's tools beside it: it drafts the storyline and asks you to confirm it, searches for Inspirations and shows you two with reasons, builds with notes in each slide's speaker notes, and reviews. You can also ask for inspiration alone ("what should this deck look like?") or invoke the skill with `/deckspec:deckspec`.

### Your own library

Say "save this deck as inspiration" about a deck your team owns, and Claude renders its slides to images and adds it to `.deckspec/library/inspirations/` in your project, tagged in plain words. Your brand works the same way: save a deck in your brand as an Inspiration.

## The library

Thirteen original Inspirations, each shipped as its slide images, a thumbnail, a note on its character and tags, plus three sample storylines. No HTML, PowerPoint files or scripts ship: an Inspiration is something to look at, not a template to run. All companies and figures in them are fictional.

| | Inspiration | For |
| :-- | :-- | :-- |
| ![](skills/deckspec/library/inspirations/consulting-slate/thumb.png) | **Consulting Slate**: crisp, quiet, exact | Board reviews, QBRs, strategy |
| ![](skills/deckspec/library/inspirations/ledger/thumb.png) | **Ledger**: calm, disciplined, numerate | Investor updates, budget reviews |
| ![](skills/deckspec/library/inspirations/chartroom/thumb.png) | **Chartroom**: data journalism | Data reports, analytics readouts |
| ![](skills/deckspec/library/inspirations/lab-notes/thumb.png) | **Lab Notes**: shows its working | Research readouts, experiments |
| ![](skills/deckspec/library/inspirations/swiss-grid/thumb.png) | **Swiss Grid**: precise and technical | Architecture reviews, specs |
| ![](skills/deckspec/library/inspirations/editorial-ink/thumb.png) | **Editorial Ink**: a well-edited report | Research briefings, case studies |
| ![](skills/deckspec/library/inspirations/signal-pitch/thumb.png) | **Signal Pitch**: about the customer | Sales pitches, proposals |
| ![](skills/deckspec/library/inspirations/field-guide/thumb.png) | **Field Guide**: one skill at a time | Training, onboarding |
| ![](skills/deckspec/library/inspirations/warm-studio/thumb.png) | **Warm Studio**: decisions made together | Workshops, roadmaps |
| ![](skills/deckspec/library/inspirations/town-hall/thumb.png) | **Town Hall**: the whole company in one room | All-hands, kick-offs |
| ![](skills/deckspec/library/inspirations/obsidian-keynote/thumb.png) | **Obsidian Keynote**: one thing per slide | Keynotes, launches |
| ![](skills/deckspec/library/inspirations/gallery-mono/thumb.png) | **Gallery Mono**: the work speaks | Portfolios, agency credentials |
| ![](skills/deckspec/library/inspirations/granary/thumb.png) | **Granary**: a logo that becomes the deck, used only where it matters | Investor presentations, public exposes, company overviews |

## The web app

While Claude Code or Cowork has deckspec loaded, open **http://127.0.0.1:47291**. Without Claude, run `node server/deckspec.mjs --web` from the plugin folder.

The web app is an interface to the deckspec MCP server: every search and every Inspiration you open is the same tool call Claude makes, answered by the same engine.

- **Find inspiration:** describe your deck the way Claude does, or click common tags to add their words. Results show why they matched, with a best fit and a contrast. A `?q=` link opens a search.
- **Inspiration pages:** every slide full size, the character, the palette, and "Choose for my deck". Compare two side by side.
- **Your library:** save a deck your team owns as an Inspiration, from a folder of its slide images (PowerPoint: File → Export → PNG).
- **Guide** and **Status**, including whether memb is connected.
- **View as agent:** the actual tool calls this page made and the reply Claude reads for each, with token estimates.

It only answers on this machine (`127.0.0.1`).

## Develop

```bash
claude --plugin-dir .                         # load for one session
claude plugin validate --strict .             # check manifest and structure
node --test "server/test/*.test.mjs"          # server end to end (stdio, HTTP, memb in a temp store)
python scripts/check-library.py               # every Inspiration has its files, tags and slide titles
powershell -File scripts/render-thumbs.ps1    # slide images + thumbnails from specimens/ (Edge or Chrome)
claude plugin eval . --scaffold --allow-tools Write Edit   # behavioral evals (uses model calls)
```

New Inspirations must meet the curation standard in `skills/deckspec/references/curation.md`. The design is in `docs/deckspec_spec.md`.

## Privacy

Everything runs on your machine. The web app listens on `127.0.0.1` only and refuses other hosts and origins. deckspec makes no network calls of its own and sends no telemetry. With memb installed, it keeps a `deckspec` pocket in your memb store.

## License

MIT. Review tells are adapted from [heydamir/unslop](https://github.com/heydamir/unslop) (CC BY 4.0). Principles draw on power-design (MIT), the Minto pyramid, Tufte and Reynolds.

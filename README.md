<img src="app/icon.svg" width="88" alt="deckspec logo: a lowercase d built as a picture frame around one slide">

# deckspec

**Curated deck inspiration for Claude, with templates that teach.** deckspec is a library of excellent sample decks, called Inspirations, behind a search engine. Claude searches it before it builds your slides with whichever builder it uses (`/slides`, `/pptx` or plain python-pptx), starts from the chosen Inspiration's ready template, and learns from it why the design works.

Designers don't start from a blank page; they start from a wall of references. deckspec is that wall, and every piece on it explains itself: why this layout, this type scale, this pairing of typefaces, this one accent. The point is slides that convey better than the raw text they came from.

- **Search:** Claude describes the deck in plain words ("investor update for the board, read before the meeting") and `inspiration_search` returns a best fit and a deliberate contrast, with thumbnails, each look's fonts and accent, and the reasons each matched.
- **Learn:** `inspiration_get` gives the chosen Inspiration's full teaching text (what it believes, its design lessons, how to adapt it), its four featured slides as images with why each works, its fonts in PowerPoint and on the web, and its templates.
- **Start from a template:** every built-in Inspiration ships an editable `template.pptx` (theme colours and fonts, title placeholders, native charts with their data, speaker notes) and a `/slides` project, both built by the builders' own rules. `template_copy` puts one in your project; Claude keeps the look and replaces every word, figure and chart datum with yours.
- **Argue, then design:** before styling, Claude picks how the deck argues (pyramid, narrative, instructional, showcase or briefing), drafts claim-style titles and asks you to confirm them. Each slide's talk track and evidence go into its speaker notes.
- **Pictures with credits:** `image_search` finds free-to-use photos and logos on Wikimedia Commons and Openverse, with licence and credit line; `image_save` puts one in your project and records its credit.
- **Live PowerPoint, bundled:** deckspec installs [ppt-mcp](https://github.com/ykuwai/ppt-mcp) (MIT) beside it, so Claude can build and polish a .pptx in PowerPoint: native charts, slide previews, layout checks and slide images. It needs Windows or macOS with PowerPoint and [uv](https://docs.astral.sh/uv/); without them deckspec works as before. The web app's Status page says whether it works on your computer, and what is missing if not.
- **Check what the audience sees:** `deck_render` renders every slide of a `/slides` or HTML deck to an image (for a .pptx, ppt-mcp's `ppt_export_images`). `deck_check` reads the deck back: the titles alone, slides without notes, and every figure on the slides that your source doesn't contain.
- **Principles:** a second skill, `/deckspec:principles`, carries a design lead's reasoning for slides. It fires on its own whenever you ask Claude to design, critique or fix slides.
- **Your own library:** save your team's best decks as Inspirations in your project, and they are searched alongside the built-in ones and win when they fit.
- **Learns with memb:** if the memb plugin is installed, deckspec keeps its own memb pocket mapping the library and uses memb's vector search to rank by meaning.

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

Twenty-nine original Inspirations. Each ships its teaching text (`inspiration.md`), slide images with a lesson per slide, a thumbnail, tags, an editable `template.pptx`, a `/slides` project and the same deck as `template.html`. All companies and figures in them are fictional; real photos are public domain or openly licensed and credited.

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
| ![](skills/deckspec/library/inspirations/atlas/thumb.png) | **Atlas**: pictures explain, words label | Science explainers, public talks, consultations |
| ![](skills/deckspec/library/inspirations/expedition/thumb.png) | **Expedition**: the photo essay | Field reports, expeditions, conservation talks |
| ![](skills/deckspec/library/inspirations/lightbox/thumb.png) | **Lightbox**: the picture explains, words label it, steps build on click | Lessons, science talks, how-it-works |
| ![](skills/deckspec/library/inspirations/civic/thumb.png) | **Civic**: the decision paper that draws the thing being decided | Council and committee papers, planning, consultations |
| ![](skills/deckspec/library/inspirations/warm-studio/thumb.png) | **Warm Studio**: decisions made together | Workshops, roadmaps |
| ![](skills/deckspec/library/inspirations/town-hall/thumb.png) | **Town Hall**: the whole company in one room | All-hands, kick-offs |
| ![](skills/deckspec/library/inspirations/obsidian-keynote/thumb.png) | **Obsidian Keynote**: one thing per slide | Keynotes, launches |
| ![](skills/deckspec/library/inspirations/gallery-mono/thumb.png) | **Gallery Mono**: the work speaks | Portfolios, agency credentials |
| ![](skills/deckspec/library/inspirations/granary/thumb.png) | **Granary**: a logo that becomes the deck, used only where it matters | Investor presentations, public exposes, company overviews |
| ![](skills/deckspec/library/inspirations/curtain/thumb.png) | **Curtain**: motion with a start and an end | Change stories, before and after |
| ![](skills/deckspec/library/inspirations/pulse/thumb.png) | **Pulse**: loops whose tempo is the data | Lobby screens, booths, things that cycle |
| ![](skills/deckspec/library/inspirations/brickwork/thumb.png) | **Brickwork**: a histogram laid from named bricks | Risk and frequency, histories, safety reviews |
| ![](skills/deckspec/library/inspirations/allotment/thumb.png) | **Allotment**: shares drawn to scale as fields | Budgets, land, portfolios, who gets how much |
| ![](skills/deckspec/library/inspirations/confluence/thumb.png) | **Confluence**: ribbons that split, join and leak | Where money, energy, orders or waste go |
| ![](skills/deckspec/library/inspirations/relay/thumb.png) | **Relay**: a ranking that changes hands, in motion | Then-and-now rankings, market share, sales reviews |
| ![](skills/deckspec/library/inspirations/hundred/thumb.png) | **Hundred**: the population as a hundred people | Surveys, public health, campaigns, public meetings |
| ![](skills/deckspec/library/inspirations/counterpart/thumb.png) | **Counterpart**: two groups back to back on one spine | Segments, A against B, service reviews |
| ![](skills/deckspec/library/inspirations/spotlight/thumb.png) | **Spotlight**: the product lit part by part on a dark stage | Launches, release notes, feature demos |
| ![](skills/deckspec/library/inspirations/tickover/thumb.png) | **Tickover**: figures that roll from last year's value, only the changed digits moving | Annual meetings, results, year in review |
| ![](skills/deckspec/library/inspirations/trace/thumb.png) | **Trace**: what an AI agent did, as a log with sources, the human decision and a diff | Agent and automation reviews, audits |
| ![](skills/deckspec/library/inspirations/long-haul/thumb.png) | **Long Haul**: one long curve that fills the page, era by era | Company histories, long trends, anniversaries |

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
node scripts/build-templates.mjs [ids]        # template.html, template.pptx, slide images and thumbnail from each template/project
node scripts/build-templates.mjs --dir <dir>  # the same for an Inspiration in any library
powershell -File scripts/check-templates.ps1  # PowerPoint renders of every template.pptx, scored against the HTML
node scripts/field-test.mjs <level>           # a fresh Haiku agent builds a deck from a Wikipedia article (evals/field)
claude plugin eval . --scaffold --allow-tools Write Edit   # behavioral evals (uses model calls)
```

New Inspirations must meet the curation standard in `skills/deckspec/references/curation.md`. The design is in `docs/deckspec_spec.md`.

## Privacy

Everything runs on your machine. The web app listens on `127.0.0.1` only and refuses other hosts and origins. deckspec sends no telemetry. It goes online only when an agent calls `image_search` or `image_save`: the search words go to Wikimedia Commons and Openverse, and the chosen image is downloaded from its host. Google Fonts are loaded only when a `/slides` or HTML template is rendered. With memb installed, it keeps a `deckspec` pocket in your memb store.

## License

MIT. Review tells are adapted from [heydamir/unslop](https://github.com/heydamir/unslop) (CC BY 4.0). Principles draw on power-design (MIT), the Minto pyramid, Tufte and Reynolds.

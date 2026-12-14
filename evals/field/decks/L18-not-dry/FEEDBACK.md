# Feedback: building the undersea cables deck

Frank notes on the tools, skills and plugins I used for this deck. Written after the work, so the judgments are from the finished result.

## What I used

- **deckspec (plugin)**: `deckspec_guide` (workflow, review), `inspiration_search`, `inspiration_get`, `template_copy` (format `slides`), `deck_render`, `deck_check`.
- **Read / Write / Edit / Glob / PowerShell**: for the source article, the copied template files, and the cleanup.
- **Not used**: `image_search` (I drew the background art in SVG, so no photos were needed), `inspiration_save`, the `deckspec:principles` and `tells` guides, `memb`, `ToolSearch` beyond loading the deckspec schemas, and the Skill tool. I did not invoke a skill named `slides`; see below.

## What helped

- **`inspiration_search` → `inspiration_get` → `template_copy` as one path.** It took me from "investor deck, warm, not white" to a working `/slides` project in three calls. The Granary template's layouts (full-bleed cover, value chain in columns, timeline, process flow, bar comparison, editorial list) covered almost every slide I needed. The structural work was mostly mapping article facts onto existing layouts.
- **`deck_render` with a `slides` filter.** Re-rendering only the changed slides was quick and let me check each fix in the image. The render is the only check that caught real problems: a clipped icon on the threats slide, a wrapped "11 km", and a lede floating too far below its title. `deck_check` never sees any of those.
- **`deck_check`'s title-only read.** Reading the eight titles in order is a good test of whether the argument holds. It caught that my first threats title over-generalised.
- **The guide's storyline rule** ("one action title per slide, and a picture for each") forced a sensible shape: a number, a timeline, a process, a risk chart, a list, a close.

## What confused me or cost time

- **"/slides" is not in my skill list.** The request says "build it as a /slides project", and deckspec's `template_copy` has a `slides` format that produces a `/slides` project folder. I went with that and did not confirm that a `/slides` skill or renderer exists beyond it. If there is a separate `/slides` skill that expects a particular layout, I did not follow it, and that is worth checking.
- **`template_copy` has a `brand` parameter that I did not use.** I hand-wrote the palette and sky motif in `deck.css` instead of trying `brand` first. That was slower than it needed to be, and I should have tried the simple route before editing CSS by hand.
- **The Granary guidance is specific to a farm.** Its "sun behind the slides" and "the logo becomes the deck" lessons point at a subject I didn't have. I had to decide what replaced the sun (cable cross-section rings, deep-water covers). That was a judgment call I made myself, not something the template resolved.
- **`deck_check` only reads numbers, not their meaning.** It said nothing about "~8×" (3.7 ÷ 0.44, which is my arithmetic, not a figure in the source), so I checked it by hand in the speaker notes. The "every figure traced" line sounds stronger than what the tool does.
- **The `deck_check` picture rule fights a list slide.** Its "no picture on slide 7" flag is correct for a five-point list. I answered it with one large number ($22bn) rather than a real picture, which is a compromise.
- **The PowerPoint MCP server timed out** (`CONNECT_TIMEOUT` after 30 s). This did not affect the `/slides` build, but the deckspec workflow names `ppt-mcp` for `.pptx` checks, so anyone on a `.pptx` path will hit it.
- **Template files are overwritten in place.** `Write` needs a prior `Read` of each existing file, so I had to read every template slide first. That's fine, but a "start from clean skeleton" option would save time.

## What I wished the tools did

- A `brand`-style palette swap that also rewrites the background motif, not just the colours. The sun was the signature, and changing it was the hardest part.
- A `deck_check` that flags derived figures (ratios, sums) separately from quoted ones, so I know which ones I computed.
- A way to reuse a deck's layout list without copying every slide's template text, so the skeleton is just the layouts.
- Clear guidance on "list slides". The current rule pushes toward a picture on every slide, which is good for a deck but awkward for the one slide that is genuinely a list of reasons.

## Notes for the user (not tool feedback)

- The article is Wikipedia text under **CC BY-SA 4.0**. Every slide footer and the notes carry the attribution. Share-alike may apply if the deck is redistributed outside the company, so check before sending it externally.
- I did not invent a company name or logo. The template's fictional "Kalimaya Agro" branding is removed; the cover says "our cable-laying company".
- Nothing was published. The project is in `deck/project` and the PNG renders are in `deck/render`.

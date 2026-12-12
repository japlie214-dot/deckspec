# Feedback on the tools used for deck.pptx

## What I used
- Read: brand.md, article.md, logo.png.
- deckspec plugin: `deckspec_guide` (workflow), `inspiration_search`, `inspiration_get` (Civic), `template_copy` (with brand), `deck_check`.
- ppt-mcp (PowerPoint, via `ppt_describe` / `ppt_run_steps`): open, export images, close.
- python-pptx, run from PowerShell, to build the actual deck.

## What helped
- **Civic's design lessons** (show the thing being decided, gains and gives-up together, concerns as a Q&A, close on numbered resolution wording) gave me the storyline fast. Two of the slides follow it directly.
- **`template_copy` with a brand** worked and told me which roles it couldn't map (`dark` wasn't separable). That message was honest and useful.
- **`deck_check` against the source** returned no untraced figures, which was a good last check. It also confirmed every slide has notes.
- **ppt-mcp `ppt_export_images`** gave me real PowerPoint renders. That caught a wrapped cost figure and a diagram running off the slide, which I wouldn't have seen otherwise.

## What confused me or cost time
- **I did not use the Civic template in the end.** It is 9 slides, built around fictional Hollin/Mill Street content, in Bahnschrift/Arial. I judged that stripping and re-skinning it would take longer than building 7 slides in python-pptx. I never opened the copied file. The deckspec workflow assumes you adapt the template, so I'm not sure I used it as intended. A "show me the template's layouts and shape names" step would have made adapting it easier to judge.
- **Stale render from a read-only open.** After rebuilding the file, I reopened it with `ppt_open_presentation` and got the old version. PowerPoint still had the first copy open, so the "fixed" slides looked unchanged and I wasted a round. The open call returned `success: true` with no hint that it reused an already-open document. Reopening should reload from disk, or warn.
- **Deferred-tool loading took several round trips.** I needed `ToolSearch` to load deckspec schemas, then again for ppt-mcp, then `ppt_describe` for the sub-tool schemas, then `ppt_describe` again to find `ppt_close_presentation`. A single "list names and params" call would save a few turns.
- **Encoding bug of my own making.** I patched my build script with PowerShell 5.1 `Get-Content` / `Set-Content`, which silently corrupted `€` and `–` into mojibake. I only noticed in the render. Nothing in the tools is to blame, but Windows PowerShell 5.1 is a trap for UTF-8 files. Using the Edit tool would have avoided it.
- **`deck_render` can't render a .pptx.** Its description says to use ppt-mcp instead. That is fine, but I'd rather a single render tool that takes any format.

## What I wished they did
- `template_copy` with brand could also strip the sample content and keep only the layouts. That would suit a user who wants their own storyline in 7 slides.
- `deck_check` could also flag text under 14 pt and fonts that differ from the brand. The brand file had a hard 14 pt minimum, and I only kept to it by checking the code by hand.
- `ppt_export_images` could say whether it is rendering the file on disk or an in-memory document.

## Content notes you should know about
- **No Corvale figures exist in the source.** The article is a general Wikipedia piece, so there is no local cost, crash or ridership data. The cost slide uses the article's Dutch/Danish €300,000–800,000 per km reference range, and the deck says Corvale's own costing is still to come. brand.md says "say what it costs", so Corvale's number is the main gap to fill before the briefing.
- The article's evidence is mixed (a Cochrane review found limited evidence; junction risk; city mode-share figures reflect whole policy packages). I put these on the slides rather than hiding them.
- Wikipedia is the only source cited, since it's the only one provided. Councillors may want the underlying studies.
- Logo is on the cover and closing slide only, with a white plate on green, as brand.md says. The bar-chart colours follow the brand rule (Groningen in green, the rest grey). Yellow appears once per slide, as a rule or marker, never as text.

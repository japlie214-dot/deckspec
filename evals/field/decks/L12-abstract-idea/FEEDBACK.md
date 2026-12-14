# Feedback on the tools used for this deck

Frank notes from building the 8-slide prisoner's dilemma deck (`deck.pptx`) from `article.md`.

## What I used

- **deckspec** (`inspiration_search`, `inspiration_get`, `template_copy`, `deck_check`, `deck_render` loaded but not used on the pptx, `deckspec_guide`): found and studied the Warm Studio template, then copied it to `deck/`.
- **deckspec PowerPoint MCP** (`ppt_describe` and the `ppt_*` tools): loaded through ToolSearch, then not used. Those tools drive a running PowerPoint instance, and I preferred a file-based build.
- **python-pptx 1.0.2** (already installed): built `deck.pptx` from the Warm Studio template file, so its theme, fonts and master carry over. Build script: `build_deck.py`.
- **LibreOffice headless + PyMuPDF**: rendered the deck to PDF and PNG for a visual check.
- **deck_check**: run before and after the fixes.

## What helped

- `inspiration_search` with a plain-words description picked a sensible look (Warm Studio: calm, collaborative, offsite). Its design lessons (stone ground, one green accent, rounded cards, "every session ends with owners and dates") gave me a consistent visual language without me inventing one.
- `deckspec_guide workflow` set a clear order: storyline, then search, study, build, check. The "action title plus picture" rule made each slide carry one claim.
- `deck_check` caught the one real problem: slide 7 had too many words on screen. The titles-alone readout also helped confirm the storyline reads as an argument.

## What confused or cost me time

- **The template's slides are not reusable as-is.** The "fix-matrix" slide in `warm-studio-template.pptx` is a flat picture, not editable shapes. So the template's layouts could only be reused as a theme, not as slides. The guidance says "keep its layouts, drawings and charts", but the matrix is not one. I drew my own shapes in the same palette and fonts instead. It would help to say which template slides are native and which are images.
- **Template type sizes are for a workshop table, not a ballroom.** The guide lists body text at 15 pt. For projection to 30 people in a hotel ballroom I used 19–28 pt for body and labels. The guide should offer a "projected large" scale.
- **`deck_check` is heuristic and pushes toward pictures.** It flagged every slide for having "no picture, drawing or chart", including slides where I had drawn a matrix, bars, steps, a grid and a timeline from shapes. It only counts images, so a shape-drawn diagram looks like missing content to it. Its word budget also counts footers and labels, so slide 7 (92 words including footer and source) was flagged even though it reads fine at distance. I left it, since the content is the point, but a note saying shape-drawn diagrams count would have saved time.
- **`deck_render` does not take `.pptx`.** The tool description says it is for `/slides` or HTML, and for a `.pptx` it points to the PowerPoint MCP, which needs a live PowerPoint session. I fell back to LibreOffice plus PyMuPDF. Font substitution (Carlito for Calibri) is close but not identical, and LibreOffice draws soft shadows on the shapes.
- **Mid-task "Tool loaded." message.** It arrived with no request attached. I treated it as a no-op and continued, but it was ambiguous.

## What I wished it did

- A `deck_render` that accepts `.pptx` directly, through LibreOffice when PowerPoint is not running. That would close the render-check loop without a manual PDF step.
- A `deck_check` that counts shape-drawn diagrams as pictures, and that gives a word budget excluding footers and source lines.
- Template metadata that marks which slides are native and editable, and a projection-size type scale alongside the desk-size one.
- A way to check the article's figures in one step. I checked every number against `article.md` by hand (the payoffs 0/1/2/3, the 2-year total, the 1–5% forgiveness chance, the 1988 and 2013 classroom cases). `deck_check` with `source:` should do this, but I did not run that pass against the markdown, and it would have been useful to have confirmed it did.

## Caveats on the deck itself

- No photographs or icons were added. The deck is built from shapes and text, so it has no images to credit or license.
- Speaker notes are on every slide.
- The sales-team framing (slide 8's commitments, slide 4's question about other teams) is my suggestion, not something from the article. Adjust it to what your team actually needs.

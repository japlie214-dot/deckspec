# Feedback on the tools, skills and plugins used

Used: deckspec (`inspiration_get`, `template_copy`, `deckspec_guide workflow`, `deck_check`), ppt-mcp (open, layout check, image export, close), the `pptx` skill (for its validator and `add_slide.py`), and python-pptx for the build.

## What helped
- **Civic's design lessons.** "Gains and gives up as equal halves", "close on the resolution" and "draw the change to scale" shaped the deck more than the template files did. The daylight-bars slide came straight from the last one.
- **`template_copy` output.** It listed the slides by kind and warned about chart axis maximums, non-wrapping labels and text overflow. All useful.
- **`ppt_check_layout`.** The best tool in the run. The first pass found many overflows and overlaps, with sizes in points and a concrete fix. I could fix them in my script without guessing.
- **`ppt_export_images`.** It caught what the check could not: a broken arc shape, a dashed line through a time label, a shape hanging below its panel, and chart labels missing "%".
- **The `pptx` validator** with `--original`: quick and clear.

## What confused me or cost time
- **Template text boxes are sized to the example words.** Short labels such as "Gains", "Gives up" and the big numbers overflow with almost any replacement. Titles sized for one line wrap at about 55 characters, and nothing states that limit before you write.
- **Shape names carry the example content** ("Text: bus riders a day, 7 minutes each at peak", "Picture: Riders waiting"). They survive a text replacement and appear in the selection pane and to screen readers. I renamed them at the end. It is easy to ship a deck that still says "Mill Street" inside.
- **Chart labels are per-point overrides.** `replace_data` plus a number format did not change them, and the template note did not mention it.
- **The drawings did not transfer.** The bus-lane cross-section and rule band are specific to their subject. I cleared them and drew new shapes, which also lost the click builds.
- **Duplicating a slide** meant unzip, `add_slide.py`, rezip, then python-pptx. Civic has one table-like layout, and a decision paper often needs two (evidence and concerns).
- **`deck_check` said slides 2 and 3 had no drawing.** Both are drawings made of native shapes. It also asked for pictures on the cover and the resolution, which Civic's own template leaves as text. That "Change this first" heading is too strong for a heuristic that cannot see shapes.
- **The `pptx` skill is mostly pptxgenjs and from-scratch advice**, little of which applies to adapting a template. It also disagrees with Civic on type sizes (36 pt titles against Civic's 32).
- **My own mistakes:** I first called `inspiration_get` without an id, and named a helper script `inspect.py`, which shadowed the standard library.

## What I wish they did
- `template_copy`: give a character budget per text box, and name shapes by role ("gain-number"), not by example content.
- A deckspec call to duplicate, delete and reorder template slides.
- Civic: a ready two-or-three-column evidence table, and a generic "options compared to scale" drawing for policy decisions with no street or site.
- `deck_check`: count native shape groups and tables as pictures, and flag leftover template words in shape names and alt text.
- A sun or daylight motif was not available as an asset. I built a simple one from shapes.

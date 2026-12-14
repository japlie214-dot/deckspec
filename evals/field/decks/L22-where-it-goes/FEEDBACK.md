# Feedback on the tools used for this deck

Task: a 7-slide deck for the management team on where plastic goes after use, how much, and what we could change, built from `article.md` (a Wikipedia article). Output: `deck.pptx`.

## Tools used

- **deckspec** (`inspiration_search`, `inspiration_get`, `template_copy`, `deckspec_guide`, `deck_check`)
- **ppt-mcp / PowerPoint** (`ppt_describe`, `ppt_run`, `ppt_run_steps`, plus the chart, freeform, table, notes and layout-check tools)
- Read and Write for the article and this file.

I did not use the `pptx` or `memb` skills, or the other installed plugins. deckspec pointed to the ppt-mcp tools, so I built the file with those.

## What helped

- **`inspiration_search` with the shape of the evidence.** Describing the deck as "a flow from source to destination" found the Confluence design quickly. It fitted the question of where plastic goes.
- **`deckspec_guide evidence` ("Picture: what fills this slide").** Writing a picture per title before building kept each slide to one claim and one visual. It also made the slide choices obvious: a flow for slide 3, a sorted bar for slide 4, a table for slide 6.
- **`ppt_get_slide_preview`.** This was the most useful check. It caught a table overflowing its footnote and a cover title running onto a ribbon. Neither showed up in the geometry numbers alone.
- **`ppt_check_layout`.** It found 7 pt text-inset misalignments between titles and body text, and some overlaps. Its fix suggestions were usually exact.
- **`deck_check` with `source`.** It listed every figure not in the source, which is how I checked the derived totals (560 and 748 Mt). Its title-only read is a good test of whether the argument holds.

## What confused me or cost time

- **The template's flow pictures are static images.** The template's own instructions say to change labels and data, but its flow diagrams are PNGs, so numbers in them cannot be edited. I had to redraw the flow as freeform ribbons with `ppt_build_freeform`, using the bezier formula from the Inspiration notes. That was the biggest time cost. A native flow or Sankey shape, or a data-driven one, would have saved it.
- **Mismatched argument names.** Several calls failed on arguments that were not in the schema:
  - `ppt_activate_presentation` takes `presentation_name`, not `path`.
  - `ppt_add_shape` has no `shape_name`, though `ppt_build_freeform` does.
  - `ppt_add_chart` rejected `bar_stacked_100`; the error listed the valid names, which were just `bar_stacked` and `column_stacked_100`.
  Each error was clear, but each cost a retry.
- **Inconsistent shape names.** Titles came out as `Title` on the template and `Title 1` on new slides. Textboxes, charts and freeforms got default names like `TextBox 9` and `Chart 2`. I had to list shapes after most inserts before I could target them.
- **`ppt_run_steps` and partial failure.** When step 2 of a 15-step batch failed, the earlier steps had already landed. Resuming meant working out which steps to resend, and I resent one batch with the wrong shape index. `stop_on_error: false` is safer for batches where order does not matter.
- **Chart data labels use the computer's locale.** The labels show `7,9` and `0,3`, while the slide text uses `7.9` and `0.3`. No tool parameter sets a number format for data labels; the axis format is separate. I left it and would call it a visible inconsistency.
- **The layout check flags deliberate choices.** It reports `inconsistent_titles` for the cover's larger title and `uneven_spacing` on the ask slide. Both are intended. There is no way to mark a finding as accepted, so it stays in the output on every run.
- **deck_check's figure check nags on arithmetic.** It flags sums of article figures (560 Mt, 748 Mt) as possibly unsourced. They are correct and I labelled them as sums, but a way to mark derived figures would stop the repeat flag.

## What I wished the tools did

- A data-driven flow or Sankey chart, so ribbon thickness stays tied to its numbers when they change.
- A way to name shapes at creation, and consistent naming for template placeholders.
- Number formats for chart data labels.
- A way to accept a layout warning once, so repeated runs do not list it again.

## Caveats about the source

- The article is global, not about our operations. The deck says so on slides 1, 3 and 7, and the review on slide 7 needs our own packaging data.
- The article contradicts itself in places. I avoided these figures: an "in 2018, 513 million tonnes" line that does not make sense, a "top five countries = 60%" claim that the country shares do not support, and a 2024 sector total (748 Mt) that does not match the 560 Mt disposal total.
- The 79% landfill-or-environment share on slide 2 is my arithmetic (100 − 9 − 12). The article gives the 9% and 12% shares and describes the rest in words.

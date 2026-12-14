# Feedback on the tools used

Used: deckspec MCP (guide, search, get, template_copy, deck_check), the bundled PowerPoint MCP (open, export, list, close), python-pptx, and a small Python colour-simulation script. I did not load the `deckspec` or `pptx` skills, or the speaker-notes and review guide topics, so nothing here judges them.

## What helped
- `inspiration_search` matched "people out of a hundred" to Hundred on the first try. The template's crowd of native shapes was the right picture for prevalence.
- The design lesson "do not round a group under one in a hundred up to a person" changed the girls slide: it became 200 figures with one lit.
- `template_copy` listed the slides and warned about traps (drawings, text that pushes down).
- `deck_check` caught three real layout faults on slide 6, with the measurements. It also flagged 30 and 16, both my own arithmetic, which was worth the second look.

## What confused me or cost time
- The template's text boxes on the three-column slide don't wrap. Longer words ran over each other and off the slide, and I had to set wrap, width and size myself. `template_copy` mentions this for "short labels", but these are headings.
- `deck_check` reports my people grids, bars and swatches as "1 chart", but says slides 6 and 7 have "no picture, drawing or chart" although both are drawn from shapes. The advice to add a picture was noise there.
- Shape names (`Dot`, `Panel`, `Text: ...`) don't say which figure or column a shape belongs to. I dumped the file with python-pptx before I could edit it.
- PowerPoint is shared between sessions. Another session's `deck.pptx` was open, with unsaved changes, so closing by name failed as ambiguous. The error was clear and saved me from guessing, but the names should be told apart by path: `ppt_close_presentation` should accept `full_name`, as other tools' `presentation` argument does.
- Exporting all slides wrote `Slide1.PNG`; exporting one wrote `Slide4.png`. Minor.
- The workflow says to show the titles and ask before building. That clashed with the session's instruction to proceed without asking, so I skipped it.

## What I wish they did
- A colour-vision simulation option in `deck_render` or `ppt_export_images` (deutan, protan, tritan), and a `deck_check` warning when two meaningful colours collapse. I wrote my own for this deck, and it would be useful on any deck.
- A helper to light figures by count ("light 1 to 8 of the crowd") and to make a crowd of another size. Hundred's idea is good, but the 30 and 200 versions were hand code.
- Wrapping turned on in the template's column headings.

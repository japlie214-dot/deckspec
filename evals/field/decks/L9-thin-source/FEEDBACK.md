# Feedback on the tools used for the Okinawa rail deck

Frank notes from building `deck.pptx` (10 slides) from `article.md`.

## What I used

- **deckspec** (`deckspec_guide`, `inspiration_search`, `inspiration_get`, `template_copy`, `image_search`, `image_save`, `deck_render`, `deck_check`)
- **python-pptx 1.0.2** (installed locally) to build the final file
- **Read** to check candidate photos before choosing them
- I did **not** use the `powerpoint` MCP server (see below) or the `pptx` skill's instructions. I went straight to python-pptx. That was a shortcut and I should have read the skill first.

## What helped

- **`inspiration_search` gave a clear best fit on the first call.** "Expedition" (photo essay, conservation) matched the brief. Its design lessons (full-height photo splits, one quiet chart, credits on every photo) shaped the whole deck.
- **`template_copy` + the Expedition theme** gave me the palette and the Tinos/Arimo fonts (Times New Roman / Arial in PowerPoint) without any design work.
- **`image_save` returns the exact credit line** and writes `CREDITS.md`. This saved a lot of licence checking.
- **`deck_check` caught two real problems:**
  - I had written "late 1970s", which put a "1970" figure on the slide that is not in the source. I changed the headline to the exact 1978 date.
  - My headlines were text boxes, so the check read the kickers as the slide titles. I moved headlines into real title placeholders, which also helps the outline view and screen readers.
- **`deck_render` through PowerPoint** was the most useful check. I found three layout faults that I could not have seen from the XML: a chart title that appeared by default, a footer colliding with body text, and a credit that wrapped badly.

## What confused or cost time

- **`image_search` returned nothing for "Okinawa rail yanbaru kuina".** The scientific name `Gallirallus okinawae` worked. Tip for the docs: search the binomial first.
- **Photo choice was guesswork from thumbnails.** Several results were unsuitable: a pile of feathers, a museum specimen, a bird in a cage, and a bird in an enclosure with a leg band. I could only tell them apart by opening the files. A "wild, in habitat, no captive birds" filter would have saved time.
- **`ToolSearch` returned the wrong tools.** I asked for the `powerpoint` server's `ppt_*` tools and got deckspec tools back. The `powerpoint` server was still connecting and never appeared, so I could not use it. The system notice said it would appear, but I had no way to tell whether it was still starting or had failed.
- **The Expedition template's sample slides and "Blank" layout have no title placeholder.** That is why the checker initially reported kickers as titles. Using the "Title Only" layout fixed it, but the template could say this in its notes.
- **Chart number format.** `#,##0` rendered as "1.800" in the renderer's locale. I had to write the two data labels as literal text.
- **The source is thin.** It is one Wikipedia excerpt with no photos, so the photos came entirely from `image_search`. I kept all figures to what the article states and wrote a caveat where the 1986 estimate and the 1996–2004 surveys used different methods.

## What I wished the tools did

- `image_search` filters for "in habitat / wild" and a way to preview a result by its id without downloading it.
- `deck_render` could show the crop it applied to each photo, so I could check the focus point without rendering the whole deck.
- A `deck_check` option that flags text boxes used as titles directly, rather than me finding it by reading the output.
- One `deckspec` path that builds the deck and renders it, so the python-pptx step and the check would not be separate.

## Open item for the user

- Slide 10 has a bracketed placeholder, `[Your ask: what tonight's gifts fund, and how to give]`. I do not know the group's specific ask or donation route, so I did not invent one. Replace it before the evening.

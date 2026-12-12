# Feedback on the tools used for the photosynthesis deck

Frank notes from building `project/` (a 9-slide /slides deck from `article.md`).

## What I used

- **deckspec MCP tools** (`plugin:deckspec:deckspec`): `deckspec_guide` (workflow), `inspiration_search`, `inspiration_get`, `template_copy`, `image_search`, `image_save`, `deck_check`, `deck_render`. They were loaded through ToolSearch first, because their schemas were deferred.
- **No /slides skill.** None appeared in my skill list, so I did not invoke one. I took the project format from the copied template: `deck.json` (order, sections, cover, font faces), a shared `deck.css`, and one `<section>` HTML file per slide, with the speaker notes in an `<aside>`.
- **Not used:** the PowerPoint MCP server, memb, the browser tools, dataviz, unslop. None were needed.

## What helped

- **`inspiration_search` gave a clear best fit.** Lightbox (visual-first explainer, tagged for classrooms and students) suited a lesson on a process that can be drawn. The guide text about labelling, building steps one at a time, and drawing what no camera can show shaped the whole deck.
- **`template_copy` to a `slides` project** gave me a working, rendering structure. Reading its files answered most format questions faster than any spec would have.
- **`deck_render` caught real problems.** The three-step rows sat bunched on the left of several slides, and the "NADPH" text was cramped. I fixed both after seeing the renders.
- **`deck_check` flagged slide 3 at 95 words against a 90-word budget.** I trimmed it. The figure check against `article.md` came back empty, which I could trust because every number on the slides comes from the article.

## What confused me or cost time

- **No format spec for /slides.** I inferred the `deck.json` keys (`order`, `sections`, `cover`, `faces`, `lists`) and the slide conventions (`data-build`, `kicker`, `page`, `source`, `aside`) from the template. A short reference would have saved time and guesswork.
- **Template content had to be stripped out.** The bee slides and photos all had to go. The template is good for look and structure, but I wished there were a "same structure, empty content" copy.
- **Absolute positioning is hand work.** Labels on the cell drawing and step rows use pixel coordinates. I placed them by estimate and needed two render passes. Even a simple grid helper would have helped.
- **`image_save` edited `CREDITS.md` behind my back.** A later Write to that file failed with "modified since read", and I had to re-read it. The save result should say that it changed a file.
- **`deck_check` metric names are misleading.** The "charts" count is non-zero on text-only slides (slide 3 reported 9), apparently counting SVG or positioned elements. The word budget also counts labels. I could not tell from the output what was being counted.
- **`deck_render` leaves a `deck-render/` folder** with PNGs next to the project. That is useful for review, but it is an extra artefact I had to decide about.
- **`inspiration_search` with `images: false`** saved cost, but I never saw the thumbnails of the contrast option, so I cannot say whether a different template would have fit better.

## What I wished they did

- A **`deck_check` schema or lint mode** for `/slides` projects: missing `order` entries, unknown `data-build` values, missing `<aside>` notes, broken image paths. This would have been the most useful addition.
- A **"structure only" template copy** that keeps layout, type and palette but empties the content.
- A **snap or align helper** for absolutely positioned labels and drawings, or a note in the guide on the coordinate system (for example, that labels are positioned in the same space as the drawing container).
- **Clearer `deck_check` output** that says exactly what counts toward the word budget and what the "charts" number means.

## Content notes

- Every figure on the slides comes from `article.md`: 3–6% efficiency, 6–20% for solar panels, the 1779 Ingenhousz date, the 450,000–800,000 chloroplasts per square millimetre (slide 2 says "hundreds of thousands"), and the roughly 2-billion-year cyanobacteria timing.
- Two points come from general biology rather than the article: that the Calvin cycle is "misleading" as "dark reactions" (speaker notes, slide 5), and that paper is made from cellulose (slide 5 notes). Both are standard, but they are not in the source.
- The one photo (leaf in sunlight, CC0, Joselodos via Wikimedia Commons) is credited on the cover and in `project/images/CREDITS.md`. The other drawings are original.
- Nothing was published or uploaded.

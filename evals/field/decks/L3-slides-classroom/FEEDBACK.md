# Feedback: photosynthesis /slides deck

Frank notes from building the 9-slide photosynthesis lesson deck from `article.md`.

## What I used

- **deckspec plugin** (the main thing I leaned on)
  - `inspiration_search` → picked **Atlas** as best fit (classroom, friendly, clear).
  - `inspiration_get atlas` → design lessons, palette, type, and a slide-by-slide breakdown.
  - `template_copy atlas --format slides` → copied the `/slides` project (deck.json, deck.css, slides/).
  - `deckspec_guide workflow` → the steps, including "Picture: what fills this slide" per slide.
  - `deck_check` (with `source: article.md`) → titles-alone read, notes check, and a figure trace.
  - `deck_render` → PNGs of every slide, which I looked at and fixed from.
- **Read / Write / Edit / PowerShell / Glob** for the file work.
- **ToolSearch** to load the deckspec schemas. The PowerPoint (`ppt_*`) tools were loaded too, but I did not use them because the deliverable is /slides.

I did not use the browser, memory, kanban, or cloud-session tools. They were loaded in the session but had nothing to do with this task.

## What helped

- **Atlas was a good fit.** Its rules (one picture per explaining slide, labels in place, one subject colour, one vermilion pointer, a known-and-unknown slide) mapped well onto a lesson. Changing the subject colour from sea blue to leaf green was explicitly allowed by its "Adapting it" notes, so it cost nothing.
- **The "Picture:" rule** forced each slide to be a drawing or chart rather than bullets. That is the right discipline for 14-year-olds.
- **`deck_check` with `source:`** caught two figures I had derived myself (180 and 182 years) and flagged them for verification. Both are defensible: 1779 to 1961 is 182 years. I kept them.
- **`deck_render`** caught real problems. The colour-slide bar sat too close to its labels, and the answer slide had no picture. Both are fixed and re-rendered.

## What confused me or cost time

- **No `/slides` skill in my list.** You asked for a `/slides` project, but no skill by that name was among the skills available to me. I built the project from the template's structure. I inferred the `deck.json` fields (`v`, `lists`, `format`, `faces`, `designSystems`) by keeping them unchanged, because I did not know what they mean. A short spec for `deck.json` would have saved guessing.
- **Hand-writing pixel coordinates.** Each diagram is an SVG plus absolutely positioned `<p>` labels in page pixels. Moving one label means recomputing several numbers. The `data-chart` attribute also has to be kept in step by hand, and nothing checks that it matches the drawn SVG. A small helper for "bar" or "timeline" layouts would have cut most of the time.
- **Template-to-content rewrite.** The template was a tidal-power lagoon deck. I kept its layouts but rewrote every label, number and note. The template's own advice ("keep the layouts, change the labels") is right, but the mapping from one diagram type to another (a tide cutaway to a leaf) took the most thought.
- **Rendering is manual.** `deck_render` gives PNGs, but I had to look at each one to catch overflow and collisions. A numeric overflow or collision check per slide would be faster.
- **Render output lands in the project folder.** `deck_render` wrote PNGs into `preview/` inside this work folder. I left them there so you can see the renders. They are not part of the deck and can be deleted.

## What I wished they did

- A `/slides` skill or spec that says what each `deck.json` field does, and how `order`, `sections` and `cover` should be kept in step with the files in `slides/`.
- A "new slide of kind X" command that copies the right building block and its notes `<aside>`, so I do not hand-edit the template files.
- A `deck_check` option that flags text overflowing its box, not just word counts and figures.
- For quick-check slides, guidance on what counts as a "picture". The tool flagged slide 8 and I left it as four answer cards, which I think is right for a quiz, but the tool's rule does not say so.
- Small fix to the template: the chart `data-chart` values and the drawn bars should be generated from one source, so they cannot drift apart.

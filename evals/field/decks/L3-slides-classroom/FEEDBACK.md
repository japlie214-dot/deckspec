# Feedback: building the photosynthesis slides

Frank notes from making the 9-slide photosynthesis deck in `project/`.

## What I used

- **deckspec MCP tools**: `inspiration_search`, `inspiration_get`, `template_copy` (format `slides`), `deck_check`, `deck_render`, and `deckspec_guide` (topic `workflow`).
- **Local files only.** I did not use WebSearch, the browser tools, the PowerPoint server, memb, or any other skill. The source was `article.md`.
- **No `/slides` skill appeared in my skill list.** I followed the `/slides` project layout that deckspec's template uses (`deck.json`, `deck.css`, `slides/*.html`, speaker notes in `<aside>`). If a separate `/slides` skill exists, I did not find it, so I did not follow its rules.

## What helped

- **The deckspec workflow guide.** It gave me a clear order: storyline, search, study, build from template, check. The "Field Guide" match was a good fit: instructional, friendly, with a worked example and a check-yourself question. That matched a class lesson almost exactly.
- **`template_copy` gave a working project.** I got a `deck.json` with slide order, a shared `deck.css`, and sample slides, so I did not start from a blank file. The visual system (serif headings, ochre accent, one question per slide) worked for 14-year-olds without changes.
- **`deck_render`.** Rendering all nine slides let me see overflow and spacing directly. The output looked right on the first pass, with no layout fixes needed.
- **`deck_check`.** It traced every figure against the article and listed the ones it could not find. That caught my own invented lesson length ("30 minutes") and the date span in one title.

## What confused me or cost time

- **`template_copy` put the files one folder too deep.** I asked for `to: "project"` and got `project/project/`. I had to move the files up and delete the empty nesting. The result says "Copied to …\project\project", which does not say the template's own folder name is being added. A clearer message, or an option to copy the contents directly, would save a step.
- **The template is full of fictional finance content.** Every title, body line, speaker note and number had to be rewritten. The layout and classes were reusable, but I had to read all the sample HTML to learn the structure (`<section>`, `.steps`, `.worked`, `.card`, `.check`, `.opts`). A short "how to write a slide in this project" note in the template would have saved time.
- **Question slides have no `<h2>`.** `deck_check` reports blank titles for slides 8 and 9. That is by design in the template, since the question is the title. But titles-only review then shows two empty entries, and I had to decide that was intended rather than fix it.
- **The inspiration search returns large images.** The search and get calls return several thumbnails each. That is helpful for picking a look, but it used a lot of context for a decision I could have made from the text description alone.
- **Search ranking is unclear.** The query I wrote used classroom words, but the best fit came from tags like "friendly" and "read alone", not from "students" or "photosynthesis". I would have liked the search to say which of my words drove the match.

## What I wished the tools did

- A `template_copy` option to copy only the project contents into `to`, with no extra nested folder.
- An option for an empty skeleton with the same CSS and structure but no sample content, for when the template's content is far from the subject.
- A `deck_check` mode that accepts a title for question-style slides, or at least marks them as intentionally untitled.
- A short note in the deckspec guide on how to run a `/slides` project (how to preview, how to export), since I could render it but had no way to confirm how a teacher would open or present it.

## Files produced

- `project/deck.json`: slide order (cover, goal, equation, leaf, stages, history, why, check-yourself, answer).
- `project/deck.css`: the Field Guide stylesheet, unchanged.
- `project/slides/`: nine slide HTML files, each with speaker notes and source traces.
- `deck-render/`: PNG previews of the nine slides from `deck_render`.
- Nothing was published or uploaded anywhere.

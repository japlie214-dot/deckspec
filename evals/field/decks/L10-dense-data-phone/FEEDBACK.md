# Feedback on the tools, skills and plugins used for this deck

Frank notes from building a six-slide, phone-first data story from `article.md`. The deck is in `project/` (a /slides project).

## What I used

- **deckspec plugin** (`inspiration_search`, `inspiration_get`, `template_copy`, `chart_draw`, `deck_check`, `deck_render`, `deckspec_guide`). This did most of the work.
- **Skill tool.** I tried `/slides` first. No skill named `slides` exists in my skill list, so I fell back to deckspec's "slides" template format.
- **Read / Write / Edit / Glob / PowerShell.** Used for the article, the project files, and the cleanup of unused template slides.
- **Grep on the deckspec source** (`C:\Projects\deckspec\server\render.mjs`). I read it to find out why portrait slides rendered as 16:9.

## What helped

- **`chart_draw` is the best part.** It draws bars from zero, pins labels, and keeps the data in `data-chart`. That made the "honest charts" requirement easy to meet: every bar starts at 0, and the percentage scales run 0–100 where the comparison is between shares.
- **`deck_render` with per-slide PNGs** caught real layout bugs (a note colliding with the footer, a source line wrapping to two lines) before I finished.
- **`deck_check` with the source file** traces every figure. It flagged 44.9, 42.8 and 24.9 as "not in source." All three are my arithmetic, and each one is labelled as such on the slide. That is the behaviour I wanted: it doesn't silently pass derived numbers.
- **The Chartroom template's design lessons** (headline states the finding, subhead names the measure, italic serif for annotations, one accent colour) fit a data story well. I kept the look and replaced all content.

## What confused me or cost time

- **"/slides project" is not a skill I could invoke.** I only learned the format from deckspec's `template_copy`, then inferred the file layout (`deck.json`, `deck.css`, `slides/<id>.html`) from the copied files. A short doc in the template folder, or a skill I could call, would have saved a round trip.
- **`template_copy` with `to: "."` created a `project/` subfolder** rather than copying into the folder I was in. The deck is therefore in `work/project/`, not at the top level. That's fine, but the tool's description doesn't say so.
- **Portrait took the most time.** The renderer's preview CSS forces `body > section { width:1920px; height:1080px }`. My `section { ... }` rule was silently overridden, and the first renders came out 16:9 and cropped. Only a `body > section` selector with later source order worked. Nothing in the template or the docs mentions this, and a `size` option on `template_copy` or `deck_render` would have been much clearer.
- **`chart_draw` labels are a fixed 288px column with `nowrap`.** Long category names run into the bars. I had to shorten "Privately owned share of installed capacity (2020)" to "Private owners (2020)". A wrap option or a label-width parameter would help.
- **`inspiration_search` is keyword-only (FTS5).** My query about "newspaper data story" ranked "Town Hall" (an all-hands deck) as the best fit. The right template, Chartroom, came in at score 0.42 on the tag "data journalism". The ranking is hard to trust for a phrase-level brief.
- **Chartroom's sample content is fictional** (Riverton Transit). I removed all of it, but the template copy comes with it, and I had to delete five unused slide files. Those were my own copies, and I looked at each before deleting.

## Problems with the source (the article)

- The article mixes measures. "23.8%" is the share of gross final energy consumption, "55.1%" is a share of gross electricity consumption, and "38% of net electricity production" (2017) is a third measure. I kept each number with its own measure and didn't chart them against each other as if they were the same thing.
- Many figures are old (2010–2017, one from 2007). I used only the 2024/2025 numbers and the dated survey and ownership figures, and dated every one.
- The article's "increase from 72 to 94%" support figures don't state the baseline, so I left them out.
- The article is a Wikipedia copy. I could not check its figures against primary sources (Destatis, AGEE-Stat, Fraunhofer ISE). The slides cite Wikipedia, and the user should verify before publishing.

## Known weaknesses in the deck

- Slide 6 puts two different percentages on one bar chart (support in a 2017 survey, and private ownership in 2020). Each is labelled, but two separate stat tiles would be more honest.
- Slides 2–6 leave a lot of empty space below the chart on a phone. I did not tune this further.

## What I wished the tools did

- A `/slides` skill or documented project format with its slide size, so I didn't have to infer the layout.
- A portrait option (9:16) in `template_copy` and `deck_render`.
- Label wrapping or a label-width setting in `chart_draw`.
- Semantic search or a better ranking in `inspiration_search`, so a "newspaper data story" brief finds the data-journalism template.
- A `deck_check` mode that lists every derived figure in one place, so the user can review the arithmetic in a single pass.

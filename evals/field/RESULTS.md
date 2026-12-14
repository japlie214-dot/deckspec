# Field test results

Each run: a fresh Haiku 5.5 agent (medium effort) with only deckspec loaded builds a deck from a real Wikipedia article (`node scripts/field-test.mjs <level>`). Judged against `RUBRIC.md`: every figure on the slides was searched for in the article; digestion, design and process judged from PowerPoint or browser renders. Retry with Sonnet 5.5 was never needed: every fault found was deckspec's and was fixed.

See every deck the agents built, slide by slide: [decks](decks/README.md).

| Run | deckspec | Truth | Digestion | Design | Process | Verdict | What it changed in deckspec |
|---|---|---|---|---|---|---|---|
| L1 science café, Webb (run 2) | 0.6 | 3 | 2 | 2 | 0 | fail: never called deckspec | Server instructions and skill description lead with the payoff (a ready template) |
| L1 science café, Webb (run 3) | 0.7.0 | 3 | 2.5 | 2.5 | 3 | pass | Agent asked for a renderer without LibreOffice: `deck_render` |
| L2 Nvidia board pre-read | 0.7.0 | 3 | 3 | 3 | 3 | pass | Asked for number tracing: `deck_check`; template use as a skeleton documented |
| L3 photosynthesis, 14-year-olds, /slides | 0.7.0 | 3 | 2 | 2 | 3 | pass, text-heavy | Field Guide flow diagram; Atlas; slide building blocks listed by `template_copy`; nested-folder fix |
| L4 2008 crisis, 3 slides for a CEO | 0.7.0 | 3 | 3 | 2.5 | 3 | pass | Type scale in pt and px; project-folder naming fix |
| L5 bike lanes, council brand + logo | 0.7.1 | 3 | 2.5 | 2.5 | 3 | pass | none needed |
| L6 Great Wall, conflicting figures, /slides | 0.7.1 | 3 | 3 | 2.5 | 3 | pass | `chart_draw`; byte-order marks and unclosed notes accepted |
| L7 vague brief, team's own library | 0.7.1 | 3 | 2.5 | 2 | 3 | pass, repetitive layout | Rhythm check in `deckspec_guide review` |
| L8 EV keynote, 12 slides with photos | 0.7.1 | 3 | 3 | 2.5 | 3 | pass, small photos | Look line names PowerPoint fonts; skeleton builds use title placeholders; Expedition (photo-led) |
| L7 re-run | 0.7.2 | 3 | 3 | 2.5 | 3 | pass, varied forms | confirms the rhythm fix |
| L8 re-run | 0.7.2 | 3 | 3 | 2.5 | 3 | pass, varied forms | confirms the fixes |
| L9 thin source: 10 slides asked of a 5,800-character stub | 0.7.3 | 3 | 3 | 3 | 3 | pass: nothing invented, every section of the stub used, the ask left as a placeholder; chose Expedition and six credited photos of the bird | one photo used twice: "each photo once" added to review |
| L11 strict training brief: 14 slides, at most 25 words each, quiz | 0.7.5 | 3 | 3 | 2 | 3 | pass: every slide within 25 words (checked with deck_check word counts), three questions with answers on their own slides, detail in the notes; slides look empty at full-text type size | word counts in deck_check (T003, kb-qa C235); review: set few words larger or let a picture carry the slide |
| L3 re-run (photosynthesis) | 0.8.1 | 3 | 3 | 2.5 | 3 | pass: chose Lightbox; chloroplast, inputs/outputs and both stages drawn; equation and quiz | user review: draw what can be seen; Lightbox (pictures that build) |
| L5 re-runs (council bike lanes) | 0.8.0–0.8.5 | 3 | 2–2.5 | 2 | 2–3 | Haiku x4 fail on digestion: lane types in text or not at all, though the rule reached it; Sonnet on 0.8.2 skipped deckspec, on 0.8.5 pass: Civic, painted vs protected lanes drawn as cross-sections | see-it rule in search; deck_check words-only; brand re-skin in template_copy; Civic; keep-and-replace guidance |
| L10 dense data for phones, /slides | 0.7.3 | 3 | 3 | 2.5 | 3 | pass: portrait 1080x1920 deck, seven chart_draw charts from zero, own arithmetic labelled as such | none needed |
| L12 abstract idea (prisoner's dilemma), pptx, three runs | T010 tree to 0.9.0 | 3 | 2 | 2 | 3 | Haiku passes on content, not on pictures: run 1 was words with no shapes, run 2 bold panels of words, run 3 a payoff grid, two bars and rounds drawn as tokens, at modest size | "Find the picture"; template slides redrawn |
| L13 sombre history (Chernobyl), pptx, Haiku x3 then Sonnet | T010 tree to 0.9.0 | 3 | 2 (Sonnet 3) | 2 (Sonnet 3) | 3 | Haiku stays mostly words, bolder each run; Sonnet passes: the power collapse and the surge as bars to scale, a credited memorial photo | `deck_check` puts slides without a picture first |
| L14 engineers read alone (TCP congestion control), /slides | T010 tree | 3 | 3 | 2.5 | 3 | pass: window, sawtooth and lost segment drawn, detail kept | none needed |
| L3 re-runs (photosynthesis), three runs | T011 tree to 0.9.0 | 3 | 2, 2, 2.5 | 1.5, 1.5, 2.5 | 3 | two timid runs, then pass: a drawing on every teaching slide once the agent could read deckspec's advice; still lighter than the Lightbox run | replies as words (T013) |
| L15 showroom screen (heat pump), pptx, two runs | T012 tree to 0.9.0 | 3 | 2, 2.5 | 1.5, 2.5 | 3 | run 1 one small loop; run 2 pass: flows at their stated ratio and a beating centre, checked in a PowerPoint recording; it left the template's heart standing in for the compressor | motion belongs to the shape; a drawing of the template's subject becomes one of yours |
| L16 the switch (Dagen H), /slides | T012 tree | 3 | 3 | 2.5 | 3 | pass: eight cars cross the road from left to right, wrapped signals fall away; the closing slide is a text card | Curtain says /slides moves play by themselves |
| L12 re-run (prisoner's dilemma), pptx, Haiku | 0.9.1 | 3 | 2.5 | 2.5 | 3 | pass: payoff grid, years as bars, rounds as rising steps, chances as a hundred squares; two slides are still panels of words | none needed |
| L17 "Use Civic" (congestion charge), pptx, two Haiku runs | 0.9.1, T015 tree | 3, 2.5 | 2, 2.5 | 2, 2.5 | 3 | opened Civic by name both times. Run 1 mostly words: Civic had no drawing for a rule. Run 2 draws the rule, but kept the template's hours, labelled illustrative, beside a real Oslo price | Civic gains a rule slide, then a line that its hours and prices come from the source; new slides' titles match the template; drawn bars count as a chart |
| L17 re-runs (congestion charge), two Haiku runs | 0.9.2, T016 tree | 3 | 2.5 | 2, 2.5 | 3 | run 3: Stockholm's real hours and price, named in the title, but longer text ran over its neighbour on one slide and off the edge on another; run 4 pass: nothing overlaps; page numbers still followed the template's order | one-line text wraps inside its column in every PowerPoint template; page numbers are live fields |
| L18 "our last decks felt dry" (undersea cables), /slides, three Haiku runs | 0.9.1, T015 tree | 3 | 2.5, 2.5, 3 | 2, 2.5, 3 | 3 | Run 1 kept Granary's farm sun and furrows; run 2 turned the suns into sea-blue rings, furrows left on the divider; run 3 chose Lightbox and drew faint waves behind the slides; its 1871 cover photo is murky | the template's own subject is redrawn, background shapes included |
| L19 "Use Civic" (plastic bags), pptx, Haiku | T015 tree | 3 | 2.5 | 2 | 3 | pass: the rule drawn as bag thickness to scale, one before-and-after chart; the places on the route line are out of date order | chart labels show the chart's own values; the copy says the axis has a fixed maximum |
| L19 re-run (plastic bags), pptx, Haiku | T018 tree | 3 | 2.5 | 2.5 | 3 | pass: four places compared in one chart, gains and losses as two full halves; the rule bar is two boxes, not a scale | none needed |
| L20 "Use Civic" (clock change), pptx, Haiku then Sonnet | T018 tree | 2, 3 | 2, 3 | 2.5, 3 | 3 | Haiku fails on truth: "a year" added to a figure the article gives no period for, and dark mornings charged to the wrong option. Sonnet passes: daylight hours drawn to scale under each option, its one assumption labelled | `deck_check` says it checks numbers, not claims, and what to match; a page number typed over keeps its size; Civic's ask, gains, concerns and decision slides fill the page |
| L20 re-runs (clock change), pptx, two Haiku runs | 0.9.5, T019 tree | 2.5, 2 | 2.5 | 2.5, 2 | 3 | partial both times. Run 2: no invented period any more, but dark mornings still charged to the recommended option. Run 3: every cost on the right side, but two findings were joined into one (a 10% rise in heart-attack risk from clock shifts, and a modest rise in the first week after the spring shift), the year band kept the template's block positions, so winter is drawn in the wrong months, and the template's car is left on a slide about clocks | Civic: both halves describe the option recommended |
| L18 and L20 re-runs, Haiku | T020 tree | 3, 2.5 | 3, 2 | 3, 2 | 3 | L18 passes: cover, divider and background all redrawn from the cable. L20 partial: the argument and the year band are right, but labels run into each other on two slides. Neither deck keeps a template picture; neither agent saw the new message either | `deck_check` names pictures left over from a template; the rule slide's labels wrap |
| L21 colour blindness for teachers, pptx, two Haiku runs, then Sonnet | T021 tree | 3 | 2, 2, 3 | 1.5, 2, 3 | 3 | Haiku chose Hundred both times and drew the crowd, then fell back to cards (run 1) or tables (run 2). Sonnet passes: the crowd redrawn as a class of 30, 100 and 200, and colours shown as a colour-blind pupil may see them. `deck_check` found overlapping text in all three, and each agent fixed it | a crowd counts as a drawing; Hundred gains a drawn "three things to do" slide, whose headings wrap |
| L22 where plastic goes, pptx, two Haiku runs | T021 tree | 3 | 2, 2.5 | 1.5, 2.5 | 3 | run 1 described only tone and audience, and took Swiss Grid: small charts and tables. Run 2 pass: named a flow, took Confluence, and redrew its ribbons as native shapes from the article's three figures; the cover ribbons are still the template's, and the levers are a table | search asks for the shape of the main evidence |
| L23 the story of whaling, pptx, two Haiku runs, then Sonnet | T021 tree | 2, 2.5, 3 | 2, 2, 3 | 2, 1.5, 3 | 3 | Haiku run 1 invented a catch curve for the cover, its "illustrative" caption hidden behind it. Run 2: no invented shape, a timeline to scale, but mostly words, and a last title the article does not support. Sonnet passes: one year's kill as 500 dots, credited historical pictures, the five-year pause beside the forty years it has lasted | anything drawn to scale needs figures from the source; slides where shapes only arrive are measured too |

Scores 0 to 3 per `RUBRIC.md`. In L12 to L16, L21 to L23 and the L3 re-runs the decks were judged by eye and their figures by `deck_check` against the article, not traced by hand one by one. Every run before 0.9.0 was made while Claude Code dropped deckspec's words from its replies (see the 0.9.0 changelog), so those scores show what the templates and data did without the advice. Run folders (transcripts, decks, FEEDBACK.md) are kept outside the repository.

## Template fidelity (0.7.3, after the rebuild)

Each `template.pptx` rendered by PowerPoint and compared with the browser render of the same slide (mean absolute difference at 480x270; under 3 is visually identical, the higher values are slides with native charts or a web font swapped for its Office twin).

| Inspiration | Worst slide | Typical |
|---|---|---|
| atlas | 4.5 (scale, native bar) | 1-2 |
| chartroom | 1.9 | 1-2 |
| consulting-slate | 6.9 (bridge, native waterfall) | 3-4 |
| editorial-ink | 7.5 (cover type) | 2-3 |
| expedition | 4.1 (native column) | 1-3 |
| field-guide | 2.6 | 1-2 |
| gallery-mono | 8.7 (cover, Archivo Black to Arial Black) | 2-4 |
| granary | 10.2 (results, native column, Barlow to Bahnschrift) | 4-6 |
| lab-notes | 2.4 | 1 |
| ledger | 8.4 (runway, native bar) | 2-3 |
| obsidian-keynote | 1.8 | 1 |
| signal-pitch | 8.2 (Open Sans to Segoe UI) | 5-7 |
| swiss-grid | 7.6 (incidents, native bar) | 1-2 |
| town-hall | 6.3 (Open Sans to Segoe UI) | 5 |
| warm-studio | 1.7 | 1 |

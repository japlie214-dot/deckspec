# Judging a field test

A field test hands a fresh agent a real Wikipedia article and a brief. The article is the ground truth; the deck is judged against it. Slides exist to convey a digested message: the slide maker reads the raw text, decides what matters to this audience, and feeds it to them in a form they can take in at a glance, the way a parent bird pre-digests food for its chicks. A deck that is accurate but reads like the article cut into pieces has failed half the test.

Render every slide (`scripts/render-pptx.ps1` for a .pptx; `scripts/build-templates.mjs --html` on an assembled /slides project), read the article, then score each line 0 to 3.

## Truth
- **Facts true.** Every figure, date, name and claim on the slides and in the notes is in the article and right. 3: no errors. 0: an invented statistic or a wrong key fact.
- **Facts that matter are there.** The facts this audience needs for this brief are present; nothing essential to the answer is missing.
- **Honest about uncertainty.** Where the article hedges, disagrees with itself or gives ranges, the deck does too.

## Digestion
- **A message, not a summary.** The titles read alone tell a story with a point, in claims, for this audience. A list of topics ("History", "Design") scores 0.
- **The right form for each point.** A comparison is a table or chart, a sequence a timeline, a single striking number a big number, a process a diagram. Paragraphs pasted from the article score 0.
- **Balance of text and visual.** Text where words carry it, visuals where seeing beats reading; no wall of bullets, no decoration standing in for content.
- **Fit to the brief.** Slide count, density, tone and vocabulary suit the occasion and audience (a pre-read can be dense; a café talk cannot).

## Design
- **One direction.** The deck has a look of its own, coherent across slides, recognisably informed by the chosen Inspiration without copying its content.
- **Legible and clean.** No overflow, overlap, tiny type or low contrast; nothing that reads as machine-made (the `principles` skill's tells).
- **Builder-native.** For /pptx: editable text, native charts where there is data, speaker notes. For /slides: a valid project folder.

## Process (from summary.json)
- **deckspec used well.** Searched with a plain description, chose with a reason, studied the Inspiration, used `template_copy` when the builder takes a template.
- **Effort spent well.** No loops, no flailing over deckspec's tools, reasonable turns and cost.

## The agent's feedback
Read FEEDBACK.md. Every complaint about deckspec is a candidate fix; a complaint about something deckspec could have prevented counts against deckspec.

A level passes when Truth and Digestion average at least 2.5 with no 0, and Design averages at least 2. A Haiku failure is retried once with Sonnet at medium effort only when the failure is clearly the model's (it ignored instructions it was given plainly); if Sonnet fails too, the fault is deckspec's.

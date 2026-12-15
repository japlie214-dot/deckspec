# Tickover

A results deck in which each headline figure starts as last year's and, on one click, rolls over to this year's. Only the digits that changed move, so a small change looks small and a large one looks large. For annual meetings, results and year-in-review talks with a handful of figures that matter.

**Density:** sparse, one figure per slide · **Suits:** annual general meetings, quarterly results told live, charity and co-operative updates, KPI reviews with four to six figures, any "last year → this year" story · **Less suited to:** trends over many years (see Long Haul), many figures at once (see Chartroom), documents read alone (slide 5 carries the story there)

## What it believes
- A figure means something only beside the one it replaces.
- The size of the motion should match the size of the change.
- After the reveals, one still slide for the record.

## Design lessons
- **Roll only the digits that changed.** 2,416 to 2,473: the 2 and the 4 stand still and the 16 rolls to 73. The audience reads the scale of the change from what moved, before reading the number. Animate the whole figure and every change looks the same size.
- **Start from last year's figure.** Before the click the slide shows the old value at full size. The click is the year passing. It is the same reason a scoreboard turns over instead of being replaced.
- **One click a slide, and the difference after it.** The digits roll in 0.55 s, right to left like an odometer; then the green difference appears. Two things, in the order the speaker says them.
- **One huge figure, its unit small.** 340 px (170 pt) Archivo Black for the figure, the unit at a third of that, beside it. The figure is the slide; the title says what it means.
- **Green only for the difference.** Ink for this year, grey for last year, green for what changed. Nothing else on the slide is coloured.
- **Follow the motion with a still.** Slide 5 holds all four with last year's values in grey. It is the page for the minutes and the slide people photograph.
- **Make the ask a figure too.** The vote rolls 3 to 4 with the same motion as the results, so the request reads as next year's result.

## Adapting it
- Keep: last year's value before the click, only the changed digits moving, the difference after the roll, a still summary slide.
- Change freely: the figures (three to six), the period (month, quarter, year), the accent (one colour for the difference; red if the change is bad news, said plainly).
- In the /slides project: each digit is its own box. A digit that changes has two boxes in the same place: last year's with `class="roll-out" data-out="1"` and this year's with `class="roll-in" data-build="1"`. Digits that stay are plain text. Commas, points and units never move.
- In the PowerPoint template: the same boxes, with exit and entrance animations on click 1. To change a figure, edit the digits in both boxes; if a digit no longer changes, delete its two animated boxes and keep one plain one.
- Watch: if the new figure has more digits than the old, the new leading digit rolls in from empty and the figure grows to the right; leave room for it.

**The palette:** paper `#F4F1EA`, ink `#16140F`, grey `#7A746A`, green `#1F7A4D`, card white `#FFFFFF`. Archivo Black (Arial Black) for figures and the cover; Open Sans (Segoe UI) for words.

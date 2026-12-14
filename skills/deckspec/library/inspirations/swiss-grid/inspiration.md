# Swiss Grid

An engineering document with the precision of a Swiss poster. Structure comes from alignment and hairlines, never from boxes and shadows.

**Density:** dense, technical · **Suits:** architecture reviews, specs, engineering decisions, technical teardowns, design docs presented to a review board · **Less suited to:** emotional launches, workshops

## What it believes
- Precision is a form of respect for the reader.
- Structure should come from the grid, not from decoration.
- A decision deck ends with exactly what is being decided.

## Design lessons
- **International Typographic Style.** Flush-left grotesque type, a strict grid, asymmetric layouts and no ornament: the Swiss school's tools for making complex information calm. Everything aligns to a few columns, so the reader's eye always knows where the next thing starts.
- **Hairlines, not boxes.** Structure is drawn with 1px rules; there are no cards or shadows, and a fill appears only where it is a quantity (one quarter of four). Boxes add visual weight to the container, hairlines leave it on the content.
- **Monospace for every figure and reference.** "ARB-2026-11 / 03", "14 links", "€4.1k": numbers and identifiers in Courier New read as exact values and line up. The rest is Arial.
- **Show the system before and after.** The current topology (14 links between six services) and the target (each service connects once to a bus) are drawn as diagrams on the same layout, so the improvement is visible as fewer lines.
- **Name the root cause with data.** Incidents by root cause as ranked bars, the dominant cause in vermilion: a technical decision is justified by the failure it removes.
- **A decision matrix.** Options as columns, criteria as rows, the recommended column marked: reviewers can disagree with a cell, which is exactly what a review is for.
- **Phases as states of the architecture.** The diagram the reviewers already know appears three times: the old links with the bus shadowing them, both live, the bus alone. The exit gate under each state shows risk as managed, not hidden.
- **The ask, drawn as a share of the year.** "2 engineers" in the largest type of the deck, over four quarters with one filled: the board sees how little is asked for. Downtime and cost follow in smaller figures.

## Adapting it
- Keep: the grid, hairlines instead of boxes, monospace figures, the document reference on every slide, before/after diagrams, the decision matrix.
- Change freely: the vermilion (any single sharp accent), the grey ground.
- Watch: one box with a shadow breaks the whole system. If a diagram needs more than 12 nodes, split it.

**The palette:** cool grey ground `#F4F5F6`, ink `#111418`, vermilion `#D9480F` once per slide, greys `#59606A` (text), `#9AA1AB` (data), `#C6CBD2` (hairlines), a surface `#E7E9EC`. Arial throughout, Courier New for figures and references.

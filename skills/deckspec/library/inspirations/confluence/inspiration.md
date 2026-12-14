# Confluence

Follow the stuff. Ribbons as thick as their numbers run from where things come from to where they end up, and the deck stays with one of them until it finds the leak. For any story about a quantity that splits, joins or goes missing.

**Density:** medium, one flow per slide with direct labels · **Suits:** where money, energy, people, orders or waste go; conversion and loss; supply chains; operations reviews; trustees and managers · **Less suited to:** trends over time (see Long Haul), rankings (see Relay), flows with more than about four sources and five ends

## What it believes
- Numbers that add up should be seen adding up.
- A total raises a question, and the answer is usually one thin stream.
- Grey is how you say "still there, not now".

## Design lessons
- **Let thickness count.** Every ribbon uses one scale (0.68 px per phone here), so 380 is visibly six times 60, and twelve figures need no table. If a ribbon would be under 4 px, group it with another.
- **Colour by source, and keep it.** Teal offices, mustard shops, coral post. A colour says where a phone came from on every slide, so crossing ribbons stay readable.
- **Size the labels by their share.** The main end is 110 px, the next 76, then 56. The order of reading becomes the order of importance, and the title's number is the one found first.
- **Go from all, to one, to where.** Whole flow, one source lit, then that source alone with its losses dropping out at the place they happen. Each slide answers the question the last one raised; a deck of three unrelated charts would leave the joining to the audience.
- **Draw losses as things that fall.** They are black, cut out of the ribbon's edge, and as thick as their number. A loss printed only as "−24" is easy to pass over.
- **Make comparisons start equal.** Two ribbons of 90, same width, same start. Only the ends differ, so only the difference is seen.
- **Warm paper and one sans.** A cream ground softens strong inks and lets them overlap a little. Trebuchet MS has an open, spoken tone: titles 66 px (33 pt), figures 72 to 130 px (36 to 65 pt), labels 36 px (18 pt) and up.

## Adapting it
- Keep: one scale per drawing, colour by source, direct labels at both ends, the three steps from whole to leak.
- Change freely: the things (pounds, kilowatt hours, applicants, parcels), the number of sources (two to four) and ends (three to five).
- To draw a ribbon of thickness `h` from `(x0, y0)` to `(x1, y1)`, with `m` halfway between: `M x0 y0 C m y0 m y1 x1 y1 V y1+h C m y1+h m y0+h x0 y0+h Z`. Stack ribbons in the same order at both ends so they cross as little as possible. Check that each side adds up to the same total.
- In the PowerPoint template each flow is one picture; labels and end bars are native. Redraw the flow as an SVG with your numbers and replace the picture, or draw ribbons as freeforms with ppt-mcp (`ppt_build_freeform`). Never keep these ribbons under other numbers: their thickness is the data.
- Watch: a flow says "these are the same things, further on". If the left and right are only related, use two bar charts.

**The palette:** paper `#F6EFE2`, ink `#22201C`, teal `#1F7A8C`, mustard `#E0A526`, coral `#D9472B`, quiet ribbon `#DDD3C1`, small print `#6A6255`. Trebuchet MS.

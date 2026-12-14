# Civic

The public decision briefing that shows the thing being decided. Councillors, boards of governors and committees vote on streets, buildings, sites and services they have to picture, so Civic draws them: a to-scale cross-section today and proposed, a route map, a real built example. Then the evidence, who gains and who gives something up, the concerns, and the resolution. Built to wear the organisation's own brand.

**Density:** medium, one drawing, chart or table per slide · **Suits:** council and committee decision papers, planning and transport proposals, public consultations, school or hospital estates decisions, charges, bans and other rules, any proposal about a physical thing · **Less suited to:** pure finance or strategy decisions (use Consulting Slate or Ledger), launch keynotes

## What it believes
- Show the thing being decided. A committee that can see the street, the site or the floor plan argues about the proposal; a committee given a paragraph argues about what the paragraph means.
- A public decision has losers as well as winners. Showing both, with numbers, is what makes the paper trusted.
- The resolution is the point. Everything before it is evidence for the exact words the committee will vote on.

## Design lessons
- **Draw the change to scale, today above proposed.** A street is a cross-section: each lane a box as wide as it is in metres, labelled with its use and width; the proposed row sits under today's with the same total width, and builds on click so the room sees what moves. A building is a floor plan or an elevation; a service is a before-and-after flow. Words like "reallocate the kerbside" become one glance.
- **A rule is drawn by its edge.** A charge, a ban or a permit builds nothing, but it has a line that people cross: a time of day, a ring round a centre, an age, a weight. Draw that line to scale with the side where the rule bites in the accent, then draw two people who meet it and set what each one pays as the largest words. Here it is the day as a band and a bus beside a car; for a zone it is a ring with one car outside and one inside. Every hour, line and price on it comes from the proposal or the source: when no rule is written yet, draw one real scheme, name it in the title, and move the blocks to its own hours.
- **Draw with shapes, not a picture.** Lanes, routes and plans built from boxes and lines stay editable in PowerPoint and re-colour with the brand. The PPTX template's cross-section and map are native shapes for exactly this reason.
- **Where is a map.** Even a schematic: the street as a line, stops or sites as dots, the change in the accent, and "not to scale" said on the slide when it is not.
- **One before-and-after chart for the evidence.** Two bars from zero, the result in the accent, the side effect stated beside it in plain words. A committee trusts a number that comes with its cost.
- **A real built example, labelled honestly.** A photo of the same thing elsewhere answers "what will it look like" better than any render. Say where it is; never pass it off as the proposal.
- **Gains and gives up, side by side.** The slide is cut into two equal halves, the gain in the accent and the loss in grey, each with one number as large as the other, who it happens to, and a drawing of them. Both halves are about the option you recommend: a drawback of the option you turned down is a reason for yours, not a cost of it, so check each line against your own decision slide. The equal halves are the point: a loss set smaller or lower reads as hidden. Pick the one number each side will remember; a second goes small beneath it.
- **Concerns as the questions councillors will be asked.** A two-column table, each answer with its figure. It is the slide they will remember when the phone rings.
- **Close on the resolution.** Numbered decisions in the words the minutes will use, each pointing back to its evidence ("as drawn on page 3"). Nothing new at the end.
- **A signage face for titles, a plain sans for text.** Barlow Semi Condensed (Bahnschrift in PowerPoint, a DIN-style road-sign face) gives titles the voice of public information and fits long claims on two lines; Arimo (Arial) keeps text and tables neutral. Titles 64 px (32 pt), text 36 to 48 px (18 to 24 pt), big numbers 190 to 240 px (95 to 120 pt): a committee reads from the far side of a table. Bahnschrift sets wider than Barlow: leave room under two-line titles.
- **White ground, slate ink, one red for what changes.** The bus-lane red marks only the change: the new lane, the trial result, the gain. When the organisation's brand arrives (template_copy with brand), its accent takes that job and the drawings keep working.

## Adapting it
- Keep: the to-scale drawing of the change, a map, one before-and-after chart, gains and gives up together, concerns with answers, the numbered resolution.
- Change freely: the brand (template_copy with brand), the drawing (a floor plan, an elevation, a site plan, a service flow, or for a policy the rule slide), the number of concerns.
- Builds: the proposed row and its notes appear on click in PowerPoint; in /slides, mark them `data-build="1"`, `"2"` (labels on a drawing go in `<div class="layer" data-build="n">`).
- Watch: drawings must be true to scale when they say so; sum the widths. Never show only the gains. Label every photo from somewhere else as such.

**The palette:** white `#FFFFFF`, surface `#F2F3F5`, slate ink `#1F2933`, muted `#5F6B7A`, rule `#D5D9DF`, bus-lane red `#B03A2E` for what changes, grey `#9AA5B1` for parking and context bars, road `#4B5563`, pavement `#C9CED6`. Barlow Semi Condensed titles (Bahnschrift in PowerPoint), Arimo text (Arial).

**Photo credit:** "MBTA 22 bus on Columbus Avenue bus lane 3" by 4300streetcar, CC BY 4.0, via Wikimedia Commons. The drawings are original; Hollin, Mill Street and every figure are fictional.

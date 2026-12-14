# Relay

A ranking that changes hands in front of the audience. Lanes run in, lanes overtake, the year turns over, and one runner in coral comes from last to first. For stories about who leads, who used to, and what that should change.

**Density:** sparse, one ranking per slide · **Suits:** rankings then and now, market share, product lines, survey priorities, league tables, staff days and sales reviews, presented live · **Less suited to:** printed packs (the overtaking is lost, though slide 4 keeps the story), exact values over many years (see Long Haul), more than eight competitors

## What it believes
- A ranking is a story only when it changes.
- The audience needs somebody to follow. Pick one runner on the first chart and give it the only strong colour until the end.
- Motion shows the event; a still lets people check it. A good deck has both.

## Design lessons
- **Make overtaking something that happens.** On one click six lanes travel to their new places while the year changes. Two ranked lists side by side hold the same facts, but the audience has to hunt each name twice.
- **Move everything together, once.** All lanes leave and arrive in the same 1.6 seconds, easing both ways. Staggered, they would collide and nobody would see who passed whom.
- **Start from the picture they know, and leave the past visible.** Before the click this slide is the 2005 chart to the pixel. Places change first, lengths second, so there is one thing to follow at a time. What a lane lost stays behind in pale blue, and the still that remains compares both years.
- **Run the bars off the edge.** Lanes start at the slide's left edge. They look in motion even when they stand still, and gain the width an axis of labels would take. The name sits in the lane, or just after it when the lane is short.
- **Follow the motion with a still.** Slide 4 redraws the race as lines between three dates. It is the one to print, and it answers "is this a fashion?".
- **Turn from who to so what.** The fifth slide puts the new ranking beside something that has not kept up: shelves, budget, staff. That mismatch is what the ask mends.
- **Cobalt, cream, coral, yellow.** A saturated ground gives the energy of a scoreboard. Cream lanes are the field, coral is the runner, yellow belongs to the year. Arial Black is used only for titles and the year, 62 and 210 px (31 and 105 pt); Barlow Semi Condensed names the lanes at 56 px (28 pt).

## Adapting it
- Keep: one runner in coral from the first chart to the ask, the same lane height on both ranking slides, one click for the change, a still after the motion.
- Change freely: the competitors (four to eight), the dates, the colours (one loud ground, one pale lane, one strong runner).
- In the /slides project: each lane is `data-move="1"` with `--from:0px,Ypx`, where Y = (old place − new place) × 134 px. The resting position is the new ranking. The moves play by themselves in `--at` order when the slide opens.
- In the PowerPoint template: each lane is a group of native shapes with a motion path on click 1. The gains and losses are rectangles that wipe in after the move. Lengths and labels can be edited freely; to change who passes whom, set the path's start in PowerPoint, or with ppt-mcp. If you only need the result, delete the animations, the old numbers and the old year, and put each lane in its new place.
- The editing view of slide 3 shows everything that will arrive and leave at once, so numbers and years lie on top of each other there. Play the slide to judge it.
- Watch: redraw slide 4's lines when the order changes. They are one picture, and lines that end at the wrong rank are worse than none.

**The palette:** cobalt `#1B2FD6`, cream `#FFF1D0`, coral `#FF5A3C`, yellow `#FFC83D`, navy `#0B1240` for words on lanes, periwinkle `#7C8BF2` for quiet lines. Archivo Black (Arial Black), Barlow Semi Condensed (Bahnschrift).

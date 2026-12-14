# Curtain

Motion with a beginning and an end. Steps pile up, eight of them fall, a bar shrinks, four people walk across a floor plan, and every slide comes to rest on its point. For telling a room what is changing: what goes, what stays, what moves.

**Density:** sparse, one change per slide · **Suits:** change announcements, process redesigns, before-and-after stories, launches, reorganisations, presented live · **Less suited to:** pre-reads and printed packs (the end state survives, the change does not), dense data, slides left running unattended (see Pulse)

## What it believes
- Motion is a verb. Something on the slide enters, leaves or travels because that is what happens in the story. If the sentence has no verb of change, the slide holds still.
- The audience should see the change happen, not compare two pictures of it. A before slide and an after slide ask them to find the difference; one slide that changes shows it to them.
- Every movement ends. The slide it leaves behind is complete, and it is the one people photograph.

## Design lessons
- **Choose the move from the verb.** *Adds up*: things arrive one after another, and the stagger makes the length felt (eleven steps at a third of a second each). *Is removed*: things leave, and the empty place stays visible. *Shrinks*: the bar itself closes to its new value on one scale. *Moves*: the same figures travel from here to there. Pick one per slide; two kinds at once and the eye follows neither.
- **What leaves uncovers what it made room for.** Under each falling step sits the thing that replaced it; under the closing bar sits the saving, in type as large as the bar. The gap raises a question and the slide answers it in the same second.
- **Keep the stage still.** The grid on slide 3 is the grid on slide 2, to the pixel. Because nothing else has changed, the only thing the eye can follow is the thing you are talking about.
- **Let people travel; never make them vanish.** When the subject is staff, customers or teams, moving the same figures shows continuity. Fading one group out and another in says somebody was replaced.
- **Entrances slow down, exits speed up, journeys do both.** Things arriving ease out (0.5 s), things leaving ease in (0.6 s), things travelling ease both ways (1.4 s). That is how objects move in the world, so nobody notices the animation, only the event. A change that carries a number is slower (1.6 s), because the audience has to read it as it goes.
- **One click per sentence.** Eight steps fall on one click because they leave for one reason; three panels take three clicks because each has its own sentence. Count the sentences you will say and you have the number of clicks.
- **End still.** The ask does not move. After six slides of motion, stillness is the strongest emphasis left.
- **Sunflower, ink and white.** One loud flat ground lets big ink shapes move without shadows or gradients to explain depth. The darker sunflower has one job: it marks the place something left. White is the patient's side of the story.
- **One condensed face, two weights.** Barlow Semi Condensed (Bahnschrift in PowerPoint): narrow letters let a step fit its tile at 54 px (27 pt). Titles 80 px (40 pt), panel verbs 104 px (52 pt), the figures that change 380 px (190 pt).

## Adapting it
- Keep: one change per slide, the still stage, the marked empty place, the ease of each move, a last slide that holds still.
- Change freely: the colours (one loud ground, one ink, one darker shade of the ground for what is gone), the number of steps, the figures.
- In the /slides project: the moves are in `deck.css` under MOTION. `data-build="n"` brings an element in, `data-out="n"` takes it away, `data-move="n"` carries it from `--from` to where it rests; `--at` sets when. Here the moves play by themselves in `--at` order as the slide opens; the click numbers take effect in the PowerPoint template, so give moves that wait for a sentence a later `--at`, or present from PowerPoint. The resting style is always the end of the slide, so stills, print and reduced-motion viewers get the finished picture.
- In the PowerPoint template: each move is a native animation on click n (0 plays by itself). The editing view shows the start of each slide, with what will leave still covering what it uncovers; play the slide to see the end. The motion belongs to the shape, not to what it shows: change its text, colour, size or place, or swap the figure for a car or a crate, and it still falls, shrinks or walks. Add or remove animated shapes in PowerPoint or with ppt-mcp (`ppt_add_animation`), which keep the animation list in step.
- Watch: if you are reading from a PDF or sending the file round, use the /slides stills or export the last state; a PDF of the PowerPoint shows the beginning.

**The palette:** sunflower `#FFC72C`, ink `#16120B`, deep sunflower `#E8A900` for what is gone, white `#FFFFFF` for the patient, brown `#5C4706` for small print. Barlow Semi Condensed (Bahnschrift).

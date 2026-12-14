# Pulse

Motion that repeats. A heart beats at its real rate, blood runs at its real ratio, a pair of hands presses at the rate to copy. Each slide carries one loop, and the loop's tempo is the information. For screens that run by themselves, and for anything in the world that does not stop.

**Density:** sparse, one loop per slide · **Suits:** waiting-room and lobby screens, trade-show booths, museum and exhibition displays, how-it-works talks about things that cycle, flow or beat · **Less suited to:** change stories with a before and an after (see Curtain), reading decks, slides a presenter talks over for minutes

## What it believes
- A loop is a claim that something goes on. Use it for what really does: a circulation, a rhythm, a rate, a queue that never empties. A thing that happens once should happen once.
- Tempo is data. If two things move on a slide, the audience will compare their speeds, so the speeds must be true, or the slide must say they are not.
- A loop left running has to be good company. Slow, seamless, one at a time, and nothing else on the slide moving.

## Design lessons
- **Let the rate be the number.** Elephant 30, you 70, cat 150: three hearts with periods of 2, 0.86 and 0.4 seconds. The eye ranks them before it finds the figures. The period is 60 divided by the rate; write it beside the element so the next editor keeps it true.
- **Compare flows with one thing different.** The two streams have the same dots at the same spacing; only the speed changes, four to one. Change size, colour and speed together and nobody knows which one is the message.
- **Hide the seam.** A loop must end where it began. A beat returns to rest; a stream restarts behind a panel or off the slide, never in view. Here the blood even changes colour behind the panels, so the restart does the explaining.
- **Use a loop to teach the body.** People fall in with a rhythm they watch. The hands press 110 times a minute, so twenty seconds in front of the screen teaches the one part of CPR that words cannot. The same works for breathing, pacing, stitching, stirring.
- **Use a loop as a tool.** A bar that fills in exactly thirty seconds is a timer anyone can join. A screen that does something for the viewer is remembered longer than one that tells them something.
- **Give the eyes a rest.** One slide in the middle does not move at all, because it has two numbers to read. Motion in the corner of the eye takes attention from text whether the reader agrees or not, so the thing to read and the thing that loops are never competing.
- **Keep it calm enough to leave on.** Scale the beat by 9%, not 30%. Keep anything large under three pulses a second. Offer a still: viewers who ask their system for less motion get the resting picture, and each slide is drawn so that picture is complete.
- **Arterial red, venous blue, blush.** The colours are the subject's own, so red and blue mean oxygen everywhere and nothing else. Blush is a ground that lets both read; oxblood does the work of black.
- **Carlito bold, very large.** Calibri's rounded twin is warm enough for a waiting room. Read from across it: titles 88 px (44 pt), figures 170 to 400 px (85 to 200 pt), supporting lines 44 px (22 pt) and up.

## Adapting it
- Keep: one loop per slide, true tempos, hidden seams, a still slide for the numbers to read, resting states that are complete pictures.
- Change freely: the subject (a pump, a supply line, a checkout queue, a turbine, a tide), its own colours, the number of slides.
- In the /slides project: the loops are in `deck.css` under LOOPS. Mark the element `data-loop`, set `--t` to its period, and for a flow set `--from` and `--to`; a negative `--at` starts it part-way along so the stream is already full when the slide opens.
- In the PowerPoint template: each loop is a native animation that starts by itself and repeats until the slide ends. The motion belongs to the shape, not to what it shows: recolour the cells and they are refrigerant, parcels or data; replace the heart's picture and a pump or a bell beats; move a stream and it runs there. Keep the moving shapes and change what they are. For an unattended screen, set every slide to advance after 15 to 30 seconds (Transitions, Advance Slide, After) and the show to "Browsed at a kiosk" (Slide Show, Set Up Slide Show).
- Watch: a loop behind a speaker competes with the speaker. Presenting live, keep a loop up only while you are talking about it.

**The palette:** blush `#FFE3DC`, oxblood `#3B0A14`, arterial red `#D81E3A`, venous blue `#2C4FC9`, pale vessel `#F6BDB2`, small print `#7A3A42`. Carlito (Calibri).

**The facts** on these slides are typical adult values from general medical knowledge, and the clinic is fictional. Check health content against your local guidance before you show it to the public.

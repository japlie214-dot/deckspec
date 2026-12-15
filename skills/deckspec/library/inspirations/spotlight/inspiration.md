# Spotlight

A product shown in its working states on a dark stage. Every part of the release keeps its place, the one being discussed is lit and the rest are dimmed, and each part is drawn at working size with real words and numbers. For launches, release reviews and demos where the product itself is the evidence.

**Density:** sparse, one part of the product per slide · **Suits:** product launches, feature walkthroughs, release notes for customers or staff, internal demos, app and device features · **Less suited to:** numbers and charts (see Tickover or Chartroom), documents read alone, products with no screens

## What it believes
- The product is the evidence. Show its working states, not adjectives about it.
- Dim, don't remove. A part that leaves the slide takes the audience's map with it.
- Motion is spent where it explains something. One moment a slide at most, and some slides none.

## Design lessons
- **Draw the state, not a screenshot.** Each part is redrawn in native shapes at a size the back row can read: a 36 px (18 pt) message, a 96 px (48 pt) amount. Screenshots arrive at the wrong size, with somebody else's data in them.
- **Light one, dim the rest.** On slide 2 five parts dim on one click and one stays lit. The overview remains as a map, and the eye goes straight to the lit part. A dark overlay at 78% does it in one shape a part; it is marked as background (`aria-hidden`), so layout checks don't report the words beneath it as hidden.
- **Keep the neighbours in view.** On the detail slides the part sits large in the middle and the parts before and after it show, dimmed, at the edges. The audience always knows where they are in the product.
- **Spend motion where it is the feature.** A message rises in because that is what it does on the till; a sheet slides up because that is the gesture. The search slide stays still on purpose. Ten moving things on a page is how a deck starts to look machine-made: everything moves and nothing stands out.
- **One accent, for what the person does.** Amber marks the undo, the cursor and the gesture. Mint only confirms. Everything else is three greys on near-black.
- **Arimo alone, tight letter spacing at large sizes.** 112 px (56 pt) for the cover, 60 px (30 pt) for titles, 26 to 36 px (13 to 18 pt) inside the parts. One family keeps the focus on the product's own type.
- **End where you began.** The ask lights all six parts in the places they held on slide 2. Nothing new to learn on the closing slide.

## Adapting it
- Keep: the same places for the parts all through the deck, dimming rather than removing, at most one moment of motion a slide, amber only for what a person does.
- Change freely: the number of parts (four to eight), the product (an app, a website, a machine's control panel, a form), the ground (a pale stage works if the parts are darker than it).
- Redraw each part from the user's real product: its words, its numbers, its buttons. Use a real screenshot only when the detail matters more than legibility, and crop it to the part.
- In the /slides project: the dimming is a dark rectangle over each tile with `class="dim" data-build="1"`; the rising message and sheet are `class="rise" data-build="0"`, so they play when the slide opens.
- In the PowerPoint template: the same rectangles fade in on click 1; the message and sheet fly up by themselves. Delete an animation from the Animation Pane and the slide still reads, because the resting state is the final one.

**The palette:** stage `#0F1012`, card `#1C1D21`, raised `#2A2B31`, ink `#F2F2EF`, grey `#8D8E94`, amber `#FFB547` for what a person does, mint `#6FE3A8` for confirmation. Arimo (Arial).

# Lightbox

The visual-first explainer. Every slide's message is a picture: a labelled photo, a drawn process, a cutaway, one chart, a face. The words only label what the audience is already looking at. For lessons, science talks and any "how does it work" where the subject can be seen.

**Density:** sparse, one picture per slide and a few words on it · **Suits:** classroom lessons, science explainers, museum and public talks, how-it-works and process explanations, onboarding to a physical thing · **Less suited to:** decisions, financial results, arguments that live in numbers rather than things

## What it believes
- If the audience could see it, show it. Words that describe a shape make every listener draw it in their head, each differently; a picture makes them all see the same thing, the thing you see.
- The picture is the explanation and the words are labels. A slide that needs a paragraph is a slide that is missing a picture.
- A process is understood one step at a time, so it is shown one step at a time.

## Design lessons
- **Label the photo instead of listing.** A dot on the part, a hairline to a tag, three or four words in the tag: name, then what it does ("Tongue · a straw into the flower"). The eye moves between the label and the thing, which is how people learn parts. A bullet list of the same words asks them to imagine the bee.
- **Draw a process, then build it.** Steps in a row, each a simple drawing with a verb under it and one short line. Mark each step `data-build="1"`, `"2"`… so it appears one at a time: on load in the /slides template, one click each in the PowerPoint template. One new thing at a time fits working memory; the finished slide still reads alone in print or a PDF.
- **Draw what no camera can show.** The inside of a cell, a cross-section of a road, a machine with its case off: a flat cutaway in three or four colours with labelled parts beats a stock photo of the outside. Keep it diagrammatic (outlines, flat fills, no shading) so it reads as an explanation, not decoration.
- **One chart, for the one number that changes.** Two bars from zero, the result in the accent, then the difference as a big number on the next click. The chart shows the change; the number names it.
- **A face for the discovery.** A portrait full height on one side, a title that says what the person found, one line on how. People remember people.
- **Scale in something from their kitchen.** "A twelfth of a teaspoon" lands; "0.4 ml" does not. Put the familiar unit in the big number and let a photo show the crowd or the size.
- **Recap with the pictures they have seen.** Reuse the process drawings, three in a row with one word each. Recognition does the remembering; bullets would make them reread.
- **Commit to the picture.** Every drawing here is as large as the slide lets it be: the process is five bands from edge to edge, the cutaway runs off the frame, the chart's numbers are set in title-sized type. Size tells the room what matters before you speak, and a presenter who shows the idea big looks sure of it. The same drawings at icon size, floating in white space, would look like an apology. To fit your own topic, ask which one thing the slide must make people see, give it at least half the slide, and cut words until they are labels.
- **One sans for the voice, a typewriter face for labels.** Arimo (metric twin of Arial) for titles and text; Cousine (twin of Courier New) for every label and kicker, like tags pinned to a specimen. Two faces, two jobs: the audience learns that the typewriter face always points at something. Titles 60 px (30 pt), labels 28 px (14 pt), body 30 px; the big number 240 px.
- **Warm paper and one violet.** A warm off-white ground keeps photos and drawings from floating on glare; near-black ink; violet for labels, leaders and the one result, because nothing in nature photos competes with it. Honey amber appears only inside the drawings, as subject colour.

## Adapting it
- Keep: one picture per slide, labels on the picture, a process drawn and built step by step, a drawing where no photo can show it, one chart, a recap made of the pictures already seen.
- Change freely: the accent (any colour absent from your photos), the subject drawings, the photos.
- Builds: in /slides, put `data-build="n"` on each step or label (a wrapper `<div class="layer" data-build="n">` for labels on a photo); in PowerPoint, the template's steps already appear on click (Animations pane), or add them with ppt-mcp's `ppt_add_animation`. Keep builds to the steps of an explanation, never decoration.
- Watch: a label must sit on calm space or its own tag; never crop a photo so the labelled part is lost; drawings must be true to the thing (count the steps, check the parts).

**The palette:** warm paper `#F6F4EE`, ink `#1C1C1C`, muted `#6B6B6B`, rule `#D9D5CC`, violet `#6A3FC1` for labels and the result, stone `#B9B3A6` for context bars, honey `#E0A526` inside drawings only. Arimo titles and text (Arial in PowerPoint), Cousine labels (Courier New).

**Photo credits:** Lance Cheung / USDA, John Severns, Ken Thomas, Atelier Veritas (portrait of Karl von Frisch, c. 1926); all public domain, via Wikimedia Commons. Full credits in `template/project/images/CREDITS.md`. The drawings are original.

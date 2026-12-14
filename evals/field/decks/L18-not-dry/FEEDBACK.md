# Feedback on the tools, skills and plugins used for this deck

Frank notes from building the 8-slide undersea cables deck (`deck/project`, rendered to `deck/render`). Nothing was published.

## What I used

- **deckspec plugin** (`inspiration_search`, `inspiration_get`, `template_copy`, `deck_render`, `deck_check`, `image_search`, `image_save`, `deckspec_guide`)
- **/slides project format** (via deckspec's `template_copy` with `format: slides`)
- **Not used:** the ppt-mcp PowerPoint tools (you asked for /slides), dataviz, unslop, deckspec:principles, the memb and kanban plugins, browser-use.

## What helped

- **`inspiration_search` with thumbnails** was the most useful step. The first results were Granary (warm, but busy) and Ledger (white and text-heavy, the very look you said you dislike). Lightbox was the one that fit "explain how it works" and didn't read as a white page. Seeing the thumbnails side by side made that call quick.
- **`inspiration_get`** gave the design rules behind each layout. The "label the photo, don't list" and "one thing per slide" lessons shaped the cutaway and the process slides directly.
- **`template_copy` to a /slides project** produced a runnable project in one call, with `deck.json`, `deck.css` and one HTML file per slide. Adapting it is quicker than building from scratch.
- **`deck_render`** rendered all eight slides to PNG in one call, at a width I could judge. That is how I caught the cutaway labels touching and the cable line crossing the headline on slide 5.
- **`deck_check` with `source: article.md`** was useful in two ways. The titles-alone read showed that slide 5's title leaned on the big number ("put that into cables"), which I fixed. The figure trace listed exactly two numbers not in the article (1871 and 88%), and I could account for both.
- **`image_save`** wrote the file and its CC0 credit line into `images/CREDITS.md` automatically. That saved a manual step.

## What confused me or cost time

- **No `/slides` skill appeared in my skill list.** The user asked for a "/slides project", and the only /slides-shaped thing I found was deckspec's `format: slides` template. I treated that folder as the project. If there is a native /slides skill with its own conventions (build step, publish step), I did not see it, and I should have checked before building.
- **Image search for a subject that is not a stock photo is weak.** Searching "submarine cable ship laying cable at sea" returned a 1911 encyclopaedia engraving, a 1922 magazine scan and a route map. I used the one CC0 photo that was relevant (a cable landing, 1871). For the other slides I drew everything, which Lightbox is built for, but the cover needed a real picture and that was the only good candidate.
- **The template is full of bee content, and removing it is manual.** `template_copy` gives you the bee slides, bee photos and bee credits. I had to delete five slide files and four photos by hand in PowerShell, then rewrite `CREDITS.md`. A "keep these slide kinds" option on `template_copy`, or a remove-slide command, would save that.
- **Chart and label geometry is hand-computed.** The `dry-it` chart is SVG drawn to a y-scale I had to work out by hand (704 px baseline, a max value, bar heights in px). The annotated labels need pixel offsets for the dot, the hairline and the tag. I worked each one out by arithmetic, then rendered, then nudged. Two labels still needed a second pass. A helper that takes data and a max and returns the rects, or that places a label against a point, would have been much faster.
- **The `data-chart` JSON attribute is unclear.** The template puts the chart values in a `data-chart` attribute and also draws the bars by hand in SVG. I updated both to match, but I could not tell whether the /slides builder reads the JSON to make a native, editable chart or only uses it as documentation. I could not verify that from here.
- **`deck_check` flags things that are correct but not in the article.** 1871 comes from the photo's own title, and 88% is my arithmetic. Both are defensible, but the tool cannot tell a sourced fact from a computed one, so the flag list needs a human read every time.
- **The PowerPoint MCP server was still connecting** when I started, and ToolSearch returned its tools with a long instruction block. I did not use it, and loading it cost context for nothing.

## What I wished it did

- A way to set **background texture** on the template's ground, as a single CSS setting, instead of editing the `section` rule. I wrote a data-URI SVG contour pattern into `deck.css` by hand. It worked, but it is the kind of thing a deck style setting should cover.
- **Automatic overlap checking on rendered slides.** I found the label collisions by eye. A check that measures label boxes against each other and the picture would catch them before a render review.
- **Titles-alone feedback at build time.** `deck_check` does this at the end; it would be more useful as a step while writing, so that a title leaning on the picture ("that", "this") is caught before the slide is built.
- **Clearer guidance on which part of the template is the reusable look and which is example content**, so that I'm not unsure whether to keep, say, the `full` class padding or change it.

## Caveats on my own work

- The deck is an 8-slide introduction, as asked. Figures come from `article.md` (Wikipedia, CC BY-SA 4.0, retrieved 2026-12-14). Speaker notes name the source on every slide.
- Two things in the notes are my own, not article text: the 88% fall (computed as (3.7 − 0.44) ÷ 3.7), and the statement that the cutaway is schematic, not to scale. The notes say so for both.
- The cutaway originally labelled the outer layers as armour "against trawls". The article does not say that about modern cables, so I changed the label to "heavier near the shore", which the article does support.
- I read only the `workflow` topic of `deckspec_guide`, not the `review` or `tells` topics the guide recommends for checking machine-made patterns. I checked the renders myself but did not apply that checklist formally.

# Feedback on the tools, skills and plugins used for this deck

Honest notes from building the 7-slide "Dagen H" deck (project in `dagen-h/project`, renders in `dagen-h/render`).

## What I used

- **deckspec plugin, MCP tools**: `deckspec_guide` (topic `workflow`), `inspiration_search`, `inspiration_get`, `template_copy` (format `slides`), `deck_render`, `deck_check`.
- **PowerShell / Read / Write / Edit / Glob**: for listing files, reading `article.md`, and writing the slide HTML, `deck.css` and `deck.json` by hand.
- **Not used**: `plugin:deckspec:powerpoint` (timed out on connect, so no `.pptx` path), browser-use, memb, the Claude docs connector, the `/pptx` skill, and the animation-specific tools.

## What helped

- **`inspiration_search` with a plain-words description** worked well. It returned *Field Guide* as best fit (instructional, workshop) and *Curtain* as the contrast. Curtain is the one that matched the brief: its own text says "motion is a verb" and "the audience should see the change happen, not compare two pictures of it". That sentence alone saved me from building before/after slides.
- **`inspiration_get` on Curtain** gave the design lessons, the timing values (0.5 s in, 0.6 s out, 1.4 s travel, 1.6 s for a number), and the CSS file map (`data-build`, `data-out`, `data-move`, `--at`, `--from`). That was enough to write the motion without guessing.
- **`deck_check` with `source: article.md`** is the most useful check. It traced every figure, and `figures_not_in_source` came back empty. It also caught nothing wrong in my notes, which I had expected it might.
- **`deck_render`** caught real layout bugs on the first pass: two-line titles running into the content below (slides 3, 4, 6), a white card overflowing its text (slide 7), and repeated labels making slide 4 noisy.

## What confused me or cost me time

- **"/slides project" is not a skill I could find.** My skill list has no `slides` entry; the closest is `deckspec:deckspec`, and `template_copy` with `format: "slides"` produces the project folder. I took that as the /slides project. A one-line note in the docs saying "this is what /slides means" would have saved a detour.
- **`template_copy` copies the whole template, including its example slides**, and `deck.json`'s `order` array is what actually controls the sequence. I had to delete the template slides and rewrite `order` by hand. Nothing says which of the two is authoritative, so I guessed `order` and it worked, but I'd like that stated.
- **`deck_render` shows only the resting state.** Every slide renders as its end state (that is the Curtain design rule), so the click sequence, which is the whole point of this deck, is not visible in any render. I could not confirm that each click plays as I intended (the eight tiles falling on slide 4, the cars crossing on slide 5). I followed the template's conventions, but **the motion is unverified in a live run**. This is the biggest gap for this brief.
- **`deck_render` ignored my `slides` filter.** I passed `[2, 3, 4, 6, 7]` and it still rendered all seven.
- **`deck_check` word counts include speaker notes** (for example, slide 1 at 20 words with notes, and slide 4 flagged at 89 before I trimmed it). The `max_words` budget reads as on-screen only, but the numbers say otherwise, so I could not tell which I was being held to.
- **Curtain's aspect and font setup**: the template relies on Barlow Semi Condensed from Google Fonts. The render used it, so the font loads in the headless browser, but I have not checked it on a machine without internet access, where it will fall back to Bahnschrift or Arial Narrow and the title widths may change.

## What I wished they did

- A **presenter preview that runs the clicks** (or a "step through builds" mode in `deck_render`). For a live talk that is the one check that matters, and the render cannot show it.
- A **`deck_render` option to render each build state** (for example, one PNG per click), so the before and after of each move can be checked.
- A **`deck_check` option to count on-screen words only**, consistent with `max_words`.
- A **single command that builds the /slides project from a folder of slides**, so the template's example slides don't need deleting and the `order` array doesn't need editing by hand.

## Risks I did not resolve

- Motion is unverified in a live click run (see above).
- Speaker notes contain a few plain-language glosses of the source (for example, "the Riksdag switched anyway"), which `deck_check` accepts. The lessons on the final slide are the presenter's reading of the story, labelled as such in the notes.
- The deck is not published, as asked.

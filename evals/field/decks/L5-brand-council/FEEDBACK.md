# Feedback on the tools, skills and plugins used for this deck

## What I used

- **deckspec plugin** (`inspiration_search`, `inspiration_get`, `template_copy`, `deckspec_guide` with topic `workflow`, `deck_render`, `deck_check`).
- **python-pptx 1.0.2** through PowerShell, with the build script kept outside the work folder. This is what produced `deck.pptx`.
- **Not used:** the `powerpoint` MCP server (it was still connecting when I started and I did not need it), the `pptx` skill (listed, but I did not open it), and browser-use.

## What helped

- `deck_render` was the most useful check. It caught a real problem the other checks missed: body text on slide 4 ran into the source footer. It also showed an unwanted auto-title on the chart on slide 5.
- `deck_check` with `source` traced figures back to the article and flagged nothing that was not in it. That is a useful guard against invented numbers.
- `inspiration_search` gave a sensible structural recommendation (answer-first titles, one accent colour, a source line on every evidence slide). I took the structure and dropped the look.
- `deckspec_guide` with topic `workflow` was short and clear.

## What confused me or cost time

- **The template did not fit the brand.** `template_copy` gave me a deck built on Caladea/Carlito with a teal accent. Corvale's rules say Trebuchet MS headings, Verdana body and Corvale Green. Re-theming the template would have cost more than building it directly, so I built the deck from scratch and kept only the lessons. The workflow assumes you adapt a template, which is awkward when the brand fonts and colours are fixed. A "brand override" step, or a way to pass a brand file in, would help.
- **The search returned a board pre-read** for a council briefing. The "best fit" was a reasonable structural match but a poor tonal one. The search does not take tone or audience strongly enough.
- **The workflow asks you to check the storyline with the user before building.** Proactive mode made me skip that. I put the storyline in the final message instead.
- **`deck_check` did not catch the text overflow.** Only the rendered image did. I would like the check to report estimated text overflow per shape.
- **Path handling:** the deckspec tools resolve paths relative to the project folder. I passed `work/deck.pptx` and got a doubled path in the error. The right form is `deck.pptx`. The error message did not make that clear.
- The `pptx` skill is listed as the default for `.pptx` work. I did not use it, and I do not know whether it would have changed anything.

## What I wish the tools did

- Read `brand.md` directly and apply its fonts, colours and logo rules to a template or to a new deck.
- Check the brand's minimum font size (14 pt here) and logo clear space automatically, not just by reading the rules.
- Flag overflow and collisions in `deck_check`, so a render is not the only way to find them.
- Accept a tone or audience description in `inspiration_search` that weights tone above structure.

## Content caveats (not tool issues)

- Every figure comes from one Wikipedia article (CC BY-SA 4.0, retrieved 11 Dec 2026), and the article's own sources are not checked here. The deck says so on each evidence slide. Verify against the primary studies before the vote.
- The cost range is a benchmark for bicycle superhighways in euros, not a Corvale estimate. The deck asks for a costed plan instead of stating a Corvale cost.
- The junction design rule and the three closing actions are my proposals, not figures from the source.
- Speaker notes are included on every slide.

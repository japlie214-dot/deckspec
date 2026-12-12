# Feedback on the tools, skills and plugins used for this deck

Deck: "Great Wall of China: how long is it?" (6 slides), in `great-wall-length/project/`.

## What I used

- **deckspec plugin (MCP tools)**: `deckspec_guide` (topic `workflow`), `inspiration_search`, `inspiration_get`, `template_copy` (format `slides`), `deck_check`, `deck_render`.
- **PowerShell**: file reads, writing the slide HTML, and a BOM fix (see below).
- **Not used:** WebSearch, browser-use, the PowerPoint MCP server, memb, kanban. The article was the only source, as requested.

## What helped

- `inspiration_search` with a plain-words description returned a best fit and a contrast, each with a thumbnail and a reason. That made the choice quick and easy to explain.
- `inspiration_get` gave the design lessons and an "Adapting it" section (what to keep, what to change, what to watch). "Never hide a null result behind softer wording" fit this brief well.
- `template_copy` with format `slides` gave a working `/slides`-style project (`deck.json`, `deck.css`, `slides/*.html`) that rendered on the first try.
- `deck_render` produced PNGs of every slide quickly, so I could see overflow and spacing.
- `deck_check` flagged figures that were not in the source. Both flags were correct: "21,000" was my rounding and "5,256" was my derivation. I kept both on purpose and labelled them in the speaker notes.

## What confused me or cost time

- **No `/slides` skill was listed in my skills.** I could not find a skill with that name. I got to the `/slides` format through deckspec's `template_copy`. If `/slides` is meant to be a named skill, it was not available in this session, and the docs should say how to reach it.
- **BOM breaks the deck tools.** PowerShell 5.1's `Set-Content -Encoding utf8` writes a byte-order mark. `deck_check` and `deck_render` then failed with `Unexpected token '﻿'` when reading `deck.json`. The fix was to rewrite the files without a BOM. The tools should accept a BOM, or the guide should warn about it, since PowerShell is the default shell on Windows.
- **`deck_check` reported `no_notes` for all six slides,** even though each slide has an `<aside>` speaker-notes block (the template uses the same pattern). I could not tell whether the check reads a different notes format or simply missed these. I did not resolve it, so the notes are present in the files but the check does not confirm them.
- **Charts are hand-placed SVG with pixel coordinates.** Changing the data meant recalculating every bar height and every label position by hand. This was the slowest part of the job. A small helper that takes a list of values and draws bars and labels would have saved a lot of time.
- **Template designed for a different audience.** The Lab Notes template is dense and research-style. The museum brief needed plainer copy and fewer numbers per slide. The look carried over well, but I rewrote nearly all the text and two of the seven slides.
- **The best-fit template was not the one I used.** The search ranked Town Hall first. I chose Lab Notes (second) because the brief was to be honest about uncertainty, and Lab Notes is built around showing intervals and limits. That was a judgement call; I would have taken Town Hall if the user had wanted a celebratory tone.
- **Minor:** the closing slide's small label is not in the mono style the cover uses, because the `.next` class has no mono rule in `deck.css`. I did not fix it.

## What I wished it did

- Accept a UTF-8 BOM, or have `template_copy` write files without one.
- Confirm speaker notes in `deck_check` for `/slides` projects, and say which notes format it reads.
- A chart helper for `/slides` projects: give it values and labels, get bars and labels drawn to scale.
- A note in the search results of how many slides a template expects, so a 7-slide template is not chosen for a 6-slide brief without a trade-off.
- The browser-use and PowerPoint MCP servers were still connecting when I started. Nothing I did needed them, but the tool list did not make it clear that they were not available yet.

## Not done

- I did not publish or upload the deck anywhere, as requested.
- I did not check the deck in a real `/slides` viewer. The render came from deckspec's headless browser.

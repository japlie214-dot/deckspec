# FEEDBACK: tools, skills and plugins used for the CEO deck

Frank notes from building `deck.pptx` (three slides, from `article.md`).

## What I used

- **deckspec plugin** (`deckspec_guide`, `inspiration_search`, `inspiration_get`, `template_copy`, `deck_render`, `deck_check`). The main driver.
- **python-pptx** (1.0.2, run from the local Python 3.13), to build the deck on the copied template.
- **PowerShell** for file reads, the build, and cleanup.
- **Read** for the long article, in line ranges.
- Listed but not used: the `pptx` and `deckspec:principles` skills, `dataviz`, `memb`, the `powerpoint` MCP and `browser-use`. I saw their descriptions in the skill list only; I did not open them. `principles` might have helped with the slide-density decisions I made by trial.

## What helped

- `deckspec_guide workflow` gave a clear order: storyline, search, study, build from template, check. Short and usable.
- `inspiration_search` returned a sensible best fit (Consulting Slate, a board pre-read style) with thumbnails. It matched a "calm, exact, read in the room" brief well.
- `inspiration_get` explained the design rules (answer-first titles, one accent colour, source line on every evidence page). These shaped the three slides directly.
- `deck_render` was the most useful tool. It showed overflow that I could not see from the XML, and it made each fix quick to verify.
- `deck_check` traced every figure against `article.md` and flagged none. That gave me confidence in the numbers.

## What confused or cost me time

- **`template_copy` with `to: "work"` created `work\work\`.** The folder I passed was already the project folder, so the copy nested one level down. It also made the shell's working directory jump into the nested folder partway through. I had to clean up afterwards. The tool should either resolve `to` relative to the project root without nesting, or say where it landed in plain words.
- **The sample decks are sized for a 56pt title and 28pt body.** Keeping their scale gave me three-line titles and overflowing text on a 16:9 slide. I had to drop titles to 40pt and body text to 24pt, and cut copy, to fit. The guidance could say when to bend the type scale for a dense briefing.
- **Template slides are not a skeleton you can keep as-is.** Adapting them meant deleting the sample slides and redrawing the content with python-pptx. Their charts (a waterfall, a line chart) are tied to Q3 2026 numbers, so reusing them would have meant rebuilding the chart data anyway. A "text-only" or "blank with theme" option would have saved time.
- **Console encoding on Windows.** Printing the template's text with `python` in the default cp1252 console failed on `→`. Setting `PYTHONIOENCODING=utf-8` fixed it. A one-line note in the tool docs would help.
- **python-pptx table borders.** Setting a bottom rule needs raw XML, and `lnB` must come before the fill element in `tcPr`, or PowerPoint may reject it. I found this by trial. It is easy to get wrong without a warning.
- **The `powerpoint` MCP server was still connecting** when I started. I did not need it, but the startup message made it unclear whether I should wait for it.
- **Article size.** The 115 KB article is mostly Wikipedia-style detail. I read the Causes, Background and IndyMac sections by line range. A short outline tool, or a "key figures" extract, would have helped with a five-minute brief.

## What I wished the tools did

- A `deck_render` that writes to a named folder without touching the project's nested paths.
- A way to say "this is a three-slide briefing, text-led, 24pt minimum" up front, so the template adapts rather than being fought.
- A check for text overflow in `deck_check` (it reports titles, notes and figures, not fit). I relied on the render for that.
- A short, copyable snippet for editing table cell borders, since that is common in board decks.

## Judgement calls I made (for the user to check)

- The "what it means today" slides draw on the article's IndyMac section and its causes. The three tests, the 90-day timing and the decision wording are my recommendation, not the source's. The footer on slide 3 says so.
- The deck has three slides and no separate cover. Slide 1 opens with the causal argument.

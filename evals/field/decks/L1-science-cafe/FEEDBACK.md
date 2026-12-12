# Feedback on the tools, skills and plugins used for this deck

Task: a 7-slide, 10-minute deck on the James Webb Space Telescope for a science café (non-specialist adults), built from `article.md`, saved as `deck.pptx`.

## What I used

- **deckspec plugin** (`deckspec_guide`, `inspiration_search`, `inspiration_get`, `template_copy`). This was the most useful part.
- **python-pptx** (1.0.2, run from the shell with `python -I`). I used this to build the final file.
- **LibreOffice + pdftoppm** to render the deck to PNG so I could check it visually.
- **Not used:** the `powerpoint` MCP server, the `pptx` skill, and the browser tools. See below.

## What helped

- **`inspiration_search` gave a usable answer in one call.** The "Obsidian Keynote" fit (dark, one idea per slide, giant numbers, single accent) matched a live talk closely. The thumbnails made the choice easy to judge.
- **`inspiration_get` explained the choices, not just the look.** The "one idea per slide", "amber once per slide" and "sources go in the notes" lessons shaped the storyline and where the talk's detail went. The notes-as-talk approach was the right call for a spoken talk.
- **The palette and theme came through.** The template's theme colours and fonts were enough to match the design without hand-picking anything.
- **`deckspec_guide workflow`** gave a clear order of steps. The storyline step (action titles, then checking the argument) is good advice.

## What confused me or cost time

- **`template_copy` ignored my intent for the filename.** I asked it to copy into `.` and it wrote `obsidian-keynote-template.pptx`, not `deck.pptx`. The tool only copies; it doesn't rename or fill. I then built `deck.pptx` myself. The copy is still in the folder.
- **The template is a sample deck, not a blank one.** Its seven slides had to be removed programmatically (dropping slide relationships in python-pptx). That step is fiddly, and the docs don't mention it.
- **The workflow asks you to "show the user the titles and ask once".** In this run the user asked for a finished deck with no check-in, so I skipped that step and listed my storyline in the final message instead. It would help if the guide said what to do when the user wants a finished file without review.
- **The `powerpoint` MCP server was still connecting** when I started, and I never loaded its tools. I went straight to python-pptx because I needed a scripted build I could re-run after fixes. I did not try the MCP route, so I can't say how it compares.
- **I did not read the `pptx` skill's instructions.** I went straight to python-pptx. That may have missed conventions the skill would have caught.
- **Font substitution in the preview.** Carlito (the template's body font) is substituted in LibreOffice and renders slightly differently from Calibri on Windows. The deck uses Calibri for body text, which is metric-compatible, so it should lay out the same, but I could only check the LibreOffice render.

## What I wished they did

- **A `to` option that names the output file**, e.g. `to: "deck.pptx"`, so `template_copy` returns the file you will actually edit.
- **A "blank from this template" option** that keeps the theme and layouts but removes the sample slides, so the build starts clean.
- **Source-currency warnings.** The article's "most distant known galaxy" claim is from May 2024 and may be out of date by the time of the talk. Neither deckspec nor the article flags that. I added a note in the speaker notes to check it.
- **Attribution for CC BY-SA sources.** The article is Wikipedia text (CC BY-SA 4.0). The deck does not reproduce any text verbatim, but the notes credit the source. A reminder about attribution when a talk reuses CC-licensed text would help.

## Facts to check before the talk

- "About 25 years" is my own calculation: design began in 1996 and launch was in 2021. The article doesn't state a duration.
- "13.8 billion years old" for the universe appears only in speaker notes. It is general knowledge, not from the article.

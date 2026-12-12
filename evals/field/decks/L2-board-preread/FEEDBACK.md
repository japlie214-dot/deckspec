# Feedback on the tools, skills and plugins used for deck.pptx

Honest notes from building the 8-slide Nvidia pre-read from article.md.

## What I used

- **deckspec MCP** (`deckspec_guide`, `inspiration_search`, `inspiration_get`, `template_copy`). The main help.
- **python-pptx 1.0.2** (installed locally), run from a script I wrote, on top of the deckspec template's theme and layouts.
- **PowerPoint COM** (via PowerShell) to export slides to JPG for visual review. This was the only render path; LibreOffice is not installed.
- **Read / Grep / Edit / Write** for the article, the build script and this file.

## What I did not use

- The **pptx skill** was listed but I did not load its SKILL.md. I built with python-pptx from memory of the API, which cost some trial and error (see below). Reading it first would probably have saved time.
- The **powerpoint MCP server** was still connecting when I started and I never called it. Its own guidance (layout checks via `ppt_check_layout`) might have caught the chart and table spacing issues I found by eye.
- **memb**, **kanban** and the other plugins were not relevant to this task.

## What helped

- **deckspec `inspiration_search` with a plain-words query** returned "Consulting Slate" as best fit on the first try. Its description ("board pre-read a director can skim in two minutes") matched the brief exactly. The design lessons (answer-first titles, source line on every evidence page, one accent colour) shaped the deck directly.
- **`inspiration_get`** gave the palette and theme font names (Caladea / Carlito) in one call, so I did not have to read the template XML.
- **`deckspec_guide` evidence table** ("change over time → line; what explains a change → bridge; options → table") was quick to apply: I used bar charts for revenue and commitments, a table for dated events, and a horizontal bar for shares.
- **PowerPoint COM export** gave real renders I could look at, which caught three problems I would otherwise have shipped: default chart titles reading "Series", centred titles against a top-left design, and negative bars rendering white with an outline.

## What confused me or cost time

- **`template_copy` default path.** I passed `to: "work/template"`, which created `work\work\template\`, a nested folder inside the project. The default `deck` would have been clearer. I deleted that copy at the end because I had created it.
- **Template sample content.** The copied template is a filled-in sample deck (a fictional freight company). I did not use its slides; I removed them and used only its theme and layouts. The guide's step 5 ("replace every word, figure and chart datum") assumes you keep the slides, which does not fit a deck built from scratch on a Title Only layout. A note on that would help.
- **Fonts on the committee's machines.** Caladea and Carlito are free metric twins of Cambria and Calibri. The theme points at them, and I did not verify that they are installed on the machines that will open the deck. If they are not, PowerPoint will substitute and line breaks may shift.
- **`Read` on article.md** hit the 25,000-character cap at line 298 of 352, so I had to page the rest. A note in the output that it was truncated was there, but I had to do the second read myself.
- **PowerShell string escaping.** My first attempt to patch the build script with `.Replace()` inside a PowerShell array of double-quoted strings, with `“` escapes and nested quotes, mis-parsed and aborted the command. Using the Edit tool for the patch worked immediately. I would avoid scripted text patching in PowerShell for anything with quotes.
- **python-pptx negative bars.** A horizontal bar chart with negative values rendered with white fill and an outline in PowerPoint, even though I set the series fill and `invert_if_negative = False`. I fixed it by plotting magnitudes and putting the sign in the label. A known gotcha that should be in the skill.
- **Chart titles.** python-pptx shows an automatic "Series" title on single-series charts unless `has_title = False` is set. Easy to miss, and it looks broken in the render.
- **Render file names.** The PowerPoint export writes `.JPG`, not `.PNG`, and the Read tool's suggestion for the missing `.PNG` was the only hint. Minor.

## Source issues I noticed in article.md

These do not block the deck but a committee reader should know them:

- It is a Wikipedia article (CC BY-SA 4.0), retrieved 2026-12-11. It is a secondary source; I cited it on every evidence slide.
- Several figures come from third parties as reported: the H100 price range (Raymond James estimate), the Blackwell sold-out claim (Morgan Stanley), the Schwab concentration figure, and the Yle customs analysis. I attributed each where the article does.
- The "$30 billion" China revenue risk is stated in the article without a clear source. I cite it as "the article says".
- The governance material is largely allegations and investigations reported by the NYT, CNN, NBC and others. The article itself notes the disputed evidence (CNN: the intelligence did not prove spying). I put that on the slide as "read with care".
- The "$2.7 trillion in about six weeks" in the slide 8 title is my arithmetic from two dates the article gives (October 6 peak, November 20 trough). The article itself does not state the period length. Slight rounding, but it is my phrasing.
- The article gives Mellanox as both "$6.9 billion" and "$7 billion". I did not use it, but a reader who cross-checks will find the mismatch.

## What I wished existed

- A **number-traceability check**: a tool that takes the deck text and confirms every figure appears verbatim in the source file, flagging any that do not. It would have made the "numbers must be exact" requirement checkable rather than manual.
- A **render-without-PowerPoint** path that works on a machine without Office, or an explicit deckspec note on which render path to use.
- **Speaker-notes support in the deckspec guide's build steps** that tells you how to write source citations into the notes in the deckspec format (I improvised).
- A quick **overflow/overlap check** that works on the python-pptx output directly, without the powerpoint MCP server being connected.
- Clearer guidance on **which copy of the template to use** when building from scratch rather than adapting a sample deck.

## Output

- `deck.pptx`: 8 slides (cover with the answer, then CUDA, market position, revenue and market value, demand and supply, China risk, governance risk, AI-spending risk). Every evidence slide has a source line naming the article section. Speaker notes carry the exact article figures and caveats.

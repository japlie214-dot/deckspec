# Feedback on the tools, skills and plugins used for the TCP deck

Frank notes from building the 8-slide TCP congestion control deck (`tcp-congestion-slides/project`).

## What I used

- **deckspec MCP tools:** `inspiration_search`, `inspiration_get`, `template_copy` (format `slides`), `deck_check`, `deck_render`.
- **deckspec:principles skill** (read in full).
- **ToolSearch** to load the deferred deckspec schemas.
- **Read, Write, Edit, PowerShell** for everything else: the slide HTML, `deck.json`, `deck.css`, and checking the folder.
- **Not used:** the deckspec:deckspec workflow/review guide (I did not call `deckspec_guide`), the PowerPoint MCP (not relevant to a /slides project), kanban, memb, and the pptx/docx/pdf skills.

## What helped

- **`inspiration_search` gave a good first pick.** Swiss Grid came back as "best fit" for "technical, read alone, precise". Its palette, hairline rules and monospace figures were exactly right for engineers reading on laptops.
- **`template_copy` gave a working project.** Slide sections, the speaker-note `<aside>`, the footer and the `.ref` label all came with it. I only had to write content.
- **`deck_render` is the most useful check.** It returned PNGs inline. It caught real problems `deck_check` could not see: a speaker-note label colliding with a chart label, an axis label overlapping a tick, and a 7-row table running into the footer.
- **`deck_check` with `source`** traced figures back to `article.md`. The only flagged figures were my illustrative window values (16, 22, 23 MSS on slide 3), which are labelled "illustrative" on the slide.
- **The principles skill** pushed me to make each title a claim and to draw the one thing that proves it (the window diagram, the sawtooth trace, the fast-retransmit sequence, the Linux timeline).

## What confused me or cost time

- **"/slides project" is not a skill in my list.** I could not find a `/slides` command. I took the deckspec `template_copy` format `slides` to be what the user meant. If there is a separate `/slides` builder or build step, I did not find it, and I did not know whether the folder needs a build before it counts as done.
- **The copied template came with someone else's content.** It was an order-platform deck, and the `deck.json` `order` and `sections` still pointed at its slide ids. I had to hand-edit `deck.json` and delete the sample slides. A note in the docs saying which files define the deck would have saved time.
- **Mojibake in the template.** The cover and sample speaker notes had `Â·` where `·` should be. It looks like a UTF-8 read as Windows-1252 somewhere in the copy. I rewrote those files, but any other template copy will probably have the same problem.
- **No layout checker for SVG labels.** Slides with hand-placed SVG text (charts, timelines, the fast-retransmit diagram) only showed overlaps once rendered. I had to render, look, fix and render again. A bounding-box check on `<text>` elements would help.
- **`deck_check` output is hard to read.** Every slide had `titleIsPlaceholder: true`, and I could not tell whether that meant my titles were treated as placeholders. `over_budget` uses a word limit I had to pick (I chose 120), and most read-alone slides go over it, which is expected for this deck. I could not tell what a useful default would be.
- **Template table styling.** `.compare` sets 24px padding on every cell, so a 7-row table overflowed. I had to add a `.compare.tight` class in `deck.css` and strip inline padding from the cells.
- **Long Windows paths.** The work folder path is very long. Most tools handled it, but I had to pass absolute paths to deckspec tools to avoid ambiguity.

## What I wished they did

- A `/slides` skill or command, or a note in `template_copy` output saying what a "slides project" is and how to build or preview it.
- A template copy with empty content (or a "blank from this look" option), so I did not have to delete sample slides.
- A `deck_check` that flags overlapping text boxes and SVG labels, and reports what `titleIsPlaceholder` means.
- A `deck_render` option to render only changed slides, so each fix cycle is cheaper.
- A way to use a source document directly as the deck's speaker-notes source, so notes can be traced to the article as `deck_check` traces figures.

## Notes on the result

- The deck is in `tcp-congestion-slides/project/`. I did not publish or deploy anything.
- Render PNGs are in `tcp-congestion-slides/render/`, if you want to look at the slides without opening the project.
- I checked all 8 slides by render, fixed the overlaps, and re-rendered the four that changed. I did not run the deckspec `tells` review on the finished slides.

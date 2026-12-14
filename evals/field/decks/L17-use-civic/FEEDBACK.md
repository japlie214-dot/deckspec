# Feedback on the tools used for deck.pptx

Frank notes from building the 8-slide congestion charge deck with the Civic inspiration.

## What I used

- **deckspec: `inspiration_get` (civic), `template_copy` (pptx), `deckspec_guide` (workflow), `deck_check`, `deck_render`.** The core path.
- **deckspec-powerpoint MCP (`ppt_*`, via `ppt_run` / `ppt_run_steps`).** Edited the copied template: deleted and duplicated slides, set text, updated shapes, set chart data and axis, set notes, checked layout, exported PNGs, saved.
- Not used: `image_search` / `image_save` (I had no suitable photo), `inspiration_search` (the user named Civic), WebSearch (the article was the only source), the browser and memb tools.

## What helped

- **Naming the inspiration skipped the search step.** `inspiration_get` with "civic" gave the design lessons and four featured slides straight away. The "Adapt" advice (keep the slides your storyline needs, delete the rest, replace every word and number) was the right way to work.
- **The Civic layouts fit a charge.** The "rule drawn by its edge" slide (a time band with the charge windows in the accent, two people with what each pays) carried over to a congestion charge almost unchanged. Three numbers for the ask and the before/after chart also fit.
- **`deck_check` with `source:`** traces figures back to the article. It flagged the numbers that were not in the source, which made it easy to see which ones needed a second look.
- **`ppt_check_layout`** caught real problems: text boxes sized for the old text, titles that would wrap out of their boxes, and a sidebar that ran into the right margin.
- **The PowerPoint tools accepted the template's shape names and indexes**, so text swaps that kept the formatting (`search_text`) worked well.

## What confused me or cost time

- **`deck_check` reads the saved file on disk, not the open PowerPoint session.** I edited the deck in memory, ran `deck_check`, and got the old 10-slide bus-lane deck back. I only worked out why after saving. The tool should say which file it read, or the PowerPoint tools should save before checks run.
- **The template is a bus-lane example, so I had to cut three of its ten slides** (the street cross-section, the route map and the real-photo slide). The photo slide had nothing to replace it with. I did not search for a congestion-charge photo, so the deck has no picture beyond the template's icons.
- **`deck_check` pushes for a picture on every slide.** That fits Civic's drawn slides but not the table and number slides that Civic itself uses. I kept those slides on purpose and noted it here rather than adding decoration.
- **Parameter names differ across the PowerPoint tools.** `ppt_activate_presentation` takes `presentation_name`, not `path`; `ppt_open_presentation` needs `file_path`; `ppt_update_shape` takes `shape_index`, while most other tools take `shape_name_or_index`. Each mismatch cost a failed call. Calling `ppt_describe` on a tool before using it saved time, but it should be the first step.
- **Duplicating a shape puts the copy at the end of the shape list with a generated name.** To add a fourth row to the two-column "table" I had to duplicate four shapes and reposition each one by hand. The concerns layout is text boxes and rules, not a real table, so a table tool would have been far quicker.
- **Chart data labels wrapped** (a 10,000 label broke onto two lines). I changed the values to thousands. The labels also show "7,9" with a decimal comma on this machine's locale. I found no tool to set data-label number formats, and that is a visible problem in an English-language deck.
- **`ppt_check_layout` is noisy on intentional spacing.** It flags the scale ticks on the timeline (the spacing is to scale, so it is correct) and columns that align with rules. Each needs a judgement call and a note, and the output does not let you mark a finding as intended.
- **The timeline's hour labels are fixed to the drawn positions.** The template's windows are 7:00–9:30 and 16:00–18:30. Oslo's real windows are 06:30–09:00 and 15:00–17:00, so I kept the drawing and footnoted that the windows are illustrative. A tool or template option for re-scaling the time axis would have helped.

## What I wished they did

- A `deck_check` or `ppt_*` option to read the **open** deck, or a save step built into the check.
- A **real table** in the Civic concerns/evidence layout, so rows can be added and removed without copying shapes.
- **Data-label number formats** in `ppt_set_chart_data` / `ppt_format_chart`.
- A **one-line reason** on `ppt_check_layout` findings I mean to keep, so the same warning stops coming back.
- A **consistent parameter naming scheme** across the PowerPoint tools (`shape_index` vs `shape_name_or_index` vs `shape_name`).
- A way to **build the deck from a markdown or YAML outline** that keeps the template's layouts, so a cut-down template does not need slide-by-slide surgery.

## Content caveats (not tool problems)

- The article has no local data. The **ask**, the **resolution wording** and the three decisions are my draft, built from the article's lessons (London had no do-nothing baseline; Stockholm and Milan show the ring-fencing and discount options). They need checking against the council's own procedure and figures before circulation.
- London's 10% is TfL's own estimate, and the article says London never had a do-nothing baseline. The slide says "TfL's estimate", and the notes say so too.
- "−21%" on the Valletta slide is my arithmetic from 10,000 to 7,900 vehicles. It is flagged by `deck_check` as a figure not in the source; it is correct, but it is derived.
- Stockholm's "5–15% dirtier" is the 2019 study's estimate for 2006–2010, not a measured change.
- The Oslo, Milan and Stockholm charge figures are the rates the article gives for the years it gives; they will be out of date by the committee date.

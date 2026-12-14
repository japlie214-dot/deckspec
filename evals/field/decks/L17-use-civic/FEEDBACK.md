# Feedback on the tools for this deck

Task: 8-slide decision deck for a city council transport committee on a congestion charge, built from `article.md`, using the Civic inspiration, saved as `deck.pptx`.

## What I used

- **deckspec `inspiration_get` (civic)**: the fastest useful step. The Civic teaching text matched a decision paper closely, and the "rule drawn by its edge" lesson fitted a congestion charge better than anything else in the template.
- **deckspec `template_copy` (pptx)**: gave an editable 10-slide copy with native shapes. Keeping the template's look and dropping slides was far cheaper than building from scratch.
- **deckspec `deck_check`**: useful as a last pass. It flagged my 21% as a figure not in the source (correct: it is my arithmetic, so I kept it and noted the calculation in the speaker notes). It also said slides 1, 2, 4, 6, 7 and 8 were text-led and should have a picture. I did not add pictures (see below).
- **PowerPoint MCP (`ppt_*`)**: did all the editing, checking and saving. Most of the work was `ppt_find_replace_text`, `ppt_update_shape`, `ppt_set_chart_data`, `ppt_format_chart_axis` and `ppt_check_layout`.
- **Read / Glob / PowerShell**: read the article, confirmed the output file.

I did not use `deckspec_guide` (workflow, review, principles, tells) or the `pptx` skill. I relied on the Civic text and the template's own notes. That was a shortcut, and it probably cost some polish on the text-led slides.

## What helped

- The Civic template's slide kinds mapped well onto a decision paper: cover, three-number ask, rule, timeline, before/after chart, gains and gives up, concerns table, numbered resolution. The "trial" bar chart became a before/after of Valletta's vehicle entries.
- `ppt_run_steps` with find/replace batched 30+ text edits in one call, and each step reported `match_count`, so I could see when a phrase matched nothing.
- Argument errors from the MCP were specific: they named the bad parameter and listed the valid ones. This saved a lot of guessing (`file_path` not `path`, `new_position` not `to_index`, `shape_name_or_index` not `shape_index`).
- `layout_issues` returned after each write, with the exact `ppt_update_shape` call to fix it. Most issues were fixed in one follow-up call.

## What confused me or cost time

- **`start_from` in `ppt_run_steps` is easy to misuse.** It silently skips every step before it, so I lost a move, a slide-6 width fix and two speaker-note writes before I noticed. The answer says "skipped", but that is easy to miss in a long batch. A failed run should resume with a clear list of what is still pending.
- **Shape names go stale.** Names come from the original text and are not updated when the text changes. So `Text: −7`, `Text: Buses only` (now "Peak") and `Text: 2loading bays…` kept their old names. The layout checker kept reporting "Buses only" after the text had changed, and I had to confirm with a preview. A rename-on-retext option, or a way to reference shapes by id, would help a lot.
- **`ppt_format_chart_axis` failed by name and worked by index.** The chart's name was long, and the error (`Exception occurred`) did not say why. A clearer error would help.
- **Chart data labels follow the locale.** With values 10 and 7.9 the label showed "7,9", which can be read as seventy-nine. I switched to an index (before = 100), which is unambiguous. The tool gives no way to set a label number format from the chart call.
- **`deck_render` refuses `.pptx`** and points to the PowerPoint MCP. The preview tool worked, but I had to run the render separately. `deck_check` says "render the rendered slides" without saying which tool. One pointer in the error would be enough, and `deck_check` could render pptx too.
- **The template's pictures are for the bus lane.** The cross-section and the Boston photo have no congestion-charge equivalent. I deleted both, so the deck has no photo. `deck_check` wants a picture on text-led slides; I chose not to fabricate or pull one from the web, so the concern stands.
- **Concerns table is not a table.** It is text boxes, so `ppt_find_replace_text` worked on it. Table cells are not searched by that tool, which would have been a problem for a real table.

## What I wish they did

- A `deck_render` (or `deck_check --render`) that works on `.pptx` directly, so the visual check is one call and not two.
- Find/replace that keeps shape names in step with their text, or accepts a shape id.
- A short "fill from source" path: give the tool the article and a slide's kind, and get a draft of the slide's words with the figures traced to lines in the source. I did this by hand and it was slow.
- Clear reporting of a partial batch: which steps landed and which were skipped, in the first line of the answer.

## Content caveats (not tool problems, but you should know)

- All figures are from the Wikipedia article only, retrieved 14 December 2026. They describe Stockholm, London, Valletta, Milan, New York and others, not your city. Replace them with local figures before the paper goes to committee.
- The study cost is not in the source. The ask slide therefore asks for a feasibility study rather than a budget. Add the cost.
- The concerns slide answers the questions the article answers. The article raises privacy and camera concerns but gives no answer; the speaker notes say so.
- The 21% figure is my calculation from 10,000 and 7,900 vehicles.

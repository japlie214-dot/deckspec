# FEEDBACK: building the bag-charge deck

Frank notes from this task: a 7-slide council deck on a plastic bag ban vs charge, from `article.md`, saved as `deck.pptx`.

## What I used

- **deckspec: `inspiration_get` (civic), `template_copy` (pptx), `deck_check`, `deck_render`** (`deck_render` not used).
- **PowerPoint MCP (`plugin:deckspec:powerpoint`, the `ppt_*` tools):** open, delete, find/replace, set text, set chart data, format axis, chart series, shape update/delete, speaker notes, icons, `ppt_check_layout`, slide previews, save-as.
- **Read / Grep / PowerShell** for the article and folder.
- **Not used:** the `pptx` skill, `deckspec:principles`, `deckspec_guide`. I followed the instructions the template copy returned instead. I did not read the guide, so I may have missed rules it sets out.

## What helped

- **The Civic template was the right call for a decision paper.** The fixed order (cover, ask, rule, evidence, gains/gives up, concerns, resolution) matched the brief almost exactly. Deleting three of its ten slides left a sound skeleton.
- **`ppt_check_layout`** caught real overflow and overlap problems after each batch, with a concrete fix in each message. The fixes were usually a single `ppt_update_shape` call.
- **`ppt_find_replace_text`** was the most reliable editing call. It matched on visible text and kept formatting, so I didn't need shape names.
- **`ppt_set_chart_data`** replaced the chart's data without opening Excel. The axis max stayed fixed, so I reset it by hand.
- **`deck_check` with `source=article.md`** traced every figure. That is a useful last check.
- **Icons** (`ppt_search_icons` / `ppt_add_svg_icon`) gave slides a picture quickly, with alt text.

## What confused me or cost time

- **Malformed JSON, twice, in `ppt_run_steps`.** Both times I hand-wrote the JSON with Unicode characters and a long nested array. The second attempt also used a stray `__unparsedToolInput` key. Each failure cost a full retry. A smaller batch size, or a clear error on which step is malformed, would help.
- **Parameter names differ between tools with similar jobs.** `ppt_set_text` takes `text` with `search_text`; `replace_text` is for find/replace. The error message named the valid arguments, which was helpful, but I still had to restart a batch after step 5 failed. `ppt_format_text` wants `shape_name_or_index`, not `shape_name`. This is inconsistent across the tool family.
- **Shape names in `ppt_list_shapes` are truncated at about 45 characters**, so name-based calls fail on the full label. I hit this on several shapes, and find/replace was the workaround. The tool should either return full names or accept a unique prefix.
- **`start_from` and resume semantics are confusing.** When I resumed with `start_from`, the steps before it were skipped, but my array was not the list I thought it was, and some edits never ran. It is easy to lose track of what has landed.
- **The template is built around a bus lane.** Its "rule" slide draws a daily time band, and the bag rule has no hours. I rebuilt the band as a two-zone charge/ban bar. The guidance ("draw one real scheme, name it in the title") did not cover a rule with no time dimension.
- **Its picture rule and the Civic pattern clash for a policy with no physical thing to draw.** The template's photos and cross-sections don't translate. I removed them, which left several slides text-led. `deck_check` then flagged slides 2, 6 and 7 for having no picture. Slides 6 (a table) and 7 (a resolution) are allowed to be text-only; slide 2 is three big numbers, which is a judgement call.
- **False positive from `deck_check`.** It flagged "100" as absent from the source, because the article says "over a hundred times" and I had written "100+". I reworded to the article's phrasing. The check is literal about numerals, which is fair but could say so.
- **Speaker notes are one call per slide.** With seven slides that is fine, but a batch notes call would be faster.

## What I wished it did

- **A policy or charge inspiration.** Civic fits a physical decision. A rule-first or charge-first template, with a slide for "what the rule is" and "where it was tried", would have saved most of the rebuilding.
- **Batch-safe tool calls.** A single bad argument should fail only that step, with the rest untouched, and the failure should say what state the deck is now in.
- **`ppt_find_replace_text` for text plus formatting.** It works well. A matching "set run formatting by find" would avoid the `ppt_format_text` path.
- **Source-aware numerals.** `deck_check` could accept written-out numbers ("a hundred") as matches for numerals.

## Caveats on the content

- **All figures come from one Wikipedia article.** I did not check them against primary sources. They are reported results from other places, not local evidence. The notes say so.
- **The recommendation is mine, not the article's.** I read the article as favouring a charge over a ban on balance, with its own caveats. The resolution on slide 7 (10p, no exemption for thicker bags, proceeds to waste programmes, 12-month review) is a draft for the user to confirm or change.
- **Local costs and timing are not in the article.** I left them out rather than invent them.

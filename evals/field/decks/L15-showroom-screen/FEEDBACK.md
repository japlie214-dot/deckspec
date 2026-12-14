# Feedback on the tools, skills and plugins used for deck.pptx

## What I used

- **deckspec** (inspiration_search, inspiration_get, template_copy, image_search, image_save, deck_check, deckspec_guide)
- **PowerPoint MCP** (`plugin:deckspec:powerpoint`, the `ppt_*` tools, reached through ppt_describe / ppt_run / ppt_run_steps)
- **PowerShell**, only for one thing the MCP can't do: writing the kiosk/loop setting into `ppt/presProps.xml`
- **Read**, to look at the exported PNGs and the article
- Not used: the `pptx` skill, `dataviz`, `unslop`, `principles`. I didn't read them, so I can't say whether they would have helped.

## What helped

- **inspiration_search picked the right starting point.** "Pulse" (motion that repeats, for screens that run by themselves) matched the brief almost exactly. Its design notes were useful: keep one loop per slide, keep the tempo true, keep a still slide for the numbers, and set advance timings.
- **The image_search results had licences and ready credit lines.** The cover photo came with a credit I could put on the slide, and image_save recorded it in the project.
- **Loops survived editing.** The circuit and effort animations were still there after I rewrote the text. ppt_list_animations confirmed them, and the 4:1 speed ratio on the effort slide was correct.
- **Rendering and reading the PNGs was the most useful check.** ppt_export_images plus Read showed me problems the layout checker either missed or flagged wrongly.
- **deck_check traced every figure to the article** and flagged nothing I couldn't defend.

## What confused me or cost time

- **Parameter names differ across the PowerPoint tools for the same idea.** ppt_open_presentation takes `file_path` (not `path`). ppt_format_text takes `color`, but ppt_add_textbox takes `font_color`. ppt_update_shape takes `shape_name` or `shape_index`, not `shape_name_or_index`. Each mismatch cost a failed batch and a resend.
- **Shape names don't match reliably.** The listing showed the full name `Text: Waiting-room screen · Harrow Lane Clinic (fictional)`, but ppt_set_text reported and matched `…Harrow Lane Clinic`, with the tail cut off. Names with `;` or `·` also failed to match. Indices shifted after each deletion. Using indices after the first list was the only reliable approach.
- **Batch failures are expensive.** ppt_run_steps stops at the first error. Resuming means resending the rest of the batch, and `start_from` plus "skipped before start_from" was easy to get wrong. I had to resend a list of 40+ steps twice for a single bad name.
- **The layout checker is noisy in this template.** It said white text had 1.2:1 contrast when the text sat on the pale blush background. Several "overflow" and "overlap" findings were for text that the render showed was fine. Two of its fixes would have made the slides worse. I trusted the render over the checker.
- **deck_check's "words only" warning doesn't count shapes drawn in PowerPoint.** Slides 3 to 6 have drawn blocks and dots, so the warning was wrong for them. It should count native shapes, or at least say which ones it skipped.
- **Pulse's content is about the heart.** Two of its seven slides (CPR, heart rate by animal) didn't fit a heat pump, and I deleted them. The template's imagery and wording are strongly biology-specific, so re-skinning it cost more than building the slides from scratch would have for two of them.
- **No tool sets kiosk mode or the "Set Up Slide Show" options.** I had to edit the XML by hand inside the .pptx zip. I haven't checked it in an actual slideshow.

## What I wished they did

- A `ppt_set_slide_show` tool (kiosk, loop, no narration, timings) would have saved the zip edit, which is risky.
- Consistent parameter names across the ppt tools (`color` / `font_color`, `shape_name` / `shape_index`). Better error messages would also help, such as the valid names when a shape isn't found.
- A way to address shapes by stable id, not by name or index that shift.
- Batch calls that report every failure in one go, not just the first one.
- A layout check that sees the background a text box sits on (panels, not just the slide background), so the contrast warnings stop being false alarms.
- deck_check that counts native shapes as visuals, so "words only" means words only.
- In deckspec, a "still closing slide" or "plain statement" pattern for slides that don't fit a template's loop, so I don't have to delete slides to get one.

## Caveats on the output

- The kiosk and timing settings are unverified in a real slideshow. Please run Slide Show once and check the advance timing and that the loop restarts. Also check the PC's sleep and screen-saver settings, which can stop a display running all day.
- The cover photo and closing card credit Wikimedia Commons (CC BY-SA 4.0). The heat-pump facts come from Wikipedia's Heat pump article (CC BY-SA 4.0), which is credited on the closing card.
- The "flows drawn at 1 to 4" caption is there because the template's flows are at 4:1, and the article's top figure is 4.5.

## Leftover folders in `work`

- `deck-template\` (the untouched Pulse template copy)
- `deck-render\` and `deck-render2\` (PNG previews)
- `deck\images\` (cover photo)

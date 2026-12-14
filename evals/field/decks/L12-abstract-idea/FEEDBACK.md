# Feedback on the tools used for deck.pptx

Frank notes from building the 8-slide prisoner's dilemma deck from article.md.

## What I used

- **deckspec plugin** (`inspiration_search`, `inspiration_get`, `template_copy`, `deckspec_guide`, `deck_check`). Used for the design base and the checks.
- **deckspec PowerPoint server** (`ppt_describe`, `ppt_open_presentation`, `ppt_get_slide_preview`, `ppt_export_images`, `ppt_close_presentation`). Used to look at the finished .pptx.
- **python-pptx 1.0.2** (run with `python -I`). Used to build the slides on the Warm Studio template's theme.
- **Not used:** browser-use, memb, kanban, the deck-rendering `deck_render` (it does not take .pptx), `ppt_check_layout`. I skipped `ppt_check_layout` and judged overflow from the renders, which I should have run.

## What helped

- **`inspiration_search` picked a sensible base first time.** Warm Studio's palette and rounded-card style suited a calm offsite. The "Adapting it" notes ("keep rounded corners on cards only, end with decisions") were directly usable.
- **`template_copy` gave a real theme** (palette and Calibri), so I did not have to pick fonts or colours.
- **`deck_check` caught a word-count problem** on the first pass. It also confirmed every figure in the deck traces to article.md.
- **The PowerPoint preview is the most useful check.** It showed two overflows that the text-only check could not see.

## What confused me or cost time

- **The PowerPoint lock cost two failed rebuilds.** Opening deck.pptx in PowerPoint (for the preview) locks it, so `prs.save()` failed with `PermissionError` after the build ran. The preview then showed the old layout, and I initially assumed the rebuild had worked. Nothing warned me; the failure only showed in the Python traceback. The fix was to close the copy, rebuild, then reopen.
- **`ppt_open_presentation` can open the same file twice.** I ended up with two `deck.pptx` entries, and `ppt_close_presentation` refuses name-only calls when duplicates exist. I had to close by index.
- **`ppt_activate_presentation` only sees files already open in PowerPoint.** It does not find a file on disk, so the first step failed until I opened the file explicitly.
- **`deck_render` says it does not take .pptx**, which is the format this request needed. I had to find the ppt-mcp tools myself.
- **`deck_check` flags "words only" on every slide.** It counts text boxes, not drawn shapes, so the grid, bars, circles and cards were invisible to it. I read the warning as wrong for this deck and relied on the renders.
- **Warm Studio's type scale is too small for a ballroom.** Its guide says 28 pt titles and 15 pt body. I used 40 pt titles and 20 to 28 pt body and noted the change in the build script. The template's own sample slides were not reused; I built on its Title Only layout.
- **Tool-level friction:** the Write tool refused a new-looking path with "File has not been read yet". The file existed from an earlier session and I did not overwrite it; I used a new name instead. A PowerShell hook blocked a heredoc with a "QA secret folder" message that did not explain which path triggered it. `Remove-Item` on my own render folder was blocked as a protected path.

## What I wished the tools did

- **A `.pptx` mode for `deck_render`**, so a headless render works without PowerPoint. That would avoid the lock problem entirely.
- **`ppt_activate_presentation` that accepts a file path**, and a `ppt_close` that takes a full path.
- **`deck_check` that understands drawn shapes**, or at least reports text-free slides as "diagram" rather than "words only".
- **A ballroom preset in deckspec**: a minimum projected type size and a maximum words-per-slide, so templates like Warm Studio are not offered at 15 pt body for a 30-person room.
- **Clearer error messages** from the python-pptx save path when PowerPoint holds the file.

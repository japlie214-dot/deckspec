# Feedback: building the hand hygiene deck

Frank notes on the tools, skills and plugins used for this task.

## What I used

- **deckspec plugin (MCP tools).** `inspiration_search`, `inspiration_get`, `template_copy`, `deck_render`, `deck_check`, and `deckspec_guide` (topic `workflow`).
- **The `deckspec:deckspec` skill.** Read for the four-step method.
- **ToolSearch.** Needed to load the deckspec tool schemas before calling them.
- **PowerShell and the Read/Write/Edit tools.** For file handling, word counts and edits.
- **Not used:** the `powerpoint` and `browser-use` MCP servers, WebSearch, the `/pptx` path, and the Memory (memb) tools. Nothing needed them.

## What helped

- **`inspiration_search` gave a clear best fit.** Field Guide was tagged "training, new joiners, quiz" and its design lessons ("ask before you tell", "number only what is truly a sequence") mapped directly onto a check-yourself structure.
- **`inspiration_get` design lessons were concrete.** They told me which slide types to keep and when to use an unnumbered grid versus a numbered list.
- **`deck_render` returned images of every slide in one call.** That made the visual review quick.
- **`deck_check` with `source` flagged no figures outside the article** and confirmed every slide had notes.

## What confused me or cost time

- **I lost the copied template files.** `template_copy` put the project in `deck\project`. I then ran `Move-Item` from a shell whose working directory was still inside that folder, and the files ended up in the wrong place. The `deck` folder is now locked by a process and I could not delete it. I rebuilt the project in the work folder from the template's CSS and the sample slides. The empty `deck` folder is left over. Nothing else was affected.
- **The `/slides` project format is not documented in the guide I read.** I inferred it from the copied sample: one `section` per slide, speaker notes in `<aside>`, and `deck.json` holding `order`. A short format note would have saved time.
- **`deck_check` did not recognise my titles.** Every slide's title came back `titleIsPlaceholder: true`, because I used `<h2 class="title">`. It should recognise the template's own title class.
- **No tool counts words per slide.** The 25-word rule is hard, and I had to write a regex script. Two slides were over and needed trimming. A per-slide visible word count in `deck_check` would be very useful.
- **Encoding.** PowerShell 5.1 printed UTF-8 template files as mojibake (`Â·`) unless I passed `-Encoding utf8`. Easy to misread as corruption.
- **Workflow conflict.** The workflow says to show the action titles and ask once before building. You asked for the build to be done, so I stated my assumptions and went ahead.
- **Source quality.** The article is Wikipedia, and it contradicts itself. It gives 15 seconds for medical hand washing and the CDC gives 20. I used 20 and flagged the conflict in the trainer notes. For clinical training, the facility's policy and the current CDC/WHO documents should be checked before anyone teaches from this.

## What I wish existed

- A per-slide visible word count, and a `deck_check` option to enforce a word cap.
- Recognition of `h2.title` and other common title classes.
- A short spec for the `/slides` format: required files, the notes convention and how `order` works.
- A `template_copy` that does not nest the project under a subfolder, or at least says where the project root is.
- Some guidance on quiz structure, such as whether answers should be on separate slides from questions, since that choice took up six of my fourteen slides.

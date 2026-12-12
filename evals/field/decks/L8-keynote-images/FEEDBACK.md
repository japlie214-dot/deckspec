# Feedback on the tools for this deck

Frank notes from building the 12-slide opening keynote (`deck.pptx`). Ordered roughly by how much each one changed the outcome.

## What helped

- **deckspec `inspiration_search` → `inspiration_get`.** The query "keynote, big room, three things to remember" put *Obsidian Keynote* at the top with a clear reason ("tagged keynote, confident, calm"). Its design notes (one idea per slide, a giant number, one accent colour, the talk lives in the notes) were exactly the brief. This was the most useful step in the whole run.
- **deckspec `deck_check`.** Good final gate. It lists titles alone, which slides lack notes, and traces figures back to the article. It flagged nothing, so every number on the slides matched `article.md`.
- **deckspec `image_search` + `image_save`.** Wikimedia results came with licence, author and a ready credit line, and `image_save` wrote the credit to `deck/images/CREDITS.md` automatically. I credited the photo on the slide and in the notes.
- **deckspec `deck_render`.** Renders through PowerPoint, so what I looked at is what the audience sees. It caught the one real defect (centred titles inherited from the template).
- **python-pptx on the local Python 3.13.** Once I had the template's look, direct control of positions, colours and notes was faster and more predictable than working through a slide-by-slide tool for 12 slides.

## What confused me or cost time

- **The template has 7 slides; I needed 12.** `template_copy` only copies the file. I ended up using the template as a style reference and rebuilding the slides in code. A "copy with N slides" option, or a way to clone a template slide, would have saved a rebuild.
- **Centred titles.** Title placeholders in the template's *Title Only* layout inherit centred alignment, so the first render looked wrong against the left-aligned design. I found it only on render. A note in `inspiration_get` that the layout is left-aligned would have helped.
- **Fonts.** The template uses Carlito, which isn't installed on a stock Windows machine. I used Calibri, its metric twin, so the text reflows the same way. I should have been told which font to expect.
- **Wrong working directory.** My PowerShell session was already in `work`, so a relative path made a stray `work\work\` folder and a "package not found" error. I removed the stray folder. Absolute paths from the start would have avoided this.
- **Image search for "grid".** The "wind turbines and solar panels power grid" query returned a microgeneration icon and a 1 kW wind turbine in Japan, nothing usable as a keynote photo. I dropped the idea and used one EV-charging photo. Turning thumbnails off (to save cost) also meant I chose on metadata alone.
- **Deferred tools.** Every deckspec and PowerPoint tool needed a `ToolSearch` load before it could be called. That's fine once you know it; it's easy to miss on a first run.
- **Two MCP servers still connecting.** `powerpoint` was listed as connecting for the whole session. I never used it, so I can't say whether its `ppt_check_layout` would have caught more than `deck_render` did.

## Where I skipped a step

- The deckspec workflow says to show the user the titles and ask once whether the argument lands. I skipped that because the session is set to proactive. The titles are in the deck check output above if you want to redirect the storyline.
- I didn't use the `powerpoint` MCP's layout checker. A second automated check would have been cheap.

## Wished for

- A **slide-count option on `template_copy`**, or a documented way to duplicate a template slide.
- **Layout alignment and font expectations in `inspiration_get`** (left-aligned titles, Carlito/Calibri substitution).
- **Better "grid / energy" image coverage** in `image_search`, or a way to see thumbnails cheaply before choosing.
- **A `deck_check` mode that checks layout as well as text**, so overflow and alignment problems show up without a render.

## Content choices (not tool feedback, but you should know)

- The article is a Wikipedia extract and states some figures loosely. I used the ones with clear sources in the text: China "nearly half" of new vehicles (Sept 2025), lifetime emissions "about 40%" lower in China and "about 20%" in India, manufacturing "about 50% more CO2" (IEA 2022), battery packs "$88/kWh" for LFP and "$117/kWh" average. Each is spoken in the notes with its section.
- The event name isn't in the brief, so the cover reads only "Opening keynote". Add the conference name if you want it on the cover.
- The three things are: over its life an EV already emits less; the grid decides how clean it is; the battery links the car to the grid, both ways.

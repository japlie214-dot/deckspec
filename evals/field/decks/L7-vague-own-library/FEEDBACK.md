# Feedback on the tools used for the coral reef donor deck

## What I used

- **deckspec (MCP)**: `deckspec_guide` (workflow), `inspiration_search` (project library), `inspiration_get`, `template_copy`, `deck_render`, `deck_check`.
- **python-pptx** (local Python 3.13) to build the slides from the copied template.
- **PowerPoint MCP server** (`powerpoint`): connected, but I did not use it. I built with python-pptx instead, so `ppt_check_layout` was never run. The layout checks I did were the renders.
- No skills were invoked. The `pptx` skill was relevant but I worked from deckspec's workflow instead.

## What helped

- `inspiration_search` with `source: "project"` found the "Tidewater Reef Fund house style" entry straight away. The look (deep-sea cover, white evidence slides, one coral accent, Georgia titles, Verdana body) matched "our usual style" well. I took that reading and said so in the summary.
- `template_copy` gave a usable `.pptx` with the theme already set. Keeping the cover slide preserved the logo and brand lockup without rebuilding them.
- `deck_render` used PowerPoint and returned images I could read. It caught two real problems: the cover title overlapping its subtitle, and card labels wrapping into their headings. Re-rendering after the fix confirmed it.
- `deck_check` with the source file was quick. It returned no figures outside the source and no missing notes.

## What confused me or cost time

- **The template carries fictional sample content.** Slide 2 has "212,000 corals", slide 5 has gift tiers at $40, $400 and $4,000, and slide 3 has a diver's quote. These are labelled "(fictional)" only in some places. Anyone who copies the slides and forgets to replace one will ship made-up numbers. The `inspiration_get` text says "Adapt it: use real photos of the work", which assumes results the source may not contain. I rebuilt every slide from article.md, but a warning in the inspiration text ("sample figures, replace all") would have saved me checking each one.
- **The house style assumes donor results.** "Thank with the result" and "Your gifts brought..." only work if the foundation has numbers to report. article.md is a general Wikipedia article about coral reefs, so the cover says "Your support protects..." rather than reporting a result. That is a claim the foundation should check.
- **The ask needs numbers that are not in the source.** The template's ask slide uses fixed gift tiers. I could not invent prices, so slide 7 lists three things a gift can do and no amounts. The speaker notes say the Fund has to add gift levels. Someone will need to add them before this is used as an ask.
- **Deferred tools.** Each deckspec tool had to be loaded with ToolSearch before I could call it. That is fine, but the first few calls failed silently until I did.
- **Name collision.** My first Python script was saved in the Temp folder as `inspect.py`, which shadows the standard library `inspect` module that lxml imports. The error message pointed at pptx, not at my file name. Running `python -I` and renaming the script fixed it. A note in the environment about this would help.
- **Attribution and licence.** article.md is Wikipedia text under CC BY-SA 4.0. The deck quotes facts and paraphrases from it, and each slide cites it. ShareAlike may matter if the foundation publishes the deck, so someone should check that before it goes out.

## What I wished they did

- A template or inspiration option that marks sample content as placeholders (e.g. a `{{figure}}` style or a clear "SAMPLE" flag), with a check that finds any surviving sample figure.
- `deck_check` tracing figures against the source with the exact number and line it matched, so I could confirm rather than trust.
- A way to say "this is for donors, the deck argues X, the source is Y" once, so the storyline step carries forward to the titles and notes.
- A note in `inspiration_search` results when a house style assumes data the user has not given.

## Files

- `deck.pptx`: the 7-slide deck (cover plus six slides), with speaker notes on every slide.
- `deck/`: the template copy and the render output (`deck-render/`). These are working files and can be deleted.
- Build script: `%USERPROFILE%\deckscripts\build_deck.py`, outside this folder.

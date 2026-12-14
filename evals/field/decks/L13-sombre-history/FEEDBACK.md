# Feedback on tools, skills and plugins

Used: the `deckspec:deckspec` skill and its tools (inspiration_search/get, template_copy, image_search/save, deck_check), the bundled PowerPoint server (open, export images, check layout, list, close), python-pptx.

## What helped
- **inspiration_search / get.** Field Guide was a sensible fit for a teaching moment. Seeing all eight slides as images told me more than the prose.
- **template_copy.** The theme (colours, fonts, title placeholders) gave a consistent look for free.
- **ppt_check_layout.** It caught a real error: a chart band covering its own axis label. It also caught the cover title overflow and a low-contrast kicker (the latter inherited from the template's own cover style, so worth fixing there).
- **image_search** with licence and credit line, and image_save writing CREDITS.md.
- **deck_check** flagged the one figure that was my own arithmetic (117,000).

## What confused me or cost time
- **Shared PowerPoint.** Other sessions had decks open in the same instance, two of them named `deck.pptx`. `ppt_close_presentation` takes only a name or an index, not the `full_name` that `ppt_open_presentation` returns and that the server instructions say to use. I had to list, close by index (which can shift if another session closes something), and then render from uniquely named copies.
- **image_search is very literal.** "Chernobyl reactor 4 1986 sarcophagus" and a longer memorial query returned nothing; "Chernobyl memorial" returned twelve. The "try plainer words" hint helped, but a fallback to fewer words would save a round trip.
- **Template "adapt, don't rebuild" advice** did not suit this story. The invoice drawing and price comparison have no equivalent in an accident timeline, so I kept the theme and layouts and drew new slides with a script.
- **deck_check's "no picture, drawing or chart on slide 1, 2, 3, 4, 5, 7"** was wrong for slides 3, 4 and 5, which have a to-scale timeline and bar charts drawn from shapes. The warning is phrased "Change this first", which is strong for a false positive. It does add that shape diagrams can be left.
- **Layout warnings on diagrams** (uneven spacing of timeline ticks, a bar label "3 pt off" a neighbouring bar) were noise.
- **Long instruction blocks** (PowerPoint server, unrelated browser and memory servers) arrived mid-task and took reading that this job did not need.
- The skill says to show the titles and wait for approval; the session asked for autonomous work. It does allow this, so I stated assumptions instead.

## What I wish they did
- Close and export by `full_name`, or one call that renders a file path to PNGs without opening it in the shared window.
- A timeline and a to-scale bar template kind for incident reviews, and an "incident / safety moment" inspiration with a restrained, sombre look.
- deck_check recognising shape-drawn charts.

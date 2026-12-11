# Proposed identity changes (for Boss to accept or reject on the board)

deckspec 0.7 contradicts three lines of the current SOUL and CRAFT. These are the proposed replacements, with the evidence behind each. Nothing on the board has been changed.

## SOUL: "Inspire, never dictate. A sample ... is never a template to copy."
**Proposed:** *Teach, then let the agent make it its own.* Every Inspiration explains each of its choices as a reason the agent can reuse, and ships a template built by the builders' own rules as a starting point the agent adapts, never a form to fill.
**Why:** in field tests L2 to L8 every agent started from a template and every deck still had its own argument, words and figures; the first L1 run, with no template, never called deckspec at all. The lessons keep the judgment that "inspire" protected.

## SOUL: "Trust the agent. deckspec feeds it, with no gates, scores or measurements."
**Proposed:** *Help the agent see its work, never gate it.* `deck_render` and `deck_check` show what was made (the slides as images, the titles alone, figures missing from the source); they never block, score or approve.
**Why:** every test agent asked for a way to look at its slides and to trace its figures; with them, L2 to L8 shipped with no invented numbers.

## CRAFT: "Inspiration ↔ specification: leans all the way to inspiration. Character and reasons, never sizes."
**Proposed:** leans to inspiration, with sizes given only as part of a reason (the type scale in points and pixels sits beside why the scale works).
**Why:** L4's agent built at twice the intended size because it read pixel values as points; stating the scale in both units fixed it.

## CRAFT: "Every sample is original and fictional: no real brands, no external URLs, no scraped work."
**Proposed:** add: *real photographs only when public domain or openly licensed, credited on the slide* (Expedition uses NOAA and USGS public-domain photos).

---
name: deckspec
description: Curated deck inspiration through the deckspec tools, alongside a slide builder such as /slides or /pptx. Use when making a presentation, pitch or keynote, restyling a deck, looking for slide design inspiration, or saving a deck as inspiration.
---

# deckspec

deckspec is a curated library of excellent sample decks, called Inspirations, behind a search engine. You reach it only through the deckspec tools; there are no files to read. The builder (`/slides`, `/pptx`) makes the slides by its own rules. An Inspiration is never a template: take its spirit and make a deck of your own.

**Saving a deck as inspiration** instead? Confirm the deck is the user's own, render its slides to PNG with the builder, then call `inspiration_save`.

## 1. Storyline

Work inside the user's builder. Read all of the user's material, then plan one slide per claim: an **action title** (the claim the slide proves) and the **evidence** the audience will see. `deckspec_guide` with `storyline`, `titles` or `evidence` helps. Figures come only from the material; write missing ones as `[placeholders]`.

Show the user the action titles alone, in order, and ask once: does this argument land? If they asked you to go ahead without them, state your assumptions in one line.

**Done when** the titles read alone make the whole argument and the user has approved them or waived review.

## 2. Inspiration

Call `inspiration_search` with the deck described in plain words: what it is for, who sees it, how it is seen, how it should feel. Show the best fit and the contrast with their thumbnails and one line each on why. Take the best fit if the user has no preference.

Call `inspiration_get` on the chosen one and study its character: temperament, restraint, where it spends emphasis.

**Done when** an Inspiration is chosen and you can say in a sentence what this deck takes from it.

## 3. Build

Build every slide in the builder from the storyline, in the spirit of the Inspiration, with the passes of the `principles` skill (its direction comes from the Inspiration). Write each slide's notes in its **speaker notes**: the talk track first, then `Evidence: … · Source: …` (`deckspec_guide` `speaker-notes`).

**Done when** every slide exists, says its claim, and carries its speaker notes.

## 4. Review

Review with the `principles` skill's review: render, then squint, glance, grayscale, swap and tells, on every slide. Also check that each slide proves its title and that the deck reads as its own, not a copy of the Inspiration. Fix, re-render, and report one line per changed slide.

**Done when** every slide has been checked and every fix re-rendered.

---
name: deckspec
description: Curated, editable deck templates and design lessons through the deckspec tools, for any slide builder (/slides, /pptx, python-pptx, HTML). Use before building any presentation, pitch, keynote, training or report deck (also in the user's own brand: templates re-skin to it), when restyling a deck, looking for slide design ideas, or saving a deck as inspiration.
---

# deckspec

deckspec is a curated library of excellent sample decks, called Inspirations, behind a search engine. You reach it only through the deckspec tools. Each Inspiration teaches: why its layout, type and colour work, slide by slide. Each also ships templates, an editable `.pptx` for `/pptx` and a project folder for `/slides`, built by those builders' own rules. The builder makes the slides by its own rules; the storyline, words and numbers are always the user's.

**Saving a deck as inspiration** instead? Confirm the deck is the user's own, then call `inspiration_save` with the deck itself (a .pptx, /slides project or .html): deckspec renders it and keeps it as a template for the team.

## 1. Storyline

Work inside the user's builder. Read all of the user's material and decide how the deck argues (`deckspec_guide arguments`: pyramid, narrative, instructional, showcase or briefing). **Digest** it for this audience: choose what they need, turn comparisons into charts, scale into analogies, sequences into timelines, and **every claim into a picture**, abstract ones too: a thing into a photo or drawing, a mechanism into one case of it happening, a process into a diagram that builds, a choice into two amounts, a cause into a path that bends where the story does. Words that describe a shape make every listener draw it in their head, each differently; draw it once for all of them, and draw it large: the picture that proves the claim owns its slide. Then plan one slide per claim: an **action title** (the claim the slide proves) and its **picture**: one line saying what fills the slide (`deckspec_guide evidence`, "Find the picture"). `deckspec_guide` with `storyline`, `titles` or `evidence` helps. Figures come only from the material; write missing ones as `[placeholders]`.

Show the user the action titles alone, in order, and ask once: does this argument land? If they asked you to go ahead without them, state your assumptions in one line.

**Done when** every title has its picture line, the titles read alone make the whole argument and the user has approved them or waived review.

## 2. Inspiration

If the user names an Inspiration ("use Civic"), go straight to `inspiration_get` with that name. Otherwise call `inspiration_search` with the deck described in plain words: what it is for, who sees it, how it is seen, how it should feel, and the shape of its main evidence (parts of one whole, a flow from here to there, a ranking that changed, two groups compared, people out of a hundred, how often, one long trend, a process, or none). Show the best fit and the contrast with their thumbnails and one line each on why. Take the best fit if the user has no preference.

Call `inspiration_get` on the chosen one: read its design lessons and look at its four featured slides.

**Done when** an Inspiration is chosen and you can say in a sentence what this deck takes from it.

## 3. Build

Start from the template when the builder takes one: `template_copy` with format `pptx` for `/pptx` or `slides` for `/slides` (with the user's brand guide, pass its colours and fonts as `brand` and the copy comes out re-skinned), then adapt the copy by the builder's template steps. Keep its theme and the slide kinds your storyline needs; delete the rest; replace every word, figure, chart datum and note with the user's. Without a template, build in its spirit. Where a real photo or logo helps the point, `image_search` then `image_save`, and credit it on the slide or in its notes. Either way use the passes of the `principles` skill (its direction comes from the Inspiration). Write each slide's notes in its **speaker notes**: the talk track first, then `Evidence: … · Source: …` (`deckspec_guide` `speaker-notes`).

**Done when** every slide exists, says its claim, and carries its speaker notes.

## 4. Review

Render every slide (`deck_render` for `/slides` or HTML; ppt-mcp's `ppt_export_images` for a .pptx) and look at each image (`deckspec_guide review`; the `principles` skill's squint, glance, grayscale, swap and tells). Then `deck_check` the deck with the source file: the titles alone must make the argument, every slide needs notes, every flagged figure must be one you can defend, and a .pptx has no text on text, off its panel or too faint to see (`deck_check` measures it in PowerPoint). Fix, re-render, check again, and report one line per changed slide.

**Done when** every slide has been checked, every fix re-rendered, and the last `deck_check` lists no layout fault you did not intend.

# Feedback on the tools used for this deck

Used: deckspec (guide, search, template, images, deck_check), ppt-mcp (animations, edits, renders, layout check), the pptx skill, and python-pptx.

## What helped
- **Long Haul's lessons.** "Draw the curve only from yearly figures you can list" stopped me inventing a rise-and-fall curve: the article has no yearly series. "Draw limits and pauses at one scale" led to the 5-year-versus-40-year bars.
- **image_search and image_save.** Licences and credit lines came ready. The Storck and Turner pictures carry the deck.
- **ppt_check_layout and deck_check.** They found a label collision, low-contrast credit text and missing alt text. The figure tracing against article.md was quick reassurance.
- **ppt_run_steps.** Some 40 animations in one call, and the failure message said exactly where to resume.

## What confused me or cost time
- **Animation duration was silently dropped for wipes.** I passed 1.2 to 3.0 s to ppt_add_animation with a direction; every call returned success, and the wipes were saved at 0.5 s. I only saw it by listing the animations. Probably setting the direction resets the duration. The tool should set duration last, or return the values actually stored.
- **Brand recolouring of the template was half done.** It reported muted, accent, data and surface as "not separable ... set by hand", and the text/background slots did not map as I expected (lt1 was the ground). I rewrote the theme XML myself.
- **The template gave little beyond its theme.** Its drawings are a fictional ferry curve saved as pictures, so with no data series I kept only the Title Only layout and palette slots.
- **Image search is narrow.** "19th century whaling scene painting sperm whale boat", "sperm whale hunting painting" and "whaling factory ship Antarctic historical photograph" returned nothing; "whalers engraving" worked. It could relax a long query by itself. No factory-ship photo turned up. Titles also carry Wikidata junk ("label QS:Len,...") into the credit lines.
- **PowerPoint autofit** shrank one long title to 32 pt without a message at build time; the whole-deck check caught it.
- **The pptx skill is written for pptxgenjs and LibreOffice.** On this Windows machine with PowerPoint available, most of its rendering advice did not apply, and its safe-font list conflicts with the template's Bahnschrift.
- **deck_check** asked for a picture on slides 3 and 6, which are diagrams drawn from shapes. It also flagged my latitude labels and century labels as untraced figures.

## What I wished for
- A map primitive: a coastline shape for a region, so the Basque slide could be a real map and not points on latitude lines.
- Animation by shape list with one duration and trigger, instead of one call per shape.
- A preview of builds (one image per click) to check motion without running the slide show. I checked the order and timing from the animation list only; I never watched it play.

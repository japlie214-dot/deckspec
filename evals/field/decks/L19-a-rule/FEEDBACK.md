# Feedback on the tools used for this deck

## What I used
- **deckspec plugin, Civic inspiration** (`inspiration_get`, `template_copy` to pptx). The main help. The Civic template gave a finished decision-paper look, native shapes and a native chart, and its slide kinds (rule, route, before/after, gains and gives up, concerns, numbered decision) matched the user's four asks closely.
- **deckspec_guide (workflow)**, **deck_check**. `deck_check` was useful: it listed titles alone, flagged slides over the word budget, and flagged figures not in the source. Its flagged "100"s were all real (a 100 µm axis, an index base of 100, "over a hundred times" in the article), so the check did its job. Its "no picture on slides 1, 2, 3, 5, 6, 7" message is fair, but the template's own layouts for gains, concerns and decisions are text-led, so I kept them.
- **deckspec_guide's "review" topic** was not loaded. I should have read it before the visual pass.
- **python-pptx** (1.0.2, installed) did the real editing: text, page numbers, deleting and reordering slides, chart data. Reliable once I knew the shape IDs.
- **ppt-mcp (deckspec powerpoint server)**: `ppt_open_presentation` + `ppt_export_images` gave me PNGs to look at. I did not use its layout checker (`ppt_check_layout`), which the server's instructions ask for after each slide. That was a gap.
- **Read** on the exported PNGs, for the visual review.

## What helped
- Naming the inspiration directly ("use Civic") skipped the search step.
- Template shape IDs printed with positions and text made the edit plan quick.
- The renders caught real problems the word-level check could not see.

## What confused me or cost time
- **`deck_render` refuses .pptx** ("renders /slides projects and HTML decks"), and the error sends you to ppt-mcp. The `deckspec_guide` text says "deck_render for /slides or HTML, ppt-mcp for a .pptx", so it's documented, but I tried it first because the plugin's own tool list looked like the default.
- **Two MCP servers, one PowerPoint job.** The deckspec `ppt_*` tools and python-pptx both edit a .pptx. The ppt server only works when it can run PowerPoint and must hold a file, so I had to close it before rebuilding with python-pptx, then reopen it to render. Each rebuild cost a close-rebuild-open-export cycle.
- **Template text boxes do not wrap.** Long replacement text ran off the right edge on two slides. Nothing in the template warned about this; I found it in the renders.
- **Chart labels were typed text, not values.** Replacing chart data did not update the "22" and "15" labels, and the value axis was fixed near 30, so the bars were wrong until I changed both. The chart data itself was right, which made the mismatch easy to miss.
- **Template slide count.** The Civic template has 10 slides; the user asked for 7. Removing slides by dropping relationships works, but the guide only says "delete the rest" and does not mention orphaned image parts.
- **Civic's fictional content.** Every label, figure and photo is for "Hollin", so I replaced all of them. That means the "keep the look" advice is really "rebuild the content", which is most of the work.

## Where the template fit poorly
- The source is about a policy, not a street or a site. The Civic drawings (cross-section, timeline, route) suit a physical proposal. I used a schematic timeline for "where it was tried" and a thickness scale for the rule. Both work, but the rule slide's two photos (bus and car) had no equivalent, so I deleted them and used type instead.
- No photo was appropriate for plastic bags, so I dropped the template's "real example" slide rather than search for and credit a photo.

## What I wish the tools did
- A single render path for a .pptx from the deckspec side (or `deck_render` accepting .pptx), so the review step does not need a second server.
- `deck_check` reporting text overflow, not just word counts. Wrapping problems were the most visible defects and it did not flag them.
- A note in the template (or the guide) that text boxes are no-wrap, and that chart data labels can be typed text.
- A way to reduce a template to N slides that also cleans up the image parts.
- Clearer guidance for policy decks where the subject has no physical picture: which Civic slide kinds to keep and what to draw instead.

## Caveats on the deliverable
- The **recommendation** (a 10p charge on all single-use carrier bags, ring-fenced, with a 12-month review) is my reading of the article, not something the article or the user stated. The article reports that charges and bans give similar reductions, charges add revenue and keep consumer choice, and full bans beat partial ones. The user should confirm it or change it.
- The **town's own figures** are not in the source. The notes say so; the council should add local bag counts before the vote.
- The **10p** rate is England's, from May 2021. The 50-micron line is the article's definition of lightweight bags.
- **Slides 5 to 7 are text-led**, following Civic's gains, concerns and decision layouts. A reviewer checking for pictures will see that.
- The rendered PNGs are in `work\render\`. I did not run `ppt_check_layout`, so the layout check is visual only.

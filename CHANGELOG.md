# Changelog

## 0.11.0 — one moment, well spent

Three Inspirations from a study of how good interface design avoids the default look: personality comes from radius, colour and type, and a page gets one standout moment, not ten.

- **Spotlight** (motion): a product's working states on a dark stage. Every part keeps its place; the one discussed is lit and the rest dim on one click. Parts are redrawn at working size, not screenshotted.
- **Tickover** (motion): each headline figure starts as last year's and rolls over on one click. Only the digits that changed move, so a small change looks small. A still summary follows for the minutes.
- **Trace**: what an AI agent did, for the people who must trust it. The brief verbatim, the run as a log with sources and timings drawn to scale, the human approval in the deck's one warm colour, and the mistake as a diff.

## 0.10.1 — a mark of its own

- A logo: a lowercase d built as a picture frame, with one slide hanging in it. It is in the web app's header and browser tab, at the top of the README, and in `plugin.json` as the plugin's icon.

## 0.10.0 — the shape of the evidence

- Seven new Inspirations, each built around a way of showing data the library lacked: **Brickwork** (a histogram laid from named years), **Allotment** (shares drawn to scale as fields), **Confluence** (ribbons that split, join and leak), **Relay** (a ranking that changes hands, in motion), **Hundred** (the population as a hundred people), **Counterpart** (two groups back to back on one spine) and **Long Haul** (one long curve, era by era, in motion). Twenty-six in all. Original and fictional, made after studying how data storytellers work.
- `deck_check` measures a .pptx in PowerPoint, through the bundled ppt-mcp, and lists text that runs into other text, off its panel or off the slide, and words too faint to see, each with a fix. It works on a copy, leaves design choices alone, and says so when PowerPoint is not there.
- `inspiration_search` asks for the shape of the main evidence (parts of a whole, a flow, a ranking, two groups, people out of a hundred, how often, a long trend), and a whole phrase that matches a tag counts for more.
- `deck_check` counts a crowd, a wall of bricks or a grid of dots as a drawing.
- `template_copy` says that anything drawn to scale takes its sizes from the source; an "illustrative" curve is read as data.
- PowerPoint templates: words travel with a shape that moves up; Civic's photo slide no longer runs its title into its text; Granary's pale numbers are darker and its large one fits.
- Field tests: L21 (colour blindness), L22 (where plastic goes) and L23 (the story of whaling).

## 0.9.7 — yours, not the template's

- `deck_check` names pictures a finished deck still carries from a deckspec template ("slide 6: A parked car (Civic)"), in PowerPoint and `/slides`, and says when to keep, redraw or delete them.
- **Civic**'s rule slide: labels wrap when they get longer.
- Field tests: L18 passes with every template shape redrawn; L20 again.

## 0.9.6 — nothing on top of anything

- PowerPoint templates: Field Guide's quiz answers sit under their letters, Expedition's captions under their headings, and Chartroom's recommendations have their numbers again. A test looks for overlapping texts in every template.
- Five content slides set at caption size now fill their slide: Lab Notes' limits, Chartroom's close, Ledger's asks, Field Guide's question and answer.
- **Civic** teaches that both halves of gains and gives up describe the option you recommend, never the one you turned down.

## 0.9.5 — Civic fills its slides

- **Civic**'s text-led slides (the ask, gains and gives up, concerns, decision) fill the page at a size a committee can read. Gains and losses are two equal halves, one large number each.
- `deck_check` says it checks numbers, not claims, and what to match in the source: the period, the place, the group, the option.
- PowerPoint templates: text over two lines keeps its place beside a number, and a page number typed over the live one keeps its size.
- Field tests: L19 again, and L20 (ending the clock change).

## 0.9.4 — is PowerPoint ready?

- The web app's Status page, and `deckspec_guide` topic `status`, say whether the bundled ppt-mcp works on this computer, or what is missing: uv, the package, PowerPoint, or a supported system. The check never downloads anything and never opens PowerPoint.

## 0.9.3 — longer words, moved slides

- In every PowerPoint template, one-line text with room in its column wraps inside it when an agent makes it longer; it used to run over its neighbour or off the slide.
- Plain page numbers are live, so they stay right when slides are deleted or moved.

## 0.9.2 — templates that behave when adapted

- **Civic** pictures a decision about a rule (a charge, a ban, a permit), where nothing is built: the day as a band to scale, and what a bus and a car each pay.
- A slide added to any PowerPoint template starts with a title placed and styled like the deck's own; it used to come out centred.
- Bar chart labels in the PowerPoint templates show the chart's own values, so they follow changed data. `template_copy` says which settings to check: the axis maximum, and one-line text boxes.
- Agents are told to redraw the template's own subject for theirs, shapes behind the slides included.
- `deck_check` counts bars drawn from rectangles as a chart. Editorial Ink's bars fill their slide.
- Field tests L17 to L19, and a better L12, with their decks.

## 0.9.1 — nothing dry, nothing distracting

- **Granary** has a background of its own: the mark's half-sun in faint, semi-transparent orange, large, cropped, clear of the charts and moving from slide to slide. Its sustainability timeline is bold, and its section title no longer wraps into the subtitle in PowerPoint.
- The principles gain a recipe for background decoration (one shape from the subject, large and cropped, in the emptiest quarter, barely there, moving through the deck), and say that no formula backs it. Checks do not count faint tints as a slide's visual.
- "use Civic" works: agents open a named Inspiration directly with `inspiration_get`, by id or name, and a search that names one returns it first.
- Deleting an Inspiration's folder takes its description out of memb as well.

## 0.9.0 — motion, and the words get through

- **The advice now reaches the agent.** Claude Code shows an agent only the structured data and images of a reply that carries both, so deckspec's words (search advice, teaching notes, what to keep and replace, what the checks found) were dropped in every field test so far. Replies are now words and images; the data rides in `_meta` for the web app.
- New Inspiration **Curtain**, motion with a start and an end: steps pile up, eight fall and uncover what replaced them, a bar shrinks to its new value, people walk across a floor plan, and the ask holds still.
- New Inspiration **Pulse**, motion that loops, for unattended screens and things that never stop: hearts at their true rates, flows at their true ratio, hands pressing at the rate to copy, a 30-second bar that is a timer.
- The template builder writes a slide's own CSS motion as native PowerPoint animation: entrances, exits, journeys and endless loops, with their stagger and tempo.
- "Find the picture" (`deckspec_guide evidence`): every title gets a line saying what fills its slide, abstract claims too. Fourteen Inspirations had their timid slides redrawn so the picture or the number owns the slide.
- `template_copy` shows four slides of what it copied. `deck_render` names slides where nothing is large. `deck_check` puts slides without a picture first.
- Bar charts in PowerPoint keep room past the longest bar for its value.

## 0.8.4 — Civic

- New built-in Inspiration **Civic**, the public decision briefing: the change drawn to scale as a street cross-section (today above, proposed below, built on click, native PowerPoint shapes), a schematic route map, one before-and-after chart, a real built example photo, gains and gives up side by side, concerns with answers, and the resolution. Built to wear the organisation's brand through `template_copy` with `brand`. Field test L5 (a council briefing) found no Inspiration that showed the physical thing being decided.

## 0.8.3 — templates in your brand

- `template_copy` takes the user's brand (heading and body fonts; background, text, muted, rule, accent, data, surface and dark colours) and returns the template re-skinned: a .pptx gets its theme rewritten, a /slides project a brand :root block. Roles the brand leaves out keep the template's colours; the reply says what changed and what has to be set by hand. Field test L5 showed Haiku and Sonnet skipping deckspec's templates whenever a brand guide was given.

## 0.8.2

- The search reply tells an agent that stops there to open the chosen Inspiration even under a user brand, and to draw, diagram or photograph anything the audience could see (field test L5 re-run).
- `deck_check` names slides with words only (no picture, drawing or chart).

## 0.8.1 — Lightbox: pictures that build

- New built-in Inspiration **Lightbox**, the visual-first explainer: labels on a close-up photo instead of a list, a process drawn and built one step at a time, a cutaway where no photo can show the inside, one chart for the one number that changes, a face for the discovery, scale in kitchen units, a recap made of the pictures already seen. Public-domain photos, original drawings.
- Builds are real animation in both templates: `data-build="n"` fades a step in on load in /slides and on click n in PowerPoint (native entrance animations, converted by the template builder).
- Every still deckspec renders shows the finished slide, never a frame mid-animation.
- The skill, workflow, principles and review say: anything the audience could see becomes a picture.

## 0.8.0 — ppt-mcp bundled, duplicates pruned

- ppt-mcp (ykuwai/ppt-mcp, MIT) is bundled: installing deckspec adds live PowerPoint tools in catalog mode (`uvx ppt-mcp`; Windows or macOS with PowerPoint).
- `chart_draw` removed: native charts come from ppt-mcp or the builder, and /slides draws its own.
- `deck_render` renders /slides projects and HTML decks; for a .pptx it points to ppt-mcp's `ppt_export_images`.
- Field-test decks are browsable in `evals/field/decks`.

## 0.7.0 — Inspirations that teach, with templates
- New built-in Inspiration **Expedition**: the photo essay; teaches full-bleed photos with scrims only under the type, splits instead of boxed photos, photo sequences for a method, a quiet data slide as the turn, and credits on every photo. Public-domain NOAA and USGS photographs.
- PPTX converter: photos go in as their own files cropped like object-fit (a 27 MB template became 1.1 MB), CSS gradient scrims become native gradient fills, and titles keep their stacking order.
- New built-in Inspiration **Atlas**: the science explainer for a curious public; teaches scale analogy, the annotated cutaway, the cycle diagram, chart titles that say how to read the chart, and showing what is not yet known.
- Every built-in Inspiration is now a **teacher with a template**: `inspiration.md` (what it believes, design lessons, how to adapt it), a lesson for every slide, four featured slides, a theme, and templates built by the builders' own rules: an editable `template.pptx` (theme colours and fonts, title placeholders, native line, bar, column and waterfall charts with their data, speaker notes), a `/slides` project and `template.html`. Metric-twin fonts keep PowerPoint's line breaks the same as the browser's.
- `inspiration_get` returns the full teaching text, the four featured slides with why each works, each look's fonts in PowerPoint and on the web, and the template paths. New `template_copy` puts a template in the user's project (never outside it, never overwriting).
- `inspiration_search` shows each fit's look (fonts, accent, ground), argument and templates.
- New `image_search` and `image_save`: free-to-use photos and logos from Wikimedia Commons and Openverse, with licence, credit line and thumbnails; saving records the credit in `CREDITS.md`.
- New `chart_draw`: values in, a /slides chart out, drawn to scale with labels as text and the data kept for PowerPoint conversion.
- `deck_check` also names pictures used on more than one slide and counts the words each slide shows, with an optional word budget (tickets T002 and T003, both passed kb-qa).
- New `deck_render` (every slide as an image: PowerPoint or LibreOffice for .pptx, a headless browser for `/slides` and HTML) and `deck_check` (the titles alone, missing notes, and every figure on the slides traced to the source).
- New guide topics `arguments` (pyramid, narrative, instructional, showcase, briefing; each Inspiration names its own) and `review` (fix always, fix when clearly bad, never touch), adapted from ppt-master (MIT). The workflow ends in render and check.
- Server instructions and skill description lead with why to start with deckspec; field tests showed agents skipped it otherwise.
- Field tests (`evals/field`): eight levels where a fresh Haiku agent builds a deck from a real Wikipedia article, judged on truth, digestion, design and process (`evals/field/RUBRIC.md`).
- Maintainer tooling: `scripts/build-templates.mjs` (HTML to editable PPTX through headless Chrome and python-pptx), `check-templates.ps1` (PowerPoint renders scored against the HTML), `author-inspiration.mjs`, `migrate-to-slides.mjs`. `render-thumbs.ps1` and `specimens/` are gone; `character.md` became `inspiration.md`.
- New built-in Inspiration **Granary**: the house style of a large integrated food company: warm, sure-footed, grounded; a drawn sunrise over fields and a mill, a logo (a half-sun over furrows) that becomes the cover scene and the dividers and appears nowhere else, one orange per slide, a quieter technical register. Original and fictional (Kalimaya Agro), safe to publish.
- New skill **`principles`** (`/deckspec:principles`): a design lead's reasoning for slides. It sets a direction first (moment, character, moments, signature), then works through passes in order (argument, space, color, words, type, evidence, images), then reviews with squint, glance, grayscale and swap checks and the tells. Drawn from power-design (MIT), re-expressed as reasons without measurements, and from unslop (CC BY 4.0). It fires on its own for designing, critiquing or fixing slides.
- deckspec's principles and tells now live in that skill, so there's one source; `deckspec_guide` topics `principles` and `tells` serve them from there.

## 0.6.0 — Search engine
- deckspec is an **MCP server** (`server/deckspec.mjs`, Node 22.5+, no dependencies), started by the plugin's `.mcp.json`. Four tools: `inspiration_search`, `inspiration_get`, `inspiration_save`, `deckspec_guide`. Claude reads short text and images; the web app reads the same reply as structured data.
- Samples are **Inspirations**, each with free tags in plain words and a density in `inspiration.json`. No controlled vocabulary.
- Inspirations ship as **images only** (slide PNGs, thumbnail, character note, tags). The HTML sources of the built-in ones moved to `specimens/`, outside the shipped library.
- `inspiration_search` takes one thing: the deck described in plain words. SQLite FTS5 ranks by keywords; with memb installed, its vector search over deckspec's own `deckspec` pocket ranks by meaning and carries most of the weight. Best fit plus a contrast of another density, with reasons. No phrase parser or synonym list to maintain.
- Claude only ever calls deckspec; deckspec operates memb. Past choices are not recorded: ranking comes only from the request and the library.
- Per-slide notes go into **speaker notes**; `deck/storyline.md` and `deck/brief.md` are no longer written.
- The **web app** is an MCP client served by the server at `http://127.0.0.1:47291`; "View as agent" shows the real tool calls.
- Per-slide images rendered for every Inspiration. Removed `index.md`, `brief.md`, `save-inspiration.md`, `brand-template.md`, `build-app.py`, `app/data.js`. Scope is local Claude Code and Cowork.

## 0.5.0 — Browser app
- `app/`: a static browser app for going through deckspec like the agent. It covers plan a deck (your deck, storyline, recommend, inspiration, hand-off), a library with looks, palettes, slide kinds and your own library, side-by-side compare, a full-size slide viewer, storylines and principles.
- "View as agent" on every screen shows the exact skill files Claude reads at that point, with token estimates (human-agent parity from the original draft).
- Hand-off writes `deck/storyline.md`, `deck/brief.md` and a prompt for Claude to copy or download.
- `scripts/build-app.py` builds `app/data.js` from the skill. It replaces `gallery.html` and `scripts/build-gallery.py`.

## 0.4.0 — Marketplace
- The repository is its own plugin marketplace: `claude plugin marketplace add japlie214-dot/deckspec`, then `claude plugin install deckspec@deckspec-plugins`.
- README with install, use, the library at a glance and developer commands.

## 0.3.0 — Your inspiration
- Project libraries in `.deckspec/library/`, browsed alongside the built-in library; recommendations say which library a sample comes from.
- "Save this as inspiration": capture a deck the user owns as a sample (`references/save-inspiration.md`).
- Brand files live in the project library as `brands/<name>.md`.
- Evals for team-library recommendations and save-as-inspiration.

## 0.2.0 — Breadth
- Seven new looks: Signal Pitch, Ledger, Chartroom, Field Guide, Town Hall, Lab Notes, Gallery Mono (twelve in all).
- Curation standard (`references/curation.md`).
- `gallery.html` for browsing the library, built by `scripts/build-gallery.py`; `scripts/check-library.py` for library housekeeping.

## 0.1.0 — Library
- deckspec re-centred as an inspiration source: the `deckspec` skill browses a tagged library (`library/index.md`), recommends a best fit and a contrast with thumbnails and reasons, and draws inspiration from the chosen sample.
- Five looks (Consulting Slate, Editorial Ink, Swiss Grid, Obsidian Keynote, Warm Studio) and three sample storylines in the library.
- References: principles, review tells, creative brief, storyline template, title rewrites, evidence guide, brand template. deckspec never restates or overrides a builder's mechanics.
- Plugin manifest and marketplace (`deckspec-plugins`); eval suite.

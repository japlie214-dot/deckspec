# `deckspec` — Project Identity, Technical Spec & Implementation Plan (v0.1)

## 0. Project Identity (Canonical — `kanbanBoard` / `kb-doc` Compatible)

| Field | Value |
| :--- | :--- |
| **Canonical Name** | `deckspec` |
| **Repository** | `https://github.com/japlie214-dot/deckspec` |
| **Version Scheme** | `V0.1.0` (`1 Git Repo = 1 Project = 1 Doc = 1 Main Version`) |
| **Category** | Local-first Claude Plugin + MCP Bridge + Human-Agent Parity Web App |
| **Target Hosts** | Claude Desktop (Slides Artifacts), Claude Code |
| **Primary Platform** | Windows 11 (live Microsoft PowerPoint COM automation via `ykuwai/ppt-mcp`); macOS secondary |
| **One-Line Identity** | An additive design-direction, storylining, and live PowerPoint visual-healing layer built strictly on top of Claude's `/slides` workflow. |

### Core Philosophy
*Google Maps, not turn-by-turn roads.* `deckspec` defines the destination (clear SCQA argument, best-fit visual, distinct brand identity, zero PowerPoint export defects) and the non-negotiable guardrails (numeric quality floor + explicit anti-slop ban-list), then leaves Claude free to choose the most compelling creative execution.

### Non-Negotiable Invariants
1. **Strictly Additive Over `/slides`:** Never replace Claude's native `/slides` authoring or native **Download → PowerPoint** export, and never contradict `anthropics/skills/pptx` or `/slides` directives.
2. **Message-First, Visual-Second:** Every slide must answer *"What is the message?"* (Action Title) and *"Is this the best chart/visual/graphic to prove it?"* before layout or styling begins.
3. **Human-Agent Parity:** One local backend serves both the MCP server and the Web UI from identical schemas. If a human finds a sample hard to discover, an MCP status unclear, or metadata incomplete in the UI, it is treated as a bug for the agent too.
4. **Image-Token Visual Verification:** PowerPoint inspection must return actual PowerPoint-rendered screenshots as MCP `ImageContent` (image tokens), never text-only XML dumps or LibreOffice font-substituted approximations.
5. **Single COM Owner:** At most one `ykuwai/ppt-mcp` subprocess owns live Microsoft PowerPoint COM calls at any time, shared cleanly between the Web UI and Claude's MCP session.
6. **Lean Token Footprint:** `SKILL.md` stays under 500 lines; MCP list/inspect responses are bounded/paginated; `ppt-mcp` stays in `catalog` mode (~700 tokens) on the agent-facing surface.

### Explicit Non-Goals
- **Not a replacement slide renderer:** Do not build a custom HTML-to-PPTX compiler when Claude Desktop's native export already preserves editable text, tables, backgrounds, and speaker notes.
- **Not a 157-tool context dump:** Never expose `ppt-mcp` in `full` mode directly to Claude.
- **Not a pixel-clone enforcer:** Target a **close visual twin** between HTML `/slides` and exported `.pptx` with **100% message fidelity**—never burn rounds chasing CSS drop-shadow or sub-pixel kerning parity.
- **Not a web UI `unslop` clone:** Drop responsive breakpoints, hover states, mobile tap targets, and web story-video tooling.
- **Separate from `deckAnim`:** `deckAnim` focuses on 2D SVG animation choreography and bidirectional IR compilation; `deckspec` owns storylining, curated Design Samples, Brand DNA, and live PowerPoint visual healing.

## 1. Grounded Compatibility with Anthropic's Official Skills

`deckspec` is designed to fit natively inside Anthropic's [`anthropics/skills`](https://github.com/anthropics/skills) ecosystem:

| Official Anthropic Skill / Feature | Verified Behavior / Convention | How `deckspec` Fits In (Zero Contradiction) |
| :--- | :--- | :--- |
| **Claude Slides (Native)** ([Claude Academy](https://academy.claude.com/tutorials/using-claude-design-for-presentations-and-slide-decks)) | Interactive HTML slide editor beside chat; native **Download → PowerPoint** (current or basic fonts) preserves editable text, tables, pictures, backgrounds, and speaker notes; flattens charts, icons, and shapes into pictures; strips transitions. | `/slides` stays the primary authoring & export path. `deckspec` runs *before* authoring (storyline + sample/brand) and *after* export (live `ppt-mcp` visual inspection + repair). |
| **`anthropics/skills/pptx`** ([GitHub](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2Fanthropics%2Fskills%2Fblob%2Fmain%2Fskills%2Fpptx%2FSKILL.md)) | Enforces safe Office fonts (`Arial`, `Calibri`, `Cambria`, `Times New Roman`, `Courier New`, `Bookman Old Style`, `Century Schoolbook`; avoid Aptos), no trailing periods on titles, no title drift across sibling slides, uniform chart labels, no accent lines under titles, no decorative edge stripes/bars, no unrequested cream/beige defaults, body ≥14pt / caption ≥10pt, and fresh-eyes visual QA. | Inherited as baseline hygiene. `deckspec` explicitly bridges HTML vs. PowerPoint scales (`1920×1080` CSS `24px` body ≈ `13.5–18pt` on `13.33×7.5"` PPTX; never drop below 14pt in PPTX) and upgrades visual QA from LibreOffice to live PowerPoint screenshots via `ppt-mcp`. |
| **`anthropics/skills/frontend-design`** ([GitHub](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md)) | Non-prescriptive creative direction (*"design lead at a studio... distinctive point of view... remove one accessory"*), self-critique via screenshots. | Adopted as the prompting voice for `skills/deckspec/SKILL.md`. |
| **`anthropics/skills/theme-factory` & `brand-guidelines`** ([GitHub](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2Fanthropics%2Fskills%2Fblob%2Fmain%2Fskills%2Ftheme-factory%2FSKILL.md)) | Curated color/font themes and brand token files applied across artifacts; progressive disclosure (`SKILL.md` <500 lines; only `name` + `description` preloaded). | `deckspec`'s `samples/`, `styles/`, and `brands/` follow the same lazy-loaded convention. |

> **Pre-v0.1 Verification Gate:** Diff `skills/deckspec/SKILL.md` line-by-line against your local Claude Desktop `/slides` `SKILL.md` once provided, confirming zero directive collisions.

## 2. External Repo Integration Matrix (Import vs. Subprocess vs. Clean-Room)

Everything that defines `deckspec`'s design judgment, storylining, rules, and UX is **clean-roomed and owned by us** (with required license attribution in `NOTICE`). Only the two heavy PowerPoint execution engines (`ykuwai/ppt-mcp` and optional `hugohe3/ppt-master`) remain upstream dependencies:

| External Source | License | Integration Strategy | Exact Technical Glue |
| :--- | :--- | :--- | :--- |
| [`ykuwai/ppt-mcp`](https://github.com/ykuwai/ppt-mcp) | MIT | **Managed Upstream Subprocess Dependency** (`ppt-mcp>=3.2.0,<4.0` in `pyproject.toml`, run via `uv run ppt-mcp` / `uvx ppt-mcp`). **Do NOT clean-room; do NOT fork.** | `deckspec-daemon` spawns a single `ppt-mcp` child process over stdio using the official Python `mcp` SDK (`ClientSession`). Internally, `deckspec-daemon` can call `ppt-mcp` tools directly; externally, `deckspec-mcp` exposes `ppt_describe`, `ppt_run`, and `ppt_run_steps` (catalog mode) plus `deck_inspect_slide` and `deck_crop_slide`. |
| [`hugohe3/ppt-master`](https://github.com/hugohe3/ppt-master) | MIT | **Optional External CLI Subprocess (Not Bundled).** | Configured optionally in `~/.deckspec/config.json` (`ppt_master_dir`). Invoked *only* when the user explicitly requests native editable DrawingML charts/tables (`--native-charts-and-tables`) or Slide Master inheritance beyond what Claude's native export produces. Zero core dependency. |
| [`ItsssssJack/power-design`](https://github.com/ItsssssJack/power-design) | MIT | **Clean-Roomed Reference Ruleset + Schema-Compatible Brand DNA.** No runtime dependency. | All 20 slide principles live in `skills/deckspec/references/power-design-20-rules.md` and `server/core/lint_rules.py`. `brands/_template.md` matches `power-design`'s `brands/*.md` format so any of its 72+ brand files can be dropped directly into `brands/`. Live URL extraction uses optional `FIRECRAWL_API_KEY` with a zero-key local fallback (`httpx` + `beautifulsoup4`). |
| [`likaku/Mck-ppt-design-skill`](https://github.com/likaku/Mck-ppt-design-skill) | Apache-2.0 | **Clean-Roomed Layout Taxonomy & Deterministic Gate Pattern.** Do NOT import `mck_ppt` (`python-pptx` drawing engine). | Reuse its message-to-layout taxonomy (`layouts/index.json`: Key Numbers, Charts, Frameworks, Comparison, Timeline, Narrative, Image Layouts) as lightweight HTML/visual guidance, plus its code-computed `passed: true/false` gate pattern (`storyline_gate.py`). |
| [`heydamir/unslop`](https://github.com/heydamir/unslop) | CC-BY-4.0 | **Adapted Slide Redline Ruleset (Clean-Roomed for 16:9).** Mandatory attribution. | Distilled into `skills/deckspec/references/unslop-slides.md` with CC-BY-4.0 credit to Damir Sokolovsky (`@heydamir`) and link back to `https://github.com/heydamir/unslop` in both `NOTICE` and the reference file. |
| [Dan Galletta — McKinsey 3-Step Framework](https://www.youtube.com/watch?v=CY1Y367KEko) | Methodology | **Clean-Roomed Storylining Reference & Validator.** | Codified in `skills/deckspec/references/storytelling-scqa.md` and validated by `server/core/storyline_gate.py` (SCQA arc, Dot-Dash action titles, horizontal/vertical flow, visual justification). |

### 2.1 Upstream Lifecycle & Safe Updater (`ykuwai/ppt-mcp` & `hugohe3/ppt-master`)

Because both upstream PowerPoint tools ship frequently, `deckspec` uses a **Check + 1-Click Safe Upgrade** model rather than silent mid-session auto-updates (which risk breaking COM tool contracts while a real presentation is open):

1. **Non-Blocking Version Check (Cached 24h in `~/.deckspec/update_cache.json`):**
   - **`ykuwai/ppt-mcp`:** Compares `importlib.metadata.version("ppt-mcp")` against PyPI (`https://pypi.org/pypi/ppt-mcp/json`), classifying updates as **safe** (patch/minor within `<4.0`) or **major/potentially breaking** (`>=4.0`).
   - **`hugohe3/ppt-master` (when configured):** Runs a read-only `git rev-parse HEAD` vs. `git ls-remote origin main` check inside `ppt_master_dir`.
   - Exposes status on `GET /api/updates` and renders an **"Update available"** badge in the Parity UI's Connector Health Console.
2. **1-Click Safe Upgrade with Contract Smoke Check & Rollback (`POST /api/updates/apply` & `deckspec update-deps` CLI):**
   - **`ykuwai/ppt-mcp`:** Acquires `deckspec-daemon`'s `asyncio.Lock` → gracefully stops the `ppt-mcp` child process → snapshots `uv.lock` to `~/.deckspec/backups/uv.lock.bak` → runs `uv sync --upgrade-package ppt-mcp` (respecting `<4.0` unless `--allow-major` is passed) → restarts `ppt-mcp` → runs an automatic **tool-contract smoke check** (`ppt_describe` verifies the required preview, `ppt_check_layout`, `ppt_check_typography`, and `ppt_activate_presentation` tools still exist with compatible signatures). If the smoke check fails, `deckspec` automatically restores `uv.lock.bak`, re-syncs, restarts the previous version, and reports the incompatibility.
   - **`hugohe3/ppt-master`:** Delegates directly to its official upstream updater (`python3 skills/ppt-master/scripts/update_repo.py` inside `ppt_master_dir`, which pulls latest and syncs `requirements.txt`).
3. **Optional Opt-In Minor Auto-Update:** `~/.deckspec/config.json` includes `"auto_update_minor": false` (off by default, toggleable in UI Config). When enabled, safe patch/minor updates run only during daemon startup—never mid-session—and remain guarded by the contract smoke check and automatic rollback.

## 3. Core Design Values & Claude Opus 5.5 Prompting Rules

### 3.1 Message-First & All 20 `power-design` Slide Principles
1. **SCQA + Dot-Dash First:** Draft the Situation → Complication → (Question) → Resolution arc and verify Horizontal Flow (action titles tell the full story) + Vertical Flow (each slide body proves its title) + Best-Visual Justification before designing slides.
2. **Brand DNA Engine:** Support live URL extraction, reusable local `brands/<name>.md` files, or Sample default Styles.
3. **All 20 Slide Design Principles (Quality Floor, Not Creative Handcuffs):**

| # | Principle | Target / Floor | Source |
| :-: | :--- | :--- | :--- |
| 1 | One idea per slide | 1 core message per frame | Reynolds; Duarte |
| 2 | Glanceability | Core takeaway clear in ≤3 seconds | Duarte; NN/g |
| 3 | Chunking | ≤7±2 visual chunks; ideal 3–5 | Miller; Cowan |
| 4 | Whitespace ratio | ≥40% open canvas | Refactoring UI; Reynolds |
| 5 | Edge safe-zone | ≥5% margin on all four sides | Broadcast title-safe |
| 6 | Modular type scale | Ratio 1.25–1.618 across levels | Tschichold; Bringhurst |
| 7 | Type size restraint | Maximum 4 distinct type sizes per slide | Refactoring UI |
| 8 | Legibility floor | HTML 1080p: body ≥24px, title ≥48px; PPTX: body ≥14pt, caption ≥10pt | Reynolds; Duarte; Anthropic `pptx` |
| 9 | Line-height | 1.4–1.6 body; 1.05–1.2 display | Butterick; Bringhurst |
| 10 | Measure | ≤60 characters per line | Bringhurst |
| 11 | Contrast | WCAG ≥4.5:1 body (aim 7:1 AAA) | WCAG 2.2 |
| 12 | Color proportion | 60% ground / 30% surface-structure / 10% accent | Itten; Refactoring UI |
| 13 | Accent restraint | One primary accent per slide | Tufte |
| 14 | Non-hue encoding | Never encode meaning by color alone (add labels/patterns/markers) | WCAG 1.4.1 |
| 15 | Spacing rhythm | 8pt grid (or consistent 0.3" / 0.5" in PPTX) | Material; Anthropic `pptx` |
| 16 | Grid alignment | Align all elements to one underlying grid | Müller-Brockmann |
| 17 | Proximity | Related ≤16px; unrelated ≥48px | Gestalt; Williams |
| 18 | Data-ink ratio | ≥80% ink devoted to data/message; kill chartjunk | Tufte |
| 19 | Reading hierarchy | F-pattern: action headline + key visual anchored top-left | NN/g |
| 20 | Mode lock | Pick **Tufte** (dense analytical) or **Reynolds** (sparse visual) and stay consistent | Tufte vs. Reynolds |

### 3.2 Slide-Adapted `unslop` + Opus 5.5 Anti-Slop Ban-List
`SKILL.md` avoids vague directives (*"make it look professional"*) because Claude Opus 5.5 swaps one default for another unless specific patterns are named. Instead, `SKILL.md` states the positive destination (*quiet chrome, richness in 1–2 content moments*) alongside an explicit, versioned ban-list:
- Do not use purple/indigo gradients or glowing dark-glass cards.
- Do not use emoji icons, emoji bullets, or `"New ✨"` badges.
- Do not use accent lines under titles, full-width decorative header/footer bars, or single-side accent stripes on cards.
- Do not use numbered `"01 / 02 / 03"` eyebrow labels, uppercase tracked pill badges, or italic accent words in headlines.
- Do not use uniform 3-card icon grids when a chart, table, or diagram proves the point better.
- Do not default to cream/beige backgrounds unless the chosen Design Sample or Brand DNA explicitly specifies warm archival paper.

### 3.3 Opus 5.5 Harness & Prompting Rules
- **No artificial thinking prompts:** Never write *"think carefully step-by-step"* or *"write your reasoning in the output"* (hurts latency and risks `reasoning_extraction` refusals). Use default `medium` effort.
- **Explore context first:** Read attached memos, spreadsheets, and notes before locking the SCQA storyline and selecting charts.
- **Intentional stops vs. autonomous loops:** Pause after the `/slides` HTML artifact is ready so the user can review and export `.pptx` in Claude Desktop. Once the `.pptx` is open in PowerPoint, run inspect → batch-fix (`ppt_run_steps`) → re-inspect across all defective slides autonomously (capped at 3 rounds) without stopping after each slide.
- **Lean vision tooling:** Because Opus 5.5 reads dense charts and screenshots accurately out of the box, pair full-slide PowerPoint `ImageContent` screenshots with a single **`deck_crop_slide`** tool (Anthropic's multimodal crop recipe) for dense charts/footnotes, plus an optional fresh-eyes visual-critic subagent pass.

## 4. System Architecture & Process Topology (The Glue)

### 4.1 Single-Brain Daemon + Thin MCP Proxy
To guarantee **Human-Agent Parity** AND **Single COM Ownership** on Windows, `deckspec` runs as one local daemon with two front doors:

```text
┌───────────────────────────┐        ┌──────────────────────────────┐
│  Claude Desktop / Code    │        │  Human Browser (Parity UI)   │
│  (stdio MCP client)       │        │  http://127.0.0.1:47291      │
└─────────────┬─────────────┘        └──────────────┬───────────────┘
              │ stdio                               │ HTTP / JSON + PNG
              ▼                                     ▼
┌───────────────────────────┐        ┌──────────────────────────────┐
│  deckspec-mcp (thin shim) │──HTTP──▶  deckspec-daemon (FastAPI)   │
│  - auto-starts daemon if  │        │  - Single source of truth    │
│    not running            │        │  - Sample & Recommender core │
│  - converts PNG paths to  │        │  - Brand DNA & Layout store  │
│    MCP ImageContent       │        │  - Pillow Crop Cache         │
└───────────────────────────┘        │  - Safe Updater & Rollback   │
                                     │  - Async COM Lock (1 queue)  │
                                     └──────────────┬───────────────┘
                                                    │ stdio MCP ClientSession
                                                    ▼
                                     ┌──────────────────────────────┐
                                     │  ykuwai/ppt-mcp (1 child)    │
                                     │  PPT_TOOL_MODE=full internal │
                                     └──────────────┬───────────────┘
                                                    │ Windows COM (pywin32)
                                                    ▼
                                     ┌──────────────────────────────┐
                                     │  Live Microsoft PowerPoint   │
                                     └──────────────────────────────┘
```

### 4.2 Windows Lifecycle & Lockfile Protocol
1. **Daemon Discovery (`~/.deckspec/daemon.json`):** Stores `{ "pid": int, "port": 47291, "token": "<random-32-hex>", "started_at": "<iso8601>", "ppt_mcp_version": "3.2.0" }`.
2. **Auto-Bootstrap:**
   - When Claude launches `deckspec-mcp` (via `.mcp.json`), the shim checks `~/.deckspec/daemon.json` and hits `GET /api/health`.
   - If no live daemon responds, the shim spawns `deckspec-daemon` detached (`CREATE_NEW_PROCESS_GROUP` on Windows), waits up to 5s for `/api/health`, and connects.
   - Running `deckspec ui` from a terminal opens `http://127.0.0.1:47291` against the **exact same running daemon** (or starts it if absent).
3. **Serialized PowerPoint Queue:** `deckspec-daemon` wraps all `ppt-mcp` RPC calls behind a single `asyncio.Lock` so a human clicking "Test Screenshot" or "Upgrade `ppt-mcp`" in the Web UI can never collide with Claude executing `ppt_run_steps` on Windows COM.
4. **Idle & Clean Shutdown:** `ppt-mcp` only launches PowerPoint on demand and never quits a PowerPoint instance the user opened themselves (native `ykuwai/ppt-mcp` behavior). Modal-dialog auto-dismiss (`PPT_AUTO_DISMISS_DIALOG`) defaults to `false` for human safety and is toggleable in UI Config.

## 5. Exact Data Schemas & MCP Tool Contracts

### 5.1 Agent-Facing MCP Tool Surface (9 Tools Total, ~1.5k Tokens)

| Tool | Purpose | Output Shape |
| :--- | :--- | :--- |
| `samples_recommend` | Deterministic Canva-style recommender (Tier 1) with recency decay | Top 2 candidates (`#1 Best Fit`, `#2 Contrast`) + **2-up contact sheet `ImageContent`** + score breakdown |
| `samples_get` | Lazy-load full Design DNA for 1 chosen sample (Tier 2), with optional `shuffle` | Full `style.json`, CSS variables, Office font map, `ppt_set_theme_colors` preset, 2–3 canonical HTML fragments |
| `layouts_lookup` | Message-to-visual layout guidance (Tier 3, paginated) | Matching layout patterns from `layouts/index.json` (e.g., `bridge` → Waterfall, `priority` → 2×2 Matrix) |
| `brand_resolve` | Load local `brands/<name>.md` or extract Brand DNA from a URL | Structured Brand DNA tokens + voice + source URL |
| `storyline_validate` | Deterministic pre-slide check on SCQA + Dot-Dash + visual justifications | `{ "passed": bool, "horizontal_flow": [...], "issues": [...] }` |
| `deck_inspect_slide` | **Core visual + structural inspection** on live PowerPoint | **`[ImageContent(png), TextContent(json)]`** containing `ppt_check_layout` + `ppt_check_typography` defects (paginated) + cached `image_id` |
| `deck_crop_slide` | High-res crop/zoom on a cached slide screenshot (Opus 5.5 visual tool) | **`ImageContent(png)`** of `(x_pct, y_pct, w_pct, h_pct)` |
| `ppt_describe` | Proxied `ykuwai/ppt-mcp` catalog discovery | One-line tool list or full schema for named `ppt_*` tools |
| `ppt_run` / `ppt_run_steps` | Proxied `ykuwai/ppt-mcp` single or batched COM execution | Direct `ykuwai/ppt-mcp` result + layout check feedback |

> **Note on `deck_inspect_slide` Screenshot Mechanics:** `deckspec-daemon` calls `ppt-mcp`'s slide preview/export tool into `~/.deckspec/cache/<deck_hash>/slide_<N>.png`, validates PNG integrity with Pillow, downscales the overview image to max `1280×720` WebP/PNG for token efficiency (while keeping the full `2px/pt` native render on disk for `deck_crop_slide`), and returns `[ImageContent, TextContent]` over MCP.

### 5.2 Core File Schemas

#### `samples/index.json` (Tier 0 Manifest — ~400 tokens total)
```json
{
  "schema_version": "1.0",
  "samples": [
    {
      "id": "consulting-slate",
      "name": "Consulting Slate",
      "mode": "tufte-dense",
      "use_cases": ["board-review", "qbr", "strategy", "financial"],
      "avoid_for": ["stage-keynote", "brand-launch"],
      "tone_tags": ["analytical", "executive", "crisp"],
      "palette_3": { "bg": "#FFFFFF", "ink": "#14213D", "accent": "#0F766E" },
      "font_pair": { "display": "Georgia", "body": "Calibri", "office_safe": true },
      "signature": "Action-title top band, high data-ink charts, bottom source line",
      "thumb_path": "samples/consulting-slate/thumb.png"
    }
  ]
}
```

#### `samples/<id>/style.json` (Canva-Style Decoupled Style + Shuffle + PPT Mapping)
```json
{
  "id": "consulting-slate",
  "mode": "tufte-dense",
  "tokens_css": {
    "--ds-bg": "#FFFFFF",
    "--ds-surface": "#F4F6F8",
    "--ds-ink": "#14213D",
    "--ds-ink-muted": "#4B5563",
    "--ds-accent": "#0F766E",
    "--ds-border": "#D1D5DB",
    "--ds-font-display": "Georgia, Cambria, serif",
    "--ds-font-body": "Calibri, Arial, sans-serif",
    "--ds-title-size": "48px",
    "--ds-body-size": "24px"
  },
  "ppt_theme_colors": {
    "dk1": "#14213D",
    "lt1": "#FFFFFF",
    "dk2": "#334155",
    "lt2": "#F4F6F8",
    "accent1": "#0F766E",
    "accent2": "#475569",
    "accent3": "#B45309"
  },
  "shuffle_variants": [
    { "name": "Cobalt Executive", "accent": "#1D4ED8", "accent1": "#1D4ED8" },
    { "name": "Burgundy Brief", "accent": "#9F1239", "accent1": "#9F1239" }
  ],
  "canonical_snippets": ["snippets/cover.html", "snippets/chart-insight.html", "snippets/comparison.html"]
}
```

### 5.3 The 5 Distinct Starter Samples

| ID | Name | Mode | Visual World & Signature | Best For |
| :--- | :--- | :--- | :--- | :--- |
| `consulting-slate` | **Consulting Slate** | Tufte (Dense) | Crisp white `#FFFFFF`, slate-navy ink, muted teal accent, strict action-title + source footer | Board reviews, QBRs, strategy, finance |
| `editorial-ink` | **Editorial Ink** | Hybrid (Narrative) | Warm archival paper `#F8F5F0`, charcoal ink, terracotta accent, serif display + clean sans | Research reports, case studies, essays |
| `swiss-grid` | **Swiss Grid** | Tufte (Technical) | Cool light gray `#F4F5F6`, 1px structural hairlines, monospace KPIs, single cobalt/vermilion accent | Architecture reviews, specs, teardowns |
| `obsidian-keynote` | **Obsidian Keynote** | Reynolds (Sparse) | Deep charcoal `#111317`, crisp off-white type, ≥50% whitespace, giant stat heroes | Keynotes, product launches, investor pitches |
| `warm-studio` | **Warm Studio** | Hybrid (Human) | Soft sand/stone neutrals, forest or clay accent, generous breathing room, humanist sans | Workshops, roadmaps, proposals, onboarding |

## 6. Human-Agent Parity Frontend App Specification

Served statically from `deckspec-daemon` at `http://127.0.0.1:47291` (single process, zero extra dev server in production) and styled with `unslop` discipline (clean neutral surfaces, SVG icons only, zero gradients/emojis):

1. **Design Explorer (Canva-Style 4 Tabs: Templates / Styles / Layouts / Brand Kits):**
   - Renders each sample via scaled live `<iframe>` of its real `/slides` HTML/CSS (previews never drift from actual output).
   - Search, mode/tone filters, **Shuffle Style** button, and **Pin as Brand Kit** toggle (persisted in `~/.deckspec/state.json`, immediately honored by `samples_recommend`).
   - **Recommender Playground:** Type a deck brief → calls the exact `/api/samples/recommend` endpoint used by `samples_recommend`, showing deterministic scores, recency decay, and the generated 2-up contact sheet.
2. **Global "View as Agent" Drawer:**
   - Available on every screen; shows the exact JSON/Markdown payload, token estimate (`tiktoken` / `len/4`), and image resolution Claude receives.
3. **Live Connector, Health & Safe Updater Console (`/api/health`, `/api/updates/*`, `/api/ppt/*`):**
   - Live status pills: `deckspec-daemon`, `ykuwai/ppt-mcp` version + update badge, PowerPoint running, active presentation lock, optional `ppt-master` path + update badge, modal auto-dismiss and `auto_update_minor` toggles.
   - **1-Click Safe Upgrade Button:** Triggers `/api/updates/apply` with live smoke-check pass/fail status and automatic rollback feedback.
   - **1-Click Inspect & Crop Tester:** Calls `/api/ppt/inspect/{slide}` (same handler as `deck_inspect_slide`), renders the exact `ImageContent` screenshot, lists `ppt_check_layout` & `ppt_check_typography` findings, and lets you drag a rectangle to test `deck_crop_slide`.
4. **Twin Inspector (HTML Artifact vs. Exported PPTX):**
   - Point at a `/slides` HTML folder + open `.pptx` to view slides side-by-side with action-title/message parity diffing and defect badges.
5. **Storyline & Visual Gate Inspector:**
   - Displays the active `storyline.json`, a **"Read Action Titles Only"** horizontal-flow scanner, and per-slide visual-choice rationale.

## 7. Concrete Repository Layout & Tech Stack

### Tech Stack
- **Backend & MCP:** Python 3.11+, `uv`, `fastapi`, `uvicorn`, `fastmcp`, `mcp` (official stdio client SDK), `pydantic>=2`, `pillow`, `httpx`, `beautifulsoup4`, `pytest`.
- **Upstream PowerPoint Engine:** `ppt-mcp>=3.2.0,<4.0` (`ykuwai/ppt-mcp`, MIT) managed as a subprocess.
- **Frontend UI:** Vite + TypeScript + vanilla CSS (built once into `ui/dist/` and mounted by FastAPI; zero runtime Node requirement for end users).

### Directory Tree
```text
deckspec/
├── .claude-plugin/
│   ├── plugin.json                # Claude plugin manifest
│   ├── marketplace.json           # Marketplace metadata
│   └── .mcp.json                  # Registers deckspec-mcp (uv run deckspec-mcp)
├── NOTICE                         # MIT + Apache-2.0 + CC-BY-4.0 (@heydamir/unslop) credits
├── pyproject.toml                 # uv project: fastapi, fastmcp, mcp, pillow, ppt-mcp
├── skills/
│   └── deckspec/
│       ├── SKILL.md               # <500 lines, non-prescriptive Google Maps prompt
│       └── references/
│           ├── storytelling-scqa.md
│           ├── power-design-20-rules.md
│           ├── chart-visual-selector.md
│           ├── unslop-slides.md
│           └── ppt-healing-loop.md
├── samples/
│   ├── index.json
│   ├── consulting-slate/          # style.json, preview.html, snippets/, thumb.png
│   ├── editorial-ink/
│   ├── swiss-grid/
│   ├── obsidian-keynote/
│   └── warm-studio/
├── layouts/
│   └── index.json                 # Message-to-visual layout taxonomy
├── brands/
│   └── _template.md               # Compatible with power-design brands/*.md
├── server/
│   ├── config.py                  # ~/.deckspec/config.json + daemon.json lockfile
│   ├── core/
│   │   ├── samples.py             # Manifest loader, recommender + recency decay, 2-up contact sheet
│   │   ├── brands.py              # Local Brand DNA + Firecrawl/httpx URL extractor
│   │   ├── layouts.py             # Message-to-visual lookup
│   │   ├── storyline_gate.py      # Deterministic SCQA / Dot-Dash validator
│   │   └── image_ops.py           # Pillow resize, contact sheet, deck_crop_slide
│   ├── connectors/
│   │   ├── ppt_mcp_client.py      # Managed ykuwai/ppt-mcp stdio ClientSession + asyncio.Lock
│   │   ├── ppt_master_hook.py     # Optional external CLI wrapper for hugohe3/ppt-master
│   │   └── updater.py             # 24h version check + safe upgrade + contract smoke check + rollback
│   ├── daemon.py                  # FastAPI HTTP server + static UI mount + lifespan
│   └── mcp_shim.py                # Thin stdio FastMCP server talking to daemon + ImageContent
├── ui/                            # Vite + TS Parity Frontend (built to ui/dist/)
└── tests/
    ├── test_parity_contracts.py   # Asserts UI HTTP payloads === MCP tool payloads
    ├── test_recommender.py        # Mode fit, recency decay, pinned Brand Kit override
    ├── test_storyline_gate.py     # Horizontal/vertical flow & visual justification checks
    ├── test_image_ops.py          # 2-up contact sheet + crop bounds validation
    ├── test_updater.py            # Mocked PyPI/git check + contract-fail rollback verification
    ├── test_skill_budget.py       # Enforces SKILL.md <500 lines & Tier-0 token cap
    └── test_ppt_mcp_live.py       # Opt-in Windows PowerPoint COM smoke test
```

## 8. Step-by-Step Implementation Plan

### Phase 1 — Repo Scaffold & Core Contracts (`V0.1.0`)
1. Initialize `pyproject.toml` (`uv`), `.claude-plugin/plugin.json`, `.mcp.json`, `NOTICE` (including CC-BY-4.0 credit for `heydamir/unslop`), and `~/.deckspec/` state/lockfile config (`server/config.py`).
2. Author all 5 starter Design Samples (`samples/*`) with `style.json`, live `preview.html`, 3 canonical HTML snippets each, and `samples/index.json`.
3. Build `server/core/samples.py` (deterministic recommender + recency decay + Pillow 2-up contact sheet), `layouts.py`, and `storyline_gate.py`.
4. **Gate:** `pytest tests/test_recommender.py tests/test_storyline_gate.py tests/test_image_ops.py` passes offline.

### Phase 2 — Single-Brain Daemon & Human-Agent Parity UI (`V0.2.0`)
1. Implement `server/daemon.py` (FastAPI) exposing `/api/health`, `/api/samples/*`, `/api/layouts/*`, `/api/brands/*`, `/api/storyline/validate`, and `/api/config`.
2. Implement `server/mcp_shim.py` (FastMCP stdio) with auto-daemon bootstrap and identical Pydantic schemas.
3. Build `ui/` (Canva-style 4-tab Explorer, live iframe previews, Shuffle + Pin Brand Kit, Recommender Playground, and global **"View as Agent"** payload/token drawer).
4. **Gate:** `pytest tests/test_parity_contracts.py` confirms 100% schema parity between UI API and MCP responses; human walkthrough of `http://127.0.0.1:47291` passes `unslop` visual review.

### Phase 3 — Live PowerPoint MCP Bridge, Safe Updater & Visual Healing (`V0.3.0`)
1. Implement `server/connectors/ppt_mcp_client.py` spawning `ykuwai/ppt-mcp` as a single managed stdio `ClientSession` behind an `asyncio.Lock`.
2. Implement `server/connectors/updater.py` (24h cached PyPI/git update check, 1-click upgrade with `uv.lock` snapshot + `ppt_describe` contract smoke check + automatic rollback, and `deckspec update-deps` CLI).
3. Wire `deck_inspect_slide` (slide preview PNG → cached full-res + compressed overview `ImageContent` + `ppt_check_layout` + `ppt_check_typography`) and `deck_crop_slide` (Pillow crop → `ImageContent`), plus catalog proxy (`ppt_describe`, `ppt_run`, `ppt_run_steps`).
4. Wire UI **Connector Health & Safe Updater Console** (1-click Upgrade, Inspect & Crop tester) and **Twin Inspector** (HTML vs. PPTX side-by-side).
5. **Gate:** Run `pytest tests/test_updater.py tests/test_ppt_mcp_live.py` on Windows with a real PowerPoint deck; verify Claude receives actual `ImageContent` tokens, executes a multi-step `ppt_run_steps` fix, and rolls back cleanly on simulated contract failure.

### Phase 4 — Non-Prescriptive Plugin Skill & Evals (`V0.4.0`)
1. Diff against local Claude Desktop `/slides` `SKILL.md` (if available) and author `skills/deckspec/SKILL.md` (<500 lines, Opus 5.5 tuned, Google Maps framing) + all 5 `references/*.md` files.
2. Run 3 end-to-end eval decks (Board QBR in `consulting-slate`, Technical Architecture in `swiss-grid`, Launch Keynote in `obsidian-keynote`) through `/slides` → native `.pptx` export → `deck_inspect_slide` → `ppt_run_steps` healing.
3. Tune the Opus 5.5 anti-slop ban-list based on any observed default tells.
4. **Gate:** All 3 eval decks pass `ppt_check_layout` + visual inspection in ≤3 healing rounds with 100% message fidelity; `test_skill_budget.py` passes.

### Phase 5 — Brand DNA Extractor & Optional `ppt-master` Hook (`V0.5.0`)
1. Implement `server/core/brands.py` (compatible with `power-design` `brands/*.md`, live URL extraction via Firecrawl with `httpx`/`BeautifulSoup` fallback).
2. Implement opt-in `server/connectors/ppt_master_hook.py` for users who explicitly want native editable DrawingML charts/masters.
3. Package `.claude-plugin` release and verify clean install in Claude Desktop & Claude Code on Windows.
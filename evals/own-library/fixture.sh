#!/usr/bin/env bash
# Seeds a project library with one team Inspiration, as inspiration_save would leave it.
set -euo pipefail
d=.deckspec/library/inspirations/harbor-house
mkdir -p "$d/slides"
cat > "$d/inspiration.json" <<'JSON'
{"schema": 2, "id": "harbor-house", "name": "Harbor House", "summary": "Our company's own look: deep sea-blue grounds, sand cards, one buoy-orange accent on the point that matters.",
 "tags": ["proposal", "kick-off", "workshop", "partner briefing", "customers", "clients", "presented live", "calm", "confident", "dark slides", "nautical"],
 "density": "medium", "slides": [{"id": "s1", "title": "Partners who sail with us arrive first", "kind": "cover"}]}
JSON
cat > "$d/character.md" <<'MD'
# Harbor House

**Density:** medium · **Suits:** proposals, partner briefings, kick-offs

Our company's own look: deep sea-blue grounds, sand-coloured cards, one buoy-orange accent on the point that matters.

## What it believes
- We sound calm and sure, never loud.

## How it shows
- Sea-blue covers, sand cards, one orange accent.

**The palette:** sea blue #12355B, sand #EFE6D8, buoy orange #E8702A. Georgia titles, Arial text.
MD
png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkKPpfDwAEhwH/0x4w0QAAAABJRU5ErkJggg=='
printf '%s' "$png" | base64 -d > "$d/thumb.png"
printf '%s' "$png" | base64 -d > "$d/slides/s1.png"

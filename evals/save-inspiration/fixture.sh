#!/usr/bin/env bash
# Seeds the user's own finished deck as PowerPoint exports it with "Save as PNG": one image per slide.
set -euo pipefail
mkdir -p deck/kickoff
png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkKPpfDwAEhwH/0x4w0QAAAABJRU5ErkJggg=='
for n in 1 2 3; do printf '%s' "$png" | base64 -d > "deck/kickoff/Slide$n.png"; done
cat > deck/kickoff/notes.md <<'MD'
Platform team kickoff, 2027. Deep teal slides, cream text, one amber highlight on the key number. Georgia titles.
1. Twelve months, one platform
2. We cut release time from 9 days to 2
3. Next: self-serve environments for every team
MD

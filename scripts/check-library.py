"""Checks that a deckspec library is complete. Maintainer housekeeping, not a gate on Claude.

Every Inspiration needs: inspiration.json (id, at least three tags, a density, slides with titles), its teaching
text (inspiration.md, or character.md in older project libraries), thumb.png and a non-blank PNG per slide.
Built-in Inspirations also need the full formula: four featured slides, a lesson per slide, the design-lessons
section, a theme, template.pptx, template.html and a /slides project whose slides all carry speaker notes.

Usage: python scripts/check-library.py [library_dir]   (default: the built-in library)
Exits 1 and lists problems if anything is wrong.
"""
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILTIN = ROOT / "skills" / "deckspec" / "library"
lib = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else BUILTIN
full = lib == BUILTIN
problems = []

base = lib / "inspirations"
folders = sorted(p for p in base.iterdir() if p.is_dir()) if base.is_dir() else []
for f in folders:
    say = lambda m, f=f: problems.append(f"{f.name}: {m}")
    tag_file = f / "inspiration.json"
    if not tag_file.is_file():
        say("missing inspiration.json")
        continue
    try:
        meta = json.loads(tag_file.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        say(f"inspiration.json is not valid JSON ({e})")
        continue
    if meta.get("id") != f.name:
        say(f"inspiration.json id is {meta.get('id')!r}")
    if len(meta.get("tags", [])) < 3:
        say("needs at least three tags (words people would search with)")
    if meta.get("density") not in ("dense", "medium", "sparse"):
        say("density must be dense, medium or sparse")
    text = next((f / n for n in ("inspiration.md", "character.md") if (f / n).is_file()), None)
    if not text:
        say("missing inspiration.md (its teaching text)")
    if not (f / "thumb.png").is_file():
        say("missing thumb.png")
    slides = sorted((f / "slides").glob("*.png")) if (f / "slides").is_dir() else []
    for img in slides:
        if img.stat().st_size < 6000:  # a flat, empty render compresses to a few KB
            say(f"slides/{img.name} looks blank ({img.stat().st_size} bytes)")
    if not slides:
        say("no slide images in slides/")
    listed = [x.get("id") for x in meta.get("slides", [])]
    if listed and sorted(listed) != sorted(p.stem for p in slides):
        say(f"inspiration.json lists slides {listed} but slides/ has {[p.stem for p in slides]}")
    for x in meta.get("slides", []):
        if not x.get("title"):
            say(f"slide {x.get('id')} has no title")
    if not full:
        continue
    # the built-in formula
    if not meta.get("name"):
        say("inspiration.json needs a name")
    feat = meta.get("featured", [])
    if len(feat) != 4 or any(x not in listed for x in feat):
        say(f"featured must name four of its slides (has {feat})")
    for x in meta.get("slides", []):
        if not x.get("lesson"):
            say(f"slide {x.get('id')} has no lesson (why it works)")
    th = meta.get("theme") or {}
    if not th.get("heading") or not th.get("body") or not all(k in th.get("colors", {}) for k in ("dk1", "lt1", "accent1")):
        say("theme needs heading and body fonts and at least dk1, lt1 and accent1")
    if text and text.name == "inspiration.md":
        body = text.read_text(encoding="utf-8")
        for h in ("## What it believes", "## Design lessons", "## Adapting it"):
            if h not in body:
                say(f"inspiration.md has no '{h}' section")
        if "**The palette:**" not in body:
            say("inspiration.md has no palette line")
    proj = f / "template" / "project"
    if not (proj / "deck.json").is_file() or not (proj / "deck.css").is_file():
        say("missing the /slides project (template/project/deck.json and deck.css)")
    else:
        deck = json.loads((proj / "deck.json").read_text(encoding="utf-8"))
        if deck.get("order") != listed:
            say(f"deck.json order {deck.get('order')} differs from inspiration.json slides {listed}")
        for sid in deck.get("order", []):
            p = proj / "slides" / f"{sid}.html"
            if not p.is_file():
                say(f"template/project/slides/{sid}.html is missing")
                continue
            h = p.read_text(encoding="utf-8")
            if not re.match(rf'^<section[^>]*\bid="{re.escape(sid)}"', h.strip()):
                say(f"slides/{sid}.html must be one <section id=\"{sid}\">")
            if "<aside>" not in h:
                say(f"slides/{sid}.html has no speaker notes (<aside>)")
            if re.search(r"<text[\s>]", h):
                say(f"slides/{sid}.html has <text> inside an svg; labels must be <p> over it for /slides")
            if re.search(r'<use\s+href="#', h):
                say(f"slides/{sid}.html references a symbol outside its own svg")
            for m in re.finditer(r"font-size:\s*(\d+(?:\.\d+)?)px", h):
                if float(m.group(1)) < 24:
                    say(f"slides/{sid}.html sets a {m.group(1)}px font; /slides wants 24px or more")
    for name in ("template.html", "template.pptx"):
        if not (f / name).is_file():
            say(f"missing {name} (run scripts/build-templates.mjs)")
    if (f / "template.pptx").is_file():
        with zipfile.ZipFile(f / "template.pptx") as z:
            n = len([x for x in z.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", x)])
            notes = len([x for x in z.namelist() if re.match(r"ppt/notesSlides/notesSlide\d+\.xml$", x)])
        if n != len(listed):
            say(f"template.pptx has {n} slides, inspiration.json {len(listed)}")
        if notes != n:
            say(f"template.pptx has speaker notes on {notes} of {n} slides")

for p in problems:
    print(p)
print(f"{len(folders)} inspirations, {len(problems)} problem(s)")
sys.exit(1 if problems else 0)

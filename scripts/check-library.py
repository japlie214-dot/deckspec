"""Checks that a deckspec library is complete: every Inspiration has its files, slide titles, at least three
tags and a density, and no slide image is blank. Maintainer housekeeping, not a gate on Claude.

Usage: python scripts/check-library.py [library_dir]   (default: the built-in library)
Exits 1 and lists problems if anything is wrong.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILTIN = ROOT / "skills" / "deckspec" / "library"
lib = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else BUILTIN
problems = []

base = lib / "inspirations"
folders = sorted(p for p in base.iterdir() if p.is_dir()) if base.is_dir() else []
for f in folders:
    tag_file = f / "inspiration.json"
    if not tag_file.is_file():
        problems.append(f"{f.name}: missing inspiration.json")
        continue
    try:
        tags = json.loads(tag_file.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        problems.append(f"{f.name}: inspiration.json is not valid JSON ({e})")
        continue
    if tags.get("id") != f.name:
        problems.append(f"{f.name}: inspiration.json id is {tags.get('id')!r}")
    if len(tags.get("tags", [])) < 3:
        problems.append(f"{f.name}: needs at least three tags (words people would search with)")
    if tags.get("density") not in ("dense", "medium", "sparse"):
        problems.append(f"{f.name}: density must be dense, medium or sparse")
    for name in ("character.md", "thumb.png"):
        if not (f / name).is_file():
            problems.append(f"{f.name}: missing {name}")
    slides = sorted((f / "slides").glob("*.png")) if (f / "slides").is_dir() else []
    for img in slides:
        if img.stat().st_size < 6000:  # a flat, empty render compresses to a few KB
            problems.append(f"{f.name}: slides/{img.name} looks blank ({img.stat().st_size} bytes)")
    if not slides:
        problems.append(f"{f.name}: no slide images in slides/")
    listed = [x.get("id") for x in tags.get("slides", [])]
    if listed and sorted(listed) != sorted(p.stem for p in slides):
        problems.append(f"{f.name}: inspiration.json lists slides {listed} but slides/ has {[p.stem for p in slides]}")
    for x in tags.get("slides", []):
        if not x.get("title"):
            problems.append(f"{f.name}: slide {x.get('id')} has no title")
    if lib == BUILTIN and (f / "sample-deck.html").exists():
        problems.append(f"{f.name}: sample-deck.html belongs in specimens/, not the shipped library")

for p in problems:
    print(p)
print(f"{len(folders)} inspirations, {len(problems)} problem(s)")
sys.exit(1 if problems else 0)

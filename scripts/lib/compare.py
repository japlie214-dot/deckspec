"""Side-by-side sheet: HTML render (left) vs PowerPoint render (right) per slide, plus a difference score.

usage: python compare.py HTML_DIR PPT_DIR OUT.png
Both dirs hold s1.png, s2.png ... Scores are mean absolute pixel difference at 480x270 (0 = identical).
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageStat

a, b, out = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
# HTML renders are named by slide id (order given as a 4th argument); PowerPoint renders are s1, s2 ... in deck order.
ids = sys.argv[4].split(",") if len(sys.argv) > 4 else sorted((p.stem for p in a.glob("s*.png")), key=lambda s: int(s[1:]))
W, H = 800, 450
sheet = Image.new("RGB", (W * 2 + 30, (H + 30) * len(ids)), "#333")
d = ImageDraw.Draw(sheet)
scores = []
for i, sid in enumerate(ids):
    x = Image.open(a / f"{sid}.png").convert("RGB").resize((W, H))
    yp = b / f"s{i + 1}.png"
    y = Image.open(yp).convert("RGB").resize((W, H)) if yp.exists() else Image.new("RGB", (W, H), "red")
    diff = sum(ImageStat.Stat(ImageChops.difference(x.resize((480, 270)), y.resize((480, 270)))).mean) / 3
    scores.append((sid, round(diff, 2)))
    top = i * (H + 30)
    sheet.paste(x, (0, top + 24))
    sheet.paste(y, (W + 30, top + 24))
    d.text((6, top + 4), f"{sid} HTML", fill="white")
    d.text((W + 36, top + 4), f"{sid} PowerPoint   diff {diff:.2f}", fill="white")
sheet.save(out)
print(" ".join(f"{s}:{v}" for s, v in scores))

"""Iškerpa sniego gniūžtės kadrus iš ChatGPT lapo (viena eilė, kadrai atskirti tarpais),
sulygiuoja pagal pėdas (apačią) ir kūno centrą, sumažina ir sudeda į vieną eilę.

Naudojimas: python scripts/gniuztes-kadrai.py lapas.png isvesties_aplankas
Rezultatas: gniuzte.webp ir gniuzte.json (langelio dydis ir lygiavimo taškas).
Kadrų tvarka: ėjimas 0–3, suplota 4, nustebusi 5.
"""
import json
import math
import sys
from pathlib import Path
from PIL import Image

sheet = Image.open(sys.argv[1]).convert("RGBA")
OUT = Path(sys.argv[2]); OUT.mkdir(exist_ok=True)
A = sheet.getchannel("A").point(lambda v: 255 if v > 60 else 0)
A.load()
W, H = sheet.size

# kadrai – stulpelių grupės, tarp kurių bent 30 px tuščia
cols = [A.crop((x, 0, x + 1, H)).getbbox() is not None for x in range(W)]
runs, x = [], 0
while x < W:
    if cols[x]:
        s = x
        while x < W and (cols[x] or any(cols[x:x + 30])):
            x += 1
        runs.append((s, x))
    x += 1
assert len(runs) == 6, f"tikėtasi 6 kadrų, rasta {len(runs)}: {runs}"

frames = []
for a, b in runs:
    im = sheet.crop((a, 0, b, H))
    alpha = im.getchannel("A").point(lambda v: 0 if v < 25 else v)
    im.putalpha(alpha)
    frames.append(im.crop(im.getbbox()))


def body_center(im):
    """Kūno (baltų taškų) horizontalus centras – kad pakelta koja neperstumtų kadro."""
    px = im.load(); xs = []
    for y in range(int(im.height * .3), im.height):
        for x in range(im.width):
            r, g, b, al = px[x, y]
            if al > 200 and r > 215 and g > 215 and b > 215:
                xs.append(x)
    return sum(xs) / len(xs)


walk_h = sum(f.height for f in frames[:4]) / 4
TARGET = 72                       # ėjimo kadro aukštis atlase (2× žaidimo dydžio)
s = TARGET / walk_h


def scale(im):
    w, h = max(1, round(im.width * s)), max(1, round(im.height * s))
    return im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


scaled = [scale(f) for f in frames]
anch = [(body_center(f) * s, f.height * s) for f in frames]   # (kūno centras, pėdos)
L = math.ceil(max(ax for ax, _ in anch)) + 2
R = math.ceil(max(im.width - ax for im, (ax, _) in zip(scaled, anch))) + 2
U = math.ceil(max(ay for _, ay in anch)) + 2
CW, CH = L + R, U + 2
atlas = Image.new("RGBA", (CW * len(scaled), CH), (0, 0, 0, 0))
for k, (im, (ax, ay)) in enumerate(zip(scaled, anch)):
    atlas.alpha_composite(im, (k * CW + round(L - ax), round(U - ay)))
atlas.save(OUT / "gniuzte.webp", "WEBP", quality=88, alpha_quality=100, method=6)
meta = {"cw": CW, "ch": CH, "ax": L, "ay": U, "n": len(scaled)}
(OUT / "gniuzte.json").write_text(json.dumps(meta))
print(meta, "failas", (OUT / "gniuzte.webp").stat().st_size // 1024, "KB")

prev = Image.new("RGBA", (atlas.width, CH + 10), (29, 63, 110, 255))
prev.alpha_composite(atlas, (0, 5))
for k in range(len(scaled)):
    for x in range(k * CW, k * CW + CW, 3):
        prev.putpixel((x, 5 + U), (255, 80, 80, 255))
    for y in range(0, CH + 10, 3):
        prev.putpixel((k * CW + L, y), (255, 80, 80, 255))
prev.resize((prev.width * 2, prev.height * 2), Image.NEAREST).save(OUT / "perziura.png")

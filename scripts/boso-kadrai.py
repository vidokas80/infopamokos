"""Iškerpa boso Niurzgos kadrus iš ChatGPT lapo (4 stulpeliai x 3 eilės, permatomas fonas),
sulygiuoja pagal pėdas ir langelio vidurį, sumažina ir sudeda į vieną eilę.

Naudojimas: python scripts/boso-kadrai.py lapas.webp isvesties_aplankas
Rezultatas: niurzga.webp (į src/elfas/), niurzga.json ir perziura.png (tik patikrai).
Kadrai: ėjimas 0–3, užsimojimas 4, metimas 5, pritūpimas 6, šuolis 7, apsvaigęs 8–9,
smūgis 10, nugalėtas 11, atskiras šalmas 12 (iškirptas iš 0 kadro).
"""
import json
import math
import sys
from pathlib import Path
from PIL import Image, ImageFilter

sheet = Image.open(sys.argv[1]).convert("RGBA")
OUT = Path(sys.argv[2]); OUT.mkdir(exist_ok=True)
CELL_W, CELL_H = sheet.width // 4, sheet.height // 3
CENTER = 163 / 320 * CELL_W       # pilvo vidurys langelyje (išmatuota lape)
TARGET = 208                      # ėjimo kadro aukštis atlase (2x žaidimo dydžio)


def cut(im):
    """Apkerpa iki matomų taškų; grąžina kadrą ir jo kairįjį kraštą."""
    im.putalpha(im.getchannel("A").point(lambda v: 0 if v < 25 else v))
    box = im.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox()
    return im.crop(box), box


frames = []                       # (paveikslėlis, lygiavimo x)
for k in range(12):
    cx, cy = k % 4 * CELL_W, k // 4 * CELL_H
    im, box = cut(sheet.crop((cx, cy, cx + CELL_W, cy + CELL_H)))
    assert box[0] > 2 and box[2] < CELL_W - 2, f"{k} kadras liečia langelio kraštą"
    frames.append((im, CENTER - box[0]))


def helmet(im):
    """Šalmas: melsvi taškai ir juos supantis tamsus kontūras, be violetinės odos."""
    mask = Image.new("L", im.size, 0)
    px, m = im.load(), mask.load()
    for y in range(im.height // 2):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a > 60 and g > 95 and b - r > 75 and g - r > 25:
                m[x, y] = 255
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    top, bottom = mask.getbbox()[1], mask.getbbox()[3]
    white_to = top + (bottom - top) * .72      # žemiau baltos spalvos neimame: ten antakiai
    near = mask.filter(ImageFilter.MaxFilter(17)).load()
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    o = out.load()
    for y in range(im.height // 2):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            dark = r + g + b < 330
            icy = g - r > 5 or (g >= r - 4 and y < white_to)
            if near[x, y] and a and (m[x, y] or dark or icy):
                o[x, y] = px[x, y]
    return cut(out)[0]


h = helmet(frames[0][0])
frames.append((h, h.width / 2))

s = TARGET / (sum(f.height for f, _ in frames[:4]) / 4)


def scale(im):
    w, hh = max(1, round(im.width * s)), max(1, round(im.height * s))
    return im.convert("RGBa").resize((w, hh), Image.LANCZOS).convert("RGBA")


scaled = [(scale(f), ax * s) for f, ax in frames]
L = math.ceil(max(ax for _, ax in scaled)) + 2
R = math.ceil(max(im.width - ax for im, ax in scaled)) + 2
U = max(im.height for im, _ in scaled) + 2
CW, CH = L + R, U + 2
atlas = Image.new("RGBA", (CW * len(scaled), CH), (0, 0, 0, 0))
for k, (im, ax) in enumerate(scaled):
    atlas.alpha_composite(im, (k * CW + round(L - ax), U - im.height))
atlas.save(OUT / "niurzga.webp", "WEBP", quality=78, alpha_quality=90, method=6)
meta = {"cw": CW, "ch": CH, "ax": L, "ay": U, "n": len(scaled)}
(OUT / "niurzga.json").write_text(json.dumps(meta))
print(meta, "failas", (OUT / "niurzga.webp").stat().st_size // 1024, "KB")

prev = Image.new("RGBA", (CW * 7, CH * 2), (29, 63, 110, 255))
for k in range(len(scaled)):
    prev.alpha_composite(atlas.crop((k * CW, 0, k * CW + CW, CH)), (k % 7 * CW, k // 7 * CH))
prev.save(OUT / "perziura.png")

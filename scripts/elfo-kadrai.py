"""Iškerpa elfo kadrus iš ChatGPT lapo, sulygiuoja pagal diržą ir sudeda į vieną eilę.
Naudojimas: python kadrai.py lapas.webp kritimas.png isvesties_aplankas
"""
import json
import math
import sys
from collections import deque
from pathlib import Path
from PIL import Image, ImageFilter

sheet = Image.open(sys.argv[1]).convert("RGBA")
fall = Image.open(sys.argv[2]).convert("RGBA")
OUT = Path(sys.argv[3]); OUT.mkdir(exist_ok=True)
TH = 60          # alfa riba: mažesnė – triukšmas
D = 2            # žymėjimo žingsnis (greičiui)


def components(img):
    W, H = img.size
    a = img.getchannel("A").load()
    w, h = W // D, H // D
    m = [[a[x * D, y * D] > TH for x in range(w)] for y in range(h)]
    lab = [[0] * w for _ in range(h)]
    comps, n = [], 0
    for y in range(h):
        for x in range(w):
            if m[y][x] and not lab[y][x]:
                n += 1; q = deque([(x, y)]); lab[y][x] = n
                x0 = x1 = x; y0 = y1 = y; cnt = 0; sx = sy = 0
                while q:
                    cx, cy = q.popleft(); cnt += 1; sx += cx; sy += cy
                    x0 = min(x0, cx); x1 = max(x1, cx); y0 = min(y0, cy); y1 = max(y1, cy)
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and m[ny][nx] and not lab[ny][nx]:
                            lab[ny][nx] = n; q.append((nx, ny))
                comps.append({"id": n, "n": cnt, "cx": sx / cnt * D, "cy": sy / cnt * D,
                              "bb": [x0 * D, y0 * D, (x1 + 1) * D, (y1 + 1) * D]})
    return comps, lab


def frame_image(img, lab, ids):
    """Kadro paveikslėlis: tik jo dalys (kaukė šiek tiek išplėsta dėl kraštų)."""
    W, H = img.size
    mask = Image.new("L", (W // D, H // D))
    mp = mask.load()
    for y in range(H // D):
        row = lab[y]
        for x in range(W // D):
            if row[x] in ids:
                mp[x, y] = 255
    mask = mask.resize((W, H), Image.NEAREST).filter(ImageFilter.MaxFilter(7))
    out = img.copy()
    alpha = Image.composite(img.getchannel("A"), Image.new("L", (W, H)), mask)
    alpha = alpha.point(lambda v: 0 if v < 25 else v)
    out.putalpha(alpha)
    return out.crop(out.getbbox())


def belt(img):
    """Diržo (geltonų taškų apatinėje dalyje) centras – kadrų lygiavimo taškas."""
    px = img.load(); W, H = img.size
    xs, ys = [], []
    for y in range(int(H * 0.35), H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if a > 200 and r > 190 and g > 140 and b < 90 and r - b > 120:
                xs.append(x); ys.append(y)
    if len(xs) < 20:
        raise SystemExit("diržas nerastas")
    return sum(xs) / len(xs), sum(ys) / len(ys), max(xs) - min(xs)


# --- lapo kadrai ---
comps, lab = components(sheet)
bands = [(14, 305), (336, 641), (668, 990)]
frames = []  # (eilė, stulpelio x, komponentų id)
for r, (a, b) in enumerate(bands):
    cs = [c for c in comps if a <= c["cy"] <= b]
    if r == 1:  # senasis kritimo kadras (nulėkusi kepurė) keičiamas nauju
        cs = [c for c in cs if c["cx"] < 1280]
    cs.sort(key=lambda c: -c["n"])
    need = 6 if r != 1 else 5
    big, small = cs[:need], cs[need:]
    groups = {c["id"]: [c] for c in big}
    for s in small:
        best = min(big, key=lambda c: abs(c["cx"] - s["cx"]))
        groups[best["id"]].append(s)
    for bid, g in groups.items():
        frames.append((r, min(c["bb"][0] for c in g), {c["id"] for c in g}))
frames.sort(key=lambda f: (f[0], f[1]))
imgs = [frame_image(sheet, lab, ids) for _, _, ids in frames]

fc, flab = components(fall)
fc.sort(key=lambda c: -c["n"])
fall_img = frame_image(fall, flab, {c["id"] for c in fc if c["n"] > 30})

# tvarka: bėgimas 0–5, stovėjimas 6–9, šuolis 10, kritimas 11, nukentėjimas 12–13, pergalė 14–17
order = imgs[:10] + [imgs[10], fall_img] + imgs[11:]
assert len(order) == 18, len(order)

idle_h = sum(i.height for i in order[6:10]) / 4
TARGET = 104                      # stovinčio elfo aukštis atlase (2× žaidimo dydžio)
s_sheet = TARGET / idle_h
def head_w(im):
    """Kepurės baltos juostos ilgis: ilgiausia nepertraukta baltų taškų eilė viršutinėje dalyje."""
    px = im.load(); best = 0
    for y in range(int(im.height * 0.5)):
        run = 0
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a > 200 and r > 225 and g > 225 and b > 215:
                run += 1; best = max(best, run)
            else:
                run = 0
    return best


hw_idle = sum(head_w(order[k]) for k in range(6, 10)) / 4
hw_fall = head_w(fall_img)
s_fall = s_sheet * hw_idle / hw_fall
print(f"stovėjimo aukštis {idle_h:.0f}px, mastelis {s_sheet:.4f}; galvos plotis stovint {hw_idle:.0f}, krentant {hw_fall}, kritimo mastelis {s_fall:.4f}")


def scale(img, s):
    w, h = max(1, round(img.width * s)), max(1, round(img.height * s))
    return img.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


scaled = [scale(im, s_fall if k == 11 else s_sheet) for k, im in enumerate(order)]
anch = []
for k, im in enumerate(order):
    ax, ay, _ = belt(im)  # matuojama originale (tiksliau), perskaičiuojama į mastelį
    s = s_fall if k == 11 else s_sheet
    anch.append((ax * s, ay * s))
L = math.ceil(max(ax for ax, _ in anch)) + 2
R = math.ceil(max(im.width - ax for im, (ax, _) in zip(scaled, anch))) + 2
U = math.ceil(max(ay for _, ay in anch)) + 2
Dn = math.ceil(max(im.height - ay for im, (_, ay) in zip(scaled, anch))) + 2
CW, CH = L + R, U + Dn
atlas = Image.new("RGBA", (CW * len(scaled), CH), (0, 0, 0, 0))
for k, (im, (ax, ay)) in enumerate(zip(scaled, anch)):
    atlas.alpha_composite(im, (k * CW + round(L - ax), round(U - ay)))
atlas.save(OUT / "elfas.webp", "WEBP", quality=88, alpha_quality=100, method=6)
# kojų atstumas nuo diržo stovint (žaidime: diržas = pėdos − šis atstumas)
feet = sum(scaled[k].height - anch[k][1] for k in range(6, 10)) / 4
meta = {"cw": CW, "ch": CH, "ax": L, "ay": U, "feet": round(feet, 1), "n": len(scaled)}
(OUT / "elfas.json").write_text(json.dumps(meta))
print(meta, "failas", (OUT / "elfas.webp").stat().st_size // 1024, "KB")

# peržiūra: kadrai ant mėlyno fono, žaidimo dydžiu ×2, su diržo linija
prev = Image.new("RGBA", (atlas.width, CH + 10), (29, 63, 110, 255))
prev.alpha_composite(atlas, (0, 5))
for k in range(len(scaled)):
    for x in range(k * CW, k * CW + CW, 3):
        prev.putpixel((x, 5 + U), (255, 80, 80, 255))
prev.save(OUT / "perziura.png")

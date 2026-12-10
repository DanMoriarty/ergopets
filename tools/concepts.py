"""Render the hand-drawn style concepts to docs/preview/style-concepts.png.

    python3 tools/concepts.py
"""
import colorsys
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "sprites", "concepts"))
import styles  # noqa: E402
from styles import INK  # noqa: E402

N = 32
LAST_SHIFT = 0
NAMES = {"swifty": "Swifty Rick", "miso": "Miso", "capy": "Capy", "frog": "Pickle"}
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))


def grid(spec):
    pad = 6
    g = [["."] * N for _ in range(N + pad)]
    rows = spec.get("full") or [r.ljust(16, ".")[:16] + r.ljust(16, ".")[:16][::-1] for r in spec["half"]]
    for y, r in enumerate(rows):
        for x, ch in enumerate(r.ljust(N, ".")[:N]):
            g[y + pad][x] = ch
    for x, y, ch in spec.get("extra", []):
        g[y + pad][x] = ch
    # fill in any missing silhouette outline
    add = [(x, y) for y in range(len(g)) for x in range(N) if g[y][x] == "."
           and any(0 <= y + dy < len(g) and 0 <= x + dx < N and g[y + dy][x + dx] not in ".K" for dx, dy in N4)]
    for x, y in add:
        g[y][x] = "K"
    last = max(y for y in range(len(g)) if any(c != "." for c in g[y]))
    first = min(y for y in range(len(g)) if any(c != "." for c in g[y]))
    shift = 29 - last
    global LAST_SHIFT
    LAST_SHIFT = shift
    out = [["."] * N for _ in range(N)]
    for y in range(first, last + 1):
        if 0 <= y + shift < N:
            out[y + shift] = g[y]
    return out


def rgb(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def tone(hexcol, dl, toward=0.95, dh=0.02):
    h, l, s = colorsys.rgb_to_hls(*rgb(hexcol))
    d = (toward - h + 0.5) % 1.0 - 0.5
    h = (h + max(-dh, min(dh, d))) % 1.0
    r, g, b = colorsys.hls_to_rgb(h, max(0.05, min(0.96, l + dl)), s)
    return "#%02X%02X%02X" % (int(r * 255), int(g * 255), int(b * 255))


def render(g, pal, treat):
    pal = {"K": INK, **pal}
    im = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    get = lambda x, y: g[y][x] if 0 <= x < N and 0 <= y < N else "."  # noqa: E731
    sil = {(x, y) for y in range(N) for x in range(N) if g[y][x] == "K" and any(get(x + dx, y + dy) == "." for dx, dy in N4)}
    for y in range(N):
        for x in range(N):
            ch = g[y][x]
            if ch == ".":
                continue
            col = pal[ch]
            if treat == "cosy":
                if (x, y) in sil:
                    nb = [get(x + dx, y + dy) for dx, dy in N4]
                    fills = [c for c in nb if c not in ".K"]
                    col = tone(pal[max(set(fills), key=fills.count)], -0.38, dh=0.04) if fills else INK
                elif ch != "K":
                    if (x + 1, y) in sil or (x, y + 1) in sil or (x + 1, y + 1) in sil:
                        col = tone(col, -0.13)
                    elif ((x - 1, y) in sil or (x, y - 1) in sil) and ch not in "W":
                        col = tone(col, +0.12, toward=0.12, dh=0.01)
            im.putpixel((x, y), tuple(int(v * 255) for v in rgb(col)) + (255,))
    return im


def tile(img, sc):
    t = Image.new("RGBA", (N * sc, N * sc), "#BFE3FF")
    ImageDraw.Draw(t).rectangle([0, 30 * sc, N * sc, N * sc], fill="#7CC46B")
    t.alpha_composite(img.resize((N * sc, N * sc), Image.NEAREST))
    return t


def main(set_name="STYLES", out="style-concepts.png", title="style concepts (hand-placed pixels, 32×32 at 4×)"):
    STYLES = getattr(styles, set_name)
    names = [k for k in next(iter(STYLES.values())) if k != "treat"]
    f = lambda s: ImageFont.truetype("DejaVuSans-Bold.ttf", s)  # noqa: E731
    sc, gap, left, top = 4, 14, 200, 80
    T = N * sc
    W = left + len(names) * (T + gap) + 30 + len(names) * (N * 2 + 8) + 20
    H = top + len(STYLES) * (T + 40) + 10
    im = Image.new("RGBA", (W, H), "#FBF7FF")
    d = ImageDraw.Draw(im)
    d.text((20, 20), "ErgoPets · " + title, fill=INK, font=f(22))
    for i, pid in enumerate(names):
        d.text((left + i * (T + gap), top - 24), NAMES[pid], fill="#E2342D", font=f(15))
    d.text((left + len(names) * (T + gap) + 30, top - 24), "pane size (2×)", fill=INK, font=f(13))
    y = top
    for name, st in STYLES.items():
        d.text((20, y + T // 2 - 10), name, fill=INK, font=f(17))
        x = left
        smalls = []
        for pid in names:
            img = render(grid(st[pid]), st[pid]["palette"], st["treat"])
            d.rectangle([x - 3, y - 3, x + T + 2, y + T + 2], fill=INK)
            im.alpha_composite(tile(img, sc), (x, y))
            smalls.append(img)
            x += T + gap
        x += 30
        for img in smalls:
            im.alpha_composite(tile(img, 2), (x, y + T - N * 2))
            x += N * 2 + 8
        y += T + 40
    os.makedirs(os.path.join(ROOT, "docs", "preview"), exist_ok=True)
    im.convert("RGB").save(os.path.join(ROOT, "docs", "preview", out))


if __name__ == "__main__":
    if len(sys.argv) > 1:
        main(*sys.argv[1:])
    else:
        main()

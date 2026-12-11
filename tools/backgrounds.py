"""Original pixel-art yard scenery: a tileable forest strip per time of day.

    python3 tools/backgrounds.py            -> src/assets/scene-day.png, scene-night.png
    python3 tools/backgrounds.py --preview  -> also docs/preview/scene-preview.png

The strip is the bottom of the yard: a low canopy with a bumpy top, detailed
trunks, a hazy far tree line, a hedge, grass and ground. Sky pixels are left
transparent; the pane paints the sky (and stars or clouds) behind it, so the
scene fits any pane height and shows sky above the canopy. The strip wraps
horizontally, so it can be tiled across any pane width.
"""
import os
import random
import sys

from PIL import Image

W, H = 480, 254
GROUND = H - 34  # feet line inside the strip (a raised, thicker band of grass and earth)

THEMES = {
    "day": {
        "far": (176, 214, 196), "far_hi": (194, 226, 208),
        "mid": (112, 182, 124), "mid_hi": (148, 206, 146), "mid_lo": (86, 152, 104), "mid_dk": (70, 128, 92),
        "trunk": (140, 104, 72), "trunk_hi": (170, 132, 94), "trunk_lo": (108, 78, 54), "bark": (92, 66, 46),
        "bush": (95, 174, 91), "bush_hi": (139, 210, 122), "bush_lo": (70, 140, 74),
        "grass": (124, 196, 107), "grass_hi": (155, 217, 138), "ground": (98, 164, 86), "ground_lo": (82, 142, 74),
        "dots": [(255, 200, 61), (244, 143, 160), (255, 255, 255)], "beam": (255, 252, 220), "beam_a": 0.16, "fireflies": False,
    },
    "night": {
        "far": (46, 58, 96), "far_hi": (56, 70, 110),
        "mid": (33, 46, 76), "mid_hi": (46, 62, 98), "mid_lo": (26, 36, 62), "mid_dk": (20, 28, 50),
        "trunk": (44, 46, 74), "trunk_hi": (58, 60, 92), "trunk_lo": (32, 34, 58), "bark": (26, 27, 46),
        "bush": (30, 74, 58), "bush_hi": (47, 107, 78), "bush_lo": (22, 56, 46),
        "grass": (46, 94, 58), "grass_hi": (76, 143, 85), "ground": (32, 64, 44), "ground_lo": (26, 50, 36),
        "dots": [(255, 214, 120), (140, 200, 255)], "beam": (255, 236, 190), "beam_a": 0.12, "fireflies": True,
    },
}


class Px:
    def __init__(self):
        self.im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        self.p = self.im.load()

    def set(self, x, y, c):
        if 0 <= y < H:
            self.p[x % W, y] = c if len(c) == 4 else c + (255,)

    def get(self, x, y):
        return self.p[x % W, y]


def blob(px, cx, cy, r, col, hi=None, lo=None):
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            if dx * dx + dy * dy <= r * r:
                c = col
                if hi and dx * -0.6 + dy * -0.8 > r * 0.45:
                    c = hi
                elif lo and dx * 0.5 + dy * 0.85 > r * 0.55:
                    c = lo
                px.set(x, y, c)


def trunk(px, t, rnd, x0, top, w):
    """A trunk with a lit edge, shaded side, bark marks, a knot and flared roots."""
    for y in range(top, GROUND):
        flare = max(0, (y - (GROUND - 8)) // 2)  # roots widen at the base
        for x in range(x0 - flare, x0 + w + flare):
            rel = x - x0
            if rel <= 0:
                c = t["trunk_hi"]
            elif rel >= w - 2:
                c = t["trunk_lo"]
            else:
                c = t["trunk"]
            px.set(x, y, c)
    for _ in range(w * 3):  # bark strokes
        bx = x0 + rnd.randint(1, w - 3)
        by = rnd.randint(top, GROUND - 4)
        for k in range(rnd.randint(2, 5)):
            px.set(bx, by + k, t["bark"])
    ky = rnd.randint(top + 20, GROUND - 25)  # knot
    kx = x0 + w // 2
    for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        px.set(kx + dx, ky + dy, t["bark"])
    px.set(kx - 1, ky, t["trunk_lo"])
    px.set(kx + 2, ky + 1, t["trunk_hi"])


def strip(name):
    t = THEMES[name]
    rnd = random.Random(23)
    px = Px()
    canopy = 72
    # hazy far tree line and thin far trunks (sky shows above them)
    x = 0
    while x < W:
        r = rnd.randint(9, 14)
        top = GROUND - 80 + rnd.randint(-8, 8)
        blob(px, x, top, r, t["far"], t["far_hi"])
        for yy in range(top, GROUND):
            for xx in range(x - r, x + r):
                px.set(xx, yy, t["far"])
        x += r + rnd.randint(3, 7)
    # trunks
    xs = []
    tx = 10
    while tx < W:
        xs.append(tx + rnd.randint(-4, 4))
        tx += rnd.randint(42, 58)
    for tx in xs:
        trunk(px, t, rnd, tx, canopy - 4, rnd.randint(8, 11))
    # canopy: a band of leafy clusters with a bumpy top against the sky
    for _ in range(int(W * 0.8)):
        cx = rnd.uniform(0, W)
        cy = rnd.uniform(20, canopy + 4)
        blob(px, cx, cy, rnd.uniform(9, 15), t["mid"], t["mid_hi"], t["mid_lo"])
    for _ in range(int(W * 0.05)):  # a few shaded pockets for depth
        blob(px, rnd.uniform(0, W), rnd.uniform(44, canopy), rnd.uniform(2, 4), t["mid_lo"])
    for _ in range(int(W * 0.2)):  # lit clusters on top
        blob(px, rnd.uniform(0, W), rnd.uniform(14, 40), rnd.uniform(6, 11), t["mid"], t["mid_hi"], t["mid_lo"])
    x = 0
    while x < W:  # lower fringe
        blob(px, x, canopy + 6 + rnd.randint(-3, 4), rnd.randint(5, 9), t["mid"], t["mid_hi"], t["mid_lo"])
        x += rnd.randint(8, 14)
    # light shafts below the canopy
    for bx in range(30, W, 120):
        for y in range(canopy + 8, GROUND):
            for w in range(14):
                x = int(bx + w - (y - canopy) * 0.3)
                if (x + y) % 2:
                    continue
                r, g, b, a = px.get(x, y)
                if a:
                    k = t["beam_a"]
                    px.set(x, y, tuple(int(c * (1 - k) + bc * k) for c, bc in zip((r, g, b), t["beam"])))
                else:
                    px.set(x, y, t["beam"] + (int(255 * t["beam_a"] * 0.6),))
    # hedge
    x = 0
    while x < W:
        r = rnd.randint(8, 14)
        blob(px, x, GROUND - 3, r, t["bush"], t["bush_hi"], t["bush_lo"])
        x += r + rnd.randint(4, 14)
    # grass and ground
    for y in range(GROUND - 1, H):
        for x in range(W):
            if y == GROUND - 1:
                c = t["grass_hi"]
            elif y < GROUND + 5:
                c = t["grass"]
            elif y == GROUND + 5:
                c = t["grass_hi"] if (x // 3) % 4 == 0 else t["grass"]
            else:
                c = t["ground_lo"] if (x * 7 + y * 3) % 11 == 0 else t["ground"]
            px.set(x, y, c)
    for _ in range(int(W * 0.4)):
        px.set(rnd.randrange(W), GROUND - 2, t["grass_hi"])
    for _ in range(int(W * 0.08)):
        px.set(rnd.randrange(W), rnd.randrange(GROUND + 5, H - 2), rnd.choice(t["dots"]))
    if t["fireflies"]:
        for _ in range(int(W * 0.05)):
            px.set(rnd.randrange(W), rnd.randrange(GROUND - 60, GROUND - 8), (230, 255, 150))
    return px.im


def preview(out):
    """Day and night strips over their skies, as the pane draws them."""
    sky = {"day": [(191, 227, 255), (233, 246, 255)], "night": [(24, 31, 58), (48, 58, 99)]}
    tiles = []
    for name in THEMES:
        s = strip(name)
        im = Image.new("RGBA", (360, 560))
        for y in range(560):
            f = y / 560
            c = tuple(int(a + (b - a) * f) for a, b in zip(*sky[name]))
            for x in range(360):
                im.putpixel((x, y), c + (255,))
        im.alpha_composite(s.crop((0, 0, 360, H)), (0, 560 - H))
        tiles.append(im)
    sheet = Image.new("RGB", (730, 560), (255, 255, 255))
    sheet.paste(tiles[0], (0, 0))
    sheet.paste(tiles[1], (370, 0))
    sheet.save(out)


if __name__ == "__main__":
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    for name in THEMES:
        strip(name).save(os.path.join(root, "src", "assets", f"scene-{name}.png"))
    if "--preview" in sys.argv:
        preview(os.path.join(root, "docs", "preview", "scene-preview.png"))
    print("ok")

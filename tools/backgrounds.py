"""Original pixel-art yard backgrounds (day for light mode, twilight for dark mode).

    python3 tools/backgrounds.py [outdir]

Layered like a parallax scene: sky, far tree line, near trees with trunks,
light shafts (twilight), round bushes, grass and ground. Drawn pixel by pixel
with a fixed seed so the art is stable between runs. 1 px = 1 sprite pixel.
"""
import math
import os
import random
import sys

from PIL import Image

W, H = 180, 330          # tall pane; pets walk on the ground band at the bottom
GROUND = H - 22          # feet line

THEMES = {
    "day": {
        "sky": [(191, 227, 255), (214, 238, 255), (233, 246, 255)],
        "far": (168, 212, 190), "far_hi": (186, 224, 202),
        "mid": (120, 186, 132), "mid_hi": (150, 206, 150), "mid_lo": (96, 160, 112),
        "trunk": (138, 104, 74), "trunk_lo": (112, 82, 58),
        "bush": (95, 174, 91), "bush_hi": (139, 210, 122), "bush_lo": (70, 140, 74),
        "grass": (124, 196, 107), "grass_hi": (155, 217, 138), "ground": (98, 164, 86), "ground_lo": (80, 140, 72),
        "dots": [(255, 200, 61), (244, 143, 160), (255, 255, 255)], "beam": None, "stars": False,
    },
    "twilight": {
        "sky": [(27, 35, 64), (36, 46, 82), (48, 58, 99)],
        "far": (44, 56, 92), "far_hi": (54, 68, 108),
        "mid": (31, 42, 72), "mid_hi": (42, 56, 90), "mid_lo": (24, 32, 58),
        "trunk": (36, 40, 66), "trunk_lo": (28, 30, 52),
        "bush": (30, 74, 58), "bush_hi": (47, 107, 78), "bush_lo": (22, 56, 46),
        "grass": (46, 94, 58), "grass_hi": (76, 143, 85), "ground": (32, 64, 44), "ground_lo": (26, 50, 36),
        "dots": [(255, 214, 120), (140, 200, 255)], "beam": (255, 236, 190), "stars": True,
    },
}


def blob(px, cx, cy, r, col, hi=None, lo=None):
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            if dx * dx + dy * dy <= r * r and 0 <= x < W and 0 <= y < H:
                c = col
                if hi and dx * -0.6 + dy * -0.8 > r * 0.45:
                    c = hi
                elif lo and dx * 0.5 + dy * 0.85 > r * 0.55:
                    c = lo
                px[x, y] = c


def scene(name):
    t = THEMES[name]
    rnd = random.Random(11)
    im = Image.new("RGB", (W, H))
    px = im.load()
    # sky: banded with ordered dithering between bands (classic pixel look)
    bands = t["sky"]
    for y in range(H):
        f = y / (GROUND - 40)
        i = min(len(bands) - 2, int(f * (len(bands) - 1)))
        local = f * (len(bands) - 1) - i
        for x in range(W):
            thr = ((x + y * 2) % 4) / 4
            px[x, y] = bands[i + 1] if local > 0.5 + (thr - 0.5) * 0.5 else bands[i]
    if t["stars"]:
        for _ in range(40):
            x, y = rnd.randrange(W), rnd.randrange(0, GROUND - 120)
            px[x, y] = (230, 236, 255) if rnd.random() < 0.7 else (255, 230, 170)
        blob(px, 140, 40, 9, (244, 236, 210), (255, 250, 232), (220, 210, 186))
    else:
        for cx, cy in ((36, 40), (128, 64)):
            for dx, dy, r in ((0, 0, 6), (7, -3, 7), (14, 0, 5)):
                blob(px, cx + dx, cy + dy, r, (255, 255, 255), None, (232, 244, 255))
    # far tree line: rounded crowns
    x = -6
    while x < W + 6:
        r = rnd.randint(8, 13)
        top = GROUND - int(92 * H / 330) + rnd.randint(-10, 8)
        blob(px, x, top, r, t["far"], t["far_hi"])
        for yy in range(top, GROUND):
            for xx in range(x - r, x + r):
                if 0 <= xx < W:
                    px[xx, yy] = t["far"]
        x += r + rnd.randint(2, 6)
    # far trunks (thin, hazy) under the far tree line
    for tx in range(6, W, 17):
        tx += rnd.randint(-3, 3)
        for y in range(GROUND - int(120 * H / 330), GROUND):
            for x in (tx, tx + 1):
                if 0 <= x < W:
                    px[x, y] = t["far_hi"] if t["stars"] else t["far"]
    # near trees: thick trunks rising into a continuous canopy
    trunks = []
    tx = 8
    while tx < W + 8:
        trunks.append(tx + rnd.randint(-3, 3))
        tx += rnd.randint(30, 40)
    for tx in trunks:
        w = int(rnd.randint(5, 7) * max(1, W / 240))
        for y in range(0, GROUND):
            for x in range(tx - w // 2, tx + w - w // 2):
                if 0 <= x < W:
                    edge = x == tx + w - w // 2 - 1
                    px[x, y] = t["trunk_lo"] if edge or (y % 9 == 0 and x == tx) else t["trunk"]
    canopy_y = int(H * 0.30)
    x = -10
    while x < W + 10:
        r = rnd.randint(12, 18)
        blob(px, x, canopy_y + rnd.randint(-14, 14), r, t["mid"], t["mid_hi"], t["mid_lo"])
        x += rnd.randint(9, 14)
    x = -10
    while x < W + 10:  # lower fringe of the canopy
        r = rnd.randint(6, 10)
        blob(px, x, canopy_y + 20 + rnd.randint(-4, 6), r, t["mid"], t["mid_hi"], t["mid_lo"])
        x += rnd.randint(10, 18)
    for y in range(0, canopy_y):  # canopy base colour, then leafy clusters on top
        for x in range(W):
            px[x, y] = t["mid_lo"]
    for _ in range(int(140 * W * canopy_y / (180 * 98))):
        cx, cy = rnd.uniform(-10, W + 10), rnd.uniform(-10, canopy_y + 4)
        blob(px, cx, cy, rnd.uniform(6, 13) * (1 + 0.4 * (cy / max(1, canopy_y))), t["mid"], t["mid_hi"], t["mid_lo"])
    x = -10
    while x < W + 10:  # re-draw the lower fringe over the clusters
        r = rnd.randint(7, 12)
        blob(px, x, canopy_y + 14 + rnd.randint(-4, 8), r, t["mid"], t["mid_hi"], t["mid_lo"])
        x += rnd.randint(9, 15)
    # light shafts through the canopy (both themes, stronger at twilight)
    beam = t["beam"] or (255, 255, 230)
    strength = 0.12 if t["beam"] else 0.18
    for bx in (40, 105, 160):
        for y in range(canopy_y, GROUND):
            for w in range(12):
                x = int(bx + w - (y - canopy_y) * 0.32)
                if 0 <= x < W and (x + y) % 2 == 0:
                    px[x, y] = tuple(int(c * (1 - strength) + bc * strength) for c, bc in zip(px[x, y], beam))
    # hedge of round bushes along the back of the ground
    x = -4
    while x < W + 6:
        r = rnd.randint(9, 15)
        blob(px, x, GROUND - 3, r, t["bush"], t["bush_hi"], t["bush_lo"])
        x += r + rnd.randint(2, 12)
    # grass and ground
    for y in range(GROUND - 1, H):
        for x in range(W):
            if y == GROUND - 1:
                px[x, y] = t["grass_hi"]
            elif y < GROUND + 4:
                px[x, y] = t["grass"]
            else:
                px[x, y] = t["ground_lo"] if ((x * 7 + y * 3) % 11 == 0) else t["ground"]
    for _ in range(70):  # tufts
        x = rnd.randrange(W)
        px[x, GROUND - 2] = t["grass_hi"]
    for _ in range(14):  # flowers / fireflies
        x, y = rnd.randrange(2, W - 2), rnd.randrange(GROUND + 5, H - 2)
        px[x, y] = rnd.choice(t["dots"])
    if t["stars"]:
        for _ in range(10):
            x, y = rnd.randrange(W), rnd.randrange(GROUND - 60, GROUND - 6)
            px[x, y] = (230, 255, 150)
    return im


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "src", "assets")
    os.makedirs(out, exist_ok=True)
    for name in THEMES:
        scene(name).save(os.path.join(out, f"yard-{name}.png"))
    print("ok")

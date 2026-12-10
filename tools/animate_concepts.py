"""First idle-animation test for the approved cast (cosy outline).

    python3 tools/animate_concepts.py
Frames: rest, head dip (head drops 1px, body squashes), rest, blink.
Writes docs/preview/idle-test.gif and idle-test.png (frame strip).
"""
import copy
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "tools"))
sys.path.insert(0, os.path.join(ROOT, "sprites", "concepts"))
import concepts  # noqa: E402
from styles import CAST5, INK, RIGS  # noqa: E402

NAMES = {"swifty": "Swifty Rick", "miso": "Miso", "biscuit": "Biscuit", "capy": "Capy", "frog": "Pickle"}
DUR = [520, 360, 520, 140]


def rows(spec):
    return [list(r.ljust(32, ".")[:32]) for r in spec["full"]]


def dip(g, box):
    x0, y0, x1, y1 = box
    out = copy.deepcopy(g)
    for y in range(y1, y0 - 1, -1):
        for x in range(x0, x1 + 1):
            if y + 1 < len(g) and g[y][x] != ".":
                out[y + 1][x] = g[y][x]
    for x in range(x0, x1 + 1):  # clear the top row the head moved out of
        if g[y0][x] != "." and (y0 == 0 or True):
            out[y0][x] = "." if y0 == 0 or g[y0 - 1][x] == "." else out[y0][x]
    for y in range(y0, y1 + 1):  # pixels the head vacated
        for x in range(x0, x1 + 1):
            if g[y][x] != "." and (y == y0 or g[y - 1][x] == ".") and out[y][x] == g[y][x] and y == y0:
                out[y][x] = "."
    return out


def blink(g, eyes):
    out = copy.deepcopy(g)
    bottom = max(y for _, y in eyes)
    for x, y in eyes:
        if y != bottom:
            # take the colour of the pixel above the eye
            out[y][x] = g[y - 1][x] if g[y - 1][x] not in ".KW" else out[y][x + 2]
        else:
            out[y][x] = "K"
    return out


def frames(pid):
    spec, rig = CAST5[pid], RIGS[pid]
    g = rows(spec)
    fs = [g, dip(g, rig["head"]), g, blink(g, rig["eyes"])]
    imgs = []
    for f in fs:
        s = dict(spec, full=["".join(r) for r in f])
        imgs.append(concepts.render(concepts.grid(s), spec["palette"], "cosy"))
    return imgs


def main():
    sc = 4
    T = 32 * sc
    allf = {pid: frames(pid) for pid in CAST5}
    # GIF: all pets side by side
    gif = []
    for i in range(4):
        fr = Image.new("RGBA", (len(CAST5) * (T + 8) + 8, T + 16), "#FBF7FF")
        for j, pid in enumerate(CAST5):
            fr.alpha_composite(concepts.tile(allf[pid][i], sc), (8 + j * (T + 8), 8))
        gif.append(fr.convert("RGB"))
    out = os.path.join(ROOT, "docs", "preview")
    gif[0].save(os.path.join(out, "idle-test.gif"), save_all=True, append_images=gif[1:], duration=DUR, loop=0)
    # strip: rows = pets, columns = frames
    f = ImageFont.truetype("DejaVuSans-Bold.ttf", 15)
    W, H = 150 + 4 * (T + 10), 40 + len(CAST5) * (T + 12)
    im = Image.new("RGBA", (W, H), "#FBF7FF")
    d = ImageDraw.Draw(im)
    for i, lab in enumerate(["rest", "head dip", "rest", "blink"]):
        d.text((150 + i * (T + 10), 12), lab, fill=INK, font=f)
    for j, pid in enumerate(CAST5):
        y = 36 + j * (T + 12)
        d.text((14, y + T // 2 - 8), NAMES[pid], fill="#E2342D", font=f)
        for i in range(4):
            im.alpha_composite(concepts.tile(allf[pid][i], sc), (150 + i * (T + 10), y))
    im.convert("RGB").save(os.path.join(out, "idle-test.png"))


if __name__ == "__main__":
    main()

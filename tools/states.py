"""Build every side-view state for the approved cast from the hand-drawn art.

    python3 tools/states.py

Animation comes from small "rig" operations on the hand-placed pixels (head
dips, blinks, leg lifts, tail flicks, hops), never from generated shapes.
Writes docs/preview/states-demo.gif and docs/preview/states-sheet.png.
"""
import copy
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "tools"))
sys.path.insert(0, os.path.join(ROOT, "sprites", "concepts"))
import concepts  # noqa: E402
from styles import ANCHORS, CAST5, INK, RIGS, SWIFTY_WING_UP  # noqa: E402

NAMES = {"swifty": "Swifty Rick", "miso": "Miso", "biscuit": "Biscuit", "capy": "Capy", "frog": "Pickle"}
PAD = 6  # rows of headroom above the art for hops, wings and Zs


class Pose:
    """Authored rows plus headroom, edited by rig ops, then rendered."""

    def __init__(self, pid):
        self.pid, self.spec, self.rig = pid, CAST5[pid], RIGS[pid]
        rows = [list(r.ljust(32, ".")[:32]) for r in self.spec["full"]]
        self.g = [["."] * 32 for _ in range(PAD)] + rows
        self.lift = 0
        self.zs = 0
        self.anchors = {k: list(v) for k, v in ANCHORS[pid].items()}

    def get(self, x, y):
        y += PAD
        return self.g[y][x] if 0 <= y < len(self.g) and 0 <= x < 32 else "."

    def set(self, x, y, ch):
        y += PAD
        if 0 <= y < len(self.g) and 0 <= x < 32:
            self.g[y][x] = ch

    def shift_box(self, box, dx, dy):
        x0, y0, x1, y1 = box
        src = copy.deepcopy(self.g)
        cells = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1) if src[y + PAD][x] != "."]
        for x, y in cells:
            self.set(x, y, ".")
        for x, y in cells:
            self.set(x + dx, y + dy, src[y + PAD][x])
        for a in self.anchors.values():
            if x0 <= a[0] <= x1 and y0 <= a[1] <= y1:
                a[0] += dx
                a[1] += dy
        return self

    def dip(self, n=1):
        return self.shift_box(self.rig["head"], 0, n)

    def close_eyes(self, happy=False):
        eyes = self.rig["eyes"]
        cols = sorted({x for x, _ in eyes})
        for x in cols:
            ys = sorted(y for ex, y in eyes if ex == x)
            fill = self.get(x - 1, ys[0])
            fill = fill if fill not in ".KW" else self.get(x + 1, ys[0])
            for y in ys:
                self.set(x, y, fill)
            if happy:  # ^ shape
                self.set(x, ys[0], "K")
                self.set(x - 1, ys[-1], "K")
                self.set(x + 1, ys[-1], "K")
            else:  # closed line
                self.set(x, ys[-1], "K")
                self.set(x - 1, ys[-1], "K")
        return self

    def legs_lift(self, group):
        if not self.rig.get("legs"):
            return self
        y0, y1, near, far = self.rig["legs"]
        cols = near if group == "near" else far
        for x in cols:
            for y in range(y0, y1 + 1):
                self.set(x, y - 1, self.get(x, y)) if y > y0 else None
            self.set(x, y1, ".")
        return self

    def tuck_legs(self):
        """Lying down: drop the leg rows so the body rests on the ground."""
        if self.rig.get("legs"):
            y0, y1, _, _ = self.rig["legs"]
        else:
            y0, y1 = self.rig["legrows"]
        del self.g[y0 + PAD:y1 + 1 + PAD]
        return self

    def flick_tail(self, dy=-1):
        if self.rig.get("tail"):
            self.shift_box(self.rig["tail"], 0, dy)
        return self

    def wing_up(self):
        for x, y in [(x, y) for y in range(7, 10) for x in range(11, 19) if self.get(x, y) == "D"]:
            self.set(x, y, "R")
        for x, y, ch in SWIFTY_WING_UP:
            self.set(x, y, ch)
        return self

    def render(self):
        return concepts.render(self.render_grid()[0], self.spec["palette"], "cosy")

    def render_grid(self):
        rows = ["".join(r) for r in self.g]
        spec = dict(self.spec, full=rows)
        g = concepts.grid(spec)
        dy = PAD + 6 + concepts.LAST_SHIFT - self.lift
        anchors = {k: [a[0], a[1] + dy] for k, a in self.anchors.items()}
        if self.lift:
            g = g[self.lift:] + [["."] * 32 for _ in range(self.lift)]
        if self.zs:
            top = min(y for y in range(32) if any(c != "." for c in g[y]))
            glyph = ["KKK", "..K", ".K.", "K..", "KKK"] if self.zs == 2 else ["KK", ".K", "K.", "KK"]
            x0, y0 = (27, max(0, top - 5)) if self.zs == 2 else (24, max(0, top - 3))
            for dy, row in enumerate(glyph):
                for dx, ch in enumerate(row):
                    if ch == "K" and g[y0 + dy][x0 + dx] == ".":
                        g[y0 + dy][x0 + dx] = "K"
        return g, anchors


def P(pid):
    return Pose(pid)


def lifted(p, n):
    p.lift = n
    return p


def hopper(pid):
    return pid in ("swifty", "frog")


def states(pid, raw=False):
    S = {}
    S["idle"] = [P(pid), P(pid).dip().flick_tail(), P(pid), P(pid).close_eyes()]
    if hopper(pid):
        S["walk"] = [P(pid), lifted(P(pid).flick_tail(1), 2), lifted(P(pid), 3), lifted(P(pid), 1)]
    else:
        S["walk"] = [P(pid).legs_lift("near"), lifted(P(pid).flick_tail(), 1),
                     P(pid).legs_lift("far"), lifted(P(pid), 1)]
    S["happy"] = [P(pid).close_eyes(True).dip(), lifted(P(pid).close_eyes(True).flick_tail(), 3),
                  lifted(P(pid).close_eyes(True).flick_tail(), 4), P(pid).close_eyes(True)]
    sleep = lambda: P(pid).tuck_legs().dip().close_eyes()  # noqa: E731
    S["sleep"] = [sleep(), sleep(), sleep()]
    S["sleep"][1].zs, S["sleep"][2].zs = 1, 2
    if pid == "swifty":
        S["fly"] = [lifted(P(pid).tuck_legs(), 4), lifted(P(pid).tuck_legs().wing_up(), 6),
                    lifted(P(pid).tuck_legs(), 5), lifted(P(pid).tuck_legs().wing_up().flick_tail(1), 5)]
    if raw:
        return S
    return {k: [f.render() for f in v] for k, v in S.items()}


DUR = {"idle": [520, 360, 520, 140], "walk": [160] * 4, "happy": [140, 120, 160, 260],
       "sleep": [700] * 3, "fly": [110] * 4}


def main():
    allst = {pid: states(pid) for pid in CAST5}
    out = os.path.join(ROOT, "docs", "preview")
    sc, T = 3, 96
    f = ImageFont.truetype("DejaVuSans-Bold.ttf", 14)
    # demo GIF: all five pets play each state twice in turn
    order = ["idle", "walk", "happy", "sleep"]
    frames, durs = [], []
    for st in order + ["fly"]:
        reps = 1 if st in ("sleep", "fly") else 2
        n = max(len(allst[p].get(st, allst[p]["idle"])) for p in CAST5)
        for _ in range(reps):
            for i in range(n):
                fr = Image.new("RGBA", (len(CAST5) * (T + 6) + 6, T + 30), "#FBF7FF")
                d = ImageDraw.Draw(fr)
                d.text((8, 4), st if st != "fly" else "fly (Swifty Rick)", fill=INK, font=f)
                for j, pid in enumerate(CAST5):
                    seq = allst[pid].get(st) or allst[pid]["idle"]
                    fr.alpha_composite(concepts.tile(seq[i % len(seq)], sc), (6 + j * (T + 6), 24))
                frames.append(fr.convert("RGB"))
                durs.append(DUR[st][i % len(DUR[st])])
    frames[0].save(os.path.join(out, "states-demo.gif"), save_all=True, append_images=frames[1:], duration=durs, loop=0)
    # frame sheet: one block per state; rows = pets, columns = frames, at 2x
    sc2, T2 = 2, 64
    blocks = [st for st in order + ["fly"]]
    W = 120 + 4 * (T2 + 4) + 20
    H = sum(26 + (len(CAST5) if st != "fly" else 1) * (T2 + 4) for st in blocks) + 10
    im = Image.new("RGBA", (W * 1, H), "#FBF7FF")
    d = ImageDraw.Draw(im)
    y = 6
    for st in blocks:
        d.text((8, y + 4), st, fill="#E2342D", font=f)
        y += 24
        for pid in CAST5:
            if st not in allst[pid]:
                continue
            d.text((8, y + T2 // 2 - 8), NAMES[pid], fill=INK, font=ImageFont.truetype("DejaVuSans.ttf", 12))
            for i, fimg in enumerate(allst[pid][st]):
                im.alpha_composite(concepts.tile(fimg, sc2), (120 + i * (T2 + 4), y))
            y += T2 + 4
    im.crop((0, 0, W, y + 6)).convert("RGB").save(os.path.join(out, "states-sheet.png"))


if __name__ == "__main__":
    main()

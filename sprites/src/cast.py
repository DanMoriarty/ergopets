"""The four launch pets on a 32x32 grid, facing right, drawn back to front.

Each pet has `draw(state, frame) -> Canvas`. Feet end on row 29 so pets line
up in the yard. Far-side legs and wings use depth=-1 (darker); parts in front
use line=True to get an inner contour. States: idle (4 frames), sleep (3).
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "tools"))
from pixel import Canvas  # noqa: E402

FRAMES = {"idle": 4, "sleep": 3}
DURATIONS_MS = {"idle": [500, 400, 500, 160], "sleep": [700, 700, 700]}


def eye(c, x, y, closed=False):
    if closed:
        c.px(x, y + 1, "o")
        c.px(x + 1, y + 1, "o")
        c.px(x - 1, y, "o")
    else:
        c.px(x, y, "e")
        c.px(x + 1, y, "w")
        c.px(x, y + 1, "e")
        c.px(x + 1, y + 1, "e")


def zzz(c, frame):
    glyph = ["zzz", ".z.", "zzz"]
    spots = [(23, 10 - 2 * frame)] + ([(27, 8 - 2 * frame)] if frame else [])
    for x, y in spots:
        for dy, row in enumerate(glyph):
            for dx, ch in enumerate(row):
                if ch == "z":
                    c.px(x + dx, y + dy, "z")


def paws(c, xs, y, w=2):
    for x in xs:
        for i in range(w):
            c.px(x + i, y, "h", 0)


# ---------------------------------------------------------------- Biscuit (dog)
def biscuit(state, f):
    c = Canvas()
    if state == "idle":
        br = 0.35 if f == 1 else 0
        tip = [(3, 10), (5, 8)] if f in (1, 2) else [(2, 11), (3, 8)]
        c.leg(9, 22, 10, 28, "c", depth=-1)
        c.leg(20, 22, 21, 28, "c", depth=-1)
        c.stroke([(6, 17), (4, 14)] + tip, "c", 2, 0)
        c.ellipse(13, 19, 8.5, 5.2 + br, "c")
        c.ellipse(8, 19.5, 4, 4.5, "c", line=True)
        c.ellipse(20, 20, 3.2, 4, "h")
        c.leg(6, 23, 7, 28, "c", line=True)
        c.leg(17, 23, 18, 28, "c", line=True)
        paws(c, (6, 17), 28)
        c.ellipse(20, 15.5, 3, 3.5, "c")
        c.ellipse(22.5, 11.5, 4.8, 4.3, "c", line=True)
        c.ellipse(26.5, 14, 3, 2.2, "h")
        c.poly([(18.3, 8), (21.6, 8.3), (21.8, 14.5), (19.6, 17), (17.6, 14.5)], "p", line=True)
        for x, y in ((28, 12), (28, 13), (29, 13)):
            c.px(x, y, "n", -1)
        c.px(29, 12, "n", 1)
        c.outline()
        eye(c, 23, 10, closed=(f == 3))
        for x in (26, 27, 28):
            c.px(x, 16, "o")
        c.px(27, 17, "k")
    else:
        b = 0.35 * (f % 2)
        c.stroke([(5, 27), (3, 25), (4, 22)], "c", 2, -1)
        c.ellipse(13, 24, 9, 4.6 + b, "c")
        c.ellipse(8, 24.5, 4, 3.8, "c", line=True)
        c.ellipse(16, 27.3, 5, 1.4, "h")
        c.leg(20, 27, 28, 28, "c", line=True)
        paws(c, (26,), 28, 3)
        c.ellipse(23, 22, 4.8, 4, "c", line=True)
        c.ellipse(27, 24, 2.6, 1.9, "h")
        c.poly([(18.6, 19), (21.6, 19.3), (21.8, 25), (19.6, 27), (17.6, 24.5)], "p", line=True)
        c.px(28, 22, "n", -1)
        c.px(29, 22, "n", 1)
        c.px(29, 23, "n", -1)
        c.outline()
        eye(c, 23, 20, closed=True)
        zzz(c, f)
    return c


# ---------------------------------------------------------------- Miso (cat)
def miso(state, f):
    c = Canvas()
    if state == "idle":
        br = 0.35 if f == 1 else 0
        tip = [(4, 8), (6, 6)] if f in (1, 2) else [(2, 9), (3, 6)]
        c.leg(10, 23, 11, 28, "c", depth=-1)
        c.leg(19, 23, 20, 28, "c", depth=-1)
        c.stroke([(7, 20), (4, 18), (3, 15), (2, 12)] + tip, "c", 2, 0)
        c.ellipse(13.5, 20, 7.5, 4.2 + br, "c")
        c.ellipse(9, 20.5, 3.6, 4.2, "c", line=True)
        c.ellipse(19, 20.5, 2.4, 3, "h")
        c.leg(7, 23, 8, 28, "c", line=True)
        c.leg(16, 23, 17, 28, "c", line=True)
        paws(c, (7, 16), 28)
        for x in (12, 14, 16):
            c.stroke([(x, 16), (x - 0.5, 18)], "p", 1, 0)
        c.stroke([(8, 18), (10, 19)], "p", 1, 0)
        c.stroke([(3, 13), (4, 13)], "p", 1, 0)
        c.stroke([(3, 9), (4, 10)], "p", 1, 0)
        c.poly([(17.2, 12), (17.6, 5.2), (21.2, 9.4)], "c")
        c.poly([(22, 9.4), (25.4, 5.2), (26.4, 12)], "c")
        c.ellipse(21.5, 13.5, 4.8, 4.2, "c", line=True)
        c.ellipse(24.2, 15.6, 2.4, 1.6, "h")
        c.ellipse(19, 16, 1.6, 1.3, "h")
        for x, y in ((18, 8), (18, 9), (25, 8), (24, 9)):
            c.px(x, y, "k")
        for x, y in ((20, 10), (22, 10), (21, 11)):
            c.px(x, y, "p", 0)
        c.outline()
        eye(c, 22, 12, closed=(f == 3))
        c.px(26, 14, "n")
        c.px(25, 16, "o")
        c.px(26, 16, "o")
    else:
        b = 0.35 * (f % 2)
        c.stroke([(6, 27), (12, 28), (19, 28)], "c", 2, -1)
        c.ellipse(13, 24.5, 8, 4.4 + b, "c")
        c.ellipse(9, 24.5, 3.6, 3.8, "c", line=True)
        for x in (11, 13, 15):
            c.stroke([(x, 21), (x - 0.5, 23)], "p", 1, 0)
        c.poly([(18.4, 21), (19, 15), (22.4, 19)], "c")
        c.poly([(23, 19), (26.2, 15), (27, 21)], "c")
        c.ellipse(22.5, 23, 4.8, 4, "c", line=True)
        c.ellipse(25, 25, 2.2, 1.5, "h")
        c.px(19, 18, "k")
        c.px(26, 18, "k")
        c.outline()
        eye(c, 22, 21, closed=True)
        c.px(27, 23, "n")
        zzz(c, f)
    return c


# ---------------------------------------------------------------- Capy (capybara)
CAPY_FUR = [(6, 15), (10, 14), (14, 15), (9, 19), (16, 18), (12, 21), (4, 20), (18, 14), (7, 23)]
CAPY_HEAD = [(17, 12.5), (19, 9.5), (23, 8.6), (28, 9.4), (30.6, 11.2), (30.6, 18.2), (28.6, 19.9), (21, 20.3), (17.4, 17.5)]


def capy(state, f):
    c = Canvas()
    if state == "idle":
        br = 0.35 if f == 1 else 0
        c.leg(9, 24, 11, 28, "c", depth=-1)
        c.leg(20, 24, 22, 28, "c", depth=-1)
        c.ellipse(7.5, 18, 6, 6.5, "c")
        c.ellipse(13, 19.5, 10, 6.8 + br, "c")
        c.ellipse(13, 25, 7, 1.6, "h")
        c.ellipse(7, 21, 4, 4.5, "c", line=True)
        c.leg(5, 24, 7, 28, "c", line=True)
        c.leg(17, 24, 19, 28, "c", line=True)
        for x, y in CAPY_FUR:
            c.tone(x, y, -1)
        c.poly(CAPY_HEAD, "c", line=True)
        c.ellipse(19.3, 9.6, 1.5, 1.7, "p")
        c.px(19, 9, "p", -2)
        c.outline()
        if f == 3:
            c.px(22, 12, "o")
            c.px(23, 12, "o")
        else:
            eye(c, 22, 11)
            c.px(22, 10, "p", -1)
            c.px(23, 10, "p", -1)
        c.px(29, 12, "n")
        c.px(30, 12, "n")
        for x in (27, 28, 29):
            c.px(x, 17, "o")
    else:
        b = 0.35 * (f % 2)
        c.ellipse(7.5, 23, 6, 5.5, "c")
        c.ellipse(13, 23.5, 10.5, 5.6 + b, "c")
        c.ellipse(13, 27.8, 7, 1.2, "h")
        for x, y in CAPY_FUR:
            c.tone(x, y + 5, -1)
        c.poly([(x, y + 8) for x, y in CAPY_HEAD], "c", line=True)
        c.ellipse(19.3, 17.6, 1.5, 1.7, "p")
        c.outline()
        eye(c, 22, 19, closed=True)
        c.px(29, 20, "n")
        c.px(30, 20, "n")
        for x in (27, 28, 29):
            c.px(x, 25, "o")
        zzz(c, f)
    return c


# ---------------------------------------------------------------- Swifty Rick (red swift)
def swifty(state, f):
    """Sleek cigar body, scythe wings crossing past a forked tail, tiny beak."""
    c = Canvas()
    sleep = state == "sleep"
    y = ((1 if f == 1 else 0) if not sleep else 1) + 2
    hx, hy = (22.5, 17.5) if sleep else (23, 15)
    c.poly([(10, 21 + y), (3, 26 + y), (6.5, 24.3 + y), (5, 28.5 + y), (11.5, 23.5 + y)], "p", depth=-1, flat=True)
    c.poly([(19, 15.5 + y), (12, 16.5 + y), (0.5, 20.5 + y), (13, 19 + y)], "p", depth=-1, flat=True)
    c.ellipse(15.5, 21 + y, 8.5, 4.4 + (0.35 * (f % 2) if sleep else 0), "c", angle=12)
    c.ellipse(hx, hy + y, 4.3, 3.7, "c")
    c.ellipse(hx + 2.2, hy + 2.6 + y, 1.9, 1.5, "h")
    c.poly([(20.5, 17 + y), (12, 18.5 + y), (0, 25 + y), (14, 21.5 + y)], "p", flat=True)
    c.stroke([(19, 17.6 + y), (12, 19 + y), (3, 23.8 + y)], "p", 1, 1)
    c.poly([(hx + 3.6, hy - 0.6 + y), (hx + 5.8, hy + 0.5 + y), (hx + 3.6, hy + 1.4 + y)], "b")
    c.outline()
    for x in (16, 19):
        c.px(x, 28, "o")
        c.px(x - 1, 29, "o")
        c.px(x + 1, 29, "o")
    ex, ey = int(hx + 1), int(hy - 1 + y)
    if sleep:
        eye(c, ex, ey, closed=True)
        zzz(c, f)
    else:
        eye(c, ex, ey, closed=(f == 3))
        for dx in (-1, 0, 1):
            c.px(ex + dx, ey - 1, "p", -2)
    return c


CAST = {
    "swifty": {"name": "Swifty Rick", "animal": "swift", "draw": swifty,
               "palette": {"c": "#E2342D", "p": "#8F1D1A", "h": "#FFF5EE", "b": "#FFC83D"}},
    "miso": {"name": "Miso", "animal": "cat", "draw": miso,
             "palette": {"c": "#F29A4A", "p": "#C5612A", "h": "#FFF1DC", "n": "#F48FA0", "k": "#F7A7B4"}},
    "biscuit": {"name": "Biscuit", "animal": "dog", "draw": biscuit,
                "palette": {"c": "#E3A75C", "p": "#8E5429", "h": "#FFF1DC", "n": "#3A2A2E", "k": "#F27C8A"}},
    "capy": {"name": "Capy", "animal": "capybara", "draw": capy,
             "palette": {"c": "#B07A4C", "p": "#7A5032", "h": "#CFA176", "n": "#3A2A2E"}},
}

PRESETS = {
    "dog": {
        "Beagle": {"c": "#F2E6D8", "p": "#B8692E", "h": "#FFFFFF", "n": "#2B1B1E", "k": "#F27C8A"},
        "Black lab": {"c": "#3E363A", "p": "#2E272A", "h": "#4C4247", "n": "#1A1012", "k": "#F27C8A"},
        "Golden": {"c": "#E8B04B", "p": "#C98A2E", "h": "#F6D58E", "n": "#2B1B1E", "k": "#F27C8A"},
        "Border collie": {"c": "#332D31", "p": "#332D31", "h": "#FFFFFF", "n": "#1A1012", "k": "#F27C8A"},
    },
    "cat": {
        "Ginger cat": {"c": "#F29A4A", "p": "#C5612A", "h": "#FFF1DC", "n": "#F48FA0", "k": "#F7A7B4"},
        "Grey tabby": {"c": "#A3A3AD", "p": "#6A6A78", "h": "#E6E6EC", "n": "#F48FA0", "k": "#F7A7B4"},
    },
}

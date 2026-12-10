"""The four launch pets, drawn as shapes on a 32x32 grid, facing right.

Each pet has `draw(state, frame) -> Canvas`. Ground is row 29 (feet end there),
so pets line up in the yard. States so far: idle (4 frames), sleep (3 frames).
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
    else:
        c.rect(x, y, x + 1, y + 1, "e")
        c.px(x + 1, y, "w")


def zzz(c, frame):
    """Sleep Zs drift up over the three frames."""
    glyph = ["zzz", ".z.", "zzz"]
    for i, (x, y) in enumerate([(23, 10 - 2 * frame), (27, 8 - 2 * frame)]):
        if i == 1 and frame == 0:
            continue
        for dy, row in enumerate(glyph):
            for dx, ch in enumerate(row):
                if ch == "z":
                    c.px(x + dx, y + dy, "z")


# ---------------------------------------------------------------- Biscuit (dog)
def biscuit(state, f):
    c = Canvas()
    if state == "idle":
        breathe = 0.4 if f == 1 else 0
        tail_tip = (1, 10) if f in (1, 2) else (3, 9)
        c.line([(6, 17), (3, 13), tail_tip], "c", 2)
        for x in (6, 9, 16, 19):
            c.rect(x, 23, x + 1, 28, "c")
        c.ellipse(13, 19.5, 8.5, 5 + breathe, "c")
        c.ellipse(19.5, 20.5, 3, 3.5, "h")
        c.ellipse(19, 16, 3, 3, "c")
        c.ellipse(22.5, 12, 5, 4.5, "c")
        c.ellipse(27, 14.5, 2.8, 2, "h")
        c.ellipse(19.5, 12.5, 2, 4.5, "p")
        c.rect(28, 12, 29, 13, "n")
        c.outline()
        eye(c, 23, 10, closed=(f == 3))
        c.px(29, 16, "o")
        c.px(28, 16, "o")
    else:  # sleep: lying down, head on paws
        b = 0.4 * (f % 2)
        c.line([(4, 27), (3, 24), (5, 22)], "c", 2)
        c.ellipse(13, 24.5, 9, 4.5 + b, "c")
        c.ellipse(16, 27, 5, 1.6, "h")
        c.rect(21, 27, 28, 28, "c")
        c.ellipse(23, 22.5, 4.8, 4, "c")
        c.ellipse(27, 24.5, 2.5, 1.8, "h")
        c.ellipse(20, 23, 2, 4, "p")
        c.rect(28, 23, 29, 24, "n")
        c.outline()
        eye(c, 23, 20, closed=True)
        zzz(c, f)
    return c


# ---------------------------------------------------------------- Miso (cat)
def miso(state, f):
    c = Canvas()
    if state == "idle":
        breathe = 0.4 if f == 1 else 0
        tip = [(4, 9), (6, 8)] if f in (1, 2) else [(3, 9), (4, 7)]
        c.line([(7, 21), (4, 18), (3, 13)] + tip, "c", 2)
        for x in (7, 10, 16, 19):
            c.rect(x, 24, x + 1, 28, "c")
        c.ellipse(13.5, 21, 7.5, 4.5 + breathe, "c")
        c.ellipse(19, 21, 2.5, 3, "h")
        c.poly([(16.5, 13), (17.5, 5.5), (21.5, 10)], "c")
        c.poly([(22, 10), (25.5, 5.5), (26.5, 13)], "c")
        c.px(18, 9, "p")
        c.px(25, 9, "p")
        c.ellipse(21.5, 14, 5.2, 4.5, "c")
        c.ellipse(24.5, 16.3, 2.2, 1.5, "h")
        for x in (10, 13, 16):
            c.rect(x, 17, x, 19, "p")
        c.rect(20, 10, 20, 11, "p")
        c.rect(22, 10, 22, 11, "p")
        c.outline()
        eye(c, 22, 12, closed=(f == 3))
        c.px(26, 15, "n")
        c.px(25, 17, "o")
    else:
        b = 0.4 * (f % 2)
        c.line([(6, 27), (12, 28), (20, 28)], "c", 2)
        c.ellipse(13, 24.5, 8, 4.5 + b, "c")
        for x in (9, 12, 15):
            c.rect(x, 21, x, 22, "p")
        c.poly([(18.5, 21), (19.5, 15.5), (22.5, 19)], "c")
        c.poly([(23, 19), (26, 15.5), (27, 21)], "c")
        c.px(20, 18, "p")
        c.px(25, 18, "p")
        c.ellipse(22.5, 23, 5, 4, "c")
        c.ellipse(25, 25, 2, 1.4, "h")
        c.outline()
        eye(c, 22, 21, closed=True)
        c.px(26, 24, "n")
        zzz(c, f)
    return c


# ---------------------------------------------------------------- Capy (capybara)
def capy(state, f):
    c = Canvas()
    if state == "idle":
        breathe = 0.4 if f == 1 else 0
        for x in (5, 9, 16, 20):
            c.rect(x, 24, x + 2, 28, "c")
        c.ellipse(13, 19, 10, 6.5 + breathe, "c")
        c.ellipse(13, 23.5, 7, 2, "h")
        c.ellipse(22.5, 13.5, 6, 4.5, "c")
        c.rect(25, 11, 29, 17, "c")
        c.ellipse(19.5, 9.8, 1.6, 1.6, "p")
        c.outline()
        c.px(29, 11, "o")
        c.px(29, 17, "o")
        if f == 3:
            c.rect(23, 12, 24, 12, "o")
        else:
            c.rect(23, 11, 24, 12, "e")
            c.px(24, 11, "w")
        c.rect(28, 12, 28, 13, "n")
        c.rect(27, 16, 28, 16, "o")
    else:
        b = 0.4 * (f % 2)
        c.ellipse(13, 23.5, 10.5, 5.5 + b, "c")
        c.ellipse(13, 27.3, 7, 1.3, "h")
        c.ellipse(23, 22, 5.5, 4.2, "c")
        c.rect(25, 20, 29, 26, "c")
        c.ellipse(20, 18.5, 1.6, 1.6, "p")
        c.outline()
        c.px(29, 20, "o")
        c.px(29, 26, "o")
        c.rect(23, 21, 24, 21, "o")
        c.rect(28, 21, 28, 22, "n")
        c.rect(27, 25, 28, 25, "o")
        zzz(c, f)
    return c


# ---------------------------------------------------------------- Swifty (red swift)
def swifty(state, f):
    c = Canvas()
    if state == "idle":  # perched
        bob = 1 if f == 1 else 0
        c.poly([(10, 22), (5, 28), (8, 26), (8, 30), (13, 24)], "p")
        c.rect(14, 25, 14, 28, "o")
        c.rect(17, 25, 17, 28, "o")
        c.ellipse(15.5, 18.5 + bob, 6, 7, "c")
        c.ellipse(19.5, 11.5 + bob, 4.8, 4.3, "c")
        c.ellipse(20.5, 15.5 + bob, 3, 2.8, "h")
        c.poly([(8, 13 + bob), (16, 14 + bob), (14, 20 + bob), (1, 29)], "p")
        c.poly([(23.5, 10.5 + bob), (26.5, 12 + bob), (23.5, 13.5 + bob)], "b")
        c.outline()
        for x in (13, 15, 16, 18):
            c.px(x, 29, "o")
        eye(c, 20, 10 + bob, closed=(f == 3))
    else:  # tucked up, head down
        b = 0.4 * (f % 2)
        c.poly([(9, 24), (3, 29), (8, 28), (7, 30), (12, 26)], "p")
        c.rect(14, 27, 14, 28, "o")
        c.rect(17, 27, 17, 28, "o")
        c.ellipse(15.5, 21.5, 7, 6 + b, "c")
        c.ellipse(20.5, 18, 4.3, 3.8, "c")
        c.ellipse(21, 21.5, 2.3, 1.8, "h")
        c.poly([(7, 17), (17, 18), (15, 23), (1, 29)], "p")
        c.poly([(24, 18), (26.5, 19.5), (24, 21)], "b")
        c.outline()
        for x in (13, 15, 16, 18):
            c.px(x, 29, "o")
        eye(c, 21, 16, closed=True)
        zzz(c, f)
    return c


CAST = {
    "swifty": {"name": "Swifty", "animal": "swift", "draw": swifty,
               "palette": {"c": "#E2342D", "p": "#A8201C", "h": "#FFF5EE", "b": "#FFC83D"}},
    "miso": {"name": "Miso", "animal": "cat", "draw": miso,
             "palette": {"c": "#F29A4A", "p": "#C9672A", "h": "#FFF1DC", "n": "#F48FA0"}},
    "biscuit": {"name": "Biscuit", "animal": "dog", "draw": biscuit,
                "palette": {"c": "#E0A458", "p": "#9A5B2E", "h": "#FFF1DC", "n": "#2B1B1E"}},
    "capy": {"name": "Capy", "animal": "capybara", "draw": capy,
             "palette": {"c": "#A9744A", "p": "#7A5032", "h": "#C8956A", "n": "#4A2E22"}},
}

# Make-your-pet presets (coat, ears/patches, chest), used for the recolour demo.
PRESETS = {
    "dog": {
        "Beagle": {"c": "#F2E6D8", "p": "#B8692E", "h": "#FFFFFF", "n": "#2B1B1E"},
        "Black lab": {"c": "#3A3236", "p": "#2B2427", "h": "#4A4045", "n": "#1A1012"},
        "Golden": {"c": "#E8B04B", "p": "#C98A2E", "h": "#F6D58E", "n": "#2B1B1E"},
        "Border collie": {"c": "#2F2A2E", "p": "#2F2A2E", "h": "#FFFFFF", "n": "#1A1012"},
    },
    "cat": {
        "Ginger cat": {"c": "#F29A4A", "p": "#C9672A", "h": "#FFF1DC", "n": "#F48FA0"},
        "Grey tabby": {"c": "#A3A3AD", "p": "#6E6E7A", "h": "#E6E6EC", "n": "#F48FA0"},
    },
}

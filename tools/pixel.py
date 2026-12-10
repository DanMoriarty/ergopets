"""Tiny pixel-art toolkit for ErgoPets sprites.

A sprite is a 32x32 grid. Each pixel has a *layer* (coat, patches, chest...)
and a *tone* (-2 deep, -1 shadow, 0 base, +1 light). Shapes are shaded as
lit volumes (light from top-left), parts drawn in front can get a dark inner
contour, and `outline()` adds the ink border. Colours come from one base
colour per layer; light and shadow tones are hue-shifted from it, so
"make your pet" recolours a pet by changing three base colours.
"""
import colorsys
import math

from PIL import Image

SIZE = 32
INK = "#2B1B1E"

LAYERS = {
    ".": "empty",
    "o": "outline",
    "c": "coat",
    "p": "patches",   # ears, stripes, wings, markings
    "h": "chest",     # chest, belly, muzzle, throat
    "e": "eyes",
    "w": "eye-shine",
    "n": "nose",
    "b": "beak",
    "k": "cheek",
    "z": "fx",
}
LAYER_INDEX = {k: i for i, k in enumerate(LAYERS)}
FLAT = set(".oewz")  # layers drawn in a single colour

_L = (-0.45, -0.7, 0.55)
_n = math.sqrt(sum(a * a for a in _L))
LIGHT = tuple(a / _n for a in _L)


def _tone(nx, ny, nz):
    d = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
    if d > 0.84:
        return 1
    if d < 0.30:
        return -1
    return 0


class Canvas:
    def __init__(self):
        self.l = [["."] * SIZE for _ in range(SIZE)]
        self.t = [[0] * SIZE for _ in range(SIZE)]

    # -- basic access
    def inb(self, x, y):
        return 0 <= x < SIZE and 0 <= y < SIZE

    def get(self, x, y):
        return self.l[y][x] if self.inb(x, y) else "."

    def px(self, x, y, l, tone=0):
        if self.inb(x, y):
            self.l[y][x] = l
            self.t[y][x] = tone

    def tone(self, x, y, tone):
        if self.inb(x, y) and self.l[y][x] != ".":
            self.t[y][x] = tone

    # -- shaded shapes
    def _paint(self, cells, l, depth, line):
        """cells: {(x,y): (nx,ny,nz)}. depth shifts tones darker (far side)."""
        before = {(x, y): self.l[y][x] for (x, y) in cells if self.inb(x, y)}
        for (x, y), n in cells.items():
            if self.inb(x, y):
                t = _tone(*n) if n else 0
                self.px(x, y, l, max(-2, min(1, t + depth)))
        if line:  # dark contour where this part overlaps something already drawn
            for (x, y) in before:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = (x + dx, y + dy)
                    if q not in cells and self.get(*q) not in ".o":
                        self.t[y][x] = -2
                        break

    def ellipse(self, cx, cy, rx, ry, l, depth=0, line=False, flat=False, angle=0):
        """angle in degrees, positive tilts the right end upward."""
        ca, sa = math.cos(math.radians(angle)), math.sin(math.radians(angle))
        cells = {}
        for y in range(SIZE):
            for x in range(SIZE):
                dx, dy = x + 0.5 - cx, y + 0.5 - cy
                u, v = (dx * ca - dy * sa) / rx, (dx * sa + dy * ca) / ry
                r2 = u * u + v * v
                if r2 <= 1:
                    cells[(x, y)] = None if flat else (u, v, math.sqrt(max(0.0, 1 - r2)))
        self._paint(cells, l, depth, line)

    def poly(self, pts, l, depth=0, line=False, flat=False):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        rx, ry = max(0.5, (max(xs) - min(xs)) / 2), max(0.5, (max(ys) - min(ys)) / 2)
        cells = {}
        for y in range(SIZE):
            for x in range(SIZE):
                if _inside(x + 0.5, y + 0.5, pts):
                    u, v = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
                    u, v = max(-1, min(1, u)) * 0.9, max(-1, min(1, v)) * 0.9
                    cells[(x, y)] = None if flat else (u, v, math.sqrt(max(0.0, 1 - u * u - v * v)))
        self._paint(cells, l, depth, line)

    def leg(self, x0, y0, x1, y1, l, depth=0, line=False):
        """Upright limb: shaded as a cylinder across its width."""
        cells = {}
        w = x1 - x0 + 1
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                u = ((x - x0 + 0.5) / w) * 2 - 1
                cells[(x, y)] = (u * 0.8, 0.1, math.sqrt(1 - (u * 0.8) ** 2))
        self._paint(cells, l, depth, line)

    def stroke(self, pts, l, w=1, tone=0):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0), 1) * 2)
            for i in range(n + 1):
                x = x0 + (x1 - x0) * i / n
                y = y0 + (y1 - y0) * i / n
                for dx in range(w):
                    for dy in range(w):
                        self.px(int(round(x - (w - 1) / 2 + dx)), int(round(y - (w - 1) / 2 + dy)), l, tone)

    def outline(self):
        """Ink every empty pixel that touches a filled one (4-neighbour)."""
        add = [
            (x, y)
            for y in range(SIZE)
            for x in range(SIZE)
            if self.l[y][x] == "."
            and any(self.get(x + dx, y + dy) not in ".oz" for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        ]
        for x, y in add:
            self.px(x, y, "o")


def _inside(x, y, pts):
    c, j = False, len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


# -- colour
def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))


def rgb2hex(r, g, b):
    return "#%02X%02X%02X" % tuple(int(round(max(0, min(1, c)) * 255)) for c in (r, g, b))


def ramp(base):
    """Hue-shifted tone ramp: shadows cooler and more saturated, lights warmer."""
    h, l, s = colorsys.rgb_to_hls(*hex2rgb(base))

    def shift(dh, dl, ds):
        hh = (h + dh) % 1.0
        return rgb2hex(*colorsys.hls_to_rgb(hh, max(0.04, min(0.97, l + dl)), max(0, min(1, s + ds))))

    def toward(target, amt):  # rotate hue the short way round toward target
        d = (target - h + 0.5) % 1.0 - 0.5
        return max(-amt, min(amt, d))

    return {
        -2: shift(toward(0.95, 0.035), -0.36 * l - 0.03, 0.02),
        -1: shift(toward(0.95, 0.018), -0.17 * l - 0.02, 0.02),
        0: base,
        1: shift(toward(0.12, 0.012), 0.30 * (1 - l), -0.03),
    }


def render(cv, palette):
    pal = {"o": INK, "e": INK, "w": "#FFFFFF", "z": INK, **palette}
    ramps = {k: ramp(v) for k, v in pal.items() if k not in FLAT}
    im = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    for y in range(SIZE):
        for x in range(SIZE):
            ch = cv.l[y][x]
            if ch == ".":
                continue
            col = pal[ch] if ch in FLAT else ramps[ch][cv.t[y][x]]
            im.putpixel((x, y), tuple(int(v * 255) for v in hex2rgb(col)) + (255,))
    return im


def render_layers(cv):
    """Indexed image: value = layer_index * 4 + (tone + 2). For runtime recolouring."""
    im = Image.new("P", (SIZE, SIZE), 0)
    for y in range(SIZE):
        for x in range(SIZE):
            ch = cv.l[y][x]
            im.putpixel((x, y), 0 if ch == "." else LAYER_INDEX[ch] * 4 + cv.t[y][x] + 2)
    return im

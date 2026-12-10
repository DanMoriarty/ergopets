"""Tiny pixel-art toolkit for ErgoPets sprites.

A sprite is a 32x32 grid of layer letters ('.' = empty). Shapes paint layers;
`outline()` then adds the chunky ink border automatically. Rendering maps
letters to colours, so recolouring a pet only means changing its palette.
"""
from PIL import Image

SIZE = 32
INK = "#2B1B1E"

# Layer letters. Recolourable layers come first.
LAYERS = {
    ".": "empty",
    "o": "outline",
    "c": "coat",
    "p": "patches",   # ears, stripes, wings, patches
    "h": "chest",     # chest, belly, muzzle, throat
    "e": "eyes",
    "w": "eye-shine",
    "n": "nose",
    "b": "beak",
    "k": "cheek",
    "z": "fx",        # sleep Zs and other effects
}
LAYER_INDEX = {k: i for i, k in enumerate(LAYERS)}


class Canvas:
    def __init__(self):
        self.g = [["."] * SIZE for _ in range(SIZE)]

    def px(self, x, y, l):
        if 0 <= x < SIZE and 0 <= y < SIZE:
            self.g[y][x] = l

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < SIZE and 0 <= y < SIZE else "."

    def ellipse(self, cx, cy, rx, ry, l):
        for y in range(SIZE):
            for x in range(SIZE):
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                    self.g[y][x] = l

    def rect(self, x0, y0, x1, y1, l):  # inclusive
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.px(x, y, l)

    def poly(self, pts, l):
        for y in range(SIZE):
            for x in range(SIZE):
                if _inside(x + 0.5, y + 0.5, pts):
                    self.g[y][x] = l

    def line(self, pts, l, w=1):
        """Thick polyline through pts, w = brush width in pixels."""
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1) * 2
            for i in range(n + 1):
                x = x0 + (x1 - x0) * i / n
                y = y0 + (y1 - y0) * i / n
                for dx in range(w):
                    for dy in range(w):
                        self.px(int(round(x - (w - 1) / 2 + dx)), int(round(y - (w - 1) / 2 + dy)), l)

    def outline(self):
        """Ink every empty pixel that touches a filled one (4-neighbour)."""
        add = []
        for y in range(SIZE):
            for x in range(SIZE):
                if self.g[y][x] == "." and any(
                    self.get(x + dx, y + dy) not in ".oz" for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                ):
                    add.append((x, y))
        for x, y in add:
            self.g[y][x] = "o"

    def text(self):
        return ["".join(r) for r in self.g]


def _inside(x, y, pts):
    c = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


def hex2rgba(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4)) + (255,)


def render(rows, palette):
    """rows: list of 32 strings; palette: layer letter -> hex."""
    im = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    pal = {"o": INK, "e": INK, "w": "#FFFFFF", "z": INK, **palette}
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != ".":
                im.putpixel((x, y), hex2rgba(pal[ch]))
    return im


def render_layers(rows):
    """Indexed image: pixel value = layer index, for runtime recolouring."""
    im = Image.new("P", (SIZE, SIZE), 0)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            im.putpixel((x, y), LAYER_INDEX[ch])
    return im

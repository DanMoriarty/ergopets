"""Build sprite sheets, layer masks, manifests and the cast preview sheet.

    python3 tools/build_sprites.py

Outputs per pet in sprites/<id>/:
  <id>.png         colour sheet, one row per state, one 32x32 cell per frame
  <id>.layers.png  same layout, indexed: layer index * 4 + tone (for recolouring)
  <id>.json        manifest: frames, durations, layers, default palette
Plus docs/preview/cast-preview.png for review.
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "tools"))
sys.path.insert(0, os.path.join(ROOT, "sprites", "src"))
from pixel import LAYERS, SIZE, render, render_layers  # noqa: E402
from cast import CAST, DURATIONS_MS, FRAMES, PRESETS  # noqa: E402

LAVENDER, SKY, GRASS, INK, RED = "#FBF7FF", "#BFE3FF", "#7CC46B", "#2B1B1E", "#E2342D"


def frames_for(pet):
    return {s: [pet["draw"](s, f) for f in range(n)] for s, n in FRAMES.items()}


def build_pet(pid, pet):
    out = os.path.join(ROOT, "sprites", pid)
    os.makedirs(out, exist_ok=True)
    fr = frames_for(pet)
    cols = max(FRAMES.values())
    sheet = Image.new("RGBA", (cols * SIZE, len(FRAMES) * SIZE), (0, 0, 0, 0))
    mask = Image.new("P", sheet.size, 0)
    mask.putpalette(sum(([i * 5 % 256] * 3 for i in range(256)), []))
    states = {}
    for r, (state, rows) in enumerate(fr.items()):
        for i, f in enumerate(rows):
            sheet.paste(render(f, pet["palette"]), (i * SIZE, r * SIZE))
            mask.paste(render_layers(f), (i * SIZE, r * SIZE))
        states[state] = {"row": r, "frames": len(rows), "durationsMs": DURATIONS_MS[state]}
    sheet.save(os.path.join(out, f"{pid}.png"))
    mask.save(os.path.join(out, f"{pid}.layers.png"))
    manifest = {
        "id": pid, "name": pet["name"], "animal": pet["animal"],
        "frameSize": SIZE, "groundRow": 29, "facing": "right",
        "sheet": f"{pid}.png", "layerSheet": f"{pid}.layers.png",
        "layers": list(LAYERS.values()),
        "layerEncoding": "layerSheet pixel = layerIndex * 4 + (tone + 2); tones -2 deep, -1 shadow, 0 base, 1 light",
        "recolourable": ["coat", "patches", "chest"],
        "palette": {LAYERS[k]: v for k, v in pet["palette"].items()},
        "states": states,
        "anchors": None,  # added with the remaining states
        "credit": "Ergoswift", "licence": "CC-BY-4.0",
    }
    with open(os.path.join(out, f"{pid}.json"), "w") as fh:
        json.dump(manifest, fh, indent=2)
    return fr


def font(size):
    try:
        return ImageFont.truetype("DejaVuSans-Bold.ttf", size)
    except OSError:
        return ImageFont.load_default(size=size)


def cell(img32, scale, ground=True):
    """One framed preview tile: sky, grass strip, pet at integer scale."""
    s = SIZE * scale
    t = Image.new("RGBA", (s, s), SKY)
    if ground:
        ImageDraw.Draw(t).rectangle([0, 30 * scale, s, s], fill=GRASS)
    t.alpha_composite(img32.resize((s, s), Image.NEAREST))
    return t


def preview(all_frames):
    sc, gap, left, top = 3, 10, 170, 70
    tile = SIZE * sc
    cols = 4 + 3
    W = left + cols * (tile + gap) + 40 + SIZE * 2 + 40
    rows = len(CAST) + 1
    H = top + rows * (tile + 44) + 30
    im = Image.new("RGBA", (W, H), LAVENDER)
    d = ImageDraw.Draw(im)
    d.text((20, 18), "ErgoPets · cast preview · 32×32 frames shown at 3×", fill=INK, font=font(24))
    x_sleep = left + 4 * (tile + gap)
    d.text((left, top - 22), "idle (4 frames)", fill=INK, font=font(15))
    d.text((x_sleep, top - 22), "sleep (3 frames)", fill=INK, font=font(15))
    d.text((left + cols * (tile + gap) + 20, top - 22), "1× / 2×", fill=INK, font=font(15))
    y = top
    for pid, pet in CAST.items():
        d.text((20, y + tile // 2 - 22), pet["name"], fill=RED, font=font(22))
        d.text((20, y + tile // 2 + 6), pet["animal"], fill=INK, font=font(14))
        frs = all_frames[pid]
        x = left
        for state in ("idle", "sleep"):
            for f in frs[state]:
                t = cell(render(f, pet["palette"]), sc)
                d.rectangle([x - 3, y - 3, x + tile + 2, y + tile + 2], fill=INK)
                im.alpha_composite(t, (x, y))
                x += tile + gap
        x += 10
        one = render(frs["idle"][0], pet["palette"])
        im.alpha_composite(cell(one, 1, False), (x, y))
        im.alpha_composite(cell(one, 2, False), (x, y + SIZE + 6))
        y += tile + 44
    # recolour demo
    d.text((20, y + tile // 2 - 22), "Presets", fill=RED, font=font(22))
    d.text((20, y + tile // 2 + 6), "recoloured", fill=INK, font=font(14))
    x = left
    demos = [("dog", n, CAST["biscuit"]) for n in PRESETS["dog"]] + [("cat", n, CAST["miso"]) for n in PRESETS["cat"]]
    for animal, name, pet in demos:
        f = all_frames["biscuit" if animal == "dog" else "miso"]["idle"][0]
        d.rectangle([x - 3, y - 3, x + tile + 2, y + tile + 2], fill=INK)
        im.alpha_composite(cell(render(f, PRESETS[animal][name]), sc), (x, y))
        d.text((x, y + tile + 6), name, fill=INK, font=font(12))
        x += tile + gap
    out = os.path.join(ROOT, "docs", "preview")
    os.makedirs(out, exist_ok=True)
    im.convert("RGB").save(os.path.join(out, "cast-preview.png"))


if __name__ == "__main__":
    allf = {pid: build_pet(pid, pet) for pid, pet in CAST.items()}
    preview(allf)
    print("built", ", ".join(CAST))

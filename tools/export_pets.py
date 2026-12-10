"""Export the approved cast to runtime data and PNG sprite sheets.

    python3 tools/export_pets.py

src/assets/pets.json : per pet, per state, frames as 32 letter rows plus
                       accessory anchors; palettes; durations; recolour slots.
                       The pane renders these with the cosy outline at runtime,
                       which is what makes "make your pet" recolouring possible.
sprites/<id>/<id>.png: colour sheet (one row per state) for docs and the zoo.
"""
import json
import os
import sys

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "tools"))
sys.path.insert(0, os.path.join(ROOT, "sprites", "concepts"))
import concepts  # noqa: E402
import states  # noqa: E402
from styles import CAST5, INK  # noqa: E402

INFO = {
    "swifty": {"name": "Swifty Rick", "animal": "swift", "canFly": True, "speed": 26, "birthday": "2000-03-14"},
    "miso": {"name": "Miso", "animal": "cat", "speed": 24, "birthday": "2000-04-22"},
    "biscuit": {"name": "Biscuit", "animal": "dog", "speed": 26, "birthday": "2000-07-08"},
    "capy": {"name": "Capy", "animal": "capybara", "speed": 14, "birthday": "2000-09-01"},
    "frog": {"name": "Pickle", "animal": "frog", "speed": 16, "small": True, "birthday": "2000-06-12"},
}
# make-your-pet: which palette letters each colour slot drives (d = far legs, derived)
RECOLOUR = {
    "dog": {"base": "biscuit", "slots": {"coat": "O", "ears": "E", "chest": "C"}, "derived": {"d": ["coat", -0.10]}},
    "cat": {"base": "miso", "slots": {"coat": "O", "ears": "D", "chest": "C"}, "derived": {"d": ["coat", -0.08]}},
}
PRESETS = {
    "dog": {
        "Beagle": {"coat": "#F2E6D8", "ears": "#B8692E", "chest": "#FFFFFF"},
        "Black lab": {"coat": "#3E363A", "ears": "#2E272A", "chest": "#5A4E54"},
        "Golden": {"coat": "#E8B04B", "ears": "#C98A2E", "chest": "#F6D58E"},
        "Border collie": {"coat": "#332D31", "ears": "#332D31", "chest": "#FFFFFF"},
    },
    "cat": {
        "Ginger cat": {"coat": "#F2A65A", "ears": "#D27A36", "chest": "#FFF1DC"},
        "Grey tabby": {"coat": "#A3A3AD", "ears": "#6A6A78", "chest": "#E6E6EC"},
    },
}


def main():
    out = {"frameSize": 32, "ink": INK, "durations": states.DUR, "pets": {}, "recolour": RECOLOUR, "presets": PRESETS}
    for pid in CAST5:
        S = states.states(pid, raw=True)
        st_out = {}
        sheet_rows = []
        for st, poses in S.items():
            frames = []
            row = []
            for pose in poses:
                g, anchors = pose.render_grid()
                frames.append({"rows": ["".join(r) for r in g], "anchors": anchors})
                row.append(concepts.render(g, CAST5[pid]["palette"], "cosy"))
            st_out[st] = frames
            sheet_rows.append(row)
        out["pets"][pid] = {**INFO[pid], "id": pid, "palette": CAST5[pid]["palette"], "states": st_out}
        cols = max(len(r) for r in sheet_rows)
        sheet = Image.new("RGBA", (cols * 32, len(sheet_rows) * 32), (0, 0, 0, 0))
        for r, row in enumerate(sheet_rows):
            for c, img in enumerate(row):
                sheet.paste(img, (c * 32, r * 32))
        d = os.path.join(ROOT, "sprites", pid)
        os.makedirs(d, exist_ok=True)
        sheet.save(os.path.join(d, f"{pid}.png"))
        with open(os.path.join(d, "pet.json"), "w") as fh:
            json.dump({"id": pid, "name": INFO[pid]["name"], "animal": INFO[pid]["animal"],
                       "sheet": f"{pid}.png", "frameSize": 32, "states": list(st_out),
                       "credit": "Ergoswift", "licence": "CC-BY-4.0"}, fh, indent=2)
    os.makedirs(os.path.join(ROOT, "src", "assets"), exist_ok=True)
    with open(os.path.join(ROOT, "src", "assets", "pets.json"), "w") as fh:
        json.dump(out, fh, separators=(",", ":"))
    print("exported", ", ".join(CAST5))


if __name__ == "__main__":
    main()

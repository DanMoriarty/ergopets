# Status log

Short checkpoint log, newest first. Any session should be able to resume from this file plus `docs/BRIEF.md` and `docs/DECISIONS.md`.

## Checkpoint 2 · 11 Dec 2026
**Done**
- Daniel's feedback on v1: too basic, and Capy looked like a potato. Swift renamed to Swifty Rick.
- Sprite art v2: shading, tone ramps, depth and anatomy (see DECISIONS). Previews: `docs/preview/cast-preview.png` and `docs/preview/before-after.png`.

**Waiting on Daniel**
- Approval of v2, or a decision to go the CC0-pack or paid-artist route (brief section 5; a paid artist needs his OK).

**Next:** unchanged from checkpoint 1.

**Tested:** the sprite build was run, and the previews were rendered and checked by eye. No automated tests yet.

## Checkpoint 1 · 10 Dec 2026
**Done**
- Repo scaffold: README, `LICENSE` (MIT, code), `LICENSE-ART` (CC BY 4.0, art), `docs/BRIEF.md` (the handoff pack), `docs/DECISIONS.md`.
- Free/premium architecture decided: open core plus a plug-in pack (see DECISIONS).
- Sprite pipeline: `tools/pixel.py` and `sprites/src/cast.py`, built by `python3 tools/build_sprites.py`. Output per pet: colour sheet, indexed layer sheet and JSON manifest.
- First pass of Swifty, Miso, Biscuit and Capy at 32×32: idle (4 frames) and sleep (3 frames), plus a preset recolour demo. Preview: `docs/preview/cast-preview.png`.

**Waiting on Daniel**
- Approval of, or changes to, the cast preview.

**Next**
1. Apply the preview feedback. Then draw walk/fly, sit, happy, play and perch, plus per-frame accessory anchors.
2. Step 3: renderer-agnostic engine with unit tests.

**Before going public:** review `docs/BRIEF.md`, which holds internal business notes, and trim or remove it.

**Tested:** the sprite build was run, and the preview sheet was rendered and checked by eye. No automated tests exist yet.

# Status log

Short checkpoint log, newest first. Any session should be able to resume from this file plus `docs/BRIEF.md` and `docs/DECISIONS.md`.

## Checkpoint 19 · 11 Dec 2026 · roaming pets on the website
- Daniel asked for: a pet that drops to the bottom when scrolling stops and is dizzy for a bit, the frog crawling the side of the page, both clickable (`site/critters.js`).
- Footer no longer names products or says "coming soon": Daniel is working on more than Magnetic Slicers, so reference Ergoswift generally, with "digital ergonomics". Footer wording is a draft (ergoswift.tools could not be fetched to match it). "Get ErgoPets" shows "Almost ready!" until there is a download.
- **Tested (run 11 Dec):** website tests 9 pass (tumble, click, frog at 1200 and 390 px, reduced motion). Screenshots checked.
- **Waiting on Daniel:** feedback; hosting OK.

## Checkpoint 18 · 11 Dec 2026 · website built (not published)
- Daniel approved website concept D ("Perfect!").
- Built in `site/` (`npm run build:site` -> `dist-site/`). The top yard runs on the add-in's engine and renderer: pets follow the pointer (`Yard.follow`), pat, ball, climb onto the tagline and buttons. Clips in `site/media/` come from `tools/record_clips.py` (real pane, mocked Office.js, illustrative spreadsheet, pet size Big).
- `tools/bundle_preview.py` makes a single-file copy to view without hosting.
- **Tested (run 11 Dec):** `npm test` 37 pass; `npm run test:e2e` 36 pass (6 are the website). Screenshots checked at 1200 and 390 px.
- **Before publishing:** pick hosting (needs Daniel's OK), replace the "Get ErgoPets" link with real install steps, re-record clips in real Excel, name check.

## Checkpoint 17 · 11 Dec 2026 · website concept D
- Daniel's feedback on A/B/C: dislikes B; likes the pixel/bubble style at the top only, used sparingly (too many tiles elsewhere); likes the whole crew on A; the site must show the Excel product and must not feel static or simple.
- Added concept D "Living yard" on the same canvas: moving crew, pat to react, three clips of the real pane (mocked Office.js, illustrative spreadsheet), night/wake scene, no tiles.
- **Waiting on Daniel:** feedback on D. Nothing built or published.
- **Tested (mockup only):** rendered locally at 1200 px and 390 px; pat, wake and clip switching clicked. No horizontal overflow.

## Checkpoint 16 · 11 Dec 2026 · website concepts
- Daniel's website direction: game-app feel rather than a professional add-in page, fun and kawaii first, room to add features later, may grow more social, can cross-promote other Ergoswift products.
- Three concepts on a design canvas (https://claude.ai/artifact/N9W6BuCdSiN7JtVtgqmTmj): A Press Start, B Pet Town, C Sticker Book. Mockups only; nothing built or published.
- **Waiting on Daniel:** which direction (or mix).
- **Tested:** no automated tests (mockups). Overview and concept A's hero checked by screenshot.

## Checkpoint 15 · 11 Dec 2026 · live weather
- Deployed the MET Norway relay to Daniel's Cloudflare account (`ergopets-weather`, free tier) through the dashboard. Checked live: Sydney forecast returned (24.8 °C, "fair_day"), CORS open, 3-hour cache header, bad coordinates → 400, other paths → 404.
- The pane now uses live weather (`provider: 'met-relay'`).
- **Tested:** `npm test` 36 pass; `npm run test:e2e` 30 pass. The e2e tests use a stand-in relay and check that only the relay is called, coordinates come from the time zone, a reload is served from cache, and the yard copes with the weather switched off or the relay down.
- **Next:** Daniel's go-ahead on the desktop companion setup (see FEASIBILITY).

## Checkpoint 14 · 11 Dec 2026 · weather, bowl, ground
- Built: raised ground, food bowl (fill, ring, pets come and eat), weather (yard effects, chip icon, today's card, time-zone location, opt-in precise), MET relay code (not deployed), `docs/UNINSTALL.md`, `docs/FEASIBILITY.md` (footer pane, roaming).
- **Tested (run 11 Dec):** `npm test` 36 pass (engine, build, weather). `npm run test:e2e` 28 pass, run twice; one flaky test made deterministic. Screenshots: `docs/preview/pane-weather-*.png`, `pane-bowl.png`.
- **Waiting on Daniel:** the weather data source (DECISIONS). Until then the yard shows plain day or night and makes no weather requests.

## Checkpoint 13 · 11 Dec 2026 · pane v2
- Daniel chose concept A (leaf button and chip), no talking, day/night by the clock, and loves climbing and interacting with the UI. Details are in DECISIONS.
- Built: scenery v2 (`tools/backgrounds.py` → `src/assets/scene-day.png` / `scene-night.png`); engine v2 (walls, perches, emotes, flyers, non-climbers); pane v2 (full-pane yard, chip, leaf, PetPhone apps, themes, pixel size).
- **Tested (run 11 Dec):** `npm test` 26 pass; `npm run test:e2e` 21 pass. Screenshots checked: `docs/preview/pane-day.png`, `pane-phone.png`, `pane-night.png`, `pane-night-phone.png`, `pane-climb.png`, `pane-wardrobe.png`.
- **Next for Daniel:** `npm stop`, `git pull`, `npm start` (the manifest changed earlier today), then the real-Excel checks.

## Checkpoint 12 · 11 Dec 2026 · first real-Excel run
- Daniel ran `npm start` on his PC: the pane loads in Excel, but it showed "Couldn't connect to Excel events". Cause: the manifest asked for `ReadDocument`; Excel's JS API needs `ReadWriteDocument`. Fixed. The pane now also shows the error code if registration ever fails.
- Party hat is birthday-only (see DECISIONS); the wardrobe pet picker now re-renders.
- Tests: 21 + 16 pass.
- Interface concepts on a design canvas (claude.ai artifact "ErgoPets interface concepts"): A PetPhone (light and dark), B Toy tray (dark), C Pocket journal (light). All are full-pane yards with pets at 1× on an original forest scene (`tools/backgrounds.py`). **Waiting on Daniel** to pick a direction and a pet size.
- **Daniel's feedback for the next build:** wants VS Code Pets-style pretty background art (that art has no licence, so we need an original scene); smaller pets roaming the bottom of the whole pane (no boxes on boxes); dark mode matching Office; a kawaii-but-elegant game-like UI ("Animal Crossing for Excel"). Concepts are being prepared for him to choose from.

## Checkpoint 11 · 11 Dec 2026 · local sideloading
- Daniel asked for the same workflow as Magnetic Slicer: a project folder where `npm start` launches Excel with the add-in.
- Added the standard Office tooling: `npm start` / `npm run start:web` / `npm stop` (office-addin-debugging), `npm run dev-server` (HTTPS on localhost:3000 with office-addin-dev-certs), committed `manifest.xml` for localhost (`npm run manifest` refreshes it; a test checks it's current).
- **Tested here:** the HTTPS dev server starts, installs the dev certificate and serves the pane over verified TLS. **Not tested here:** `npm start` opening Excel (no Excel in this sandbox), so that's the first manual check on Daniel's PC.

## Checkpoint 10 · 11 Dec 2026 · add-in built
Daniel: "continue until the add-in is built".

**Done**
- Sprite export with per-frame accessory anchors → `src/assets/pets.json`, `sprites/<id>/<id>.png` and `pet.json`.
- Engine (`src/engine/`): wander; nap after idle; wake on edit; selection peek with address bubble (rate-limited); pet, treat, ball (physics, chase, kick) and nap; fly vs walk; break nudge; pause; wardrobe unlocks and streaks.
- Pane (`src/pane/`): Yard, Pets (up to 4 in the yard), Make your pet (dog/cat, 6 presets, 3 colours, name, add, Save as picture), Wardrobe (6 items: 3 free, shades for a 7-day streak, scarf for 100 pats, Santa hat in December), Settings (reactions, nap delay, break nudge, two-click reset). Local storage only.
- Manifest template, Home-tab "Pet yard" button, icons, `tools/build.mjs`, `docs/SIDELOAD.md` with the real-Excel checklist.

**Tested (all run on 11 Dec 2026)**
- `npm test`: 20 pass (18 engine, 2 build/manifest).
- `npm run test:e2e`: 16 pass in headless Chrome with mocked Office.js, including proof that no values, ranges or `details` are read and nothing is written.
- Screenshots checked by eye: `docs/preview/pane-*.png`, `saved-picture.png`.
- **Not tested:** real Excel (needs hosting), Microsoft's manifest validator (it uploads the manifest externally).

**Waiting on Daniel**
- OK to set up free HTTPS hosting for sideloading (suggested: Cloudflare Pages from the private repo). Then the 6-step checklist in `docs/SIDELOAD.md`.

**Next (plan steps 6–8):** zoo template, `pet.json` schema and preview-GIF Action; website (board E) and final README (board F); front and rear views and sit; release candidate.

## Checkpoint 9 · 11 Dec 2026
- Daniel approved Biscuit and the idle base ("all good, continue").
- All side-view states built from the hand art with rig ops (`tools/states.py`; rigs in `sprites/concepts/styles.py`): idle (dip, tail flick, blink); walk (alternating leg lift and bob; Swifty Rick and Pickle hop); happy (^^ eyes, jump); sleep (legs tucked, eyes shut, Zs); fly for Swifty Rick (wing flap).
- Outputs: `docs/preview/states-demo.gif` and `docs/preview/states-sheet.png`.
- **Next:** front and rear views (sit, look-at-you, walk-away with the kawaii rear), a ball for play, then move everything into the sprite pipeline and start the engine.

## Checkpoint 8 · 11 Dec 2026
- **Approved by Daniel:** round-5 side views, cosy outline (see DECISIONS).
- Biscuit drawn in the approved style.
- First idle animation (rest, head dip, rest, blink) for all five: `python3 tools/animate_concepts.py` → `docs/preview/idle-test.gif` and `idle-test.png`.
- **Waiting on Daniel:** feedback on Biscuit and the idle motion.
- **Next:** richer motion in the girlypixels style (tail, wings and ears move separately), front and rear views, the remaining states (walk/fly, sit, sleep, happy, play), then move the approved art into the sprite pipeline (sheets, layer masks, manifests, anchors).

## Checkpoint 7 · 11 Dec 2026
- Daniel: Capy's head shape was wrong. Redrawn as a capybara head: big deep rectangle, flat top, blunt vertical muzzle, nostril at top front, eye high and back, tiny ear, long jaw.
- Frog named **Pickle** (agent's pick at Daniel's request; easy to change).
- Capy head approved ("so much better"); feet now point forward (they pointed backwards).
- **Waiting on Daniel:** cosy vs ink outline.

## Checkpoint 6 · 11 Dec 2026
- Daniel: round 4 "way better", but the legs were nubs and Capy was dome-shaped with no neck. Asked for a frog pet like ToffeeCraft's, smaller than the others.
- Round 5: longer legs with dark lower legs and near/far separation for all pets; Capy rebuilt with a raised head, neck and flat back; Miso's and Swifty Rick's legs lengthened.
- Frog added: an **original** design in the same spirit, not a near-copy, because ToffeeCraft's art can't be relicensed as our CC BY art. Name pending from Daniel.
- Render: `python3 tools/concepts.py ROUND5 round5-side.png "round 5 · legs, Capy neck, new frog"`.
- **Waiting on Daniel:** round-5 approval, cosy vs ink outline, and the frog's name.

## Checkpoint 5 · 11 Dec 2026
- Daniel chose V3 (cosy) and sent reference screenshots; his notes are in `docs/STYLE_REFERENCES.md`.
- Round 4: chubby kawaii side views of Swifty Rick, Miso and Capy, in cosy and ink outlines. Render: `python3 tools/concepts.py ROUND4 round4-side.png "round 4 · kawaii side views"` → `docs/preview/round4-side.png`.
- **Waiting on Daniel:** approval of the round-4 look, and cosy vs ink outline.

## Checkpoint 4 · 11 Dec 2026
- Route A chosen by Daniel: hand-placed pixels, a few style versions, for Swifty Rick, Miso and Capy only.
- Three directions drawn: V1 kawaii front (ink outline, flat), V2 desktop side (VS Code Pets / oneko-like), V3 cosy front (V1 drawings with coloured outlines and rim shading). Source: `sprites/concepts/styles.py`; render: `python3 tools/concepts.py` → `docs/preview/style-concepts.png`.
- **Waiting on Daniel:** pick a direction and give per-pet notes. Biscuit and the remaining animation states come after.

## Checkpoint 3 · 11 Dec 2026
- Daniel rejected v2: shading made "bubbles and tumours", and side-only views aren't enough.
- Root cause: pets built from geometric primitives with auto-shading per primitive, no agreed style target, agent self-approval, views never confirmed. Full review in the chat of 11 Dec.
- **Paused** sprite work until Daniel picks the art route, the views and a style reference. The v1/v2 code stays as the pipeline (sheets, manifests, recolour), not as the art.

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

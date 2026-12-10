# ErgoPets: handoff pack
**Written:** 10 Dec 2026. Supersedes the earlier "Ergoswift_ErgoPets_Claude_Handoff.md".
**Product:** ErgoPets. "Little companions for big spreadsheets." Pixel pets that live in Microsoft Excel, under the Ergoswift brand.
**Stage:** features approved, build not started. No repo yet, nothing published, A$0 spent.

## 1. Who and why
- **Founder:** Daniel, who runs Ergoswift (ergoswift.tools), a small Excel add-in business. The main product, Magnetic Slicers, is close to launch.
- **What ErgoPets is for:** a free, fun side project that builds brand awareness and earns GitHub stars for Daniel's CV.
- **What it must not do:** delay or touch the main products.

## 2. Decisions made by Daniel (10 Dec 2026)
1. **Build the agent's recommended first version** (feature list in section 4).
2. **Side pane first.** The Windows roaming companion comes second.
3. **Cast and names:** Swifty (red swift, the Ergoswift mascot), Miso (cat), Biscuit (dog), Capy (capybara).
4. **Repo:** under Daniel's personal GitHub account `DanMoriarty`, created **private** (suggested name `ergopets`). Going public is meant to happen at launch for stars, but only on Daniel's explicit go-ahead.
5. **Higher-resolution pets.** VS Code Pets are small on screen, which is why they use few pixels. ErgoPets show bigger, so use more pixels (spec in section 5).
6. **Own website**, fun and separate from ergoswift.tools. Proposed free host: GitHub Pages from the repo. That needs a public repo or a paid plan, so check this before relying on it.

## 3. Mockups (approved direction)
Design canvas: https://claude.ai/artifact/H7R5TemmGHAqffYsoa76tR (Daniel's account).

Boards:
- **A · Roam mode:** later; Windows companion.
- **B · Pet yard:** the side pane.
- **C · Make your pet:** interactive.
- **D · Wardrobe:** interactive.
- **E · ErgoPets website.**
- **F · GitHub README.**
- **Pixel pet:** shared component.

The mockups use 16×16 placeholder sprites. Replace them with the higher-resolution art in section 5.

Visual language:
- **Fonts:** Pixelify Sans for display, Nunito for UI.
- **Ink:** #2B1B1E.
- **Ergoswift red:** #E2342D.
- **Lavender ground:** #FBF7FF.
- **Sky:** #BFE3FF.
- **Grass:** #7CC46B.
- **Sunny:** #FFC83D.
- **Chunky style:** 2–3 px ink borders and hard offset shadows.

## 4. First-version scope (approved)
**Home:** an Office.js side pane ("Pet yard") that works in Excel on Windows, Mac and the web.
- A yard scene with the pets.
- Tabs: Yard / Pets / Wardrobe / Settings.

**Reactions.** These use event signals only. They never read, store or send cell values.
- Pets sleep after idle and wake on worksheet edits.
- Now and then a pet trots to look at the selected cell.
- An optional break nudge, about every 50 minutes, on a timer.
- Not in this version: cheering when an error is fixed. It needs value reads, so it's deferred and would be opt-in.

**Interactions:**
- Pet (click), treat, throw ball, nap.
- Buttons in the pane, plus a few ribbon commands if cheap: show/hide, pause.

**Make your pet:**
- Animal: dog or cat at first.
- Preset looks: Beagle, Black lab, Golden, Border collie, Ginger cat, Grey tabby.
- Three colour slots: coat, ears/patches, chest.
- A name.
- "Save as picture" (PNG download) for sharing.
- Not in this version: picking colours from a photo. It would run locally; it's deferred.

**Wardrobe** (about six items, earned not bought):
- **Free:** party hat, flower, bow tie.
- **Earned:** shades (7-day streak), scarf (pet 100 times).
- **Seasonal:** Santa hat in December.
- The Ergoswift beanie for customers (board D) is deferred; it isn't in this version.

**Persistence:** local only, in add-in storage. Never write pet state into the workbook: it pollutes files and can clear undo history.

**Community "zoo":**
- `pets/<id>/` folders, each with a sprite sheet and `pet.json` (name, animal, personality, credit).
- Contributions come by pull request.
- A GitHub Action renders a preview GIF on each PR.

**Website:** a single-page site in the style of board E.
- No in-browser pixel editor yet.

**Deferred:**
- Roam mode, the Windows companion.
- More species.
- Photo colour pick.
- The error-fixed cheer.
- The Ergoswift customer beanie.
- The in-browser pixel editor.
- Multiple pets interacting with each other.

**Rejected:**
- Hunger and guilt mechanics.
- Paid cosmetics: they clash with the open-source pitch.

## 5. Sprite spec (new: higher resolution)
- **Base grid: 32×32 px per frame.** Typical on-screen size is 64–96 px, at a 2× or 3× integer scale with nearest-neighbour scaling. Keep 16×16 only as a possible "mini" mode.
- **Animation states, 3–6 frames each:** idle, walk, sit, sleep, happy/jump, play (ball). The swift gets fly and perch instead of walk.
- **Layered, palette-swappable art,** so "make your pet" works at the higher resolution:
  - layers: outline, coat, ears/patches, chest, eyes;
  - each layer is either a separate mask or an indexed palette, recoloured at runtime.
- **Accessories:** 32×32 overlays. Each frame of each pet carries anchor points (head, eyes, neck), which may move per frame.
- **Format:** PNG sprite sheets plus a JSON manifest (frames, durations, anchors). Use the same format for zoo contributions.
- **Art source and licensing:**
  - All art is original. Never ship VS Code Pets art: its artists are credited, but no licence is stated for the artwork.
  - First attempt: agent-drawn sprites. Show Daniel one preview sheet per pet before animating everything.
  - If quality falls short, options are CC0 packs (verify each licence) or a paid artist. A paid artist needs Daniel's approval.
- **Licensing of the project:** code MIT; art CC BY 4.0, credited in each `pet.json`.

## 6. Verified technical and licence facts (Dec 2026)
- **vscode-pets** (github.com/tonybaloney/vscode-pets): code MIT, about 4.2k stars. Its artwork has no stated licence. Reuse code and ideas (state machines, ball physics) with the MIT notice; never reuse its art.
- **Desktop-Pets** (LGaben): 3 stars and a contradictory licence (MIT tag, "personal use" in the README). Its sprites are taken from vscode-pets. Reference only.
- **Office.js cannot draw over the worksheet grid.** Microsoft advises against using dialog boxes over the document; a dialog is a separate window. Roaming needs a native Windows companion (layered, transparent, click-through window) distributed outside the Microsoft store (GitHub Releases, maybe winget later).
- **`Office.addin.showAsTaskpane()` is ignored for Marketplace add-ins since 23 Feb 2026.** Don't rely on opening the pane automatically.
- **Excel events:** check selection-changed, worksheet-changed and calculated events against current Microsoft docs before relying on them. Don't poll cell contents.
- **Prior art:** Excel Tamagotchi .xlsm games, and Chrome and desktop pets. No polished Excel pets add-in was found in a quick search.
- **Not done yet:** a check that the name "ErgoPets" isn't already taken.

## 7. Environment and ways of working
- **Daniel's laptop is dead.** He works from another PC that has only a browser, Excel and Claude. GitHub is the source of truth; push after every session.
- **Agent sandbox:** Linux, with Node 22, Python 3.13 and git. It can't run Excel or Windows apps. Use automated tests with a mocked Office.js, plus a browser harness driven by Playwright. A public repo later gets free Windows GitHub Actions runners, useful for smoke-testing the roaming companion.
- **Daniel's standing preferences:**
  - He picks the features. Present options and get his OK before starting new feature work.
  - He doesn't want to hand-test obvious bugs. Cover most testing with automation before anything reaches him, then give him short manual checks only for what truly needs real Excel.
  - Names must be descriptive and understandable at first hearing.
  - Keep costs, his time and token use low.
- **Isolation.** Don't touch these private repos:
  - `Excel_Magnetic_Slicer`;
  - `Excel_Data_Workspace`;
  - `Ergoswift_Website`, other than a possible later "ErgoPets" link, with approval.
- **Ask Daniel before:**
  - spending money;
  - making the repo public;
  - publishing the site or a Marketplace listing;
  - sending anything externally;
  - anything irreversible.
- **Sideloading for real-Excel testing** needs the add-in files on an HTTPS address. Find a free option that fits a private repo, and propose it before setting it up.

## 8. Suggested build plan
1. **Set up the repo.** Create `DanMoriarty/ergopets` (private). Add the README skeleton, licence files, `docs/STATUS.md` (checkpoint log) and `docs/DECISIONS.md`.
2. **Sprites.** Draw Swifty, Miso, Biscuit and Capy at 32×32: idle and sleep first. Send Daniel the preview sheet for approval, then do the remaining states and the accessory anchors.
3. **Engine.** Write a renderer-agnostic pet engine: state machine, movement, ball and interactions, unit-tested. Keep it independent of Office so the future Windows companion can reuse it.
4. **Side pane.** Yard, pets, wardrobe and settings, plus the Excel event adapter and local persistence. Test with mocked Office.js and Playwright.
5. **Make your pet,** wardrobe unlocks and Save as picture.
6. **Zoo.** Pet template, `pet.json` schema validation, and a preview-GIF Action.
7. **Website** (board E) and the final README (board F).
8. **Release candidate.** Manifest, sideload instructions, a short real-Excel checklist for Daniel, and a demo-clip storyboard. Then ask Daniel for the publication go-ahead.

## 9. Handoff prompt (paste into the new project together with this file)
See the end of the chat reply that delivered this pack.

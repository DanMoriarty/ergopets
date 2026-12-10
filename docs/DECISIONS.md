# Decisions

Newest first. "Daniel" = founder decision; "Agent" = reversible engineering call made by the build agent.

## 2026-12-11 · Swift renamed "Swifty Rick" (Daniel)
The pet id stays `swifty`; the display name is "Swifty Rick".

## 2026-12-11 · Sprite art v2: shaded pixel art (Agent, after Daniel's feedback)
Daniel found v1 too basic ("like a child drew them"; Capy "looks like a potato"). v2 adds: per-part volume shading lit from the top left; a 4-tone ramp per layer (deep, shadow, base, light) with hue-shifted shadows and lights; darker far-side legs and wings; inner contour lines where parts overlap; and real anatomy (capybara: long blunt head, high-set eyes, high rump; swift: cigar body, scythe wings, forked tail, tiny beak). Recolouring still needs only one base colour per layer, because the ramps are derived from it.

## 2026-12-10 · Free and premium editions: open core plus a plug-in pack (Agent)
Daniel wants the free edition as a public MIT repo and paid extras from a private repo, and left the architecture to the agent.

**Chosen:** the public repo `ergopets` is the only copy of the product. The private repo (working name `ergopets-premium`) is **not a fork or clone**. It is a content-and-feature pack that depends on the public packages at a pinned version and plugs in through a small, documented extension API in the public engine:
- `registerPack({ pets, accessories, scenes, features })`. Packs add things; they never patch core code.
- The pane looks for an installed pack at start-up and works fully without one.
- Fixes go one way: they land in the public repo and the premium repo bumps its pinned version. Nothing has to be synced back.
- The premium build ships as its own add-in build (public core + pack bundled together), so customers install one thing.

**Why not a fork:** two copies of the core means every fix is merged twice and the copies drift. **Why not a downloadable add-on into the free add-in:** Office add-ins can't safely load code fetched at runtime from outside their own origin, so a pack bundled into a separate premium build is simpler and passes store review.

**Effect on the free build now:** only that the engine keeps pets, accessories and scenes in registries instead of hard-coded lists. No premium work starts until Daniel picks premium features.

**Note for Daniel:** the brief (section 4) rejected *paid cosmetics* because they clash with the open-source pitch. Which features become premium is Daniel's call; this architecture works either way.

## 2026-12-10 · Repo and brief (Daniel)
- Repo `DanMoriarty/ergopets`, private until Daniel gives the go-ahead to go public at launch.
- Features, cast names, "side pane first" and the 32×32 sprite spec are approved; see `docs/BRIEF.md`.

## 2026-12-10 · Sprite pipeline (Agent)
Sprites are authored as text pixel maps in `sprites/src/*.py`, one character per pixel, where each character is a layer (outline, coat, patches, chest, eyes and so on). A script turns them into PNG sheets plus a JSON manifest. Why: diff-able in git, easy to edit by hand or by agent, and the layer letters give the palette-swap masks "make your pet" needs for free.

# Task 16 — developer: Build the broadcast race screen

**Owner:** developer
**Created by:** Producer
**Depends on:** 13 APPROVED (`reviews/15-review-race-engineer-v1.md`) and the broadcast design APPROVED (`reviews/19-review-game-designer-v2.md` or later). Do not
start before the producer notifies you. The producer will list the exact approved files here.

## Goal
Upgrade the race screen with the live track map, timing tower, pop-ups, radio card and
synthesized audio. Implement the approved mapping and design exactly, and leave every
simulation result unchanged.

## Inputs
**Approved set (producer, 2026-11-30):**
- Mapping: `output/race-engineer/track-mapping.md`, APPROVED in `reviews/15-review-race-engineer-v1.md`.
  No `display-params.json` exists, so there is nothing extra to copy.
- Design: `output/game-designer/design-doc-v4.md`, APPROVED in `reviews/19-review-game-designer-v2.md`.
  `design-doc-v3.md` is superseded; do not build from it.
- Sim params: unchanged. `output/developer/params.json` must still equal `output/race-engineer/params-v2.json`.
- Reference build for the golden check: commit `ab33796`.

General rule:
- Approved `output/race-engineer/track-mapping*.md` (+ `display-params*.json` if present)
- Approved `output/game-designer/design-doc-v4.md` (see above)
- `output/developer/` at commit `ab33796` (current approved build)
- `tasks/00b-brief-broadcast-upgrade.md`, `roles/developer.md`

## Expected output
- Updated `output/developer/index.html`, `style.css`, `game.js`, plus new rendering/audio
  modules if needed (e.g. `map.js`, `audio.js`). `sim.js` changes are limited to exposing data.
- `output/developer/display-params.json` copied by script if the Race Engineer created one
- Updated `output/developer/BUILD_NOTES.md`

## Acceptance criteria
- [x] **Sim unchanged:** `diff output/race-engineer/params-v2.json output/developer/params.json` is
      empty, and `node output/developer/sim.test.mjs` exits 0 without editing any existing assertion.
- [x] **Golden check:** add a test that, for at least 20 seeds × 3 difficulties with fixed inputs,
      compares classification, lap times and stops with the output of `sim.js` at `ab33796`.
      They must be identical. Record in BUILD_NOTES how the reference output was produced.
- [x] **No asset files:** there are no audio or image files in `output/developer/`, and no
      `fetch` or `<audio>` or `<img>` loads apart from local JS/CSS/JSON. All sound comes from Web
      Audio plus `speechSynthesis`.
- [x] **First-click gating:** no `AudioContext` is created or resumed and no `speak()` call is
      made before the first user gesture. Verify this with a scripted check or a code reference.
- [x] **Reduced motion:** the page behaves exactly as design v3 specifies under emulated
      `prefers-reduced-motion: reduce` (headless Chrome emulation is acceptable).
- [x] **Map spacing:** an automated check compares the on-screen dot spacing for 2 cars with the
      mapping formula, within the tolerance the mapping doc states.
- [x] **Static:** the page opens from `file://` with zero console errors and zero network requests
      in Chrome. Record a full race time at Normal speed; it must still be 2–5 minutes.
- [x] **Design tests:** every new design v3 Given/When/Then test, and every v2 test, passes.
      BUILD_NOTES lists each one with PASS and how it was checked, and no check passes
      unconditionally.
- [x] **No official F1 material:** no official F1 names, fonts, logos or liveries anywhere; only
      system font stacks are used.
- [x] **Commits:** Conventional Commits, made locally, with no AI mentions.

## Status
done (2026-11-30). Deliverables in `output/developer/`; evidence, test outputs and interpretations in `output/developer/BUILD_NOTES.md`.

## Blockers
none. Interpretations where the mapping and design wording differ (e.g. B2: a car more than about 5.9 s
behind the leader drives the pit lane after the S/F boundary) are listed in BUILD_NOTES.md.

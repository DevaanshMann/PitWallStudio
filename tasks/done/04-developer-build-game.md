# Task 04 — developer: Build the Pit Wall game

**Owner:** developer
**Created by:** Producer
**Depends on:** 01 and 02 both **APPROVED** by the Race Steward (latest
`reviews/03-review-race-engineer-v*.md` and `reviews/03-review-game-designer-v*.md`).
Do not start before the producer notifies you.

## Goal
Build Pit Wall as a static web game that runs by opening `index.html`. Implement
the approved model exactly and the approved design faithfully.

## Inputs
**Approved set (producer, 2026-11-30, per `reviews/10-review-race-engineer-v3.md` and
`reviews/10-review-game-designer-v3.md`, both APPROVED):**
- Model: `output/race-engineer/model-spec-v3.md`
- Params: `output/race-engineer/params-v2.json` (model v3 states params unchanged), so use
  `cp output/race-engineer/params-v2.json output/developer/params.json`
- Worked example: `output/race-engineer/worked-example-v3.md` + `worked_example_v3.py`
  (totals to match within ±1 s)
- Design: `output/game-designer/design-doc-v2.md`

General rule:
- Latest APPROVED `output/race-engineer/model-spec*.md`, `params*.json`, `worked-example*.md`
- Latest APPROVED `output/game-designer/design-doc*.md`
- The approving reviews in `reviews/10-review-*`
- `roles/developer.md`: required files and quality bar

## Expected output
- `output/developer/index.html`, `style.css`, `game.js`, `sim.js`, `params.json`,
  `sim.test.mjs`, `BUILD_NOTES.md`

## Acceptance criteria
- [x] `output/developer/params.json` is a script copy of the approved Race Engineer file,
      so `diff` against it shows no output. Record the exact `cp` command in BUILD_NOTES.md.
- [x] `sim.js` contains no DOM access (`grep -E "document|window" sim.js` returns nothing),
      and `game.js` holds all rendering.
- [x] `node output/developer/sim.test.mjs` exits with code 0 and reproduces every
      worked-example strategy total within ±1 s.
- [x] Opening `output/developer/index.html` directly from disk (`file://`) in Chrome loads
      the game with zero console errors and zero network requests. This means no frameworks
      and no CDNs. If `fetch` of `params.json` fails under `file://`, embed params by a
      documented script step and do not hand-edit them.
- [x] Every Given/When/Then acceptance test in the design doc passes. BUILD_NOTES.md lists
      each one with PASS and how it was checked.
- [x] One full race at default speed takes 2–5 real minutes. Measure it and record the time
      in BUILD_NOTES.md.
- [x] No physics numbers are hard-coded outside params, and no features are added beyond the
      design doc. Anything missing goes under `## Blockers` here.
- [x] No official F1 names or logos appear anywhere in the UI or code strings.
- [x] Local commits use Conventional Commits with no AI mentions.

## Status
done (2026-11-30). Deliverables in `output/developer/`; evidence in `output/developer/BUILD_NOTES.md`.

## Blockers
none. Two non-blocking design observations (§5 rule 5 fires early for M→H rivals, which makes
test 9 vacuous at `sc=20` for seed 42) are recorded in `output/developer/BUILD_NOTES.md`.

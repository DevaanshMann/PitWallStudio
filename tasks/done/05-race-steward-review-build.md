# Task 05 — race-steward: Review the game build (04)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 04 in `tasks/done/`

## Goal
Verify that the built game runs as a static page, matches the approved model and
design, and meets the boss's brief.

## Inputs
**Approved set (per reviews/10-*):** `output/race-engineer/model-spec-v3.md`, `params-v2.json`,
`worked-example-v3.md` + `worked_example_v3.py`, and `output/game-designer/design-doc-v2.md`.
The Developer reports in BUILD_NOTES.md that design test 9 is vacuous at seed 42 / SC lap 20.
Judge whether that test is still meaningfully verified.

General rule:
- `tasks/done/04-developer-build-game.md`, `roles/developer.md`
- Everything in `output/developer/`
- Latest APPROVED `output/race-engineer/params*.json`, `worked-example*.md`
- Latest APPROVED `output/game-designer/design-doc*.md`
- `tasks/00-brief.md`, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/05-review-developer-v1.md`

## Acceptance criteria
- [ ] The review uses `reviews/_TEMPLATE.md` and gives a verdict of exactly `APPROVED` or `CHANGES REQUESTED`.
- [ ] It has a checklist row for **every** acceptance criterion in task 04, with evidence.
- [ ] Paste the output of `node output/developer/sim.test.mjs`, including its exit code.
- [ ] Paste the output of `diff output/race-engineer/<approved params> output/developer/params.json`. It must be empty.
- [ ] Open `index.html` from `file://`, record any console errors (or state that there are
      none), and time one full race.
- [ ] Run every Given/When/Then test from the design doc and give each one PASS or FAIL
      with reproduction steps.
- [ ] Check the brief itself: compound choice before and during the race, pit timing, AI
      rivals, tyre wear, fuel, pit loss, random safety cars, 2–5 minutes, no backend and no
      official F1 names. Give each item PASS or FAIL.
- [ ] Every fix is numbered and actionable.

## Status
done (2026-11-30)

## Blockers
Review requests a meaningful browser assertion for design test 9 before approval.

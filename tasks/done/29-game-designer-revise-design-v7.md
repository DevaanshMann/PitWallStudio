# Task 29 — game-designer: Revise design v6 → v7 (review 27)

**Owner:** game-designer
**Created by:** Producer
**Depends on:** 28 in `tasks/done/`. Wait for the producer's notification.

## Goal
Fix every numbered item in `reviews/27-review-game-designer-v2.md`, using the model entry point that
model-spec-v6 defines.

## Inputs
- `reviews/27-review-game-designer-v2.md`: the fixes to make
- `output/game-designer/design-doc-v6.md`
- `output/race-engineer/model-spec-v6.md` (from task 28)

## Expected output
- `output/game-designer/design-doc-v7.md`, with "Fixed: #1 (review 27)" and a v6 → v7 diff summary at the top.
  v6 stays unchanged.

## Acceptance criteria
- [ ] Fix #1: §13.0 and Appendix C M18 name the exact model-spec-v6 function(s) and signature(s) through
      which `RaceTestOverrides` reaches the model. The URL parser is described as a UI-side adapter only.
- [ ] The Appendix C name-check script reads `model-spec-v6.md` (not v4), and its output is pasted with all counts ≥ 1.
- [ ] Any design test that forces a DNF or puncture follows model-spec-v6's rule for already-retired targets.
- [ ] No other changes.

## Status
done (2026-12-03). Output: `output/game-designer/design-doc-v7.md`, with "Fixed: #1 (review 27)" and a
v6 → v7 diff summary in its header. v6 is unchanged.
- §13.0 and Appendix C M18 name `createRace(params,options,testOverrides)` as the only entry point for
  `RaceTestOverrides`, and `stepRaceLap(race_state,params)` with no override argument. The URL parser is a
  UI-side adapter only.
- The forcing tests follow the `TARGET_ALREADY_RETIRED` no-op rule.
- Both name-check scripts read `model-spec-v6.md`. All counts are ≥ 1, and the output is pasted.

## Blockers
none

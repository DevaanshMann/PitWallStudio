# Task 26 — game-designer: Revise design v5 → v6 (review 22)

**Owner:** game-designer
**Created by:** Producer
**Depends on:** 25 in `tasks/done/` (fixes #1 and #2 need its contract). Wait for the producer's notification.
You may fix #3 before then.

## Goal
Fix every numbered item in `reviews/22-review-game-designer-v1.md`, using only names from the revised
model interface.

## Inputs
- `reviews/22-review-game-designer-v1.md`: the fixes to make
- `output/game-designer/design-doc-v5.md`
- `output/race-engineer/model-spec-v5.md` (from task 25): the interface contract, including the
  "Override contract" and the `grid_position` convention
- `output/race-engineer/params-v3.json` (or `params-v4.json` if task 25 creates one)

## Expected output
- `output/game-designer/design-doc-v6.md`, with "Fixed: #1, #2, #3 (review 22)" at the top. v5 stays unchanged.

## Acceptance criteria
- [ ] Fix #1: every test hook in Appendix C and the acceptance tests uses only names from model-spec-v5's
      Override contract. No hook appears that the model does not define (show the name-check output).
- [ ] Fix #2: `grid_position` handling, labels and test expectations follow the convention in model-spec-v5.
- [ ] Fix #3: every sample pit-loss value (green / SC / VSC) equals the approved params. Alternatively,
      every mock value is marked non-normative and no test asserts a hard-coded sim number.
- [ ] No unrelated changes. Include a short v5 → v6 diff summary in the header.

## Status
done (2026-12-03). Output: `output/game-designer/design-doc-v6.md`, with "Fixed: #1, #2, #3 (review 22)"
and a v5 → v6 diff summary in its header. v5 is unchanged.
- Hooks follow model-spec-v5's "Override contract (test only)". The name check (end of Appendix C) has all
  counts ≥ 1.
- `grid_position` is 1-based, per model-spec-v5.
- The pit-loss samples match `params-v3.json` (23 / 17 / 12 s).

## Blockers
none

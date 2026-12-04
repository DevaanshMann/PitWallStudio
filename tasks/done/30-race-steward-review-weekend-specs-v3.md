# Task 30 — race-steward: Re-review model v6 (28) and design v7 (29)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 28 and 29 in `tasks/done/`. Wait for the producer's notification.

## Goal
Confirm that every fix from review 27 is resolved and that nothing else regressed.

## Inputs
- `reviews/27-review-race-engineer-v2.md`, `reviews/27-review-game-designer-v2.md`
- `tasks/done/28-race-engineer-revise-model-v6.md`, `output/race-engineer/model-spec-v6.md`
- `tasks/done/29-game-designer-revise-design-v7.md`, `output/game-designer/design-doc-v7.md`
- `model-spec-v5.md`, `design-doc-v6.md` for diffing, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/30-review-race-engineer-v3.md`
- `reviews/30-review-game-designer-v3.md`

## Acceptance criteria
- [ ] One row per review 27 fix and per task 28/29 criterion, with evidence.
- [ ] Re-run both model scripts and confirm that figures with no overrides equal the v4 ones.
- [ ] Read the override path as the Developer would: from the URL to the parser to the named model function to its
      effect on lap N. Confirm that no step requires guessing, including the already-retired-target case.
- [ ] Run the design's name-check script against model-spec-v6 and paste the output.
- [ ] Diff v5 → v6 and v6 → v7: no unrelated changes.
- [ ] Each verdict is exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
done (completed 2026-12-03). Outputs: `reviews/30-review-race-engineer-v3.md`, `reviews/30-review-game-designer-v3.md`.

## Blockers
none

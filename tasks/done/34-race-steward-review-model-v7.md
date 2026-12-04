# Task 34 — race-steward: Review model v7 (33)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 33 in `tasks/done/`. Wait for the producer's notification.

## Goal
Confirm that model v7 resolves the Developer's task 23 blockers without other changes. Also check the
gap that let review 30 approve a worked example that disagreed with its own rule.

## Inputs
- `tasks/done/33-race-engineer-clarify-model-v7.md`, `output/race-engineer/model-spec-v7.md` (+ any v5 example / v4 params)
- `output/race-engineer/model-spec-v6.md`, `worked-example-v4.md`, `reviews/30-review-race-engineer-v3.md`
- `tasks/in-progress/23-developer-build-weekend.md` Blockers, `output/developer/BUILD_NOTES.md` "Model interpretations"

## Expected output
- `reviews/34-review-race-engineer-v4.md`

## Acceptance criteria
- [ ] One row per task 33 criterion, with evidence.
- [ ] Recompute suggestion case A by hand from the v7 rule and show the arithmetic.
- [ ] Confirm that every M-1 … M-9 ruling is precise enough to implement without guessing.
- [ ] Run `diff model-spec-v6.md model-spec-v7.md` and confirm there are no unrelated changes.
- [ ] Check every other hard-coded (not computed) value in the worked-example scripts and list each one
      that is not derived from the model rule.
- [ ] Give a verdict of exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
done (completed 2026-12-03). Output: `reviews/34-review-race-engineer-v4.md`.

## Blockers
none

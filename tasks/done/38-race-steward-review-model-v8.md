# Task 38 — race-steward: Review model v8 (37)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 37 in `tasks/done/`. Wait for the producer's notification.

## Goal
Confirm that the new rejoin preview is accurate, uses only information available at decision time, and changes nothing else.

## Inputs
- `tasks/done/37-race-engineer-revise-rejoin-v8.md`, `output/race-engineer/model-spec-v8.md` and the files it lists
- `output/race-engineer/model-spec-v7.md`, `reviews/24-review-developer-v1.md`, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/38-review-race-engineer-v5.md`

## Acceptance criteria
- [ ] One row per task 37 criterion, with evidence.
- [ ] Re-run the accuracy script and paste the per-flag figures and exit code.
- [ ] Recompute the worked-example pit-wave case by hand.
- [ ] Confirm that the preview does not use future random draws (cite the formula's inputs).
- [ ] Run `diff model-spec-v7.md model-spec-v8.md` and confirm there are no unrelated changes.
- [ ] Give a verdict of exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
done (review completed 2026-12-04); verdict: APPROVED; review: `reviews/38-review-race-engineer-v5.md`

## Blockers
none

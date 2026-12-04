# Task 32 — race-steward: Re-review design v8 (31)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 31 in `tasks/done/`. Wait for the producer's notification.

## Goal
Confirm that review 30's fix is resolved and that nothing else changed. Model v6 is already APPROVED
and is not re-reviewed here.

## Inputs
- `reviews/30-review-game-designer-v3.md`
- `tasks/done/31-game-designer-revise-design-v8.md`, `output/game-designer/design-doc-v8.md`, `design-doc-v7.md`
- `output/race-engineer/model-spec-v6.md` (approved), `reviews/_TEMPLATE.md`

## Expected output
- `reviews/32-review-game-designer-v4.md`

## Acceptance criteria
- [ ] One row for the review 30 fix and for each task 31 criterion, with evidence.
- [ ] Paste `diff design-doc-v7.md design-doc-v8.md` (or its summary) and confirm there are no unrelated changes.
- [ ] Re-run the design's name-check against model-spec-v6 and paste the output.
- [ ] Give a verdict of exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
done (completed 2026-12-03). Output: `reviews/32-review-game-designer-v4.md`.

## Blockers
none

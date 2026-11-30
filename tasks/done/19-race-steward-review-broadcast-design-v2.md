# Task 19 — race-steward: Re-review broadcast design (v2)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 18 in `tasks/done/`. Wait for the producer's notification.

## Goal
Confirm that fix #1 is resolved and that the design is fully consistent with the approved mapping.

## Inputs
- `reviews/15-review-game-designer-v1.md`
- `tasks/done/18-game-designer-revise-broadcast-v2.md`
- `output/game-designer/design-doc-v4.md`, `design-doc-v3.md`
- `output/race-engineer/track-mapping.md` (APPROVED)
- `tasks/done/14-game-designer-broadcast-design.md`

## Expected output
- `reviews/19-review-game-designer-v2.md`

## Acceptance criteria
- [ ] Add a row for fix #1 and one row for every task 18 criterion, with evidence.
- [ ] Paste `diff design-doc-v3.md design-doc-v4.md` (or a summary of it), and confirm that nothing
      beyond naming changed. If anything else changed, re-check it against task 14.
- [ ] Re-run the task 15 cross-check row: run a name-by-name grep against `track-mapping.md`
      and paste the output.
- [ ] Give a verdict of exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
done (2026-11-30)

## Blockers
none

# Task 08 — race-steward: Re-review model spec and design doc (v2)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 06 and 07 in `tasks/done/`. Wait for the producer's notification.

## Goal
Verify that the v2 revisions resolve every fix from the v1 reviews and that the
model and design are now fully consistent, so the Developer can start task 04.

## Inputs
- `reviews/03-review-race-engineer-v1.md`, `reviews/03-review-game-designer-v1.md`
- `tasks/done/06-race-engineer-revise-v2.md`, `tasks/done/07-game-designer-revise-v2.md`
- `output/race-engineer/model-spec-v2.md`, `params-v2.json`, `worked-example*.md`
- `output/game-designer/design-doc-v2.md`
- The original tasks 01 and 02 and their role files

## Expected output
- `reviews/08-review-race-engineer-v2.md`
- `reviews/08-review-game-designer-v2.md`

## Acceptance criteria
- [ ] Each review has a row for every v1 fix (resolved or not, with evidence) **and** a row for
      every acceptance criterion in the matching revise task (06 or 07).
- [ ] Re-run the full original checklist (task 01 or task 02) on the v2 files. Do not check only the diffs.
- [ ] Recompute at least one worked-example strategy using `params-v2.json`.
- [ ] Key parity check: every params key named in `design-doc-v2.md` exists in `params-v2.json`.
      Show the command used.
- [ ] Each verdict is exactly `APPROVED` or `CHANGES REQUESTED`, and every fix is numbered and actionable.
- [ ] Do not start until the producer notifies you, even if the files exist.

## Status
done (2026-11-30)

## Blockers
None. Both full v2 reviews are complete; they record specific revisions before approval.

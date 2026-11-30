# Task 10 — race-steward: Re-review model spec v3 (+ design v2 cross-check)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 09 in `tasks/done/`. Wait for the producer's notification.

## Goal
Confirm that the v3 model resolves every open fix and is consistent with
`design-doc-v2.md`, so that both specs can be APPROVED and the Developer can start.

## Inputs
- `reviews/08-review-race-engineer-v2.md`, `reviews/08-review-game-designer-v2.md`
- `tasks/done/09-race-engineer-revise-v3.md`
- `output/race-engineer/model-spec-v3.md`, `worked-example-v3.md`, and the params file it names
- `output/game-designer/design-doc-v2.md` (unchanged since review 08)

## Expected output
- `reviews/10-review-race-engineer-v3.md`
- `reviews/10-review-game-designer-v3.md`. The design doc file is still v2; this review
  re-checks its only FAIL row (the cross-check) against model v3.

## Acceptance criteria
- [ ] RE review: one row per open fix from review 08 and one per task 09 criterion, plus the
      full task 01 checklist re-run on v3.
- [ ] Reproduce the worked example from `worked-example-v3.md` alone (run the script or sum the
      table) and paste the totals.
- [ ] GD review: re-run the cross-check row against model v3, and confirm that every params key
      in `design-doc-v2.md` still exists in the params file named by model v3. Paste the command.
- [ ] Each verdict is exactly `APPROVED` or `CHANGES REQUESTED`, and every fix is numbered and actionable.

## Status
done (2026-11-30)

## Blockers
None.

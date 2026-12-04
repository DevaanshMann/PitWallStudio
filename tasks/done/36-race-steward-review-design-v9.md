# Task 36 — race-steward: Review design v9 (35)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 35 in `tasks/done/`. Wait for the producer's notification.

## Goal
Confirm that design v9 resolves the W9 / §3.2b conflict without other changes.

## Inputs
- `tasks/done/35-game-designer-revise-design-v9.md`, `output/game-designer/design-doc-v9.md`, `design-doc-v8.md`
- `tasks/done/23-developer-build-weekend.md` blocker 3, `output/race-engineer/model-spec-v7.md`, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/36-review-game-designer-v5.md`

## Acceptance criteria
- [ ] One row per task 35 criterion, with evidence.
- [ ] Paste the `diff design-doc-v8.md design-doc-v9.md` summary and confirm there are no unrelated changes.
- [ ] Confirm that W9 as written can pass under the §3.2b rule as written (walk the lap-boundary log lines).
- [ ] W9 bullet 2: the Game Designer's own task 35 status points out that its expected text (`Deployed. Pit loss…`)
      differs from the §3.2b template for a forced SC (`Deployed — incident on track. Pit loss…`). The build and
      `tools/accept-weekend.log` follow the template. Rule on whether this is a FAIL that needs a v10 wording fix.
- [ ] Give a verdict of exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
done (review completed 2026-12-04); verdict: CHANGES REQUESTED; review: `reviews/36-review-game-designer-v5.md`

## Blockers
none

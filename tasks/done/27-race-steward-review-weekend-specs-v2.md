# Task 27 — race-steward: Re-review model v5 (25) and design v6 (26)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 25 and 26 in `tasks/done/`. Wait for the producer's notification.

## Goal
Confirm that every fix from review 22 is resolved and that nothing else regressed.

## Inputs
- `reviews/22-review-race-engineer-v1.md`, `reviews/22-review-game-designer-v1.md`
- `tasks/done/25-race-engineer-revise-model-v5.md`, `output/race-engineer/model-spec-v5.md` (+ any new
  params, example or mapping files it lists)
- `tasks/done/26-game-designer-revise-design-v6.md`, `output/game-designer/design-doc-v6.md`
- v4/v5 predecessors for diffing, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/27-review-race-engineer-v2.md`
- `reviews/27-review-game-designer-v2.md`

## Acceptance criteria
- [ ] One row per review 22 fix and per task 25/26 criterion, with evidence.
- [ ] Re-run the worked-example and Monte Carlo scripts. Confirm that figures with no overrides equal the v4 ones.
- [ ] Check the override contract by reading it as the Developer: for each override, could you
      implement it without guessing? Does an unused override leave the seed's race unchanged?
- [ ] Cross-check: every name in design v6 Appendix C and every test hook exists in model-spec-v5.
      Paste the name-check output.
- [ ] Diff v4 → v5 and v5 → v6: confirm there are no unrelated changes. Any found must be re-checked
      against tasks 20/21.
- [ ] Each verdict is exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
done (completed 2026-12-03). Outputs: `reviews/27-review-race-engineer-v2.md`, `reviews/27-review-game-designer-v2.md`.

## Blockers
none

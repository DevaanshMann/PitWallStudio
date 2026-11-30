# Task 12 — race-steward: Re-review the build (v2)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 11 in `tasks/done/`. Wait for the producer's notification.

## Goal
Confirm that fix #1 from the build review is resolved and that nothing else regressed.

## Inputs
- `reviews/05-review-developer-v1.md`
- `tasks/done/11-developer-revise-v2.md` (includes the producer's decision on test 9's setup)
- `output/developer/` at its latest commit
- The approved spec set listed in `tasks/done/05-race-steward-review-build.md`

## Expected output
- `reviews/12-review-developer-v2.md`

## Acceptance criteria
- [ ] Add a row for fix #1 and one row for every task 11 criterion, each with evidence.
- [ ] Re-run `node output/developer/sim.test.mjs`, `node output/developer/tools/accept-browser.mjs` and
      the params `diff`. Paste the outputs and exit codes.
- [ ] Inspect the new test 9 code and confirm it can fail: no unconditional pass, and it asserts
      eligibility before checking the reaction.
- [ ] Confirm through `git diff` against the reviewed commit `9a24a78` that no params, AI rules or
      features changed beyond the fix, and that the full task 04 checklist still passes.
- [ ] Give a verdict of exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
done (2026-11-30)

## Blockers
None.

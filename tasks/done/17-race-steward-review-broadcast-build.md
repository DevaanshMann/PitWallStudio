# Task 17 — race-steward: Review the broadcast build (16)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 16 in `tasks/done/`. Wait for the producer's notification.

## Goal
Verify that the broadcast upgrade meets brief #2 and the approved specs, and that the
simulation is provably unchanged.

## Inputs
- `tasks/done/16-developer-build-broadcast.md`, `roles/developer.md`
- `output/developer/` at its latest commit; the reference build is `ab33796`
- Approved mapping `output/race-engineer/track-mapping.md` and design `output/game-designer/design-doc-v4.md`
- `tasks/00b-brief-broadcast-upgrade.md`, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/17-review-developer-v1.md`

## Acceptance criteria
- [ ] Add one row for every task 16 criterion, with evidence.
- [ ] Paste the output and exit codes of `node output/developer/sim.test.mjs`, the golden test, the
      browser acceptance runner, and the params `diff`.
- [ ] Run `git diff ab33796 -- output/developer/sim.js` and confirm that every change only exposes
      data and has no effect on results.
- [ ] Open the page from `file://`, do one click, and confirm that no sound plays before it. Check
      mute, voice off and reduced motion by hand or by emulation.
- [ ] Mark each of the 5 brief items and each brief constraint PASS or FAIL.
- [ ] Inspect every automated check and confirm that it can fail; no unconditional passes.
- [ ] Give a verdict of exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
done (2026-11-30)

## Blockers
none

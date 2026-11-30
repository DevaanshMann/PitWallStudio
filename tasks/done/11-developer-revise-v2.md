# Task 11 — developer: Fix build review findings (v2)

**Owner:** developer
**Created by:** Producer
**Depends on:** 05 done (review below)

## Goal
Resolve fix #1 in the build review so that design test 9 (rivals react to the safety
car) is actually verified in the browser instead of passing vacuously.

## Inputs
- `reviews/05-review-developer-v1.md`: fix #1
- `output/game-designer/design-doc-v2.md` §5 (SC eligibility rule) and §8 test 9
- `output/developer/` (fix in place; git holds the history)

## Producer decision (assumption recorded)
Design test 9's literal setup (`?seed=42&sc=20`, HARD) has no eligible rival, so it cannot
show the behaviour. The design's *behaviour* is approved and stays unchanged. Only the
reproduction setup changes. Use a setup where at least one rival is eligible, such as the
Steward's `?seed=42&sc=12`. Do **not** change any AI rule or param to make sc=20 work.

## Expected output
- Updated `output/developer/tools/accept-browser.mjs` (and `sim.test.mjs` if useful)
- Updated `output/developer/BUILD_NOTES.md`

## Acceptance criteria
- [x] The browser test 9 asserts that at least one rival is SC-eligible. If none is, the test
      **fails** rather than passing. No unconditional `true`.
- [x] On HARD with the chosen setup, every eligible rival shows the `PIT` tag on the SC lap and the
      "(under SC)" radio message in the UI.
- [x] On EASY with the same seed, comparing the run with the SC against the run without it shows
      no SC-only stop.
- [x] The top of `BUILD_NOTES.md` lists "Fixed: #1" and records the new setup, plus a note that it
      replaces design test 9's literal `sc=20` setup and why.
- [x] `node output/developer/sim.test.mjs` and `node output/developer/tools/accept-browser.mjs`
      both exit 0. Paste their output into BUILD_NOTES.md.
- [x] No changes to `params.json`, the AI rules or features (`git diff --stat` touches only test and
      notes files, or explains why not).
- [x] Local commit `fix: <what>`, with no AI mentions.

## Status
done (2026-11-30). Browser test 9 now uses `?seed=42&sc=8` (HARD 9a, EASY 9b). Evidence and outputs are in `output/developer/BUILD_NOTES.md`.
`git diff --stat` touches only `tools/accept-browser.mjs`, `tools/accept-browser.log`, `sim.test.mjs` and `BUILD_NOTES.md`.

## Blockers
none

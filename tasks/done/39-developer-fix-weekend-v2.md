# Task 39 — developer: Fix the race-weekend build (review 24 + design v9)

**Owner:** developer
**Created by:** Producer
**Depends on:** model v8 APPROVED (task 38) **and** design v10 APPROVED (task 42; v9's log-order change was confirmed in review 36, and v10 fixes only W9 wording). Wait for the producer's notification.
The producer will list the exact approved files here.
- **Part 1 (log order + W9): may start now** (design v10 APPROVED).
- **Part 2 (rejoin preview + pit-wave test): released 2026-12-04.** Model v8 is APPROVED in review 38.
  Do not move this task to `tasks/done/` before Part 2 is done.

## Goal
Fix `reviews/24-review-developer-v1.md` fix #1 by implementing the approved rejoin preview, and apply design v9/v10's
race-control log order so that W9 passes.

## Inputs
**Approved set (producer, partial):**
- Design: `output/game-designer/design-doc-v10.md`, APPROVED in `reviews/42-review-game-designer-v6.md`.
- Model: `output/race-engineer/model-spec-v8.md`, APPROVED in `reviews/38-review-race-engineer-v5.md` (supersedes v7).
  Worked example: `worked-example-v6.md` + `worked_example_v6.py`. Rejoin accuracy: `rejoin-accuracy-v8.md` + `rejoin_accuracy_v8.js`.
  Unchanged: `params-v3.json`, `montecarlo-v4.md`, `track-mapping-v2.md`.
- `reviews/24-review-developer-v1.md`
- `output/developer/` at `bdb3696`, `tasks/done/23-developer-build-weekend.md`, `roles/developer.md`

## Expected output
- Fixes in `output/developer/`, committed locally as `fix: …`. BUILD_NOTES lists "Fixed: #1 (review 24); W9 (design v10)".

## Acceptance criteria
- [x] `rejoinPreview` matches model v8. `sim.test.mjs` reproduces v8's worked-example rejoin cases, including the
      pit-wave case.
- [x] A new browser acceptance case reproduces a same-lap VSC pit wave (using model override names) and checks that
      the dashboard preview before the stop is within the model's stated accuracy of the actual position after the stop.
- [x] The §3.2b log order follows design v10 (RETIRED above PIT, unchanged from v9). W9 bullet 1 now **PASSES**, and no test is BLOCKED.
- [x] All committed logs in `output/developer/tools/` are regenerated from the final build. As of bd37f83,
      `accept-weekend.log` still shows W9 bullet 1 BLOCKED from the old run.
- [x] Every node and browser test passes again. Paste the outputs and exit codes. The golden reference is
      regenerated only if race results change (they should not), and you say which.
- [x] Zero console errors and network requests, 1280×800 with no scroll, and race length at Normal 2–5 min, all re-checked.
- [x] Commits: Conventional Commits, made locally, with no AI mentions.

## Status
done (developer, 2026-12-04). Commits `bd37f83` (log order), `797ddac` (rejoin preview), plus a notes commit.
Golden reference: **not regenerated**; race results are unchanged (`golden.test.mjs` 240/240 identical).

Outputs (logs regenerated in `output/developer/tools/`):
```
$ node output/developer/sim.test.mjs          → exit 0, All tests passed (incl. "lap-15 VSC pit wave (seed 53): 7 known AI stops, preview P4, actual P4";
                                                 "rejoinPreview equals the reference projection on every boundary (60 races) 2889/2889";
                                                 "within 1 place … GREEN 99.96 %, SC 100.00 %, VSC 99.71 %")
$ node output/developer/montecarlo.test.mjs   → exit 0 (SC 66.350 %, VSC 93.450 %, DNF 0.419, punctures 0.049)
$ node output/developer/golden.test.mjs       → exit 0, 240 races identical
$ node output/developer/mapping.test.mjs      → exit 0, 20 PASS
$ node output/developer/broadcast.test.mjs    → exit 0, 24 PASS
$ node output/developer/tools/static-checks.mjs → exit 0, 12 PASS
$ node output/developer/tools/accept-browser.mjs   → exit 0, 14 PASS (race length 150.8 s at Normal)
$ node output/developer/tools/accept-broadcast.mjs → exit 0, 19 PASS
$ node output/developer/tools/accept-weekend.mjs   → exit 0, 23 PASS, 0 BLOCKED
    PASS W9 Race control log (design v10): lap-15 top line "L15 RETIRED BAT Batista — mechanical. Out on lap 15."
    PASS R24 Rejoin preview under a same-lap VSC pit wave (?seed=53&vsc=15&incidents=off): preview P4, 7 AI stops, actual P4
    PASS W4 1280×800, no scroll on A, A2, B (+SC overlay), C
```
Zero console errors and zero network requests in every browser run.

## Blockers
none

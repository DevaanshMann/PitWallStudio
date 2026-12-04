# Review 40 — developer v2

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/in-progress/40-race-steward-review-weekend-build-v2.md`  
**Files reviewed:** `reviews/24-review-developer-v1.md`, `tasks/done/39-developer-fix-weekend-v2.md`, `tasks/done/43-developer-fix-weekend-v3.md`, `output/developer/` at `ecfe2e4`, `output/race-engineer/model-spec-v8.md`, `output/game-designer/design-doc-v10.md`, `output/developer/BUILD_NOTES.md`, and the listed test logs.

## Verdict

**APPROVED**

The rejoin fix is accurate in both controlled and natural races. W9 follows design v10. Both boss bugs reproduce on `2b186b8` and are absent on `ecfe2e4`. The full Normal race finished in 151.1 seconds, with both of the player's stops rejoining exactly where previewed. The additional visual checks found no overlaps in either suggestion state and no rendered KER marker after retirement.

## Checklist

| Criterion | Result | Evidence |
|---|---|---|
| Review 24 fix #1: preview accounts for same-lap AI stops | PASS | Controlled replay `?seed=53&vsc=15&incidents=off`, Soft: seven AI box calls; preview P4; after BOX + RESUME, actual P4 (difference 0). `accept-weekend.mjs` R24 also passes the model-v8 case, exit 0. |
| Task 39: rejoin preview matches model v8, including worked examples and pit wave | PASS | `sim.test.mjs` exit 0: v8 reference matches on 2,889/2,889 boundaries; pit-wave preview P4/actual P4; accuracy GREEN 99.96% (2383/2384), SC 100.00% (155/155), VSC 99.71% (346/347). |
| Task 39: browser pit-wave acceptance checks the live preview against actual | PASS | Current browser run's R24 line: seven AI PIT tags (OKA, LIN, DEL, BRA, SAA, RAM, KER), preview P4, actual P4, difference 0. `accept-weekend.mjs` exit 0. |
| Task 39: W9 log ordering follows design v10 | PASS | Current W9 run: lap-15 top line is `L15 RETIRED BAT Batista — mechanical. Out on lap 15.`; L20 SC deployment line and `(SC)` pit line are correct; L25 PIT precedes PUNCTURE; newest first, max 7, no premature fastest-lap line. `accept-weekend.mjs` exit 0. |
| Task 39: committed tool logs regenerated from final build | PASS | `BUILD_NOTES.md` task 39 section lists regenerated logs for the final build and the v8 browser case. Current HEAD is `ecfe2e4233e7fa744d51620a451e186f18617859`; `accept-weekend.log` contains W9 and R24 PASS evidence. |
| Task 39: node and browser tests pass; golden reference unchanged only when results are unchanged | PASS | Re-ran all seven node suites and three browser runners; outputs and codes are below. Golden test: 240 races / 141,084 car-laps, all 240 identical; golden was not regenerated. Browser suites: 14, 19 and 25 PASS, 0 BLOCKED. |
| Task 39: zero console/network errors, 1280×800 without scroll, Normal race duration 2–5 min | PASS | Acceptance runs report zero console errors and non-file requests; W4 confirms 1280×800 with no scroll. Independent full race used `file://` at 1280×800 and completed in 151.1 s. |
| Task 39: conventional local commits, no AI mentions | PASS | `git log`: `797ddac fix: project the rejoin preview with same-lap AI stops`; `98f06a4 fix: keep the suggestion text in flow and hide retired cars on the map`; notes commits `2b186b8`, `ecfe2e4`. Subjects follow the repo rule. |
| Task 43 #1: stop suggestion stays in flow, amber, and non-overlapping | PASS | Current U1: computed position `static`, color `rgb(255, 176, 32)`, pairwise overlaps none. Measured text x1018–1167, label x939–1010, button x1175–1263. Independent full-race box state gives the same no-overlap result. |
| Task 43 #1 check: fail on `2b186b8` | PASS | Reproduced on an archive of `2b186b8`, exit 1: `FAIL U1 … position absolute … overlapping pairs: text×label, text×button`. Current U1 passes as above. |
| Task 43 #2: retired car has no rendered map elements | PASS | Forced KER retirement screenshot at lap 11: map group is hidden; dot and hole have zero-size boxes; label is hidden with a zero-size box. U2 sampled 1,450 frames over laps 11–20 and found 0 visible KER elements; tower says `OUT`. |
| Task 43 #2 check: fail on `2b186b8` | PASS | Reproduced on archive `2b186b8`, exit 1: `FAIL U2 … 1452 frames, laps 11–20; frames with a visible KER element: 1452 … label true "KER" … tower … "OUT"`. Current U2 passes. |
| Task 43 regression sweep: no state class reuses layout class | PASS | Re-ran `node output/developer/tools/class-sweep.mjs`, exit 0: 48 runtime classes / 83 layout classes; no state class shares a layout-class name. Only documented intended structural classes (`.box`, `.overlay`, `.speaker`) coincide. |
| Task 43: all tests/logs, no blocked cases/errors/scroll, golden unchanged | PASS | Current suite outputs below: seven node suites exit 0; 14/14 browser, 19/19 broadcast, 25/25 weekend, all exit 0 and no BLOCKED. Zero console errors and non-file requests; W4 no scroll at 1280×800; golden 240/240 unchanged. |
| Task 43 commits follow repo rules | PASS | Fix commit `98f06a4` has a Conventional Commit subject and no prohibited attribution; all reviewed commits are local. |
| Task 40 full race, preview comparisons and realism assessment | PASS | Separate seed-53 Normal race at `file://`, 1280×800, 151.1 s: lap 15 VSC stop preview P4 → actual P4; lap 31 SC stop preview P10 → actual P10. Five neutralisations were resumed; finish P5, target met, 8 points, no console errors or non-file requests. No rejoin prediction error or implausible race-control behavior found. |
| Task 40 visual gap check: every suggestion state and retired map car | PASS | Captured and inspected both `stay_out` and `box` suggestion states. Their text/label/button boxes do not intersect (SET TYRE is hidden in stay-out state). Captured the forced KER retirement map state and verified U2 over every sampled later frame. Screenshots: `reviews/40-playtest/suggestion-stay_out.png`, `suggestion-box.png`, `retired-map.png`. |

## Full playtest log

Independent full race: Chrome headless, `file://`, 1280×800 CSS pixels, seed 53, Normal speed. It completed in **151.1 seconds** and finished **P5**, meeting the P5-or-better target (8 points). Five neutralisation overlays were resumed without a pit call. I boxed from the dashboard when the live advice recommended it:

| Stop | Preview before stop | Position before | Actual after stop | Difference |
|---|---|---:|---:|---:|
| Lap 15, VSC, Hard recommendation | P4; 17.0 s VSC loss | P4 | P4 on lap 16 | 0 |
| Lap 31, SC, Medium recommendation | P10; 12.0 s SC loss | P4 | P10 on lap 32 | 0 |

The lap-15 preview remained correct with the same-lap VSC pit wave. The SC stop cost the expected positions and rejoined at the forecast P10. The result was a plausible strategy tradeoff: the player fell from P4 to P10 under the SC and recovered to P5 by the finish. No unexpected retirement, puncture, test override error, console error, or external request appeared in this run. The natural seed-53 KER retirement was not yet recorded at the lap-16 screenshot point; the separate controlled retirement visual pass below verifies its post-retirement state.

### Visual pass

At the `stay_out` suggestion state, the advice text occupied x1018–1263, its label x939–1010, and SET TYRE was hidden (zero box). At the `box` state, text occupied x1018–1167, label x939–1010, and SET TYRE x1175–1263. No pair intersects. I visually inspected both screenshots at 1280×800. In the forced-retirement screenshot, KER's tower row says OUT; the map marker is absent. The automated U2 check confirms no visible dot, hole, or label on 1,450 later frames.

### Missed in review 24

Review 24 recorded the engineer's advice and KER's retirement in the race log, but it did not measure the suggestion text, label, and SET TYRE boxes while the stop recommendation was active. It also did not inspect the retired SVG group's children: the hidden parent did not prevent the label's own visible state from rendering. I treated the log's retirement entry as sufficient map evidence and did not capture the post-retirement map. This review adds measured geometry and screenshots for both suggestion states, plus a controlled retirement screenshot and a frame-by-frame visibility assertion through lap 20.

## Test outputs and exit codes

Re-ran node suites at `ecfe2e4`; each exited 0:

```text
$ node output/developer/sim.test.mjs — exit 0
All tests passed. Rejoin v8 reference: 2889/2889 boundaries; seed-53 VSC pit wave: 7 AI stops, preview P4, actual P4.

$ node output/developer/montecarlo.test.mjs — exit 0
SC 66.350%; VSC 93.450%; DNF 0.419; punctures 0.049.

$ node output/developer/golden.test.mjs — exit 0
240 races, 141084 car-laps, 240 identical.

$ node output/developer/mapping.test.mjs — exit 0
All mapping tests passed (20 PASS).

$ node output/developer/broadcast.test.mjs — exit 0
All broadcast tests passed (24 PASS).

$ node output/developer/tools/static-checks.mjs — exit 0
All static checks passed (12 PASS).

$ node output/developer/tools/class-sweep.mjs — exit 0
PASS: no state class shares a name with a layout class.
```

Browser acceptance output and exit codes:

```text
$ node output/developer/tools/accept-browser.mjs — exit 0
14/14 PASS; race length 150.9 s at Normal; zero console errors and non-file requests.

$ node output/developer/tools/accept-broadcast.mjs — exit 0
19/19 PASS, including reduced-motion and full-motion checks; zero console errors and non-file requests.

$ node output/developer/tools/accept-weekend.mjs — exit 0
25/25 PASS, 0 BLOCKED. W9 design-v10 order PASS; R24 preview P4 / actual P4; U1 static/amber/no overlaps; U2 0 visible KER elements across 1450 frames. Zero console errors and non-file requests.
```

Negative-control evidence from task 43's acceptance runner, independently repeated against an extracted `2b186b8` build (both expected nonzero exits):

```text
FAIL U1 … position absolute … overlapping pairs: text×label, text×button — exit 1
FAIL U2 … 1452 frames, laps 11–20; frames with a visible KER element: 1452 … label true "KER" … tower … "OUT" — exit 1
```

Current-build controls pass: U1 and U2 are included in the 25/25 weekend run above.

## Fixes

None.

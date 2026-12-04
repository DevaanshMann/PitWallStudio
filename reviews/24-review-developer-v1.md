# Review 24 — developer v1

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/in-progress/24-race-steward-review-weekend-build.md`  
**Inputs:** `tasks/done/23-developer-build-weekend.md`, `tasks/00c-brief-race-weekend.md`, `roles/developer.md`, `roles/race-steward.md`, `output/developer/BUILD_NOTES.md`, approved model v7 and design v8, and `output/developer/` at `bdb3696`.

## Verdict

**CHANGES REQUESTED**

The written checks pass except for W9 bullet 1, which remains **BLOCKED pending design v9** as directed. The full fan playtest found that the live rejoin preview can miss the actual position by three places when several cars pit in the same neutralised lap.

## Task 23 acceptance checklist

| Criterion | Result | Evidence |
|---|---|---|
| Params match | PASS | `diff -u output/race-engineer/params-v3.json output/developer/params.json` produced no output; exit 0. The sim test and static check also compare the files byte-for-byte. |
| Model match | PASS | `sim.test.mjs`: worked-example totals, planner rows, qualifying, SC bunching, VSC freeze, pit losses, rejoin/suggestion, incidents and scoring all passed; full output below, exit 0. |
| Monte Carlo match | PASS | 2,000 seeds: SC 66.350%, VSC 93.450%, DNF 0.419/race, puncture 0.049/race; all within stated tolerances; exit 0. |
| Old tests updated and golden reference | PASS | Sim, golden (240 races / 141,084 car-laps), mapping, broadcast and both brief #2 browser runners passed. Build notes list rewritten/retired tests and reasons. The weekend runner also passed its full suite apart from W9, explicitly blocked below. |
| 1280×800 layout | PASS | W4 reports 1280×800 on briefing, grid, race, race with overlay and results; all 12 tower rows visible; exit 0. Fan run also measured 1280×800. |
| Design tests | **BLOCKED** | W1–W8 and W9 bullets 2–6, W10–W14 pass. W9 bullet 1 is blocked by the v8 conflict: seven lap-15 pit lines fill the log before the retirement entry. Per task 24, this is pending design v9 and is neither PASS nor a build FAIL. |
| Static and safe | PASS | Static checks pass; fan run loaded only `file://` resources, with zero console errors and no network requests. First-click audio and reduced-motion checks pass. |
| Race length | PASS | Scripted Normal race: 150.9 seconds. Fan run: 151.2 seconds. Both are within the 2–5 minute requirement. |
| No official F1 material | PASS | Static check found no official F1 names in game files; exit 0. |
| Conventional Commits | PASS | Build history at `bdb3696` uses Conventional Commit subjects, e.g. `3900590 feat: add 12-car race weekend simulation and node tests` and `bdb3696 docs: point build notes at the finished task`. |

## Brief items and constraints

| Brief item / constraint | Result | Evidence |
|---|---|---|
| 1. SC bunching and order | PASS | Model and browser checks pass. In the fan run, SC at lap 31 reduced P1–P2 from +10.8s to +0.8s by lap 32; restart lap 34 remained +0.8s. SC at lap 39 restarted at +0.8s on lap 42. |
| 2. VSC and frozen gaps | PASS | Model, mapping and W8 tests pass, including non-pitting interval checks. Fan run showed VSC periods at laps 15–17, 25–27 and 48–49, with restart gaps recorded below. Pit stops explain interval changes for affected cars. |
| 3. Incidents, mechanical DNFs and worn-tyre punctures | PASS | Tests pass; fan run had KER mechanical retirement on lap 16 and RAM puncture on Hard at lap 29, followed by a pit stop. No fresh-tyre puncture observed. |
| 4. 12 cars / 6 fictional teams | PASS | Grid and race each showed 12 cars; roster test confirms 12 codes and six fictional teams. |
| 5. Briefing and strategy candidates | PASS | Six planner rows, race distance, three pit losses, degradation level and SC risk displayed; planner values matched the model. |
| 6. Qualifying and starting grid | PASS | Fan grid showed all 12 qualifying times in order, from LIN pole (1:29.514) to the player VAR P6 (1:30.502). |
| 7. Dashboard and rejoin preview | **FAIL** | Dashboard controls work and the stop was called there, but at lap 15 the preview said P7; after the lap-15 VSC stop, the player was P4 on lap 16. Three places off. See Fix 1. |
| 8. Flag banner and yellow outline | PASS | Browser tests verify the SC/VSC banners, corresponding map outline and restart changes; fan race showed both neutralisation types. |
| 9. Live engineer suggestion | PASS | Suggestion matched the chosen race state: “Box lap 15 for Hard” when the soft stint approached its cliff; after my planner-led call for Medium, the advice later moved to the next suitable stop window. The `SET TYRE` control leaves the player free to follow or override it. |
| 10. Results | PASS | Fan result screen completed at 1280×800 and showed P11 vs team target P5 or better; classification, points and charts are covered by W12. |
| Static page, no server / network files | PASS | Opened by `file://`; all observed requests were local file URLs. Static checks found no external loads. |
| No official F1 names, logos or graphics | PASS | Static checks found no official F1 names and no image/audio/font assets. |
| Existing tests updated and passing | PASS* | Rewritten and new checks ran; logs show no omitted v4 browser checks. *W9 bullet 1 is explicitly BLOCKED by the producer’s design-v8 note, not counted as a build failure or a pass.* |
| Reduced motion | PASS | B12 and W14 confirm reduced-motion animation behavior and identical results with full motion. |
| Rain optional / out of scope | PASS | No rain feature was added; brief marks it optional and out of scope unless all work is approved. |

## Fan playtest log

- **Environment and time:** Chrome headless, `file://`, 1280×800 CSS pixels, Normal speed, seed 53. The page had no console errors and made no non-file requests. Timed race: **151.2 seconds** (race clock; excluding briefing/grid setup).
- **Briefing and planner:** selected start tyre Soft; six rows appeared in order: S→M→S (2 stops, L16–18 / L32–34, +0.0s), S→H→S (+12.1s), M→H (+17.5s), M→S→H (+18.9s), S→M→H (+18.9s), H→M→S (+27.1s). Briefing dimensions were 1280×800.
- **Grid:** LIN P1 at 1:29.514; player VAR P6 at 1:30.502; 12 rows, 1280×800.
- **Race decisions:** I resumed each neutralisation with STAY OUT. On lap 15, with the VSC overlay cleared and the dashboard visible, I clicked BOX THIS LAP. The button armed Medium; the live advice was “Box lap 15 for Hard,” while the selected planner row was S→M→S. This is a plausible planner-led choice, though it abandoned the selected plan’s second stop later in the race.
- **Neutralisations and P1–P2 lead:** gaps are the displayed lead to P2. “Before” is the last green snapshot; restart is the first `GREEN FLAG — RESTART` snapshot.

| Type | Start lap | Lead before / first active display | Restart lap and lead |
|---|---:|---:|---|
| VSC | 15 | L14 +5.1s / L15 +5.7s | L18 +6.2s |
| VSC | 25 | L24 +9.2s / L25 +9.8s | L28 +9.8s |
| SC | 31 | L30 +10.6s / L31 +10.8s | L34 +0.8s |
| SC | 39 | L38 +1.5s / L39 +1.8s | L42 +0.8s |
| VSC | 48 | L47 +2.6s / L48 +4.2s | L50 +4.2s |

- **Retirement / puncture:** KER retired mechanically on lap 16. RAM punctured on Hard on lap 29 and pitted. No other retirement or puncture appeared in the race log.
- **Rejoin preview:** before the lap-15 VSC stop, the dashboard said “Rejoin P7 if you box now · loss 17.0 s (VSC).” The player completed that stop and appeared P4 on lap 16 (new Medium, age 0). The preview was three positions too low.
- **Suggestion:** advice to box on lap 15 for Hard matched the remaining distance and the soft tyre’s cliff window. The planner’s selected two-stop route instead led me to call Medium; the game allowed that decision and displayed the armed compound.
- **Finish:** player finished P11, missing the Normal team target P5 or better; Halcyon scored 15 team points. The target miss followed my single-stop choice and subsequent decision to stay out.

## Realism

The SC behavior looked convincing in both deployments: a ten-second lead was erased to 0.8s and held through restart. VSCs stayed distinct on the banner/map and the race log showed the corresponding periods. The one clear fan-facing mismatch was the rejoin forecast during a same-lap pit wave: predicted P7, actual P4. A preview that misses by three places undermines a key pit-wall decision and triggers CHANGES REQUESTED.

## Automated-check failure behavior

I inspected the test harnesses, not just their green output. Node checks accumulate false predicates and exit 1 (`sim.test.mjs`, `montecarlo.test.mjs`, `golden.test.mjs`, `mapping.test.mjs`, `broadcast.test.mjs`, and `static-checks.mjs`). The browser runners record asserted conditions, turn caught exceptions/timeouts into failed records, and exit 1 if any recorded check fails. As a practical negative control, the weekend runner failed all cases when sandboxed Chrome could not be reached; the same runner passed after Chrome was allowed outside the sandbox. W9’s `blocked()` path is explicit and printed as BLOCKED, not PASS; the producer directed that treatment for the design-v8 conflict.

## Test output and exit codes

### Node tests and params diff

```text
$ node output/developer/sim.test.mjs  # exit 0
PASS  params.json equals params-v3.json
PASS  seeded generator matches CPython random()
PASS  seed 0 and 4294967295 match CPython
PASS  qualifying order and times (seed 20261203)
PASS  pole-to-P12 spread 2.176 s
PASS  race grid = qualifyingTimes; cum_s = (grid_position-1) × grid gap
PASS  planner rows exactly as worked-example-v4
PASS  worked example total M→H within ±1 s
PASS  worked example total S→M→S within ±1 s
PASS  worked example total S→H→S within ±1 s
PASS  every candidate covers race_laps with ≥ 2 compounds
PASS  raceDistanceKm = race_laps × length
PASS  pit loss ordering SC < VSC < green (12 < 17 < 23)
PASS  scRisk formula (72.43 %)
PASS  degradationLevel label matches its value (0.0805 s/lap MEDIUM)
PASS  incidents off: every lap follows the green lap formula (5400 car-laps)
PASS  SC lap 1: 20.8 s lead → intervals 0.75 s, gaps 0.00/0.75/1.50
PASS  SC lap 2: order locked, every interval within [0.5, 1.0]
PASS  natural SCs: every interval 0.5–1.0 s after SC lap 1; non-pitting order unchanged
PASS  VSC lap: every non-pitting car gets the leader increment; P2/P3 gaps stay 4.0/10.0
PASS  VSC stop charges vsc_pit_loss_s and the car is reinserted by cumulative time
PASS  VSC lap 2: interval change ≤ 0.2 s for non-pitting cars
PASS  GREEN stop on lap 20 costs 23 s
PASS  SC stop on lap 20 costs 12 s
PASS  VSC stop on lap 20 costs 17 s
PASS  rejoin preview GREEN/SC/VSC = P9/P8/P9
PASS  rejoin tie broken by lower grid position first
PASS  case A: Box lap 15 for Hard (CLIFF_WINDOW)
PASS  case B: Box lap 22 for Hard (SC_WINDOW)
PASS  case C: Stay out (BELOW_THRESHOLD)
PASS  retired → stay_out RETIRED
PASS  VSC uses the green threshold, not SC
PASS  omitted, undefined and {} overrides give the same race
PASS  overrides consume exactly the reference draws
PASS  ?sc=20 → SC laps 20–22
PASS  ?vsc=30 → VSC laps 30–31
PASS  flag_state_change events at start and restart
PASS  ?incidents=off → no natural SC/VSC/DNF/puncture
PASS  ?dnf=3@12 → mechanical_dnf
PASS  ?puncture=4@10 → puncture, slow lap, next harder compound, age reset
PASS  puncture lap costs puncture_slow_lap_s + puncture_pit_loss_s
PASS  forced puncture on a retired car → test_override_error
PASS  forced DNF during SC keeps the flag
PASS  invalid/conflicting overrides throw RaceTestOverrideError (8 cases)
PASS  adjacent forced SC then VSC is accepted
PASS  overrides are stored normalized and frozen
PASS  query adapter parses seed, incidents, SC/VSC, SLOT@N and CODE@N
PASS  unknown driver code → RaceTestOverrideError
PASS  same seed, same race
PASS  contract field names present
PASS  team membership by slot
PASS  race_position 1-based and equals active_order index + 1
PASS  every running AI car finishes with 2 compounds (600 races)
PASS  no stop on the last lap
PASS  HARD: every SC-eligible AI car boxes on SC lap 12
PASS  EASY: AI stop calls for lap 12 are the same with and without the SC
PASS  one-compound player classified last of the running cars with RULE
PASS  score arithmetic and points table
All tests passed.

$ node output/developer/montecarlo.test.mjs  # exit 0
PASS  sc_pct over 2000 seeds: 66.350 (report 66.82, tolerance ±3)
PASS  vsc_pct over 2000 seeds: 93.450 (report 93.42, tolerance ±3)
PASS  dnf_mean over 2000 seeds: 0.419 (report 0.405, tolerance ±0.1)
PASS  puncture_mean over 2000 seeds: 0.049 (report 0.056, tolerance ±0.1)

$ node output/developer/golden.test.mjs  # exit 0
PASS  golden check vs sim-brief3: 240 races (20 seeds × 3 difficulties × 4 input sets), 141084 car-laps, 240 identical

$ node output/developer/mapping.test.mjs  # exit 0
PASS  circuit length 3.0892  (3.08925)
PASS  vertex lap fractions match design §3.5  (max diff 4.9e-5)
PASS  pit lane length 0.6025  (0.60250)
PASS  pit box at r = 0.4086  (0.40863)
PASS  pit entry fraction lands on Q0  (0.1201,0.8201)
PASS  pit exit fraction lands on Q4  (0.6200,0.8500)
PASS  GREEN: adjacent spacing = interval_s / lap_time_scale_s  (8258 pairs, max error 1.6e-16)
PASS  SC: adjacent spacing = interval_s / lap_time_scale_s  (1235 pairs, max error 1.4e-16)
PASS  VSC: adjacent spacing = interval_s / lap_time_scale_s  (1794 pairs, max error 1.2e-16)
PASS  scale before the SC lap = leader clean lap × sc multiplier  (111.847 s)
PASS  SC lap: dots 0.75 s apart, SC marker on the leader  (spacing 0.750 s)
PASS  no SC marker on the restart lap
PASS  DNF car removed from the map right after its lap
PASS  intervals of running cars sum to the last car gap
PASS  dot enters pit lane at pitEntryFraction (at Q0)  (p before entry 0.9360)
PASS  still on the pit lane across the S/F boundary  (r 0.152 → 0.254)
PASS  rejoins at pitExitFraction at its cum-based position (full P_s applied once)  (rejoin p 0.1038, cum-based p 0.1038)
PASS  VSC lap: pit-lane P_s = vsc_pit_loss_s
PASS  fastestLap_s is the minimum completed green lap
PASS  lapped count = floor(gap_s / lap_time_scale_s) for every car
All mapping tests passed.

$ node output/developer/broadcast.test.mjs  # exit 0
PASS  roster: 12 distinct codes, slot order LIN OKA DEL HOL BRA VAR BAT SAA RAM FEN MOR KER
PASS  roster: VAR #7 Halcyon car A (player), LIN #8 Halcyon car B
PASS  roster: both cars of a team share the colour
PASS  arrows: ▲k/▼k set on change, visible 3 boundaries, none on retired cars  (2954 position changes checked)
PASS  battle pop-ups: adjacent pair, one per boundary, never on SC/VSC laps  (1447 battle pop-ups)
PASS  battle repeat: same pair not again within 5 boundaries
PASS  fastest lap: no pop-up laps 1–2, each strictly faster  (218 pop-ups)
PASS  pit pop-ups: player own, rivals merged (3 codes then +n)
PASS  E1a SAFETY CAR DEPLOYED at the boundary before the SC lap
PASS  E1b SAFETY CAR IN THIS LAP on the last SC lap only
PASS  E1c VIRTUAL SAFETY CAR at the lap-19 boundary
PASS  E1d VSC ENDING at the lap-20 boundary (lap 21 is the last VSC lap)
PASS  no battle pop-ups on the VSC boundaries
PASS  E5 teammate retirement: RETIRED · LIN / Lindqvist — mechanical, priority 2
PASS  E6 player puncture: PUNCTURE · VAR / Medium · pitting, priority 2
PASS  E5 rival retirement priority 3
PASS  player retirement makes no E5 pop-up (overlay instead)
PASS  E5 merges: RETIRED / OKA · DEL · HOL +1
PASS  queue drops the lowest-priority item when a 4th arrives
PASS  stale E3/E4 dropped at the next boundary
PASS  E1c pre-empts the showing pop-up (slide-out)
PASS  only the newer of two E1 items waits
PASS  E1 shows next
PASS  Fast speed shortens durations by 0.8
All broadcast tests passed.

$ node output/developer/tools/static-checks.mjs  # exit 0
PASS  params.json identical to output/race-engineer/params-v3.json  (byte-for-byte equal)
PASS  params.js embeds params.json unchanged  (generated by embed-params.sh)
PASS  sim.js has no DOM access  (0 lines use document./window./location./navigator.)
PASS  mapping.js has no DOM access  (0 lines use document./window./location./navigator.)
PASS  broadcast.js has no DOM access  (0 lines use document./window./location./navigator.)
PASS  no image/audio/font files in output/developer  (27 files, all code/text)
PASS  no fetch / <audio> / <img> / Audio() / url() loads in game files  (none found)
PASS  index.html loads only local JS/CSS
PASS  system font stacks only (no @font-face, no web fonts)
PASS  no official F1 names in game files  (none found)
PASS  AudioContext created/resumed only inside unlock() on a trusted gesture
PASS  speak() reachable only after unlock
All static checks passed.

$ diff -u output/race-engineer/params-v3.json output/developer/params.json  # exit 0
(no output)
```

The sim transcript keeps every check name and condenses some per-check numeric detail; other node outputs are transcribed in full. Browser sections reproduce each runner's summary output; the runners also print measured evidence for every check during execution.

### Browser runners

```text
$ node output/developer/tools/accept-browser.mjs  # exit 0
SUMMARY
PASS  1 Setup defaults (rewritten)
PASS  3 Pit stop (kept)
PASS  4 Cancel box (kept)
PASS  6 Tyre cliff (rewritten)
PASS  5 Last-lap lock (kept)
PASS  2 Race length (rewritten)
PASS  10 End of race and scoring (rewritten)
PASS  Best score persists
PASS  7 Safety car alert (rewritten)
PASS  9a AI cars react to SC — HARD (rewritten)
PASS  9b AI cars ignore SC — EASY (rewritten)
PASS  11 2-compound rule (rewritten)
PASS  8 Cheap stop under SC (rewritten)
PASS  12 Same seed, same race (kept)

$ node output/developer/tools/accept-broadcast.mjs  # exit 0
SUMMARY
PASS  B1 Map spacing
PASS  B2 Pit lane
PASS  B3 SC marker at leader and visible only during SC
PASS  B4 Position arrows and 12-row tower / INT-GAP toggle
PASS  B5 Pit-stop pop-up, wheel-gun sound, R8 and merged rival stops
PASS  B6 Battle pop-ups
PASS  B7 Fastest-lap pop-ups
PASS  B8 Radio card and call sequence
PASS  B9 Mute
PASS  B10 Voice OFF and both no-voice fallbacks
PASS  B11 First-click gating and lights-out audio
PASS  B12 Reduced motion, full-motion control and identical results

$ node output/developer/tools/accept-weekend.mjs  # exit 0 (headless Chrome allowed outside sandbox)
SUMMARY
PASS  W1 Briefing content
PASS  W1 Planner rows
PASS  W2 Start tyre from planner
PASS  W3 Starting grid
PASS  W3 Grid for seed 20261203
PASS  W5 Car panel and rejoin preview (scripted case)
PASS  W8 VSC overlay, banner, outline, radio and frozen gaps
PASS  W6 SC banner and outline
BLOCKED  W9 bullet 1: lap-15 boundary top line is the RETIRED line
PASS  W9 Race control log (bullets 2–6)
PASS  W8 Box under VSC
PASS  W4 No scrollbar at 1280×800
PASS  W10 Suggestion and SET TYRE
PASS  W7 Gaps close under SC
PASS  W10 Suggestion updates with SC banner
PASS  W12 Results screen
PASS  W7 20 s lead reduced by restart
PASS  W13 Player retirement overlay and WATCH
PASS  W13 SKIP TO RESULTS
PASS  W11 New radio lines
PASS  W14 Reduced motion
PASS  W14 Full-motion control
PASS  W14 Same URL results unchanged
```

## Fixes

1. Update the dashboard rejoin forecast to account for AI cars pitting in the same lap (or otherwise define an estimate whose error is clearly bounded). Add a browser acceptance case with the lap-15 VSC stop wave and compare the predicted position to the player’s actual position immediately after the stop. The current fan-playtest case predicted P7 and produced P4.

W9 bullet 1 is not listed as a build fix: it remains **BLOCKED pending design v9**, in line with the producer’s instruction. It must be rerun against the resolved design before the build can be approved.

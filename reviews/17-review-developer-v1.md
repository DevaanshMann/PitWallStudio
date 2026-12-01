# Review 17 — developer v1

**Reviewer:** Race Steward
**Task reviewed:** `tasks/done/16-developer-build-broadcast.md`
**Files reviewed:** `output/developer/`, `output/race-engineer/track-mapping.md`, `output/game-designer/design-doc-v4.md`, `tasks/00b-brief-broadcast-upgrade.md`, `roles/developer.md`

## Verdict
APPROVED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Task 16: Sim unchanged; params identical; existing sim tests pass without edits | PASS | Params diff below is empty (exit 0). `git diff ab33796 -- output/developer/sim.test.mjs` is empty. `sim.test.mjs` exited 0; output below. `sim.js` only adds a `lapTimes` history field and appends the already-calculated `lapTime`; no rules, RNG, ordering, or lap-time expressions changed (`git diff ab33796 -- output/developer/sim.js` below). Golden equality further checks observable results. |
| Task 16: Golden result comparison against `ab33796` | PASS | `golden.test.mjs` exited 0: all outputs identical for 180 races (20 seeds × 3 difficulties × 3 input sets), 54,000 car-laps. Script compares per-car lap times, stops, pit laps, SC history and classification; a result mismatch increments failures and exits nonzero. Verified the saved reference source exactly matches `git show ab33796:output/developer/sim.js`: both SHA-256 `494220d6d3b4f070adc2b42f2d1990b60156254c1af0deb500f1d0f14241744a`; no-index diff empty. |
| Task 16: no assets or external resource loads; synthesized audio only | PASS | `static-checks.mjs` exited 0. It traverses `output/developer/` for non-code/text assets and scans loaded game modules for `fetch`, `<audio>`, `<img>`, `Audio`, XHR, dynamic imports and CSS `url()`. `index.html` loads only local JS/CSS and a data favicon. |
| Task 16: audio remains locked until first user gesture | PASS | B11 in `accept-broadcast.mjs` drove four laps and a box call using script-only (untrusted) clicks: locked state, 0 AudioContexts, 0 `speak()` calls, not speaking. After one trusted CDP click it observed running state, one context and `resume()`. Runner exited 0. This exercises the page opened by `file://`. |
| Task 16: reduced-motion behavior | PASS | B12 emulated `prefers-reduced-motion: reduce`: one dot position over 142 frames; halo and flag animation `none`; fixed wave values at both samples; first popup frame at identity transform with `0s` transition; row highlight `steps(1)`. Full-motion controls showed movement, slide, varying wave and pulse/flash. Runner exited 0. |
| Task 16: on-screen map spacing vs mapping formula | PASS | B1 independently computed expected spacing from sim state and design geometry. Screen P1–P2 spacing was 0.02622 lap; `2.402 s / 91.610 s = 0.02622`, error `4.2e-17`, below design B1's ±0.02 tolerance. Tower and dot order and all tooltips also matched. `mapping.test.mjs` separately checked 50 seeds × 30 laps (max error `5.6e-17`). |
| Task 16: static `file://`, zero browser errors/external requests, normal race 2–5 min | PASS | Both Chrome runners open `file://` pages. Every console error/warning/exception or non-file request adds a failed result; both suites exited 0. Legacy browser suite measured GO→Result at 151.5 s at Normal (SC pause excluded). |
| Task 16: all v2 and new browser design tests pass; checks are not unconditional | PASS | `accept-browser.mjs` exercised design §8 tests 1–12 plus best-score persistence; all 14 checks passed, including outcomes, measured race timing and SC/rival behavior. `accept-broadcast.mjs` exercised B1–B12 and additional map/audio/motion checks; all 19 checks passed. I inspected `sim.test.mjs`, `golden.test.mjs`, `mapping.test.mjs`, `broadcast.test.mjs`, `static-checks.mjs`, and both browser runners: their assertions compare computed values, accumulate failures or record false on errors, and exit nonzero on failure. The browser runners' guards convert thrown errors to FAIL; neither runner has an unconditional passing test. |
| Task 16: no official F1 material; system fonts only | PASS | Static scan found no official team/name hits in game modules; no graphic/audio/image assets or web font loads exist. CSS uses the system font stack, no `@font-face` or web fonts. The design's fictional teams and flat colors are used. |
| Task 16: Conventional Commit | PASS | Latest build commit is `704c096 feat: add broadcast race screen with map, tower, pop-ups and audio`, Conventional Commit format and no prohibited attribution. |
| Brief item 1: original map/pit lane, team-colored moving dots, player/SC marker, spacing driven by sim gaps | PASS | Mapping and path checks pass; B1 confirms measured spacing; B2 verifies pit lane and rejoin; B3 verifies SC visibility and co-location with the leader. Map is the approved fictional Port Aurelia geometry. |
| Brief item 2: broadcast tower, stripes, round tyre icons, INT/GAP toggle, position arrows | PASS | B4 verifies INT default, G toggle, interval values against gap differences, team stripes, letter-and-color icons, and 15 position changes with arrows shown for the specified three boundaries. |
| Brief item 3: battle, pit, SC and fastest-lap pop-ups | PASS | B3/B5/B6/B7 exercise SC deployment/in-lap, pit stops and rival merging, battle threshold/repeat behavior, and strictly faster fastest-lap holder popups. |
| Brief item 4: radio card, animated waveform and speaker identification | PASS | B8 verifies ENGINEER and DRIVER text, transcript, live indicator, changing bars while speaking and flat idle bars; paired radio audio sequence was instrumented. |
| Brief item 5: Web Audio/speech radio, synthesized static/beeps, pit/lights-out sound, mute, first-click and voice-off | PASS | B5 verifies pit effects; B8 verifies beep/static/speech/static/beep and paired “Copy”; B9 mute cancels speech and silences subsequent audio while transcript continues and persists; B10 verifies voice-off and unavailable-voice fallback; B11 verifies first-click gating and lights-out effects. |
| Brief constraint: original styling; no official graphics, fonts, logos, liveries or recordings | PASS | Static asset/source scans pass; system font stack only; approved design uses fictional teams/circuit and no supplied image/audio assets. |
| Brief constraint: no audio/image files; Web Audio and `speechSynthesis` only | PASS | Static file/load scan passes; audio sequence and synthesized pit/light sounds are observed in B5/B8/B11; speech calls are instrumented in B8/B10/B11. |
| Brief constraint: static page, old tests pass, simulation unchanged | PASS | `file://` browser runs pass with no external requests; `sim.test.mjs` passes; params match byte-for-byte; golden comparison against `ab33796` is exact. |
| Brief constraint: respect reduced motion | PASS | B12 emulation verified boundary-only dots/SC, immediate popup, fixed wave and disabled pulse/flash; result classification matches full motion and reference build. |

## Required command output

`node output/developer/sim.test.mjs` — **exit 0**:

```text
PASS  worked example M→H (25,25)  (sim 4654.43 s, expected 4654.4 s, diff 0.03 s)
PASS  worked example S→M→S (17,16,17)  (sim 4636.98 s, expected 4637 s, diff -0.02 s)
PASS  worked example S→H→S (15,20,15)  (sim 4649.10 s, expected 4649.1 s, diff -0.00 s)
PASS  player grid slot on NORMAL
PASS  grid starting offsets
PASS  player grid slot on HARD
PASS  same seed, same race
PASS  forced SC starts on lap 20
PASS  SC stop costs sc_pit_loss_s  (lap-20 delta 12.000 s)
PASS  SC stop recorded on lap 20
PASS  rivals always use two compounds (600 races)
PASS  one-compound player classified last with RULE (600 races)
PASS  HARD: eligible rivals box under SC on lap 8  (eligible [1,3,5] pitted [1,3,5])
PASS  HARD: eligible rivals box under SC on lap 12  (eligible [1,2,3,4,5] pitted [1,2,3,4,5])
PASS  EASY: rivals ignore the SC on laps 8–10  (with SC [[],[],[]] without [[],[],[]])
PASS  EASY: rivals ignore the SC on laps 12–14  (with SC [[],[],[3,5]] without [[],[],[3,5]])
PASS  score arithmetic  (P4 score 300)
PASS  no stop on last lap

All tests passed.
```

`node output/developer/golden.test.mjs` — **exit 0**:

```text
PASS  golden check vs ab33796: 180 races (20 seeds × 3 difficulties × 3 input sets), 54000 car-laps, 180 identical
```

Browser acceptance outputs — both runners opened `file://` and **exited 0**. Legacy §8 summary:

```text
PASS  1 Setup defaults
PASS  3 Pit stop
PASS  4 Cancel box
PASS  6 Tyre cliff
PASS  5 Last-lap lock
PASS  2 Race length
PASS  11 2-compound rule
PASS  10 End of race and scoring
PASS  Best score persists (§7)
PASS  7 Safety car alert
PASS  8 Cheap stop under SC
PASS  9a Rivals react to SC — HARD ?seed=42&sc=8
PASS  9b Rivals ignore SC — EASY ?seed=42&sc=8 vs ?seed=42
PASS  12 Same seed, same race
```

Broadcast §12 summary:

```text
PASS  B1 Map spacing: P1–P2 dot spacing = gap / L_map (±0.02)
PASS  B2 Pit lane: enters at pit entry, follows lane as VAR PIT, rejoins after S/F at the new gap
PASS  B3 SC marker placed at the leader's mapped position (p_sc = p_leader)
PASS  B3 SC marker visible laps 20–22 only; SAFETY CAR DEPLOYED ~4 s; IN THIS LAP on the last SC lap
PASS  B8 Radio card and call sequence
PASS  B9 Mute (M)
PASS  B5 Pit-stop pop-up, wheel-gun sound and R8; rival stops merged
PASS  B4 Position arrows ▲k/▼k shown for 3 boundaries
PASS  B4 Tower INT/GAP toggle (G), round tyre icons, team stripes
PASS  B10 Voice OFF (V): beep → static → beep, no speech, card ≈ 0.06 s/char (1.2–4 s per line)
PASS  B10 Fallback: no speechSynthesis → VOICE N/A (disabled), calls run silent
PASS  B10 Fallback: speechSynthesis with no voices after 2 s → VOICE N/A, calls run silent
PASS  B6 Battle pop-ups
PASS  B7 Fastest-lap pop-ups
PASS  B11 First-click gating: locked until the first trusted gesture, then running
PASS  B11 GO plays lights-out blips while the lap-1 bar is already filling
PASS  B12 Reduced motion: dots/SC only at boundaries, no slide, fixed wave, no pulse/flash
PASS  B12 Full motion (control): dots move every frame, slide-in, random wave, pulse and flash on
PASS  B12 Results unchanged: reduced motion = full motion = build ab33796
```

`diff -u output/race-engineer/params-v2.json output/developer/params.json` — **exit 0**:

```text
(no output; files are byte-for-byte identical)
```

`git diff ab33796 -- output/developer/sim.js` — **exit 0**:

```diff
@@ -95,6 +95,7 @@
         stints: [{ compound, laps: 0, pastCliff: 0 }],
         lastLap: null,
         prevLap: null,
+        lapTimes: [], // display-only history of completed lap times (track-mapping.md fastest lap)
         pitThisLap: false,
@@ -234,6 +235,7 @@
       car.prevLap = car.lastLap;
       car.lastLap = lapTime;
+      car.lapTimes.push(lapTime);
       car.cum += lapTime;
```

The two additions expose already-computed lap times for fastest-lap display. The golden test compared outcomes from both implementations on identical inputs and found no result changes.

## Fixes (only if CHANGES REQUESTED)
None.

# Pit Wall — Build notes (v3: broadcast race screen)

**Task:** `tasks/in-progress/16-developer-build-broadcast.md`
**Inputs (the approved set listed in task 16):**
- `output/race-engineer/track-mapping.md`, APPROVED in `reviews/15-review-race-engineer-v1.md`. There is no `display-params.json`, so nothing extra was copied.
- `output/game-designer/design-doc-v4.md`, APPROVED in `reviews/19-review-game-designer-v2.md`. v3 is superseded and was not used.
  Task 16 says "design v3" in its reduced-motion and test criteria. I read those as the v4 sections (§10 and §12), which carry the v3 content with mapping names updated.
- Sim params unchanged: `output/race-engineer/params-v2.json`. Reference build: commit `ab33796`.
- `tasks/00b-brief-broadcast-upgrade.md`, `roles/developer.md`, `AGENTS.md`.

Earlier history: v1 (task 04, commit `9a24a78`) and v2 (task 11, commit `ab33796`, "Fixed: #1" from `reviews/05-review-developer-v1.md`). Both are summarised at the end.

## How to run
- **Play:** open `output/developer/index.html` in Chrome (`file://`). There is no server, no build step and no network. Sound starts after your first click or key press.
- **Node tests** (each exits 0):
  `node output/developer/sim.test.mjs` · `node output/developer/golden.test.mjs` · `node output/developer/mapping.test.mjs` · `node output/developer/broadcast.test.mjs` · `node output/developer/tools/static-checks.mjs`
- **Browser tests** (headless Chrome, `file://`; each exits 0):
  - `node output/developer/tools/accept-browser.mjs`: design §8 tests 1–12, about 2.5 min, ports 9311–9319.
  - `node output/developer/tools/accept-broadcast.mjs`: design §12 tests B1–B12, about 9 min, ports 9401–9419, run in groups of up to four browsers.
  - Logs from this build: `tools/accept-browser.log` and `tools/accept-broadcast.log`.
- **Test hooks** (design §8): `?seed=N` and `?sc=N`.

## Params (script copy and embed; unchanged since v1)
```sh
cp output/race-engineer/params-v2.json output/developer/params.json
output/developer/embed-params.sh        # writes params.js = "globalThis.PITWALL_PARAMS = <params.json>;"
diff output/race-engineer/params-v2.json output/developer/params.json   # no output
```

## Files
| File | Role | Changed in v3 |
|---|---|---|
| `sim.js` | Race simulation (no page access). | **Only** adds `car.lapTimes`, a display-only history: one `push` of the lap time already computed. Nothing else changed. |
| `mapping.js` | New, pure. `track-mapping.md` formulas (`L_map`, `p_i`, pit lane `r` / `delay_s` / `P_s`, SC marker, `interval_s`, `gap_s`, `fastestLap_s` / `fastestSlot`, `sc_in_this_lap`) and design §3.5 geometry. | new |
| `broadcast.js` | New, pure. Team codes and colours (§3.6), tower arrows (§3.7), pop-up detection E1–E4, merging, queue and battle repeat rule (§3.8). | new |
| `audio.js` | New. Web Audio and speechSynthesis: gating, sound effects, radio calls, mute and voice settings (§9). It exposes `window.PitWallAudio.state`. | new |
| `map.js` | New. SVG map rendering (§3.5, §3.6). | new |
| `game.js`, `index.html`, `style.css` | Broadcast race screen, Screen A sound row, radio card, reduced motion. All v2 behaviour and element ids are kept. | updated |
| `params.json`, `params.js`, `embed-params.sh` | Unchanged. | — |
| `sim.test.mjs` | Unchanged: no assertion edited. | — |
| `golden.test.mjs`, `mapping.test.mjs`, `broadcast.test.mjs` | New Node tests. | new |
| `tools/` | Test tools only, never loaded by the game: `cdp.mjs`, `instrument.mjs`, `accept-browser.mjs`, `accept-broadcast.mjs`, `static-checks.mjs`, and `golden/sim-ab33796.js` (the reference sim). | updated/new |

## Task 16 acceptance criteria
| Criterion | Result | Evidence |
|---|---|---|
| Sim unchanged | PASS | `diff output/race-engineer/params-v2.json output/developer/params.json` gives no output. `git diff ab33796 -- output/developer/sim.test.mjs output/developer/params.json` is empty. `node output/developer/sim.test.mjs` exits 0 (output below). |
| Golden check | PASS | `golden.test.mjs` covers 20 seeds × 3 difficulties × 3 fixed input sets = **180 races and 54,000 car-laps**. Every lap time of every car, plus stops, pit laps, SC windows and the classification, is identical (`===`) to `sim.js` at `ab33796`. Negative control: changing the SC multiplier by 1e-7 makes 144 of 180 races fail. |
| No asset files | PASS | `tools/static-checks.mjs`: all 23 files in `output/developer` are code or text. The game files contain no `fetch(`, `<audio`, `<img`, `new Audio(`, `XMLHttpRequest`, dynamic `import(` or CSS `url(`. `index.html` loads only local JS and CSS plus a `data:,` favicon. All sound is Web Audio and `speechSynthesis`. |
| First-click gating | PASS | **Scripted:** B11 drives 4 laps and a box call with scripted (untrusted) clicks only. The state stays `"locked"` with **0 AudioContexts and 0 `speak()` calls**; one real click then gives `"running"`, 1 AudioContext and `resume()` called. **Code reference:** `audio.js:52-78` `unlock()` returns unless `e.isTrusted`. `new AudioContext` is at line 58 and `resume()` at line 59, both only inside it. `speak` (line 241) is reached only through `request()`, which drops calls while locked. |
| Reduced motion | PASS | B12, using headless Chrome's `prefers-reduced-motion: reduce` emulation, with a full-motion control run. See the B12 rows below. |
| Map spacing | PASS | B1 compares the on-screen P1–P2 dot spacing with `gap / L_map`. The expected value is computed in Node from `sim.js` for the same seed, and the screen arc fraction is projected independently onto the design's circuit points. Error was **1.2e-16 lap** (tolerance ±0.02 from design B1; `track-mapping.md` states the spacing is exact and gives no numeric tolerance). `mapping.test.mjs` also checks 1,500 cases with a maximum error of 5.6e-17. |
| Static (`file://`, no errors, no network, 2–5 min) | PASS | Every browser test page logged zero console errors, warnings or exceptions, and its only requests were the 9 local `file://` files. Race time at Normal speed: **150.8 s** (v2 test 2). |
| Design tests | PASS | All v2 §8 tests and all §12 B tests pass (tables below). Every check asserts measured values; there is no unconditional pass, and a test that throws records FAIL. |
| No official F1 material | PASS | `static-checks.mjs` finds no official names in the game files. Only system font stacks are used (no `@font-face` or web fonts). Teams are the design's fictional names, codes and flat colours. |
| Commits | PASS | Local commit `feat: add broadcast race screen with map, tower, pop-ups and audio` (Conventional Commits, no AI mentions). |

### How the golden reference was produced
```sh
git show ab33796:output/developer/sim.js > output/developer/tools/golden/sim-ab33796.js
git show ab33796:output/developer/sim.js | shasum -a 256   # 494220d6…744a, equal to the saved file
```
`golden.test.mjs` loads both modules and runs each race through both with identical inputs:
- start SOFT and box on lap 18 for Hard;
- start MEDIUM and never box;
- start MEDIUM with `sc=20`, box on lap 20 for Soft and on lap 38 for Hard.

It then deep-compares the results with `===`. No stored numbers are involved, so the reference is the exact approved code.

## Design §12 broadcast tests (headless Chrome, `tools/accept-broadcast.mjs`; full output in `tools/accept-broadcast.log`)
Speech in these tests uses a logged fake with two English voices (`tools/instrument.mjs`), because headless Chrome on macOS has real system voices that would speak aloud. The audio graph is recorded by wrapping `OscillatorNode` and `AudioBufferSourceNode` `start()` and `AudioNode.connect()`. Chrome runs with `--mute-audio`.

| Test | Result | How it was checked / evidence |
|---|---|---|
| B1 Map spacing | PASS | `?seed=42`, paused mid lap 6. On-screen P1–P2 spacing was 0.02622 lap, and gap 2.402 s ÷ `L_map` 91.610 s = 0.02622. The tower order matched the sim order (1,5,3,0,2,4), the dots were in that order along the track, and every tooltip `p_i` matched the screen position within 0.002. |
| B2 Pit lane | PASS | `?seed=42`, box on lap 10, every frame recorded:<br>• 73 frames on the lane. The first lane point was 3.0 units from Q0 and the last 5.9 from Q4, against a largest per-frame step of 24.1 units.<br>• All lane frames lie on the dashed lane polyline, labelled `VAR PIT ►`.<br>• It rejoined at lap fraction 0.1051 (`pitExitFraction` 0.1036).<br>• On lap 12, spacing behind the car ahead was 0.1646, equal to the sim's gap ÷ `L_map`. See interpretation 1 for why the lane is driven in display lap 11. |
| B3 SC marker and pop-ups | PASS | `?seed=42&sc=20`:<br>• The marker was hidden in all 2,662 frames before lap 20, visible in all 581 frames of laps 20–22 and hidden afterwards.<br>• `SAFETY CAR DEPLOYED` (amber) stayed on screen 4.23 s at Normal (250 ms slide-in + 4.0 s).<br>• `SAFETY CAR IN THIS LAP` first appeared on lap 22.<br>• Placement: the marker centre sat on the leader's dot in all 429 frames (max distance 0.000 units). |
| B4 Tower | PASS | The header reads INT at start and toggles INT → `G` → GAP → `G` → INT. Every INT value equals the GAP difference to the car ahead (±0.11 for display rounding), and the leader shows `LEAD`. Every row has a round tyre icon of the right colour with its letter (radius 50 %) and the right team-colour stripe. Arrows: 29 consecutive boundaries were snapshotted with 15 position changes; every ▲k/▼k matched, was visible for boundaries N to N+2 and was gone at N+3. |
| B5 Pit-stop pop-up | PASS | The pop-up `PIT STOP · VAR` / `Medium → Hard · 23.0 s` appeared on lap 11. The audio log showed 4 highpass-3000 Hz wheel-gun bursts and a lowpass sawtooth pull-away, and the radio showed R8. Rival stops were merged into `PIT STOPS` pop-ups (`HOL 23.0 s · MOR 23.0 s`; `OKA 23.0 s · DEL 23.0 s · BRA 23.0 s`), with no separate single pop-ups. |
| B6 Battle | PASS | Full `?seed=42` race, 3 battle pop-ups (on laps 17, 23 and 48). At each one's boundary, the INT-mode tower showed P(k+1) at ≤ 1.0 s on a green flag, and no pair repeated within 5 boundaries. `broadcast.test.mjs` adds 234 battle pop-ups over 60 seeds. |
| B7 Fastest lap | PASS | The same race had 8 pop-ups, the first on lap 6 (none for laps 1–2). Each named the ★ FL holder in the tower at that boundary, and the times were strictly decreasing, from 1:31.610 to 1:29.738. |
| B8 Radio card and call | PASS | After pressing B, the headline read `ENGINEER: Box, box. Hard ready.`, `● LIVE` showed, and the bars animated in the engineer colour. Audio sequence: OPEN 1400 Hz → STATIC → BED → speak "Box, box. Box this lap." (engineer voice, pitch 1, rate 1.1) → STATIC → BED → speak "Copy." (driver voice, pitch 0.85) → STATIC → CLOSE 1000 Hz. The transcript gained ENGINEER and DRIVER "Copy." lines. Afterwards LIVE was hidden and the bars were flat (2 px). |
| B9 Mute | PASS | `M` during speech: the button read `♪ MUTED` (`aria-pressed=false`), speech was cancelled, and 0 sound events followed. A later call still animated the card and added transcript lines. After a reload, Screen A and the race both read `♪ MUTED`. |
| B10 Voice off and fallback | PASS | **Voice OFF (`V`):** OPEN → STATIC → STATIC → STATIC → CLOSE with no speech; the card stayed live 3.08 s (expected 3.04 s from 0.06 s per character, clamped to 1.2–4 s per line).<br>**`speechSynthesis` deleted before load:** `VOICE N/A`, disabled, tooltip "No speech voice in this browser"; same silent sequence; live 3.25 s.<br>**Voice list still empty 2 s after unlock:** `VOICE N/A`, silent sequence. |
| B11 First-click gating | PASS | Untouched (only scripted clicks): `"locked"`, 0 AudioContexts, 0 `speak()`, `speechSynthesis.speaking` false. One click gives `"running"`. GO schedules 5 square 660 Hz blips at 0.00/0.20/0.40/0.60/0.80 s and the whoosh at 1.05 s, while the lap-1 bar is already filling. |
| B12 Reduced motion | PASS | Under emulated `reduce`:<br>• the player dot had 1 position over all 136 frames of lap 2;<br>• halo animation `none`; SC flag animation `none`;<br>• the wave showed the fixed pattern (10,17,24,14,20,12,23,16,11,19,13,18 px) at two different times;<br>• the pop-up's first frame was already in place (transform identity, transition 0 s);<br>• the row highlight used `steps(1)`.<br>The full-motion control run showed the opposite for every item: 88 dot positions in 88 frames, a sliding transform, a random wave, and pulse and flash on. |
| B12 Results unchanged | PASS | `?seed=42`, MEDIUM, box on lap 10. The classification tables were identical with reduced motion, with full motion and in build `ab33796` (extracted with `git archive ab33796`). |

## Design §8 tests (v2, unchanged; `tools/accept-browser.mjs`; full output in `tools/accept-browser.log`)
The runner now reads the broadcast tower's columns (Δ, P, stripe, driver, tyre, stops, INT/GAP, tags). Every assertion is unchanged.

| # | Test | Result | Evidence |
|---|---|---|---|
| 1 | Setup defaults | PASS | NORMAL and MEDIUM selected; "Target: finish P2 or better"; "Grid slot: P4"; cliffs 15/25/36; START enabled; 0 errors. |
| 2 | Race length | PASS | 150.8 s from GO to the Result screen at Normal (150 ± 5). |
| 3 | Pit stop | PASS | Box on lap 10 with Next tyre H: `BOX ARMED ✔`, then `PIT` tag, `H0`, Stops 1 and "Good stop. Out in P6 on Hard." |
| 4 | Cancel box | PASS | Armed and cancelled on lap 12: Stops stayed 1→1, tyre went H1→H2, no PIT tag. |
| 5 | Last-lap lock | PASS | On `LAP 50 / 50` the box button is disabled with tooltip "No stops on the last lap". |
| 6 | Tyre cliff | PASS | AMBER at age 13 with the radio warning, RED at 15. Laps 11–13 averaged 92.534 s and laps 19–21 averaged 93.478 s. |
| 7 | SC alert | PASS | Auto-pause on lap 20 with an overlay showing 12 s and 23 s, the flag reading `■ SAFETY CAR — 3 laps left`, and the SAFETY CAR radio. |
| 8 | Cheap stop under SC | PASS | Lap 20 cost exactly +12.000 s more than staying out; the result line read "…stop under safety car on lap 20 saved ~11s." |
| 9a/9b | Rivals and SC (task-11 setup `?seed=42&sc=8`) | PASS | HARD: the 3 eligible rivals pitted, with "(under SC)" lines. EASY: the pit list matched the no-SC run. |
| 10 | End of race and scoring | PASS | 6 rows in order and the score arithmetic matches. |
| 11 | 2-compound rule | PASS | The player ran M50 and was classified last with `RULE` and TARGET MISSED. |
| 12 | Same seed, same race | PASS | Identical classification tables. |
| — | Best score persists | PASS | Shown after a reload. |

## Node test output
`node output/developer/sim.test.mjs` (exit 0, file unchanged since `ab33796`):
```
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
`node output/developer/golden.test.mjs` (exit 0):
```
PASS  golden check vs ab33796: 180 races (20 seeds × 3 difficulties × 3 input sets), 54000 car-laps, 180 identical
```
`node output/developer/mapping.test.mjs` (exit 0):
```
PASS  circuit length 3.0892  (3.08925)
PASS  vertex lap fractions match design §3.5  (max diff 4.9e-5)
PASS  pit lane length 0.6025  (0.60250)
PASS  pit box at r = 0.4086  (0.40863)
PASS  pit entry fraction lands on Q0  (0.1201,0.8201)
PASS  pit exit fraction lands on Q4  (0.6200,0.8500)
PASS  L_map = 92.025258  (92.025258)
PASS  worked example order, cum and p_i to 6 decimals  (1:0.400000 5:0.375482 3:0.358063 0:0.285720 2:0.255579 4:0.222042)
PASS  P1–P2 spacing = gap / L_map (50 seeds × 30 laps)  (max error 5.6e-17)
PASS  dot enters pit lane at pitEntryFraction (at Q0)  (p before entry 0.9360)
PASS  still on the pit lane across the S/F boundary  (r 0.152 → 0.240)
PASS  rejoins at pitExitFraction at its cum-based position (full P_s applied once)  (rejoin p 0.1039, cum-based p 0.1039)
PASS  fastestLap_s is the minimum completed lap
PASS  intervals sum to the last car gap
PASS  sc_in_this_lap only on scEnd
```
`node output/developer/broadcast.test.mjs` (exit 0): 12 PASS, covering arrows (605 changes), battles (234), battle repeat, fastest lap (208), pit merging, SC pop-ups, and queue drop/stale/pre-empt/Fast ×0.8.
`node output/developer/tools/static-checks.mjs` (exit 0): 12 PASS (listed in the criteria table above).

## Interpretations (where the documents leave room; the mapping wins over the design, per design Appendix B)
1. **B2, "during lap 10 my dot leaves the track".** `track-mapping.md` places every dot relative to the leader: `p_i = frac(alpha − gap_i/L_map)`. A car more than about 5.9 s behind the leader therefore reaches its own `pitEntryFraction` after the sim boundary. The player (P6, roughly 10 s behind) drives the pit lane in display lap 11, and that is what the build shows. A car close to the leader enters before the boundary and stays on the lane across S/F; `mapping.test.mjs` checks this for the leader.
2. **Lane state after the stop.** Once the sim books the stop, the pitting car is routed through the lane using its no-stop position plus `delay_s = r · P_s`, so the full loss is applied exactly once at the exit (verified at rejoin). The routing stays active for the in-lap's boundary and the next one, so cars far behind can finish the lane. After that, plain `cum`-based placement applies.
3. **Field shift at a boundary.** Because positions are measured from the leader's `cum`, every dot shifts slightly at a boundary when the gaps change, most visibly when the lead changes. This comes straight from the approved formula; no smoothing was added (design §10: "no other easing").
4. **Lapped cars.** In both INT and GAP the cell reads `+n LAP(S)` followed by the remainder (for example `+1 LAP +3.2`). This follows the mapping's "lap count and time remainder".
5. **E3 green-flag rule.** A battle pop-up needs both the lap just completed and the coming lap to be green, so the flag is green while the pop-up shows (test B6).
6. **One rival stop at a boundary** shows as `PIT STOP · CODE` / `Old → New · loss`. Two or more merge into `PIT STOPS` (§3.8 rule 1).
7. **Corner labels T1–T14** are optional (§3.5) and were not drawn.
8. **Pop-up gating** hides the slot with `visibility` (not `display: none`) so its slide-in still plays after an overlay closes. Its timer is frozen from the same frame in which a boundary opens the SC overlay.
9. **The SC overlay is not a "pause"** for audio (§9.4 Pause refers to the PAUSE control). R3 "Safety car, safety car." therefore plays while the overlay is shown.
10. **Radio calls requested before the first click** are discarded (§9.1). Their transcript lines are still added.

## Known gaps
- Speech and sounds were verified through instrumentation (node types, frequencies, filters, timings, speak arguments), not by ear. Real system voices were not used in automated runs. The steward should listen once in desktop Chrome (B8 and B11).
- Layout below 1100 px (stacked columns) is a nice-to-have and was not visually checked.
- Inherited from v1, unchanged: design observations about §5 rule 5 (early M→H rival stops).

## Earlier versions (summary)
- **v1** (task 04): static game, sim and worked-example tests, design §8 tests 1–12, race time 150.9 s.
- **v2** (task 11, review 05 **Fixed: #1**): browser test 9 made non-vacuous with `?seed=42&sc=8` (9a HARD, 9b EASY) instead of the design's literal `sc=20`, where no rival is eligible.

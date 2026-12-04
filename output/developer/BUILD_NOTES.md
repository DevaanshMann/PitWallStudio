# Pit Wall — Build notes (v4: race weekend, brief #3)

## Task 43 (v4.2): Fixed: boss playtest #1, #2

**Task:** `tasks/done/43-developer-fix-weekend-v3.md`. **Inputs:** the boss's playtest reports (quoted in task 43),
`output/game-designer/design-doc-v10.md`, `output/race-engineer/model-spec-v8.md` (approved set unchanged since task 39).
**Commits:** `98f06a4` (both fixes, checks and sweep) · notes commit.

- **Fixed: boss playtest #1 (suggestion text overlap).** `game.js` toggled the state class `box` on `#suggestion-text`.
  That collided with the layout class `.box { position: absolute; … }`, so the text left the flex row and covered the
  label and SET TYRE. The state class is now `advise-stop` (`game.js`, with the `style.css` rule
  `.sugg-text.advise-stop` keeping the design amber).
  - **Check U1** (`accept-weekend.mjs`): `?seed=42&incidents=off`, Soft start, paused at the lap-14 boundary, where
    the model advises "Box lap 15 for Hard". It asserts that the text, label and SET TYRE boxes are pairwise
    non-intersecting, that the text's computed `position` is not `absolute`, and that its colour is rgb(255, 176, 32).
- **Fixed: boss playtest #2 (retired car label on the map).** `map.js` hid a retired car's `<g>` with
  `visibility="hidden"`, but the label `<text>` kept its own `visibility="visible"`, which wins in SVG. The group now
  gets `display="none"`, which removes every child from rendering, and the label is also set hidden.
  - **Check U2:** `?seed=42&dnf=11@10&incidents=off` (KER retires after lap 10). On every animation frame of laps
    11–20 (about 1,450), KER's dot, hole and label must have no rendered box with visible computed style. The tower
    still shows KER as `OUT`.
- **Both checks fail on `2b186b8`.** They were run against `git archive 2b186b8` with
  `PITWALL_BASE=file://…/index.html ONLY=U1,U2 node tools/accept-weekend.mjs`; the log is
  `tools/u-checks-on-2b186b8.log`:
  ```
  FAIL U1 Stop-advising suggestion: text, label and SET TYRE do not overlap; text not absolute; amber — … position absolute; … overlapping pairs: text×label, text×button
  FAIL U2 Retired car (KER, dnf=11@10): no dot, hole or label rendered on the map on any later frame — 1452 frames, laps 11–20; frames with a visible KER element: 1452 (first: lap 11, label true "KER", dot false, hole false)
  ```
- **Regression sweep: `tools/class-sweep.mjs`** (new, run with the node tests, exits 1 on a clash).
  - **What it collects:**
    - every run-time class: `classList` add/toggle/remove, every `className =` site (11 sites, each resolved to its
      element and values; the script fails if a new site appears), and interpolated template class values;
    - every layout class: a class that is the whole last compound of a `style.css` selector in a rule with layout
      properties.
  - **Result on this build:** no clash (PASS). Five run-time classes match layout classes, but each is the element's
    own class in `index.html` being re-set (`box` and `b-flag` on `#flag-banner`, `overlay` on both overlays,
    `speaker` on `#radio-speaker`), so they are intended. Scoped rules such as `.popup.shown`, `.tyre-card.selected`
    and `.chart svg` are not layout classes for a state class.
  - **Result on `2b186b8`:** exactly one clash, `.box (game.js classList on #suggestion-text) is a layout class: .box`.
- **Golden reference: unchanged.** No sim change; `golden.test.mjs` still finds 240/240 races identical.
- **Re-check (all logs regenerated in `tools/`):**
  - `node-tests.log`: seven files, all exit 0, 122 PASS.
  - `accept-browser.log`: 14 PASS, exit 0.
  - `accept-broadcast.log`: 19 PASS, exit 0.
  - `accept-weekend.log`: 25 PASS (W1–W14, R24, U1, U2), 0 BLOCKED, exit 0.
  - No console errors or network requests in any browser run.
  - W4: 1280 × 800 with no scroll.
  - Race length at Normal: 150.8 s.

---

## Task 39 (v4.1): Fixed: #1 (review 24); W9 (design v10)

**Task:** `tasks/done/39-developer-fix-weekend-v2.md`. **Inputs:** `reviews/24-review-developer-v1.md`,
`output/race-engineer/model-spec-v8.md` (APPROVED, `reviews/38-review-race-engineer-v5.md`), `worked-example-v6.md`,
`rejoin-accuracy-v8.md` + `rejoin_accuracy_v8.js`, `output/game-designer/design-doc-v10.md` (APPROVED,
`reviews/42-review-game-designer-v6.md`), `params-v3.json` (unchanged).
**Commits:** `bd37f83` log order · `797ddac` rejoin preview · final notes commit.

- **Fixed: #1 (review 24), the rejoin preview.**
  - `sim.js` `rejoinPreview(race_state, params)` follows model-spec-v8. At the boundary it projects the running lap
    with expected pace (noise at its mean, no incidents) and the flag multiplier. It adds the flag's pit loss for the
    player and for every AI car whose box call for that lap is already known. It then applies the GREEN / VSC / SC
    queue rule (M-4).
  - `game.js` calls it once per boundary (pit call, SC/VSC overlay, `PitWallQA.rejoin`).
  - **Evidence:**
    - The review's lap-15 VSC case (seed 53, 7 AI stops) now gives preview P4 and actual P4. v7 said P7.
    - The node implementation equals the Race Engineer's reference `rejoinPreviewV8` on 2,889/2,889 boundaries.
    - Within one place of the actual position in 99.96 % GREEN, 100 % SC and 99.71 % VSC cases (60 races).
    - New browser case R24 (`?seed=53&vsc=15&incidents=off`, Soft start): before the stop the pit call reads
      `Rejoin P4 if you box now · loss 17.0 s (VSC)`, which equals the model. After BOX + RESUME, 7 AI cars show PIT
      and the player is P4 (difference 0; the model's stated accuracy is ±1 place).
- **Fixed: W9 (design v10 §3.2b).** The log order inside a boundary is now, top to bottom: FASTEST LAP, flag, RETIRED,
  PIT, PUNCTURE. W9 bullet 1 passes as written (`L15 RETIRED BAT Batista — mechanical. Out on lap 15.` is the top
  line), and nothing is BLOCKED. Interpretation P-3 is superseded.
- **Golden reference: not regenerated.** Race results do not change: the preview never feeds back into the race step,
  and the log order is display only. `golden.test.mjs` still finds 240/240 races identical to `tools/golden/sim-brief3.js`.
- **Re-check (all logs regenerated in `tools/`):**
  - `node-tests.log`: six files, all exit 0, 121 PASS, 0 FAIL.
  - `accept-browser.log`: 14 PASS, exit 0.
  - `accept-broadcast.log`: 19 PASS, exit 0.
  - `accept-weekend.log`: 23 PASS (W1–W14 + R24), exit 0.
  - No console errors or non-`file://` requests in any browser run.
  - W4: 1280 × 800 with no scroll on every screen.
  - Race length at Normal: 150.8 s.
- **Tests changed:**
  - `sim.test.mjs`: the v4 cumulative-gap rejoin cases (P9/P8/P9 and the 6th-argument tie-break) are retired with the
    v7 function. They are replaced by the v8 cases above.
  - `accept-weekend.mjs`: W5 now calls the v8 signature, W9 is literal, and R24 is new.

---

# Build notes of brief #3 (task 23)

**Task:** `tasks/done/23-developer-build-weekend.md`
**Inputs (approved set listed in task 23):**
- Model: `output/race-engineer/model-spec-v7.md` (APPROVED, `reviews/34-review-race-engineer-v4.md`; it supersedes v6,
  approved in review 30) with `worked-example-v5.md` + `worked_example_v5.py`, and the unchanged companions
  `params-v3.json`, `montecarlo-v4.md` + `montecarlo_v4.py`, `track-mapping-v2.md`.
- Design: `output/game-designer/design-doc-v8.md` (APPROVED, `reviews/32-review-game-designer-v4.md`).
- Previous build `704c096`, `tasks/00c-brief-race-weekend.md` (assumption 6), `roles/developer.md`, `AGENTS.md`.

**Commits:** `3900590` sim and node tests (Phase A) · `b83016a` model interpretations · `5ffc336` UI (Phase B) ·
`7c06e2e` tower test fix · `79a7c6f` v7 citations · `cfebaad` position chart fix and test spies · final notes commit.
**Open item:** design test W9, first bullet, is BLOCKED by a design conflict (interpretation P-3 below, task 23 Blockers).

## How to run
- **Play:** open `output/developer/index.html` in Chrome (`file://`). Flow: briefing → TO THE GRID → START RACE → GO.
  There is no server, no build step and no network. Sound starts after your first click or key press.
- **Node tests** (each exits 0): `node output/developer/sim.test.mjs` · `montecarlo.test.mjs` · `golden.test.mjs` ·
  `mapping.test.mjs` · `broadcast.test.mjs` · `tools/static-checks.mjs`.
- **Browser tests** (headless Chrome, `file://`; each exits 0). Run them one at a time, because parallel runs distort the
  real-time measurements:
  - `node output/developer/tools/accept-browser.mjs`: design §8 tests 1–12 as kept or rewritten in §13.2, about 4 min.
  - `node output/developer/tools/accept-broadcast.mjs`: B1–B12 per §13.2, about 9 min.
  - `node output/developer/tools/accept-weekend.mjs`: W1–W14 at a 1280×800 viewport, about 10 min. `ONLY=W3,W9` runs a
    subset.
  - Logs from this build: `tools/accept-browser.log`, `tools/accept-broadcast.log`, `tools/accept-weekend.log`.
- **Test hooks** (design §13.0, model-spec-v7 override contract): `?seed=N`, `?incidents=off`, `?sc=N`, `?vsc=N`,
  `?dnf=SLOT@N` and `?puncture=SLOT@N`. The read-only `window.PitWallQA` exposes `suggestion`, `rejoin`, `flag` and
  `testOverrideErrors`.

## Params (script copy and embed)
```sh
cp output/race-engineer/params-v3.json output/developer/params.json
output/developer/embed-params.sh        # writes params.js = "globalThis.PITWALL_PARAMS = <params.json>;"
diff output/race-engineer/params-v3.json output/developer/params.json   # no output
```

## Files
| File | Role | Brief #3 change |
|---|---|---|
| `sim.js` | Pure model (no page access): CPython-compatible seeded generator, qualifying, 12-car lap step, SC/VSC/incidents, overrides, briefing functions, rejoin, suggestion, design §5 AI rules, §7 results. | rewritten |
| `mapping.js` | track-mapping-v2: `lap_time_scale_s`, active cars only, lapped count, SC marker, pit lane (v1 rule). | rewritten |
| `broadcast.js` | Roster (§3.6a), arrows, pop-ups E1a–E1d, E2–E6, merging, queue. | rewritten |
| `map.js` | 12 dots, hollow car-B dots, retired cars hidden, yellow outline. | updated |
| `game.js`, `index.html`, `style.css` | Briefing, grid, 1280×800 dashboard (absolute design boxes), banner, log, suggestion, overlays, results and charts. | rewritten |
| `audio.js` | Unchanged; the new radio lines R14–R22 use its existing call API. | — |
| `params.json`, `params.js` | Copied from `params-v3.json` and regenerated. | updated |
| Tests | See "Tests rewritten or retired". `tools/golden/sim-brief3.js` is the new golden reference. | updated/new |

## Model interpretations (rulings in model-spec-v7)

Model v7 (review 34) ruled on every item: **M-1 CORRECTED** (wording: a fixed seeded draw tape, not a shadow race),
and **M-2 … M-9 CONFIRMED**. The M-1 ruling describes exactly the draw tape this build already used: 12 qualifying
draws, then per lap 4 draws for every slot 0–11 in slot order, then 5 neutralisation draws, with durations
`min + floor(u × (max − min + 1))`. So no race changed, and the golden reference still matches all 240 races. Suggestion
case A is Hard (v7), and `sim.test.mjs` now asserts it as a PASS. The text below is the interpretation as written
before the ruling.

Each item names the spec text, what the build does and why. None changes a value in `params-v3.json`. Tag numbers
(M-n) are cited in comments in `sim.js` and `mapping.js`.

**M-1 Random stream layout and the "shadow" reference stream.**
- *Spec:* overrides add no draws and do not skip or reorder ordinary draws. The actual race consumes the no-override
  reference stream (a shadow race with the same seed). All incident rolls use the race RNG in slot order, then lap order.
- *Build:* one seeded generator per race, Python-compatible (MT19937 with CPython seeding, `random()` and `uniform()`),
  so seeded values match the Race Engineer's scripts exactly. The stream is, in order:
  1. 12 qualifying draws (so `qualifyingTimes(params, seed)` is the race grid);
  2. per lap, for every slot 0–11 in slot order, whether or not the car is still running: lap noise, mechanical
     uniform, puncture uniform, puncture-DNF uniform;
  3. per lap, five neutralisation uniforms: crash/debris, SC share, SC duration, standalone VSC, VSC duration.
  The number of draws per lap never depends on race state. So the reference stream is identical with or without
  overrides, and no separate shadow race is needed for the car draws. The one stateful part of the shadow, its natural
  neutralisation timeline, is kept as `race_state.natural`. Natural starts are scheduled from it, so a forced SC/VSC
  never changes when natural incidents are rolled.
- *Consequences:* a forced or natural event compares the same uniforms against the actual car's own probability
  (tyre age and compound). Durations use `min + floor(u × (max − min + 1))`, an inclusive uniform integer.
  `sim.test.mjs` checks that the generator state after every lap is equal with and without overrides.

**M-2 `degradationLevel`: "projected total degradation across its nominal life".**
- *Build:* `projected_deg_s = tyreDegradation(c, stint_life_laps)`, the degradation reached at the end of the nominal
  life. The rate is that value ÷ `stint_life_laps`, averaged over the three compounds: 0.0805 s/lap, MEDIUM.
- *Why:* the LOW/MEDIUM/HIGH thresholds (0.08/0.16) are per-lap rates. The other reading, the sum of degradation over
  every lap of the life, gives 0.74 s/lap. That would make every track HIGH, and the thresholds would never matter.

**M-3 Planner grid offset.**
- *Spec:* "grid offset".
- *Build:* follows the reference implementation, `worked_example_v4.py`: a fixed P5 offset, 4 × `grid_gap_s_per_slot`
  = 6.0 s, with a fresh generator seeded with the race seed. This reproduces every planner row exactly.
- *Effect:* the offset adds the same amount to every candidate, so no delta or ranking depends on it.
- `pit_lap_first` and `pit_lap_last` are arrays with one value per stop (design v8 Appendix C M8: "window k is the k-th
  value"). Each window is the nominal stop lap ± 1, clipped to [1, race_laps − 1].

**M-4 Safety-car laps with pit stops and retirements.**
- *Spec:* keep the order, set every interval to `sc_target_interval_s`, don't sort by cumulative time. It does not say
  how a car that pits under SC rejoins.
- *Build, on every SC lap:*
  1. Cars that do not stop keep the locked lap-start order. The first of them keeps its own lap time, and each car
     behind it gets the car ahead's time + 0.75 s.
  2. A car that stops (box call or puncture) rejoins the queue at its own cumulative time, after the cars whose bunched
     time is lower than its time.
  3. The whole queue is then re-spaced at 0.75 s from its leader.
  4. A car that retires on the lap keeps its own time and leaves the order.
- *Result:* an SC stop costs positions, not time. The intervals are exactly 0.75 s, inside the 0.5–1.0 s clamp, after
  SC lap 1 (the worked example: a 20.8 s lead becomes 0.00/0.75/1.50 s).
- *VSC freeze:* the reference increment is that of the first car in the lap-start order that neither stops nor
  retires. Stopping cars take their own time and are re-sorted by cumulative time.

**M-5 Puncture compound "next harder available".**
- *Build:* Soft → Medium, Medium → Hard, and Hard → a fresh Hard, because no harder compound exists.
- A puncture stop replaces a box call on the same lap: one stop, with the puncture compound and `puncture_pit_loss_s`.
- It counts as a tyre-set change and a pit lap, but not as an AI strategy stop. The AI's plan index does not advance.

**M-6 Puncture on the final lap.**
- *Build:* the slow lap (`puncture_slow_lap_s`) is charged, but no compulsory stop and no pit loss, because no stop is
  possible after the last lap (the same rule as box calls).
- A puncture DNF: the slow lap is charged, there is no stop, and the car retires after the lap. It gets a `puncture`
  event with `puncture_dnf: true`, and no `mechanical_dnf` event.

**M-7 `last_lap_s`, `best_lap_s`, lap history.**
- `last_lap_s` is the car's cumulative-time increment for the lap (`lap_times[]` holds every one), so the sum of the lap
  times always equals `cum_s` − grid offset. Under SC this includes the bunching correction.
- `best_lap_s` takes only green-flag laps. Otherwise an SC correction (a car far behind gains time) could show as a
  "best lap".
- `tyre_age_laps` is laps completed on the current set (0 straight after a stop). `tyre_deg_s` is
  `tyreDegradation(compound, tyre_age_laps)`.

**M-8 `lap_time_scale_s` (track-mapping-v2) and `is_lapped`.**
- *Build:* the scale is the leader's latest lap without pit or puncture time (`clean_lap_s`), rescaled from that lap's
  flag multiplier to the running lap's multiplier. Before lap 1 it is `base_lap_s` × the lap-1 multiplier.
- `is_lapped` = floor(gap_s ÷ that scale) ≥ 1. It is recomputed every boundary. Under SC the locked order keeps lapped
  cars in place, as the spec requires. Their gap collapses with the bunching, so they lose the lapped badge after the
  first SC lap.

**M-9 Fastest lap (mapping v1 rule, used by E4 and the log).**
- *Build:* takes completed **green-flag laps without a stop** only, for the same reason as M-7: an SC correction or a
  VSC freeze is not a driven lap. Ties keep the earlier lap, then the lower slot.

**Smaller interpretations (no numbers change):**
- **Neutralisation windows:**
  - A window that would run past the last lap is clipped to `race_laps`.
  - A natural start that falls inside a forced window is dropped (it would overlap).
- **Flag fields:**
  - `flag_state` is the flag of the running lap (`lap + 1`; after the finish, the last lap).
  - `sc_*_lap` / `vsc_*_lap` hold the latest window that has started.
  - `flag_state_change` events also carry `flag_state` and `previous_flag_state`.
  - A forced SC/VSC on lap 1 is applied in `createRace` and produces no event.
- **Classification and other functions:**
  - Classification follows track-mapping-v2: finishers in running order, then retirements (earlier `dnf_lap` first,
    then lower `cum_s`, then grid position).
  - `rejoinPreview` takes an optional 6th argument, grid position by slot, for the spec's tie-break (lower grid position
    first). Without it, an exact tie is not counted as ahead.
  - `engineerSuggestion(state, params)` accepts a race state (the player car is used) or a plain
    `{current_lap, race_laps, flag_state, tyre_compound, tyre_age_laps, is_active}`. "Remaining" for the 5- and 3-lap
    guards is `race_laps − current_lap`. "Covers" means `cliff_lap ≥ race_laps − target_lap`, the laps left after the
    stop. Worked-example case A therefore gives Hard; model v7 confirms this (it was task 23 Blockers #1).
- **AI strategies:** they follow design-doc-v8 §5 (personality, plan, margin and rules 0–6). The uniform choice of
  strategy is a sampling device of `montecarlo_v4.py`, not a game rule.
- **Retired player:** box calls are ignored once the car has retired.
- **Query adapter:** `parseTestQuery(search, resolveCode)` is pure and lives in `sim.js`. `CODE@N` values are resolved
  through the roster.

## Task 23 acceptance criteria
| Criterion | Result | Evidence |
|---|---|---|
| Params | PASS | `diff output/race-engineer/params-v3.json output/developer/params.json` is empty; `sim.test.mjs` and `static-checks.mjs` check it byte for byte. |
| Model match | PASS | `sim.test.mjs` 58 PASS, 0 FAIL (output below). Worked-example totals within ±1 s (4,654.80 / 4,637.35 / 4,649.47 s); SC bunching 20.8 s lead → 0.00/0.75/1.50 s; planner rows, rejoin (P9/P8/P9) and suggestion cases A/B/C exact. |
| Monte Carlo match | PASS | `montecarlo.test.mjs`, 2,000 seeds on the real lap step: SC 66.350 % (report 66.82), VSC 93.450 % (93.42), DNFs 0.419 (0.405), punctures 0.049 (0.056). |
| Old tests | PASS | Every brief #2 test was updated and passes (list below). The new golden reference `tools/golden/sim-brief3.js` replaces `ab33796`. |
| 1280×800 | PASS | W4, scripted Chrome at a 1280×800 viewport: `scrollWidth × scrollHeight` is 1280 × 800 on A, A2, B, B with the SC overlay, and C. All 12 tower rows are fully visible. BOX THIS LAP is 320 × 56. All six dashboard boxes match §3.2 to ±1 px. |
| Design tests | PASS except **W9 bullet 1 BLOCKED** | 14/14 design §8 checks, 19/19 B checks, 22/22 W checks PASS; W9's first bullet is BLOCKED by a design conflict (P-3). No check passes unconditionally. |
| Static and safe | PASS | No console errors and no requests other than `file://` in any of the 55 browser checks (each runner fails the run on either). `static-checks.mjs`: no asset files or loads, system fonts only, first-click gating code. B11: first-click gating holds. W14 and B12: reduced motion covers every new animation. |
| Length | PASS | Design test 2: GO → Results 150.9 s at Normal speed (2:31, inside 2–5 min), with SC and VSC overlays dismissed at once. |
| No official F1 material | PASS | `static-checks.mjs`: no official names in the game files. Teams, drivers and colours are the design's fictional ones. |
| Commits | PASS | Local Conventional Commits listed above; no AI mentions. |

## Design-test results (headless Chrome; full output in the three `tools/accept-*.log` files)
| Test | Result | How it was checked |
|---|---|---|
| §8 1 Setup defaults (rewritten) | PASS | NORMAL, "Target: finish P5 or better", planner row 1 selected with its first compound's card ✔, cliffs 15/25/36, no grid-slot line. |
| §8 2 Race length (rewritten) | PASS | `?seed=42&sc=20&vsc=35&incidents=off` at Normal: 150.9 s, overlay time excluded. |
| §8 3 Pit stop / 4 Cancel / 5 Last-lap lock (kept) | PASS | BOX ARMED, PIT tag, H0, Stops 1, R8 line; cancel keeps stops 1→1 and H1→H2; LAP 50/50 has BOX disabled with the tooltip. |
| §8 6 Tyre cliff (rewritten) | PASS | `?seed=42&incidents=off`, SOFT: AMBER at age 13 with radio, RED at 15; laps 11–13 avg 92.456 s vs 19–21 avg 93.609 s. |
| §8 7 SC alert / 8 Cheap stop (rewritten) | PASS | Overlay on lap 20 with ~12.0 vs ~23.0 s, the bunching sentence and the 3-lap length; log `L20 PIT VAR ► Medium → Hard · 12.0 s (SC)`; "saved ~11s". |
| §8 9a/9b Rivals and SC (rewritten) | PASS | HARD: every eligible AI car (BAT, FEN) pits on lap 20 with an R13 "(under SC)" line. EASY: lap-20 stops equal the no-SC run. |
| §8 10 / 11 / 12 and best score | PASS | 12 rows in §7 order and points; score arithmetic recomputed; RULE player below legal cars; same seed gives identical tables; best score kept under `pitwall.best.v5.normal`. |
| B1–B12 (§13.2) | PASS (19 checks) | 12-dot spacing = gap / lap_time_scale_s; pit lane; SC marker, with the outline amber exactly while it shows; tower with 12 rows and split car-B stripes; pop-ups; radio, mute and voice fallbacks; first-click gating; reduced motion; results identical with and without reduced motion. |
| W1 Briefing | PASS | Facts equal the model values; six planner rows for seed 20261203 equal the worked example (v4 and v5 print the same rows). |
| W2 Start tyre from the planner | PASS | Row click sets the card ✔ and ►; with seed 42 every compound starts some row, so a card selects its best row (the "own plan" path is reported as not reachable for this seed); lap-1 tower tyre S1/M1 as picked. |
| W3 Grid | PASS | 12 rows; gaps P2/P6/P12 equal the model's to 3 decimals; YOU/TM tags; Pos 1–12; seed 20261203 P1 = LIN and P12 gap +2.176. |
| W4 No scrollbar | PASS | See the 1280×800 row above. |
| W5 Car panel and rejoin | PASS | Cliff marker at cliff/life; Ahead/Behind equal the tower neighbours and INT; rejoin text equals `PitWallQA.rejoin`, which equals the model's value; position after boxing within ±1. |
| W6 Banner and outline | PASS | `■ SAFETY CAR — 3 LAPS LEFT` in #111 on amber at the lap-19 boundary, `IN THIS LAP` on lap 22, `RESTART` on lap 23, then `GREEN FLAG`; banner and outline agree in every recorded frame. |
| W7 Gaps close | PASS | After 2 SC laps every INT is 0.5–1.0 and P12 GAP ≤ 11.0, with the order kept; dots bunched in tower order. A 20.2 s lead (`?seed=410&sc=40`, found by a Node search) is ≤ 1.0 s on the restart lap. |
| W8 VSC | PASS | Overlay 17.0 vs 23.0 s, yellow banner and outline, R14, E1c; intervals change by at most the model's 0.000 s (display rounding 0.1); log `PIT VAR ► Medium → Hard · 17.0 s (VSC)`. |
| W9 Race control log | PASS bullets 2–6; **bullet 1 BLOCKED** | See P-3. SC line, SC stops `(SC)`, puncture line below its PIT line, newest-first order, ≤ 7 lines, no FASTEST LAP before lap 3: all PASS. |
| W10 Suggestion | PASS | Over laps 1–10 the line changes only at boundaries and always equals the template applied to `PitWallQA.suggestion`; at the lap-14 boundary on Soft: "Box lap 15 for Hard" (equal to the model); E sets Next tyre without arming; R19a spoken; with `&sc=20` it changes in the same frame as the banner. |
| W11 Radio lines | PASS | R14 at boundary 11, R15 at 12, R18 at 20, R3 at 29, R16 at 30, R17 at 40; all five voice lines spoken, with 12 OPEN and 12 CLOSE beeps. |
| W12 Results | PASS | Fits 1280×800; Pts and team points; BAT `7 → DNF`, `L15 mechanical`; stint tooltips total 11 × 50 + 15 laps; `✕ L15`; SC band laps 20–22; position chart P1 at the top, 51 points, pit marker on lap 20. |
| W13 Player retirement | PASS | Retired overlay and R20; WATCH disables BOX and the pit call shows `Retired`; SKIP reaches Screen C in 37 ms with `RETIRED — TARGET MISSED`, `L12 mechanical`, and a 13-point line ending in ✕. |
| W14 Reduced motion | PASS | Banner animation none, outline transition 0 s, log and suggestion highlights `steps(1)`, grid rows not animated, charts not animated; full-motion control shows each one animated; results identical. |

## Tests rewritten or retired
- `sim.test.mjs`: **rewritten**. The v3/6-car assertions (P4 grid slot, 6-car rival plans) are retired with the 6-car
  model. It now checks model v7, worked-example v5, the override contract, design §5 AI and §7 results.
- `golden.test.mjs`: **rewritten**. The `ab33796` reference is retired (brief assumption 6). The new reference
  `tools/golden/sim-brief3.js` covers 240 races, including forced SC/VSC/DNF/puncture inputs.
- `montecarlo.test.mjs`: **new**.
- `mapping.test.mjs`: **rewritten** for mapping v2. The v1 worked example (6 cars, seed 20261130) is retired because v2
  has no counterpart. Geometry, spacing, pit-lane and fastest-lap checks are kept, and SC/VSC/DNF checks are added.
- `broadcast.test.mjs`: **rewritten** for 12 cars, adding E1c/E1d/E5/E6 and merging.
- `tools/accept-browser.mjs`: tests 1–12 per §13.2. Rewritten: 1, 2, 6, 7, 8, 9, 10, 11. Kept: 3, 4, 5, 12. None retired.
- `tools/accept-broadcast.mjs`: B1–B12 per §13.2. Only B12's comparison with `ab33796` is retired, as §13.2 says.
- `tools/accept-weekend.mjs`: **new**, W1–W14.
- `tools/static-checks.mjs`: params-v3. Its DOM check now matches `document.`/`window.` usage instead of the plain word
  "window", which the model's neutralisation "windows" triggered. It allows `url(#id)` SVG paint references.

## UI interpretations (Phase B)
- **P-1 AI cars use design §5**, not the Monte Carlo script's uniform strategy choice (see the model interpretations).
- **P-2 SC/VSC overlay** opens only while the player's car is running. A retired player watching the finish gets the
  banner, log and radio, but no BOX + RESUME overlay. Incident lines read "incident on track", because the model's
  deploy events have `slot: null` (M12).
- **P-3 W9 bullet 1 (design conflict, BLOCKED).** W9 expects `L15 RETIRED BAT …` as the top line at the lap-15 boundary.
  With `?seed=42` and that URL, the model has 7 pit stops on lap 15. §3.2b puts PIT lines above RETIRED inside one
  boundary and shows 7 lines, so the RETIRED line is the 8th entry: it is kept in memory but not visible. The build
  follows §3.2b. Which rule wins is a decision for the game designer (task 23 Blockers #3).
- **P-4 Position chart:** on the retirement lap the line ends at the position the car held during that lap, marked ✕.
- **P-5 Player puncture stop:** R17 replaces R8 "Good stop" for that stop.
- **P-6 Results gap for lapped cars:** `+n LAP(S)` uses the mapping lapped count at the finish.

## Known gaps
- Speech and sounds were verified through instrumentation, not by ear. The steward should listen once in desktop Chrome.
- The layout is fixed at 1280×800, centred on larger screens. Smaller windows are not supported (design §3.2).

---

*(Build notes of the previous build, v3 broadcast, `704c096`, kept unchanged for history.)*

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

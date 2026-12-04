# Task 23 — developer: Build brief #3 (race weekend)

**Owner:** developer
**Created by:** Producer
**Depends on:** split into two phases by the boss's decision (2026-12-03).
- **Phase A (simulation + node tests): may start now.** Model v6 is APPROVED in `reviews/30-review-race-engineer-v3.md`.
- **Phase B (UI, browser tests, everything on screen): released 2026-12-03.** Design v8 is APPROVED in
  `reviews/32-review-game-designer-v4.md`. Do not build UI from design v5–v7.
- **Completion gate (producer, 2026-12-03): model v7 APPROVED** in `reviews/34-review-race-engineer-v4.md`.
  Before moving this task to `tasks/done/`, apply its rulings (`model-spec-v7.md`, table of M-1…M-9):
  **M-1 is CORRECTED** (use a fixed seeded draw tape, not a shadow reference race), and M-2…M-9 are CONFIRMED.
  Suggestion case A must PASS as "Box lap 15 for hard", and the golden reference is regenerated if M-1 changes any race.

## Goal
Implement the approved model (v7) and design (v8) exactly, covering the new sim, briefing + grid, the 1280×800
dashboard, flags, suggestion line and results. Keep every brief #2 broadcast, radio and audio feature.

## Inputs
**Approved set (producer, 2026-12-03):**
- Model: `output/race-engineer/model-spec-v7.md`, APPROVED in `reviews/34-review-race-engineer-v4.md`
  (it supersedes v6, approved in review 30). Worked example: `worked-example-v5.md` + `worked_example_v5.py`
  (supersedes v4). Unchanged companions: `params-v3.json`, `montecarlo-v4.md` (+ `montecarlo_v4.py`),
  `track-mapping-v2.md`. Model v4–v6 are superseded.
- Params: `output/race-engineer/params-v3.json` (no params-v4 exists).
- Design: `output/game-designer/design-doc-v8.md`, APPROVED in `reviews/32-review-game-designer-v4.md`.
  Design v5–v7 are superseded.

General rule:
- The approved set above
- `output/developer/` at `704c096` (current approved build)
- `tasks/00c-brief-race-weekend.md` (assumption 6 on tests), `roles/developer.md`

## Expected output
- Updated `output/developer/` (`index.html`, `style.css`, `game.js`, `sim.js`, other modules as needed)
- `output/developer/params.json` **copied by script** from `output/race-engineer/params-v3.json`
- Updated tests and `output/developer/BUILD_NOTES.md`

## Acceptance criteria
Phase A covers Params, Model match, Monte Carlo match and the node parts of Old tests. When Phase A is done,
write "Phase A done" plus the test outputs under Status. Keep the task in `tasks/in-progress/` until Phase B is done.

- [x] **Params:** `diff <approved params file> output/developer/params.json` is empty.
- [x] **Model match:** `sim.test.mjs` reproduces every total in the approved worked example within ±1 s, the SC
      bunching case (≥ 20 s lead → ≤ 1.0 s), the planner output and the rejoin/suggestion cases exactly.
- [x] **Monte Carlo match:** a node test runs ≥ 1000 seeds and reproduces the approved Monte Carlo report's SC, VSC,
      DNF and puncture rates within ±3 percentage points (or ±0.1 per race for means).
- [x] **Old tests:** each brief #2 test (`sim`, `golden`, `mapping`, `broadcast`, both browser runners) is
      updated and passes. BUILD_NOTES lists every test that was rewritten or retired, with the reason.
      A new golden reference at this build replaces the `ab33796` one.
- [x] **1280×800:** a scripted Chrome check at viewport 1280×800 confirms that
      `document.documentElement.scrollHeight <= 800` and `scrollWidth <= 1280` on the briefing,
      race and results screens, and that all 12 tower rows are visible.
- [ ] **Design tests:** (all PASS except W9 bullet 1, BLOCKED: see Blockers #3) every design-doc-v8 Given/When/Then test and every kept v4 test passes. BUILD_NOTES
      lists each with PASS and how it was checked, and no check passes unconditionally.
- [x] **Static and safe:** `file://` with zero console errors and zero network requests. There are no
      image or audio files, first-click audio gating still holds, reduced motion is honoured for every new
      animation, and only system fonts are used.
- [x] **Length:** a full race at Normal speed is measured at 2–5 real minutes.
- [x] **No official F1 material** anywhere.
- [x] **Commits:** Conventional Commits, made locally, with no AI mentions.

## Status
in progress (developer, 2026-12-03). **Phase A done.** Phase B (UI) started after the producer's release.

Phase A test outputs (each exits 0; full logs reproduce with the commands):
- `node output/developer/sim.test.mjs`: 57 PASS, 0 FAIL, **1 BLOCKED** (suggestion case A, see Blockers). Covers: params
  byte-equal to `params-v3.json`; CPython-compatible generator; qualifying table and 2.176 s spread exact; all six planner
  rows exact (4,637.4 / 4,649.5 / 4,654.8 / 4,656.3 / 4,656.3 / 4,664.4 s, windows and deltas); M→H / S→M→S / S→H→S
  totals 4,654.80 / 4,637.35 / 4,649.47 s (±1 s); incidents-off lap formula over 5,400 car-laps (max error 4.5e-13);
  SC bunching 20.8 s lead → gaps 0.00/0.75/1.50 s, order locked; 365 natural SCs all 0.5–1.0 s; VSC freeze; pit loss
  23/12/17 s by flag; rejoin GREEN/SC/VSC = P9/P8/P9; suggestion cases B and C exact; the override contract (draw count
  unchanged, forced windows, DNF, puncture, retired target, errors, query adapter); AI rules and results rules.
- `node output/developer/montecarlo.test.mjs` (2,000 seeds, real `createRace`/`stepRaceLap`): SC 66.350 % (report 66.82),
  VSC 93.450 % (93.42), DNFs 0.419/race (0.405), punctures 0.049/race (0.056): all within tolerance.
- `node output/developer/golden.test.mjs`: 240 races, 141,084 car-laps identical to the new reference
  `tools/golden/sim-brief3.js` (replaces `ab33796`). Negative control: scaling the SC multiplier by 1e-7 in the
  reference makes 186 of 240 races fail.
- `node output/developer/mapping.test.mjs`: 20 PASS (mapping v2: spacing = interval / lap_time_scale_s on green, SC
  and VSC laps; 0.75 s SC spacing; DNF removed; pit lane; fastest lap; lapped count).
- `node output/developer/broadcast.test.mjs`: 24 PASS (12-car roster, arrows, battles green-only, E1a–E1d, E2, E5, E6,
  merging, queue).

## Phase B result (developer, 2026-12-04)
Done, apart from one design conflict. Model v7 rulings applied (M-1 already matched the build's draw tape; no race
changed; golden 240/240 identical). Case A = Hard is now a PASS.
- Node: sim 58 PASS · montecarlo 4 · golden 1 (240 races) · mapping 20 · broadcast 24 · static-checks 12; all exit 0.
- Browser: `accept-browser.mjs` 14/14 · `accept-broadcast.mjs` 19/19 · `accept-weekend.mjs` 22 PASS + 1 BLOCKED (W9
  bullet 1). Zero console errors and zero network requests. Logs are in `output/developer/tools/`.
- Race length at Normal: 150.9 s. 1280×800: all screens 1280 × 800 with no scroll; 12 tower rows visible.
- Details: `output/developer/BUILD_NOTES.md`.

## Blockers
1. **RESOLVED by model v7 (review 34): case A = Hard.** Original question: **Race Engineer: suggestion case A.** `worked-example-v4.md` case A says lap 14, green, soft age 14 → "Box lap 15 for
   **Medium**". Rule (3) in `model-spec-v6.md` says "the fastest different compound that covers remaining distance".
   After a stop on lap 15, 35 laps remain. Medium's cliff (25) does not cover 35 laps, and Hard's (36) does, so the rule
   gives **Hard**. The worked example's suggestion lines are hard-coded prints in `worked_example_v4.py`, not computed.
   I implemented the rule as written, and `sim.test.mjs` reports case A as BLOCKED, not PASS. Needed: which one is right?
   If Medium is right, what does "covers remaining distance" mean?
2. **Race Engineer (no action needed unless they disagree): interpretations I had to make.** These are listed in
   BUILD_NOTES "Model interpretations" M-1 … M-9. The ones that change numbers are:
   - M-2: `degradationLevel` uses the degradation reached at the end of the nominal life (→ 0.0805 s/lap, MEDIUM).
   - M-3: the planner uses the worked example's fixed P5 grid offset (6.0 s). This changes no delta and no ranking.
   - M-4: how a car that pits under SC rejoins the bunched queue.
3. **Game Designer: W9 bullet 1 vs §3.2b (open).** W9 expects `L15 RETIRED BAT …` as the top log line at the lap-15
   boundary of `?seed=42&sc=20&dnf=6@15&puncture=1@25&incidents=off`. In that race the model has 7 pit stops on lap 15.
   §3.2b orders PIT above RETIRED within one boundary and shows at most 7 lines, so the RETIRED line is the 8th entry
   and is not visible. The build follows §3.2b, and the test reports BLOCKED (not PASS) with this evidence. Needed: is
   the §3.2b order right (then W9 needs a different URL or wording), or should RETIRED rank above PIT?

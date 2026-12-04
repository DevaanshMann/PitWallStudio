# Review 22 — race-engineer v1

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/20-race-engineer-model-v4.md`  
**Files reviewed:** `output/race-engineer/model-spec-v4.md`, `params-v3.json`, `worked-example-v4.md`, `worked_example_v4.py`, `montecarlo-v4.md`, `montecarlo_v4.py`, `track-mapping-v2.md`, `roles/race-engineer.md`, `tasks/00c-brief-race-weekend.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Header cites task and inputs; v3 files, `params-v2.json` and mapping v1 unchanged | PASS | Deliverable headers cite task 20 and inputs. `git diff HEAD -- output/race-engineer/model-spec-v3.md output/race-engineer/params-v2.json output/race-engineer/track-mapping.md` is empty. |
| Field: 12 cars, 6 teams × 2; per-car numbers are 12-entry arrays; player slot by difficulty | PASS | `model-spec-v4.md` field section enumerates slots 0–11 and player slot 5; `params-v3.json` has 12 entries in both per-slot arrays and all difficulties map to slot 5. |
| Qualifying formula and seeded pole-to-P12 spread of 0.8–2.5 s | PASS | `worked_example_v4.py` exit 0; output gives 89.546–91.722 s, spread **2.176 s**. |
| SC bunching: ≤2 laps to 0.5–1.0 s, order retained, example wipes ≥20 s lead | PASS | Model-spec SC rule targets 0.75 s on lap one and locks order. Worked example/script output: P1's 20.8 s P2 lead becomes 0.75 s by SC lap 1 and remains so at restart lap 2. Hand recomputation: set interval to `sc_target_interval_s=0.75`, yielding P1/P2/P3 gaps 0/0.75/1.50 s. |
| VSC separate state, gaps freeze within 0.2 s, VSC pit loss between SC and green, duration defined | PASS | Spec freezes non-pitters by assigning the leader's increment, giving 0.0 s interval change; params show SC/VSC/green losses 12/17/23 s and VSC duration 2–3 laps. Worked example confirms 4.0/6.0 s intervals remain 4.0/6.0. |
| Incidents: probabilities and mapping; mechanical DNF; post-cliff puncture ≥10×; puncture effects | PASS | `params-v3.json` supplies crash/debris, split, VSC, mechanical DNF, baseline/post-cliff puncture and puncture-DNF probabilities. Post-cliff is 0.0020 vs 0.00008, **25×**; spec defines slow lap, pit loss, harder replacement compound or DNF. |
| Monte Carlo ≥1,000 seeded Normal races; required shares and real-F1 sanity notes | PASS | Re-ran `python3 output/race-engineer/montecarlo_v4.py`, exit **0**: 5,000 races; SC **66.820%**, VSC **93.420%**, mean DNFs **0.405**, mean punctures **0.056**, P1-at-SC lead loss **0.158% (8/5,067)**. The report gives one-line calibration caveats for each. |
| Strategy matters: 5–30 s worked spread and no strategy wins >70% Monte Carlo | PASS | Worked-example output gives fastest S→M→S 4,637.4 s and slowest H→M→S 4,664.4 s, spread **27.1 s**. Monte Carlo most frequent strategy is S→M→S at **43.2%**. |
| Briefing functions cover required values and ≥5 planner candidates; example prints planner | PASS | Spec defines `raceDistanceKm`, `pitLossByFlag`, `degradationLevel`, `scRisk`, `planStrategies`; script prints six candidates, with compounds, stops, windows, times and deltas. |
| Rejoin preview formula and green/SC examples | PASS | Formula ranks the player projection against active cumulative times using flag pit loss. Hand check from the example: player at 48 s gives 71 s green (8 rivals ahead → P9), 60 s SC (7 ahead → P8); the script also returns VSC P9. |
| Deterministic engineer suggestion rule and three examples | PASS | Spec gives ordered thresholds, tie-break and output. Worked example/script provide SC, green cliff-window and stay-out cases. |
| Mapping v2 addresses SC bunching, VSC, DNF and 12-car field | PASS | `track-mapping-v2.md` covers 12 active slots, SC compressed intervals, VSC no-compression, DNF removal/classification; unchanged v1 geometry is explicitly identified. |
| Interface list names all functions, output fields and param keys exactly | FAIL | The list names `grid_position` but never defines whether it is 0- or 1-based. The spec says slots are 0–11 and initializes from a separate `grid_position_zero_based`, while design v5 assumes exposed `grid_position` is 1-based. This is unresolved contract ambiguity at the producer-identified open point. |
| Every parameter matches between spec and params; role realistic ranges hold | PASS | Compared the spec's runtime key list with `params-v3.json`: each key is present with units in its name where applicable. Fuel effect 0.03 s/kg, burn 1.7 kg/lap, green pit loss 23 s, soft/hard nominal lives 20/42 laps satisfy role ranges; SC/VSC multipliers and pit losses are distinct and stated as calibration values. |

## Fixes
1. Define the indexing convention for `grid_position` in the model contract (and `qualifyingTimes` output), explicitly distinguishing it from stable `slot` and any zero-based internal index. Keep the design and implementation contract consistent; specify P1 = 1 if using a 1-based display value.

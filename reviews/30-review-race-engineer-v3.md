# Review 30 — race-engineer v3

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/28-race-engineer-revise-model-v6.md`  
**Files reviewed:** `reviews/27-review-race-engineer-v2.md`, `output/race-engineer/model-spec-v5.md`, `model-spec-v6.md`, `params-v3.json`, `worked_example_v4.py`, `montecarlo_v4.py`, `tasks/done/28-race-engineer-revise-model-v6.md`

## Verdict
APPROVED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Review 27 fix #1: add an exact model entry point for `RaceTestOverrides` | PASS | `model-spec-v6.md` lines 67–80 specifies `createRace(params,options,testOverrides?)`, stores normalized overrides in `race_state.test_overrides`, and specifies `stepRaceLap(race_state,params)` reads that value without an override argument. Omitted, undefined, or empty overrides mean no overrides. |
| Review 27 fix #2: define behavior for forced DNF/puncture when target is already retired | PASS | At line 125, an inactive target creates `test_override_error` / `TARGET_ALREADY_RETIRED`, does not pause or abort, and continues the race. The same section explicitly allows forced DNF/puncture during active SC/VSC without changing flag state. |
| Task 28 criterion: exact signatures and override entry/storage path | PASS | `RaceParams`, `RaceStartOptions`, `RaceTestOverrides`, error type, `createRace`, `stepRaceLap`, and state storage are all specified. |
| Task 28 criterion: inactive target behavior and race continuation, including flag conflicts | PASS | Inactive targets have deterministic no-op/error-event behavior; race continues. Forced SC/VSC replaces/truncates a natural neutralisation at N; forced DNF/puncture during SC/VSC are allowed and preserve current flag. Forced overlapping SC/VSC and same-slot/same-lap DNF + puncture are rejected before lights out. |
| Task 28 criterion: no-override scripts reproduce v4 figures exactly | PASS | Re-ran `python3 output/race-engineer/worked_example_v4.py` and `python3 output/race-engineer/montecarlo_v4.py`; both exited **0**. Worked output: qualifying spread **2.176 s**; planner totals **4,637.4 / 4,649.5 / 4,654.8 / 4,656.3 / 4,656.3 / 4,664.4 s**; M→H/S→M→S/S→H→S totals **4,654.8 / 4,637.4 / 4,649.5 s**; rejoin GREEN/SC/VSC **P9/P8/P9**. Monte Carlo: SC **66.820%**, VSC **93.420%**, mean DNFs **0.405**, mean punctures **0.056**, P1 lead loss **0.158% (8/5,067)**; strategy frequencies **43.2/19.5/10.9/11.3/11.9/3.3%**. These match the v4 report and output. |
| Task 28 criterion: no other model changes | PASS | `diff -u model-spec-v5.md model-spec-v6.md` contains the API and override storage additions, inactive-target rule, and their header summary. No runtime parameters, physics, calibration, or output rules changed; params-v3 and all v4 example/mapping/Monte Carlo files remain unchanged. |
| Task 30: URL → parser → model call → lap-N effect is implementable without guessing | PASS | Contract: parse `location.search` into typed object; pass it as the third argument to `createRace`; validate/store it in `race_state.test_overrides`; each `stepRaceLap` uses it at the specified boundary/lap; force effects and ordinary reference draws are enumerated. Already-retired targets and active-flag interactions are explicit. |
| Task 30: empty/omitted or unused overrides preserve ordinary seeded behavior | PASS | Contract says absent/undefined/`{}` matches v5; reference shadow stream preserves v4 draw order, and hooks add no draws. A forced target already retired is explicitly a no-op event; no race-state effect occurs. |

## Fixes
None.

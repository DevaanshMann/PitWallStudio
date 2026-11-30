# Review 03 — Race Engineer v1

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/01-race-engineer-model-spec.md`  
**Files reviewed:** `output/race-engineer/model-spec.md`, `output/race-engineer/params.json`, `output/race-engineer/worked-example.md`, `roles/race-engineer.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Each deliverable has a header citing task and inputs | FAIL | `model-spec.md:1` and `worked-example.md:1` cite task/inputs; `params.json:1-21` has no such header. A JSON comment would invalidate JSON, so use a documented machine-readable metadata field or revise task convention. |
| Explicit lap formula defines base, compound, tyre degradation, fuel, pit loss, SC, pace offset and noise | PASS | `model-spec.md:8-16` gives the formula, defines each term and states that SC multiplies the pre-stop lap time, with pit loss added separately. |
| Three compounds have different pace and wear rates, each with an accelerating cliff | PASS | `params.json:17-19` sets distinct offsets/wear and cliff parameters; formula at `model-spec.md:12`. |
| Required realistic ranges are cited and met | PASS | `model-spec.md:28`: pit loss 23 s; soft life 20 laps; hard 42 laps; fuel effect .03 s/kg; burn 1.7 kg/lap. All within task ranges. |
| Race length in laps; note sim speed can meet 2–5 minutes | PASS | `params.json:2` sets 50; `model-spec.md:32` explicitly delegates accelerated display speed to designer. |
| SC probability, duration, pace effect and reduced pit loss all in params | PASS | `params.json:8-11` gives .025/lap, 3 laps, 1.22 multiplier and 12 s pit loss; normal pit loss is 23 s at `:7`. |
| Two-dry-compound rule specified or rejected with reason | PASS | `model-spec.md:30` explicitly enforces it and gives the standard dry-race rule as reason. |
| Field ordering, overtaking and traffic defined simply | PASS | `model-spec.md:20`: sort by cumulative elapsed time; no pass mechanic; traffic gap penalty rule specified. |
| JSON valid, parameter keys unit-labelled, spec↔params parity | PASS | `python3 -m json.tool output/race-engineer/params.json` succeeds. Every physical parameter appears with a unit-bearing key (`params.json:2-19`; `race_laps` is the explicit count field); all model inputs are present, and the formula's `age−1`, `max`, and square are mathematical definitions rather than tunable parameters (`model-spec.md:12,16,20`). |
| Three full-race no-SC strategies with times to 0.1 s | PASS | `worked-example.md:6-10` compares three 50-lap strategies and shows totals to 0.1 s. |
| Best/worst reasonable strategy spread is 5–30 s | PASS | Reported 17.5 s spread at `worked-example.md:12`; independently recomputed S→M→S: 4,500 base + 46 pit + 75 fuel + 11.475 compound/degradation = 4,632.475 s → 4,632.5 s. Against M→H 4,649.925 s → 4,649.9 s, spread 17.45 s → 17.5 s. |
| Worked example reproducible with lap-by-lap table or script | PASS | `worked-example.md:14-25` supplies a reproducible per-lap pseudocode calculation and identifies its inputs. |

## Fixes
1. Make the JSON deliverable's task/input provenance machine-readable without breaking JSON validity (for example, a documented metadata member that the simulation ignores), or amend the deliverable convention in its task.

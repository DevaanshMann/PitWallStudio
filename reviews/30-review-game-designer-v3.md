# Review 30 — game-designer v3

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/29-game-designer-revise-design-v7.md`  
**Files reviewed:** `reviews/27-review-game-designer-v2.md`, `tasks/done/28-race-engineer-revise-model-v6.md`, `output/game-designer/design-doc-v6.md`, `design-doc-v7.md`, `output/race-engineer/model-spec-v6.md`, `params-v3.json`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Review 27 fix #1: exact model entry point and UI-side URL adapter | PASS | v7 header, §13.0 and Appendix C M18 route the parsed object only through `createRace(params,options,testOverrides)`; `stepRaceLap(race_state,params)` receives no override argument. |
| Task 29 criterion: §13.0 and M18 name exact model-spec-v6 signatures; parser is UI adapter only | PASS | §13.0 specifies the `location.search` adapter, one `createRace` call on START RACE, and per-lap `stepRaceLap`; M18 gives the same signatures and storage behavior. |
| Task 29 criterion: Appendix C name-check reads model-spec-v6 and output has all counts ≥1 | PASS | Both scripts in v7 now use `model-spec-v6.md`. I ran both name checks; full outputs follow. Every count is ≥1. |
| Task 29 criterion: forced-DNF/puncture tests follow already-retired-target behavior | PASS | §13.0 says the model emits `TARGET_ALREADY_RETIRED`, does not display it as a race event, and continues; tests treat a nonempty `testOverrideErrors` list as invalid setup. The forcing examples use `incidents=off`, distinct cars, and assert no such errors. |
| Task 29 criterion: no unrelated v6→v7 changes | PASS | Diff hunks are limited to the v7 header, §13.0 API/error/retired-target behavior, Appendix C M18, and both name-check scripts/output. |
| Current §13.0 source references identify model-spec-v6 | FAIL | §13.0 lines 2008–2012 still say “Every hook is defined by model-spec-v5” and “Effect (per model-spec-v5)”, although the v7 API and `TARGET_ALREADY_RETIRED` event are introduced in model-spec-v6. This makes the current hook table point to an older contract that does not define `createRace` or the retired-target event. |

## Name-check output

Re-ran Appendix C’s full M1–M20 name list against model-spec-v6 and its mapping v2 names. Output:

```text
slot                                     13
team_id                                  1
car_pace_offset_s_by_slot                1
qualifying_offset_s_by_slot              1
player_slot_by_difficulty                1
difficulty_rival_pace_delta_s             1
qualifyingTimes                          1
qualifying_lap_s                         2
grid_position                            3
race_laps                                5
raceDistanceKm                           1
trackLengthKm                            1
race_distance_km                         2
pitLossByFlag                            1
green_pit_loss_s                         2
pit_loss_s                               4
sc_pit_loss_s                            3
vsc_pit_loss_s                           3
degradationLevel                         1
degradation_level                        2
degradation_level_s_per_lap              2
scRisk                                   1
sc_risk_pct                              2
planStrategies                           1
strategy_rows                            2
strategy_id                              1
compounds                                2
stops                                    1
pit_lap_first                            1
pit_lap_last                             1
predicted_race_time_s                    1
delta_to_fastest_s                       1
rejoinPreview                            1
projected_player_cum_s                   1
rejoin_position                          1
rejoin_label                             1
engineerSuggestion                       1
action                                   1
compound                                 7
target_lap                               1
reason_code                              1
flag_state                               4
sc_start_lap                             5
sc_end_lap                               2
vsc_start_lap                            3
vsc_end_lap                              1
isScLap                                  1
isVscLap                                 1
sc_deploy                                1
vsc_deploy                               1
flag_state_change                        1
end_lap                                  3
stepRaceLap                              3
mechanical_dnf                           3
puncture                                 11
puncture_dnf                             3
is_active                                2
dnf_lap                                  2
puncture_count                           1
pit_stop                                 1
old_compound                             1
new_compound                             1
cum_s                                    3
last_lap_s                               1
best_lap_s                               1
tyre_compound                            1
tyre_age_laps                            1
tyre_deg_s                               2
race_position                            1
is_lapped                                1
pit_laps                                 1
active_order                             2
classification                           1
fuel_start_kg                            1
fuel_burn_kg_per_lap                     1
cliff_lap                                1
stint_life_laps                          1
pace_offset_s                            1
crash_debris_incident_prob_per_lap       1
vsc_trigger_prob_per_lap                  1
mechanical_dnf_prob_per_car_lap           1
puncture_base_prob_per_car_lap            1
puncture_post_cliff_prob_per_car_lap      1
puncture_dnf_prob                         1
sc_duration_laps_min                     3
vsc_duration_laps_min                     2
sc_lap_multiplier                        1
lap_noise_range_s                        1
grid_gap_s_per_slot                      1
crash_to_sc_share                        1
mapping-v2:p_i                           1
mapping-v2:gap_s                         2
mapping-v2:interval_s                     1
mapping-v2:lap_time_scale_s               2
mapping-v2:alpha                         2
mapping-v2:pitEntryFraction               1
mapping-v2:pitExitFraction                1
mapping-v2:P_s                            1
mapping-v2:is_lapped                      1
mapping-v2:classification                 3
```

```text
createRace               4
stepRaceLap              3
RaceParams               3
RaceStartOptions         2
startCompound            1
test_overrides           1
RaceTestOverrideError    4
INVALID_TEST_OVERRIDES   2
test_override_error     2
TARGET_ALREADY_RETIRED   2
is_active                2
RaceTestOverrides        4
incidents_off            2
force_sc_start_lap       2
force_vsc_start_lap      2
force_dnf                4
force_puncture           4
?incidents=off            2
?sc=N                     2
?vsc=N                    2
?dnf=SLOT@N               2
?puncture=SLOT@N          2
sc_duration_laps_min      3
vsc_duration_laps_min     2
mechanical_dnf            3
puncture_dnf              3
slot                      13
lap                       19
grid_position 1-based     1
```

## Fixes
1. Update the active §13.0 hook introduction and table heading from “model-spec-v5” to “model-spec-v6” (and label the retained wording as v6 if useful). Keep the historical v6 header’s references intact; only the current v7 test contract should cite the current model.

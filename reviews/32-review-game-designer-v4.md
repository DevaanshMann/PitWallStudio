# Review 32 — game-designer v4

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/31-game-designer-revise-design-v8.md`  
**Files reviewed:** `reviews/30-review-game-designer-v3.md`, `tasks/done/31-game-designer-revise-design-v8.md`, `output/game-designer/design-doc-v7.md`, `design-doc-v8.md`, `output/race-engineer/model-spec-v6.md`

## Verdict
APPROVED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Review 30 fix #1: current §13.0 hook sources cite the approved model contract | PASS | v8 §13.0 hook introduction and Effect-column heading now cite `model-spec-v6`; Appendix C M3 also says “model-spec-v6; first defined in v5.” The updated model is approved per review 30. |
| Task 31 criterion: all current references in §13.0 and Appendix C cite model-spec-v6; remaining grep hits are explained | PASS | Re-ran `grep -n 'model-spec-v5' design-doc-v8.md`; exact output is below. Lines 74–75, 91, 180–181 are in the retained v6 historical header. Line 2131 is the W3 worked-line provenance: the example originated in v5 and is unchanged in v6; `model-spec-v6.md` contains the same `slot=0 → grid_position=1` line. There are no v5 references in the current §13.0 hook contract or Appendix C. |
| Task 31 criterion: name-check scripts still read model-spec-v6 and all output counts are ≥1 | PASS | Re-ran both Appendix C name checks against `model-spec-v6.md`. The M1–M20 and override/entry-point outputs are pasted below; every count is positive. |
| Task 31 criterion: no other changes; v7 remains unchanged | PASS | `diff -u design-doc-v7.md design-doc-v8.md` has only the new v8 header and the three intended citations: §13.0 hook intro, §13.0 Effect heading, Appendix C M3. No other body changes. v7 remains the comparison source. |
| Task 32: diff summary confirms no unrelated changes | PASS | Diff summary: header added at the top; `model-spec-v5` → `model-spec-v6` in §13.0 twice and Appendix C M3 once. These are the exact review 30 fix locations. |

## `grep -n 'model-spec-v5' design-doc-v8.md`

```text
74:  modified), `output/race-engineer/params-v3.json` (unchanged), and `output/race-engineer/model-spec-v5.md`.
75:  From model-spec-v5 only two parts are used: the section "Override contract (test only)" and the
91:**Fix #2, `grid_position`.** model-spec-v5 defines `grid_position` as 1-based (P1 = 1 … P12 = 12), separate
180:9. **Open points for review 22 (resolved in v6):** (a) the test hooks now follow model-spec-v5's
181:   override contract (Appendix C M18); (b) model-spec-v5 confirms that `grid_position` is 1-based.
2131:  model-spec-v5 worked line), and P12's gap to pole reads `+2.176` (the spread printed by the model for
```

The first five references sit in the preserved v6 header and describe what v6 used or fixed. W3's reference records that the worked line first appeared in v5; the line is unchanged in the approved v6 model. No current §13.0 or Appendix C contract text cites v5.

## Appendix C M1–M20 name-check output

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

## Override / entry-point name-check output

```text
createRace               4
stepRaceLap              3
RaceParams               3
RaceStartOptions         2
startCompound            1
test_overrides           1
RaceTestOverrideError    4
INVALID_TEST_OVERRIDES   2
test_override_error      2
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
None.

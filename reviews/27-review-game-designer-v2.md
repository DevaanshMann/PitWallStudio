# Review 27 — game-designer v2

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/26-game-designer-revise-design-v6.md`  
**Files reviewed:** `reviews/22-review-game-designer-v1.md`, `tasks/done/25-race-engineer-revise-model-v5.md`, `output/game-designer/design-doc-v5.md`, `design-doc-v6.md`, `output/race-engineer/model-spec-v5.md`, `params-v3.json`, `worked-example-v4.md`, `track-mapping-v2.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Review 22 fix #1: hooks use the model's override contract and do not invent hooks | FAIL | All URL hook names and override fields in §13.0/M18 are present in model-spec-v5; see the name-check output below. However, §13.0 says the UI passes `RaceTestOverrides` “to the model,” while model-spec-v5 declares only `stepRaceLap(race_state,params)` and no creation function accepts overrides. Thus the design still requires an uncontracted integration API. |
| Review 22 fix #2: grid labels and expectations follow model convention | PASS | Appendix C M3 and §3.1b, §3.2c, §3.4 and W3 use 1-based `grid_position` as-is. W3's `slot 0 (LIN) → grid_position 1` agrees with model-spec-v5. |
| Review 22 fix #3: sample pit losses match params or are clearly non-normative; no hard-coded test values | PASS | §3.1 sample gives 23/17/12 s (green/VSC/SC), §3.2 gives 12 s under SC, and mock wireframes are marked non-normative. Tests use M5 values; the remaining 11.0 s in W7 is the maximum interval across 11 gaps, not a pit loss. |
| Task 26 criterion: every Appendix C/test hook name exists in model-spec-v5; show name-check output | FAIL | The v6 Appendix C contains the requested names, and the cross-check below shows all checked names occur in model-spec-v5. But presence alone does not fix the missing model API described above; the `RaceTestOverrides` item cannot be invoked through a specified function. The inherited Appendix C general name-check script still reads model-spec-v4 (line 2352); I ran its full name list against v5 for this review. |
| Task 26 criterion: `grid_position` convention follows model-spec-v5 | PASS | Grid is 1-based in the model and design, with no `+1` or use of `grid_position_zero_based` in UI labels. W3 and M3 give the P1 example. |
| Task 26 criterion: pit-loss samples match params; no tests assert hard-coded sim values | PASS | The wireframe examples now say mock data is non-normative, pit-loss samples match params-v3, and W1/W5/W6/W9 etc. refer to model values. Explicit neutralisation interval bounds in W7 are model params, not pit-loss assertions. |
| Task 26 criterion: no unrelated changes; v5→v6 diff summary | PASS | Diff hunks are limited to the promised header/open-point resolution; mock-data captions and corrected pit-loss samples; grid indexing labels/expectations; override table, URLs and affected test expectations; Appendix C M3/M15/M18 and the added name check. No unrelated behavior or content changes found. |

## Cross-check output

I ran the v6 Appendix C M1–M20 exact-name list against `model-spec-v5.md` (the inherited script itself names model-spec-v4). Every output count below is greater than zero.

```text
slot=17 team_id=1 car_pace_offset_s_by_slot=3 qualifying_offset_s_by_slot=2
player_slot_by_difficulty=2 difficulty_rival_pace_delta_s=2 qualifyingTimes=1
qualifying_lap_s=3 grid_position=5 race_laps=8 raceDistanceKm=2 trackLengthKm=3
race_distance_km=3 pitLossByFlag=2 green_pit_loss_s=3 pit_loss_s=9 sc_pit_loss_s=7
vsc_pit_loss_s=6 degradationLevel=2 degradation_level=3 degradation_level_s_per_lap=3
scRisk=2 sc_risk_pct=3 planStrategies=2 strategy_rows=2 strategy_id=2 compounds=4
stops=2 pit_lap_first=2 pit_lap_last=2 predicted_race_time_s=2 delta_to_fastest_s=2
rejoinPreview=2 projected_player_cum_s=2 rejoin_position=2 rejoin_label=2
engineerSuggestion=2 action=2 compound=13 target_lap=2 reason_code=2 flag_state=5
sc_start_lap=6 sc_end_lap=3 vsc_start_lap=4 vsc_end_lap=2 isScLap=1 isVscLap=1
sc_deploy=1 vsc_deploy=1 flag_state_change=1 end_lap=4 stepRaceLap=1
mechanical_dnf=5 puncture=11 puncture_dnf=4 is_active=1 dnf_lap=2 puncture_count=1
pit_stop=1 old_compound=1 new_compound=1 cum_s=6 last_lap_s=1 best_lap_s=1
tyre_compound=1 tyre_age_laps=1 tyre_deg_s=4 race_position=1 is_lapped=1 pit_laps=1
active_order=3 classification=2 fuel_start_kg=2 fuel_burn_kg_per_lap=2 cliff_lap=4
stint_life_laps=2 pace_offset_s=3 crash_debris_incident_prob_per_lap=3
vsc_trigger_prob_per_lap=2 mechanical_dnf_prob_per_car_lap=3
puncture_base_prob_per_car_lap=2 puncture_post_cliff_prob_per_car_lap=2
puncture_dnf_prob=2 sc_duration_laps_min=3 vsc_duration_laps_min=2
sc_lap_multiplier=3 lap_noise_range_s=2 grid_gap_s_per_slot=2 crash_to_sc_share=3
mapping-v2:p_i=1 mapping-v2:gap_s=2 mapping-v2:interval_s=1
mapping-v2:lap_time_scale_s=2 mapping-v2:alpha=2 mapping-v2:pitEntryFraction=1
mapping-v2:pitExitFraction=1 mapping-v2:P_s=1 mapping-v2:is_lapped=1
mapping-v2:classification=3
```

```text
RaceTestOverrides=2 incidents_off=2 force_sc_start_lap=2 force_vsc_start_lap=2
force_dnf=2 force_puncture=2 ?seed=N=1 ?incidents=off=2 ?sc=N=2 ?vsc=N=2
?dnf=SLOT@N=2 ?puncture=SLOT@N=2 grid_position=5 grid_position_zero_based=3
```

## Fixes
1. Once the Race Engineer defines the exact model entry point for `RaceTestOverrides` in response to review 27, update §13.0 and Appendix C M18 to name that entry point and the call signature. Keep the URL parser as an adapter only; the design should not imply a model API absent from the contract.

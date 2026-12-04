<!-- Task: tasks/in-progress/20-race-engineer-model-v4.md | Inputs: tasks/00c-brief-race-weekend.md, output/race-engineer/model-spec-v3.md, output/race-engineer/params-v2.json, output/race-engineer/worked-example-v3.md, output/race-engineer/track-mapping.md, output/developer/sim.js (read only), roles/race-engineer.md -->
# Pit Wall race simulation model — v4

## Scope and compatibility

This is a new contract for the brief #3 implementation. It replaces the six-car runtime state and single safety-car state described in sim.js; the developer must implement these exact v4 names rather than treating the old six-car implementation as already compliant. Approved v3 model, params-v2 and mapping v1 are unchanged. Every runtime parameter is in `params-v3.json`; `_meta` is provenance only.

## Field, qualifying, grid

Stable slots are 0–11. Six teams each supply two cars: Halcyon Racing (0,5), Vireo Motorsport (1,6), Kestrel GP (2,7), Ardent Racing (3,8), Corvid Engineering (4,9), and Talon Works (10,11). Slot 5 is the player on every difficulty (`player_slot_by_difficulty`); all remaining cars use AI strategies. Names/colors are presentation inputs from design, while team-slot membership is model-owned. All per-car pace and qualifying terms are 12-element arrays. There is no per-car reliability modifier: mechanical retirement uses the shared `mechanical_dnf_prob_per_car_lap`.

For a seeded qualifying RNG, slot `i` time is `qualifying_lap_s[i] = base_lap_s + car_pace_offset_s_by_slot[i] + qualifying_offset_s_by_slot[i] + U(-qualifying_noise_range_s,+qualifying_noise_range_s)`. Sort ascending, ties by slot. That order is the grid, with no extra insertion or grid penalty. Initialize `cum_s = grid_position_zero_based * grid_gap_s_per_slot` at lights out. In seed 20261203, spread is printed by the worked-example script and remains within the target 0.8–2.5 s.

## Green lap time and tyres

For slot `i`, race lap `n`, compound `c`, age `a`, and fuel `f`:

`green_lap_s = base_lap_s + compounds[c].pace_offset_s + tyre_deg_s(c,a) + f*fuel_effect_s_per_kg + car_pace_offset_s_by_slot[i] + difficulty_delta_s(i) + traffic_penalty_s + lap_noise_s`

`tyre_deg_s(c,a) = wear_s_per_age_lap[c]*max(a-1,0) + cliff_extra_s_per_lap_squared[c]*max(a-cliff_lap[c],0)^2`

`f = max(0, fuel_start_kg - (n-1)*fuel_burn_kg_per_lap)`. Player `difficulty_delta_s=0`; AI gets the selected `difficulty_rival_pace_delta_s`. Lap noise is seeded uniform `[-lap_noise_range_s,+lap_noise_range_s]`. Traffic adds `traffic_penalty_s_per_lap` when the interval to the car ahead at lap start is below `traffic_gap_s`. Soft/medium/hard retain v3 compound pace, wear and cliff parameters, and nominal lives 20/32/42 laps. Pit loss is added after the flag multiplier. Stop on lap boundary `n` uses old set through the in-lap and resets age to 1 for lap `n+1`.

## Green, VSC, and safety-car state

At the end of a lap, if no neutralisation is active, one seeded draw against `crash_debris_incident_prob_per_lap` may create a crash/debris event. With probability `crash_to_sc_share` it schedules SC; otherwise it schedules VSC. It starts next lap. When crash/debris does not trigger, a second competing draw uses `vsc_trigger_prob_per_lap` for a non-crash virtual control incident. A neutralisation is never scheduled to overlap an active one. Duration is an inclusive uniform integer between its min/max parameters. Keep separate `sc_start_lap`, `sc_end_lap`, `vsc_start_lap`, `vsc_end_lap`, and `flag_state` (`GREEN|SC|VSC`). The old `scStart`/`scEnd` pair is not sufficient.

For each SC lap, use `sc_lap_multiplier` on the green pace portion and `sc_pit_loss_s` for a stop. At the first SC lap, preserve current order and replace each interval with the target `sc_target_interval_s`. At the second SC lap, clamp each interval to `[sc_interval_min_s,sc_interval_max_s]`, set it to `sc_target_interval_s` (deterministic no-noise target), and carry that cumulative-time correction into `cum_s`. Do not sort by cumulative time during SC: grid/running order is locked for the neutralisation; lapped cars retain their current relative order and are not waved through. At restart, retain the compressed gaps. Thus a large lead is removed in at most `sc_bunch_laps` and the upper field restarts with 0.75 s intervals. A car DNF'd before or during SC is omitted from active intervals but its classification record remains.

For VSC laps, multiply green pace by `vsc_lap_multiplier` and charge `vsc_pit_loss_s`. Freeze each non-pitting car's interval by setting its cumulative increment equal to the leader's VSC lap increment; interval movement is therefore 0.0 s per VSC lap, within 0.2 s. Cars that pit are excluded from the freeze comparison and reinsert by cumulative time after the lap. This is separate from SC; VSC never bunches the field. Required ordering of pit losses is `sc_pit_loss_s < vsc_pit_loss_s < pit_loss_s` (12 < 17 < 23 seconds).

## Incidents and retirements

Each active car/lap rolls `mechanical_dnf_prob_per_car_lap`; on success, retire it after that lap, preserve its accumulated time and final position record, and remove it from active timing intervals and map motion. At lap age `a`, a car rolls puncture probability `puncture_base_prob_per_car_lap` when `a <= cliff_lap[c]`, or `puncture_post_cliff_prob_per_car_lap` when `a > cliff_lap[c]`. At +5 past cliff, the specified post-cliff value is 25× baseline. Puncture does not itself create SC/VSC: the car serves a slow in-lap with `puncture_slow_lap_s` added, takes a compulsory pit stop with `puncture_pit_loss_s`, and fits the next harder available compound; a `puncture_dnf_prob` roll instead retires it. Puncture recovery does not count as a strategy-selected stop, but does count as a tyre-set change. All incident rolls use the race RNG in slot order and then lap order.

## Briefing and strategy functions

These deterministic functions are pure queries over params and current state; random calls require an explicit seed.

- `raceDistanceKm(params, trackLengthKm)` → `race_distance_km = race_laps * trackLengthKm`.
- `pitLossByFlag(params)` → `{green_pit_loss_s: pit_loss_s, sc_pit_loss_s, vsc_pit_loss_s}`.
- `degradationLevel(params)` → compute each compound's projected total degradation across its nominal life, average the three; return `degradation_level_s_per_lap = mean(projected_deg_s / stint_life_laps)` and label LOW `<0.08`, MEDIUM `[0.08,0.16)`, HIGH `>=0.16`.
- `scRisk(params)` → `sc_risk_pct = 100 * (1 - (1 - crash_debris_incident_prob_per_lap*crash_to_sc_share)^race_laps)`; report it as an approximation that ignores duration overlap.
- `planStrategies(params, seed, difficulty, trackLengthKm)` returns the six fixed candidates: `S→M→S` (17/16/17 laps), `S→H→S` (15/20/15), `M→H` (25/25), `S→M→H` (15/20/15), `M→S→H` (20/15/15), and `H→M→S` (25/15/10). These cover all 50 laps, use at least two compounds and produce at least five choices. For each candidate use the exact lap formula with seeded noise, expected green flag (no stochastic incidents), grid offset, and `pit_loss_s`. The nominal stop is the cumulative end of each stint except the final; expose `pit_lap_first`/`pit_lap_last` as nominal ±1 lap, clipped to `[1,race_laps-1]`. Return rows sorted by prediction, with `strategy_id`, `compounds`, `stops`, `pit_lap_first`, `pit_lap_last`, `predicted_race_time_s`, `delta_to_fastest_s`. Ties sort by fewer stops then lexicographic compound sequence. This is a briefing estimate, not a guarantee under incidents.

## Rejoin preview and engineer suggestion

`rejoinPreview(cum_s_by_slot, active_order, player_slot, flag_state, params)` uses `pit_loss_s`, `sc_pit_loss_s`, or `vsc_pit_loss_s` from flag state. Set `projected_player_cum_s = player_cum_s + applicable_loss`; count active competitors with cumulative time below that projection, excluding the player's own slot, and return `{projected_player_cum_s, rejoin_position, rejoin_label}`. Stable tie-break is lower qualifying grid position first. It must use current cumulative times, not predicted future laps.

`engineerSuggestion(state,params)` evaluates in this order and returns exactly one `{action, compound, target_lap, reason_code}`: (1) retired → `stay_out`, reason `RETIRED`; (2) active safety window: if `age_laps >= ceil(0.4*current_compound.cliff_lap)`, at least 5 laps remain, and a different compound can finish legally, box next lap for the fastest compound whose cliff covers remaining laps, reason `SC_WINDOW`; (3) green or VSC: if `age_laps >= current_compound.cliff_lap-1`, at least 3 laps remain, box next lap for the fastest different compound that covers remaining distance, reason `CLIFF_WINDOW`; (4) otherwise `stay_out`, reason `BELOW_THRESHOLD`. VSC uses the green wear threshold, not SC's early-stop threshold. Compound tie-break: lower new-tyre pace offset, then name. Target lap is always `current_lap+1`; a `stay_out` result has `compound=null`. These thresholds are deterministic and the output never depends on radio/UI state.

## Interface contract (exact names)

The Designer and Developer may use only the following sim-owned names for sim-derived content.

**Functions and signatures:** `raceDistanceKm(params,trackLengthKm) → race_distance_km`; `pitLossByFlag(params) → {green_pit_loss_s,sc_pit_loss_s,vsc_pit_loss_s}`; `degradationLevel(params) → {degradation_level_s_per_lap,degradation_level}`; `scRisk(params) → sc_risk_pct`; `planStrategies(params,seed,difficulty,trackLengthKm) → strategy_rows`; `rejoinPreview(cum_s_by_slot,active_order,player_slot,flag_state,params) → rejoin fields`; `engineerSuggestion(state,params) → suggestion fields`; `qualifyingTimes(params,seed) → [{slot,qualifying_lap_s,grid_position}]`; `stepRaceLap(race_state,params) → {race_state,events}`; `tyreDegradation(params,compound,age_laps) → tyre_deg_s`; `isScLap(race_state,lap) → boolean`; `isVscLap(race_state,lap) → boolean`. `stepRaceLap` event `type` values are `sc_deploy`, `vsc_deploy`, `mechanical_dnf`, `puncture`, `pit_stop`, and `flag_state_change`; each event has `lap` and affected `slot` (null when not car-specific), plus its type-specific fields `end_lap`, `old_compound`, `new_compound`, `pit_loss_s`, or `puncture_dnf` as applicable.

**Per-car output fields:** `slot`, `team_id`, `cum_s`, `last_lap_s`, `best_lap_s`, `tyre_compound`, `tyre_age_laps`, `tyre_deg_s`, `grid_position`, `race_position`, `is_active`, `is_lapped`, `pit_laps`, `puncture_count`, `dnf_lap`, `qualifying_lap_s`.

**Race output fields:** `lap`, `race_laps`, `flag_state`, `sc_start_lap`, `sc_end_lap`, `vsc_start_lap`, `vsc_end_lap`, `active_order`, `classification`, `race_distance_km`, `green_pit_loss_s`, `sc_pit_loss_s`, `vsc_pit_loss_s`, `degradation_level_s_per_lap`, `degradation_level`, `sc_risk_pct`, `strategy_rows`.

**Planner row fields:** `strategy_id`, `compounds`, `stops`, `pit_lap_first`, `pit_lap_last`, `predicted_race_time_s`, `delta_to_fastest_s`.

**Rejoin fields:** `projected_player_cum_s`, `rejoin_position`, `rejoin_label`.

**Suggestion fields:** `action`, `compound`, `target_lap`, `reason_code`.

**Param keys:** every runtime key is the top-level key or compound subkey in `params-v3.json`; exact names are: `race_laps`, `base_lap_s`, `fuel_start_kg`, `fuel_burn_kg_per_lap`, `fuel_effect_s_per_kg`, `pit_loss_s`, `sc_pit_loss_s`, `vsc_pit_loss_s`, `vsc_trigger_prob_per_lap`, `sc_duration_laps_min`, `sc_duration_laps_max`, `vsc_duration_laps_min`, `vsc_duration_laps_max`, `sc_lap_multiplier`, `vsc_lap_multiplier`, `sc_target_interval_s`, `sc_interval_min_s`, `sc_interval_max_s`, `sc_bunch_laps`, `car_pace_offset_s_by_slot`, `qualifying_offset_s_by_slot`, `qualifying_noise_range_s`, `difficulty_rival_pace_delta_s`, `player_slot_by_difficulty`, `grid_gap_s_per_slot`, `lap_noise_range_s`, `traffic_gap_s`, `traffic_penalty_s_per_lap`, `crash_debris_incident_prob_per_lap`, `crash_to_sc_share`, `mechanical_dnf_prob_per_car_lap`, `puncture_base_prob_per_car_lap`, `puncture_post_cliff_prob_per_car_lap`, `puncture_slow_lap_s`, `puncture_pit_loss_s`, `puncture_dnf_prob`, and `compounds.{soft|medium|hard}.{pace_offset_s,wear_s_per_age_lap,cliff_lap,cliff_extra_s_per_lap_squared,stint_life_laps}`. Counts/indices and percentages are explicitly identified in key names or this section.

## Calibration

Green pit loss 23 s is within 18–28 s; SC loss 12 s and VSC 17 s preserve strict ordering. Soft life 20 laps is within 12–25, hard 42 within 30–45. Fuel effect is 0.03 s/kg and burn 1.7 kg/lap. The field's per-car pace spread is 1.1 s; qualifying adds car-specific offsets for a seeded pole-to-P12 spread targeted between 0.8 and 2.5 s. Neutralisation probabilities are game-calibration values, not claims of real event rates. The 50-lap race at 90 s/lap simulates roughly 75 minutes; presentation may accelerate time.

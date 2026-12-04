<!-- Task: tasks/in-progress/28-race-engineer-revise-model-v6.md | Inputs: reviews/27-review-race-engineer-v2.md, reviews/27-review-game-designer-v2.md fix #1, tasks/in-progress/28-race-engineer-revise-model-v6.md, output/race-engineer/model-spec-v5.md, output/race-engineer/params-v3.json, output/race-engineer/worked_example_v4.py, output/race-engineer/montecarlo_v4.py -->
# Pit Wall race simulation model — v6

**Fixed: #1, #2 (review 27).** Added the exact `createRace` / `stepRaceLap` signatures and made `RaceTestOverrides` an optional `createRace` argument stored in race state; defined the deterministic inactive-target behavior and race continuation rule.

**Params unchanged:** use `params-v3.json`. No new example, mapping, or Monte Carlo files are needed; those v4 artifacts remain unchanged.

**v5 → v6 diff summary:** only the model entry-point signatures, override storage/call contract, and behavior for forced DNF/puncture targeting a retired car were specified. No physics, probability, calibration, or output field changed.

**No-override reproduction:** `python3 output/race-engineer/worked_example_v4.py` exited **0**; qualifying **89.546–91.722 s**, spread **2.176 s**; planner predictions **4,637.4 / 4,649.5 / 4,654.8 / 4,656.3 / 4,656.3 / 4,664.4 s**, deltas **0 / 12.1 / 17.4 / 18.9 / 18.9 / 27.1 s**; role-strategy totals M→H **4,654.8 s**, S→M→S **4,637.4 s**, S→H→S **4,649.5 s**; rejoin GREEN/SC/VSC **P9/P8/P9**. `python3 output/race-engineer/montecarlo_v4.py` exited **0**; 5,000 races: SC **66.820%**, VSC **93.420%**, mean DNFs **0.405**, mean punctures **0.056**, P1-at-SC lead loss **0.158% (8/5,067)**; strategy wins S→M→S **43.2%**, S→H→S **19.5%**, M→H **10.9%**, S→M→H **11.3%**, M→S→H **11.9%**, H→M→S **3.3%**. These outputs exactly reproduce the v4 worked example and Monte Carlo report.

## Scope and compatibility

This is the v5 interface contract for the brief #3 implementation. It carries forward the v4 physics and replaces the six-car runtime state and single safety-car state described in sim.js; the developer must implement these exact interface names rather than treating the old six-car implementation as already compliant. Approved v3 model, params-v2 and mapping v1 are unchanged. Every runtime parameter is in `params-v3.json`; `_meta` is provenance only.

## Field, qualifying, grid

Stable `slot` identities are 0–11 and never change with race order. Six teams each supply two cars: Halcyon Racing (0,5), Vireo Motorsport (1,6), Kestrel GP (2,7), Ardent Racing (3,8), Corvid Engineering (4,9), and Talon Works (10,11). Slot 5 is the player on every difficulty (`player_slot_by_difficulty`); all remaining cars use AI strategies. Names/colors are presentation inputs from design, while team-slot membership is model-owned. All per-car pace and qualifying terms are 12-element arrays. There is no per-car reliability modifier: mechanical retirement uses the shared `mechanical_dnf_prob_per_car_lap`.

For a seeded qualifying RNG, slot `i` time is `qualifying_lap_s[i] = base_lap_s + car_pace_offset_s_by_slot[i] + qualifying_offset_s_by_slot[i] + U(-qualifying_noise_range_s,+qualifying_noise_range_s)`. Sort ascending, ties by stable slot. Exposed `grid_position` is **1-based**: P1 = 1 through P12 = 12. The internal `grid_position_zero_based = grid_position - 1` is only an array/order index; it is not `slot`. The qualifying output's position field is exactly `grid_position` (1–12). The sorted list contains slot IDs, so `grid_order_slots[0]` is the P1 car's stable slot. Initialize `cum_s = grid_position_zero_based * grid_gap_s_per_slot` at lights out. Worked line from seed 20261203: `slot=0 → grid_position=1` (P1), with `grid_position_zero_based=0`. That seed's pole-to-P12 spread is 2.176 s, within the target 0.8–2.5 s.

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

`rejoinPreview(cum_s_by_slot, active_order, player_slot, flag_state, params)` uses `pit_loss_s`, `sc_pit_loss_s`, or `vsc_pit_loss_s` from flag state. Set `projected_player_cum_s = player_cum_s + applicable_loss`; count active competitors with cumulative time below that projection, excluding the player's own slot, and return `{projected_player_cum_s, rejoin_position, rejoin_label}`. `rejoin_position` is 1-based (P1 = 1). `active_order` is an ordered array of stable slot IDs, not position values. Stable tie-break is lower qualifying grid position first. It must use current cumulative times, not predicted future laps.

`engineerSuggestion(state,params)` evaluates in this order and returns exactly one `{action, compound, target_lap, reason_code}`: (1) retired → `stay_out`, reason `RETIRED`; (2) active safety window: if `age_laps >= ceil(0.4*current_compound.cliff_lap)`, at least 5 laps remain, and a different compound can finish legally, box next lap for the fastest compound whose cliff covers remaining laps, reason `SC_WINDOW`; (3) green or VSC: if `age_laps >= current_compound.cliff_lap-1`, at least 3 laps remain, box next lap for the fastest different compound that covers remaining distance, reason `CLIFF_WINDOW`; (4) otherwise `stay_out`, reason `BELOW_THRESHOLD`. VSC uses the green wear threshold, not SC's early-stop threshold. Compound tie-break: lower new-tyre pace offset, then name. Target lap is always `current_lap+1`; a `stay_out` result has `compound=null`. These thresholds are deterministic and the output never depends on radio/UI state.

## Interface contract (exact names)

The Designer and Developer may use only the following sim-owned names for sim-derived content.

**Race API types and exact signatures:** `RaceParams` is the runtime object in `params-v3.json` with `_meta` omitted. `RaceStartOptions` is `{difficulty:"easy"|"normal"|"hard", startCompound:"soft"|"medium"|"hard", seed:number}`; `seed` is an integer from 0 through 4,294,967,295. Invalid test inputs throw `RaceTestOverrideError = Error & {name:"RaceTestOverrideError",code:"INVALID_TEST_OVERRIDES"}` before lights out. The API is:

```ts
function createRace(
  params: RaceParams,
  options: RaceStartOptions,
  testOverrides?: RaceTestOverrides
): RaceState; // throws RaceTestOverrideError for invalid/conflicting overrides

function stepRaceLap(
  race_state: RaceState,
  params: RaceParams
): { race_state: RaceState; events: RaceEvent[] };
```

The query adapter parses `location.search` into `RaceTestOverrides` and passes it only as the third argument to `createRace`. `createRace` validates and copies a normalized, immutable object to `race_state.test_overrides`; `stepRaceLap` reads that stored value and takes no override argument. Omitting the third argument, passing `undefined`, or passing `{}` all means no overrides and produces the same race as v5. It is never necessary or valid to stash an object on state outside `createRace` or pass it anew on each lap. For an invalid override value, overlapping forced SC/VSC windows, or same-slot same-lap forced DNF plus puncture, `createRace` throws `RaceTestOverrideError` with code `INVALID_TEST_OVERRIDES` before lights out; no race state is created and the race is not started. The query adapter throws the same named error and code if a `CODE@N` compatibility value cannot be mapped to a slot.

**Other functions:** `raceDistanceKm(params,trackLengthKm) → race_distance_km`; `pitLossByFlag(params) → {green_pit_loss_s,sc_pit_loss_s,vsc_pit_loss_s}`; `degradationLevel(params) → {degradation_level_s_per_lap,degradation_level}`; `scRisk(params) → sc_risk_pct`; `planStrategies(params,seed,difficulty,trackLengthKm) → strategy_rows`; `rejoinPreview(cum_s_by_slot,active_order,player_slot,flag_state,params) → rejoin fields`; `engineerSuggestion(state,params) → suggestion fields`; `qualifyingTimes(params,seed) → [{slot,qualifying_lap_s,grid_position}]` where `grid_position` is 1–12 inclusive; `tyreDegradation(params,compound,age_laps) → tyre_deg_s`; `isScLap(race_state,lap) → boolean`; `isVscLap(race_state,lap) → boolean`.

`RaceEvent.type` values are `sc_deploy`, `vsc_deploy`, `mechanical_dnf`, `puncture`, `pit_stop`, and `flag_state_change`; each has `lap` and `slot` (null when not car-specific), plus applicable type-specific fields `end_lap`, `old_compound`, `new_compound`, `pit_loss_s`, or `puncture_dnf`. A test-only `test_override_error` event has `{type:"test_override_error",code:"TARGET_ALREADY_RETIRED",override_kind:"force_dnf"|"force_puncture",slot,lap}`.

**Per-car output fields:** `slot` (stable 0–11), `team_id`, `cum_s`, `last_lap_s`, `best_lap_s`, `tyre_compound`, `tyre_age_laps`, `tyre_deg_s`, `grid_position` (1–12), `race_position` (1-based; `null` when retired), `is_active`, `is_lapped`, `pit_laps`, `puncture_count`, `dnf_lap`, `qualifying_lap_s`. Internal-only `grid_position_zero_based` is `grid_position-1`; it is not an exposed position value and must not be used in UI labels.

**Race output fields:** `lap`, `race_laps`, `flag_state`, `sc_start_lap`, `sc_end_lap`, `vsc_start_lap`, `vsc_end_lap`, `active_order` (stable slots in current order), `classification`, `race_distance_km`, `green_pit_loss_s`, `sc_pit_loss_s`, `vsc_pit_loss_s`, `degradation_level_s_per_lap`, `degradation_level`, `sc_risk_pct`, `strategy_rows`.

**Planner row fields:** `strategy_id`, `compounds`, `stops`, `pit_lap_first`, `pit_lap_last`, `predicted_race_time_s`, `delta_to_fastest_s`.

**Rejoin fields:** `projected_player_cum_s`, `rejoin_position` (1-based, P1 = 1), `rejoin_label`.

**Suggestion fields:** `action`, `compound`, `target_lap`, `reason_code`.

**Param keys:** every runtime key is the top-level key or compound subkey in `params-v3.json`; exact names are: `race_laps`, `base_lap_s`, `fuel_start_kg`, `fuel_burn_kg_per_lap`, `fuel_effect_s_per_kg`, `pit_loss_s`, `sc_pit_loss_s`, `vsc_pit_loss_s`, `vsc_trigger_prob_per_lap`, `sc_duration_laps_min`, `sc_duration_laps_max`, `vsc_duration_laps_min`, `vsc_duration_laps_max`, `sc_lap_multiplier`, `vsc_lap_multiplier`, `sc_target_interval_s`, `sc_interval_min_s`, `sc_interval_max_s`, `sc_bunch_laps`, `car_pace_offset_s_by_slot`, `qualifying_offset_s_by_slot`, `qualifying_noise_range_s`, `difficulty_rival_pace_delta_s`, `player_slot_by_difficulty`, `grid_gap_s_per_slot`, `lap_noise_range_s`, `traffic_gap_s`, `traffic_penalty_s_per_lap`, `crash_debris_incident_prob_per_lap`, `crash_to_sc_share`, `mechanical_dnf_prob_per_car_lap`, `puncture_base_prob_per_car_lap`, `puncture_post_cliff_prob_per_car_lap`, `puncture_slow_lap_s`, `puncture_pit_loss_s`, `puncture_dnf_prob`, and `compounds.{soft|medium|hard}.{pace_offset_s,wear_s_per_age_lap,cliff_lap,cliff_extra_s_per_lap_squared,stint_life_laps}`. Counts/indices and percentages are explicitly identified in key names or this section.

### Override contract (test only)

`RaceTestOverrides` is the optional third argument to `createRace` defined above. It is a test-only input; it does not add runtime params or alter ordinary race rules:

```ts
type RaceTestOverrides = {
  incidents_off?: boolean;                  // default false
  force_sc_start_lap?: number;               // integer 1..race_laps
  force_vsc_start_lap?: number;              // integer 1..race_laps
  force_dnf?: { slot: number; lap: number }; // slot integer 0..11, lap 1..race_laps
  force_puncture?: { slot: number; lap: number }; // same ranges
};
```

The static-page transport is `location.search`: `?seed=N` (existing seeded-run hook; integer 0–4,294,967,295), `?incidents=off`, `?sc=N`, `?vsc=N`, `?dnf=SLOT@N`, and `?puncture=SLOT@N`. `SLOT` is the stable numeric slot 0–11, not `grid_position`. For compatibility with design v5's `CODE@N` examples, the UI adapter may accept a driver code and resolve it through its roster to the same `{slot,lap}` object before calling the model. `N` is the 1-based race lap.

| Override | Where it applies | Normal RNG draws and forced result |
|---|---|---|
| `incidents_off=true` / `?incidents=off` | The natural incident results are suppressed for the whole race: crash/debris, standalone VSC trigger, mechanical DNF, puncture and puncture-DNF. It is resolved when natural outcomes are materialized. | No hook draws. The no-override reference roll stream is still generated and consumed; only natural incident outcomes are disabled in the actual test race. Explicit force hooks remain enabled. |
| `force_sc_start_lap=N` / `?sc=N` | At the boundary after lap N−1 and before computing lap N, set `sc_start_lap=N`, `sc_end_lap=N+sc_duration_laps_min−1`, and `flag_state=SC`. The forced duration is the configured minimum (3 laps). | Consume exactly the ordinary reference event-roll draws for that boundary, then replace any natural flag start at N with SC. The hook itself draws nothing. |
| `force_vsc_start_lap=N` / `?vsc=N` | Same boundary; set the VSC start/end and flag fields, using `vsc_duration_laps_min` (2 laps). | Consume exactly the ordinary reference event-roll draws for that boundary, then replace any natural flag start at N with VSC. No additional draws. |
| `force_dnf={slot,lap}` / `?dnf=SLOT@N` | Complete lap N's lap-time, fuel, tyre-age and pit accounting, then emit `mechanical_dnf`, set `dnf_lap=N`, and retire the car before the next lap/order is formed. | The standard mechanical/puncture draws for this slot/lap are generated on the reference stream; the targeted result is replaced by mechanical DNF. No hook draw is added. A forced DNF suppresses a natural puncture outcome for that same slot/lap. |
| `force_puncture={slot,lap}` / `?puncture=SLOT@N` | At the start of lap N after ordinary incident rolls but before its lap time is finalized, force the normal puncture effect: slow lap, one compulsory pit loss, next-harder available compound, age reset for N+1, and a `puncture` event. The forced puncture cannot DNF. | The ordinary reference mechanical, puncture and any conditional puncture-DNF draws are consumed as they would be without overrides. The hook replaces the target outcome with puncture and `puncture_dnf=false`; no extra draw. It takes precedence over a natural mechanical DNF for this same slot/lap. |

The no-override reference stream is the v4 seeded event path run in a shadow state with the same seed and non-test race inputs but no overrides. It generates the ordinary random draws/events in the original order. For a comparison, keep player strategy/box inputs the same; forced-event UI responses are not fed back into the shadow. The actual test race consumes that recorded stream while applying overrides; the shadow continues independently if the actual race diverges. Thus a hook adds zero random draws, does not skip/reorder any ordinary draws, and a run with no overrides is byte-for-byte the v4 seeded path. Overrides affect only their target event and the resulting race state.

Forced SC/VSC windows may not overlap one another, and a force-DNF and force-puncture may not target the same slot/lap; `createRace` throws the named `RaceTestOverrideError` above for those combinations. A forced SC/VSC starts at N even if a natural SC or VSC would already be active: the natural period is ended after lap N−1 in the actual test state and the forced state owns lap N onward. Thus there is no active-flag conflict: the forced flag replaces/truncates the existing natural period; it does not overlap it. The shadow roll stream is unaffected. Invalid lap/slot values are rejected by `createRace`; an unresolved driver code is rejected by the query adapter with the same named error and code rather than silently falling back to a random race. No override changes `params-v3.json`.

At the start of a requested `force_dnf` or `force_puncture` lap, if `race_state.cars[slot].is_active` is already false, that override is a no-op: `stepRaceLap` adds the `test_override_error` event with code `TARGET_ALREADY_RETIRED`, does not abort or pause the race, and continues the lap and race normally. It still consumes the ordinary reference-stream draws for that slot/lap. This is a test result event, not a race-control or radio event. A forced DNF or puncture during an active SC or VSC is allowed and does not change the flag state; its lap uses the active flag's normal pace and pit-loss rules. The forced-flag truncation and overlap validation above govern only SC/VSC start overrides.

## Calibration

Green pit loss 23 s is within 18–28 s; SC loss 12 s and VSC 17 s preserve strict ordering. Soft life 20 laps is within 12–25, hard 42 within 30–45. Fuel effect is 0.03 s/kg and burn 1.7 kg/lap. The field's per-car pace spread is 1.1 s; qualifying adds car-specific offsets for a seeded pole-to-P12 spread targeted between 0.8 and 2.5 s. Neutralisation probabilities are game-calibration values, not claims of real event rates. The 50-lap race at 90 s/lap simulates roughly 75 minutes; presentation may accelerate time.

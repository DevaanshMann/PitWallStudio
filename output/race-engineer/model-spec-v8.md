<!-- Task: tasks/done/37-race-engineer-revise-rejoin-v8.md | Inputs: reviews/24-review-developer-v1.md fix #1, output/race-engineer/model-spec-v7.md, params-v3.json, output/developer/sim.js and design-doc-v8.md AI pit rules -->
# Pit Wall race simulation model — v8

**Fixed: review 24 #1 (rejoin preview).** Rejoin preview now projects the next lap using every active car's known stop call, including deterministic AI calls for that lap. In the lap-15 VSC playtest reproduction, the forecast and result are both P4.

**Params unchanged:** use `params-v3.json`; v7 and earlier remain unchanged.

**v7 → v8 diff summary:** replaced the current-gap-plus-pit-loss rank with a deterministic one-lap projection that includes known AI box calls and the flag-specific queue rules; added the review's VSC lap-15 same-lap pit wave and a 1,000-seed accuracy report. No parameter, lap-time, probability, strategy, or Monte Carlo value changes.

**Reproduction:** `node output/race-engineer/rejoin_accuracy_v8.js` exited **0**; in 47,912 candidate stops across 1,000 seeded Normal/Soft-start races, the forecast was within one place in **99.91% GREEN, 100.00% SC, and 99.91% VSC** stops. Review seed 53, lap 15 VSC: **7** AI calls to pit, predicted **P4**, actual **P4**. `python3 output/race-engineer/worked_example_v6.py` exited **0** with existing worked-example calculations unchanged; `python3 output/race-engineer/montecarlo_v4.py` exited **0** with v7 Monte Carlo results unchanged. Details and counts are in `rejoin-accuracy-v8.md`.

**Reproduction:** `python3 output/race-engineer/worked_example_v5.py` exited **0**; all v4 worked-example figures are unchanged, except computed suggestion A is Hard; pole-to-P12 **2.176 s**, planner spread **27.1 s**, strategy totals M→H/S→M→S/S→H→S **4,654.8 / 4,637.4 / 4,649.5 s**. Suggestion outputs A/B/C are `Box lap 15 for hard / Box lap 22 for hard / Stay out`. `python3 output/race-engineer/montecarlo_v4.py` exited **0**; unchanged 5,000-race results: SC **66.820%**, VSC **93.420%**, mean DNFs **0.405**, mean punctures **0.056**, P1-at-SC lead loss **0.158% (8/5,067)**; strategy frequencies **43.2 / 19.5 / 10.9 / 11.3 / 11.9 / 3.3%** in report order.

## Scope and compatibility

This is the v8 interface contract for the brief #3 implementation. It carries forward the approved physics and specifies the full-field runtime contract. Every runtime parameter is in `params-v3.json`; `_meta` is provenance only.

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

`rejoinPreview(race_state, params)` is called at the boundary after lap N, after the next-lap flag and AI `box_call` values for lap N+1 have been set, when the player chooses whether to box. It assumes the player boxes on lap N+1 and uses `race_state.player_slot`. For every active car, calculate `expected_green_lap_s = base_lap_s + compound pace offset + tyre degradation at age+1 + fuelAtLap(params,N+1)*fuel_effect_s_per_kg + pace_offset_s + traffic`. Traffic is `traffic_penalty_s_per_lap` when the lap-start gap to the active car immediately ahead is `< traffic_gap_s`, otherwise 0. Apply the N+1 flag multiplier and set random lap noise to its mean (0); assume no future random incident. Add the flag's pit loss for the player and each AI with a non-null, already-materialized `box_call`. The called-for compound does not alter the in-lap pace because the old set serves that lap. Then project the queue: GREEN sorts projected cumulative times; VSC freezes non-stoppers to the first active-order non-stopper's expected increment while each pitter keeps its projected increment; SC keeps non-stoppers in lap-start order, bunches them at `sc_target_interval_s`, inserts pitters by their projected raw cumulative time, then spaces the merged queue at `sc_target_interval_s`, following M-4. For equal projected times, use lower qualifying grid position first, except SC insertion ties retain lap-start iteration order as M-4 specifies. Return `{projected_player_cum_s, rejoin_position, rejoin_label}` with a 1-based position. This is an expected next-lap position, not a peek at future random draws. Its bounded accuracy is empirical: residual errors come from lap noise, random punctures/retirements, and any state change caused by those incidents. It must use the live `race_state`, including each active car's internal `pace_offset_s` and `box_call`, not only current cumulative times.

`engineerSuggestion(state,params)` evaluates in this order and returns exactly one `{action, compound, target_lap, reason_code}`: (1) retired → `stay_out`, reason `RETIRED`; (2) active SC window: if `age_laps >= ceil(0.4*current_compound.cliff_lap)`, at least 5 laps remain, and a different compound can cover the stint, box next lap for the fastest covering compound, reason `SC_WINDOW`; (3) green or VSC: if `age_laps >= current_compound.cliff_lap-1`, at least 3 laps remain, and a different compound can cover the stint, box next lap for the fastest covering compound, reason `CLIFF_WINDOW`; (4) otherwise `stay_out`, reason `BELOW_THRESHOLD`. VSC uses the green wear threshold, not SC's early-stop threshold. Define `target_lap = current_lap + 1` and `laps_after_stop = race_laps - target_lap`: a candidate compound covers the stint exactly when `compounds[candidate].cliff_lap >= laps_after_stop`. Use `cliff_lap`, not `stint_life_laps`. Sort eligible compounds by `pace_offset_s` ascending, then compound name ascending; select the first. If none covers, return `stay_out` with `BELOW_THRESHOLD`. Remaining laps for the SC/green minimum guards are `race_laps - current_lap`. `target_lap` is returned for stay-out results too, with `compound=null`. These thresholds are deterministic and the output never depends on radio/UI state.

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

**Other functions:** `raceDistanceKm(params,trackLengthKm) → race_distance_km`; `pitLossByFlag(params) → {green_pit_loss_s,sc_pit_loss_s,vsc_pit_loss_s}`; `degradationLevel(params) → {degradation_level_s_per_lap,degradation_level}`; `scRisk(params) → sc_risk_pct`; `planStrategies(params,seed,difficulty,trackLengthKm) → strategy_rows`; `rejoinPreview(race_state,params) → {projected_player_cum_s,rejoin_position,rejoin_label}`; `engineerSuggestion(state,params) → suggestion fields`; `qualifyingTimes(params,seed) → [{slot,qualifying_lap_s,grid_position}]` where `grid_position` is 1–12 inclusive; `tyreDegradation(params,compound,age_laps) → tyre_deg_s`; `isScLap(race_state,lap) → boolean`; `isVscLap(race_state,lap) → boolean`.

`RaceEvent.type` values are `sc_deploy`, `vsc_deploy`, `mechanical_dnf`, `puncture`, `pit_stop`, and `flag_state_change`; each has `lap` and `slot` (null when not car-specific), plus applicable type-specific fields `end_lap`, `old_compound`, `new_compound`, `pit_loss_s`, or `puncture_dnf`. A test-only `test_override_error` event has `{type:"test_override_error",code:"TARGET_ALREADY_RETIRED",override_kind:"force_dnf"|"force_puncture",slot,lap}`.

**Per-car output fields:** `slot` (stable 0–11), `team_id`, `cum_s`, `last_lap_s`, `best_lap_s`, `tyre_compound`, `tyre_age_laps`, `tyre_deg_s`, `grid_position` (1–12), `race_position` (1-based; `null` when retired), `is_active`, `is_lapped`, `pit_laps`, `puncture_count`, `dnf_lap`, `qualifying_lap_s`. Internal-only fields used by `rejoinPreview` are `pace_offset_s` and `box_call` (the AI's known lap N+1 compound or `null`). Internal-only `grid_position_zero_based` is `grid_position-1`; it is not an exposed position value and must not be used in UI labels.

**Race output fields:** `lap`, `race_laps`, `player_slot`, `flag_state` (the next lap's flag at the decision boundary), `sc_start_lap`, `sc_end_lap`, `vsc_start_lap`, `vsc_end_lap`, `active_order` (stable slots in current order), `cars`, `classification`, `race_distance_km`, `green_pit_loss_s`, `sc_pit_loss_s`, `vsc_pit_loss_s`, `degradation_level_s_per_lap`, `degradation_level`, `sc_risk_pct`, `strategy_rows`.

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

The reference stream is the fixed per-seed draw tape defined in M-1, consumed in the same order with or without test overrides. It is not generated by running a second full shadow race. Natural neutralisation timing is tracked separately in `race_state.natural`; a forced-event UI response cannot alter when its natural rolls are sampled. Each hook adds zero random draws and cannot skip/reorder ordinary draws. With no overrides the actual state and outputs are exactly the v6 seeded path. Overrides change only their target event and resulting race state; the seeded draw tape itself is unchanged.

Forced SC/VSC windows may not overlap one another, and a force-DNF and force-puncture may not target the same slot/lap; `createRace` throws the named `RaceTestOverrideError` above for those combinations. A forced SC/VSC starts at N even if a natural SC or VSC would already be active: the natural period is ended after lap N−1 in the actual test state and the forced state owns lap N onward. Thus there is no active-flag conflict: the forced flag replaces/truncates the existing natural period; it does not overlap it. The fixed seeded draw tape and natural schedule remain unaffected. Invalid lap/slot values are rejected by `createRace`; an unresolved driver code is rejected by the query adapter with the same named error and code rather than silently falling back to a random race. No override changes `params-v3.json`.

At the start of a requested `force_dnf` or `force_puncture` lap, if `race_state.cars[slot].is_active` is already false, that override is a no-op: `stepRaceLap` adds the `test_override_error` event with code `TARGET_ALREADY_RETIRED`, does not abort or pause the race, and continues the lap and race normally. It still consumes the ordinary reference-stream draws for that slot/lap. This is a test result event, not a race-control or radio event. A forced DNF or puncture during an active SC or VSC is allowed and does not change the flag state; its lap uses the active flag's normal pace and pit-loss rules. The forced-flag truncation and overlap validation above govern only SC/VSC start overrides.

## Developer interpretation rulings (M-1–M-9)

| Item | Verdict | Ruling carried by this spec |
|---|---|---|
| M-1 | **CORRECTED** | Use a fixed seeded draw tape, not a second full shadow race; the exact draw order below keeps overrides from advancing or skipping ordinary draws. |
| M-2 | **CONFIRMED** | `degradationLevel` averages each compound's endpoint degradation at nominal life divided by that life; result is 0.0805 s/lap, MEDIUM. |
| M-3 | **CONFIRMED** | Each planner candidate uses a fixed P5 grid offset of `4 * grid_gap_s_per_slot = 6.0 s`, same-seed fresh noise stream per candidate; it cancels from deltas. |
| M-4 | **CONFIRMED** | Non-stoppers keep their SC order and are bunched; pitters rejoin by raw cumulative time and the final active queue is spaced at 0.75 s; retirees leave the order. VSC uses the first non-stopping, non-retiring reference car. |
| M-5 | **CONFIRMED** | Puncture tyres are Soft→Medium, Medium→Hard, Hard→fresh Hard; puncture stop supersedes a same-lap box call, counts as a pit/set but not as an AI plan stop. |
| M-6 | **CONFIRMED** | A final-lap puncture adds the slow-lap time but has no stop/pit loss; if it DNF's, it emits puncture-DNF only. |
| M-7 | **CONFIRMED** | `last_lap_s` is the cumulative increment including SC bunch correction; `best_lap_s` considers GREEN laps only. Tyre age is completed laps on the current set (0 just after a stop). |
| M-8 | **CONFIRMED** | `lap_time_scale_s` uses the leader's latest clean lap rescaled to the running flag multiplier; `is_lapped = floor(gap_s / lap_time_scale_s) >= 1` is recomputed each boundary. SC can clear the time-gap badge without passing or changing locked order. |
| M-9 | **CONFIRMED** | Race-wide fastest lap considers completed GREEN laps with no pit-stop record; ties go to earlier lap, then lower stable slot. |

### M-1 — seeded draw tape (corrected implementation detail)

Use one Python-compatible MT19937 stream per race. Draw 12 qualifying uniforms first. For each lap, draw four uniforms for every stable slot 0–11, in slot order and even if the car is inactive: lap noise, mechanical DNF, puncture, puncture-DNF. Then draw five neutralisation uniforms: crash/debris trigger, SC/VSC split, SC duration, standalone VSC trigger, VSC duration. Each duration uses `min + floor(u * (max-min+1))`. The fixed number/order of draws means the generator index is independent of retirements, punctures and test overrides. Maintain the natural neutralisation schedule in `race_state.natural`; forced flags affect the actual flag state but do not change when natural rolls are sampled. This replaces v6's “shadow race” wording while preserving its observable promise: overrides add no draws and leave the seeded draw tape unchanged.

### M-2 — degradation level (confirmed)

For each compound `c`, `projected_deg_s[c] = tyreDegradation(params,c,stint_life_laps[c])`. Compute `degradation_level_s_per_lap = mean(projected_deg_s[c] / stint_life_laps[c])` over soft, medium and hard. With `params-v3.json` this is 0.08045… = **0.0805 s/lap**, which maps to **MEDIUM** under the `<0.08`, `<0.16`, otherwise HIGH thresholds. Do not sum per-lap wear over the whole stint; this is the endpoint degradation rate used by the UI.

### M-3 — planner grid offset (confirmed)

For every candidate row, initialize its prediction with `4 * grid_gap_s_per_slot` (P5, 6.0 s), regardless of the player's qualifying position. Use the player's selected slot pace offset and a fresh seeded lap-noise generator initialized from the planner seed for each candidate, matching `worked_example_v4.py`. Because the same grid offset is added to each candidate, it changes absolute predictions by 6.0 s but changes no delta or ranking. Pit windows remain one pair of first/last laps per stop.

### M-4 — safety-car queue and rejoin (confirmed)

On an SC lap, first compute each active car's raw post-lap cumulative time including the flag-scaled pace and any pit/puncture loss. Retiring cars retain that time and leave the active order. The cars that neither stop nor retire stay in their lap-start relative order: the first keeps its raw cumulative time, then each following non-stopper is assigned previous bunched cumulative time + `sc_target_interval_s`. Insert each non-retiring pitter by its raw cumulative time after all bunched cars with a lower time (equal-time insertion follows the stable lap-start iteration order). Re-space the merged active queue from its leader at `sc_target_interval_s` per interval. There are no on-track passes under SC; a pit stop may change the pitter's rejoin position. For VSC, the reference increment is the first lap-start-order car that neither stops nor retires; each other non-stopper receives that increment. Pitters keep their own increment and are sorted by resulting cumulative time. If no VSC reference car exists, all surviving pitters keep their own times and sort by cumulative time.

### M-5 — puncture replacement set and planned stop (confirmed)

The next harder compound is Soft→Medium, Medium→Hard, and Hard→fresh Hard. A puncture stop on a lap with a player/AI box call replaces that planned stop, charging only one pit loss and fitting the puncture compound. Record one pit lap and one tyre-set change. Do not increment the AI's strategy-plan index for the puncture stop.

### M-6 — puncture on the final lap (confirmed)

On `lap == race_laps`, a puncture still adds `puncture_slow_lap_s`. Since no post-race stop can be completed, charge neither compulsory pit loss nor a pit lap and do not change compound. If `puncture_dnf_prob` retires the car, set its DNF lap after the slow lap and emit `puncture` with `puncture_dnf=true`; do not also emit `mechanical_dnf`.

### M-7 — lap histories, best lap and tyre age (confirmed)

`last_lap_s` and each `lap_times[]` entry are the actual cumulative-time increment for that lap, including a bunching correction. Consequently `sum(lap_times) = cum_s - grid_start_offset_s`. `best_lap_s` is the minimum actual increment among completed GREEN laps only. `tyre_age_laps` counts completed laps on the current set: it is 0 immediately after a stop and becomes 1 after that set's first completed lap. `tyre_deg_s` is `tyreDegradation(params,tyre_compound,tyre_age_laps)` for the resulting state.

### M-8 — map lap scale and lapped badge (confirmed)

For the lap being animated, let `m_run` be its flag multiplier, and `m_last` the multiplier for the leader's latest completed lap. Before lap 1, `lap_time_scale_s = base_lap_s * m_run`. Otherwise use the leader's `clean_lap_s` rescaled as `lap_time_scale_s = clean_lap_s * m_run / m_last`; `clean_lap_s` excludes discrete pit/puncture time. Compute `is_lapped = floor(gap_s / lap_time_scale_s) >= 1` at every boundary. The badge is a current time-gap estimate and may clear when SC bunching collapses the gap. That display change is not an overtake/unlapping event: SC locks the relative order of non-stopping cars and never waves lapped cars past.

### M-9 — race fastest lap (confirmed)

`fastestLap_s` / `fastestSlot` consider completed laps whose `lap_flags[lap] == GREEN` and which have no pit-stop record on that lap. The lowest lap time wins; equal times choose the earlier lap, then lower stable slot. This is separate from each car's `best_lap_s` field. The display-only history uses the lap times already recorded by the sim and consumes no random draws.

## Calibration

Green pit loss 23 s is within 18–28 s; SC loss 12 s and VSC 17 s preserve strict ordering. Soft life 20 laps is within 12–25, hard 42 within 30–45. Fuel effect is 0.03 s/kg and burn 1.7 kg/lap. The field's per-car pace spread is 1.1 s; qualifying adds car-specific offsets for a seeded pole-to-P12 spread targeted between 0.8 and 2.5 s. Neutralisation probabilities are game-calibration values, not claims of real event rates. The 50-lap race at 90 s/lap simulates roughly 75 minutes; presentation may accelerate time.

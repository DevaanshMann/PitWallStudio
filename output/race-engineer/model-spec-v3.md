<!-- Task: tasks/in-progress/09-race-engineer-revise-v3.md | Inputs: tasks/00-brief.md, roles/race-engineer.md, reviews/08-review-race-engineer-v2.md, reviews/08-review-game-designer-v2.md, output/game-designer/design-doc-v2.md, output/race-engineer/model-spec-v2.md, output/race-engineer/params-v2.json, output/race-engineer/worked-example-v2.md -->
# Pit Wall race simulation model — v3

**Fixed: RE-v2#1** — a self-contained executable lap-by-lap example and required per-lap columns are in `worked-example-v3.md` and `worked_example_v3.py`. **Fixed: RE-v2#2, GD-v2#1** — one-compound outcomes now run to completion and classification is defined in “Compound rule and classification.”

**Params unchanged: use `params-v2.json`.** This revision changes no runtime values or keys.

## Lap time

For car slot `i` and completed racing lap `n`:

`lap_s = (base_lap_s + compound_offset_s + tyre_deg_s(age) + fuel_kg * fuel_effect_s_per_kg + car_pace_offset_s + traffic_penalty_s + noise_s) * sc_multiplier + pit_loss_s_if_pitting`

For slots 1–5, `car_pace_offset_s` is the slot's fixed value in `car_pace_offset_s_by_slot` plus the selected difficulty's `difficulty_rival_pace_delta_s`. Slot 0 is the player and receives no rival difficulty delta. `noise_s` is a fresh uniform random draw in `[-lap_noise_range_s, +lap_noise_range_s]`. The safety-car multiplier applies to pre-stop lap time; pit loss is added afterward.

For compound `c`, tyre age starts at one on the first lap after a stop:

`tyre_deg_s(age) = wear_s_per_age_lap[c] * max(age - 1, 0) + cliff_extra_s_per_lap_squared[c] * max(age - cliff_lap[c], 0)^2`

Wear accumulates within a stint and resets to age one after a stop. Nominal stint life is guidance, not forced retirement; beyond the cliff, degradation accelerates. At the start of lap `n`, fuel is `max(0, fuel_start_kg - (n - 1) * fuel_burn_kg_per_lap)`. Fuel burns at the fixed rate and stops do not refuel. A stop is booked at the lap boundary: its loss is charged on the in-lap and new tyres begin the next lap.

## Pace and starting grid

Car slots are stable identities, independent of race order: slot 0 is the player; slots 1–5, in order, are Vireo Motorsport, Kestrel GP, Ardent Racing, Corvid Engineering and Talon Works. The corresponding entries in `car_pace_offset_s_by_slot` are deterministic baseline pace offsets. A positive pace offset is slower; a negative value is faster. Difficulty adds only its listed delta to rival slots, so EASY makes rivals slower, NORMAL leaves their assigned pace unchanged, and HARD makes them faster. No additional random car pace assignment is used.

`player_grid_slot_index_by_difficulty` selects the player's zero-based starting position in the six-car grid: 3 means P4 for EASY and NORMAL; 5 means P6 for HARD. Sort the five rivals by effective pace offset (fastest first; ties by slot number), then insert the player at the configured zero-based position, preserving the rivals' relative order. At lap 0 assign each car a starting elapsed-time offset equal to its zero-based grid position multiplied by `grid_gap_s_per_slot`. This initializes cumulative time and gaps; thereafter order is recalculated from cumulative elapsed time after each lap. Slot identity remains unchanged when order changes.

The field has no separate overtake mechanic. A car receives `traffic_penalty_s_per_lap` if its cumulative-time gap to the immediately preceding car in the current order is less than `traffic_gap_s`. The threshold is seconds of race-time gap, not laps.

## Safety cars

At each lap boundary when an SC is not active, trigger it if a uniform random draw is below `sc_trigger_prob_per_lap`. The trigger begins `sc_duration_laps` consecutive SC laps, including the coming lap. Multiply pre-stop lap time by `sc_lap_multiplier` on each SC lap. A stop during the SC uses `sc_pit_loss_s`; otherwise it uses `pit_loss_s`. Fuel still burns, tyres age, and stops reset tyre age as usual. Trigger chance is a simple per-lap approximation, not a measured real-event incident rate.

## Compounds and classification

Soft is fastest when new and wears fastest; medium balances pace and life; hard is slowest when new and lasts longest. Their nominal life values are 20, 32 and 42 laps, with degradation cliffs at laps 15, 25 and 36. Each has a distinct pace offset, wear rate and accelerating cliff coefficient in `params-v2.json`.

The race always runs to `race_laps`; the simulator does not reject the player's race or pit choices for using fewer than two compounds. Track the set of distinct dry compounds used by each car. If the player finishes having used fewer than two, classify the player behind all other classified cars (last place), as specified in design doc §7. The five AI rivals always obey the two-compound requirement: their planned strategies include at least two dry compounds, and the AI strategy guard must select a different compound before the finish if its plan would otherwise violate the requirement. This supports the game's legal-classification rule while preserving the player's ability to make a one-compound run and receive the defined result.

## Calibration and provenance

The model keeps pit loss at 23 s (inside 18–28 s), soft stint life at 20 laps (inside 12–25), hard life at 42 laps (inside 30–45), fuel effect at 0.03 s/kg, and fuel burn at 1.7 kg/lap. These are fictional compact-circuit calibration values, not measurements from a particular real event. The 50-lap race and 90-second reference pace imply about 75 minutes of simulated racing; display speed can be accelerated to fit 2–5 real minutes.

Every runtime numeric input is in `params-v2.json`; `_meta` is descriptive provenance and must be ignored by the simulator. Parameter names include units, with `race_laps` and `*_slot_index*` indicating counts/indices. `worked_example_v3.py` loads only `params-v2.json` and deterministically emits the per-lap accounting used in `worked-example-v3.md` (SC, traffic and noise disabled for that comparison). The v1 and v2 files remain unchanged.

<!-- Task: tasks/in-progress/01-race-engineer-model-spec.md | Inputs: tasks/00-brief.md, roles/race-engineer.md, AGENTS.md -->
# Pit Wall race simulation model

## Lap time

For each car and completed racing lap `n`, calculate:

`lap_s = (base_lap_s + compound_offset_s + tyre_deg_s(age) + fuel_kg * fuel_effect_s_per_kg + car_pace_offset_s + traffic_penalty_s + noise_s) * sc_multiplier + pit_loss_s_if_pitting`

`base_lap_s` is the circuit reference pace. Compound offsets make soft fastest and hard slowest when new. Tyre age is one on the first lap of a stint. For compound `c`:

`tyre_deg_s(age) = wear_s_per_age_lap[c] * max(age - 1, 0) + cliff_extra_s_per_lap_squared[c] * max(age - cliff_lap[c], 0)^2`

This makes degradation increase gradually, then accelerate after the listed cliff lap. Wear accumulates over the stint and resets to age one after a pit stop. Nominal stint life is a guidance value, not a forced retirement; running beyond it incurs the cliff penalty.

Fuel at the start of lap `n` is `max(0, fuel_start_kg - (n - 1) * fuel_burn_kg_per_lap)`. Burn is constant and the fuel effect is linear. Pit stops do not add fuel. A car stops at its chosen end-of-lap decision point; pit loss is added to that lap, the new tyre starts on the following lap.

## Traffic, order and rivals

Each car's base pace offset is assigned once at race start within ±`car_pace_offset_range_s` of zero. Add independent uniform noise within ±`lap_noise_range_s` each lap. These bounded variations prevent ties while keeping the player's strategy as the main source of pace differences. Sort the running field by cumulative elapsed time after each lap; lowest time is first. Cars do not overtake through a separate pass mechanic. If a car is within `traffic_gap_laps` of the car immediately ahead in the current order, add `traffic_penalty_s_per_lap` for that lap. This simple gap rule represents lost time following another car and is straightforward to implement in JS. Re-evaluate order after lap times and stops.

## Safety cars

At the end of each lap not already under a safety car, draw a uniform random number; trigger when it is below `sc_trigger_prob_per_lap`. A trigger starts `sc_duration_laps` consecutive laps, including the trigger lap. On those laps multiply the pre-stop lap time by `sc_lap_multiplier`. A pit on an SC lap uses `sc_pit_loss_s`; otherwise it uses `pit_loss_s`. The lap is still simulated, fuel still burns, tyres still age, and a stop still resets tyre age. The independent per-lap trigger chance is a deliberately simple approximation, not a claim about real incident frequency.

## Compound design and realism checks

The parameter table has three dry choices: soft is quickest but wears fastest, medium balances pace and life, and hard is slower but lasts longest. The cliff begins after 15/25/36 laps respectively; nominal lives are 20/32/42 laps. Pit loss is 23 s, within the 18–28 s race-engineering range; fuel effect is 0.03 s/kg and burn is 1.7 kg/lap, within the requested approximate ranges. These ranges are model calibration targets for a compact fictional circuit, not measurements from one real event.

Every car must use at least two different dry compounds during the race, following the standard F1 dry-race tyre requirement. This makes the rule part of strategy validation; invalid plans must be rejected before the start. The safety-car pit loss is reduced to 12 s.

The 50-lap length and illustrative 90-second base pace imply roughly 75 minutes of simulated race time. The Game Designer should run the simulation at an accelerated display speed (for example, 20–40 simulated seconds per real second) so a full race fits the brief's 2–5 real minutes. Simulation updates should remain lap based even if animation is faster.

## Parameter source

All numeric inputs, units, compound parameters, and safety-car settings are in `params.json`. Names carry units (`_s`, `_kg`, `_laps`, `_prob`, `_multiplier`, `_range`) so the Developer can use the JSON directly. No other tunable numeric model parameter is introduced here.

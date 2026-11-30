<!-- Task: tasks/in-progress/13-race-engineer-track-mapping.md | Inputs: tasks/00b-brief-broadcast-upgrade.md, output/race-engineer/model-spec-v3.md, output/race-engineer/params-v2.json, output/developer/sim.js -->
# Track position mapping for the broadcast map

**No change to model v3 or params-v2.json.** This is a display-only interpolation of the existing lap simulation. It neither feeds positions back into the sim nor changes lap times, order, pit decisions, or classification. No `display-params.json` is needed; the only display geometry values below are named inputs owned by the Game Designer.

## Inputs from the sim and map design

For each car, use its stable `slot`, cumulative elapsed time `cum` in seconds, latest completed lap time `lastLap` in seconds, completed pit marker `pitThisLap`/`pitLaps`, and the race lap/order. Use `boxCall` to anticipate a stop on the lap currently being animated. Use `isScLap(race, n)`, `scStart`, and `scEnd` for safety-car state. These values are exposed by `output/developer/sim.js`.

The Game Designer supplies the circuit path as a closed normalized path and the named fractions `pitEntryFraction` and `pitExitFraction` in `[0,1)`, measured from the start/finish line in the direction of travel. The pit lane is a separate path joining those two points. Map the player and rivals to their existing team colors; emphasize slot 0 with a larger outline. No track distances or geometry constants are introduced here.

## Normalized lap progress

Let `alpha ∈ [0,1)` be the shared display interpolation for the current simulated lap: 0 at its start/finish crossing and approaching 1 at the next crossing. It is a render clock only. Let `L_map` be the leader's latest simulated lap time, in seconds, minus the pit loss if that latest lap included a stop. This retains the simulated safety-car slowdown while excluding the discrete stop penalty from the circuit's time-per-lap scale. At lap 0, before any `lastLap` exists, use `base_lap_s`. Let `C_lead` be the leader's cumulative elapsed time, and `C_i` the car's cumulative time. Then:

`gap_i_s = max(0, C_i - C_lead)`

`p_i = frac(alpha - gap_i_s / L_map)`

where `frac(x) = x - floor(x)`. Thus `p_i ∈ [0,1)`, with 0 at the start/finish line and increasing in the direction of travel. For two cars with time gap `g_s`, their normalized separation is `g_s / L_map` of a lap (modulo one lap), exactly under this shared time scale. The calculation reads cumulative time and the sim's lap time; it does not invent or randomize dot spacing. At a lap boundary, retain `alpha` continuously as it resets from just below 1 to 0 while the sim's cumulative values advance.

Cars with a multi-lap time deficit use the same wrapped position. Also calculate `laps_behind_i = floor(gap_i_s / L_map)` and show `+N LAPS` when this is positive; the remainder is the within-lap gap. Never display a lapped car as leading merely because its wrapped dot is visually ahead. The current model can create such deficits (for example, a car left on a compound far beyond its cliff), so the lap badge is required rather than assuming lapping is impossible.

## Pit lane and stop delay

On a lap for which a car has a pending `boxCall` (or, after the step, `pitThisLap`/that lap in `pitLaps`), route its dot from the circuit onto the designer's pit-lane path at `pitEntryFraction` and back to the circuit at `pitExitFraction`. Spread the sim's actual stop loss `P_s` across the pit-lane traversal: at normalized lane progress `r ∈ [0,1]`, apply display delay `delay_s = r * P_s`, where `P_s` is `pit_loss_s` or `sc_pit_loss_s` according to the sim's SC state. The pit-lane interpolation uses the existing lap's `alpha`; it does not add another delay to `cum`.

Equivalently, compare the in-lap dot to its no-stop position and progressively subtract `delay_s / L_map` from its normalized progress while it traverses the lane. At exit the full `P_s / L_map` offset is visible. Once the sim step records the pit lap, `cum` already includes the full pit loss; use the updated cumulative gap for subsequent positions and clear the transient lane-delay interpolation. This transition rule prevents double-counting and makes the rejoin gap equal the sim's recorded loss. Pit lane geometry and entry/exit fractions remain Designer inputs.

## Safety car

When `isScLap(race, n)` is true, display the SC marker co-located with the leader's mapped position (`p_sc = p_leader`) and label it as a status marker. This says the SC is deployed without claiming an unsimulated physical headway. Use the same cumulative-time gap formula and `L_map` for every car under SC. The model's slowed lap times, pit losses, and resulting `cum` values produce any compression visible on the map; do not apply a separate visual compression multiplier or invented SC gap.

## Broadcast values derived from sim state

- **Interval to car ahead:** in current `race.order`, for car at index `j > 0`, `interval_s = cum[slot_j] - cum[slot_(j-1)]`. The leader displays `—`. For a multi-lap deficit, display the lap count and time remainder from `gap_s = cum_i - cum_lead` and `L_map`.
- **Gap to leader:** `gap_s = max(0, cum_i - cum_lead)`; display as seconds unless `floor(gap_s/L_map) > 0`, then show the lap deficit and remainder. These are the sim's cumulative times, not map estimates.
- **Fastest lap:** `fastestLap_s = min(lapTimes_s)` over completed lap times from all cars; `fastestSlot` is the car owning that minimum. The current sim keeps only `lastLap` and `prevLap`, so the Developer must retain each completed `lastLap` in a display-only history array (append the value already computed in `stepLap`). This exposes existing output and does not affect sim state or random draws. If all cars have zero completed laps, show `—`.
- **SC in this lap:** for displayed lap number `n`, `sc_in_this_lap = isScLap(race, n) && n === race.scEnd`. For the upcoming lap immediately after a trigger, use `n = race.lap + 1`; it is the final SC lap exactly when that expression is true. This corresponds to the model's `scEnd` and emits the “in this lap” event only on the last SC lap.

## Worked example: seed 20261130, NORMAL, lap 5

Reproduction inputs: `params-v2.json`, start compound medium, seed `20261130`, SC enabled, traffic enabled, noise enabled, and five calls to `stepLap` in `sim.js`. No SC or pit stop has occurred by lap 5. The simulated leader is Vireo (slot 1), with `lastLap = L_map = 92.025258 s` and `cum = C_lead = 458.908158 s`. Set the render-only interpolation to `alpha = 0.400000`. For every car compute `p = frac(0.4 - (cum - 458.908158)/92.025258)`.

| Order | Car (slot) | Cumulative time (s) | Gap to leader (s) | Mapped lap fraction `p` |
|---:|---|---:|---:|---:|
| 1 | Vireo (1) | 458.908158 | 0.000000 | 0.400000 |
| 2 | Talon (5) | 461.164473 | 2.256315 | 0.375482 |
| 3 | Ardent (3) | 462.767424 | 3.859266 | 0.358063 |
| 4 | Halcyon / player (0) | 469.424804 | 10.516646 | 0.285720 |
| 5 | Kestrel (2) | 472.198522 | 13.290364 | 0.255579 |
| 6 | Corvid (4) | 475.284800 | 16.376642 | 0.222042 |

The lap-fraction difference from Vireo to each car equals its gap divided by `92.025258`, modulo one, before rounding. `alpha` is chosen solely to demonstrate smooth within-lap placement; it does not alter any sim value.

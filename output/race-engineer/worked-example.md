<!-- Task: tasks/in-progress/01-race-engineer-model-spec.md | Inputs: tasks/00-brief.md, roles/race-engineer.md, output/race-engineer/params.json, output/race-engineer/model-spec.md -->
# Worked strategy comparison

All strategies cover 50 laps with no safety car and no traffic, noise, or rival pace offset, so the comparison isolates tyre and pit strategy. Fuel starts at 100 kg and burns 1.7 kg at each lap start. The first lap of each stint has tyre age 1. The common fuel contribution is 75.000 s and the common base contribution is 4,500 s. Each strategy uses at least two dry compounds.

| Strategy (laps per stint) | Compound + tyre degradation (s) | Pit loss (s) | Fuel (s) | Total (s) |
|---|---:|---:|---:|---:|
| M→H (25, 25) | 51.925 | 23 | 75.000 | **4,649.9** |
| S→M→S (17, 16, 17) | 11.475 | 46 | 75.000 | **4,632.5** |
| S→H→S (15, 20, 15) | 23.595 | 46 | 75.000 | **4,644.6** |

Here “compound + tyre degradation” is the sum of each lap's compound pace offset and age degradation. Totals are rounded to 0.1 s; calculations use full precision. The best/worst spread is 17.5 s.

Reproduction pseudocode (loop through stints in order; `n` is the 1-based race lap):

```text
total = 50 * base_lap_s + (number_of_stops * pit_loss_s)
for each stint (compound, stint_laps):
  for age from 1 through stint_laps:
    n += 1
    fuel = max(0, fuel_start_kg - (n - 1) * fuel_burn_kg_per_lap)
    deg = wear_s_per_age_lap * max(age - 1, 0)
          + cliff_extra_s_per_lap_squared * max(age - cliff_lap, 0)^2
    total += compound.pace_offset_s + deg + fuel * fuel_effect_s_per_kg
```

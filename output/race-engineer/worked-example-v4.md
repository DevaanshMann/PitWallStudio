<!-- Task: tasks/in-progress/20-race-engineer-model-v4.md | Inputs: tasks/00c-brief-race-weekend.md, output/race-engineer/model-spec-v3.md, output/race-engineer/params-v3.json, output/race-engineer/worked-example-v3.md, output/race-engineer/track-mapping.md, roles/race-engineer.md -->
# Worked examples — v4

Reproduce all examples and the full 150-row lap accounting with:

```sh
python3 output/race-engineer/worked_example_v4.py
```

The script reads only `params-v3.json`. For strategy totals, it runs the player at the shared 6.0 s P5 initial grid offset, NORMAL pace, seeded lap noise, and incidents/traffic off. Pit loss is charged once on the in-lap. In this same-seed comparison, the best/worst reasonable strategy spread is 27.1 s, inside the 5–30 s target.

## Qualifying — seed 20261203

The script produces this seeded order and spread:

| Grid | Slot | Qualifying lap (s) |
|---:|---:|---:|
| 1 | 0 | 89.546 |
| 2 | 1 | 89.645 |
| 3 | 2 | 89.861 |
| 4 | 3 | 90.073 |
| 5 | 4 | 90.250 |
| 6 | 5 (player) | 90.548 |
| 7 | 6 | 90.656 |
| 8 | 7 | 90.851 |
| 9 | 8 | 91.104 |
| 10 | 9 | 91.349 |
| 11 | 10 | 91.523 |
| 12 | 11 | 91.722 |

Pole-to-P12 spread: **2.176 s**.

## Strategy planner — seed 20261203

Each row lists compounds, stop count, pit-lap window(s), predicted total, and delta from fastest. All six candidates use the same seeded player pace and full 50 laps.

| Strategy | Stops | Pit-lap window(s) | Predicted race time (s) | Delta (s) |
|---|---:|---|---:|---:|
| S→M→S | 2 | 16–18, 32–34 | 4,637.4 | 0.0 |
| S→H→S | 2 | 14–16, 34–36 | 4,649.5 | +12.1 |
| M→H | 1 | 24–26 | 4,654.8 | +17.4 |
| S→M→H | 2 | 14–16, 34–36 | 4,656.3 | +18.9 |
| M→S→H | 2 | 19–21, 34–36 | 4,656.3 | +18.9 |
| H→M→S | 2 | 24–26, 39–41 | 4,664.4 | +27.1 |

These time windows are planner tolerance windows around the nominal pit boundaries. The full race accounting for the role-standard M→H, S→M→S and S→H→S plans is printed by the script for every lap (compound, tyre age, fuel, degradation, pit loss, lap time and cumulative time). The three totals are **4,654.8 s**, **4,637.4 s**, and **4,649.5 s**, respectively; S→M→S leads M→H by 17.4 s.

## Neutralisation examples

- **SC bunching:** immediately before lap 21, P1 has a 20.8 s lead over P2 (P3 is 27.1 s back). Lap 21 is SC lap 1; the correction preserves the order and changes the intervals to 0.75 s, producing cumulative gaps 0.00/0.75/1.50 s. Lap 22, SC lap 2, retains 0.75 s intervals at restart. No positions change and any lapped cars retain their existing order.
- **VSC freeze:** with pre-VSC cumulative times P1/P2/P3 = 0/4.0/10.0 s and leader VSC increment 99.0 s, the model assigns 99.0 s increments to each non-pitting car. Resulting cumulative times are 99.0/103.0/109.0 s; intervals remain 4.0/6.0 s (0.0 s change). A pitting car instead incurs its 17 s VSC pit loss and is reinserted by its new cumulative time.

## Rejoin preview

Current order P1–P12 has cumulative times 0, 8, 16, …, 88 s; player is P7 at 48 s. The projected time is current time plus current-flag loss, then rank among the other 11 active cars:

| Flag | Pit loss (s) | Projected player time (s) | Rejoin |
|---|---:|---:|---:|
| Green | 23 | 71 | P9 |
| SC | 12 | 60 | P8 |
| VSC | 17 | 65 | P9 |

## Engineer suggestion examples

1. Lap 14, green, soft age 14/15 cliff: reaches the `cliff_lap-1` threshold; suggest **Box lap 15 for Medium**.
2. Lap 21, SC, medium age 20/25 cliff, 29 laps remain: passes `ceil(0.4*cliff)=10` and the five-lap guard; suggest **Box lap 22 for Hard** (fastest available compound that covers remaining distance).
3. Lap 8, green, medium age 7/25 cliff: no SC window and below green threshold; suggest **Stay out**.

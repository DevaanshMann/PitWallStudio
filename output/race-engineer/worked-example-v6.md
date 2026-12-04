<!-- Task: tasks/done/37-race-engineer-revise-rejoin-v8.md | Inputs: output/race-engineer/model-spec-v8.md, output/race-engineer/params-v3.json, output/race-engineer/worked-example-v5.md, rejoin-accuracy-v8.md -->
# Worked examples — v6

Reproduce all examples and the full 150-row lap accounting with:

```sh
python3 output/race-engineer/worked_example_v6.py
```

The script reads `params-v3.json` and computes the three suggestion cases from the model rule. All other calculations and outputs carry forward from v4. For strategy totals, it runs the player at the shared 6.0 s P5 initial grid offset, NORMAL pace, seeded lap noise, and incidents/traffic off. Pit loss is charged once on the in-lap. In this same-seed comparison, the best/worst reasonable strategy spread is 27.1 s, inside the 5–30 s target.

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

## Rejoin preview — same-lap VSC wave

Review 24's lap-15 case is reproduced with seed 53, Normal difficulty, Soft start, and the player calling Medium at the lap-14 boundary. VSC is active for lap 15. Seven AI cars already have deterministic lap-15 box calls at the time of the forecast. The model projects each car's lap using known state and zero-mean lap noise, applies the VSC pit loss to every known pitter, and freezes non-pitters to the VSC reference increment. It forecasts **P4**; after stepping the seeded race with the player's stop, the player is **P4** on lap 16. The generated replay line and 1,000-seed accuracy breakdown are in `rejoin-accuracy-v8.md`.

## Engineer suggestion examples

The rule defines `laps_after_stop = race_laps - target_lap`; a different compound covers the remaining race only when its `cliff_lap >= laps_after_stop`. It uses the cliff, not `stint_life_laps`. Case A therefore selects Hard: a lap-15 stop leaves 35 laps, greater than Medium's 25-lap cliff and within Hard's 36-lap cliff.

The v5 script computes and prints all three outputs:

```text
Case A: lap=14 flag=GREEN tyre=soft age=14; after-stop laps=35; covering=hard; Box lap 15 for hard (CLIFF_WINDOW)
Case B: lap=21 flag=SC tyre=medium age=20; after-stop laps=28; covering=hard; Box lap 22 for hard (SC_WINDOW)
Case C: lap=8 flag=GREEN tyre=medium age=7; after-stop laps=41; covering=none; Stay out (BELOW_THRESHOLD)
```

The strategy totals, qualifying spread, planner predictions, SC/VSC illustrations, and suggestion cases are unchanged from v5. The rejoin section is replaced with the same-lap VSC wave projection; the v7 current-gap preview did not account for the seven known AI stops.

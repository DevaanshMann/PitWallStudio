<!-- Task: tasks/in-progress/06-race-engineer-revise-v2.md | Inputs: tasks/00-brief.md, roles/race-engineer.md, output/race-engineer/params-v2.json, output/race-engineer/model-spec-v2.md -->
# Worked strategy comparison — v2

All three strategies are the player in slot 0 on NORMAL difficulty and P4 grid position (zero-based index 3). Safety car, traffic, and random lap noise are disabled to isolate strategy. The player has pace offset 0.0 s; the grid contributes a shared initial +4.5 s (`3 × 1.5`). Fuel starts at 100 kg and burns 1.7 kg at each lap start. The base contribution is 4,500 s and fuel contributes 75.000 s in each strategy.

| Strategy (laps per stint) | Compound + tyre degradation (s) | Pit loss (s) | Fuel (s) | Grid start gap (s) | Total (s) |
|---|---:|---:|---:|---:|---:|
| M→H (25, 25) | 51.925 | 23 | 75.000 | 4.500 | **4,654.4** |
| S→M→S (17, 16, 17) | 11.475 | 46 | 75.000 | 4.500 | **4,637.0** |
| S→H→S (15, 20, 15) | 23.595 | 46 | 75.000 | 4.500 | **4,649.1** |

Totals round to 0.1 s. The best/worst spread is 17.5 s. Car pace and grid offset are identical across these three player strategies, so adding the v2 inputs shifts all three totals equally and preserves the strategy spread.

Reproduction uses the v1 worked-example per-lap pseudocode and the v2 keys. Initialize `total` to `50 * base_lap_s + stops * pit_loss_s + player_grid_slot_index * grid_gap_s_per_slot`, then add each lap's compound offset, tyre degradation and fuel effect. For this example `player_grid_slot_index` is 3, and slot 0's car pace offset is zero.

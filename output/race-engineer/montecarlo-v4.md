<!-- Task: tasks/in-progress/20-race-engineer-model-v4.md | Inputs: tasks/00c-brief-race-weekend.md, output/race-engineer/model-spec-v4.md, output/race-engineer/params-v3.json, output/race-engineer/worked-example-v4.md -->
# Monte Carlo and strategy audit — v4

Reproduce with:

```sh
python3 output/race-engineer/montecarlo_v4.py
```

The script uses seeds 1–5000, Normal difficulty, 12 active AI entries, the fixed six strategy candidates in `model-spec-v4.md`, the model's seeded qualifying grid, tyre degradation, fuel, flag multipliers, pit losses, lap noise, DNF and puncture rules. Mechanical DNF and puncture rolls occur only while a car remains active. SC/VSC duration is drawn inclusively from the configured min/max; a new neutralisation starts on the lap after its event roll. Strategy selection is uniform across the six feasible candidates per AI car. For the strategy-winner tally, race timing includes the exact green lap costs, qualifying grid gaps, seeded lap noise, flag multipliers, flag-specific pit loss, puncture time loss and DNF retirement; this isolates strategy choices and does not model traffic or use a full overtaking simulation.

## Results

| Measurement, 5,000 races | Result | Sanity check |
|---|---:|---|
| Races with ≥1 SC | 66.820% | A neutralisation in roughly two-thirds of these deliberately incident-active 50-lap races is plausible; it remains below the 70% ceiling. |
| Races with ≥1 VSC | 93.420% | The more common VSC rule plus crash/debris events assigned to VSC make a VSC in most long races plausible. |
| Mean DNFs per race | 0.405 | The low per-car-lap mechanical rate yields occasional retirements rather than routine multi-car attrition. |
| Mean punctures per race | 0.056 | The cliff-gated rate stays low because candidate strategies generally pit near stint life instead of running every tyre far beyond its cliff. |
| P1-at-SC-deployment cases where P1 loses the lead | 0.158% (8 / 5,067) | This is intentionally a conservative estimate: the compact model has no position-pass mechanic, so loss requires the fastest challenger to erase the 0.75 s restart interval through the next three laps of seeded pace noise. |

The strategy fastest frequencies were S→M→S 43.2%, S→H→S 19.5%, M→H 10.9%, S→M→H 11.3%, M→S→H 11.9%, and H→M→S 3.3%. S→M→S is the most frequent single winner at **43.2%**, below the 70% cap. Its edge is not overwhelming because the field's fixed pace and qualifying gaps are larger than most strategy deltas; all cars still run feasible, different AI strategy choices.

These are game-model calibration results, not measured real-world F1 incident frequencies. The script is the source of truth for the reported seeded sample.

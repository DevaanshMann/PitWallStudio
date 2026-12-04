# Review 38 — race-engineer v5

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/37-race-engineer-revise-rejoin-v8.md`  
**Inputs:** `output/race-engineer/model-spec-v7.md`, `output/race-engineer/model-spec-v8.md`, `worked-example-v6.md`, `worked_example_v6.py`, `rejoin-accuracy-v8.md`, `rejoin_accuracy_v8.js`, `params-v3.json`, `output/developer/sim.js`, and `reviews/24-review-developer-v1.md`.

## Verdict

**APPROVED**

V8 includes same-lap AI stops in the rejoin forecast, uses only state and calls known at the decision boundary, and meets the accuracy target for all three flags. The accuracy script's use of the developer simulator for the actual outcome is acceptable: the script computes its own forecast and obtains actual positions by stepping the race engine, without calling the engine's old rejoin preview.

## Checklist

| Task 37 criterion | Result | Evidence |
|---|---|---|
| Exact `rejoinPreview` signature; only decision-time inputs; no future random draws | PASS | V8 specifies `rejoinPreview(race_state, params)` at the lap boundary after next-lap flag and AI `box_call` values are materialized. It uses the current active order, cumulative times, tyre/fuel/pace/traffic state, flag, and known calls; sets lap noise to 0 and assumes no future incident. Internal `pace_offset_s` and `box_call` are added to the state contract. The forecast function in `rejoin_accuracy_v8.js` contains no RNG access or future draw read. |
| ≥1,000 seeded races; split accuracy by GREEN / SC / VSC; at least 95% within one place | PASS | Re-ran `node output/race-engineer/rejoin_accuracy_v8.js`, exit 0. It evaluated 47,912 candidate stops across seeds 0–999; within one place was 99.91% GREEN, 100.00% SC, and 99.91% VSC. Full output is below. |
| Worked example includes VSC same-lap pit wave with forecast and actual | PASS | Recomputed seed 53 at the lap-14 boundary for lap 15 under VSC. Seven AI calls are known. The player’s projected cumulative time ranks P4; stepping the seeded race with the player's Medium stop also gives P4. Hand calculation is below. |
| No-override worked-example and Monte Carlo figures unchanged; scripts rerun | PASS | `python3 output/race-engineer/worked_example_v6.py` exited 0 and retains the qualifying/planner/strategy totals and neutralisation examples. `python3 output/race-engineer/montecarlo_v4.py` exited 0 and reports the same 5,000-race figures as v7. No model parameters changed; no `params-v4.json` is warranted. |
| No unrelated model changes | PASS | `diff -u model-spec-v7.md model-spec-v8.md` shows the v8 header/reproduction note, the rejoin function's formula/signature, and the state/interface fields required to provide its inputs. Physics, timing, parameter values, incident draws, AI strategy rules, and other interface behavior are unchanged. Detailed diff summary is below. |

## Accuracy output

```text
$ node output/race-engineer/rejoin_accuracy_v8.js  # exit 0
Candidate stops: player hypothetically boxes on every active lap boundary before the final lap; seeds 0–999, Normal, Soft start.
GREEN: n=38940 actual_stops=38940 exact=38088/38940 (97.81%) within_1=38905/38940 (99.91%)
SC: n=3262 actual_stops=3262 exact=3208/3262 (98.34%) within_1=3262/3262 (100.00%)
VSC: n=5710 actual_stops=5710 exact=5534/5710 (96.92%) within_1=5705/5710 (99.91%)
Review case seed=53 lap=15 flag=VSC: known AI box calls=7; predicted=P4; actual=P4
```

The target applies to `within_1`, and each flag clears it. The report names the expected residual sources: lap noise, random punctures/retirements, and resulting state changes unknown at forecast time.

### Is the “actual” oracle acceptable?

Yes, with a bounded interpretation. `rejoin_accuracy_v8.js` defines `rejoinPreviewV8` itself; it does not call a developer rejoin-preview function. It branches a copy of each boundary state, calls `Sim.setPlayerBox` and `Sim.stepRaceLap`, then reads the player’s rank from the resulting `active_order`. `stepRaceLap` supplies the race outcome, including seeded lap noise, stops, flags, and incidents. That is the relevant actual implementation for the game's race model and is separate from the preview calculation.

The script does reuse the developer simulator's deterministic helper functions (`fuelAtLap`, `tyreDegradation`, and `pitLossForFlag`) in its forecast. This shares primitive calculations, but not the preview ranking/projection or the actual race step. Those helpers are part of the already-approved model implementation; the forecast still independently applies the next-lap projection and queue rules. This is adequate for the requested accuracy comparison, though the report should not be described as a second independent implementation of the entire simulation.

## Worked-example pit-wave recomputation

At the lap-14 boundary, seed 53 has `flag_state = VSC`, `fuel = 76.2 kg`, and `vsc_lap_multiplier = 1.1`. The player is slot 5 at `cum_s = 1302.044`; its old Soft set serves the in-lap. There are seven already-known AI box calls: slots 1, 0, 2, 4, 7, 8 and 11.

For the player, the formula gives `green_lap_s = 92.536`, so its projected cumulative time when boxing is:

```text
1302.044 + (92.536 × 1.1) + 17.0 = 1420.833 s
```

The first non-pitter in lap-start order is slot 3. Its known-state green lap is 93.136 s, including its 0.35 s traffic penalty. Its VSC increment is `93.136 × 1.1 = 102.4496 s`; each non-pitter receives that increment. The projected order, sorted by projected cumulative time, is:

```text
P1 slot 1  1407.366 s   P2 slot 0  1413.351 s   P3 slot 2  1419.282 s
P4 slot 5  1420.833 s   P5 slot 3  1422.155 s   P6 slot 6  1423.693 s
P7 slot 4  1425.856 s   P8 slot 7  1426.985 s   P9 slot 9  1430.602 s
P10 slot 8 1438.363 s   P11 slot 10 1440.984 s   P12 slot 11 1449.146 s
```

Thus the preview is P4. The seeded `stepRaceLap` branch with the player's Medium box also ranks slot 5 P4 on lap 16. This reproduces the lap-15 issue from review 24 and its resolution.

## V7 → v8 diff summary

`diff -u output/race-engineer/model-spec-v7.md output/race-engineer/model-spec-v8.md` shows these related changes:

- Header and reproduction section identify the review-24 fix, add the same-lap VSC case and accuracy results, and state that params and other model figures are unchanged.
- The old `rejoinPreview(cum_s_by_slot, active_order, player_slot, flag_state, params)` current-gap rank is replaced with a one-lap projection that includes known AI stops and the GREEN/VSC/SC queue rules.
- The exact function signature and result fields are updated. `race_state` now exposes `player_slot`, next-lap `flag_state`, and `cars`; per-car state includes the internal `pace_offset_s` and `box_call` inputs needed by the formula.
- No other physics, stochastic, parameter, or strategy rule changes appear in the diff. The worked-example-v6 changes are limited to replacing the old rejoin example with the same-lap VSC case; its prior numerical examples remain unchanged.

## Other reproduction outputs

```text
$ python3 output/race-engineer/worked_example_v6.py  # exit 0
Qualifying spread: 2.176 s
Planner totals: M→H 4654.8 s; S→M→S 4637.4 s; S→H→S 4649.5 s
Planner spread: 27.1 s
SC and VSC examples and suggestion cases A/B/C reproduce the v5 outputs.
Rejoin case: see hand recomputation above and rejoin-accuracy-v8.md.

$ python3 output/race-engineer/montecarlo_v4.py  # exit 0
races 1..5000; Normal; 12 AI cars; 50 laps
SC 66.820%; VSC 93.420%; mean DNFs 0.405/race; mean punctures 0.056/race
P1-at-deployment lead loss 0.158% (8/5067)
Strategy frequencies: 43.2%, 19.5%, 10.9%, 11.3%, 11.9%, 3.3%
```

## Fixes

None.

# Task 20 — race-engineer: Model v4 (SC bunching, VSC, incidents, 12-car field)

**Owner:** race-engineer
**Created by:** Producer
**Depends on:** none (the approved model v3 + `params-v2.json` is the base). It runs in parallel with 21.

## Goal
Extend the simulation model so that safety cars bunch the field, VSCs freeze it, and
incidents (crashes, debris, mechanical DNFs, punctures) cause them, across a 12-car field.
Also specify every sim-derived number the new screens show: qualifying times, briefing
values, the strategy planner, the rejoin preview and the live engineer suggestion.

## Inputs
- `tasks/00c-brief-race-weekend.md`: request items 1–6 and 9, and assumptions 1–4 and 6
- `output/race-engineer/model-spec-v3.md`, `params-v2.json`, `worked-example-v3.md`: the approved base.
  Do not edit them; write new versions.
- `output/race-engineer/track-mapping.md`: the approved mapping, which needs a v2 for bunching and VSC
- `output/developer/sim.js` (read only): what the current sim exposes
- `roles/race-engineer.md`: realistic ranges and the quality bar

## Expected output
- `output/race-engineer/model-spec-v4.md`
- `output/race-engineer/params-v3.json`
- `output/race-engineer/worked-example-v4.md` + the script that produces it (e.g. `worked_example_v4.py`)
- `output/race-engineer/track-mapping-v2.md`
- `output/race-engineer/montecarlo-v4.md`: the incident and strategy statistics below, plus the script

## Acceptance criteria
- [x] The header cites this task and its inputs. v3 files, `params-v2.json` and `track-mapping.md` are unchanged.
- [x] **Field:** 12 cars, 6 teams × 2. Every per-car number (pace offset, grid/qualifying basis,
      reliability if used) is a 12-entry array in `params-v3.json`. The player car's slot per difficulty is defined.
- [x] **Qualifying:** a formula gives each car's qualifying lap time (seeded). The grid is the
      qualifying order. Pole-to-P12 spread is stated and lies in 0.8–2.5 s.
- [x] **SC bunching:** an explicit per-lap rule. Under SC, within ≤ 2 SC laps every interval to the car
      ahead is 0.5–1.0 s. No position changes under SC, and lapped cars keep their order (assumption 3).
      The worked example includes a lap-by-lap case where a **≥ 20 s lead** becomes **≤ 1.0 s** by the
      restart lap.
- [x] **VSC:** a separate state with its own lap-time multiplier or delta, and gaps frozen (every
      interval changes by ≤ 0.2 s per VSC lap, excluding cars that pit). `vsc_pit_loss_s` is strictly
      between `sc_pit_loss_s` and `pit_loss_s`. Duration rule stated.
- [x] **Incidents:** per-lap probabilities in params for crash/debris (each mapped to SC or VSC with a
      stated split), mechanical DNF per car, and puncture. Puncture probability is a function of tyre
      age past `cliff_lap`. At cliff + 5 laps it must be ≥ 10× the probability before the cliff. A
      puncture's effect (slow lap to the pits, time loss, or DNF) is defined.
- [x] **Monte Carlo (≥ 1000 seeded races, Normal difficulty, AI strategies for all cars):** report the
      share of races with ≥ 1 VSC and with ≥ 1 SC (VSC must be higher; SC in 25–70 % of races), mean
      DNFs per race (0.3–2.0), mean punctures per race, and the share of races where P1 at an SC
      deployment loses the lead. Each figure has a one-line real-F1 sanity justification.
- [x] **Strategy still matters:** in the worked example (incidents off), the best and worst *reasonable*
      strategies of at least 5 differ by 5–30 s, and no single strategy is fastest in more than 70 % of
      the Monte Carlo races.
- [x] **Briefing functions:** formulas for race distance, pit loss (green / SC / VSC), a degradation
      level, an SC risk, and a planner that returns **≥ 5** candidate strategies. Each has compounds,
      stops, pit-lap window (first–last lap), predicted race time and delta to the fastest. The worked
      example prints the planner output for one seed.
- [x] **Rejoin preview:** a formula for "rejoin P__ if you box now" from the current cumulative times
      and the pit loss for the current flag state (green / SC / VSC). The worked example gives one case
      each for green and SC.
- [x] **Engineer suggestion:** a deterministic rule that maps race state → one suggestion
      (compound + target lap, or "stay out"). Inputs, thresholds and tie-breaks are stated, plus
      3 worked cases.
- [x] **Mapping v2:** `track-mapping-v2.md` updates the brief #2 mapping for bunched SC gaps, VSC,
      DNF cars (where they are shown or removed) and the 12-car field. Unchanged sections say "unchanged from v1".
- [x] **Interface list:** one section lists every function, output field and param key the Designer and
      Developer may use, with its exact name. The Designer will cite only these names.
- [x] Every param in the spec appears in `params-v3.json` and vice versa, with units in key names. All
      role-file realistic ranges still hold.

## Status
done (completed 2026-12-03)

## Blockers
none

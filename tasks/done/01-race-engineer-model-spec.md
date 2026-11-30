# Task 01 — race-engineer: Race simulation model spec

**Owner:** race-engineer
**Created by:** Producer
**Depends on:** none

## Goal
Define the lap-by-lap race simulation for Pit Wall. It must cover compounds, tyre
wear and the cliff, fuel load, pit loss, safety cars and rival AI pace spread, so
that strategy choices matter, feel realistic to an F1 fan, and leave no strategy
dominant.

## Inputs
- `tasks/00-brief.md`: the boss's request and the producer's assumptions
- `roles/race-engineer.md`: your outputs and quality bar (realistic ranges)

## Expected output
- `output/race-engineer/model-spec.md`
- `output/race-engineer/params.json`
- `output/race-engineer/worked-example.md`

## Acceptance criteria
- [ ] Each file starts with a header citing this task file and its inputs (AGENTS.md rule 11).
- [ ] `model-spec.md` states one explicit lap-time formula with every term defined
      (base, compound offset, degradation as a function of tyre age, fuel effect,
      pit loss, safety-car effect, per-car pace offset, random noise if any).
- [ ] There are at least 3 compounds (soft, medium, hard) with different pace offsets
      **and** different wear rates. Each one has a cliff lap where degradation accelerates.
- [ ] Values fall inside these ranges and the spec cites them: pit loss 18–28 s;
      soft stint life 12–25 laps; hard 30–45 laps; fuel effect about 0.03 s/kg; fuel
      burn 1.5–1.9 kg/lap.
- [ ] The race length is defined in laps (`race_laps`), and the spec notes that the
      Game Designer can pick a sim speed so the race fits 2–5 real minutes.
- [ ] Safety car: a per-lap trigger probability, a duration in laps, a lap-time
      multiplier or fixed lap time, and a reduced pit loss under SC. All appear in `params.json`.
- [ ] The F1 rule that every car must use at least 2 different dry compounds is either
      specified or explicitly rejected, with a reason.
- [ ] The spec defines how the field is ordered and whether overtaking or traffic is modelled.
      It must be simple enough to implement in plain JS.
- [ ] `params.json` is valid JSON (`python3 -m json.tool` passes), every key carries a
      unit suffix (`_s`, `_kg`, `_laps`, `_prob`, …), and every parameter in the spec
      appears in `params.json` and the other way round.
- [ ] `worked-example.md` compares at least 3 full-race strategies without safety cars
      (e.g. 1-stop M→H, 2-stop S→M→S, 2-stop S→H→S) and gives total race times to 0.1 s.
- [ ] Best and worst of those reasonable strategies differ by **5–30 s**.
- [ ] The worked example is reproducible. Include the lap-by-lap table or the script
      used, so the Developer's `sim.test.mjs` can match it within ±1 s.

## Status
todo (created 2026-11-30)

## Blockers
none

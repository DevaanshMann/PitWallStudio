# Task 13 — race-engineer: Time-to-track-position mapping for the live map

**Owner:** race-engineer
**Created by:** Producer
**Depends on:** none (the approved model v3 is the base)

## Goal
Define exactly how the lap-based sim's outputs place each car, the pit lane and the
safety car on a track map, so that dot spacing reflects real sim gaps. Do not change
any simulation result.

## Inputs
- `tasks/00b-brief-broadcast-upgrade.md`: request and assumptions (sim numbers must not change)
- `output/race-engineer/model-spec-v3.md`, `params-v2.json`: the approved model (do not modify)
- `output/developer/sim.js` (read only): which per-lap data the sim already produces

## Expected output
- `output/race-engineer/track-mapping.md`
- `output/race-engineer/display-params.json`, **only if** you need new display-only numbers.
  `params-v2.json` must stay untouched.

## Acceptance criteria
- [ ] The header cites this task and its inputs. The doc states: "No change to model v3 or params-v2.json."
- [ ] A formula gives each car's lap progress `p ∈ [0,1)` at any real-time moment within a lap,
      using only that car's sim lap time and cumulative time. Two cars with a gap of `g` seconds
      appear `g / lap_time` of a lap apart, within ±2 % of a lap.
- [ ] The formula is defined in terms of a normalised lap fraction (0 = start/finish line). Circuit
      shape and pit-lane entry/exit fractions belong to the Game Designer; refer to them as named inputs.
- [ ] A car on a pit lap: define how `pit_loss_s` (or `sc_pit_loss_s`) is spread across the pit
      lane so that the car visibly drops back by the right gap when it rejoins.
- [ ] Safety car: define where the SC marker sits relative to the leader, and how compressed gaps
      under SC are shown. Under SC, gaps come only from the sim output; nothing is invented.
- [ ] Lapped cars and gaps longer than one lap are handled (state the rule, even if it is
      "no lapping occurs at these params", with the calculation that shows it).
- [ ] Derived signals the UI needs are defined from existing sim data, with the formula for each:
      interval to the car ahead, gap to leader, fastest lap, and "SC in this lap" (last SC lap).
- [ ] Every new display number, if any, lives in `display-params.json` with a unit suffix, and
      no key duplicates a `params-v2.json` key.
- [ ] Include a worked example: for one seeded lap (state the seed and lap), give the time gaps and
      the resulting `p` values for all 6 cars.

## Status
todo (created 2026-11-30)

## Blockers
none

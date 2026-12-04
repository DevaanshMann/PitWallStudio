# Task 28 — race-engineer: Revise model v5 → v6 (review 27)

**Owner:** race-engineer
**Created by:** Producer
**Depends on:** none. Review `reviews/27-review-race-engineer-v2.md` is CHANGES REQUESTED.

## Goal
Fix every numbered item in `reviews/27-review-race-engineer-v2.md` so that the override contract
can be implemented without guessing.

## Inputs
- `reviews/27-review-race-engineer-v2.md`: the fixes to make
- `reviews/27-review-game-designer-v2.md` fix #1: what the design needs from your entry point
- `output/race-engineer/model-spec-v5.md`, `params-v3.json`, `worked_example_v4.py`, `montecarlo_v4.py`

## Expected output
- `output/race-engineer/model-spec-v6.md`, with "Fixed: #1, #2 (review 27)" and a v5 → v6 diff summary at the top.
  v5 stays unchanged, and so does `params-v3.json` unless a param changes (then `params-v4.json`).

## Acceptance criteria
- [x] Fix #1: the interface lists the exact signatures of the functions that create and step a race,
      and shows exactly where `RaceTestOverrides` enters (an argument at creation and/or on each step).
      It states whether the object is stored in race state, and that omitting it (or passing an empty
      one) equals no overrides.
- [x] Fix #2: for `force_dnf` / `force_puncture` targeting a car that is already retired at lap N,
      one deterministic behaviour is defined (no-op, or a named test error), and so is whether the race
      continues or aborts. The same rule covers forced events that conflict with an active SC/VSC, if
      that case is not already defined.
- [x] With no overrides, re-running both scripts reproduces the v4 figures exactly. Paste the exit codes
      and key figures in the header.
- [x] No other changes.

## Status
done (completed 2026-12-03)

## Blockers
none

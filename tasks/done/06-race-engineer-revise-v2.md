# Task 06 — race-engineer: Revise model spec (v2)

**Owner:** race-engineer
**Created by:** Producer
**Depends on:** 03 done (review below)

## Goal
Address every numbered fix in the v1 review. Also add the per-car and difficulty
pace inputs that the Game Designer's rival and difficulty design needs (design
review fix #2), so that every pace number stays with the Race Engineer.

## Inputs
- `reviews/03-review-race-engineer-v1.md`: fix #1 (provenance for the JSON deliverable)
- `reviews/03-review-game-designer-v1.md`: fix #2 (rival pace and grid not supported by the model)
- `output/game-designer/design-doc.md` §5 and §7: 6 cars (player + 5 rivals), 3 difficulties
  (easy / normal / hard), and a player grid slot that varies by difficulty
- `output/race-engineer/model-spec.md`, `params.json`, `worked-example.md` (v1, do not overwrite)

## Expected output
- `output/race-engineer/model-spec-v2.md`
- `output/race-engineer/params-v2.json`
- `output/race-engineer/worked-example-v2.md` (needed only if any number used by the worked
  example changes; otherwise state in model-spec-v2 that v1's example still holds)

## Acceptance criteria
- [ ] The top of `model-spec-v2.md` lists "Fixed: RE#1, GD#2 …" and says where each fix lives.
- [ ] RE#1: `params-v2.json` holds machine-readable provenance (for example a `_meta` object
      naming the task and inputs), stays valid JSON (`python3 -m json.tool`), and the spec
      states that the sim ignores `_meta`.
- [ ] GD#2: the spec defines a **deterministic** pace offset for each of the 6 cars, or a
      documented seeded rule, with keys in `params-v2.json`. The spec says how each value maps
      to a car slot (player = slot 0, rivals 1–5).
- [ ] GD#2: a per-difficulty rival pace delta for `easy`, `normal` and `hard` is present in
      `params-v2.json`, has units, and is explained in the spec.
- [ ] Starting grid: the spec defines the initial gap or time offset between grid slots at lap 0,
      and the key is in params. Design doc §5 relies on "start gaps follow the model spec".
- [ ] Clarify `traffic_gap_laps` (v1 value 1.0). State whether the threshold is meant in laps or
      seconds, and rename the key if the unit is wrong. As written, a 1-lap gap almost always
      applies the penalty.
- [ ] Spec↔params key parity still holds, and every v1 range check still passes.
- [ ] With the new pace offsets, the 3-strategy spread for the player car stays within 5–30 s.
- [ ] v1 files are not modified.

## Status
todo (created 2026-11-30)

## Blockers
none

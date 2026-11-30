# Task 09 — race-engineer: Revise model spec (v3)

**Owner:** race-engineer
**Created by:** Producer
**Depends on:** 08 done (reviews below)

## Goal
Resolve the remaining fixes from the v2 reviews. Make the worked example reproducible
on its own, and align the two-compound rule with the approved-in-principle design.

## Inputs
- `reviews/08-review-race-engineer-v2.md`: fixes #1 and #2
- `reviews/08-review-game-designer-v2.md`: fix #1 (same two-compound issue, owned by you)
- `output/race-engineer/model-spec-v2.md`, `params-v2.json`, `worked-example-v2.md` (do not overwrite)
- `output/game-designer/design-doc-v2.md` §4 and §7: player may finish on one compound and is
  classified last (read only, do not edit)

## Expected output
- `output/race-engineer/model-spec-v3.md`
- `output/race-engineer/worked-example-v3.md`
- `output/race-engineer/params-v3.json` **only if** a value or key changes. Otherwise
  `model-spec-v3.md` must state "params unchanged: use `params-v2.json`".

## Acceptance criteria
- [ ] The top of `model-spec-v3.md` lists "Fixed: RE-v2#1, RE-v2#2, GD-v2#1" and where each fix lives.
- [ ] RE-v2#1: `worked-example-v3.md` contains a self-contained lap-by-lap table for all 3
      strategies, or a runnable script (e.g. `python3 output/race-engineer/worked_example.py`).
      It must show race lap, stint age, fuel kg, compound + degradation term, pit and grid
      offsets, and reproduce each total to 0.1 s using only that file and the params file.
- [ ] RE-v2#2 / GD-v2#1: the spec says the sim lets the race run, tracks the compounds each
      car used, and classifies a car that finished on one compound last, following design doc
      §7. Pre-race rejection is removed, or limited to a case that actually exists in the design.
- [ ] The rule applies to AI rivals as well. State whether rivals always obey it.
- [ ] Totals still match `worked-example-v2.md` (17.5 s spread), or any change is explained.
- [ ] v1 and v2 files are not modified.

## Status
todo (created 2026-11-30)

## Blockers
none

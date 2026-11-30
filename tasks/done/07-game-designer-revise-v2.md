# Task 07 — game-designer: Revise design doc (v2)

**Owner:** game-designer
**Created by:** Producer
**Depends on:** 06 in `tasks/done/`. You need the v2 params key names. Wait for the producer's notification.

## Goal
Address every numbered fix in the v1 design review and align all `params` key
references with the Race Engineer's v2 files.

## Inputs
- `reviews/03-review-game-designer-v1.md`: fixes #1 and #2
- `output/race-engineer/model-spec-v2.md`, `params-v2.json`: the real key names, including the new
  per-car pace offsets, difficulty pace delta and grid gap
- `output/game-designer/design-doc.md` (v1, do not overwrite)

## Expected output
- `output/game-designer/design-doc-v2.md`

## Acceptance criteria
- [ ] The top of the doc lists "Fixed: #1, #2" with section references, and the header cites the v2 inputs.
- [ ] #1: no reference to `sc_prob_per_lap` or `cliff_laps` remains
      (`grep -nE "sc_prob_per_lap|cliff_laps" design-doc-v2.md` returns nothing).
- [ ] Every `params` key named in the doc exists in `params-v2.json`. List them in an appendix
      table: key, then the section that uses it.
- [ ] #2: rival pace, grid order and difficulty use only the Race Engineer's v2 keys. There are
      no provisional keys and the doc contains no physics numbers.
- [ ] Everything that passed in v1 still passes: 8 sections in order, wireframes, 8–12 G/W/T
      tests, 2–5 minute arithmetic using `race_laps` from v2.
- [ ] The v1 file is not modified.

## Status
done (2026-11-30). Fixed #1, #2; key table in Appendix A of design-doc-v2.md.

## Blockers
none

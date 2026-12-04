# Task 41 — game-designer: Revise design v9 → v10 (review 36)

**Owner:** game-designer
**Created by:** Producer
**Depends on:** none. Review `reviews/36-review-game-designer-v5.md` is CHANGES REQUESTED (one wording fix).

## Goal
Fix the single numbered item in `reviews/36-review-game-designer-v5.md`.

## Inputs
- `reviews/36-review-game-designer-v5.md`: the fix to make
- `output/game-designer/design-doc-v9.md`

## Expected output
- `output/game-designer/design-doc-v10.md`, with "Fixed: #1 (review 36)" and a v9 → v10 diff summary at the top.
  v9 stays unchanged.

## Acceptance criteria
- [ ] Fix #1: W9 bullet 2's expected line equals the §3.2b forced-SC template exactly. Quote both lines in the header.
- [ ] All W9 bullets are re-checked against the same forced-event URL and the §3.2b rules, and each is consistent.
- [ ] No other changes: `diff design-doc-v9.md design-doc-v10.md` touches only the header and W9 bullet 2.

## Status
done (2026-12-04). Output: `output/game-designer/design-doc-v10.md`, with "Fixed: #1 (review 36)" and a
v9 → v10 diff summary in its header. v9 is unchanged.
- W9 bullet 2 now reads `L20 SAFETY CAR Deployed — incident on track. Pit loss {M5b} s.`, which is the
  §3.2b forced-SC template. Both lines are quoted in the header.
- All six W9 bullets were re-checked against the same URL, the §3.2b rules and the build log. Each is
  consistent.

**`diff design-doc-v9.md design-doc-v10.md` hunks:** `1c1,37` and `2a39,46` (the header), `2243c2287`
(W9 bullet 2). Nothing else changed.

## Blockers
none

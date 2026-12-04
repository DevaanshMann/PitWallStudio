# Task 35 — game-designer: Revise design v8 → v9 (W9 vs §3.2b conflict)

**Owner:** game-designer
**Created by:** Producer
**Depends on:** none. This was raised by the Developer as blocker 3 in `tasks/done/23-developer-build-weekend.md`.
Design v8 is APPROVED; this corrects a contradiction inside it.

## Goal
Make test W9 and the §3.2b race-control log order agree, so the build can pass W9 without guessing.

## Inputs
- `tasks/done/23-developer-build-weekend.md`, `## Blockers` item 3: the conflict and its evidence
- `output/game-designer/design-doc-v8.md` §3.2b and §13.1 W9
- `output/race-engineer/model-spec-v7.md` (approved): the override contract used by W9's URL

## Expected output
- `output/game-designer/design-doc-v9.md`, with "Fixed: task 23 blocker 3" and a v8 → v9 diff summary at the top.
  v8 stays unchanged.

## Acceptance criteria
- [ ] One ruling, stated with its reason from a fan's point of view: either §3.2b's within-lap order changes
      (e.g. RETIRED above PIT), or W9 changes (a different URL/lap or a different expected line). Do not change both
      unless both need it.
- [ ] If W9 changes, its new URL uses only model-spec-v7 override names, and you show why the expected line is
      visible under the §3.2b order and the 7-line limit. The Developer's evidence is that `seed=42` with those
      overrides gives 7 pit stops on lap 15.
- [ ] Every other test that depends on §3.2b order is listed and still consistent.
- [ ] No other changes.

## Status
done (2026-12-04). Output: `output/game-designer/design-doc-v9.md`, with "Fixed: task 23 blocker 3" and a
v8 → v9 diff summary in its header. v8 is unchanged.

**Ruling.** §3.2b changes and W9 stays as it is. The within-boundary order is now FASTEST LAP, flag lines,
RETIRED, PIT, PUNCTURE.
- **Fan's reason:** a retirement must not be hidden behind routine stops.
- **Model reason:** model-spec-v7 retires a car only after that lap's pit accounting.

With the Developer's evidence (7 PIT entries + 1 RETIRED at the lap-15 boundary), RETIRED is now line 1 of 7.
The header lists the dependent tests (W9's other bullets, W8, v4 test 8), and each still holds.

**`diff design-doc-v8.md design-doc-v9.md` hunks:** `1c1,33` and `2a35,54` (the header), `723,724c775,778`
(§3.2b). Nothing else changed.

**Observation (not changed, because this task allows no other changes).** W9 bullet 2 expects
`L20 SAFETY CAR Deployed. Pit loss {M5b} s.`. But the §3.2b template for a deploy event with a `null` slot
(a forced SC) is `Deployed — incident on track. Pit loss {M5b} s.`. The producer may want the same kind of
one-line correction there if the build follows the template.

## Blockers
none

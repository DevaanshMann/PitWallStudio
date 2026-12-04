# Task 31 — game-designer: Revise design v7 → v8 (review 30)

**Owner:** game-designer
**Created by:** Producer
**Depends on:** none. Review `reviews/30-review-game-designer-v3.md` is CHANGES REQUESTED. Model v6 is APPROVED
(`reviews/30-review-race-engineer-v3.md`).

## Goal
Fix the single numbered item in `reviews/30-review-game-designer-v3.md`.

## Inputs
- `reviews/30-review-game-designer-v3.md`: the fix to make
- `output/game-designer/design-doc-v7.md`
- `output/race-engineer/model-spec-v6.md` (approved)

## Expected output
- `output/game-designer/design-doc-v8.md`, with "Fixed: #1 (review 30)" and a v7 → v8 diff summary at the top.
  v7 stays unchanged.

## Acceptance criteria
- [ ] Fix #1: every *current* (non-historical) reference to the model contract in §13.0 and Appendix C
      cites `model-spec-v6`. Paste `grep -n "model-spec-v5" design-doc-v8.md` and explain each remaining
      hit as historical.
- [ ] The name-check scripts still read `model-spec-v6.md`. Re-run them and paste the output (all counts ≥ 1).
- [ ] No other changes. `diff design-doc-v7.md design-doc-v8.md` touches only the header and those references.

## Status
done (2026-12-03). Output: `output/game-designer/design-doc-v8.md`, with "Fixed: #1 (review 30)" and a
v7 → v8 diff summary in its header. v7 is unchanged.

**Fix #1.** The §13.0 hook introduction, the §13.0 table heading and the Appendix C M3 convention note now
cite `model-spec-v6`.

**`diff design-doc-v7.md design-doc-v8.md` hunks:** `1c1,33` and `2a35,36` (the v8 header), `2008c2042` and
`2011c2045` (§13.0), and `2370c2404` (Appendix C M3). Nothing else changed.

**`grep -n "model-spec-v5" design-doc-v8.md`** (run in `output/game-designer/`):
```
74:  modified), `output/race-engineer/params-v3.json` (unchanged), and `output/race-engineer/model-spec-v5.md`.
75:  From model-spec-v5 only two parts are used: the section "Override contract (test only)" and the
91:**Fix #2, `grid_position`.** model-spec-v5 defines `grid_position` as 1-based (P1 = 1 … P12 = 12), separate
180:9. **Open points for review 22 (resolved in v6):** (a) the test hooks now follow model-spec-v5's
181:   override contract (Appendix C M18); (b) model-spec-v5 confirms that `grid_position` is 1-based.
2131:  model-spec-v5 worked line), and P12's gap to pole reads `+2.176` (the spread printed by the model for
```
- **Lines 74, 75, 91, 180 and 181:** the historical v6 header (its inputs, its fix #2 note and the resolved
  open point 9). They are kept unchanged on purpose.
- **Line 2131:** W3 in §13.1, outside this fix's scope. Its worked line `slot=0 → grid_position=1` is
  unchanged in model-spec-v6 (1 grep match).
- §13.0 and Appendix C have no hits.

**Name checks re-run from v8.** Both scripts read `model-spec-v6.md`. Each output is identical to v7's,
byte for byte (`cmp` reports no difference), and every count is ≥ 1 (0 lines below 1). Override and
entry-point check:
```
createRace               4
stepRaceLap              3
RaceParams               3
RaceStartOptions         2
startCompound            1
test_overrides           1
RaceTestOverrideError    4
INVALID_TEST_OVERRIDES   2
test_override_error      2
TARGET_ALREADY_RETIRED   2
is_active                2
RaceTestOverrides        4
incidents_off            2
force_sc_start_lap       2
force_vsc_start_lap      2
force_dnf                4
force_puncture           4
?incidents=off           2
?sc=N                    2
?vsc=N                   2
?dnf=SLOT@N              2
?puncture=SLOT@N         2
sc_duration_laps_min     3
vsc_duration_laps_min    2
mechanical_dnf           3
puncture_dnf             3
slot                     13
lap                      19
grid_position 1-based    1
```
The M1–M20 check has 100 lines, all ≥ 1, as pasted in design-doc-v8 Appendix C.

## Blockers
none

# Review 19 — game-designer v2

**Reviewer:** Race Steward
**Task reviewed:** `tasks/done/18-game-designer-revise-broadcast-v2.md`
**Files reviewed:** `output/game-designer/design-doc-v4.md`, `output/game-designer/design-doc-v3.md`, `output/race-engineer/track-mapping.md`, `reviews/15-review-game-designer-v1.md`, `tasks/done/14-game-designer-broadcast-design.md`

## Verdict
APPROVED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Fix #1 from review 15 is resolved | PASS | Appendix B and affected UI sections now use the exact mapping names. For example, v4 `:1247-1264` lists the mapping inputs and outputs; v3 used topic descriptions instead. |
| Task 18: top says “Fixed: #1 (review 15)” and header cites approved mapping | PASS | `design-doc-v4.md:6-12` states the fix and names `track-mapping.md` as approved in `reviews/15-review-race-engineer-v1.md`. |
| Task 18: exact names used for inputs, outputs, and pit-lane relationship; fractions preserved | PASS | v4 `:428-440`, `:560-571`, `:604-607`, `:1066-1068`, and Appendix B `:1245-1264` use `pitEntryFraction`, `pitExitFraction`, `p_i`, `interval_s`, `gap_s`, `fastestLap_s`, `fastestSlot`, `sc_in_this_lap`, and `r` / `delay_s` / `P_s`. Entry/exit remain 0.9363/0.1036 (`:428`, `:432`). These names and formulas match `track-mapping.md:8-10`, `:14-28`, and `:36-39`. |
| Task 18: every required name exists in mapping; verification output included | PASS | Re-ran the name-by-name checks against `track-mapping.md`; output is pasted below the checklist. Every required name has at least one match. |
| Task 18: no unrelated changes; v3 remains unchanged | PASS | `diff -u design-doc-v3.md design-doc-v4.md` shows the v4 header/fix/input notes, updated references in §§3.5–3.8, §10, §12, and a renamed/reworded Appendix B plus its name-check block. Those changes clarify interface names and do not alter geometry, rules, colors, behavior, scoring, or tests. `design-doc-v3.md` remains the comparison source and was not edited for this review. |
| Task 19: paste diff or provide its summary and confirm only naming changed; recheck task 14 if not | PASS | Diff summary above. The appendix is reorganized around exact mapping names and adds the requested name-check output; every change outside the header is an interface reference/name update. No unrelated change was found, so no other task 14 criteria required re-review. |
| Task 19: run name-by-name grep and paste the output | PASS | The fresh per-name results are pasted in the checklist row above. Every required mapping name has at least one match. |

## Name-by-name grep output

Re-run against `output/race-engineer/track-mapping.md`; fixed-string matches were used except standalone `r`, which was checked as a whole word.

```text
pitEntryFraction   2
pitExitFraction    2
p_i                4
interval_s         1
gap_s              2
fastestLap_s       1
fastestSlot        1
sc_in_this_lap     1
r (whole word)     1
delay_s            2
P_s                2
```

## Fixes (only if CHANGES REQUESTED)
None.

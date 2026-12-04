# Review 34 — race-engineer v4

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/33-race-engineer-clarify-model-v7.md`  
**Files reviewed:** `tasks/in-progress/23-developer-build-weekend.md` Blockers, `output/developer/BUILD_NOTES.md` M-1–M-9, `output/race-engineer/model-spec-v6.md`, `model-spec-v7.md`, `params-v3.json`, `worked-example-v4.md`, `worked_example_v4.py`, `worked-example-v5.md`, `worked_example_v5.py`, `montecarlo_v4.py`, `reviews/30-review-race-engineer-v3.md`

## Verdict
APPROVED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Task 33 blocker 1: define “covers remaining distance” precisely and make case A agree | PASS | v7 defines `target_lap=current_lap+1`, `laps_after_stop=race_laps-target_lap`, and coverage as candidate `cliff_lap >= laps_after_stop`; it explicitly chooses `cliff_lap`, not `stint_life_laps`. Case A now recommends Hard. Hand calculation: lap 14 → target lap 15; `laps_after_stop=50−15=35`. Green threshold is `age >= soft.cliff_lap−1 = 15−1 = 14`, met by age 14; green guard `50−14=36 >= 3`; Medium fails coverage (`25 < 35`), Hard passes (`36 >= 35`), so the fastest eligible compound is Hard and the action is `Box lap 15 for hard` (`CLIFF_WINDOW`). |
| Task 33 criterion: compute all suggestion cases in the script and paste output | PASS | Re-ran `python3 output/race-engineer/worked_example_v5.py`, exit **0**. It computes and prints: A `after-stop laps=35; covering=hard; Box lap 15 for hard (CLIFF_WINDOW)`; B `after-stop laps=28; covering=hard; Box lap 22 for hard (SC_WINDOW)`; C `after-stop laps=41; covering=none; Stay out (BELOW_THRESHOLD)`. The result lines are included in the review evidence below. |
| Task 33 criterion: M-1 through M-9 each has a verdict and a ruling carried into the spec | PASS | v7 contains a nine-row verdict table and a detailed subsection per ruling. M-1 is CORRECTED; M-2 through M-9 are CONFIRMED. See the per-item precision checklist below. |
| Task 33 criterion: no-override worked-example and Monte Carlo figures unchanged apart from case A; scripts rerun | PASS | `worked_example_v5.py` exited **0**; all qualifying, planner, race-total and rejoin figures match v4. The computed suggestions are A Hard, B Hard, C Stay out. `montecarlo_v4.py` exited **0**; unchanged 5,000-race results: SC **66.820%**, VSC **93.420%**, mean DNFs **0.405**, mean punctures **0.056**, P1-at-SC lead loss **0.158% (8/5,067)**; strategy frequencies **43.2/19.5/10.9/11.3/11.9/3.3%**. |
| Task 33 criterion: no other model changes | PASS | `diff -u model-spec-v6.md model-spec-v7.md` shows the new header, the clarified suggestion rule, override-stream wording aligned with M-1, and the M-1–M-9 ruling section. No parameter, pace, probability or calibration changes. `params-v3.json` is unchanged. |
| Task 34: M-1…M-9 rulings are precise enough for implementation | PASS | M-1 fixes the per-race draw tape, exact draw count/order and duration conversion; M-2 gives the degradation formula, value and label; M-3 sets P5/6.0 s and per-candidate noise seeding; M-4 gives ordered SC pitter insertion, re-spacing and VSC reference/re-sort rules; M-5 specifies compound mapping and same-lap box replacement; M-6 defines final-lap puncture and DNF events; M-7 defines cumulative lap history, best-lap filter, tyre-age convention; M-8 gives the lap-scale formula and lapped predicate; M-9 gives fastest-lap eligibility and tie-breaks. |
| Task 34: audit literal values in worked-example scripts | PASS | Re-ran v5 (exit **0**) and v4 (exit **0**). Current `worked_example_v5.py` computes qualifying, planner totals/windows, race totals, rejoin outputs and all suggestion outputs. It still uses manually chosen scenario inputs for the SC illustration (pre-SC intervals **20.8 s** and **6.3 s**) and rejoin illustration (times **0, 8, …, 88 s**, player at **48 s**); these are fixtures, not claimed model outputs. The displayed SC result literals **0.75 s** and **0/0.75/1.50 s** are not calculated in code but do follow `sc_target_interval_s` and two 0.75 s gaps. The suggestion case inputs (laps 14/21/8, compounds, ages and flags) are also fixtures; their returned compounds/reasons are computed. The fixed strategy stints and seed 20261203 are the documented candidate set and reproducibility input; P5 `grid_pos=4` follows M-3. The superseded v4 script still hard-codes suggestion strings, including case A “Medium”; v5 replaces this with computed “Hard” and is the current example. |

## Suggestion output (re-run)

```text
Case A: lap=14 flag=GREEN tyre=soft age=14; after-stop laps=35; covering=hard; Box lap 15 for hard (CLIFF_WINDOW)
Case B: lap=21 flag=SC tyre=medium age=20; after-stop laps=28; covering=hard; Box lap 22 for hard (SC_WINDOW)
Case C: lap=8 flag=GREEN tyre=medium age=7; after-stop laps=41; covering=none; Stay out (BELOW_THRESHOLD)
```

## M-1…M-9 precision check

| Ruling | Implementability check |
|---|---|
| M-1 | Exact qualifying draws, four per slot per lap, five neutralisation draws, slot/lap order, inactive-slot consumption, duration conversion and natural schedule are specified. |
| M-2 | Formula for each compound's endpoint degradation rate, average, output value and threshold mapping are specified. |
| M-3 | Prediction start offset, player pace source, noise seed reuse, and its effect on ranking/deltas are specified. |
| M-4 | Raw timing, retirement exclusion, non-stopper order, pitter insertion/tie rule, final 0.75 s spacing, VSC reference and no-reference fallback are specified. |
| M-5 | Exact replacement compound for each starting compound, one-loss replacement of a box call, pit/set counting and AI-plan behavior are specified. |
| M-6 | Final-lap slow time, absence of stop/loss/set change, DNF timing and event exclusivity are specified. |
| M-7 | Lap increment accounting, sum invariant, GREEN-only best lap, tyre age and degradation state are specified. |
| M-8 | Running and prior multipliers, clean-lap exclusions, rescaling, boundary calculation and interpretation of badge clearing are specified. |
| M-9 | Eligible laps, pit exclusion, comparison, tie-break and separation from per-car best lap are specified. |

## Diff summary v6 → v7

The diff is limited to the version/task header, the engineer-suggestion coverage rule, the override draw-stream wording, and the added M-1–M-9 ruling table/subsections. No unrelated changes were found.

## Fixes
None.

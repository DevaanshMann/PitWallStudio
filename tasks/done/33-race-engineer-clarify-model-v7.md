# Task 33 — race-engineer: Clarify model v6 → v7 (developer blockers from task 23)

**Owner:** race-engineer
**Created by:** Producer
**Depends on:** none. This was raised by the Developer during task 23 Phase A (blockers in
`tasks/in-progress/23-developer-build-weekend.md`). Model v6 is APPROVED; this is a correction to it.

## Goal
Remove a contradiction between the suggestion rule and the worked example. Then confirm or correct the
model interpretations the Developer had to make, so that every number on screen comes from the model.

## Inputs
- `tasks/in-progress/23-developer-build-weekend.md`, `## Blockers` items 1 and 2
- `output/developer/BUILD_NOTES.md`, section "Model interpretations" (M-1 … M-9)
- `output/race-engineer/model-spec-v6.md`, `worked-example-v4.md`, `worked_example_v4.py`, `params-v3.json`

## Expected output
- `output/race-engineer/model-spec-v7.md`, with "Fixed: task 23 blocker 1; ruled on M-1 … M-9" and a v6 → v7
  diff summary at the top. v6 stays unchanged.
- If any worked-example value changes: `worked-example-v5.md` + `worked_example_v5.py`. v4 stays unchanged.
- `params-v4.json` **only if** a param changes.

## Acceptance criteria
- [x] **Blocker 1:** the suggestion rule's "covers remaining distance" is defined precisely (which
      age limit counts: `cliff_lap`, `stint_life_laps` or another value). Worked-example case A agrees with
      the rule.
- [x] **Suggestion lines are computed:** the worked-example script calculates all suggestion cases
      (A, B, C) from the rule instead of printing hard-coded text. Paste the script output.
- [x] **M-1 … M-9:** one row each with the verdict CONFIRMED (and add it to the spec text) or CORRECTED
      (give the exact rule). Pay particular attention to M-2 (`degradationLevel`), M-3 (planner grid offset)
      and M-4 (rejoin after a pit stop under SC).
- [x] With no overrides, all other worked-example and Monte Carlo figures are unchanged. Re-run both scripts
      and paste the exit codes. If a figure changes, explain why.
- [x] No other changes.

## Status
done (completed 2026-12-03; example v5, example v4, and Monte Carlo v4 scripts all exited 0)

## Blockers
none

# Task 37 — race-engineer: Model v7 → v8, a rejoin preview that sees same-lap stops (review 24)

**Owner:** race-engineer
**Created by:** Producer
**Depends on:** none. Review `reviews/24-review-developer-v1.md` fix #1 traces back to the model: the build implements
`rejoinPreview` exactly as `model-spec-v7.md` defines it (`sim.test.mjs` PASS). That formula ignores other cars stopping
on the same lap.

## Goal
Redefine `rejoinPreview` so that the "rejoin P__ if you box now" preview stays close to the real result, including when
several cars pit on the same (neutralised) lap. The review's playtest predicted P7, but the actual result was P4.

## Inputs
- `reviews/24-review-developer-v1.md`: the Realism section, rejoin evidence and fix #1
- `output/race-engineer/model-spec-v7.md` (rejoin preview, AI pit rules, M-4), `params-v3.json`, `worked_example_v5.py`, `montecarlo_v4.py`

## Expected output
- `output/race-engineer/model-spec-v8.md`, with "Fixed: review 24 #1 (rejoin preview)" and a v7 → v8 diff summary at the top.
- `worked-example-v6.md` + `worked_example_v6.py` if the rejoin worked-example values change.
- A rejoin-accuracy script + results (e.g. `rejoin_accuracy_v8.py`, `rejoin-accuracy-v8.md`).
- `params-v4.json` **only if** a param changes. v7 and older stay unchanged.

## Acceptance criteria
- [x] The new `rejoinPreview` uses only information known at the lap boundary when the player decides (for example,
      AI cars whose deterministic pit rule fires this lap, and the flag state). It does not peek at future random draws.
      Its signature is exact and stated in the Interface contract.
- [x] **Accuracy over ≥ 1000 seeded races** (player boxing at every candidate lap, or a stated sample), split by
      GREEN / SC / VSC: report the share with predicted = actual and with |error| ≤ 1 place. Target: |error| ≤ 1 in
      ≥ 95 % of stops for each flag state. Any remaining error source is named (e.g. noise, traffic).
- [x] The worked example includes a same-lap pit-wave case under VSC, in the spirit of the review's lap-15 case,
      with predicted and actual positions.
- [x] With no overrides, all other worked-example and Monte Carlo figures are unchanged. Re-run the scripts and paste
      the exit codes.
- [x] No other changes.

## Status
done (completed 2026-12-04; rejoin accuracy experiment and reproduction scripts exited 0)

## Blockers
none

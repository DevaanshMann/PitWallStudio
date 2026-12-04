<!-- Task: tasks/done/37-race-engineer-revise-rejoin-v8.md | Inputs: reviews/24-review-developer-v1.md fix #1, output/race-engineer/model-spec-v8.md, params-v3.json, output/developer/sim.js, output/developer/design-doc-v8.md AI pit rules -->
# Rejoin preview accuracy — v8

Command: `node output/race-engineer/rejoin_accuracy_v8.js` — **exit 0**.

## Method

The experiment uses seeds 0–999, Normal difficulty, Soft player start, and no test overrides. For each seed, it follows the seeded race without a prior player stop. At every active lap boundary before the final lap, it branches the current state into a one-stop counterfactual: the preview assumes the player boxes now, then the seeded sim executes that lap and supplies the actual position. This gives an independent candidate stop at every eligible lap boundary. AI `box_call` values and the next-lap flag are already materialized at that boundary.

The forecast uses only boundary state and those known calls. It computes next-lap pace with noise set to its mean (0), assumes no future random incidents, adds pit loss for the player and known AI stoppers, and applies the GREEN, VSC, or SC queue rule in model-spec-v8. The evaluator's seeded branch uses the future draws only to establish the actual result for comparison; those draws are never read by the preview. Counts include only counterfactuals where the player remains active after the lap.

## Results

| Flag | Candidate stops | Exact position | Within 1 place |
|---|---:|---:|---:|
| GREEN | 38,940 | 38,088 / 38,940 (**97.81%**) | 38,905 / 38,940 (**99.91%**) |
| SC | 3,262 | 3,208 / 3,262 (**98.34%**) | 3,262 / 3,262 (**100.00%**) |
| VSC | 5,710 | 5,534 / 5,710 (**96.92%**) | 5,705 / 5,710 (**99.91%**) |

Every flag state exceeds the 95% within-one-place target. The remaining mismatches come from lap noise, random punctures or retirements that alter the lap result, and resulting state changes that are not knowable when the preview is shown.

## Review 24 lap-15 reproduction

```text
Review case seed=53 lap=15 flag=VSC: known AI box calls=7; predicted=P4; actual=P4
```

This is the review's Normal, Soft-start situation at the lap-14 boundary, with the player calling Medium for lap 15. The preview includes all seven deterministic AI box calls already known for the VSC lap. Its P4 estimate matches the seeded actual P4 immediately after the stop.

## Other figures

`python3 output/race-engineer/worked_example_v6.py` — **exit 0**. The qualifying order/spread, six strategy predictions, three strategy totals, SC/VSC illustrations, and suggestion cases match worked-example-v5; the old cumulative-time-only rejoin table is replaced by the lap-15 wave above.

`python3 output/race-engineer/montecarlo_v4.py` — **exit 0**, unchanged from v7: SC 66.820%; VSC 93.420%; mean DNFs 0.405/race; mean punctures 0.056/race; P1-at-deployment lead loss 0.158% (8/5,067); strategy frequencies 43.2%, 19.5%, 10.9%, 11.3%, 11.9%, 3.3% in report order.

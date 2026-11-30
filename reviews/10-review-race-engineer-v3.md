# Review 10 — Race Engineer v3

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/09-race-engineer-revise-v3.md` and original `tasks/done/01-race-engineer-model-spec.md`  
**Files reviewed:** `output/race-engineer/model-spec-v3.md`, `output/race-engineer/worked-example-v3.md`, `output/race-engineer/worked_example_v3.py`, `output/race-engineer/params-v2.json`, `output/game-designer/design-doc-v2.md`, `roles/race-engineer.md`

## Verdict
APPROVED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Review 08 RE fix #1: self-contained worked-example reproduction | PASS | `worked-example-v3.md:4-10` gives the runnable command and states its columns/inputs; `worked_example_v3.py` loads `params-v2.json` beside itself and emits all 50 laps for each strategy. Script run succeeded; totals are pasted below. |
| Review 08 RE fix #2: one-compound outcome matches design | PASS | `model-spec-v3.md:38` removes pre-race rejection, tracks compounds, runs the race to completion, and classifies a one-compound player last, matching design §7. |
| Task 09: top lists all fixes and locations | PASS | `model-spec-v3.md:4` lists RE-v2#1, RE-v2#2 and GD-v2#1 and points to the example/script and classification section. |
| Task 09: runnable lap-by-lap example has required accounting fields and totals | PASS | `worked_example_v3.py:33-57` prints race lap, stint age, fuel kg, compound plus degradation, pit loss, grid offset and lap total for all three strategies. `worked-example-v3.md:6-12` documents its run and expected totals. |
| Task 09: two-compound rule runs and classifies as design §7 | PASS | `model-spec-v3.md:38` lets player choices run to completion and puts a one-compound player last. This matches `design-doc-v2.md:469-473,552-554`. |
| Task 09: rule also applies to AI rivals | PASS | `model-spec-v3.md:38` states all five AI rivals always obey and specifies the different-compound guard. `design-doc-v2.md:393-419` describes the rival rule-stop logic. |
| Task 09: totals match v2 spread or explain change | PASS | The v3 script reproduces the v2 totals and 17.5 s spread; v3 says no runtime parameters changed (`model-spec-v3.md:6,44`). |
| Task 09: v1/v2 artifacts not modified | PASS | V3 uses distinct `model-spec-v3.md` and `worked-example-v3.md` paths and explicitly states v1/v2 files remain unchanged (`model-spec-v3.md:44`); params are reused as `params-v2.json`. |
| Original 01: deliverable headers cite task/inputs | PASS | `model-spec-v3.md:1` and `worked-example-v3.md:1` cite task and input paths; the reused JSON contains machine-readable provenance in `_meta` (`params-v2.json:2-14`). |
| Original 01: explicit formula defines all lap-time terms | PASS | `model-spec-v3.md:10-20` gives base, compound, tyre degradation, fuel, car pace, traffic, noise, SC multiplier and pit-loss treatment. |
| Original 01: three compounds with distinct pace/wear and cliffs | PASS | Reused params provide distinct offsets, wear rates, cliff laps and cliff coefficients (`params-v2.json:41-43`); degradation formula is `model-spec-v3.md:18`. |
| Original 01: required ranges cited and met | PASS | `model-spec-v3.md:42` states pit 23 s, soft life 20 laps, hard life 42 laps, fuel effect .03 s/kg, and fuel burn 1.7 kg/lap, each within the required range. |
| Original 01: race length and accelerated-display note | PASS | `params-v2.json:15` sets 50 laps; `model-spec-v3.md:42` says the designer can accelerate display speed to meet 2–5 minutes. |
| Original 01: safety-car inputs and behavior | PASS | `params-v2.json:21-24` has SC loss 12 s, trigger probability .025/lap, duration 3 laps and multiplier 1.22; `model-spec-v3.md:30-32` defines trigger and effects. |
| Original 01: two-dry-compound rule addressed | PASS | `model-spec-v3.md:38` specifies compound tracking, player classification and AI compliance; it explains the race behavior without pre-race rejection. |
| Original 01: ordering, overtaking and traffic implementable | PASS | `model-spec-v3.md:24-28` defines stable car slots, starting offsets, cumulative-time ordering, no separate overtake mechanic and seconds-based traffic penalty. |
| Original 01: valid params JSON, unit keys and spec↔params parity | PASS | `python3 -m json.tool output/race-engineer/params-v2.json` succeeds. All runtime settings used by the v3 model remain in that file (`model-spec-v3.md:12-32,36-44`); `_meta` is explicitly non-runtime (`:44`). Keys carry units or explicit count/index names. |
| Original 01: three full-race strategies and totals to 0.1 s | PASS | `worked-example-v3.md:10-12` identifies three 50-lap no-SC strategies and expected totals to 0.1 s; the runnable accounting emits all laps. |
| Original 01: reasonable best/worst gap is 5–30 s | PASS | Script output below shows a 17.5 s spread across the three strategies, inside the required range. |
| Original 01: worked example is reproducible | PASS | Ran `python3 output/race-engineer/worked_example_v3.py` successfully. It prints lap-by-lap fields and totals using only the script and `params-v2.json`. |

## Worked-example reproduction

Command run: `python3 output/race-engineer/worked_example_v3.py`

```text
Total: 4654.4 s
Total: 4637.0 s
Total: 4649.1 s
Best/worst spread: 17.5 s
```

These are M→H, S→M→S, and S→H→S, in that order. The JSON validation command also passed.

## Fixes
None.

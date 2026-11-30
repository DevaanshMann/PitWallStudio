# Review 08 — Race Engineer v2

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/06-race-engineer-revise-v2.md` and original `tasks/done/01-race-engineer-model-spec.md`  
**Files reviewed:** `output/race-engineer/model-spec-v2.md`, `output/race-engineer/params-v2.json`, `output/race-engineer/worked-example-v2.md`, `output/game-designer/design-doc-v2.md`, `roles/race-engineer.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| V1 fix RE#1: JSON provenance and simulator ignores metadata | PASS | `model-spec-v2.md:4,42` documents `_meta` and says simulator ignores it; `params-v2.json:2-14` records task and inputs in valid JSON. |
| Task 06: spec top lists fixes and locations | PASS | `model-spec-v2.md:4` lists RE#1 and GD#2 and identifies the JSON metadata and pace/grid sections. |
| Task 06: metadata JSON validity and ignore rule | PASS | `python3 -m json.tool output/race-engineer/params-v2.json` succeeds; `model-spec-v2.md:42` says `_meta` is ignored. |
| Task 06: deterministic pace for six slots and slot mapping | PASS | `params-v2.json:25` has six values; `model-spec-v2.md:12,22` maps slot 0 to player and slots 1–5 to named rivals, with deterministic offsets and no random car assignment. |
| Task 06: per-difficulty rival deltas with units and explanation | PASS | `params-v2.json:26-30` gives easy/normal/hard `_s` deltas; `model-spec-v2.md:12,22` explains application. |
| Task 06: starting grid gap/offset is specified and parameterized | PASS | `params-v2.json:31-36` sets grid index and `grid_gap_s_per_slot`; `model-spec-v2.md:24` defines lap-0 offsets. |
| Task 06: clarify/rename traffic threshold | PASS | `params-v2.json:38` renames to `traffic_gap_s`; `model-spec-v2.md:26` explicitly defines a seconds threshold and the penalty condition. |
| Task 06: spec↔params parity and all original ranges | PASS | Runtime parameters are described in `model-spec-v2.md:42` and represented in `params-v2.json:15-43`; `_meta` is explicitly excluded. Pit 23 s, soft life 20 laps, hard life 42 laps, fuel effect .03 s/kg, and burn 1.7 kg/lap are stated at `model-spec-v2.md:40`, all in their required ranges. |
| Task 06: strategy spread after pace/grid offsets is 5–30 s | PASS | Independently recomputed using v2 params: M→H 4,654.4 s; S→M→S 4,637.0 s; S→H→S 4,649.1 s. Spread = 17.45 s, rounded 17.5 s, matching `worked-example-v2.md:8-12`. The shared +4.5 s grid offset and zero player pace offset are applied. |
| Task 06: v1 artifacts not overwritten | PASS | V1 artifacts remain at `model-spec.md`, `params.json`, `worked-example.md`; v2 outputs use distinct `*-v2` names. |
| Original 01: deliverables cite task and input provenance | PASS | `model-spec-v2.md:1` and `worked-example-v2.md:1` cite task/input files; `params-v2.json:2-13` provides machine-readable provenance. |
| Original 01: formula is explicit and each term defined | PASS | `model-spec-v2.md:8-18` defines base, compound, tyre age degradation, fuel, pace, traffic, noise, SC multiplier and pit loss. |
| Original 01: three compounds have distinct pace/wear and cliffs | PASS | `params-v2.json:41-43` contains three distinct pace offsets, wear rates, cliff laps and cliff coefficients; formula is at `model-spec-v2.md:16`. |
| Original 01: required realistic ranges cited and met | PASS | `model-spec-v2.md:40` cites each requested range and values: 23 s pit loss, 20-lap soft life, 42-lap hard life, .03 s/kg fuel effect, 1.7 kg/lap fuel burn. |
| Original 01: race length and 2–5 minute design guidance | PASS | `params-v2.json:15` sets 50 laps; `model-spec-v2.md:36` tells the designer to accelerate display speed to fit the brief. |
| Original 01: SC trigger, duration, pace effect and reduced loss | PASS | `params-v2.json:21-24` gives 12 s SC pit loss, .025 per-lap probability, 3 laps and 1.22 multiplier; `model-spec-v2.md:28-30` defines trigger and application. |
| Original 01: two-dry-compound rule stated with reason | PASS | `model-spec-v2.md:34` specifies the two-compound rule and its standard dry-race rationale. Cross-review qualification: the model says to reject an invalid strategy, while the design lets a player finish and be classified last; see separate consistency row. |
| Original 01: field ordering, overtaking and traffic are implementable | PASS | `model-spec-v2.md:24,26` specifies deterministic grid ordering, cumulative-time ordering, no separate overtake mechanic and a seconds-based traffic condition. |
| Original 01: valid JSON, unit-labelled keys, full parity | PASS | `python3 -m json.tool output/race-engineer/params-v2.json` succeeds. Runtime values use unit-bearing names or explicit count/index fields (`params-v2.json:15-43`); `_meta` is documented as non-runtime. |
| Original 01: three no-SC full-race strategies with times to 0.1 s | PASS | `worked-example-v2.md:6-10` lists three 50-lap strategies and totals to 0.1 s. |
| Original 01: best/worst spread 5–30 s | PASS | `worked-example-v2.md:12`; independent recomputation above yields 17.5 s. |
| Original 01: reproducible example includes lap table or script | FAIL | `worked-example-v2.md:14` gives an initialization recipe and says to add lap terms, but contains neither lap-by-lap values nor the promised per-lap loop/script. The original task specifically requires a table or script within the worked-example deliverable. |
| Cross-check: model rule supports design's one-compound outcome | FAIL | `model-spec-v2.md:34` says to reject a planned race strategy that cannot use two compounds. The player flow permits starting MEDIUM, never boxing, then classifies that player last (`design-doc-v2.md:328,469-473,552-554`). Define the exception/validation boundary in the model so both artifacts specify the same behavior. |

## Fixes
1. Add a self-contained lap-by-lap pseudocode loop or lap table to `worked-example-v2.md`, including 1-based race lap, stint age, fuel calculation, compound/degradation contribution, pit and grid offsets, so the totals can be reproduced from this file and `params-v2.json` alone.
2. Reconcile the two-compound rule with the design: revise `model-spec-v2.md:34` to say the simulator permits the race to run, tracks compound usage, and applies the design's last-place classification when the player finishes on one compound; reserve pre-race rejection only for an invalid submitted strategy plan, if such a plan exists.

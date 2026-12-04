# Review 27 — race-engineer v2

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/25-race-engineer-revise-model-v5.md`  
**Files reviewed:** `reviews/22-review-race-engineer-v1.md`, `reviews/22-review-game-designer-v1.md`, `output/race-engineer/model-spec-v4.md`, `model-spec-v5.md`, `params-v3.json`, `worked-example-v4.md`, `worked_example_v4.py`, `montecarlo-v4.md`, `montecarlo_v4.py`, `output/game-designer/design-doc-v5.md` Appendix C M3/M18, `roles/race-engineer.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Review 22 fix #1: define `grid_position` indexing | PASS | `model-spec-v5.md` states exposed `grid_position` and qualifying output are 1-based, distinguishes stable slot 0–11 from internal `grid_position_zero_based`, and maps `slot=0 → grid_position=1` (P1). |
| Task 25 criterion: indexing convention for qualifying output and worked slot→position example | PASS | Same explicit rule and seed 20261203 worked line in “Field, qualifying, grid.” |
| Review 22 design fix #1: add deterministic test override contract | FAIL | The override type, query keys, timing, RNG policy and effects are extensively specified. However, the interface still declares only `stepRaceLap(race_state,params) → {race_state,events}` (line 66); it does not say where/how the `RaceTestOverrides` object is passed into race creation or stepping. Design v6 says the UI parses the URL and passes the object to the model, but no model function accepts it. A Developer must invent an API or stash the object in state. |
| Task 25 criterion: exact override names/types, five behaviors, loop timing, RNG consumption, transport, unchanged non-overridden behavior | FAIL | `RaceTestOverrides` defines all five overrides and the transport/table describes their timing and reference draws. The “no-override reference stream” paragraph promises unchanged v4 behavior. But the contract has no input path for the object, and it does not define what happens when a `force_dnf` or `force_puncture` target is already retired before lap N (a natural DNF/puncture can precede N). |
| Task 25 criterion: no-override worked-example and Monte Carlo numbers reproduce v4 | PASS | Re-ran both scripts, exit **0** each. Worked example output matches v4: qualifying spread **2.176 s**; planner predictions **4,637.4 / 4,649.5 / 4,654.8 / 4,656.3 / 4,656.3 / 4,664.4 s**; M→H/S→M→S/S→H→S totals **4,654.8 / 4,637.4 / 4,649.5 s**; rejoin GREEN/SC/VSC **P9/P8/P9**. Monte Carlo matches: SC **66.820%**, VSC **93.420%**, DNFs **0.405**, punctures **0.056**, P1 lead loss **0.158% (8/5,067)**; strategy frequencies **43.2/19.5/10.9/11.3/11.9/3.3%** in listed order. |
| Task 25 criterion: no unrelated model changes; v4 files unchanged | PASS | `diff -u model-spec-v4.md model-spec-v5.md` shows the stated indexing clarifications, related 1-based rejoin output, header/provenance changes, and new override contract. No physics or runtime parameter changes found. `params-v3.json`, worked example v4, mapping v2 and Monte Carlo v4 are explicitly retained unchanged in the v5 header. |
| Task 27: override contract is implementable without guessing; unused hooks preserve same-seed race | FAIL | RNG behavior is carefully specified and no-override stream is promised byte-for-byte unchanged, but the absent model input path and inactive-target case leave implementation behavior undefined (see above). |

## Fixes
1. Add an exact model entry point for overrides, such as an explicit `createRace(params,seed,overrides)` / `stepRaceLap(race_state,params,overrides)` contract, and state whether the parsed object is stored in race state or passed on every step. Update design v6 to use that exact API.
2. Define runtime behavior when a forced DNF or puncture targets a car that has already retired before the requested lap (for example, reject the run at that point with a deterministic test error, or explicitly make the hook a no-op). Also define whether the test continues or aborts.

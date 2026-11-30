# Review 03 — Game Designer v1

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/02-game-designer-design-doc.md`  
**Files reviewed:** `output/game-designer/design-doc.md`, `output/race-engineer/model-spec.md`, `output/race-engineer/params.json`, `roles/game-designer.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Header cites task/inputs and lists assumptions | PASS | `design-doc.md:3-27` identifies task and inputs, notes model files were unavailable at authoring, and lists seven assumptions. |
| All eight role sections appear in order | PASS | `design-doc.md:31,44,85,265,304,360,401,435` contains pitch, core loop, screens, controls, rivals, events, scoring/difficulty and tests in order. |
| Setup, race and result screens have ASCII wireframes with controls labelled | PASS | Wireframes at `design-doc.md:92-119`, `:134-160`, `:203-220`, `:229-252`; controls are described at `:121-130`, `:163-225`, `:254-261`. |
| Decisions listed exactly, including starting compound, pit timing and fitted compound, with allowed windows | PASS | `design-doc.md:267-283` states setup-only start tyre, box-call timing through bar completion, next-tyre selection window and pause/speed/abandon controls. |
| Fixed speed/lap count arithmetic gives 2–5 min; pause/speed specified | PASS | Model sets 50 laps (`params.json:2`); Normal 3.0 s/lap = 150 s (2:30) and Fast 2.4 s/lap = 120 s at `design-doc.md:55-71`. Pause and speed controls specified at `:61-71,167-170`. |
| Rival count ≥3, fictional names, strategy changes and SC reactions | FAIL | Five fictional teams and named drivers and strategies at `design-doc.md:304-356`. The referenced `car_pace_offset_s` and `difficulty_rival_pace_delta_s` do not exist in `params.json` (`:12` only has a shared range); the model has no deterministic per-car offset assignment beyond random pace range (`model-spec.md:20`). Rival start grid ordering and difficulty pace therefore lack supported model inputs. |
| SC alert and reaction window specified | PASS | `design-doc.md:362-381` describes overlay, flag/radio, pause, duration and reaction at any boundary while SC remains out. Model defines a 3-lap duration and reduced loss (`params.json:8-11`). |
| Win/lose, scoring and ≥2 difficulty behaviours defined | PASS | `design-doc.md:403-430` defines target positions, score arithmetic and three difficulty behaviors. Rival pace numeric keys remain unsupported as recorded above. |
| 8–12 hand-checkable Given/When/Then tests, covering pit, SC, cliff and end | PASS | Twelve tests at `design-doc.md:435-491`; pit (3), SC (7), cliff (6) and end (10) are included. |
| Does not invent physics numbers; references params keys | FAIL | Though assumptions claim no physics numbers (`design-doc.md:10-15`), the text references nonexistent `sc_prob_per_lap` (`:79,363`) instead of `sc_trigger_prob_per_lap` (`params.json:9`), and `cliff_laps` (`:110,189,325`) instead of `cliff_lap` (`params.json:17-19`). It also expects missing individual rival pace and difficulty delta values (`:317-319,427`). |
| No official names or backend/network requirements | PASS | Fictional names throughout (`design-doc.md:33-40,309-315`); storage is local (`:416-418`); static single-page/no backend specified at `:87`; rain excluded at `:383-384`. |

## First-time-player walkthrough and cross-check

The player chooses difficulty and starting tyre on setup, starts into the paused lights-out overlay, then watches lap ticks and can arm/cancel a stop and select a replacement compound before a lap boundary. A safety-car alert pauses the race and permits a discounted stop; the result page classifies cars and calculates a score. The flow is understandable and each screen/control is described. Main implementation blockers are mismatched/missing model parameter names and the rival pace/grid model. The compound and stop decisions themselves are supported by the three-compound model, pit loss and SC reduced pit loss. The rule badge is compatible with the model's explicit two-compound rule. Timing is consistent: 50 × 3.0 = 150 real seconds (2:30).

## Fixes
1. Replace every `sc_prob_per_lap` reference with `sc_trigger_prob_per_lap`, and every `cliff_laps` reference with the per-compound `cliff_lap` key.
2. Reconcile rival pace and grid setup with the actual model: either specify per-car offsets and difficulty deltas as params keys, or revise the design to assign rivals using only `car_pace_offset_range_s` and define how difficulty changes behavior without invented physics keys.

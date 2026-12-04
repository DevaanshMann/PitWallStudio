# Review 22 — game-designer v1

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/21-game-designer-design-v5.md`  
**Files reviewed:** `output/game-designer/design-doc-v5.md`, `contrast-v5.py`, `output/race-engineer/model-spec-v4.md`, `params-v3.json`, `worked-example-v4.md`, `track-mapping-v2.md`, `tasks/00c-brief-race-weekend.md`, `roles/game-designer.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Header cites task and inputs; lists v4 rules/tests changed and kept | PASS | Design header cites task 21 and named inputs; its reconciliation table lists changed/replaced/kept sections and §13.2 tracks v4 tests. |
| Teams: 6 fictional teams × 2, 12 fictional drivers, v4 colours reused, player and car identified, originality check stated | PASS | §3.6a roster lists 12 drivers across six teams, identifies Theo Varga/#7 as player and Kai Lindqvist as teammate, and retains the six prior colour values. §11a states the name check. |
| Briefing wireframe and required facts/planner columns; start-tyre selection explained | PASS | §3.1 shows race distance, three pit losses, degradation, SC risk and a planner table with six model rows and required columns; selection behavior is described below the table. |
| Grid has all 12 cars, team stripe, driver, qualifying time, gap to pole and player highlight | PASS | §3.1b specifies 12 rows and all required columns; player row is highlighted and teammate tagged. |
| Dashboard pixel boxes fit 1280×800, required panels/fields/button and preview | PASS | §3.2 boxes tile all 1,024,000 px: horizontal bands 1280×(48+36), 360+560+360 across y=84–604, then 460+460+360 across y=604–800. Your-car panel lists wear/cliff, laps and neighbours; BOX is 320×56 and rejoin preview is present. |
| Flags: named state + colour, timing defined, yellow track, WCAG ratios | PASS | §3.2a specifies GREEN/SAFETY CAR/VSC text and transition timing; track SC/VSC colors are yellow. `python3 output/game-designer/contrast-v5.py` exited **0** and reproduces banner ratios 9.48:1, 10.33:1, 13.08:1, all ≥4.5:1. |
| Race-control templates cover SC, VSC, crash/debris, DNF, puncture, pit and fastest lap; newest-first and visible-line cap | PASS | §3.2d defines event templates consistent with model's available event types, newest-first ordering and seven visible rows. Crash/debris cause is represented only as an incident-on-track/car label because the model has no distinct crash/debris event. |
| Engineer suggestion line location, per-lap update, template and model-only source | PASS | §3.2c places it in the pit-call panel, updates on lap boundary/state changes, gives Box/Stay out templates and says output comes solely from model M10. |
| New radio lines for SC, VSC, puncture, teammate DNF and suggestion with triggers/speakers | PASS | §3.9a adds lines and speaker/trigger rules for all five requested event types. |
| Results wireframe: target, 12-row classification/grid→finish/gap/points, DNFs, strategy bars, player chart with axes and shaded neutralisations | PASS | §3.4 specifies all listed elements, including fictional points and per-difficulty targets. |
| Reduced-motion rule for each new animated element | PASS | §10a sets reduced-motion behavior for flags, outline, logs and charts; it removes transitions and uses static states. |
| Normal full race takes 2–5 minutes and SC/VSC pause accounting stated | PASS | §2 sim-speed arithmetic estimates 3–4.5 minutes and defines pause treatment for SC/VSC. |
| 10–14 new Given/When/Then tests cover items 5–10, including no-scroll and SC bunching; every v4 test disposition recorded | PASS | §13.1 defines W1–W14 including W4 no-scroll and W6 on-screen SC bunching; §13.2 records each v4 test as kept, rewritten or retired with reason. |

## Fixes
1. Remove or formally specify the unsupported test hooks in Appendix C M18 and the acceptance-test setup. The model contract has no `?incidents=off`, `?sc`, `?vsc`, `?dnf`, or `?puncture` hook contract; current overrides invent when/how simulation state is mutated. Align these with hooks the Developer can implement from an approved contract, including deterministic behavior for DNF/puncture and flag scheduling.
2. Do not assume `grid_position` is 1-based until the model contract defines its convention. The design says P1=1 in Appendix C M3, but the model exposes the field without an indexing definition. Once the Race Engineer resolves review 22's model item, state the confirmed convention and use it consistently in grid ordering, labels, and test expectations.
3. Reconcile the example sim-derived pit-loss values with the model: the dashboard mockup says SC pit loss **11.0 s** (§3.2 wireframe) and briefing facts show green pit loss **22.0 s** (§3.1), while params/model specify SC **12.0 s**, green **23.0 s**, VSC **17.0 s**. Update the samples to match or clearly mark all mock data as non-normative and ensure tests/assertions use only model outputs.

# Pit Wall — Game Design Doc (v10: race weekend, W9 wording correction)

**Fixed: #1 (review 36).**

**v10 header.**
- **Task:** `tasks/done/41-game-designer-revise-design-v10.md`.
- **Inputs:** `reviews/36-review-game-designer-v5.md`, `output/game-designer/design-doc-v9.md` (not
  modified). The evidence comes from `output/developer/tools/accept-weekend.log` (read only).

**Fix #1.** W9 bullet 2 now expects exactly the §3.2b line for a forced SC. A forced SC's `sc_deploy` event
names no car (`slot` is null), so §3.2b uses its "Otherwise" template.
- §3.2b template (row "SC deployed", unchanged): label `SAFETY CAR`, message
  `Deployed — incident on track. Pit loss {M5b} s.`
- W9 bullet 2, v9 (wrong): `L20 SAFETY CAR Deployed. Pit loss {M5b} s.`
- W9 bullet 2, v10: `L20 SAFETY CAR Deployed — incident on track. Pit loss {M5b} s.`

The lap tag is `L20` because the SC-deployed entry carries the first SC lap (§3.2b). §3.2b and the build
are unchanged.

**All W9 bullets re-checked** against `?seed=42&sc=20&dnf=6@15&puncture=1@25&incidents=off` and the §3.2b
rules (v9 order: FASTEST LAP, flags, RETIRED, PIT, PUNCTURE; 7 visible lines):
1. **Lap 15:** `L15 RETIRED BAT Batista — mechanical. Out on lap 15.` is the top line. The boundary has 1
   RETIRED and 7 PIT entries, and RETIRED is first under the v9 order. This matches the §3.2b RETIRED
   template, with reason `mechanical` for a forced DNF (M13). Consistent. (The build log predates v9 and
   shows it as BLOCKED under the v8 order.)
2. **Lap-19 boundary:** the SC line is the flag line of that boundary, so it is on top. The text now equals
   the template. Consistent; the build log shows `L20 SAFETY CAR Deployed — incident on track. Pit loss
   12.0 s.` at the top, and 12.0 is `sc_pit_loss_s`.
3. **Lap 25:** `PUNCTURE OKA Okafor — puncture on {Compound}. Pitting.` with OKA's `PIT` line above it.
   This matches the PUNCTURE template and the PIT-above-PUNCTURE order. Consistent; the build log shows
   `L25 PIT OKA …` then `L25 PUNCTURE OKA Okafor — puncture on Medium. Pitting.`
4. **SC-lap stops read `PIT … (SC)`:** this is the PIT template's suffix rule. Consistent; the build log
   shows `L20 PIT VAR ► Medium → Hard · 12.0 s (SC)`.
5. **No `FASTEST LAP` before lap 3:** this is the FASTEST LAP row's rule (same as pop-up E4). Consistent;
   the build log reports `FASTEST LAP before lap 3: false`.
6. **Newest first, §3.2b order, at most 7 lines:** this is §3.2b "Order and size". Consistent; the build
   log reports newest first in every snapshot and at most 7 visible lines.

**v9 → v10 diff summary.** This header and W9 bullet 2. Nothing else changed.

---

*(The v9 header follows unchanged, for traceability.)*

## v9 title: Pit Wall — Game Design Doc (v9: race weekend, log-order correction)

**Fixed: task 23 blocker 3.**

**v9 header.**
- **Task:** `tasks/done/35-game-designer-revise-design-v9.md`.
- **Inputs:**
  - `tasks/done/23-developer-build-weekend.md` (`## Blockers` item 3);
  - `output/game-designer/design-doc-v8.md` (approved, not modified), §3.2b and §13.1 W9;
  - `output/race-engineer/model-spec-v7.md` (approved): the retirement timing and the override contract.

**The conflict.** W9 expects `L15 RETIRED BAT …` as the top log line at the lap-15 boundary of
`?seed=42&sc=20&dnf=6@15&puncture=1@25&incidents=off`. But §3.2b put PIT above RETIRED within one
boundary. In that race the model has 7 pit stops on lap 15, so the retirement became the 8th line, below
the 7-line limit, and was never visible.

**Ruling: §3.2b changes, W9 stays as it is.** Within one boundary the order is now FASTEST LAP, SAFETY
CAR / VSC / GREEN FLAG, RETIRED, PIT, PUNCTURE.
- **The fan's reason:** a retirement is the biggest news of a lap. It changes the race order and the
  result for good, while a stop is routine. A fan watching race control must not have a retirement hidden
  behind a burst of routine stops; on a busy lap it would never be seen at all.
- **It is also consistent with "newest first":** the model completes a lap's pit accounting and only then
  retires the car. Its forced DNF "Complete[s] lap N's lap-time, fuel, tyre-age and pit accounting, then
  emit[s] `mechanical_dnf`", and natural retirements happen "after that lap". So the retirement is the
  newer event and belongs above that lap's stops.
- **Nothing else moves:** PIT stays above PUNCTURE (the stop is the puncture's consequence), and flag and
  fastest-lap lines stay on top.
- **The §3.2 wireframe already shows this order:** `L20 RETIRED BAT …` sits above `L20 PIT OKA …`.

**Why W9 now passes, using the Developer's evidence.** At the lap-15 boundary there are 7 PIT entries and
1 RETIRED entry, and nothing else (8 in total, the 8th being RETIRED). So there is no FASTEST LAP or flag
line at that boundary, and with the new order RETIRED is **line 1 of 7**. The URL is unchanged, and it
uses only model-spec-v7 override transport (`?sc=N`, `?dnf=SLOT@N`, `?puncture=SLOT@N`, `?incidents=off`).

**Other tests that depend on the §3.2b order, and why each still holds:**
- **W9, bullet 2** (the lap-19 boundary SC line above the older lines): flag lines are still at the top.
- **W9, bullet 3** (the lap-25 PUNCTURE line, with OKA's PIT line above it): PIT is still above PUNCTURE.
  No car retires at that boundary, because `incidents=off` and the only forced DNF is on lap 15.
- **W9, last bullet** ("§3.2b order inside one boundary, at most 7 lines"): it now refers to the new
  order. The 7-line limit is unchanged.
- **W8** (`PIT VAR … (VSC)` at the end of lap 20) and **rewritten v4 test 8** (`PIT VAR … (SC)` at the end
  of lap 20): their URLs force no DNF and use `incidents=off`, so no RETIRED line exists at that boundary,
  and the PIT lines keep the same place in the log as in v8.
- **No other test** (W1–W7, W10–W14, the other v4 tests, B1–B12) reads the log's order.

**v8 → v9 diff summary.** This header and the §3.2b order sentence. Nothing else changed: W9's text is
unchanged.

---

*(The v8 header follows unchanged, for traceability.)*

## v8 title: Pit Wall — Game Design Doc (v8: race weekend, revised after review 30)

**Fixed: #1 (review 30).**

**v8 header.**
- **Task:** `tasks/done/31-game-designer-revise-design-v8.md`.
- **Inputs:** `reviews/30-review-game-designer-v3.md`, `output/game-designer/design-doc-v7.md` (not
  modified), `output/race-engineer/model-spec-v6.md` (approved in `reviews/30-review-race-engineer-v3.md`).

**Fix #1.** The current references to the model contract now cite `model-spec-v6`:
- the §13.0 hook introduction;
- the §13.0 hook table's "Effect" heading;
- the Appendix C M3 convention note.

The hits for the v5 model-spec file name that remain are historical. The list follows.

**v7 → v8 diff summary.** This header plus those three lines. Nothing else changed. The name-check scripts
already read `model-spec-v6.md`; they were re-run for v8 and the outputs below are unchanged.

**Remaining hits for the v5 model-spec file name.** These are the hits of the grep in task 31's acceptance
criteria. Its full output is pasted in `tasks/done/31-game-designer-revise-design-v8.md`, because pasting it
here would make the grep match its own output. This header avoids the literal file name for the same reason.
Every remaining hit is historical:
- **Hits in the v6 header** (its inputs, its fix #2 note and the resolved open point 9): they record what v6
  was built from in review 22's round. They are kept unchanged on purpose.
- **Hit in W3 (§13.1), "the … worked line":** W3 is outside this fix's scope (§13.0 and Appendix C), so it
  is left as is. The same worked line, `slot=0 → grid_position=1`, is unchanged in model-spec-v6:
  `grep -c "slot=0 → grid_position=1" output/race-engineer/model-spec-v6.md` gives 1.
- **§13.0 and Appendix C:** no hits remain.

---

*(The v7 header follows unchanged, for traceability.)*

## v7 title: Pit Wall — Game Design Doc (v7: race weekend, revised after review 27)

**Fixed: #1 (review 27).**

**v7 header.**
- **Task:** `tasks/done/29-game-designer-revise-design-v7.md`.
- **Inputs:** `reviews/27-review-game-designer-v2.md`, `output/game-designer/design-doc-v6.md` (not
  modified), `output/race-engineer/model-spec-v6.md` (the `createRace` / `stepRaceLap` signatures, the
  override contract and the rule for already-retired targets). Params stay `params-v3.json`.

**Fix #1.** The design now names the exact entry point. `RaceTestOverrides` reaches the model only as the
optional third argument of `createRace(params, options, testOverrides)`. The model stores it in
`race_state.test_overrides`, and `stepRaceLap(race_state, params)` takes no override argument. The URL
parser is described as a UI-side query adapter only.
- **Errors:** invalid or conflicting overrides make `createRace` throw `RaceTestOverrideError` (code
  `INVALID_TEST_OVERRIDES`).
- **Already-retired targets:** a forced DNF or puncture on a car that has already retired is a no-op. The
  model reports it with the test-only `test_override_error` event (`TARGET_ALREADY_RETIRED`), and the race
  continues. The tests use that rule.

**v6 → v7 diff summary.** Only these parts changed:
- this header;
- §13.0 (entry point, error handling, retired-target rule);
- Appendix C M18;
- both Appendix C name-check scripts, which now read `model-spec-v6.md`, with fresh output pasted.

Nothing else changed.

---

*(The v6 header follows unchanged, for traceability.)*

## v6 title: Pit Wall — Game Design Doc (v6: race weekend, revised after review 22)

**Fixed: #1, #2, #3 (review 22).**

**v6 header.**
- **Task:** `tasks/in-progress/26-game-designer-revise-design-v6.md`.
- **Inputs:** `reviews/22-review-game-designer-v1.md`, `output/game-designer/design-doc-v5.md` (not
  modified), `output/race-engineer/params-v3.json` (unchanged), and `output/race-engineer/model-spec-v5.md`.
  From model-spec-v5 only two parts are used: the section "Override contract (test only)" and the
  `grid_position` convention (section "Field, qualifying, grid" and the Interface contract).

**Fix #1, test hooks.** The test hooks are now exactly the model's override contract: the
`RaceTestOverrides` fields `incidents_off`, `force_sc_start_lap`, `force_vsc_start_lap`, `force_dnf` and
`force_puncture`. They are carried by the transport `?incidents=off`, `?sc=N`, `?vsc=N`, `?dnf=SLOT@N` and
`?puncture=SLOT@N`.
- §13.0's hook table and Appendix C M18 are rewritten to use them.
- Every test URL now names cars by their stable numeric `slot` (code in brackets), not by driver code.
- The tests' expectations now use the contract's fixed lengths: a forced SC lasts `sc_duration_laps_min`
  (3) laps and a forced VSC `vsc_duration_laps_min` (2) laps. A forced DNF has the reason `mechanical`,
  and a forced puncture cannot DNF.
- `window.PitWallQA` is relabelled as a UI read-out, not a sim hook.

The name-check output is at the end of Appendix C.

**Fix #2, `grid_position`.** model-spec-v5 defines `grid_position` as 1-based (P1 = 1 … P12 = 12), separate
from the stable zero-based `slot`. `race_position` is also 1-based and is `null` when the car is retired.
- The assumption in Appendix C M3 is replaced by this convention.
- These labels now say that they show `grid_position` as is, with no offset: §3.1b Pos, §3.2c "grid P",
  §3.4 Grid→Fin and the lap-0 point of the position chart.
- W3 adds the model's worked line: seed 20261203 puts slot 0 (LIN) on pole, with `grid_position` = 1.
- The v5 header's open-points item 9 is marked resolved.

**Fix #3, pit-loss samples.** The sample values now equal `params-v3.json`: `pit_loss_s` 23,
`vsc_pit_loss_s` 17, `sc_pit_loss_s` 12. They were changed in these places:
- the §3.1 briefing wireframe and the Race facts format example;
- the §3.2 banner;
- the §3.2c rejoin preview example;
- the §3.3 SC and VSC overlay mock-ups.

In addition, every wireframe caption now reads "Mock data, non-normative". The §3.1 caption also states
that its planner rows are invented and are not the model's output.

No test asserts a hard-coded sim number:
- W1 compares the planner with the model's printed output for seed 20261203.
- W7's 0.5–1.0 s and 11.0 s bounds are the model's SC interval bounds (`sc_interval_min_s` /
  `sc_interval_max_s`), applied to the 11 intervals.
- Every pit-loss check in a test reads the M5 values.

**v5 → v6 diff summary.** Only the lines listed below changed, plus this header. Nothing else.
- **Fix #3:** pit-loss samples and mock-data captions (§3.1, §3.2, §3.2c, §3.3, §3.4).
- **Fix #1:** §13.0 hook table; the URLs and expectations of W6, W7, W9, W11, W12 and W13, and of
  rewritten v4 test 2; Appendix C M18 and the name check.
- **Fix #2:** §3.1b Pos, §3.2c Position row, §3.4 Grid→Fin and position chart, W3, Appendix C M3 and M15,
  and v5 header item 9.

---

*(The v5 document follows. Its own header is unchanged except where a fix says otherwise.)*

## v5 title: Pit Wall — Game Design Doc (v5: race weekend — briefing, grid, 1280×800 dashboard, results)

**Author:** Game Designer
**Task:** `tasks/done/21-game-designer-design-v5.md` (brief #3)

**Inputs:**
- `tasks/00c-brief-race-weekend.md`: request items 5–10, assumptions 1, 4, 5, 7 and 8
- `output/game-designer/design-doc-v4.md`: the approved design. This file copies it verbatim outside
  the `[v5]` sections. v4 is not modified.
- `output/developer/index.html`, `game.js`, `style.css`, `broadcast.js`, `sim.js` (read only): the current
  screens, element ids, CSS colour tokens (`--page`, `--panel`, `--accent` …), keyboard shortcuts and the
  driver roster of build `704c096`
- `output/race-engineer/model-spec-v4.md` (section "Interface contract (exact names)") and
  `output/race-engineer/track-mapping-v2.md`: used **only** in Appendix C and in the reconciliation list
  below. Read after the producer reported task 20 done (`tasks/done/20-race-engineer-model-v4.md`).
  `worked-example-v4.md` was read to check output shapes (planner windows, suggestion examples). Everywhere else this doc names
  a sim value by its **topic id** (`M1`–`M20`, Appendix C), never by a guessed param, function or field name.

**[v5] Assumptions**
- V1. **Topic ids, not names.** Lesson from rounds 1 and 2: every value that comes from the simulation is
  written as a topic id such as "green pit loss (M5a)". Appendix C gives the exact model name for each id,
  copied from the model's interface contract. The Developer reads that table and nothing else.
- V2. **Field order.** The roster in §3.6a lists the 12 cars team by team. Each car is attached to the
  model's car slot shown in Appendix C (M1). If the model's slot order differs from the roster order, the
  roster's names and colours follow the **slot**, not the row order.
- V3. **Target window** is desktop Chrome with a 1280×800 CSS px viewport at 100 % zoom (brief
  assumption 8). Below 1280×800 the page may scroll. That is not tested.
- V4. **Rain** is out of scope (brief assumption 7). No UI is reserved for it.
- V5. **Game rules owned here** (brief assumption 5): the points table, the team target per difficulty,
  the score, the AI rival rules (§5), all labels, colours, layout and motion. Every number shown that
  comes from the sim is read from the model through Appendix C (brief assumption 4).
- V6. The v3 rule still holds: presentation never writes to the sim, and display-only randomness uses
  `Math.random`, never the sim's seeded generator. v5 adds no new display randomness.

**[v5] Reconciliation with the model contract (made when Appendix C was filled).** These changes were
made after reading the model's interface contract, so that the design only shows what the model provides:
1. **Slots:** the player is slot 5 on every difficulty, and the teammate is slot 0. The roster is attached
   to slots in Appendix C (M1). The grid comes from qualifying only, so v4's per-difficulty grid slot
   (HARD starting last) is gone.
2. **No crash/debris events or crash retirements** exist in the contract. The log's `INCIDENT` entries
   and the `crash` retirement reason are removed. SC/VSC entries name a car only when the deploy event
   carries one (M12).
3. **Retirement order** in the tower and the results follows the model's `classification` (earlier
   retirement first), not the "more laps first" rule drafted earlier.
4. **Retired cars leave the map** (mapping v2). In the tower they keep an untimed `OUT` row at the bottom,
   with no interval, so the 12 rows stay stable. They are not part of `active_order`.
5. **Punctures:** the model makes the stop and picks the compound. The player's Next tyre is not used,
   and AI rule 0 defers to the model. Puncture texts no longer show a tyre age.
6. **Suggestion:** the model's target lap is always the lap starting at the boundary. The templates are
   `Box lap {L} for {Compound}` / `Stay out`. R19a/b are re-triggered on changes only.
7. **Track length:** `raceDistanceKm` and `planStrategies` need a track length. The design supplies
   5.032 km as a display constant.
8. **No VSC risk** is shown, because the model gives none. The planner footnote is fixed to green-flag
   predictions, and the VSC length is always known (`vsc_end_lap`).
9. **Open points for review 22 (resolved in v6):** (a) the test hooks now follow model-spec-v5's
   override contract (Appendix C M18); (b) model-spec-v5 confirms that `grid_position` is 1-based.

**[v5] What changes from v4, and what stays**

| v4 part | v5 status | Why |
|---|---|---|
| v3 scope statement ("race identical to build `ab33796`") | **Removed** | Brief #3 changes the sim on purpose (producer's interpretation). |
| v2 assumption 2 (`race_laps` 50–70) | Rewritten in §2 | Race distance is now M4. The 50–70 lap rule is kept. |
| v2 assumption 6 (6 cars, one per team) | **Replaced** by §3.6a | 12 cars, 6 teams × 2 (brief assumption 1). |
| v2 assumptions 1, 3, 4, 5, 7; v3 A1–A3 | Kept | Still true. A1's "no physics numbers" now reads "through Appendix C". |
| §1 Pitch | Rewritten [v5] | 12 cars, race weekend. |
| §2 Core loop, speed table, tick order | Rewritten [v5] | New flow (briefing → grid → race → results), SC/VSC/DNF in the tick. The 3.0 s / 2.4 s speeds stay. |
| §3.1 Screen A (setup) | **Replaced** by §3.1 Briefing + §3.1b Grid | Brief items 5–6. The difficulty radios, tyre cards, Sound row and best score move into the briefing. |
| §3.2 Race view | **Replaced** by §3.2 (1280×800 dashboard) | Brief item 7: fixed pixel layout, flag banner, race control log. Every v4 element is kept (list in §3.2). |
| §3.3 Overlays | Rewritten [v5] | Adds the VSC and "retired" overlays. Lights-out and SC overlays kept. |
| §3.4 Result | **Replaced** by §3.4 | Brief item 10: verdict, points, charts. Score kept. |
| §3.5 Track geometry | Kept; [v5] note on size and yellow outline | — |
| §3.6 Markers, colours, contrast | Kept; [v5] §3.6a roster, teammate dot, new contrast pairs | — |
| §3.7 Tower | Kept; [v5] §3.7a: 12 rows, row size, DNF rows | INT/GAP toggle and arrows unchanged. |
| §3.8 Pop-ups | Kept; [v5] §3.8a: new events E1c, E1d, E5, E6, slot width 300 px | Queue rules unchanged. |
| §3.9 Radio card | Kept; [v5] §3.9a: new size, new lines R14–R21 | Speakers, wave bar and transcript rules unchanged. |
| §4 Controls | Rewritten [v5] | Planner selection, grid screen, SET TYRE, retired overlay. D3–D8 unchanged. |
| §5 AI rivals | Rewritten [v5] | 11 AI cars (the player's teammate included). v4 rules 1–6 kept with VSC/DNF/puncture additions. Pace and grid now come from the model (M3, M15). |
| §6 Events | Rewritten [v5] | SC trigger now from the model; adds VSC, track incidents, DNFs, punctures. §6.2 rain unchanged. |
| §7 Win/lose, scoring | Rewritten [v5] | 12-car targets, points table, DNFs. "There are no DNFs" **removed** (brief item 3). "Rejoin projection hidden on HARD" **removed** (brief item 7 asks for the preview). |
| §8 v2 tests 1–12 | Text kept for history; status in §13.2 | Kept 3, 4, 5, 12; rewritten 1, 2, 6, 7, 8, 9, 10, 11. |
| §9 Audio | Kept unchanged | New radio lines use the §9.3 call sequence. No new sounds. |
| §10 Motion | Kept; [v5] §10a for the new animated elements | — |
| §11 Originality | Kept; [v5] §11a driver names, points table, charts | — |
| §12 broadcast tests B1–B12 | Text kept for history; status in §13.2 | Kept B2, B5–B11; rewritten B1, B3, B4, B12. |
| Appendix A (`params-v2.json` keys) | Kept for history, **superseded** by Appendix C | params-v2 is replaced by the model v4 params. |
| Appendix B (mapping v1 names) | Kept; mapping v2 names are in Appendix C | — |
| — | **New** §13 tests W1–W14, Appendix C model interface | — |

---

*(The v4 header follows unchanged, for traceability.)*

## v4 header (unchanged)
**Author:** Game Designer
**Task:** `tasks/in-progress/18-game-designer-revise-broadcast-v2.md` (revises v3 from task 14)

**Fixed: #1 (review 15).** References to `output/race-engineer/track-mapping.md` now use its exact
names: `pitEntryFraction`, `pitExitFraction`, `p_i`, `interval_s`, `gap_s`, `fastestLap_s`,
`fastestSlot`, `sc_in_this_lap`, and the pit-lane `r` / `delay_s` / `P_s` relationship. The affected
sections are §3.5, §3.6, §3.7, §3.8, §10, §12 and Appendix B. Nothing else changed from v3.

**Inputs added in v4:** `reviews/15-review-game-designer-v1.md`; `output/race-engineer/track-mapping.md`
(approved in `reviews/15-review-race-engineer-v1.md`); `output/game-designer/design-doc-v3.md` (not modified).

*(The v3 header follows. Its note that track-mapping.md did not exist yet applied when v3 was written.)*

**Inputs:**
- `tasks/00b-brief-broadcast-upgrade.md` (brief #2; assumptions 3–6)
- `output/game-designer/design-doc-v2.md` (approved design; this file copies it verbatim
  outside the `[v3]` sections; v2 is not modified)
- `output/developer/index.html`, `output/developer/game.js` (read only: current race screen,
  element ids and keyboard shortcuts Space/N/F/B/1/2/3)
- `output/race-engineer/track-mapping.md`: **did not exist yet when this was written** (task
  13 is running in parallel). This doc refers to it by file and topic only and names none of
  its keys (see Appendix B).

**[v3] Scope statement.** v2's rules, sim speeds, decisions, rivals, events, scoring,
difficulty and acceptance tests (§2, §4–§8, Appendix A) are **unchanged**. The race outcome
for a given seed and set of inputs must be identical to build `ab33796`. Everything new is
presentation: it reads sim output and never writes to it, and its randomness uses
`Math.random`, never the sim's seeded generator.

**[v3] What changed**

| Section | Change |
|---|---|
| §3.1 | Added a Sound row (sound and voice settings) |
| §3.2 | The race view is rewritten as a broadcast layout with a track map |
| §3.5 | New: track map geometry (Port Aurelia circuit, pit lane) |
| §3.6 | New: markers, team colours, contrast table |
| §3.7 | New: broadcast timing tower |
| §3.8 | New: event pop-ups |
| §3.9 | New: radio card and radio line list |
| §9 | New: audio |
| §10 | New: motion and reduced motion |
| §11 | New: originality checks |
| §12 | New: broadcast acceptance tests B1–B12 (v2's §8 tests still apply unchanged) |
| Appendix B | New: interface with `track-mapping.md` |

**[v3] Assumptions**
- A1. The map, tower, pop-ups and radio card take every time value from the sim or from
  `track-mapping.md`. This doc contains no physics numbers. It cites the existing
  `params-v2.json` keys `pit_loss_s` and `sc_pit_loss_s` only as displayed values.
- A2. The design constants owned here are display values, not params. They are: circuit
  points, pit-lane points and fractions, colours, durations, sizes and the battle threshold of
  1.0 s, which the boss fixed. The Developer puts them in `game.js` (or a display module)
  under names of the Developer's choice. They never go into `params.json`.
- A3. Desktop Chrome is the target, as in v2. Speech voices differ by OS. The design works
  with zero voices (§9.5).

---

*(The v2 header follows unchanged, for traceability.)*

## v2 header (unchanged)

**Author:** Game Designer
**Task:** `tasks/in-progress/07-game-designer-revise-v2.md` (revises v1 from task 02)
**Inputs:**
- `reviews/03-review-game-designer-v1.md`
- `output/race-engineer/model-spec-v2.md`
- `output/race-engineer/params-v2.json`
- `output/game-designer/design-doc.md` (v1, unchanged)
- `tasks/00-brief.md`
- `roles/game-designer.md`
- `AGENTS.md`

**Fixed: #1, #2**
- **#1:** the v1 safety-car probability key is renamed to `sc_trigger_prob_per_lap`
  (§2, §6.1). The v1 plural cliff key is now the per-compound `compounds.<c>.cliff_lap`
  (§3.1, §3.2, §5, §8).
- **#2:** the provisional keys are gone.
  - Rival pace uses `car_pace_offset_s_by_slot` and `difficulty_rival_pace_delta_s` (§5, §7).
  - The grid uses `player_grid_slot_index_by_difficulty` and `grid_gap_s_per_slot` (§3.1, §5, §7).
  - Every key used is listed in Appendix A.

**Other alignment changes with model-spec-v2.** These are not review fixes. They remove the
"model spec wins" hedges from v1.
- a. **Tick order (§2).** The safety car is rolled *before* the box decisions for the
  coming lap. The pit loss is charged on the in-lap, so decisions are made for that lap.
- b. **Safety-car trigger windows (§6.1).** v1's own exclusion windows are dropped. The
  trigger rule is exactly the one in the spec.
- c. **2-compound rule (§4 D6, §5 rule 5, §7).** The spec enforces the rule, so the rule
  badge always shows. This doc defines what happens when the *player* breaks the rule: they
  are classified behind all cars that obeyed it. That is a game rule and uses no time penalty number.
- d. **Tyre-age convention (§3.2, §5).** The tyre age shown in the UI equals the spec's
  `age` of the last completed lap (0 right after a stop).
- e. **Acceptance test 6 (cliff).** It now compares multi-lap averages, so the spec's
  `lap_noise_range_s` noise can't make it flaky.

## Assumptions
1. **Physics numbers are owned by the Race Engineer.** Every physics value is read from
   `params-v2.json` by key (Appendix A). The only numbers in this doc are UI timings, AI
   strategy margins, target positions and scoring.
2. **Race length** is `race_laps` from params (50 in v2). The sim-speed arithmetic in §2
   holds for any `race_laps` from 50 to 70. A value outside that range is a blocker.
3. **No pace modes (push or conserve) and no rain.** The brief lists both as optional. We
   leave them out so the player has one clear decision type.
4. **Fuel is fixed** by `fuel_start_kg` and `fuel_burn_kg_per_lap`. It is shown to the
   player but cannot be chosen. There is no refuelling.
5. **Tyre colours:** Soft = red, Medium = yellow, Hard = white. The compounds are labelled
   with the letters **S, M, H**.
6. **One car per team.** The field is 6 cars. Slot 0 is the player. Slots 1–5 are the rivals
   in the model-spec order: Vireo, Kestrel, Ardent, Corvid, Talon.
7. **No overtake animation.** The spec has no overtake mechanic. The race order is
   recalculated from cumulative time after each lap, and a position change is shown as a
   row flash (§3.2).

---

## 1. Pitch and target player [v5]

*[v5] Replaces v4 §1: the field is now 12 cars and the session is framed as a race weekend.*

**Pitch:** *Race weekend at Port Aurelia. Read the strategy briefing, see where you qualified, then call
the stops from the pit wall while safety cars, VSCs and retirements reshape a 12-car race.*

**Target player:** F1 fans aged 14 and up who know what an undercut is, playing a **3–5 minute session**
in desktop Chrome at 1280×800 or larger. Nobody drives. The game is all about decisions.

**Fictional setting:** the *Port Aurelia Grand Prix* at the Port Aurelia Circuit. The player is the
strategist for **Halcyon Racing** and calls the strategy for **car #7, Theo Varga**. Halcyon's second car,
**#8 Kai Lindqvist**, is driven by the AI like every other car (§5). The roster is in §3.6a.

---

## 2. Core loop [v5]

*[v5] Replaces v4 §2. The speeds are unchanged. The flow gains a briefing, a grid screen and a richer
results screen, and the tick runs the model's SC / VSC / incident step.*

```
 BRIEFING ───► GRID ───► RACE LAPS ───► PIT DECISIONS ───► RESULTS
 difficulty    12 cars,   one lap per     BOX THIS LAP +      verdict vs target,
 planner →     quali      3.0 s tick      next tyre; react    classification + points,
 start tyre    times      (SC/VSC/DNF)    to SC/VSC/cliff     strategy + position charts
                              ▲                  │
                              └──────────────────┘  repeat until the last lap
```

### Sim speed and race time

| Speed | Real seconds per simulated lap | 50-lap race | 70-lap race (upper bound) |
|---|---|---|---|
| **Normal** (default) | **3.0 s** | 150 s = 2:30 | 210 s = 3:30 |
| **Fast** | **2.4 s** | 120 s = 2:00 | 168 s = 2:48 |
| **Pause** | the clock stops | — | — |

- **Race length** is the race distance in laps (M4). The arithmetic above holds for any value from 50 to
  70 laps. A value outside that range is a blocker for this doc.
- **12 cars do not change real time.** The sim computes all cars in one lap step. Only the number of laps
  sets the race length.
- **SC and VSC laps** play at the same real speed as green laps (3.0 s at Normal). The model's slower
  neutralised lap times change simulated time only. So neutralisations never lengthen or shorten the race
  in real time.
- **Auto-pauses do not count.** The SC, VSC and "retired" overlays (§3.3) stop the clock until the player
  presses a button. That time is the player's and is excluded from the race length, as in v4.
- **Session:** briefing about 20–30 s, grid about 10 s, race 120–210 s, results about 20 s. That makes
  about 3–4.5 minutes, inside the 2–5 minute window.
- **Only exception:** if the player's car retires and the player presses SKIP TO RESULTS (§3.3), the race
  ends early by the player's choice.
- **Tick:** each lap is one tick. During the tick a lap progress bar fills from 0 to 100 % over the
  seconds-per-lap value. A speed change applies from the next tick.

### One lap tick, in order (the Developer implements exactly this)
1. The progress bar reaches 100 % for lap N.
2. Decisions for lap N are frozen:
   - The player's box call and next-tyre choice.
   - The AI cars' stop decisions, which were made at the previous boundary (step 5).
3. The model computes lap N for all cars, exactly as in `model-spec-v4.md` (M15). That covers lap times,
   SC bunching and VSC, pit losses for the lap's flag state (M5a/b/c), track incidents (M12),
   mechanical DNFs (M13) and punctures (M14).
4. The model sets the flag state of lap N+1 (M11): green, SC or VSC, with the laps left.
5. The AI cars decide whether they box on lap N+1 (§5), using the lap N+1 flag state from step 4. Retired
   cars make no decisions.
6. The model computes the values the UI shows for lap N+1: the rejoin preview (M9) and the engineer
   suggestion (M10).
7. The UI refreshes in one frame: flag banner and track outline (§3.2a), tower, race control log (§3.2b),
   car panel and pit call (§3.2c), map, pop-ups and radio. Then, in this order of precedence:
   - if the player's car retired on lap N: the "retired" overlay (§3.3);
   - else if an SC or a VSC begins on lap N+1: the SC or VSC overlay (§3.3), auto-paused.
8. If N is the last lap, go to Results. Otherwise start the lap N+1 tick.

This order matches `model-spec-v4.md`: an incident is rolled at the end of lap N, and the SC or VSC it
causes starts on lap N+1 (M11). Steps 3–4 are one call to the model's lap step (Appendix C).

**Randomness.** Every random draw of the race comes from the model's seeded generator. The seed comes from
`?seed=` if it is given, otherwise from the current time. The test hooks are listed in §13.

---

## 3. Screens [v5]

*[v5] Replaces the v4 §3 intro.*

There are 4 screens and 4 overlays. Everything is one `index.html`; screens are shown or hidden.

| Screen / overlay | Section | Fits 1280×800 without scrolling |
|---|---|---|
| A — Strategy briefing | §3.1 | Yes (boxes given) |
| A2 — Starting grid | §3.1b | Yes |
| B — Race dashboard | §3.2 | **Yes (required, tested in W4)** |
| C — Results | §3.4 | Yes (boxes given) |
| Lights-out, SC, VSC, Retired overlays | §3.3 | Centred on B, 520 px wide |

**Common style.** All colours are the existing build tokens: page `#0B0F14`, panel `#141A22`, pop-up
`#1C2430`, line and button `#263142`, text `#F1F4F8`, muted `#A9B3C1`, accent `#36C2FF`, green `#3FCF6E`,
amber `#FFB020`, red `#FF7A7A`, player row `#2B2147`, compounds S `#E5484D` / M `#FFD23F` / H `#F1F4F8`.
Base font 14 px, line height 1.4, numbers with `tabular-nums`. Panels have a 1 px `#263142` border,
radius 6 px, and inner padding 12 px. The v4 panel bottom margin of 12 px is **removed** on Screen B,
because the pixel boxes in §3.2 already include the spacing.

### 3.1 Screen A — Strategy briefing [v5]

*[v5] Replaces v4 §3.1 (pre-race setup). Kept from v4: HOW TO PLAY, the difficulty radios and target
line, the S/M/H tyre cards, the 2-compound rule line, the Sound row and the best-score line. **Removed**: the
"Grid slot: P{g}" line, because the grid now comes from qualifying and is shown on Screen A2.*

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ PIT WALL · STRATEGY BRIEFING              Port Aurelia Grand Prix · 12 cars · 6 teams              │
│ You are the strategist for HALCYON RACING — car #7 Theo Varga (teammate #8 Kai Lindqvist, AI)      │
├──────────────────────────────┬─────────────────────────────────────────────────────────────────────┤
│ RACE FACTS                   │ STRATEGY PLANNER  (click a row to start on its first tyre)          │
│ Race distance   50 laps      │    #  Strategy        Stops  Pit-lap window      Race time  Delta   │
│ Pit loss  GREEN   23.0 s     │ (•) 1  (M) → (H)       1     L19–L26             1:17:02.4  +0.0    │
│           VSC     17.0 s     │ ( ) 2  (S) → (H)       1     L13–L18             1:17:05.1  +2.7    │
│           SC      12.0 s     │ ( ) 3  (S) → (M) → (S) 2     L11–L15 / L29–L34   1:17:07.9  +5.5    │
│ Tyre degradation  ██▒ MEDIUM │ ( ) 4  (H) → (M)       1     L27–L33             1:17:09.0  +6.6    │
│ Safety car risk   45 %       │ ( ) 5  (M) → (H) → (S) 2     L15–L19 / L38–L42   1:17:12.6  +10.2   │
│                              │ ( ) 6  ...                                                          │
│                              │  Times are predictions for a race with no safety car.               │
├──────────────────────────────┼─────────────────────────────────────────────────────────────────────┤
│ DIFFICULTY                   │ STARTING TYRE                                                       │
│ ( ) EASY (•) NORMAL ( ) HARD │ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                  │
│ Target: finish P5 or better  │ │ (S) SOFT     │ │ (M) MEDIUM ✔ │ │ (H) HARD     │                  │
│                              │ │ Pace fastest │ │ Pace middle  │ │ Pace slowest │                  │
│                              │ │ Cliff lap a  │ │ Cliff lap b  │ │ Cliff lap c  │                  │
├──────────────────────────────┤ └──────────────┘ └──────────────┘ └──────────────┘                  │
│ HOW TO PLAY (30 seconds)     │ Rule: use at least 2 different compounds (or be classified last)    │
│ 1. Pick a plan or a tyre.    ├─────────────────────────────────────────────────────────────────────┤
│ 2. In the race press         │ Sound: [♪ SOUND ON] [VOICE ON] — audio starts after your first click│
│    [BOX THIS LAP] to pit.    │                                                                     │
│ 3. SC or VSC = cheap stop.   │                                                                     │
├──────────────────────────────┴─────────────────────────────────────────────────────────────────────┤
│ Best score (NORMAL): 1 650                                               [ TO THE GRID ▶ ]         │
└────────────────────────────────────────────────────────────────────────────────────────────────────┘
```
(**Mock data, non-normative.** The values show layout only. The pit losses match `params-v3.json` (23 / 17 / 12 s). The planner rows are invented and are **not** the model's output: for seed 20261203 the model's rows are the ones in `worked-example-v4.md`. Every number on this screen comes from the model, as listed below.)

**Pixel boxes (x, y, w, h) at 1280×800.** They tile the viewport exactly.

| Region | Box | Content |
|---|---|---|
| Header | 0, 0, 1280, 64 | Title, setting line, player identity line |
| Race facts | 0, 64, 400, 300 | Distance, 3 pit losses, degradation, SC risk |
| Difficulty | 0, 364, 400, 196 | Radios, target line |
| How to play | 0, 560, 400, 176 | 3 numbered lines |
| Strategy planner | 400, 64, 880, 400 | Title, column header (28 px), up to 8 rows × 36 px, footnote |
| Starting tyre | 400, 464, 880, 192 | 3 cards 200 × 120, rule line |
| Sound row | 400, 656, 880, 80 | v4 §3.1 Sound row, unchanged |
| Footer | 0, 736, 1280, 64 | Best score, TO THE GRID button (200 × 44) |

Areas: 81 920 + 120 000 + 78 400 + 70 400 + 352 000 + 168 960 + 70 400 + 81 920 = 1 024 000 = 1280 × 800.

**Race facts (every value from the model).**

| Label | Value shown | Source | Format |
|---|---|---|---|
| Race distance | laps and km | M4 | `50 laps · 251.6 km`. The km value is the model's distance for the Port Aurelia lap length of **5.032 km**, a design constant passed to the model as its track-length input (Appendix C, M4). |
| Pit loss GREEN / VSC / SC | three values, in that order (largest first) | M5a, M5c, M5b | `23.0 s`, 1 decimal |
| Tyre degradation | the model's level | M6 | The level word `LOW`, `MEDIUM` or `HIGH`, plus a 3-cell meter with 1, 2 or 3 cells filled. The tooltip adds the model's seconds-per-lap value to 2 decimals. |
| Safety car risk | the model's SC risk | M7 | Whole percent, e.g. `45 %`. The model gives no VSC risk, so none is shown. |

Each label has a `title` tooltip: "Time lost by a pit stop under this flag", "How fast tyres wear at this
track", "Chance of at least one safety car in this race".

**Strategy planner.**
- **Rows:** the model's candidate list (M8), **at least 5**, sorted by delta to the fastest, smallest first
  (the model's order on a tie). At most 8 rows are shown. If the model returns more than 8, the rest are
  not shown.
- **Columns:**
  - **Select**: a radio button. Exactly one row is selected.
  - **#**: the row number, 1 to 8.
  - **Strategy**: the compound sequence as round tyre icons (§3.7 icon, letter + colour) joined by `→`.
  - **Stops**: the number of stops.
  - **Pit-lap window**: one window per stop, `L{first}–L{last}`, separated by ` / `.
  - **Race time**: the predicted race time, `h:mm:ss.s`.
  - **Delta**: the delta to the fastest, `+s.s`. The fastest row reads `+0.0`.
- **Footnote** (muted): "Times are predictions for a race with no safety car." The model's planner
  assumes a green-flag race (M8).
- **Recompute:** when the difficulty changes (the planner takes the difficulty as an input, M8) and when
  the seed changes. Never during a race.
- **Selected row style:** background `#2B2147`, text `#F1F4F8` (13.49:1), and ► before the row number.

**How the player picks a start tyre from the planner.**
1. **Default:** row 1, the fastest, is selected on load, so the starting tyre is its first compound.
2. **Clicking a row** (anywhere on it) selects it. The starting-tyre card of its **first compound** becomes
   selected (✔ and a thick border in the compound colour, as in v4). Keys: ↑/↓ move the selection.
3. **Clicking a tyre card directly** selects that tyre. The planner selection moves to the best row (lowest
   delta) that starts on that tyre. If no row starts on it, no row is selected and the planner shows the
   muted line "Your own plan: start on {Compound}".
4. **What the selection does:** it sets the starting tyre only. The chosen row is remembered as "your plan"
   and shown on the grid screen, the lights-out overlay and the results screen (§3.4 "Plan vs race"). It
   never boxes the car automatically, and the race suggestion (M10) does not depend on it.

**Tyre cards.** Unchanged from v4 §3.1: Pace words from the ranking of the compound pace values and "Cliff
lap" from the compound cliff lap (M17).

**Difficulty.** EASY / NORMAL / HARD radios, default NORMAL. The target line reads the team target
(§7): `Target: finish P8 or better` / `P5 or better` / `P3 or better`. The best-score line reads the stored
best for that difficulty (§7).

**[ TO THE GRID ▶ ]** goes to Screen A2. Key: Enter. It is always enabled because a tyre is always selected.

### 3.1b Screen A2 — Starting grid [v5, new]

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ STARTING GRID · PORT AURELIA GRAND PRIX                       Qualifying · NORMAL                  │
├────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Pos  ▌ No  Driver             Team                 Qualifying   Gap to pole  Start tyre            │
│  1   ▌ 3   OKA Lena Okafor    Vireo Motorsport     1:29.874     POLE         (S)                   │
│  2   ▌ 11  DEL Marco Delacroix Kestrel GP          1:29.981     +0.107       (M)                   │
│  3   ▌ 15  SAA Henrik Saarela Kestrel GP           1:30.102     +0.228       (S)                   │
│  4 ► ▌ 7   VAR Theo Varga     Halcyon Racing  YOU  1:30.166     +0.292       (M)    (violet row)   │
│  5   ▌ 8   LIN Kai Lindqvist  Halcyon Racing  TM   1:30.240     +0.366       (M)                   │
│  ...                                                                                               │
│ 12   ▌ 26  KER Ayla Kerrigan  Talon Works          1:31.390     +1.516       (M)                   │
├────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Your plan: (M) → (H) · box L19–L26 · Grid P4 · Target P5 or better                                 │
│ [ ◀ BACK TO BRIEFING ]                                                   [ START RACE ▶ ]          │
└────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

**Pixel boxes.** Header 0, 0, 1280, 64. Grid table 0, 64, 1280, 576: column header 32 px plus 12 rows ×
44 px = 560, plus 16 px padding. Footer 0, 640, 1280, 160: plan line and buttons. The sum is 1280 × 800.

- **Rows:** all 12 cars, in the model's grid order, which is the qualifying order (M3).
- **Columns:**
  - **Pos**: the model's `grid_position` (1-based, 1–12), shown as is with no offset (M3).
  - **▌**: a team-colour stripe 6 px wide (§3.6a).
  - **No**: the car number.
  - **Driver**: `CODE First Last`.
  - **Team**: the team name.
  - **Qualifying**: the car's qualifying lap time (M3), `m:ss.sss`.
  - **Gap to pole**: `POLE` for P1. Otherwise `+s.sss`, which is that car's time minus the pole time, 3
    decimals.
  - **Start tyre**: the car's starting compound icon. For the player, the selected tyre. For AI cars, the
    first compound of their plan (§5).
- **Player highlight:** violet row `#2B2147`, ► after Pos, and the tag `YOU`. The teammate row has the tag
  `TM` in muted text. Tags are text, so the highlight does not rely on colour.
- **Your plan line:** the selected planner row (or "Own plan: start on {Compound}"), the player's grid
  position and the target.
- **[ ◀ BACK TO BRIEFING ]** returns to Screen A with every choice kept. Key: Esc.
- **[ START RACE ▶ ]** goes to Screen B with the lights-out overlay (§3.3). Key: Enter.
- **Seed:** qualifying is computed once when the player leaves the briefing (the model's seeded qualifying,
  M3). Going back and forth with the same difficulty keeps the same grid. Changing the difficulty
  does not change the grid, because the model's qualifying takes no difficulty input (M3).

### 3.2 Screen B — Race dashboard at 1280×800 [v5]

*[v5] Replaces v4 §3.2. The v4 three-column grid with a stacked layout under 1100 px is replaced by a
fixed pixel layout, so that the whole race fits a 1280×800 viewport with no scrolling (brief item 7).*

```
x:0                360                          920      1280
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────┐ y:0
│ LAP 23 / 50 [████████░░░░ progress]  [❚❚ PAUSE] [▶ NORMAL] [▶▶ FAST]   [♪ SOUND ON] [VOICE ON] [ABANDON ✕]│
├──────────────────────────────────────────────────────────────────────────────────────────────────────────┤ y:48
│ ■ SAFETY CAR — 3 LAPS LEFT                                          Pit loss now 12.0 s (SC)              │ amber
├──────────────────────────────────┬─────────────────────────────────────────────┬─────────────────────────┤ y:84
│ TIMING TOWER        [ INT | GAP ]│ TRACK MAP — PORT AURELIA · SC   ┌─────────┐ │ YOUR CAR — #7 T. VARGA  │
│ Δ  P ▌ Driver      Tyre St INT   │                                 │ POP-UP  │ │ Position P3 (grid P4 ▲1)│
│    1 ▌OKA Okafor   (M)4  1 LEAD  │       (track outline drawn      └─────────┘ │ Tyre (M) Medium · age 22│
│    2 ▌DEL Delacroix(M)23 0 +0.8  │        in amber under SC,                  │ Wear [██████████|░░░]   │
│ ▲1 3 ▌VAR Varga ► (M)22 0 +0.7   │        yellow under VSC)                   │      cliff ┘ AMBER      │
│    4 ▌LIN Lindqvist(M)22 0 +0.9  │                                            │      Cliff in 3 laps    │
│    5 ▌HOL Hollander(H)9  1 +0.6  │          12 car dots + SC marker           │ Last lap 1:48.204       │
│    6 ▌SAA Saarela  (S)7  1 +0.8  │                                            │ Best lap 1:31.902 (L14) │
│    7 ▌BRA Brandt   (M)23 0 +0.7  │                                            │ Ahead  P2 DEL +0.7 s    │
│    8 ▌RAM Raman    (M)23 0 +0.9  │                                            │ Behind P4 LIN 0.9 s     │
│    9 ▌MOR Moreau   (S)7  1 +0.6  │                                            │ Fuel 62.6 kg            │
│   10 ▌FEN Fenoglio (H)23 0 +0.8  │                                            │ Stops 0 · Used M        │
│   11 ▌KER Kerrigan (M)22 0 +0.7  │                                            │ ⚠ 2-compound rule ...   │
│   —  ▌BAT Batista  (S)15 0 OUT   │                                            ├─────────────────────────┤ y:484
│                                  │                                            │ PIT CALL                │
├────────────────────────────┬─────┴──────────────────────┬─────────────────────┤ ENGINEER ▸ Box this lap │ y:604
│ RACE CONTROL (newest first)│ RADIO [ENGINEER] ▂▅█▃▆ ● LIVE│ "Safety car..."    │   for Hard  [SET TYRE] │
│ L21 SAFETY CAR Deployed —  │ L21 ENGINEER Safety car, ...                      │ Next tyre [S][M][•H]    │
│     incident, BAT. 12.0 s  │ L21 DRIVER   Copy.                                │ Rejoin P5 if you box now│
│ L20 RETIRED BAT Batista —  │ L20 RACE INFO Vireo (Batista) retired: mechanical.│ ┌─────────────────────┐ │
│     mechanical. Out on L20.│ L19 ENGINEER P3! Gained on Hollander.             │ │   BOX THIS LAP  (B) │ │
│ L20 PIT OKA Soft → Medium  │ ...                                               │ └─────────────────────┘ │
│     · 23.0 s               │                                                   │ [ CANCEL BOX ] (if armed)│
└────────────────────────────┴───────────────────────────────────────────────────┴─────────────────────────┘ y:800
                             x:460                                               x:920
```
(**Mock data, non-normative.** The values show layout only. The pit losses match `params-v3.json`. Real values come from the sim.)

**Pixel boxes (x, y, w, h) at a 1280×800 viewport.** The regions tile the viewport with no gaps or overlaps.

| # | Region | x | y | w | h | Content (inner padding 12 px unless stated) |
|---|---|---|---|---|---|---|
| 1 | Top bar | 0 | 0 | 1280 | 48 | Lap counter, progress bar, speed buttons, sound/voice toggles, ABANDON |
| 2 | Flag banner | 0 | 48 | 1280 | 36 | §3.2a |
| 3 | Timing tower | 0 | 84 | 360 | 520 | Header 36 + column header 24 + **12 rows × 36** = 492, padding 14 top and bottom |
| 4 | Track map | 360 | 84 | 560 | 520 | Title 32; SVG area 536 × 464 (the viewBox 1000 × 880 scales to 527 × 464); pop-up slot |
| 5 | Your car | 920 | 84 | 360 | 400 | §3.2c |
| 6 | Pit call | 920 | 484 | 360 | 316 | §3.2c, with the BOX THIS LAP button at **320 × 56** |
| 7 | Race control log | 0 | 604 | 460 | 196 | Title 28 + **7 lines × 22** = 182, padding 7 top and bottom |
| 8 | Radio card | 460 | 604 | 460 | 196 | Headline row 40 + transcript title 18 + 5 lines × 22 = 168, padding 14 top and bottom |

**Proof that the union is 1280×800:**
- Rows y 0–48 and 48–84 span the full width.
- For y 84–604, the widths are 360 + 560 + 360 = 1280. The right column then continues as box 5 (84–484)
  and box 6 (484–800).
- For y 604–800, the widths are 460 + 460 + 360 = 1280.
- Areas: 61 440 + 46 080 + 187 200 + 291 200 + 144 000 + 113 760 + 90 160 + 90 160 = **1 024 000 =
  1280 × 800**. No region extends past x = 1280 or y = 800.

**Implementation rules that keep it inside 1280×800.**
- The race screen is a `position: relative` container exactly 1280 × 800 px. The eight regions are
  `position: absolute` boxes with the numbers in the table. The table is the source of truth. Any other
  CSS (for example a grid) is acceptable only if it produces exactly these boxes.
- `box-sizing: border-box` on every region, so borders and padding stay inside the box.
- Text that does not fit is cut with `text-overflow: ellipsis` on one line, and the full text goes in a
  `title` tooltip. No region scrolls, and no region grows.
- At viewports larger than 1280×800 the dashboard stays 1280×800 and is centred, with the page colour
  around it. Larger screens are not stretched, so the layout is identical everywhere it is tested.

**Top bar (box 1), left to right, all 32 px tall and vertically centred:**

| Element | x | w | Notes |
|---|---|---|---|
| `LAP n / total` | 16 | 112 | Bold 16 px. Total = race distance in laps (M4). |
| Lap progress bar | 136 | 220 | 12 px tall, as in v4 |
| `[❚❚ PAUSE]` / `[▶ RESUME]` | 372 | 100 | Space |
| `[▶ NORMAL]` | 480 | 100 | N |
| `[▶▶ FAST]` | 588 | 100 | F |
| `[♪ SOUND ON]` / `[♪ MUTED]` | 900 | 124 | M |
| `[VOICE ON]` / `[VOICE OFF]` / `[VOICE N/A]` | 1032 | 108 | V |
| `[ABANDON ✕]` | 1148 | 116 | confirm, as in v4 |

The v4 flag text in the top bar moves to the banner (box 2).

**Kept from v4 §3.2 with the same behaviour and DOM ids where they exist:** the lap counter and progress
bar; PAUSE / NORMAL / FAST and their keys; ABANDON; sound and voice toggles (M, V); the tower with
INT/GAP and G; the map and its pop-up slot; the radio card; the whole Your car panel; the whole Pit call
box with B and 1/2/3; the wear-bar colour rule and the `warn` values. All shortcuts are ignored while focus
is in a form field, as in v4. New key: **E** = SET TYRE (§3.2c). It does not clash with Space, N, F, B,
1/2/3, M, V or G.

#### 3.2a Flag banner and yellow track outline [v5, new]

**Banner (box 2).** One full-width strip, 36 px tall, bold 16 px capitals. It always shows a **shape
icon, the flag name in words and a background colour**, so colour is never the only cue.

| Flag state of the running lap (M11) | Banner text (left, x 16) | Background | Text colour | Contrast |
|---|---|---|---|---|
| Green | `● GREEN FLAG` | `#3FCF6E` | `#0B0F14` | 9.48 : 1 |
| First green lap after an SC or VSC | `● GREEN FLAG — RESTART` | `#3FCF6E` | `#0B0F14` | 9.48 : 1 |
| SC, 2 or more laps left including this one | `■ SAFETY CAR — n LAPS LEFT` | `#FFB020` | `#111111` | 10.33 : 1 |
| SC, last lap | `■ SAFETY CAR IN THIS LAP` | `#FFB020` | `#111111` | 10.33 : 1 |
| VSC, 2 or more laps left | `◆ VIRTUAL SAFETY CAR — n LAPS LEFT` | `#FFD23F` | `#111111` | 13.08 : 1 |
| VSC, last lap | `◆ VSC ENDING` | `#FFD23F` | `#111111` | 13.08 : 1 |

- **Right side of the banner** (right-aligned, x up to 1264, same colours): `Pit loss now {s} s ({FLAG})`,
  where `{s}` is the pit loss for the running lap's flag state (M5a / M5b / M5c, 1 decimal) and `{FLAG}`
  is `GREEN`, `SC` or `VSC`.
- **Laps left n:** the neutralisation's end lap minus the running lap, plus 1 (M11). The model fixes the
  end lap of an SC and of a VSC when it is deployed, so n is always known.
- **When it changes:** at the **lap boundary** (§2 step 7), in the same frame as the tower update and
  before any overlay opens. The banner always describes the lap whose progress bar is filling (or about
  to fill while an overlay is open). So for an SC deployed for lap N+1, the amber banner appears at the end
  of lap N, behind the SC overlay. The restart banner shows for the whole first green lap, then becomes
  `● GREEN FLAG` at the next boundary.
- **Motion:** §10a.
- **Screen readers:** the banner is an `aria-live="assertive"` region, so the flag change is announced.

**Yellow track outline (map, box 4).**
- **Green:** the track line is `#66738C` (v4 §3.5).
- **SC laps:** the whole track line is `#FFB020` (non-text contrast 9.94 : 1 on the map background).
- **VSC laps:** the whole track line is `#FFD23F` (12.58 : 1).
- Width stays 14 units. The pit lane stays dashed `#5F6B80`. It never turns yellow.
- **Text cue:** the map title reads `TRACK MAP — PORT AURELIA · SC` or `· VSC` in the matching colour on
  the panel (amber 9.56 : 1, yellow 12.11 : 1). On green it has no suffix.
- **Timing:** the outline changes in the same frame as the banner.

#### 3.2b Race control log [v5, new]

**Place:** box 7, bottom left, 460 × 196. Title `RACE CONTROL (newest first)`.

**Order and size.**
- **Newest first.** Entries are grouped by the lap boundary that produced them. The newest boundary is at
  the top. Inside one boundary, entries are also newest first, so consequences sit above their causes.
  Top to bottom: FASTEST LAP, SAFETY CAR / VSC / GREEN FLAG, **RETIRED, PIT, PUNCTURE** [v9: RETIRED moved
  above PIT and PUNCTURE]. Read bottom-up, a boundary's lines are in the order things happened. The model
  retires a car only after that lap's lap-time and pit accounting are complete (model-spec-v7), so a
  retirement is newer than that lap's stops and punctures.
- **At most 7 lines visible.** One entry is one line of 22 px. Older entries drop off the bottom. The log
  never scrolls. The game keeps the last 200 entries in memory for the result screen (§3.4 "YOUR RACE"),
  and nowhere else shows them.
- **Line layout:** `L{n}` in muted text (40 px) · category label in bold, in its colour (100 px) · the
  message in `#F1F4F8`, one line with an ellipsis and the full text in `title`.
- **Player lines:** an entry about car #7 has a 3 px `#8B5CF6` bar on its left edge and `►` after the code.

**Entry templates.** `{CODE}` and `{Surname}` come from the roster (§3.6a). Compounds are written `Soft`,
`Medium`, `Hard`. Times have 1 decimal unless stated.

| Event (model topic) | `L{n}` is | Label | Label colour (on `#141A22`) | Message template |
|---|---|---|---|---|
| DNF (M13) | lap retired | `RETIRED` | `#FF7A7A` 6.93 : 1 | `{CODE} {Surname} — {reason}. Out on lap {n}.` `{reason}` is `mechanical` or `puncture damage` (Appendix C M13). |
| Puncture (M14) | lap of the puncture | `PUNCTURE` | `#FF9F5A` 8.63 : 1 | `{CODE} {Surname} — puncture on {Compound}. Pitting.` `{Compound}` is the set the car had at the previous boundary. With a puncture DNF the line ends `Out.` instead of `Pitting.`, and the RETIRED line follows. |
| SC deployed (M11, M12) | first SC lap | `SAFETY CAR` | `#FFB020` 9.56 : 1 | `Deployed — incident, {CODE}. Pit loss {M5b} s.` when the deploy event names a car. Otherwise `Deployed — incident on track. Pit loss {M5b} s.` |
| SC last lap (M11) | that lap | `SAFETY CAR` | `#FFB020` 9.56 : 1 | `In this lap.` |
| VSC deployed (M11, M12) | first VSC lap | `VSC` | `#FFD23F` 12.11 : 1 | `Virtual safety car — incident, {CODE}.` (or `— incident on track.`, as for the SC) ` Gaps frozen. Pit loss {M5c} s.` |
| VSC last lap (M11) | that lap | `VSC` | `#FFD23F` 12.11 : 1 | `Ending this lap.` |
| Back to green (M11) | first green lap | `GREEN FLAG` | `#3FCF6E` 8.63 : 1 | `Track clear. Racing resumes.` |
| Pit stop (M15) | in-lap | `PIT` | `#A9B3C1` 8.25 : 1 | `{CODE} {Old} → {New} · {loss} s` plus ` (SC)` or ` (VSC)` when the in-lap was neutralised. `{loss}` is the loss the model charged. |
| Fastest lap (mapping, M19) | lap set | `FASTEST LAP` | `#B9A2FF` 8.06 : 1 | `{CODE} {m:ss.sss}`. Same rule as pop-up E4: logged from lap 3 on, strictly faster only. |

#### 3.2c Your car panel and pit call, with the engineer suggestion [v5]

**Your car (box 5, 360 × 400).** Rows of 24 px with a 96 px label column, top to bottom:

| Row | Content | Source |
|---|---|---|
| Title | `YOUR CAR — #7 T. VARGA` | roster |
| Position | `P3 (grid P4 ▲1)`: `race_position` and `grid_position`, both 1-based and shown as is (▼ for lost, nothing for equal). After a retirement (`race_position` is `null`): `OUT (lap n)`. | M15, M3 |
| Tyre | compound icon, name, `age k` | M15 |
| **Wear vs cliff** (56 px) | **Bar** 220 × 14: fill = age ÷ stint life, capped at 100 %, colour by the v2 GREEN / AMBER / RED rule. **Cliff marker**: a 2 px `#F1F4F8` vertical line 22 px tall at x = cliff lap ÷ stint life of the bar width (capped at 100 %), with the muted label `cliff` under it. **Text**: `GREEN`, `AMBER · Cliff in k laps` or `RED · PAST CLIFF +k laps`, where k is the distance between age and cliff lap. After a puncture (M14): `PUNCTURE` in `#FF9F5A` until the stop. | M15, M17 |
| Last lap | `1:32.418 (+0.21)`: the delta to the previous lap, as in v4 | M15 |
| Best lap | `1:31.902 (L14)`: the car's own best lap and the lap it was set | M15 |
| Ahead | `P2 DEL Delacroix +0.7 s`: the car directly ahead and the player's interval to it. The leader shows `— leading —`. | mapping `interval_s` (M19) |
| Behind | `P4 LIN Lindqvist 0.9 s`: the car directly behind and its interval to the player. The last running car shows `—`. Retired cars are skipped. | M19 |
| Fuel | as in v4 | M16 |
| Stops | `Stops 0 · Used M` | M15 |
| Rule badge | v4 §4 D6, unchanged | — |

The total is 32 (title) + 8 × 24 (rows) + 56 (wear) + 28 (badge) = 308 px, plus 24 px padding = 332 px, which fits 400.

**Pit call (box 6, 360 × 316).** Positions are relative to the box's top-left corner.

| Element | x, y, w, h | Content |
|---|---|---|
| Title | 12, 8, 336, 24 | `PIT CALL` |
| **Engineer suggestion line** | 12, 36, 336, 40 | See below |
| Next tyre | 12, 84, 336, 40 | `Next tyre [S] [M] [H]`, 3 icon buttons, keys 1/2/3 (v4) |
| **Rejoin preview** | 12, 132, 336, 28 | `Rejoin P5 if you box now` + muted ` · loss 12.0 s (SC)` |
| **BOX THIS LAP** | 20, 172, **320, 56** | Primary button: `#36C2FF` background, `#05131C` bold 20 px text (9.24 : 1), label `BOX THIS LAP (B)`. When armed: `#3FCF6E` background, `#0B0F14` text (9.48 : 1), label `BOX ARMED ✔ — {Compound}`. Disabled: `#263142` background, muted text, with the v4 tooltip. |
| Cancel | 20, 240, 320, 36 | `[ CANCEL BOX ]`, shown only while armed (v4 D4) |
| (spare) | 12, 284, 336, 20 | — |

**Rejoin preview.**
- **Text:** `Rejoin P{k} if you box now`, then ` · loss {s} s ({FLAG})` in muted text.
- **Value:** `k` is the model's rejoin preview for the player car (M9), using the pit loss for the running
  lap's flag state (M5a/b/c). The UI does not compute it.
- **Update:** at every lap boundary (§2 step 6), and also when the flag state changes (the same boundary).
- **Shown on every difficulty.** v4 hid it on HARD. That rule is removed, because brief item 7 asks for
  the preview.
- **Last lap:** replaced by `No stops on the last lap`. **After a retirement:** the whole pit call box is
  disabled and reads `Retired`.

**Engineer suggestion line.**
- **Position:** pit call box, directly above Next tyre (row above).
- **Layout:** a label `ENGINEER ▸` in `#FFB020` (9.56 : 1), the text in bold `#F1F4F8` (15.86 : 1), and a
  small `[SET TYRE] (E)` button (88 × 28) on the right.
- **Content:** only the output of the Race Engineer's suggestion rule (M10) for the player car. The
  design writes no logic of its own: no thresholds, no tie-breaks, no fallback advice.
- **Templates** (the only design-owned part):

| Model output (M10) | Text |
|---|---|
| Any action other than stay out | `Box lap {L} for {Compound}`, where L is the target lap. The model's target lap is always the lap that starts at this boundary, so the whole text is shown in `#FFB020` and means "box this lap". Example: after lap 14, `Box lap 15 for Medium`. |
| Stay out | `Stay out` |

  The reason code is not shown as text. A retired result hides the line (see below).

- **Update moment:** once per lap, at the boundary (§2 step 6), after the model step and AI decisions and
  in the same frame as the tower. It never changes mid-lap. When the text differs from the previous lap's,
  the line is highlighted for 1 s (§10a).
- **SET TYRE:** sets Next tyre to the suggested compound. It does **not** arm a box. It is hidden for
  `Stay out`. Key **E**.
- **Shown on every difficulty.** Hidden after the player retires.
- **Radio:** R19 (§3.9a) speaks it when the target lap is the next lap.

### 3.3 Overlays — lights out, SC, VSC, retired [v5]

*[v5] Replaces v4 §3.3. The lights-out and SC overlays keep their v4 buttons and keys. The VSC and
"retired" overlays are new.*

All overlays are 520 px wide, centred in the viewport (x 380), at most 300 px tall, so they stay inside
1280×800. They dim boxes 3–8 to 40 % but leave the flag banner (box 2) at full strength. Only one overlay
shows at a time. The precedence is in §2 step 7.

```
 ┌──────────────────────────────────────────────┐  ┌──────────────────────────────────────────────┐
 │ LIGHTS OUT ON YOUR CALL                      │  │ ■ SAFETY CAR DEPLOYED — LAP 31               │
 │ Starting on (M) MEDIUM · Grid P4             │  │ Incident: BAT                                │
 │ Plan: (M) → (H) · box L19–L26                │  │ Pit loss this lap ~12.0 s instead of ~23.0 s │
 │ Tip: press B or click BOX THIS LAP to pit    │  │ The field will bunch up behind the SC:       │
 │              [ ▶ GO ]                        │  │ every gap closes to about a second.          │
 └──────────────────────────────────────────────┘  │ SC out for 4 laps · Rejoin P4 if you box     │
                                                   │ [ BOX + RESUME ]      [ STAY OUT + RESUME ]  │
                                                   └──────────────────────────────────────────────┘
 ┌──────────────────────────────────────────────┐  ┌──────────────────────────────────────────────┐
 │ ◆ VIRTUAL SAFETY CAR — LAP 17                │  │ ✕ RETIRED — LAP 34                           │
 │ Incident on track                            │  │ #7 Theo Varga: mechanical.                   │
 │ Pit loss this lap ~17.0 s instead of ~23.0 s │  │ Your race is over. Halcyon still has #8      │
 │ Everyone slows down: the gaps stay frozen.   │  │ Kai Lindqvist running in P6.                 │
 │ VSC for 2 laps · Rejoin P6 if you box        │  │ [ WATCH TO THE FINISH ] [ SKIP TO RESULTS ]  │
 │ [ BOX + RESUME ]      [ STAY OUT + RESUME ]  │  └──────────────────────────────────────────────┘
 └──────────────────────────────────────────────┘
```

| Overlay | Opens | Values (source) | Buttons (each at least 200 × 44) |
|---|---|---|---|
| Lights out | On START RACE | starting tyre, grid position (M3), plan (§3.1) | **[ ▶ GO ]** (Space): starts the lap-1 tick at Normal, as in v4 |
| SC | Boundary where an SC begins on the next lap, auto-pause | `Incident: {CODE}` if the deploy event names a car, else `Incident on track` (M12), pit losses M5b and M5a, SC length (M11), rejoin preview (M9) | **[ BOX + RESUME ]**: arms a box for the coming (SC) lap with the selected Next tyre, then resumes. **[ STAY OUT + RESUME ]**: resumes. Same as v4. |
| VSC | Boundary where a VSC begins on the next lap, auto-pause | incident line as for the SC (M12), pit losses M5c and M5a, VSC length (M11), rejoin preview (M9) | Same two buttons, same behaviour, for the coming VSC lap |
| Retired | Boundary after the lap on which car #7 retired (M13) | lap, reason word (M13), the teammate's position or "also out" | **[ WATCH TO THE FINISH ]**: resumes at the current speed, with the pit call disabled. **[ SKIP TO RESULTS ]**: runs the remaining laps with the model at once, with no animation and no audio, then shows Results. |

The values in the overlay mock-ups above are **mock data, non-normative**. Their pit losses match `params-v3.json`. The SC overlay's bunching sentence is fixed text. The game does not compute it.

### 3.4 Screen C — Results [v5]

*[v5] Replaces v4 §3.4. Kept: the TARGET MET / MISSED banner, the classification, the score breakdown,
the YOUR RACE line, RACE AGAIN and CHANGE SETUP. New: grid → finish, points, DNF rows, the tyre-strategy
chart and the position chart.*

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                     ★ TARGET MET — P4 ★          (or: TARGET MISSED — P7 / RETIRED — TARGET MISSED)│
│        Port Aurelia GP · NORMAL · team target P5 or better · 10 pts · Halcyon Racing 18 pts         │
├─────────────────────────────────────────────────┬──────────────────────────────────────────────────┤
│ CLASSIFICATION                                  │ TYRE STRATEGY            (S) (M) (H)  ▒ SC  ▨ VSC│
│ P  ▌ Driver       Team     Grid→Fin  Gap   St Pts│        ▒▒▒      ▨▨                              │
│ 1  ▌ OKA Okafor   Vireo     1 → 1   1:16:41.3 2 20│ 1 OKA [S14 ][  M18   ][  S18   ]               │
│ 2  ▌ DEL Delacroix Kestrel  2 → 2 ─   +3.6   1 15│ 2 DEL [   M23     ][    H27      ]             │
│ 3  ▌ HOL Hollander Ardent   6 → 3 ▲3  +8.9   1 12│ 3 HOL [S12][      H38           ]              │
│ 4 ►▌ VAR Varga    Halcyon   4 → 4 ─  +10.7   1 10│►4 VAR [   M24     ][    H26      ]  (violet)   │
│ ...                                             │ ...                                              │
│ 11 ▌ KER Kerrigan Talon    12 → 11 ▲1 +1 LAP 2  0│ 11 KER [  M20  ][ H20 ][ M10]                    │
│ —  ▌ BAT Batista  Vireo     9 → DNF  L20 mech. 0 0│ — BAT [  S15  ][M5]✕ L20                         │
├─────────────────────────────────────────────────┼─────────────────────────────────────────────────┤
│ YOUR POSITION BY LAP — #7 VARGA                 │ SCORE   Cars beaten 8 × 100 = 800                │
│ P1 ┤      ▒▒▒▒        ▨▨                         │         Positions gained 0 × 50 = 0              │
│ P4 ┤───●──▒──●──────▨▨───────●────────           │         Target met = 300 · ×1.5 = 1 650  NEW BEST│
│ P8 ┤      ▒▒▒▒   P    ▨▨                         │ YOUR RACE: 1 stop under safety car on lap 31...  │
│P12 ┼────┬────┬────┬────┬────┬── Lap              │ Plan (M)→(H) L19–L26 · Race M24 → H26 · on plan │
│    0   10   20   30   40   50                   │ [ RACE AGAIN ↻ ]          [ CHANGE SETUP ]       │
└─────────────────────────────────────────────────┴─────────────────────────────────────────────────┘
```
(**Mock data, non-normative.** Illustrative values only. Real values come from the sim.)

**Pixel boxes at 1280×800.**

| Region | x, y, w, h |
|---|---|
| Verdict | 0, 0, 1280, 96 |
| Classification | 0, 96, 640, 476 |
| Tyre-strategy chart | 640, 96, 640, 476 |
| Position chart | 0, 572, 640, 228 |
| Score, YOUR RACE, buttons | 640, 572, 640, 228 |

Areas: 122 880 + 2 × 304 640 + 2 × 145 920 = 1 024 000 = 1280 × 800.

**Verdict.**
- Line 1 (bold 28 px):
  - `★ TARGET MET — P{k} ★` in `#3FCF6E` (9.48 : 1 on the page).
  - Otherwise `TARGET MISSED — P{k}` in `#FF7A7A` (7.61 : 1 on the page).
  - If the player retired: `RETIRED — TARGET MISSED`.
- Line 2 (muted): `Port Aurelia GP · {DIFFICULTY} · team target P{t} or better · {pts} pts · Halcyon Racing {team pts} pts`.
- The target per difficulty is a game rule (§7).

**Classification (12 rows × 30 px).**
- **Order:**
  1. Classified cars that met the 2-compound rule, in the model's finishing order (M20).
  2. The player's car if it broke the rule, with the tag `RULE` (as in v4).
  3. Retired cars, in the order of the model's classification (M20): earlier retirement lap first,
     then lower cumulative time, then the better qualifying position.
- **Columns:**
  - **P**: the classified position, or `—` for a DNF.
  - **▌**: team stripe.
  - **Driver**: `CODE Surname`. The player gets ► and the violet row.
  - **Team**: the short team name.
  - **Grid→Fin**: `{grid} → {finish}`, followed by `▲k`, `▼k` or `─`. `{grid}` is `grid_position` (1-based, as is). For a DNF: `{grid} → DNF`.
  - **Gap**:
    - P1: the total race time `h:mm:ss.s`.
    - Others: `+s.s`, or `+n LAP(S)` when the model's classification says the car was lapped (M20).
    - DNF: `L{n} {reason}`.
  - **St**: stops.
  - **Pts**: from the points table (§7).
- **Text colours:** DNF rows are in muted text (8.25 : 1). Lapped rows are normal.

**Tyre-strategy chart (every car).**
- **Rows:** one bar row per car, in classification order, 28 px per row (12 × 28 = 336 px).
- **Row label:** 90 px, `P{k} CODE`. The player's label is bold with ►, and the row background is `#2B2147`.
- **X axis:** laps 0 to the race distance (M4), with a tick and label every 10 laps and the axis title
  `Lap`. The plot width is 510 px, so one lap is 510 ÷ race laps px.
- **Stints:** one rectangle per stint, 20 px tall, filled with the compound colour.
  - A stint runs from its first lap to its in-lap, inclusive. The in-lap counts for the old tyre, as in
    the v4 `M24 → H26` notation.
  - Stints are separated by a 2 px gap in the panel colour.
  - **Label inside:** `{Letter}{laps}`, e.g. `M24`, bold 12 px `#0B0F14` (S 4.91 / M 13.31 / H 17.42 : 1),
    when the rectangle is 28 px or wider. Otherwise no label.
  - **Tooltip:** every rectangle has the `title` `{Compound}, laps a–b ({n} laps)`.
- **DNF:** the bar ends at the retirement lap, followed by `✕ L{n}` in `#FF7A7A`.
- **SC / VSC laps:** vertical bands behind the bars across the whole plot height.
  - SC: `#FFB020` at 18 % opacity, with the label `SC` above the plot in `#FFB020`.
  - VSC: `#FFD23F` at 10 % opacity plus 45° hatch lines (`#FFD23F` at 35 %, 6 px apart), with the label
    `VSC`. The hatch and the label make SC and VSC distinct without colour.
- **Legend** (top right): `(S) Soft (M) Medium (H) Hard ▒ SC ▨ VSC`.

**Position chart (player car).**
- **Plot area:** x 48–616, y 36–196 inside the box.
- **Y axis:** position, **P1 at the top** to P12 at the bottom, 160 ÷ 11 px per place. Labels `P1`, `P4`,
  `P8`, `P12`, and a faint `#263142` grid line for every position.
- **X axis:** lap 0 (grid) to the last lap, with ticks every 10 laps and the title `Lap`.
- **Line:** 2 px `#B9A2FF` (8.06 : 1 on the panel; 5.57 : 1 on an SC band; 6.48 : 1 on a VSC band). Each
  point is the player's position after that lap (M15). Lap 0 is `grid_position` (M3, 1-based).
- **Pit laps:** a hollow `#F1F4F8` circle of radius 4 on the in-lap, with a small `P` above it.
- **SC / VSC laps:** the same shaded bands and labels as the strategy chart.
- **Retirement:** the line ends at the retirement lap with `✕`.
- **Title:** `YOUR POSITION BY LAP — #7 VARGA`.
- **Data:** the UI records each boundary's model output (M15) during the race. Nothing is recomputed.

**Score, YOUR RACE, buttons.**
- **Score breakdown:** v4 §7 rule, with the 12-car changes in §7.
- **YOUR RACE line:** the first matching rule.
  1. The player retired: `Retired on lap {n}: {reason}.`
  2. The player broke the rule: v4 text.
  3. Stopped under an SC: v4 text, with Y = M5a − M5b.
  4. Stopped under a VSC: `…stop under VSC on lap {n} saved ~{Y}s`, with Y = M5a − M5c.
  5. Had a puncture: `Puncture on lap {n} on {Compound}.`
  6. Ran more than 3 laps past the cliff: v4 text.
  7. Otherwise: `Clean race: N stop(s).`
- **Plan vs race line:**
  - `Plan {strategy} {windows} · Race {stints} ·` followed by `on plan` or `off plan`.
  - "On plan" means the compounds match the plan and every stop lap fell inside its window.
  - With no planner row selected, it reads `Own plan · Race {stints}`.
- **[ RACE AGAIN ↻ ]:** same difficulty, tyre and plan, with a new seed. It goes to Screen A2, because a
  new seed means a new qualifying.
- **[ CHANGE SETUP ]:** goes to Screen A.

### 3.5 Track map: Port Aurelia circuit geometry [v3]

**Coordinate system.** Points are normalised `(x, y)` in [0, 1] on a **square** grid, with x
to the right and y **down** (SVG convention). The map is drawn as an SVG with
`viewBox="0 100 1000 880"`, where a point is drawn at (1000·x, 1000·y). The scale is equal on
both axes, so distances are not distorted. The SVG scales to fit the map column and keeps its
aspect ratio (`preserveAspectRatio="xMidYMid meet"`).

**Circuit.** The circuit is a closed polyline P0 → P1 → … → P21 → P0 with straight segments.
It is drawn with `stroke-linejoin: round` and `stroke-linecap: round`, so the corners appear
rounded. The direction of travel is P0 → P1 (rightward along the main straight), which makes the
loop run anticlockwise on screen.

**Lap fraction.** The lap fraction of any point on the circuit is its arc length from P0 along
the polyline, divided by the total length. Arc length is measured in normalised units; the
total is 3.0892. Fraction 0 is the start/finish line at P0. `track-mapping.md` supplies each
car's lap progress `p_i` (Appendix B). The map converts `p_i` to (x, y) by walking that fraction of
the arc length along this polyline.

| Pt | x | y | Lap fraction | Note |
|---|---|---|---|---|
| P0 | 0.30 | 0.85 | 0.0000 | **Start/finish line**; pit box alongside (Q2) |
| P1 | 0.78 | 0.85 | 0.1554 | End of main straight (the "Quay Straight") |
| P2 | 0.88 | 0.80 | 0.1916 | T1 |
| P3 | 0.90 | 0.68 | 0.2309 | T2 |
| P4 | 0.82 | 0.60 | 0.2676 | T3 |
| P5 | 0.86 | 0.48 | 0.3085 | kink (not counted) |
| P6 | 0.92 | 0.36 | 0.3519 | T4 |
| P7 | 0.90 | 0.22 | 0.3977 | T5 entry |
| P8 | 0.80 | 0.15 | 0.4372 | **T5 "Harbour Hairpin"** apex |
| P9 | 0.68 | 0.20 | 0.4793 | T5 exit |
| P10 | 0.60 | 0.32 | 0.5260 | T6 |
| P11 | 0.50 | 0.36 | 0.5609 | T7 |
| P12 | 0.42 | 0.28 | 0.5975 | T8 ("Lighthouse Esses", T7–T9) |
| P13 | 0.34 | 0.32 | 0.6264 | T9 |
| P14 | 0.22 | 0.22 | 0.6770 | T10 entry |
| P15 | 0.10 | 0.24 | 0.7164 | T10 |
| P16 | 0.06 | 0.36 | 0.7573 | T11 entry |
| P17 | 0.10 | 0.50 | 0.8045 | T11 |
| P18 | 0.20 | 0.56 | 0.8422 | T12 |
| P19 | 0.16 | 0.70 | 0.8893 | kink (not counted) |
| P20 | 0.10 | 0.80 | 0.9271 | T13 |
| P21 | 0.16 | 0.86 | 0.9546 | T14 (final corner onto the main straight) |

**Corners: 14 (T1–T14).** A corner is counted where the heading changes by 30° or more, or
where adjacent vertices form one corner. The sequence of turn directions is:

**L L R L L R R L R L L R L L**

where L = left and R = right as seen by the driver. The **T** labels are drawn in the muted
text colour (§3.6) at a 16-unit font size, 30 units outside the track, at the listed vertices.
Labelling the corners is optional. If it is done, every one of T1–T14 is labelled.

**Pit lane.** A separate polyline Q0 → Q4, drawn outside the loop, below the main straight:

| Pt | x | y | Lap fraction (on the circuit) | Pit-lane fraction | Note |
|---|---|---|---|---|---|
| Q0 | 0.12 | 0.82 | **0.9363** (`pitEntryFraction`) | 0.0000 | **Pit entry**: lies on segment P20→P21 |
| Q1 | 0.15 | 0.91 | — | — | |
| Q2 | 0.30 | 0.93 | — | 0.4086 | **Pit box** (level with the S/F line) |
| Q3 | 0.55 | 0.93 | — | — | |
| Q4 | 0.62 | 0.85 | **0.1036** (`pitExitFraction`) | 1.0000 | **Pit exit**: lies on segment P0→P1 |

- **Pit-lane fractions** (the mapping's lane progress `r` ∈ [0,1]) use arc length along Q0→Q4, which is 0.6025 normalised units long.
- **Track length between the same points:** on the circuit, Q0 → P0 → Q4 is 0.5169 units.
- **Wrap past S/F:** the pit lane spans the start/finish line. A car leaves the circuit at lap
  fraction 0.9363 and rejoins at 0.1036 of the next lap.
- **Timing:** how a car's time is spread along the pit lane, and therefore where its dot is on
  Q0→Q4 at a given moment, is defined in `track-mapping.md` (its pit-lane section: at lane
  progress `r` the display delay is `delay_s = r * P_s`). This doc
  only supplies the geometry.

**Other drawn elements** (sizes are in viewBox units):

| Element | Drawing |
|---|---|
| Track | 14 units wide, colour `#66738C` |
| Pit lane | 6 units wide, dashed 14/10, colour `#5F6B80` |
| Start/finish line | 4-unit white (`#F1F4F8`) bar across the track at P0, with the label "S/F" in muted text |
| Pit box | small "PIT" label at Q2 |
| Map background | `#10161E` |

**Real-circuit check (originality).** The layout was built from scratch, point by point, for
this game.
- **What was checked:** I compared the turn-direction sequence above, the corner count (14),
  the relative length of the main straight (15.5 % of the lap, ending in a two-part left), the
  hairpin at the far end and the R-L-R esses. I compared them against every circuit layout I
  know from recent and historic top-level calendars, as drawn and also mirrored and rotated.
- **Result:** none has this sequence of features.
- **Limitation:** this was a comparison against memory, not a pixel overlay against
  real maps. The Steward may repeat the check.
**[v5] Note on §3.5.** The geometry, the pit lane and the lap fractions are unchanged. On the dashboard
the map sits in box 4 (§3.2): its SVG area is 536 × 464 px, and the `viewBox` scales to 527 × 464 px. The
track line's colour changes under SC and VSC as defined in §3.2a. Under the SC the dots close up on screen
because the mapping v2 positions them from the bunched gaps (M19). The map draws what the mapping gives
and adds no motion of its own.

### 3.6 Markers, team colours and contrast [v3]

**Team colours.** All six are fictional. Each car's 3-letter code is used on the map and in the tower.

| Slot | Team | Code | Colour | Name |
|---|---|---|---|---|
| 0 | Halcyon Racing (player) | VAR | `#8B5CF6` | violet |
| 1 | Vireo Motorsport | OKA | `#E0B12E` | gold |
| 2 | Kestrel GP | DEL | `#8A9A2B` | olive |
| 3 | Ardent Racing | HOL | `#D46BD8` | orchid |
| 4 | Corvid Engineering | BRA | `#A8774E` | bronze-brown |
| 5 | Talon Works | MOR | `#E3D5B8` | sand |

**How copying real liveries was avoided.**
1. I listed the signature hues of current and recent top-level team liveries: pure red,
   papaya orange, teal/turquoise, cyan/light blue, royal and navy blue, racing green, neon
   green, pink, burgundy, and silver/white/black.
2. Every colour here was picked from the **hue gaps** between those (gold/olive 45–75°,
   violet/orchid 260–300°), or as a **low-saturation earth tone** (bronze-brown, sand) that no
   team uses as its main colour.
3. Each team uses one flat colour with **no secondary livery colour, pattern or logo**, so no
   real two-tone livery can be reproduced.
4. The codes and team names are the fictional ones from v2.

**Car dots.**
- **Rivals:**
  - A circle of radius 11 in the team colour, with a 2-unit outline in the map background
    colour `#10161E` so that touching dots stay separable.
  - A text label with the 3-letter code, size 18, colour `#F1F4F8`, placed 16 units up and
    right of the dot.
  - **Overlapping labels:** if two dots are less than 30 units apart, only the label of the car
    ahead in race order is shown. The player's label is always shown.
- **Player (highlight style):**
  - A circle of radius 15 in `#8B5CF6`, with a 3-unit white ring (`#F1F4F8`).
  - A halo ring of radius 26, 2-unit stroke in `#8B5CF6` at 50 % opacity, that pulses (§10).
  - The label `VAR ►` is bold.
  - The player's dot is drawn last, so it sits on top of other dots.
  - In the tower, the player's row has the background `#2B2147` and a ► after the name.
- **Pitting car:** while a car's dot is on the pit lane, its label reads `CODE PIT`.
- **Tooltip:** every dot has an SVG `<title>` reading `CODE · P k · lap fraction 0.xxx`, which
  is `p_i` from `track-mapping.md` to 3 decimals. QA uses it (test B1).
- **Safety-car marker:**
  - A rounded rectangle 44 × 26 (corner radius 6) in amber `#FFB020`, with the text "SC" in
    bold 16 in `#111111`.
  - It is drawn above all dots.
  - It is shown only while `track-mapping.md`'s safety-car section says the SC is on track.
    Its position comes from that section: this doc defines only how the marker looks.

**Contrast.** Text pairs must reach 4.5:1 (WCAG AA). Non-text marks must reach 3:1 (WCAG
1.4.11). The ratios were computed with the WCAG 2 relative-luminance formula.

| Use | Foreground | Background | Ratio |
|---|---|---|---|
| Body text on page | `#F1F4F8` | `#0B0F14` | 17.42 |
| Text on panels / tower | `#F1F4F8` | `#141A22` | 15.86 |
| Muted text on panels | `#A9B3C1` | `#141A22` | 8.25 |
| Muted text on page | `#A9B3C1` | `#0B0F14` | 9.07 |
| Player row text | `#F1F4F8` | `#2B2147` | 13.49 |
| Player row muted text | `#C9CFDA` | `#2B2147` | 9.51 |
| Tyre icon **S** letter | `#0B0F14` | `#E5484D` | 4.91 |
| Tyre icon **M** letter | `#0B0F14` | `#FFD23F` | 13.31 |
| Tyre icon **H** letter | `#0B0F14` | `#F1F4F8` | 17.42 |
| `PIT` tag | `#0B0F14` | `#FFD23F` | 13.31 |
| SC marker / SC pop-up text | `#111111` | `#FFB020` | 10.33 |
| ▲ gained arrow | `#3FCF6E` | `#141A22` | 8.63 |
| ▼ lost arrow | `#FF7A7A` | `#141A22` | 6.93 |
| ENGINEER label | `#FFB020` | `#141A22` | 9.56 |
| DRIVER label | `#B9A2FF` | `#141A22` | 8.06 |
| RACE INFO label | `#A9B3C1` | `#141A22` | 8.25 |
| Pop-up text | `#F1F4F8` | `#1C2430` | 14.16 |
| Pop-up secondary text | `#A9B3C1` | `#1C2430` | 7.37 |
| Green flag text | `#3FCF6E` | `#0B0F14` | 9.48 |
| SC flag text | `#FFB020` | `#0B0F14` | 10.51 |
| Map dot labels | `#F1F4F8` | `#10161E` | 16.47 |
| Buttons | `#F1F4F8` | `#263142` | 11.89 |
| Active toggle segment | `#0B0F14` | `#F1F4F8` | 17.42 |
| *Non-text:* dots on map: VAR / OKA / DEL / HOL / BRA / MOR | team colour | `#10161E` | 4.29 / 9.08 / 5.83 / 5.97 / 4.68 / 12.53 |
| *Non-text:* track line / pit lane | `#66738C` / `#5F6B80` | `#10161E` | 3.80 / 3.38 |
| *Non-text:* team stripes on tower | team colour | `#141A22` | 4.13 / 8.74 / 5.61 / 5.74 / 4.51 / 12.06 |
| *Non-text:* player white ring on violet | `#F1F4F8` | `#8B5CF6` | 3.84 |

Team colour is never the only cue. Every dot and every tower row also carries the 3-letter
code, and every tyre icon carries its letter.
### 3.6a The 12-car field, teammate markers and new contrast pairs [v5, new]

*[v5] Replaces the v4 §3.6 "Team colours" table, which had one car per slot. The six team colours and
the method used to choose them are unchanged.*

**Roster.** 6 fictional teams × 2 cars. Car A is the team's first car and car B the second. The model
slot for each car is the one Appendix C (M1) lists against this team and car letter.

| Team | Colour | Car | No | Driver | Code | Controlled by |
|---|---|---|---|---|---|---|
| **Halcyon Racing** | `#8B5CF6` violet | A | **7** | **Theo Varga** | **VAR** | **The player** |
| Halcyon Racing | `#8B5CF6` | B | 8 | Kai Lindqvist | LIN | AI (the player's teammate) |
| Vireo Motorsport | `#E0B12E` gold | A | 3 | Lena Okafor | OKA | AI |
| Vireo Motorsport | `#E0B12E` | B | 12 | Aurelio Batista | BAT | AI |
| Kestrel GP | `#8A9A2B` olive | A | 11 | Marco Delacroix | DEL | AI |
| Kestrel GP | `#8A9A2B` | B | 15 | Henrik Saarela | SAA | AI |
| Ardent Racing | `#D46BD8` orchid | A | 22 | Rafe Hollander | HOL | AI |
| Ardent Racing | `#D46BD8` | B | 19 | Priya Raman | RAM | AI |
| Corvid Engineering | `#A8774E` bronze-brown | A | 5 | Sami Brandt | BRA | AI |
| Corvid Engineering | `#A8774E` | B | 21 | Dario Fenoglio | FEN | AI |
| Talon Works | `#E3D5B8` sand | A | 18 | Ines Moreau | MOR | AI |
| Talon Works | `#E3D5B8` | B | 26 | Ayla Kerrigan | KER | AI |

The six car-A drivers, numbers and codes are the v2–v4 ones. The six car-B drivers are new. All 12 codes
are distinct. The originality check is in §11a.

**Telling teammates apart.** The two cars of a team share the colour, so the code always tells them apart.
In addition:
- **Map:** a car-B dot has a hollow centre: a circle of radius 4 in the map background `#10161E` at its
  middle. Car-A dots are solid. The player keeps the v4 highlight style (radius 15, white ring, halo).
- **Tower:** a car-B row's team stripe is split, 6 px wide with a 2 px gap in the middle (two 2 px bars).
  Car A has a solid 6 px stripe.
- **Grid and results:** the same split stripe.

**Retired cars on the map.** Mapping v2 removes a retired car from the map right after its retirement
lap (M19), so it has no dot. A car slowed by a puncture is still active, and is drawn normally at the
position the mapping gives.

**[v5] New contrast pairs** (WCAG 2 relative-luminance formula. Text needs 4.5 : 1, non-text 3 : 1.)

| Use | Foreground | Background | Ratio |
|---|---|---|---|
| Banner GREEN text | `#0B0F14` | `#3FCF6E` | 9.48 |
| Banner SC text | `#111111` | `#FFB020` | 10.33 |
| Banner VSC text | `#111111` | `#FFD23F` | 13.08 |
| Map title `· SC` | `#FFB020` | `#141A22` | 9.56 |
| Map title `· VSC`, log label `VSC` | `#FFD23F` | `#141A22` | 12.11 |
| Log `RETIRED` | `#FF7A7A` | `#141A22` | 6.93 |
| Log `PUNCTURE`, wear text `PUNCTURE` | `#FF9F5A` | `#141A22` | 8.63 |
| Log `GREEN FLAG` | `#3FCF6E` | `#141A22` | 8.63 |
| Log `FASTEST LAP` | `#B9A2FF` | `#141A22` | 8.06 |
| Log `PIT`, DNF rows, `L{n}` tags | `#A9B3C1` | `#141A22` | 8.25 |
| Suggestion label `ENGINEER ▸` | `#FFB020` | `#141A22` | 9.56 |
| Suggestion text | `#F1F4F8` | `#141A22` | 15.86 |
| BOX THIS LAP | `#05131C` | `#36C2FF` | 9.24 |
| BOX ARMED | `#0B0F14` | `#3FCF6E` | 9.48 |
| Planner selected row / grid player row | `#F1F4F8` | `#2B2147` | 13.49 |
| Grid `TM` tag on a normal row | `#A9B3C1` | `#141A22` | 8.25 |
| Verdict TARGET MET | `#3FCF6E` | `#0B0F14` | 9.48 |
| Verdict TARGET MISSED / RETIRED | `#FF7A7A` | `#0B0F14` | 7.61 |
| Chart SC label | `#FFB020` | `#3E3522` (SC band) | 6.61 |
| Chart VSC label | `#FFD23F` | `#2C2C25` (VSC band) | 9.73 |
| Strategy bar letters S / M / H | `#0B0F14` | `#E5484D` / `#FFD23F` / `#F1F4F8` | 4.91 / 13.31 / 17.42 |
| *Non-text:* yellow outline SC / VSC | `#FFB020` / `#FFD23F` | `#10161E` | 9.94 / 12.58 |
| *Non-text:* position line on panel / SC band / VSC band | `#B9A2FF` | `#141A22` / `#3E3522` / `#2C2C25` | 8.06 / 5.57 / 6.48 |
| *Non-text:* strategy bars S / M / H on panel | compound | `#141A22` | 4.47 / 12.11 / 15.86 |
| *Non-text:* retired dot | `#5F6B80` | `#10161E` | 3.38 |

The SC band `#3E3522` is `#FFB020` at 18 % over `#141A22`. The VSC band `#2C2C25` is `#FFD23F` at 10 %
over `#141A22`. Both were computed as sRGB alpha blends and then measured. The script that computes every ratio
in this table is `output/game-designer/contrast-v5.py`. The v4 table above is unchanged.

### 3.7 Timing tower (broadcast) [v3]

There are 6 rows sorted by race order, as in v2. The columns, left to right:

| Column | Content |
|---|---|
| Δ | Position-change arrow (rule below) |
| P | Position |
| Stripe | 6 px wide, full-height bar in the team colour (§3.6) |
| Driver | `CODE Surname`, for example `OKA Okafor`. The player's row adds ► and the violet background. |
| Tyre | **Round icon**: an 18 px circle filled with the compound colour (S `#E5484D`, M `#FFD23F`, H `#F1F4F8`) with the letter **S/M/H** in bold `#0B0F14` in the centre, followed by the tyre age as in v2. Letter + colour, so colour is not the only cue. |
| Stops | Number of stops, as in v2 |
| INT / GAP | Depends on the toggle (below) |
| Tags | `PIT` tag (v2 rule). **★ FL** badge (in `#F1F4F8`) on the current holder of the race fastest lap, as given by `track-mapping.md`'s `fastestSlot` (time `fastestLap_s`). `RULE` is not shown live; it only appears on the result screen, as in v2. |

**Interval / gap toggle.**
- **Control:** a two-segment toggle `[ INT | GAP ]` in the tower header. The active segment
  uses the "active toggle" colours. Clicking a segment selects it. The **G** key flips between
  them.
- **Default:** **INT**, at the start of every race. The choice is not saved between page loads.
- **INT:** each car's interval to the car directly ahead, formatted `+s.s`. Above 60 s it reads
  `+m:ss.s`. The leader shows `LEAD`.
- **GAP:** the gap to the leader, formatted the same way. The leader shows `LEAD`.
- **Values:** INT shows `interval_s` and GAP shows `gap_s`, both from `track-mapping.md`'s
  derived-signals section. If that section says a car is a lap or more down, the cell reads
  `+1 LAP` (or `+n LAPS`).
- **Header:** the column header text reads `INT` or `GAP` to match the toggle.

**Position-change arrows.**
- **Compared with what:** at each lap boundary N, a car's position after lap N is compared with
  its position after lap N−1. After lap 1 the comparison is with its grid position.
- **Shown:**
  - `▲k` in `#3FCF6E` if the car gained k places.
  - `▼k` in `#FF7A7A` if it lost k places.
  - Nothing if its position is unchanged.
- **How long:** for **3 lap boundaries**. The arrow set at boundary N stays visible until
  boundary N+3, unless a newer change replaces it first. The new arrow then starts its own
  3-boundary window.
- **Kept from v2:** the 1 s green/red row highlight on a position change (§10 covers its
  reduced-motion form).
### 3.7a Timing tower with 12 cars [v5]

*[v5] Changes to §3.7. Everything not listed here is unchanged: the columns, INT/GAP with G, the
arrows, the `PIT` tag and the ★ FL badge.*

- **12 rows, all visible at once**, each 36 px tall, in box 3 (§3.2). The tower never scrolls.
- **Column widths** (sum 360 px, cell padding 0 4 px): Δ 30 · P 26 · stripe 10 · Driver 118 · Tyre 52 ·
  Stops 26 · INT/GAP 62 · Tags 36. The Driver cell is `CODE Surname`, with an ellipsis if it is too long.
- **Values:** `interval_s` and `gap_s` from mapping v2 (M19). Under the SC they shrink as the model
  bunches the field, so the tower shows the gaps closing lap by lap. Under the VSC they stay about the
  same. The tower adds no rule of its own.
- **Retired cars** go to the bottom rows, in the model's classification order for retirements (§3.4). They
  appear at the boundary after the lap they retired on.
  - Their P cell reads `—`, and the INT/GAP cell reads `OUT`.
  - Text is muted (8.25 : 1) and the tyre icon is at 50 % opacity. The stripe stays.
  - No arrows or tags.
  - Running cars above them keep positions 1 to (12 − retired).
- **Player row:** v4 style (`#2B2147`, ►). The teammate row has no special background. Its split stripe
  (§3.6a) and the code identify it.

### 3.8 Event pop-ups [v3]

**Slot.** There is one pop-up slot in the top-right corner of the map panel. It is 340 px
wide, with the background `#1C2430` and a 6 px left accent stripe. The first line is bold
`#F1F4F8` and the second line is `#A9B3C1`.
- **Motion:** the pop-up slides in from the right in 250 ms and slides out to the right in
  200 ms (§10 covers reduced motion).
- **Timing:** durations below are real seconds at **Normal** speed. At **Fast** speed they are
  multiplied by 0.8. **Pause** freezes the pop-up timer. On ABANDON or at the result screen the
  slot and the queue are cleared.
- **Gating:** no pop-up is shown while the lights-out or SC overlay is open. Pop-ups queued
  during an overlay wait until it closes.

| # | Event | Trigger (checked at each lap boundary, after v2 §2 step 6) | Text template (line 1 / line 2) | Accent | Duration | Priority (1 = highest) |
|---|---|---|---|---|---|---|
| E1a | **Safety car deployed** | An SC period begins on the coming lap (v2 §6.1). The pop-up shows when the SC overlay closes. | `SAFETY CAR DEPLOYED` / `Pit loss {sc_pit_loss_s} s this lap` (background `#FFB020`, text `#111111` for both lines) | — | 4.0 s | 1 |
| E1b | **Safety car in this lap** | The coming lap is the last SC lap, when `sc_in_this_lap` (from `track-mapping.md`'s derived-signals section) is true | `SAFETY CAR IN THIS LAP` / `Last chance for a cheap stop` (same amber style) | — | 3.0 s | 1 |
| E2 | **Pit stop** | A car's in-lap has just been completed (a `PIT` tag appears) | `PIT STOP · {CODE}` / `{Old} → {New} · {loss} s` where `{loss}` is the pit loss the sim charged on that in-lap: the `pit_loss_s` value, or the `sc_pit_loss_s` value with ` (SC)` added. Shown to 1 decimal. | team colour | 3.0 s | 2 if it is the player, 3 if it is a rival |
| E3 | **Battle** | Green-flag lap only. Neither car has a `PIT` tag this boundary. The car in P k+1 has `interval_s` **≤ 1.0 s** to the car in P k (from `track-mapping.md`). Repeat rule below. | `BATTLE FOR P{k}` / `{CODE ahead} vs {CODE behind} · {interval} s` | ahead car's colour (top half) / behind car's colour (bottom half) | 2.5 s | 4 if it involves the player, 6 otherwise |
| E4 | **Fastest lap** | A car sets a new race fastest lap, so that `fastestLap_s` from `track-mapping.md` drops and `fastestSlot` names that car. It must be strictly faster. Fastest laps on laps 1 and 2 are tracked (and the ★ FL badge moves) but get **no pop-up**. | `FASTEST LAP · {CODE}` / `{m:ss.sss}` | `#F1F4F8` | 2.5 s | 5 |

**Merging and queueing when several events fire at one boundary:**
1. **Merge rival pit stops.** All E2 events for rivals at one boundary merge into one pop-up:
   line 1 is `PIT STOPS`, line 2 is up to 3 entries like `OKA 23.0 s · HOL 23.0 s`, plus `+n`
   if there are more. The player's E2 is always its own pop-up.
2. **One battle per boundary.** If several pairs qualify, the one involving the player is
   shown. If none involves the player, the pair at the highest position (lowest k) is shown.
   The others are dropped. They do not trigger the repeat rule.
3. **One fastest lap per boundary.** If several cars beat the record at the same boundary, only
   the fastest lap is shown.
4. **Queue order.** New pop-ups join a queue sorted by priority and then by arrival order. The
   queue holds at most **3** waiting items. When a 4th arrives, the lowest-priority waiting item
   is dropped; on a tie, the oldest one goes.
5. **Stale items.** At each new boundary, any waiting E3 or E4 from an earlier boundary is
   dropped. Waiting E1 and E2 items stay.
6. **Pre-emption.** If an E1 arrives while a lower-priority pop-up is showing, the showing
   pop-up leaves at once (slide-out only) and the E1 shows next. No other event pre-empts.
7. **No SC overlap.** E1a and E1b can never both be waiting, because the SC duration is
   2 laps or more. If they ever were, only the newer one would be kept.

**Battle repeat rule.**
- A battle is identified by the **unordered pair** of cars.
- Once a pair's pop-up has been shown, that pair is not shown again until **both** of these hold:
  - (a) at least **5 lap boundaries** have passed since it was shown, and
  - (b) the pair's interval has been **above 1.0 s at 3 consecutive boundaries** since it was
    shown, or the two cars have swapped order since it was shown.
- So a pair running nose to tail for 20 laps produces one pop-up, not 20.
### 3.8a New pop-ups and the smaller slot [v5]

*[v5] Changes to §3.8. The merging, queue, stale-item, pre-emption and battle-repeat rules are unchanged.*

- **Slot:** 300 px wide (v4: 340 px), so that it fits box 4. Its top-right corner is 12 px inside the
  map box's right edge and 40 px below its top: viewport x 608–908, y 124.
- **New events.** They are checked at the lap boundary, after §2 step 7.

| # | Event | Trigger | Text (line 1 / line 2) | Style | Duration | Priority |
|---|---|---|---|---|---|---|
| E1c | **VSC deployed** | A VSC begins on the coming lap (M11). It shows when the VSC overlay closes. | `VIRTUAL SAFETY CAR` / `Pit loss {M5c} s this lap · gaps frozen` | background `#FFD23F`, text `#111111` (13.08 : 1) | 4.0 s | 1 |
| E1d | **VSC ending** | The coming lap is the last VSC lap (M11). | `VSC ENDING` / `Last chance for a cheaper stop` | as E1c | 3.0 s | 1 |
| E5 | **Retirement** | A car retired on the lap just completed (M13). | `RETIRED · {CODE}` / `{Surname} — {reason}` | accent stripe in the team colour | 3.0 s | 2 if it is the player's teammate, 3 otherwise. The player's own retirement uses the overlay (§3.3), not a pop-up. |
| E6 | **Puncture** | A car got a puncture on the lap just completed (M14). | `PUNCTURE · {CODE}` / `{Compound} · pitting` | accent stripe `#FF9F5A` | 3.0 s | 2 if it is the player, 3 otherwise |

- **Merging:** retirements (E5) at one boundary merge into one pop-up `RETIRED` / `BAT · FEN` (up to 3
  codes, `+n` beyond), using the same rule as the rival pit stops. Punctures (E6) merge in the same way.
- **Pre-emption** (v4 rule 6) applies to E1c and E1d as it does to E1a and E1b. v4 rule 7 also covers
  E1c and E1d: only the newer of two E1 items waits.
- **Battles (E3):** green-flag laps only, as in v4. They never involve a retired car. VSC and SC laps
  produce no battle pop-ups, because the gaps are frozen or bunched.
- **Gating:** no pop-up shows while any §3.3 overlay is open (v4 rule, now covering the VSC and retired
  overlays too).

### 3.9 Radio card [v3]

The radio card replaces the v2 radio list and spans the full width at the bottom of Screen B.

```
┌ RADIO ───────────────────────────────────────────────────────────────────────────┐
│ [ENGINEER]  ▂▅█▃▆▂▇▄▂▅▃▆   ● LIVE     Box, box. Hard ready.                 L23 │
│ ─ transcript (newest first, last 5) ─────────────────────────────────────────── │
│  L23  DRIVER     Copy.                                                          │
│  L23  ENGINEER   Box, box. Hard ready.                                          │
│  L22  RACE INFO  Vireo (Okafor) pitted: Soft → Medium.                          │
└──────────────────────────────────────────────────────────────────────────────────┘
```

**Speaker label.** Each message has one of three speakers:
- **ENGINEER**, in `#FFB020`.
- **DRIVER**, in `#B9A2FF`.
- **RACE INFO**, in `#A9B3C1`. These are lines that are not team radio: rival pit lines from
  v2 §5. They go into the transcript only and are never spoken or animated.

The text label is always shown, so the speaker is not identified by colour alone.

**Transcript text.**
- The v2 §6.3 message wording is **unchanged**. The display strips the `Engineer: ` prefix and
  shows it as the ENGINEER label instead.
- v2 lines that have no prefix (the SC lines, "Green flag. Push.") are ENGINEER.
- The DRIVER lines added in v3 are listed below.
- The transcript shows the last 5 lines, newest first, as in v2.

**Headline.**
- While a radio call is in progress (§9.3), the headline shows that call's transcript line and
  its speaker.
- Otherwise the headline shows the most recent ENGINEER or DRIVER line, with the wave bar idle.

**Sound-wave bar.** 12 vertical bars, each 4 px wide with 3 px gaps, 24 px tall at most.
- **While speaking:** for the whole duration of a radio call, with or without audio:
  - The bars are in the speaker's colour.
  - Each bar's height is redrawn every 90 ms to a random 20–100 % of the maximum, using
    `Math.random`.
  - `● LIVE` is shown in the speaker's colour.
- **While idle:** all bars are 2 px high in `#A9B3C1` and `● LIVE` is hidden.
- **Reduced motion:** see §10.

**Radio lines (complete list).** "Voice" means the line is spoken (§9). "Text" means it goes
into the transcript and headline only, with no call.

| # | Trigger (v2 reference) | Speaker | Transcript line (v2 wording unless marked new) | Spoken text | Mode | Call priority |
|---|---|---|---|---|---|---|
| R1 | Laps 1–3 coach lines (§4) | ENGINEER | the three coach lines | — | Text | — |
| R2 | Player arms a box (D3) | ENGINEER, then DRIVER | "Box, box. [Compound] ready." + **new** DRIVER "Copy." | "Box, box. Box this lap." … "Copy." | Voice (paired call) | 2 |
| R3 | SC deploys (§6.1) | ENGINEER, then DRIVER | "SAFETY CAR, SAFETY CAR. Box opportunity." + **new** DRIVER "Copy." | "Safety car, safety car." … "Copy." | Voice (paired call) | 1 |
| R4 | Last SC lap begins (§6.1) | ENGINEER | "SC in this lap — last chance for a cheap stop." | "Safety car in this lap." | Voice | 1 |
| R5 | SC ends (§6.1) | ENGINEER | "Green flag. Push." | "Green flag. Push." | Voice | 4 |
| R6 | **Tyre warning:** player tyre enters AMBER (§3.2) | ENGINEER | "[Compound] are k laps from the cliff. Think about boxing." | "Tyres are going off. Cliff in k laps." | Voice | 4 |
| R7 | **Tyre warning:** player tyre enters RED (§3.2) | ENGINEER, then DRIVER | "We're past the cliff — losing time every lap!" + **new** DRIVER "Tyres are gone." | "Past the cliff. We're losing time." … "Tyres are gone." | Voice (paired call) | 3 |
| R8 | Player stop completes (§6.3) | ENGINEER | "Good stop. Out in P k on [Compound]." | "Good stop. P k." | Voice | 4 |
| R9 | 10 laps to go, rule not met (§6.3) | ENGINEER | "We still need a second compound — we have to stop." | — | Text | — |
| R10 | 2 laps to go, rule not met (§6.3) | ENGINEER | "LAST CHANCE — box this lap or we're classified last." | "Last chance. Box this lap." | Voice | 2 |
| R11 | 5 laps to go (§6.3) | ENGINEER | "Five laps to go. Bring it home." | — | Text | — |
| R12 | Player position changes (§6.3) | ENGINEER | "P k! Gained on [Driver]." / "Lost P k to [Driver]." | — | Text | — |
| R13 | A rival stops (§5) | RACE INFO | "[Team] ([Driver]) pitted: [old] → [new]" (+ " (under SC)") | — | Text | — |

The 4 lines the brief names are R2 ("Box, box. Box this lap."), R3 ("Safety car, safety
car."), "Copy." in R2 and R3, and the tyre warnings R6 and R7.
### 3.9a Radio card size and new radio lines [v5]

*[v5] Changes to §3.9. The speakers, colours, wave bar, headline and transcript rules are unchanged, and
so are lines R1–R13.*

- **Place:** box 8 (§3.2), 460 × 196, beside the race control log.
  - The headline row (40 px) holds the speaker label, the 12-bar wave (81 px wide), `● LIVE` and the
    headline text, which is cut with an ellipsis.
  - The transcript shows the last 5 lines, newest first, as in v4.
- **R6 and R7 with the puncture risk:** unchanged text. The model makes punctures likely past the cliff,
  but the design adds no new warning words. R16–R17 cover a puncture when it happens.

**New lines.** They join the §3.9 list, and their calls follow §9.3 and §9.6. "Voice" means a spoken
call; "Text" means a transcript line only.

| # | Trigger (checked at the boundary, §2 step 7) | Speaker | Transcript line | Spoken text | Mode | Call priority |
|---|---|---|---|---|---|---|
| R14 | **VSC deploys:** a VSC begins on the coming lap (M11) | ENGINEER, then DRIVER | "VSC, VSC. Cheaper stop if we want it." + DRIVER "Copy." | "Virtual safety car, virtual safety car." … "Copy." | Voice (paired call) | 1 |
| R15 | **VSC ending:** the coming lap is the last VSC lap (M11) | ENGINEER | "VSC ending this lap — get ready to push." | "V S C ending." | Voice | 1 |
| R16 | **SC bunching:** the first SC lap has just completed. This is a new SC line; R3–R5 are unchanged. | ENGINEER | "The field is bunching up behind the safety car — the gaps will be gone at the restart." | — | Text | — |
| R17 | **Player puncture:** car #7 got a puncture on the lap just completed (M14) | DRIVER, then ENGINEER | DRIVER "Puncture! I've got a puncture!" + ENGINEER "Copy. We've changed the tyres." (The model always makes a non-DNF puncture a pit stop. A puncture DNF uses R20 instead.) | "Puncture! Puncture!" … "Copy." | Voice (paired call) | 1 |
| R18 | **Teammate DNF:** car #8 retired on the lap just completed (M13) | ENGINEER | "Lindqvist is out — {reason}. It's down to us now." | "Kai is out. It's down to us now." | Voice | 3 |
| R19a | **Suggestion, box now:** the suggestion (M10) turns into a box suggestion at this boundary (the previous lap's was `Stay out` or named another compound), and no box is armed | ENGINEER | "Box lap {L} for {Compound}." | "Box this lap. {Compound}." | Voice | 3 |
| R19b | **Suggestion back to stay out:** the previous lap's suggestion was a box suggestion and this one is `Stay out` | ENGINEER | "Plan: stay out." | — | Text | — |
| R20 | **Player DNF:** car #7 retired on the lap just completed (M13) | DRIVER, then ENGINEER | DRIVER "The car's stopped. I'm out." + ENGINEER "Copy. Sorry, Theo — {reason}." | "The car's stopped. I'm out." … "Copy. Sorry, Theo." | Voice (paired call) | 1 |
| R21 | **Rival DNF:** any car other than #7 or #8 retired (M13) | RACE INFO | "[Team] ([Driver]) retired: {reason}." | — | Text | — |
| R22 | **Rival puncture:** any car other than #7 got a puncture (M14) | RACE INFO | "[Team] ([Driver]) has a puncture." | — | Text | — |

- **SC lines (brief: "new radio lines for SC"):** R16 is the new SC line. R3, R4 and R5 still cover SC
  deploy, last lap and end.
- **Clash rule:** R19a is not created at a boundary where R3, R14, R17 or R20 fires. Those already tell
  the player what to do, and §9.6 would drop R19a anyway.
- **The `{reason}` word** is `mechanical` or `puncture damage` (M13).

---

## 4. Player controls: every decision and when it is allowed [v5]

*[v5] Replaces v4 §4. D3–D8 are unchanged except for the notes marked [v5].*

| # | Decision | Where | Allowed when | Default / notes |
|---|---|---|---|---|
| D1 | **Difficulty** | Screen A | Before TO THE GRID | NORMAL |
| D2 | **Starting compound** S/M/H | Screen A, tyre cards **or** a planner row (D9) | Before START RACE (Back from A2 is allowed) | The first compound of planner row 1 [v5; v4 default was MEDIUM] |
| D9 | **Planner row** [v5] | Screen A | Before TO THE GRID | Row 1. Sets D2. It is "your plan" for the display only (§3.1). |
| D3 | **Box call** `[BOX THIS LAP]` or **B** | Screen B | As in v4: during lap N, from N = 1 to the last lap − 1, until the lap-N bar reaches 100 %, and also while paused. [v5] The pit loss charged is the one for lap N's flag state (M5a/b/c). | Unchanged |
| D4 | **Cancel box** | Screen B | As in v4 | Unchanged |
| D5 | **Next tyre** (1/2/3) | Screen B | As in v4 | Unchanged |
| D10 | **SET TYRE** (E) [v5] | Screen B, suggestion line | Whenever the suggestion is a box suggestion | Sets D5 to the suggested compound. It does not arm. |
| D6 | 2-compound badge | Your car | As in v4 | Unchanged |
| D7 | Pause / Normal / Fast | Screen B | Any time | Unchanged |
| D8 | Abandon | Screen B | Any time | Unchanged. It returns to Screen A. |
| D11 | **SC / VSC overlay**: BOX + RESUME or STAY OUT + RESUME [v5: VSC added] | Overlay | While it is open | — |
| D12 | **Retired overlay**: WATCH TO THE FINISH or SKIP TO RESULTS [v5] | Overlay | While it is open | — |

Box-call rules from v4 stay: the button is disabled on the last lap and for 1 s after a stop, there is no
stop limit, and there is at most one stop per lap. [v5] After the player retires, D3–D5 and D10 are disabled.
[v5] A puncture is not a player decision. The model makes the car pit and picks the next harder
available compound itself (M14). The UI shows that stop like any other and does not change D5.

### How the UI teaches a new player in 30 seconds [v5]
1. The briefing's HOW TO PLAY box has 3 lines, and the planner row 1 is pre-selected. A player who only
   presses TO THE GRID → START RACE → GO starts on the fastest predicted plan.
2. The grid screen shows "Your plan … · Grid P4 · Target P5 or better" in one line.
3. The lights-out overlay repeats the key action ("press B to pit") and the plan.
4. During the race the **engineer suggestion line** sits right above the big BOX button and says when to
   box and on what tyre. Following it is the simple way to play. SET TYRE + BOX is two presses.
5. The v4 coach radio lines on laps 1–3 are kept. The flag banner names every neutralisation in words, and
   the overlay explains that a stop now is cheap.

### Visible consequence within 3 laps [v5]
All v4 rows still hold. New rows:

| Decision or event | What the player sees, and when |
|---|---|
| Planner row / start tyre | Grid screen and lap 1 tower show that tyre at once. Lap 1–3 times follow the compound pace. |
| Box under VSC | At the end of the in-lap: the `PIT … (VSC)` log entry with a loss between the green and SC values, and a rejoin position matching the preview. |
| Staying out under SC | Within 1–2 SC laps the tower intervals fall to about a second and the map dots bunch, so a lead built before the SC is visibly gone. |
| Following the suggestion | The suggestion changes at the next boundary (new target or `Stay out`), and the tyre age resets. |
| Running past the cliff | v4 rows, plus a puncture risk the model raises past the cliff (M14). A puncture shows in the log, the pop-up and the radio at the next boundary. |

---

## 5. AI rivals [v5]

*[v5] Replaces v4 §5. The decision rules 1–6 are v4's, with VSC, retirement and puncture additions marked
[v5]. "Pace and grid" is replaced, because the model now owns qualifying and per-car pace.*

**Count: 11 AI cars**: the player's teammate (#8) and 10 rival cars, from the 6 fictional teams in
§3.6a. The teammate uses the same AI as the others. The player cannot give it orders.

| Car | Driver | Personality | Start tyre | Planned sequence | Margin m |
|---|---|---|---|---|---|
| Halcyon B | #8 Kai Lindqvist | Balanced | M | M → H | 1 |
| Vireo A | #3 Lena Okafor | Aggressive | S | S → M → S | 0 |
| Vireo B | #12 Aurelio Batista | Conservative | H | H → M | 2 |
| Kestrel A | #11 Marco Delacroix | Conservative | M | M → H | 2 |
| Kestrel B | #15 Henrik Saarela | Aggressive | S | S → M → S | 0 |
| Ardent A | #22 Rafe Hollander | Balanced | S | S → H | 1 |
| Ardent B | #19 Priya Raman | Opportunist | M | M → H | 0 |
| Corvid A | #5 Sami Brandt | Opportunist | M | M → H | 0 |
| Corvid B | #21 Dario Fenoglio | Balanced | H | H → M | 1 |
| Talon A | #18 Ines Moreau | Reactive | S | S → M | 1 |
| Talon B | #26 Ayla Kerrigan | Reactive | M | M → H | 1 |

The car-A rows are v4's rivals, unchanged. Every plan uses 2 or more compounds. The mix gives 4 Soft, 5
Medium and 2 Hard starters, so the strategy chart shows varied strategies.

**Pace, qualifying and grid** come from the model only: per-car pace (M15 inputs, M1), difficulty effects
(M2) and the qualifying order (M3). The design adds no pace offsets.

**Notation** is v4's (`age`, `cliff(c)`, `left`, `next`), where `left` = last lap − N and `cliff(c)` is the
compound cliff lap (M17).

**Rules, checked in this order; the first match fires.** Each is evaluated at the boundary after lap N
for the coming lap N+1 (§2 step 5).
0. [v5] **Retired cars** make no decisions. On a lap where the model gives a car a puncture, the model
   makes the stop and picks the compound (M14). Any AI decision for that lap is not applied.
1. **Never** box if `left` < 2 or `age` < 3 (v4).
2. **Neutralisation stop** [v5: SC **or VSC**]. Which cars react depends on difficulty (§7). The car boxes
   if all of these hold:
   - Lap N+1 is an SC lap and `age` ≥ ⌈0.4 × cliff(current)⌉, **or** lap N+1 is a VSC lap and `age` ≥
     ⌈0.5 × cliff(current)⌉. A VSC saves less than an SC, so the car needs older tyres to take it.
   - `left` > 5.

   It fits the softest compound with `cliff(c)` ≥ `left` − 1 that still satisfies the 2-compound rule. If
   none qualifies, it fits `next` (v4).
3. **Undercut cover** (Reactive only, NORMAL and HARD). As in v4. The "car directly ahead or behind" skips
   retired cars.
4. **Planned stop.** As in v4.
5. **Rule stop.** As in v4, so every running AI car finishes legal.
6. Otherwise the car stays out.

Radio: rival stops use R13 (v4), with ` (under SC)` or [v5] ` (under VSC)` at the end of the line.

---

## 6. Events [v5]

*[v5] Replaces v4 §6.1 and §6.3. §6.2 is unchanged.*

### 6.1 Safety car, VSC and incidents [v5]
- **Causes and rules belong to the model.** Track incidents, and whether each becomes an SC or a VSC
  (M12), mechanical DNFs (M13), punctures and their link to tyre age past the cliff (M14), neutralisation
  length and the bunching and freezing rules (M11, M15) all come from `model-spec-v4.md`. The design adds
  no trigger windows and no probabilities.
- **How the player is alerted.** Each event uses every channel below at the same boundary.

| Event | Banner + outline | Overlay | Pop-up | Race control log | Radio |
|---|---|---|---|---|---|
| SC deployed | `■ SAFETY CAR — n LAPS LEFT`, amber outline | SC overlay, auto-pause | E1a (after the overlay) | `SAFETY CAR Deployed — …` | R3 (voice), then R16 after the first SC lap |
| SC last lap | `■ SAFETY CAR IN THIS LAP` | — | E1b | `SAFETY CAR In this lap.` | R4 |
| VSC deployed | `◆ VIRTUAL SAFETY CAR — n LAPS LEFT`, yellow outline | VSC overlay, auto-pause | E1c | `VSC Virtual safety car — …` | R14 |
| VSC last lap | `◆ VSC ENDING` | — | E1d | `VSC Ending this lap.` | R15 |
| Back to green | `● GREEN FLAG — RESTART`, grey outline | — | — | `GREEN FLAG Track clear…` | R5 |
| Retirement (rival) | — | — | E5 | `RETIRED …` | R21 |
| Retirement (teammate) | — | — | E5 (priority 2) | `RETIRED …` | R18 |
| Retirement (player) | — | Retired overlay | — | `RETIRED …` (player bar) | R20 |
| Puncture | — | — | E6 | `PUNCTURE …` | R17 (player) / R22 (others) |

- **Reaction window:** as in v4, the player can make a cheap stop by arming a box during any SC lap or
  [v5] any VSC lap. The auto-pause has no time limit.

### 6.2 Rain
Out of scope for v2 (brief assumption 5). No UI is reserved for it.

[v5] Still out of scope (brief #3 assumption 7).

### 6.3 Radio message catalogue [v5]
The v4 catalogue below is unchanged. The new lines are R14–R22 in §3.9a.

| Trigger | Message |
|---|---|
| Laps 1, 2, 3 (coach) | the three teaching lines in §4 |
| Player tyre enters AMBER | "Engineer: [Compound] are k laps from the cliff. Think about boxing." |
| Player tyre enters RED | "Engineer: We're past the cliff — losing time every lap!" |
| Player arms a box | "Engineer: Box, box. [Compound] ready." |
| Player stop completes (end of in-lap) | "Engineer: Good stop. Out in P k on [Compound]." |
| 10 laps to go and the rule is not met | "Engineer: We still need a second compound — we have to stop." |
| 2 laps to go and the rule is not met | "Engineer: LAST CHANCE — box this lap or we're classified last." |
| A rival stops | per §5 |
| SC deploys / last lap / ends | per §6.1 |
| 5 laps to go | "Engineer: Five laps to go. Bring it home." |
| Player position changes | "Engineer: P k! Gained on [Driver]." / "Engineer: Lost P k to [Driver]." |

---

## 7. Win/lose, scoring, difficulty [v5]

*[v5] Replaces v4 §7.*

**Race end:** after the last lap (M4), or at once after SKIP TO RESULTS.

**Classification** (shown in §3.4):
1. Running cars that used 2 or more compounds, in the model's finishing order (M20).
2. The player's car if it used only one compound, with the tag `RULE`. This is the v4 rule: no time penalty.
3. Retired cars, in the order of §3.4.

[v5] The v4 line "There are no DNFs" is **removed**, because brief item 3 adds retirements.

**Team target** (the player's car's classified position; a game rule):

| Difficulty | Target | Why |
|---|---|---|
| EASY | **P8 or better** (a points finish) | Reachable from most grid slots with a sensible plan |
| NORMAL | **P5 or better** | Needs a good call or one SC/VSC used well |
| HARD | **P3 or better** (podium) | Needs a strong call against faster, reactive rivals |

**Win:** the player is classified at the target or better. **Lose:** the player is classified below the
target, or retires. A RULE-tagged player is classified, but behind all legal cars.

**Points table (fictional, a game rule).** It applies to every classified car, by classified position:

| P1 | P2 | P3 | P4 | P5 | P6 | P7 | P8 | P9–P12 | DNF |
|---|---|---|---|---|---|---|---|---|---|
| 20 | 15 | 12 | 10 | 8 | 6 | 4 | 2 | 0 | 0 |

There is no fastest-lap bonus. The team points are the sum of the team's two cars. Why this table is not a
real one is in §11a.

**Score** (Screen C):
- **Cars beaten**: +100 for each car classified behind the player, counting retired cars and the teammate
  (0–11). A retired player beats only the cars that retired on an earlier lap.
- **Positions gained**: +50 for each place gained against the grid position (M3). Never negative. 0 if
  the player retired.
- **Target met**: +300.
- **Difficulty multiplier**: ×1.0 / ×1.5 / ×2.0, rounded to the nearest integer (v4).
- **Best score:** one `localStorage` best per difficulty under the **new** key `pitwall.best.v5.<difficulty>`.
  The 12-car scores are not comparable with the 6-car ones, so v4 bests under `pitwall.best.<difficulty>`
  are left alone and ignored. Storage calls are wrapped in try/catch as in v4.

**Difficulty levels**, described as behaviours:

| Behaviour | EASY | NORMAL | HARD |
|---|---|---|---|
| Target | P8 or better | P5 or better | P3 or better |
| Player car slot, grid basis and rival pace | M2 (the model's difficulty values) | M2 | M2 |
| AI cars reacting to SC/VSC (§5 rule 2) | **None** | Opportunist and Reactive (4 cars) | **All 11** |
| Undercut cover (§5 rule 3) | Off | Reactive | Reactive |
| Cliff warning `warn` | 3 laps | 2 laps | 0 (v4) |
| Rejoin preview and engineer suggestion | Shown | Shown | **Shown** [v5: v4 hid the preview on HARD] |
| Auto-pause on SC / VSC / own retirement | Yes | Yes | Yes |

---

## 8. Acceptance tests (check by hand in Chrome)

*[v5] Text kept for history. The status of every test below (kept / rewritten / retired) and the rewritten text are in §13.2.*

The test hooks below are static and need no backend.
- `index.html?seed=42` fixes the random number generator, so a run can be repeated.
- `index.html?sc=20` forces an SC to start on lap 20. It is applied at the boundary after
  lap 19 unless an SC is already active, and works alongside the random rolls.

Both are read from `location.search`. Without them the game behaves normally.

1. **Setup defaults.** **Given** I open `index.html`, **when** the page loads, **then** I see
   Screen A with NORMAL and MEDIUM selected, the target "P2 or better", and the grid slot
   "P{`player_grid_slot_index_by_difficulty.normal` + 1}". The three tyre cards show
   `compounds.<c>.cliff_lap`, START RACE is enabled, and there are no console errors.
2. **Race length.** **Given** NORMAL speed, **when** I press START RACE, then GO, and time the
   race, **then** the Result screen appears after `race_laps` × 3.0 s (150 s ± 5 s with
   v2's 50 laps). Time spent in any SC auto-pause is excluded (press STAY OUT + RESUME at once).
3. **Pit stop.** **Given** I am on lap 10 with Next tyre = H, **when** I press B before the
   lap-10 bar fills, **then** BOX ARMED ✔ shows. At the end of lap 10 my row shows a `PIT`
   tag, my tyre reads `H 0`, my Stops value is 1, and the radio says "Good stop. Out in P k on Hard".
4. **Cancel box.** **Given** a box is armed on lap 12, **when** I press CANCEL BOX before
   the bar fills, **then** no stop happens at the end of lap 12: Stops is unchanged and the
   tyre age keeps going up.
5. **Last-lap lock.** **Given** the lap counter shows `race_laps / race_laps`, **then**
   BOX THIS LAP is disabled and its tooltip reads "No stops on the last lap".
6. **Tyre cliff.** **Given** NORMAL, `?seed=42`, the start on SOFT and no stops,
   **then** all of the following happen:
   - The wear bar turns AMBER when the tyre age reaches `compounds.soft.cliff_lap` − 2,
     with the radio warning.
   - It turns RED when the age reaches `compounds.soft.cliff_lap`.
   - The average of my last-lap times over the 3 laps starting 4 laps after the cliff lap is
     clearly higher than the average over the 3 laps ending 2 laps before the cliff lap,
     despite the fuel burning off.
7. **Safety car alert.** **Given** `?seed=42&sc=20`, **when** lap 19 completes, **then** the
   game auto-pauses with the SC overlay showing both `sc_pit_loss_s` and `pit_loss_s`, the flag
   reads `■ SAFETY CAR — n laps left`, and the radio reads "SAFETY CAR, SAFETY CAR".
8. **Cheap stop under SC.** **Given** test 7's state, **when** I press BOX + RESUME, **then**
   my lap-20 time is about `sc_pit_loss_s` slower than an SC lap without a stop, not
   `pit_loss_s` slower. The Result line says "stop under safety car on lap 20 saved ~Ys",
   where Y = `pit_loss_s` − `sc_pit_loss_s`.
9. **Rivals react to SC.** **Given** HARD with `?seed=42&sc=20`, **when** the SC deploys,
   **then** at the end of lap 20 every rival with age ≥ ⌈0.4 × `compounds.<c>.cliff_lap` for its compound⌉
   at the end of lap 19 shows a `PIT` tag and a radio line ending "(under SC)". On EASY with
   the same URL, a rival boxes on lap 20 only if its planned stop (rule 4) or rule stop
   (rule 5) was due anyway.
10. **End of race and scoring.** **Given** the final lap completes, **then** Screen C shows
    6 classified cars ordered as in §7, a TARGET MET or TARGET MISSED banner that matches the
    difficulty's target, and a score breakdown whose arithmetic matches §7.
11. **2-compound rule.** **Given** I start on MEDIUM and never box, **when** the race ends,
    **then** my row is last with the tag `RULE`, the banner reads TARGET MISSED, and the YOUR
    RACE line reads "Classified last: only one compound used." No rival row carries `RULE`.
12. **Same seed, same race.** **Given** `?seed=42`, **when** I run two races with identical
    inputs (the same tyre and box laps), **then** both classifications and total times are identical.

The best-score persistence check from v1 is still a requirement (§7). It was dropped from
this list only to keep the list at 12 tests.

---

## 9. Audio [v3]

*[v5] Unchanged. The new radio lines R14–R22 (§3.9a) use the call sequence of §9.3 and the queue rules of §9.6.*

All sound is synthesized with the Web Audio API (`AudioContext`, `OscillatorNode`,
`AudioBufferSourceNode`, `BiquadFilterNode`, `GainNode`) plus `speechSynthesis`. There are
**no audio files**. Every node connects to one **master gain** (0.8), which connects to
`destination`.

**Noise source.** At unlock (§9.1), one 1 s mono `AudioBuffer` is filled once with white
noise using `Math.random() * 2 − 1`. It is played through `AudioBufferSourceNode`s, looping
where a sound needs it. The sim's seeded generator is never used for audio.

**Envelopes.** Every sound has a gain envelope: a 5 ms linear attack from 0 to peak, then a
10 ms linear release to 0 at the end. This prevents clicks.

### 9.1 First-click gating
- Before the page receives its first trusted `pointerdown` or `keydown` event anywhere, the
  audio layer is **locked**:
  - No `AudioContext` is created.
  - `speechSynthesis.speak` is never called.
  - Every sound or call requested while locked is **discarded**, not queued.
- The first such event **unlocks** audio. Inside that event handler:
  - The `AudioContext` is created and `resume()` is called on it.
  - The noise buffer is built.
  - `speechSynthesis.getVoices()` is called to start loading voices.
- In practice the first click is usually START RACE.
- For QA, the audio layer exposes the read-only `window.PitWallAudio.state`. It reads
  `"locked"` before the unlock, then the AudioContext's state (`"running"` or `"suspended"`).

### 9.2 Sound effects

| Sound | When | Recipe |
|---|---|---|
| **Radio beep (open)** | Start of every radio call | Sine `OscillatorNode` at 1400 Hz, 70 ms, peak gain 0.25 |
| **Radio beep (close)** | End of every radio call (also when a call is cut short) | Sine at 1000 Hz, 60 ms, peak gain 0.25 |
| **Static burst** | After the open beep (180 ms) and before the close beep (150 ms) | Noise → `BiquadFilterNode` bandpass at 1800 Hz, Q 0.8 → gain 0.12 |
| **Static bed** | Under the speech, for the whole utterance | The same noise and bandpass, looping, at gain 0.03. Stopped on the utterance's `onend` or `onerror`, or when the call is cut short. |
| **Lights out** | When the player presses GO (lights-out overlay) | 5 square-wave blips at 660 Hz, 100 ms each, starting every 200 ms (gain 0.15). Then 150 ms of silence, then a 300 ms "launch" whoosh: noise through a lowpass whose cutoff ramps exponentially from 400 Hz to 2000 Hz, peak gain 0.2. **The sim is not delayed.** The lap-1 tick starts at GO, exactly as in v2. The sound plays over it. |
| **Pit stop** | The player's in-lap completes (their `PIT` tag appears). Not played for rivals. | "Wheel guns": 4 bursts of noise through a highpass at 3000 Hz, 40 ms each, starting every 60 ms (gain 0.2). Then a 400 ms sawtooth that ramps linearly from 110 Hz to 220 Hz through a lowpass at 900 Hz (gain 0.08), for the car pulling away. |

### 9.3 One radio call, step by step

A **radio call** is the sequence for one Voice line from §3.9. A paired call (R2, R3, R7)
contains two utterances.
1. **Open beep**: 70 ms.
2. **Static burst**: 180 ms.
3. **Speech**:
   - A `SpeechSynthesisUtterance` with the spoken text, `rate` 1.1, `volume` 1.
   - ENGINEER uses the engineer voice with `pitch` 1.0. DRIVER uses the driver voice with
     `pitch` 0.85 (see §9.5 for voice choice).
   - The static bed plays underneath.
   - Speech cannot be routed through Web Audio (brief assumption 3), so it is not filtered.
   - **Paired call:** after the first utterance ends, play 120 ms of static burst, then the
     second utterance, also with the bed underneath.
4. **Static burst**: 150 ms.
5. **Close beep**: 60 ms.

The wave bar animates and the headline shows the call from step 1 to step 5 (§3.9).
- **Silent call:** if voice is OFF or unavailable, step 3 is replaced by a **silent hold**. Its
  length is 0.06 s × the number of characters in the transcript line, clamped to 1.2–4.0 s. For
  a paired call it is computed per line, with a 120 ms static burst between the two holds. Beeps
  and static still play unless muted.
- **Muted:** if sound is MUTED, the call runs on the same timeline (with the silent hold) but
  produces no audio. The card still animates.
- **Speech stalls:** if `onend` has not fired 8 s after an utterance started, the audio layer
  calls `speechSynthesis.cancel()` and continues with step 4.

### 9.4 Mute and voice settings

| Setting | Values (default **bold**) | Where it is shown | Effect |
|---|---|---|---|
| Sound | **ON** / MUTED | Race top bar `[♪ SOUND ON]`/`[♪ MUTED]` (key **M**), and the Screen A Sound row (§3.1 addition) | MUTED immediately calls `speechSynthesis.cancel()`, stops every playing node, and sets the master gain to 0. Calls keep running silently. |
| Voice | **ON** / OFF | Race top bar `[VOICE ON]`/`[VOICE OFF]` (key **V**), and the Screen A Sound row | OFF stops any current utterance (`cancel()`, moving on to step 4) and makes later calls silent calls. Beeps, static, lights-out and pit-stop sounds keep playing. |

- **Saved settings:** both are saved in `localStorage` under `pitwall.sound` and `pitwall.voice`
  (values `"on"` / `"off"`), with try/catch as in v2. If storage fails, the defaults apply.
- **Accessibility:** both buttons have `aria-pressed`, and a `title` that states the shortcut.
- **Pause:** pause cuts the current call short (close beep, unless muted) and clears the
  waiting slot. Resume does not replay it.
- **ABANDON and the result screen** stop all audio and clear the queue.

### 9.5 Voice choice and fallback
- **Voice choice:**
  - Engineer voice: the first voice from `speechSynthesis.getVoices()` whose `lang` starts with
    `"en"`.
  - Driver voice: the second such voice, or the engineer voice if there is only one.
  - Re-check on the `voiceschanged` event.
- **Fallback:** voice is treated as **unavailable** if `"speechSynthesis" in window` is false,
  or if `getVoices()` is still empty 2 s after unlock, even after a `voiceschanged` event. If
  voices exist but none has an English `lang`, the first voice is used for both speakers. That
  counts as available.

  When voice is unavailable:
  - The Voice button reads `[VOICE N/A]`, is disabled, and has the tooltip "No speech voice in
    this browser".
  - Every Voice line runs as a silent call.
  - The radio card and transcript work exactly as with voice on.

### 9.6 No pile-up at Fast speed: **pre-empt + single waiting slot + drop**
- **At most one call plays, and at most one call waits.**
- **A higher-priority call pre-empts.** If a new call's priority (§3.9; 1 is highest) is
  strictly higher than the playing call's, the playing call is **cut short**: `cancel()`, stop
  the static, play the close beep. The new call then starts at once.
- **Otherwise the new call goes to the waiting slot:**
  - It replaces a waiting call of equal or lower priority.
  - If the waiting call has higher priority, the new call is **dropped**.
- **Stale calls are dropped.** When a waiting call's turn comes, it is dropped if it was
  created more than **1 lap** before the current lap.
- **The transcript is never dropped.** Dropped or cut-short calls still have their transcript
  line.
- **Paired calls:** the two parts of a paired call are atomic. Both are kept, or both are cut
  short or dropped.

---

## 10. Motion and reduced motion [v3]

**Full motion (default).**
- **Map dots:**
  - Redrawn every animation frame (`requestAnimationFrame`).
  - Each car's `p_i`, and its pit-lane progress `r` when it is in the pit lane, is computed by
    `track-mapping.md`'s formula from the sim data and the real-time fraction of the current
    tick. The map converts it to (x, y) as in §3.5.
  - No other easing or random motion is added, so dot spacing always equals the mapped sim gaps.
  - While paused, the dots freeze.
- **SC marker:** moves with its mapped position every frame.
- **Player halo:** scales from 1.0 to 1.3 and back over 1.2 s, looping.
- **Pop-ups:** slide in and out as described in §3.8.
- **Tower rows:** v2's 1 s green/red row highlight fades out.
- **SC flag:** flashes once a second (v2).
- **Wave bar:** animated as described in §3.9.

**Reduced motion.** Applies when `matchMedia("(prefers-reduced-motion: reduce)")` matches.
The media query is checked live, with a `change` listener, so toggling it mid-race applies at once.

| Element | Reduced-motion behaviour |
|---|---|
| Map dots | **Updated once per lap**, at the lap boundary (v2 §2 step 6). They are drawn at `p_i` evaluated at the boundary moment. They jump with no interpolation or transition. Spacing still equals the sim gaps. |
| Pitting car | At the boundary that completes a car's in-lap, its label reads `CODE PIT` for that lap. Its position is the boundary position from `track-mapping.md`. |
| SC marker | Updated once per lap with the dots. It appears and disappears with no transition. |
| Player halo | Static ring at scale 1.0, with no pulse. |
| Pop-ups | **Appear and disappear instantly**, with no slide or fade. Durations, queue and priorities are unchanged. |
| Wave bar | No animation. While speaking it shows a **fixed** pattern (heights 40, 70, 100, 60, 85, 50, 95, 65, 45, 80, 55, 75 %) in the speaker colour, plus `● LIVE`. Idle: flat, as in full motion. |
| Tower | Rows re-order instantly, as in v2. The 1 s highlight is a solid colour that switches off after 1 s, with no fade. Arrows are unchanged. |
| SC flag | Steady amber, with no flashing. |
| Lap progress bar | Unchanged. It is an essential progress indicator and is not decorative. |
| Audio | Unchanged. Reduced motion does not mute anything. |

### 10a. Reduced motion for the new elements [v5]

*[v5] Additions to §10. Every v4 row still applies. The query is still checked live.*

| Element | Full motion | Reduced motion |
|---|---|---|
| Flag banner | The colour and text switch at the boundary. On a switch to SC or VSC the banner pulses 3 times (opacity 100 → 75 → 100 %, 1 s each), then stays steady. **This replaces the v4 SC flag that flashed for the whole SC period.** | Switches instantly, no pulse. |
| Yellow track outline | Stroke colour transition, 400 ms | Instant change |
| Map title suffix `· SC` / `· VSC` | Instant | Instant |
| Race control log entries | Older lines slide down 200 ms. New lines get a `#1C2430` background that fades out over 1 s. | Lines appear in place at once. The `#1C2430` background stays solid for 1 s, then switches off with no fade. |
| Engineer suggestion change | `#2B2147` background fading out over 1 s | Solid `#2B2147` for 1 s, then off |
| BOX button armed / disarmed | Instant colour change | Instant |
| Overlays (VSC, retired) | Instant, as v4 overlays | Instant |
| Grid screen rows | Rows appear top to bottom, 30 ms apart (360 ms total) | All rows at once |
| Planner row selection | Instant | Instant |
| Tyre-strategy chart | Bars grow from lap 0 to their length over 600 ms | Drawn complete at once |
| Position chart | The line draws from lap 0 to the end over 800 ms. The bands are static. | Drawn complete at once |
| Map: teammate and retired dots | Same motion as other dots (v4) | Boundary updates only (v4) |
| SC bunching on the map | Dots move only as the mapping v2 says (no extra easing) | Boundary positions only (v4 rule) |

---

## 11. Originality [v3]

- **Fonts:**
  - System font stacks only, with no web fonts and no font files.
  - UI text: `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
  - Times and numbers: the same stack with `font-variant-numeric: tabular-nums`.
- **Logos and graphics:**
  - There are none.
  - Teams are shown by a flat colour stripe, the fictional name and a 3-letter code (§3.6).
  - There are no chequered-flag artwork, real broadcast pop-up shapes, sector colour schemes or
    timing-graphic layouts copied from any broadcaster.
  - The pop-up design is a plain rounded panel with a side stripe.
- **Liveries:** see §3.6 (the hue-gap method, one flat colour per team, no patterns).
- **Circuit:** original, with the check described in §3.5.
- **Radio:**
  - No recordings.
  - The spoken lines are limited to the generic phrases the boss listed ("Box, box. Box this
    lap.", "Safety car, safety car.", "Copy.", tyre warnings) and short generic engineering
    lines written for this game (§3.9).
  - No famous real team-radio quotes are used.
- **Assets:** no image or audio files. Everything is SVG, CSS, Web Audio and speechSynthesis
  (brief #2).

### 11a. Originality of the new content [v5]

- **Driver names (12):**
  - The six car-A names are v2's. The six new car-B names are: Kai Lindqvist, Aurelio Batista, Henrik
    Saarela, Priya Raman, Dario Fenoglio and Ayla Kerrigan.
  - **Check done:** I compared each full name and each surname with every World Championship race
    starter I know of from 1950 to 2026, and with the current F2, F3, Formula E and IndyCar grids I know.
    I also compared them with well-known team principals and race engineers. No first name + surname pair
    matches. No surname belongs to a well-known F1 driver.
  - **Check done:** the 3-letter codes (VAR, LIN, OKA, BAT, DEL, SAA, HOL, RAM, BRA, FEN, MOR, KER) were
    compared with the timing codes of drivers of the last two decades that I know. None is used by a
    driver of that period.
  - **Limitation:** this is a memory check, not a database search. The Steward may repeat it.
- **Team names:** unchanged from v2. None of Halcyon, Vireo, Kestrel, Ardent, Corvid or Talon has entered
  the World Championship as a constructor.
- **Car numbers:** plain digits in the UI font, with no real number artwork.
- **Points table:** 20-15-12-10-8-6-4-2 for P1–P8. Every World Championship system I know awards a
  different value for the win: 8 (1950–59), 9 (1961–90), 10 (1991–2009) and 25 (since 2010). So the
  table is not a real one.
- **Charts, banner and log:** plain bars, a line chart, a text strip and a text list in the game's own
  colours. They copy no broadcaster's graphics. "Safety car", "VSC", "race control", "pit" and "DNF" are
  generic sporting terms, not marks.

---

## 12. Broadcast acceptance tests (check by hand in Chrome) [v3]

*[v5] Text kept for history. The status of every test below and the rewritten text are in §13.2.*

The v2 tests in §8 still apply unchanged and must still pass. The hooks `?seed=` and `?sc=`
are as in v2. "Lap fraction" means the `p_i` shown in a dot's tooltip (§3.6). The map's
behaviour depends on `track-mapping.md`. Where these tests say "per the mapping", QA compares
with that file's formula or its worked example.

B1. **Map spacing.** **Given** `?seed=42` on NORMAL, **when** I pause at any green-flag
moment and hover the P1 and P2 dots, **then** the difference between their lap fractions equals
P2's gap to P1 divided by the lap time, per the mapping, within ±0.02. The ordering of the dots
along the track matches the tower.

B2. **Pit lane.** **Given** `?seed=42`, **when** I box on lap 10, **then** during lap 10 my dot
leaves the track at the pit entry (near T13–T14) and follows the dashed pit lane, labelled
`VAR PIT`. It rejoins at the pit exit after the S/F line. After the lap-10 boundary, my dot sits
behind the cars ahead of me in the tower, by a lap fraction consistent with my new gap (as in B1).

B3. **Safety car marker and SC pop-ups.** **Given** `?seed=42&sc=20`, **when** I close the SC
overlay with STAY OUT + RESUME, **then**:
- The amber `SAFETY CAR DEPLOYED` pop-up shows for about 4 s.
- The `SC` marker is visible on the map, placed per the mapping, during laps 20 to
  19 + `sc_duration_laps`.
- When the last SC lap begins, the `SAFETY CAR IN THIS LAP` pop-up appears.
- After the SC period, the marker is gone. It is never visible before lap 20.

B4. **Tower toggle and arrows.** **Given** a race just started, **then**:
- The tower header reads `INT`. Each value equals that car's gap minus the gap of the car
  ahead, and the leader shows `LEAD`.
- **When** I press G, the header reads `GAP` and the values are gaps to the leader. Pressing G
  again returns to `INT`.
- Every row shows a round tyre icon with its letter and a team-colour stripe.
- When a car changes position, a ▲k or ▼k arrow appears in its row and is still visible for
  the next 2 boundaries. It is gone at the 3rd.

B5. **Pit-stop pop-up.** **Given** `?seed=42`, **when** I box on lap 10 with Next tyre = H,
**then** at the end of lap 10 a pop-up reads `PIT STOP · VAR` / `{start} → Hard · {pit_loss_s} s`,
I hear the wheel-gun pit-stop sound (sound on), and the radio card shows R8. If several rivals
pit at one boundary, there is a single `PIT STOPS` pop-up listing them.

B6. **Battle pop-up.** **Given** any race, **when** a `BATTLE FOR Pk` pop-up appears, **then**:
- In INT mode, the tower shows the car in P(k+1) with an interval of 1.0 or less at that
  boundary, and the flag is green.
- If the same two cars stay within 1.0 s, no second pop-up for that pair appears for at least
  the next 5 boundaries.

B7. **Fastest-lap pop-up.** **Given** any race, **then**:
- No `FASTEST LAP` pop-up appears at the boundaries after laps 1 or 2.
- From lap 3 on, each `FASTEST LAP · CODE` pop-up's car matches the car carrying the ★ FL badge
  in the tower.
- The pop-up's time is lower than any earlier fastest-lap pop-up's time.

B8. **Radio card and call sequence.** **Given** sound and voice ON in Chrome with an English
voice, **when** I press B, **then**:
- The card headline shows `ENGINEER` and "Box, box. [Compound] ready.", the wave bar animates
  and `● LIVE` shows.
- I hear: beep → static → "Box, box. Box this lap." → static → a second voice saying
  "Copy." → static → beep.
- The transcript gains an ENGINEER line and a DRIVER "Copy." line.
- When the call ends, the bars go flat and `● LIVE` hides.

B9. **Mute.** **Given** a race running with sound ON, **when** I press M (the button reads
`♪ MUTED`), **then**:
- Any current speech stops and no further sound plays.
- Radio calls still animate the card and add transcript lines.
- After a page reload, Sound is still MUTED, on Screen A and in the race.

B10. **Voice off and fallback.** **Given** Voice OFF (key V), **when** a Voice line fires, for
example a box call, **then** I hear beep → static → beep with no speech. The card animates for
about 0.06 s per character (1.2–4 s). **Given** a browser with no voices (or
`speechSynthesis` removed in DevTools before load), **then** the button reads `VOICE N/A` and is
disabled, and radio calls behave like Voice OFF.

B11. **First-click gating.** **Given** I load `index.html` and do not touch the page, **then**
`window.PitWallAudio.state` is `"locked"` in the DevTools console, and
`speechSynthesis.speaking` is `false`. **When** I click anything once, **then** the state
becomes `"running"`. Pressing GO plays the lights-out blips while the lap-1 progress bar is
already filling.

B12. **Reduced motion, and results unchanged.**
- **Given** DevTools → Rendering → "Emulate CSS prefers-reduced-motion: reduce", **then**:
  - Map dots and the SC marker move only at lap boundaries.
  - Pop-ups appear and disappear without sliding.
  - The wave bar shows a fixed pattern while speaking.
  - The player halo and the SC flag do not pulse or flash.
- **Given** `?seed=42`, the same tyre and the same box laps, run once with reduced motion and
  once without, and once on build `ab33796`, **then** all three classifications and total times
  are identical.

---

## 13. Race-weekend acceptance tests (check by hand in Chrome) [v5, new]

### 13.0 Test setup and hooks

- **Window:** Chrome DevTools → device toolbar → **1280 × 800**, DPR 1, zoom 100 % (brief assumption 8),
  unless a test says otherwise.
- **URL hooks.** They are read from `location.search`. Without them the game behaves normally.

  [v6, citation updated in v8] Every hook is defined by model-spec-v6, section "Override contract (test only)". This doc adds
  none. The Effect column summarises the model's rules; if it disagrees with the model, the model wins.

| Hook (transport) | Model override field | Effect (per model-spec-v6) |
|---|---|---|
| `?seed=N` | — (existing seeded-run hook) | Fixes the random generator. N is an integer 0–4,294,967,295. |
| `?incidents=off` | `incidents_off` | No natural crash/debris, standalone VSC, mechanical DNF, puncture or puncture-DNF. The force hooks still apply. |
| `?sc=N` | `force_sc_start_lap` | An SC starts on lap N and lasts `sc_duration_laps_min` laps (3, from `params-v3.json`). It replaces any natural neutralisation from lap N. |
| `?vsc=N` | `force_vsc_start_lap` | A VSC starts on lap N and lasts `vsc_duration_laps_min` laps (2). |
| `?dnf=SLOT@N` | `force_dnf` `{slot,lap}` | Car `slot` completes lap N, then retires with a `mechanical_dnf` event and `dnf_lap` = N. |
| `?puncture=SLOT@N` | `force_puncture` `{slot,lap}` | Car `slot` gets the normal puncture effect on lap N (slow lap, compulsory stop, next-harder compound). It never DNFs. |

  - **SLOT** is the stable numeric `slot`, 0–11 (Appendix C M1), not `grid_position`. The test URLs below
    use numbers only, for example `dnf=6@15` for BAT. The contract also lets the UI accept a driver code,
    but the tests do not rely on that.
  - **N** is the 1-based race lap.
  - Hooks combine with `&`.
  - [v7] **How the overrides reach the model** (model-spec-v6, Interface contract). The URL parser is a
    **UI-side query adapter only**. It turns `location.search` into one `RaceTestOverrides` object and
    nothing else. When the player presses START RACE, the UI calls:
    - `createRace(params, options, testOverrides)`, once per race, where `params` is the `RaceParams` from
      `params-v3.json`, `options` is the `RaceStartOptions` `{difficulty, startCompound, seed}` (the
      briefing's difficulty and starting tyre, and the `?seed=` value or the time-based seed), and
      `testOverrides` is the adapter's object. With no hook in the URL, the UI leaves `testOverrides` out.
    - `stepRaceLap(race_state, params)`, once per lap tick (§2 steps 3–4). It has **no** override
      argument, because the model reads the overrides it stored in `race_state.test_overrides`.
    - The UI never writes the overrides anywhere else, and never mutates race state itself.
  - [v7] **Rejected setups.** For an invalid value, overlapping forced SC/VSC windows, or a forced DNF and
    a forced puncture on the same slot and lap, `createRace` throws `RaceTestOverrideError` with code
    `INVALID_TEST_OVERRIDES`. The adapter throws the same error for a driver code it cannot map to a slot.
    The UI then stays on Screen A2 and shows the error's message in red (`#FF7A7A`) above START RACE. No
    race starts. For the tests, a rejected setup is a failed test, not a random race.
  - [v7] **Already-retired target.** If a forced DNF or puncture targets a car whose `is_active` is
    already false at the start of that lap, the model ignores the override. `stepRaceLap` adds a
    `test_override_error` event with code `TARGET_ALREADY_RETIRED`, and the race continues normally.
    - The UI shows this event nowhere: no race-control line, pop-up, radio line or pause. It is a test
      result, not a race event.
    - The UI copies it into `window.PitWallQA.testOverrideErrors`, a list, so that QA can see it.
    - A test that sees such an entry was set up wrongly (its target had already retired), so it is invalid
      and is run again. It does not count as a pass or a fail.
    - Every forcing test below uses `?incidents=off`, so there are no natural retirements, and it never
      forces two events on the same car. So no target is retired before its forced lap, and each test
      checks that `testOverrideErrors` is empty.
  - The hooks add no random draws, so a run with no hooks is the plain seeded race.
- **QA read-out.** The UI exposes the read-only `window.PitWallQA`:
  - `suggestion`: the model's suggestion output (M10) for the running lap, exactly as the model returned it.
  - `rejoin`: the rejoin position (M9) shown in the pit call.
  - `flag`: `"green"`, `"sc"` or `"vsc"` for the running lap.
  - [v7] `testOverrideErrors`: the list of `test_override_error` events received so far (empty without
    hooks).

  These names belong to the UI and only read values. They are not model names, not sim hooks, and they
  never change the race.
- **Any v4 test** that uses `?seed=42` and is disturbed by a random incident is run again with
  `&incidents=off`. That is not a failure.

### 13.1 New tests W1–W14

W1. **Briefing content.**
- **Given** `index.html?seed=42` at 1280×800, **when** the page loads, **then** Screen A shows all of these:
  - the race distance (M4);
  - three pit losses, GREEN > VSC > SC, equal to the model's values (M5a, M5c, M5b) to 1 decimal;
  - the degradation level (M6) and the SC risk (M7);
  - a planner with **at least 5 rows** and the columns Strategy, Stops, Pit-lap window, Race time and
    Delta, sorted by Delta (smallest first);
  - row 1 reading `+0.0` and selected, with the tyre card of its first compound showing ✔.
- **And** no scrollbar shows, and there are no console errors.
- **And** with `?seed=20261203` on NORMAL, the six planner rows (strategy, stops, windows, delta) equal the
  table printed in `worked-example-v4.md` for that seed. For example, row 1 is S→M→S, 2 stops, `L16–L18 /
  L32–L34`, `+0.0`.

W2. **Picking the start tyre from the planner.**
- **Given** W1, **when** I click the first row whose first compound differs from row 1's, **then** that
  compound's card shows ✔ and the row shows ►.
- **When** I click a tyre card that no row starts with (if there is one), **then** no row is selected and
  "Your own plan: start on {Compound}" shows.
- **When** I then go TO THE GRID → START RACE → GO, **then** my tower row shows that compound, at age 1
  after lap 1.

W3. **Starting grid.**
- **Given** `?seed=42`, **when** I press TO THE GRID, **then** Screen A2 lists **12** rows, each with:
  - a team stripe, the number, `CODE First Last`, the team, a qualifying time and a gap;
  - times ascending from P1 to P12;
  - P1 shows `POLE`. For P2, P6 and P12, I check by hand that each gap equals that car's time minus the
    pole time to 3 decimals.
- **And** my row (#7 VAR) is violet with ► and `YOU`, and #8 LIN shows `TM`.
- **And** after GO, the tower's lap-1 order lists the same 12 codes.
- [v6] **And** the Pos column shows exactly 1 to 12 (`grid_position`, 1-based), with no `P0`.
- [v6] **Given** `?seed=20261203`, **then** the P1 row is #8 LIN (slot 0, `grid_position` = 1, the
  model-spec-v5 worked line), and P12's gap to pole reads `+2.176` (the spread printed by the model for
  that seed).

W4. **No scrollbar at 1280×800.**
- **Given** the 1280×800 viewport, **when** the race runs on Screen B (and again with the SC overlay open
  via `?sc=5`), **then** in the console `document.documentElement.scrollWidth <= 1280 &&
  document.documentElement.scrollHeight <= 800` is `true`, and no scrollbar is visible.
- **And** all 12 tower rows are fully visible.
- **And** `getBoundingClientRect()` of the BOX THIS LAP button gives a width of at least 200 and a height
  of at least 56, with the button fully inside the viewport.
- **And** the tower, map, your-car, pit-call, log and radio boxes match the §3.2 table to ±1 px.
- **And** the same console check is `true` on Screens A, A2 and C.

W5. **Car panel and rejoin preview.**
- **Given** `?seed=42&incidents=off` on NORMAL, **during** lap 10, **then** the Your car panel shows:
  - the wear bar with a cliff marker at (cliff lap ÷ stint life) of its width;
  - the last lap, and the best lap with its lap number;
  - Ahead and Behind codes that equal my tower neighbours, with intervals equal to the tower INT values.
- **And** the pit call shows `Rejoin P{k} if you box now · loss {M5a} s (GREEN)`, with k equal to
  `window.PitWallQA.rejoin`.
- **When** I box on lap 10, **then** my position at the end of lap 10 is k, or k ± 1 if the model's per-lap
  noise moved a car within that noise range (per M9).

W6. **Flag banner and yellow outline under the SC.**
- **Given** `?seed=42&sc=20&incidents=off`, **when** lap 19 completes, **then** before I touch the overlay:
  - the banner reads `■ SAFETY CAR — n LAPS LEFT` in `#111111` on amber, where n = 3 (the forced length, `sc_duration_laps_min`), so the SC covers laps 20–22;
  - the right side reads `Pit loss now {M5b} s (SC)`;
  - the track outline is amber and the map title ends `· SC`.
- **When** the last SC lap starts, **then** the banner reads `■ SAFETY CAR IN THIS LAP`.
- **When** the first green lap starts, **then** it reads `● GREEN FLAG — RESTART` and the outline is grey.
  At the next boundary it reads `● GREEN FLAG`.
- **And** at no paused moment do the banner and the outline disagree.

W7. **Gaps close on screen under the SC.**
- **Given** `?seed=42&sc=20&incidents=off`, with nobody stopping (I press STAY OUT), **when** I note the
  INT and GAP columns at the end of lap 19 and then again at the end of lap 21 (2 SC laps), **then**:
  - at lap 21, every running car that did not pit shows an INT of **0.5–1.0**;
  - P12's GAP is at most 11.0;
  - the running order is the lap-19 order, apart from cars that pitted.
- **And** pausing during lap 22 shows the 12 map dots bunched in one tight group behind the SC marker, in
  tower order.
- **Given** the seed of the worked example's bunching case (a lead of **20 s or more** at deployment),
  **then** the leader's interval to P2 is at most 1.0 s on the restart lap.

W8. **VSC.**
- **Given** `?seed=42&vsc=20&incidents=off`, **when** lap 19 completes, **then**:
  - the VSC overlay shows M5c and M5a, and M5b < M5c < M5a;
  - the banner reads `◆ VIRTUAL SAFETY CAR …` on `#FFD23F`, and the outline is `#FFD23F`;
  - the transcript gains R14;
  - after the overlay closes, the E1c pop-up shows.
- **And** over each VSC lap, the INT of every car that did not pit changes by at most 0.2 s, and no
  position changes.
- **When** I press BOX + RESUME, **then** the log shows `PIT VAR {Old} → {New} · {M5c} s (VSC)` at the
  end of lap 20.

W9. **Race control log.**
- **Given** `?seed=42&sc=20&dnf=6@15&puncture=1@25&incidents=off` (slot 6 = BAT, slot 1 = OKA), **then**:
  - At the lap-15 boundary the top line is `L15 RETIRED BAT Batista — mechanical. Out on lap 15.`
  - At the lap-19 boundary, `L20 SAFETY CAR Deployed — incident on track. Pit loss {M5b} s.` sits above the older lines.
  - At the lap-25 boundary there is a `PUNCTURE OKA Okafor — puncture on {Compound}. Pitting.` line, with OKA's `PIT` line above it.
  - SC-lap stops read `PIT … (SC)`.
  - No `FASTEST LAP` line appears before lap 3.
- **And** entries are always newest first, with the §3.2b order inside one boundary, and at most **7**
  lines are ever visible.

W10. **Engineer suggestion.**
- **Given** `?seed=42&incidents=off`, **while** I watch laps 1–10 at Normal speed, **then**:
  - the suggestion line changes only at lap boundaries, never mid-lap;
  - at every boundary its text equals the §3.2c template applied to `window.PitWallQA.suggestion`.
- **When** it shows a box suggestion and I press E, **then** Next tyre becomes that compound and no box is
  armed.
- **When** it turns into `Box lap {L} for X` with no box armed and voice on, **then** R19a is spoken.
- **Given** `&sc=20`, **then** the line updates at the same boundary as the banner.

W11. **New radio lines.**
- **Given** `?seed=42&vsc=12&sc=30&dnf=0@20&puncture=5@40&incidents=off` (slot 0 = LIN, slot 5 = VAR; VSC laps 12–13, SC laps 30–32), with sound and voice on,
  **then** the transcript shows, with their speaker labels:
  - R14 at the lap-11 boundary;
  - R15 at the lap-12 boundary (lap 13 is the last VSC lap);
  - R18 `Lindqvist is out — mechanical. It's down to us now.` at lap 20;
  - R3 at lap 29, then R16 after lap 30;
  - R17 DRIVER `Puncture! I've got a puncture!` at lap 40.
- **And** each Voice line plays the §9.3 sequence (beep, static, speech, beep).

W12. **Results screen.**
- **Given** `?seed=42&sc=20&dnf=6@15&incidents=off` (slot 6 = BAT) on NORMAL, played to the end at Fast speed,
  **then** Screen C fits 1280×800 with no scrollbar, and:
  - the verdict matches "P5 or better";
  - 12 rows are shown: 11 classified, then BAT with `—`, `{grid} → DNF`, `L15 mechanical` and 0 pts;
  - the Pts column follows the §7 table (20, 15, 12, 10, 8, 6, 4, 2, 0 …);
  - Halcyon's team points equal the VAR Pts plus the LIN Pts;
  - each Grid→Fin arrow matches its numbers.
- **And** the strategy chart has 12 rows:
  - each finisher's stint labels add up to the race distance;
  - BAT's bar ends at lap 15 with `✕ L15`;
  - an `SC` band covers laps 20–22 (the forced length of 3 laps).
- **And** the position chart has P1 at the top and laps 0 to the race distance on the x axis. My line
  starts at my grid position, has a `P` marker on my in-lap, and the same SC band.

W13. **Player retirement.**
- **Given** `?seed=42&dnf=5@12&incidents=off` (slot 5 = VAR, the player), **when** lap 12 completes, **then**:
  - the Retired overlay shows "#7 Theo Varga: mechanical.";
  - R20 plays;
  - after WATCH TO THE FINISH, BOX THIS LAP is disabled and the pit call reads `Retired`.
- **Given** the same URL again, **when** I press SKIP TO RESULTS, **then** Screen C appears within 2 s,
  and shows:
  - the verdict `RETIRED — TARGET MISSED`;
  - my row as `— … → DNF · L12 mechanical`;
  - my position line ending at lap 12 with `✕`;
  - YOUR RACE reading "Retired on lap 12: mechanical."

W14. **Reduced motion for the new elements.**
- **Given** DevTools → Rendering → "Emulate CSS prefers-reduced-motion: reduce" and
  `?seed=42&sc=20&incidents=off`, **then**:
  - the banner and outline change instantly at the lap-19 boundary, with no pulse or transition;
  - log lines appear without sliding;
  - the suggestion highlight is solid;
  - grid rows appear all at once;
  - both result charts appear fully drawn.
- **And** the v4 B12 reduced-motion items still hold.
- **And** the same URL with and without reduced motion gives identical classifications and times.

### 13.2 What happens to every v4 test

**v2 tests (§8).**

| v4 test | Status | New text or reason |
|---|---|---|
| 1 Setup defaults | **Rewritten** | **Given** I open `index.html`, **then** Screen A shows NORMAL selected, the target "P5 or better", planner row 1 selected with its first compound's card showing ✔, the three cards with their cliff laps (M17) and TO THE GRID enabled, with no console errors. *(The grid slot line moved to Screen A2: see W3.)* |
| 2 Race length | **Rewritten** | **Given** Normal speed and `?seed=42&sc=20&vsc=35&incidents=off`, **when** I go TO THE GRID → START RACE → GO, press STAY OUT + RESUME at once at each overlay, and time the race, **then** Results appear after (race distance × 3.0 s) ± 5 s, not counting overlay time. Neutralised laps take 3.0 s like the others. |
| 3 Pit stop | Kept | — |
| 4 Cancel box | Kept | — |
| 5 Last-lap lock | Kept | — |
| 6 Tyre cliff | **Rewritten** | As v4 test 6, with the URL `?seed=42&incidents=off` (so that a puncture past the cliff cannot end the run early) and the start chosen with the SOFT card. The text and checks are otherwise unchanged. |
| 7 Safety car alert | **Rewritten** | **Given** `?seed=42&sc=20&incidents=off`, **when** lap 19 completes, **then** the game auto-pauses with the SC overlay showing M5b and M5a, the bunching sentence and the SC length. The banner reads `■ SAFETY CAR — n LAPS LEFT`, and the radio shows R3 "SAFETY CAR, SAFETY CAR". |
| 8 Cheap stop under SC | **Rewritten** | **Given** test 7's state, **when** I press BOX + RESUME, **then** at the end of lap 20 the log reads `PIT VAR … · {M5b} s (SC)`, and the Result line says "stop under safety car on lap 20 saved ~Ys", with Y = M5a − M5b. *(The v4 lap-time comparison no longer holds, because bunching changes SC lap times.)* |
| 9 Rivals react to SC | **Rewritten** | **Given** HARD with `?seed=42&sc=20&incidents=off`, **then** at the end of lap 20 every AI car (the teammate included) with age ≥ ⌈0.4 × cliff⌉ at the end of lap 19 and more than 5 laps left shows `PIT` and an R13 line ending "(under SC)". On EASY with the same URL, an AI car boxes on lap 20 only if its rule 4 or rule 5 stop was due anyway. |
| 10 End of race and scoring | **Rewritten** | **Given** the final lap completes, **then** Screen C shows 12 rows ordered as in §7, a verdict that matches the difficulty's target, Pts from the §7 table, and a score breakdown whose arithmetic matches §7. |
| 11 2-compound rule | **Rewritten** | **Given** NORMAL, `?seed=42&incidents=off`, starting on MEDIUM and never boxing, **when** the race ends, **then** my row is below every legal classified car and above any DNF row, with the tag `RULE` and 0 pts. The banner reads TARGET MISSED and YOUR RACE reads "Classified last: only one compound used." No AI row carries `RULE`. |
| 12 Same seed, same race | Kept | — (it now includes incidents, which use the seeded generator) |

**Broadcast tests (§12).**

| v4 test | Status | New text or reason |
|---|---|---|
| B1 Map spacing | **Rewritten** | As v4 B1, with "per the mapping" meaning `track-mapping-v2.md` (M19) and 12 dots. The URL is `?seed=42&incidents=off`. |
| B2 Pit lane | Kept | — |
| B3 SC marker and pop-ups | **Rewritten** | As v4 B3 with `?seed=42&sc=20&incidents=off`. In addition, the track outline is amber exactly while the `SC` marker is shown. |
| B4 Tower toggle and arrows | **Rewritten** | As v4 B4, with **12 rows**, all visible without scrolling, and car-B rows with the split stripe (§3.6a). |
| B5 Pit-stop pop-up | Kept | — |
| B6 Battle pop-up | Kept | — (the green-flag condition now also excludes VSC laps, which §3.8a states) |
| B7 Fastest-lap pop-up | Kept | — |
| B8 Radio card | Kept | — |
| B9 Mute | Kept | — |
| B10 Voice off and fallback | Kept | — |
| B11 First-click gating | Kept | — (the first click is now usually on Screen A) |
| B12 Reduced motion and results unchanged | **Rewritten** | **Given** reduced motion, **then** the v4 B12 motion items hold. **Given** `?seed=42`, the same tyre and the same box laps, run with and without reduced motion, **then** the classifications and times are identical. *(The comparison with build `ab33796` is retired, because brief #3 changes the sim on purpose.)* |

**Retired tests:** none retired as a whole. The only part retired is B12's comparison with `ab33796`, for
the reason given above.

---

## Appendix A — `params-v2.json` keys used in this doc

*[v5] Superseded by Appendix C. Kept for history: kept v4 text still cites these keys, and Appendix C says how each is read.*

| Key | Used in |
|---|---|
| `race_laps` | §2 arithmetic and tick, §3.2 lap counter, §4 D3, §5 `left`, §7, §8 tests 2, 5 |
| `pit_loss_s` | §2 step 3, §3.1, §3.2 projection, §3.3, §3.4, §6.1, §8 tests 7, 8 |
| `sc_pit_loss_s` | §2 step 3, §3.1, §3.2 projection, §3.3, §3.4, §6.1, §8 tests 7, 8 |
| `sc_trigger_prob_per_lap` | §2 step 4, §6.1 |
| `sc_duration_laps` | §2 step 4, §3.3, §6.1 |
| `sc_lap_multiplier` | §2, §6.1 |
| `lap_noise_range_s` | §2 (seeded RNG), §8 test 6 rationale |
| `fuel_start_kg` | Assumption 4, §3.2 fuel display |
| `fuel_burn_kg_per_lap` | Assumption 4, §3.2 fuel display |
| `car_pace_offset_s_by_slot` | §5 pace and grid |
| `difficulty_rival_pace_delta_s` | §5 pace, §7 difficulty table |
| `player_grid_slot_index_by_difficulty` | §3.1, §5 grid, §7 difficulty table, §8 test 1 |
| `grid_gap_s_per_slot` | §5 grid |
| `compounds.<c>.cliff_lap` | §3.1, §3.2 wear bar, §5 `cliff(c)`, §8 tests 1, 6, 9 |
| `compounds.<c>.pace_offset_s` | §3.1 pace ranking, §4 consequences |
| `compounds.<c>.stint_life_laps` | §3.2 wear bar fill |

Keys owned by the model and not referenced in the design (the sim uses them directly):
`base_lap_s`, `fuel_effect_s_per_kg`, `traffic_gap_s`, `traffic_penalty_s_per_lap`,
`compounds.<c>.wear_s_per_age_lap`, `compounds.<c>.cliff_extra_s_per_lap_squared`.

---

## Appendix B — Interface with `output/race-engineer/track-mapping.md` [v3, names updated in v4]

*[v5] Still valid for the v1 mapping names. The mapping v2 names are listed in Appendix C (M19).*

The names below are the exact names used in the approved `track-mapping.md`. This doc uses them
without renaming or redefining them.

**Inputs this doc supplies to the mapping (owned by the Game Designer, brief #2 assumption 6):**

| Mapping name | Value | Defined in |
|---|---|---|
| Circuit path (closed normalised path) and the lap-fraction convention (0 = S/F, arc length) | P0–P21 | §3.5 |
| `pitEntryFraction` | 0.9363 | §3.5 |
| `pitExitFraction` | 0.1036 | §3.5 |
| Pit-lane path, along which lane progress `r` ∈ [0,1] is measured by arc length | Q0–Q4, length 0.6025 | §3.5 |
| Pit box position (display only, as a value of `r`) | 0.4086 | §3.5 |
| Battle threshold (display rule, set by the boss) | `interval_s` ≤ 1.0 s | §3.8 |

**Outputs this doc consumes from the mapping:**

| Mapping name | Meaning | Used by |
|---|---|---|
| `p_i` | Lap progress ∈ [0,1) of car i at any real-time moment | map dots §3.5/§10, tooltips §3.6, B1 |
| `r`, `delay_s`, `P_s` | Pit-lane placement: at lane progress `r` the display delay is `delay_s = r * P_s`, where `P_s` is the sim's charged `pit_loss_s` or `sc_pit_loss_s` | map §3.5, pop-up E2 `{loss}`, B2 |
| SC marker at the leader's `p_i` while the lap is an SC lap | Safety-car marker position and visibility | §3.6, B3 |
| `gap_s` (lap deficit when `gap_s` ≥ one map lap) | Gap to leader; `+n LAP(S)` when lapped | tower §3.7 |
| `interval_s` | Interval to the car ahead | tower §3.7, battle E3 |
| `fastestLap_s`, `fastestSlot` | Race fastest lap time and the car holding it | ★ FL badge §3.7, pop-up E4 |
| `sc_in_this_lap` | True on the last SC lap | pop-up E1b, radio R4 |

**Name check** (run from the repo root; each count must be ≥ 1):

```sh
for n in pitEntryFraction pitExitFraction p_i interval_s gap_s fastestLap_s fastestSlot sc_in_this_lap delay_s P_s 'progress `r'; do
  printf '%-18s %s\n' "$n" "$(grep -c -- "$n" output/race-engineer/track-mapping.md)"
done
```

Output when this doc was written (lines containing each name):

```
pitEntryFraction   2
pitExitFraction    2
p_i                4
interval_s         1
gap_s              2
fastestLap_s       1
fastestSlot        1
sc_in_this_lap     1
delay_s            2
P_s                2
progress `r`       1
```

If any detail here disagrees with `track-mapping.md`, the mapping file wins.

---

## Appendix C — Model interface (topic ids → exact names) [v5, new]

**Source rule.** The names below come **only** from the section "Interface contract (exact names)" of
`output/race-engineer/model-spec-v4.md`, plus `output/race-engineer/track-mapping-v2.md` for M19. Every
name is copied exactly. The "How the design uses it" column contains no new sim names. Where it describes
UI bookkeeping, it uses plain words. If anything here disagrees with the model spec, the model spec wins,
and this table is corrected in a new version of this doc.

**Roster → model slot (M1).** The model owns team membership: Halcyon Racing (0, 5), Vireo Motorsport
(1, 6), Kestrel GP (2, 7), Ardent Racing (3, 8), Corvid Engineering (4, 9), Talon Works (10, 11). The
player is slot 5 on every difficulty. So the §3.6a names attach to slots as follows:

| Slot | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Car | LIN #8 | OKA #3 | DEL #11 | HOL #22 | BRA #5 | **VAR #7 (player)** | BAT #12 | SAA #15 | RAM #19 | FEN #21 | MOR #18 | KER #26 |

For Halcyon, the player's car A is slot 5 and the AI teammate (car B) is slot 0. For the other teams,
car A is the lower slot. Names and colours follow the slot, never the race position.

| ID | Topic | Exact names (model-spec-v4 interface contract / track-mapping-v2) | How the design uses it |
|---|---|---|---|
| M1 | 12-car field | per-car `slot`, `team_id`; 12-element arrays `car_pace_offset_s_by_slot`, `qualifying_offset_s_by_slot` | Roster table above. The design reads no pace values. |
| M2 | Per-difficulty values | `player_slot_by_difficulty`, `difficulty_rival_pace_delta_s` | The player car is the slot given by `player_slot_by_difficulty` (5 on every difficulty). There is no per-difficulty grid basis: the grid is qualifying only. v4's "HARD starts last" no longer applies. |
| M3 | Qualifying and grid | `qualifyingTimes(params,seed)` → `[{slot,qualifying_lap_s,grid_position}]`; per-car `qualifying_lap_s`, `grid_position` | Screen A2 rows in `grid_position` order. The gap to pole is the difference of `qualifying_lap_s` values. The grid does not depend on difficulty. [v6] **Convention (model-spec-v6; first defined in v5):** `grid_position` is 1-based, 1–12, and is shown as is (`P{grid_position}`). It is not `slot`. The UI never uses the model's internal zero-based index. |
| M4 | Race distance | `race_laps`; `raceDistanceKm(params,trackLengthKm)` → `race_distance_km` | `LAP n / race_laps`, and the briefing line `{race_laps} laps · {race_distance_km} km`. The design supplies `trackLengthKm` = **5.032** (the Port Aurelia lap length, a design display constant). |
| M5a | Green pit loss | `pitLossByFlag(params)` → `green_pit_loss_s` (param `pit_loss_s`) | Briefing, banner, rejoin text, overlays, YOUR RACE |
| M5b | SC pit loss | `sc_pit_loss_s` | same |
| M5c | VSC pit loss | `vsc_pit_loss_s` | same, E1c |
| M6 | Degradation | `degradationLevel(params)` → `degradation_level`, `degradation_level_s_per_lap` | The word (LOW / MEDIUM / HIGH) and the meter. The s/lap value goes in the tooltip. |
| M7 | SC risk | `scRisk(params)` → `sc_risk_pct` | Rounded to a whole percent. No VSC risk exists. |
| M8 | Strategy planner | `planStrategies(params,seed,difficulty,trackLengthKm)` → `strategy_rows`; row fields `strategy_id`, `compounds`, `stops`, `pit_lap_first`, `pit_lap_last`, `predicted_race_time_s`, `delta_to_fastest_s` | The rows come already sorted (6 rows). Window k is the k-th value of `pit_lap_first` and `pit_lap_last`, so a 2-stop row shows 2 windows, as `worked-example-v4.md` prints them. The rows assume a green-flag race, hence the §3.1 footnote. `strategy_id` is the row's identity for "your plan". |
| M9 | Rejoin preview | `rejoinPreview(cum_s_by_slot,active_order,player_slot,flag_state,params)` → `projected_player_cum_s`, `rejoin_position`, `rejoin_label` | `Rejoin P{rejoin_position} if you box now`, called with the running lap's `flag_state`. `window.PitWallQA.rejoin` = `rejoin_position`. |
| M10 | Engineer suggestion | `engineerSuggestion(state,params)` → `action`, `compound`, `target_lap`, `reason_code` | `action` = `stay_out` → `Stay out`. Any other action → `Box lap {target_lap} for {compound}`. The line is hidden when `reason_code` is `RETIRED`. `window.PitWallQA.suggestion` is the returned object. |
| M11 | Flag state and neutralisation laps | `flag_state` (`GREEN`, `SC`, `VSC`), `sc_start_lap`, `sc_end_lap`, `vsc_start_lap`, `vsc_end_lap`, `isScLap(race_state,lap)`, `isVscLap(race_state,lap)`; events `sc_deploy`, `vsc_deploy` (with `end_lap`), `flag_state_change`; lap step `stepRaceLap(race_state,params)` → `{race_state,events}` | Banner state = the running lap's flag. Laps left = end lap − running lap + 1. The last SC / VSC lap is the lap equal to `sc_end_lap` / `vsc_end_lap`; this **replaces the v1 mapping's `sc_in_this_lap`** for E1b, R4 and the banner. The restart lap is the first lap after the end lap. §2 steps 3–4 are one `stepRaceLap` call. |
| M12 | Incident cause | event field `slot` on `sc_deploy` / `vsc_deploy` (null when not car-specific) | `incident, {CODE}` when `slot` is not null, otherwise `incident on track`. The model has no separate crash or debris event and no crash retirement, so the design shows neither (see the reconciliation list). |
| M13 | Retirements | events `mechanical_dnf`; `puncture` with `puncture_dnf`; per-car `is_active`, `dnf_lap` | Reason words: `mechanical_dnf` → `mechanical`; `puncture` with `puncture_dnf` true → `puncture damage`. A car is retired when `is_active` is false, and `dnf_lap` is its lap. |
| M14 | Punctures | event `puncture` (`lap`, `slot`, `puncture_dnf`); per-car `puncture_count`; the stop is a `pit_stop` event | Log, E6, R17 / R22. The compound shown is the car's `tyre_compound` at the previous boundary. |
| M15 | Per-car state | `slot`, `team_id`, `cum_s`, `last_lap_s`, `best_lap_s`, `tyre_compound`, `tyre_age_laps`, `tyre_deg_s`, `grid_position`, `race_position`, `is_active`, `is_lapped`, `pit_laps`, `puncture_count`, `dnf_lap`, `qualifying_lap_s`; race `lap`, `active_order`; event `pit_stop` (`old_compound`, `new_compound`, `pit_loss_s`) | Tower, car panel, charts. [v6] `race_position` is 1-based and `null` when retired; a `null` shows as `OUT` / `—`. The UI derives four things from its own per-lap record, with no new sim names: stops = the count of `pit_laps`; compounds used = the distinct `tyre_compound` values seen; the best lap's lap number = the lap at which `best_lap_s` last improved; and the `(SC)` / `(VSC)` suffix = `isScLap` / `isVscLap` for the in-lap. |
| M16 | Fuel | `fuel_start_kg`, `fuel_burn_kg_per_lap` | The fuel shown during lap n is the spec's `max(0, fuel_start_kg − (n−1)·fuel_burn_kg_per_lap)`. |
| M17 | Compound constants | `compounds.{soft\|medium\|hard}.{pace_offset_s,cliff_lap,stint_life_laps}` | Tyre cards, wear bar and cliff marker, AI notation `cliff(c)` |
| M18 | Test hooks [v7] | `createRace(params,options,testOverrides)` → `RaceState` (third argument optional; `options` is `RaceStartOptions` `{difficulty,startCompound,seed}`; stored as `race_state.test_overrides`); `stepRaceLap(race_state,params)` → `{race_state,events}` (no override argument); `RaceTestOverrides` with `incidents_off`, `force_sc_start_lap`, `force_vsc_start_lap`, `force_dnf` `{slot,lap}`, `force_puncture` `{slot,lap}`; transport `?incidents=off`, `?sc=N`, `?vsc=N`, `?dnf=SLOT@N`, `?puncture=SLOT@N`; errors `RaceTestOverrideError` / `INVALID_TEST_OVERRIDES`; event `test_override_error` / `TARGET_ALREADY_RETIRED`; durations `sc_duration_laps_min`, `vsc_duration_laps_min`; event `mechanical_dnf`, field `puncture_dnf` | §13.0. The UI-side query adapter parses `location.search` into one `RaceTestOverrides` object and passes it **only** as the third argument of `createRace`, once per race. `stepRaceLap` is called without it. A thrown `RaceTestOverrideError` keeps the UI on Screen A2. A `test_override_error` event is shown only in `window.PitWallQA.testOverrideErrors`. Tests use numeric SLOT values only. |
| M19 | Mapping v2 | `p_i`, `gap_s`, `interval_s`, `lap_time_scale_s`, `alpha`, `pitEntryFraction`, `pitExitFraction`, pit-lane `r` / `delay_s` / `P_s` (unchanged from v1; under VSC `P_s` is `vsc_pit_loss_s`), lapped count `floor(gap_s/lap_time_scale_s)` with `is_lapped`; fastest-lap history unchanged from v1 (`fastestLap_s`, `fastestSlot`) | Map dots, tower INT / GAP, `+N LAPS`, ★ FL, E4, the log's FASTEST LAP line. The SC marker stays on the leader. Retired cars are removed from the map and from timing. The leader's interval shows `LEAD` (the mapping's `—`). |
| M20 | Classification | `classification`; per-car `cum_s`, `is_lapped`, `dnf_lap` | Results rows in `classification` order: finishers first, then retirements (earlier `dnf_lap` first, as mapping v2 states). The UI then applies the game's 2-compound `RULE` re-order (§7). |

**`params-v2.json` keys cited in kept v4 text → v4 contract names.**

| v4 key (params-v2) | Now read as |
|---|---|
| `race_laps`, `pit_loss_s`, `sc_pit_loss_s`, `sc_lap_multiplier`, `lap_noise_range_s`, `fuel_start_kg`, `fuel_burn_kg_per_lap`, `car_pace_offset_s_by_slot`, `difficulty_rival_pace_delta_s`, `grid_gap_s_per_slot`, `compounds.<c>.cliff_lap` / `.pace_offset_s` / `.stint_life_laps` | Same name in the v4 contract |
| `sc_duration_laps` | `sc_duration_laps_min` … `sc_duration_laps_max`; the actual length is `sc_end_lap` − `sc_start_lap` + 1 (M11) |
| `sc_trigger_prob_per_lap` | No longer exists. The SC comes from `crash_debris_incident_prob_per_lap` and `crash_to_sc_share` (model-owned; the design does not use them) |
| `player_grid_slot_index_by_difficulty` | No longer exists. Use `player_slot_by_difficulty` (M2) and the qualifying grid (M3) |
| mapping v1 `sc_in_this_lap` | Running lap = `sc_end_lap` (M11) |

**Name check.** This script checks every contract name above against the two files. It is run from the
repo root, and every count must be ≥ 1.

```sh
for n in slot team_id car_pace_offset_s_by_slot qualifying_offset_s_by_slot player_slot_by_difficulty \
 difficulty_rival_pace_delta_s qualifyingTimes qualifying_lap_s grid_position race_laps raceDistanceKm \
 trackLengthKm race_distance_km pitLossByFlag green_pit_loss_s pit_loss_s sc_pit_loss_s vsc_pit_loss_s \
 degradationLevel degradation_level degradation_level_s_per_lap scRisk sc_risk_pct planStrategies \
 strategy_rows strategy_id compounds stops pit_lap_first pit_lap_last predicted_race_time_s \
 delta_to_fastest_s rejoinPreview projected_player_cum_s rejoin_position rejoin_label engineerSuggestion \
 action compound target_lap reason_code flag_state sc_start_lap sc_end_lap vsc_start_lap vsc_end_lap \
 isScLap isVscLap sc_deploy vsc_deploy flag_state_change end_lap stepRaceLap mechanical_dnf puncture \
 puncture_dnf is_active dnf_lap puncture_count pit_stop old_compound new_compound cum_s last_lap_s \
 best_lap_s tyre_compound tyre_age_laps tyre_deg_s race_position is_lapped pit_laps active_order \
 classification fuel_start_kg fuel_burn_kg_per_lap cliff_lap stint_life_laps pace_offset_s \
 crash_debris_incident_prob_per_lap vsc_trigger_prob_per_lap mechanical_dnf_prob_per_car_lap \
 puncture_base_prob_per_car_lap puncture_post_cliff_prob_per_car_lap puncture_dnf_prob \
 sc_duration_laps_min vsc_duration_laps_min sc_lap_multiplier lap_noise_range_s grid_gap_s_per_slot \
 crash_to_sc_share; do
  c=$(sed -n '/^## Interface contract/,/^## Calibration/p' output/race-engineer/model-spec-v6.md | grep -c -- "$n")
  printf '%-40s %s\n' "$n" "$c"; done
for n in p_i gap_s interval_s lap_time_scale_s alpha pitEntryFraction pitExitFraction P_s is_lapped classification; do
  printf '%-40s %s\n' "mapping-v2:$n" "$(grep -c -- "$n" output/race-engineer/track-mapping-v2.md)"; done
```

[v7] Output re-run against `model-spec-v6.md` when v7 was written (`fastestLap_s`, `fastestSlot`, `r` and `delay_s` are v1 mapping
names that mapping v2 keeps "unchanged from v1"; review 19 checked them):

```
slot                                     13
team_id                                  1
car_pace_offset_s_by_slot                1
qualifying_offset_s_by_slot              1
player_slot_by_difficulty                1
difficulty_rival_pace_delta_s            1
qualifyingTimes                          1
qualifying_lap_s                         2
grid_position                            3
race_laps                                5
raceDistanceKm                           1
trackLengthKm                            1
race_distance_km                         2
pitLossByFlag                            1
green_pit_loss_s                         2
pit_loss_s                               4
sc_pit_loss_s                            3
vsc_pit_loss_s                           3
degradationLevel                         1
degradation_level                        2
degradation_level_s_per_lap              2
scRisk                                   1
sc_risk_pct                              2
planStrategies                           1
strategy_rows                            2
strategy_id                              1
compounds                                2
stops                                    1
pit_lap_first                            1
pit_lap_last                             1
predicted_race_time_s                    1
delta_to_fastest_s                       1
rejoinPreview                            1
projected_player_cum_s                   1
rejoin_position                          1
rejoin_label                             1
engineerSuggestion                       1
action                                   1
compound                                 7
target_lap                               1
reason_code                              1
flag_state                               4
sc_start_lap                             5
sc_end_lap                               2
vsc_start_lap                            3
vsc_end_lap                              1
isScLap                                  1
isVscLap                                 1
sc_deploy                                1
vsc_deploy                               1
flag_state_change                        1
end_lap                                  3
stepRaceLap                              3
mechanical_dnf                           3
puncture                                 11
puncture_dnf                             3
is_active                                2
dnf_lap                                  2
puncture_count                           1
pit_stop                                 1
old_compound                             1
new_compound                             1
cum_s                                    3
last_lap_s                               1
best_lap_s                               1
tyre_compound                            1
tyre_age_laps                            1
tyre_deg_s                               2
race_position                            1
is_lapped                                1
pit_laps                                 1
active_order                             2
classification                           1
fuel_start_kg                            1
fuel_burn_kg_per_lap                     1
cliff_lap                                1
stint_life_laps                          1
pace_offset_s                            1
crash_debris_incident_prob_per_lap       1
vsc_trigger_prob_per_lap                 1
mechanical_dnf_prob_per_car_lap          1
puncture_base_prob_per_car_lap           1
puncture_post_cliff_prob_per_car_lap     1
puncture_dnf_prob                        1
sc_duration_laps_min                     3
vsc_duration_laps_min                    2
sc_lap_multiplier                        1
lap_noise_range_s                        1
grid_gap_s_per_slot                      1
crash_to_sc_share                        1
mapping-v2:p_i                           1
mapping-v2:gap_s                         2
mapping-v2:interval_s                    1
mapping-v2:lap_time_scale_s              2
mapping-v2:alpha                         2
mapping-v2:pitEntryFraction              1
mapping-v2:pitExitFraction               1
mapping-v2:P_s                           1
mapping-v2:is_lapped                     1
mapping-v2:classification                3
```

**[v6, updated in v7] Override, entry-point and `grid_position` name check.** It is run from the repo root
against model-spec-v6's Interface contract (which includes the override section) and its grid convention.
Every count must be ≥ 1:

```sh
sec=$(sed -n '/^## Interface contract/,/^## Calibration/p' output/race-engineer/model-spec-v6.md)
for n in createRace stepRaceLap RaceParams RaceStartOptions startCompound test_overrides RaceTestOverrideError \
 INVALID_TEST_OVERRIDES test_override_error TARGET_ALREADY_RETIRED is_active RaceTestOverrides incidents_off force_sc_start_lap force_vsc_start_lap force_dnf force_puncture \
 '?incidents=off' '?sc=N' '?vsc=N' '?dnf=SLOT@N' '?puncture=SLOT@N' sc_duration_laps_min vsc_duration_laps_min \
 mechanical_dnf puncture_dnf slot lap; do
  printf '%-24s %s\n' "$n" "$(printf '%s\n' "$sec" | grep -cF -- "$n")"; done
printf '%-24s %s\n' "grid_position 1-based" "$(grep -c 'grid_position` is \*\*1-based\*\*' output/race-engineer/model-spec-v6.md)"
```

[v7] Output when v7 was written:

```
createRace               4
stepRaceLap              3
RaceParams               3
RaceStartOptions         2
startCompound            1
test_overrides           1
RaceTestOverrideError    4
INVALID_TEST_OVERRIDES   2
test_override_error      2
TARGET_ALREADY_RETIRED   2
is_active                2
RaceTestOverrides        4
incidents_off            2
force_sc_start_lap       2
force_vsc_start_lap      2
force_dnf                4
force_puncture           4
?incidents=off           2
?sc=N                    2
?vsc=N                   2
?dnf=SLOT@N              2
?puncture=SLOT@N         2
sc_duration_laps_min     3
vsc_duration_laps_min    2
mechanical_dnf           3
puncture_dnf             3
slot                     13
lap                      19
grid_position 1-based    1
```


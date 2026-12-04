# Task 21 — game-designer: Race-weekend design (design doc v5)

**Owner:** game-designer
**Created by:** Producer
**Depends on:** none to start. It runs in parallel with 20. **Lesson from rounds 1 and 2:** do not
invent param, function or field names. Write screens and rules first. Fill **Appendix C (model
interface)** only from the "Interface list" section of `output/race-engineer/model-spec-v4.md`,
once the producer tells you task 20 is done. Until then, describe each value by topic only.

## Goal
Redesign the pre-race, race and results screens so that a race feels like a real race weekend.
The race dashboard must fit 1280×800 with no scrolling, and every brief #2 broadcast, radio and
audio feature stays.

## Inputs
- `tasks/00c-brief-race-weekend.md`: request items 5–10, assumptions 1, 4, 5, 7 and 8
- `output/game-designer/design-doc-v4.md`: the approved design (do not modify)
- `output/developer/index.html`, `game.js`, `style.css` (read only): the current screens
- `output/race-engineer/model-spec-v4.md` + `track-mapping-v2.md`, once task 20 is done

## Expected output
- `output/game-designer/design-doc-v5.md`. It keeps v4 content unless replaced. Mark every changed or
  added section `[v5]`. Every v4 section that is removed says why.

## Acceptance criteria
- [ ] The header cites this task and its inputs, and lists which v4 rules and tests change and which stay.
- [ ] **Teams:** 6 fictional teams × 2 drivers (12 fictional driver names), reusing the v4 colours.
      The player's team and car are identified. No real driver or team names (state the check you did).
- [ ] **Briefing screen:** ASCII wireframe with every label. It shows race distance, pit loss
      green / SC / VSC, degradation level, SC risk, and a planner table with **≥ 5** rows and columns
      compounds, stops, pit-lap window, delta to fastest. Say how the player picks a start tyre from it.
- [ ] **Grid screen** (or grid panel): all 12 cars with position, team stripe, driver and qualifying
      time plus gap to pole, and the player highlighted.
- [ ] **Race dashboard at 1280×800:** an ASCII wireframe **with pixel boxes** (x, y, w, h for each
      region) whose union fits 1280×800. It has the tower on the left with 12 rows visible, the map in
      the centre, and the race control + radio log beside or under it. The player car panel shows tyre
      wear vs cliff, last and best lap, car ahead and behind with intervals, a BOX THIS LAP button at
      least 200×56 px, and the "rejoin P__ if you box now" preview.
- [ ] **Flags:** banner states GREEN / SAFETY CAR / VSC with text + colour (not colour alone). The
      track outline turns yellow under SC and VSC. Timing of change (which lap or moment) is defined.
      Text contrast meets WCAG AA 4.5:1, with the ratios listed.
- [ ] **Race control log:** an entry template for each event (SC, VSC, crash or debris, DNF, puncture,
      pit stop, fastest lap), plus the newest-first order and the maximum number of visible lines.
- [ ] **Engineer suggestion line:** its position, its update moment (per lap), its text template
      (e.g. "Box lap 29 for Medium"), and a statement that its content comes only from the Race
      Engineer's suggestion rule.
- [ ] **New radio lines** for SC, VSC, puncture, teammate DNF and suggestion, each with trigger and
      speaker. They are added to the v4 radio list.
- [ ] **Results screen:** ASCII wireframe with a verdict vs team target (target per difficulty defined),
      a classification of 12 rows with grid → finish, gap and points (fictional points table defined),
      DNF rows, a tyre-strategy bar chart for all 12 cars (compound colour + letter, stint lengths in laps),
      and a lap-by-lap position chart for the player car (axes, SC/VSC laps shaded).
- [ ] **Reduced motion:** the rule for every new animated element (flag banner, yellow outline, log
      entries, charts).
- [ ] **Length:** a full race at Normal speed still takes 2–5 real minutes with 12 cars. Say how SC/VSC
      pauses count.
- [ ] **Tests:** 10–14 new Given/When/Then browser tests covering items 5–10, including one that
      checks no scrollbar at 1280×800 and one that checks gaps close on screen under SC. Every v4 test
      is listed as kept, rewritten (with the new text) or retired (with the reason).

## Status
done (2026-12-03). Output: `output/game-designer/design-doc-v5.md` (+ `output/game-designer/contrast-v5.py`).
Appendix C was filled from the "Interface contract (exact names)" section of `model-spec-v4.md` and from
`track-mapping-v2.md`. The name check passes (all counts ≥ 1). The header lists 9 reconciliation changes
and 2 open points for review 22: no test-hook names in the contract, and `grid_position` assumed 1-based.

## Blockers
none

# Task 02 — game-designer: Pit Wall game design doc

**Owner:** game-designer
**Created by:** Producer
**Depends on:** none to start. Can run in parallel with 01. Read
`output/race-engineer/model-spec.md` once it exists and align with its decisions.
The Steward checks consistency between 01 and 02 in task 03.

## Goal
Design the player experience of Pit Wall: screens, decisions, rivals, events,
scoring and difficulty. A new F1 fan should understand it within 30 seconds and
finish a full race in 2–5 real minutes.

## Inputs
- `tasks/00-brief.md`: request and assumptions (single race, strategy only, no rain unless optional)
- `roles/game-designer.md`: required sections and quality bar
- `output/race-engineer/model-spec.md` (once available): which strategic decisions the model supports

## Expected output
- `output/game-designer/design-doc.md`

## Acceptance criteria
- [ ] The doc starts with a header citing this task and its input files (AGENTS.md rule 11)
      and lists any assumptions.
- [ ] It contains all 8 sections required by `roles/game-designer.md`, in that order.
- [ ] Every screen (at least pre-race setup, race view and result) has an ASCII wireframe,
      and every button and control is labelled.
- [ ] Player decisions are listed exactly. At minimum: starting compound, when to pit,
      and which compound to fit. Each one says when it is allowed (e.g. "pit call must be
      made before lap N crosses the line").
- [ ] The doc names a fixed sim speed in seconds per lap and a lap count (or a range
      deferred to `race_laps`). The arithmetic must show the race takes 2–5 real minutes.
      Pause and speed controls, if any, must be specified.
- [ ] AI rivals: the exact count (at least 3 teams), fictional team and driver names, and
      the rule each rival uses to choose and change strategy, including reacting to safety cars.
- [ ] The safety car alert is specified: what the player sees and how many laps they have to react.
- [ ] Win/lose conditions and scoring are defined, plus at least 2 difficulty levels with the
      concrete differences between them, described as behaviours. The Race Engineer owns the numbers.
- [ ] The doc includes 8–12 Given/When/Then acceptance tests that can be checked by hand in
      the browser. At least one must cover each of: pit stop, safety car, tyre cliff, end of race.
- [ ] The doc must not invent physics numbers (tyre life, pit loss, etc.); it references
      `params.json` keys instead.
- [ ] No official F1, FIA, team, driver, sponsor or circuit names. No feature that needs a
      backend, accounts or network.

## Status
done (2026-11-30). Written before model-spec.md existed; params keys provisional (see doc Assumptions).

## Blockers
none

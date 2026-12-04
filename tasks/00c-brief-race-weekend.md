# 00c — Boss's brief #3: race weekend (sim depth + full-screen dashboard)

**Received:** 2026-12-03 · **Recorded by:** Producer
**Builds on:** the approved Pit Wall v1 and the brief #2 broadcast upgrade. Model
`output/race-engineer/model-spec-v3.md` + `params-v2.json`, mapping `output/race-engineer/track-mapping.md`,
design `output/game-designer/design-doc-v4.md`, build `output/developer/` at `704c096`.

## Request (verbatim)

New request (brief #3): make Pit Wall feel like a real race weekend, on screen and on track.

Simulation (Race Engineer):
1. Safety car bunching: while the safety car is out, every gap in the field closes
   to about 0.5–1.0 s behind the leader within 1–2 laps, and lapped cars stay in order.
   A safety car must be able to wipe out a big lead.
2. Virtual safety car (VSC): a separate, more common neutralisation. Everyone slows
   by a set amount and gaps are frozen (no bunching). Pit loss under VSC sits between
   green-flag and safety-car loss.
3. Incidents that cause them: random crashes or debris (SC or VSC), mechanical DNFs,
   and tyre punctures that become likely when a tyre is worn past its cliff.
4. A bigger field: at least 10 cars from at least 5 fictional teams.

Pre-race screen (Game Designer + Developer):
5. A strategy briefing: race distance, pit loss (green / SC / VSC), tyre degradation
   level, SC risk, and a strategy planner table listing at least 5 candidate strategies
   (compounds, stops, pit-lap window, time delta to the fastest).
6. The starting grid with qualifying times.

Race screen:
7. A dashboard that fits a 1280×800 window without scrolling: timing tower on the
   left, the track map in the centre, and a race control and radio log beside or
   under it. The player's car panel shows tyre wear against the cliff, last and best
   lap, car ahead and behind, and a big BOX THIS LAP button with a "rejoin P__ if you
   box now" preview.
8. A flag banner for GREEN / SAFETY CAR / VSC, and the track outline turns yellow
   under SC/VSC.
9. A race-engineer suggestion line that updates live (e.g. "Box lap 29 for Medium").

Results screen:
10. A verdict against the team's target, a classification with grid → finish,
    gap and points, a tyre-strategy bar chart for every car, and a lap-by-lap
    position chart for the player's car.

Keep everything from brief #2 (sound, radio voice, broadcast tower).

Constraints: still a static page (open index.html, no server, no files from the network),
no official F1 names, logos or graphics, all existing tests updated and passing,
respect prefers-reduced-motion. Rain is optional, and only if everything else is done.

Review rule for this brief: the Race Steward must also play one full race as an F1 fan
and fail the build if anything looks unrealistic (for example, gaps not closing under
the safety car), even when every written criterion passes.

## Producer's interpretation

Unlike brief #2, this brief **does** change the simulation. Race results for a given seed
will differ from build `704c096`, and that is intended. The work splits in two. The Race
Engineer extends the model (SC bunching, VSC, incidents, DNFs, punctures, a 12-car field,
qualifying) and defines every *number the UI shows that comes from the sim*: the strategy
planner rows, pit windows, the "rejoin P__" preview and the live engineer suggestion.
The Game Designer redesigns three screens (briefing + grid, a 1280×800 race dashboard,
results) around those numbers, keeping all brief #2 broadcast and audio features. Success
means an F1 fan watching a race sees the field bunch up behind the safety car, sees VSC
freeze the gaps, sees cars retire, and finishes with a results screen that explains how
the strategy played out.

## Assumptions (stated, not silently guessed)

1. **Field: 12 cars, 6 fictional teams, 2 cars each.** This reuses the six existing fictional
   teams and colours from design v4. The player strategises for **one** car. Their teammate is
   an AI car. The Race Engineer sets per-car pace; the Game Designer sets names and colours.
2. **The simulation stays lap-based.** Bunching and VSC are modelled per lap. Within-lap
   motion is still only the mapping's interpolation, which the Race Engineer updates for
   bunched SC gaps and VSC.
3. **"Lapped cars stay in order"** means that under SC, no car changes position in the
   running order, lapped cars included. Lapped cars are not let past to unlap themselves.
   This keeps the model simple, and the Race Engineer states it in the spec.
4. **Numbers belong to the model.** Candidate strategies, pit-lap windows, time deltas,
   degradation level, SC risk, qualifying times, the rejoin preview and the suggestion line
   are all computed by functions the Race Engineer specifies. The Designer decides only
   layout, wording and labels. The Developer implements both and invents neither.
5. **Points and the team target** are game rules owned by the Game Designer. They use a
   fictional points table and a target that depends on difficulty.
6. **Existing tests:** `golden.test.mjs` compared against `ab33796` and can no longer pass
   once the sim changes. It is replaced by a new golden reference at the brief #3 build, plus
   a check that a race with all incidents disabled still follows the v3 lap-time formula.
   Each brief #2 browser test is either kept or explicitly rewritten, never silently dropped.
7. **Rain is out of scope for this round.** If every brief #3 task is APPROVED, the producer
   asks the boss before opening a rain task.
8. **Target window:** desktop Chrome at 1280×800 CSS px viewport, zoom 100 %.

## Deliverables → owner

| # | Deliverable | Owner |
|---|---|---|
| 20 | Model v4: SC bunching, VSC, incidents, 12-car field, qualifying, strategy/rejoin/suggestion functions; mapping v2 | Race Engineer |
| 21 | Design doc v5: briefing + grid, 1280×800 dashboard, flags, suggestion, results | Game Designer |
| 22 | Review of 20 + 21 | Race Steward |
| 23 | Build brief #3 | Developer |
| 24 | Review of the build, including a full fan playtest | Race Steward |

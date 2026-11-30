# 00b — Boss's brief #2: broadcast-style race screen

**Received:** 2026-11-30 · **Recorded by:** Producer
**Builds on:** the approved Pit Wall v1. Model `output/race-engineer/model-spec-v3.md` +
`params-v2.json`, design `output/game-designer/design-doc-v2.md`, build `output/developer/` at `ab33796`.

## Request (verbatim)

New request: upgrade Pit Wall's race screen so it feels like watching a live F1 broadcast.

1. Animated track map: an original fictional circuit outline for Port Aurelia with a pit
   lane. Each car is a dot in its team colour, moving around the lap. The player's car is
   highlighted, and the safety car is shown when it is out. Dot spacing must come from the
   sim's real gaps, not random animation.
2. Broadcast-style timing tower: team-colour stripes, round tyre icons (S/M/H), a toggle
   between interval and gap-to-leader, and up/down arrows for position changes.
3. Event pop-ups that slide in and out: "Battle for P3" when cars are within 1.0 s,
   pit-stop time, "Safety car deployed / in this lap", "Fastest lap".
4. Radio transcript card with an animated sound-wave bar and who is speaking (engineer
   or driver).
5. Sound: the browser's built-in speech voice for team radio ("Box, box. Box this lap.",
   "Safety car, safety car.", "Copy.", tyre warnings), wrapped in synthesized radio
   static and a beep before and after. Pit-stop and lights-out sounds too. Mute button,
   sound starts only after the player's first click, and a setting to turn voice off.

Constraints: an original design inspired by broadcast graphics. No official F1 graphics,
fonts, logos, team liveries or real radio recordings. No audio or image files: use
Web Audio and speechSynthesis only. It must stay a static page (open index.html), the
existing sim tests must still pass, and the simulation numbers must not change.
Respect prefers-reduced-motion.

## Producer's interpretation

This is a presentation-layer upgrade only. The race outcome for any seed and set of
choices must stay byte-for-byte what it is today, with no new physics and no param
changes. The new work is:
- a map that places each car using the sim's cumulative times
- a timing tower
- an event pop-up system
- a radio card
- a fully synthesized audio layer

All of it must stay accessible (mute, voice off, reduced motion) and static.

## Assumptions

1. **Unchanged:** `params.json` is unchanged (`diff` against `params-v2.json` is empty). Every
   lap time, order and stop for a given seed and set of inputs is identical to build `ab33796`.
   The sim may only *expose* more data, such as per-lap times for the fastest lap.
2. **The sim stays lap-based.** Smooth within-lap motion is an interpolation that the Race
   Engineer defines from sim outputs. It is never a separate simulation.
3. **Speech and static:** browser `speechSynthesis` audio cannot be routed through Web Audio.
   So "wrapped in static" means a synthesized beep and static burst before the line, optional
   static under it, and a beep and static after it. Speech is not filtered.
4. **Voices vary by browser.** If no voice is available, or voice is off, the radio card and
   transcript still work silently.
5. **Battle threshold:** fixed by the boss at an interval of 1.0 s. It is a display rule, not a physics value.
6. **Ownership:** team colours, circuit shape and pit-lane placement are visual design, owned by
   the Game Designer. How time maps to track position is model work, owned by the Race Engineer.

## Deliverables → owner

| # | Deliverable | Owner |
|---|---|---|
| 13 | Time-to-track-position mapping (map dots, pit lane, safety car) | Race Engineer |
| 14 | Broadcast UI + audio design doc (v3) | Game Designer |
| 15 | Review of 13 + 14 | Race Steward |
| 16 | Build the broadcast race screen | Developer |
| 17 | Review of the build | Race Steward |

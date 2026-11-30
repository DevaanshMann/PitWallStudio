# Task 14 — game-designer: Broadcast race screen + audio design (design doc v3)

**Owner:** game-designer
**Created by:** Producer
**Depends on:** none to start. It runs in parallel with 13. **Lesson from round 1:** do
not invent params or display key names. Refer to the Race Engineer's mapping only by its
file and section (`output/race-engineer/track-mapping.md`). Cite keys only once that file
exists, and then only keys that are in it.

## Goal
Design the broadcast-style race screen and its sound so that it feels like watching a live
race broadcast. The design must stay original, accessible and buildable as a static page,
without changing any rule or number in the approved game.

## Inputs
- `tasks/00b-brief-broadcast-upgrade.md`: request, assumptions 3–6 (speech/static limits, ownership)
- `output/game-designer/design-doc-v2.md`: the approved design (do not modify)
- `output/developer/index.html`, `game.js` (read only): the current race screen
- `output/race-engineer/track-mapping.md`, once it exists

## Expected output
- `output/game-designer/design-doc-v3.md`. It contains v2 unchanged except §3 (race screen) and new
  sections for audio and motion. Mark every changed or added section `[v3]`.

## Acceptance criteria
- [ ] The header cites this task and its inputs. It says that v2 rules, scoring and tests are unchanged.
- [ ] **Track map:** the original Port Aurelia circuit is given as an ordered list of normalised (x,y)
      points, or an SVG path, with at least 8 corners, plus pit-lane entry and exit as lap fractions
      0–1. It must not trace any real circuit (name the check you did). Include an ASCII wireframe of
      the race screen with the map placed on it.
- [ ] **Markers:** six fictional team colours as hex values. They must not copy any real team's
      livery; state how you avoided that. The player highlight style and the safety car marker are
      also defined. Every colour pair used for text meets WCAG AA contrast (4.5:1), with the ratios
      listed.
- [ ] **Timing tower:** columns, team stripe, round S/M/H tyre icons (colour + letter, so it does not
      rely on colour alone), the interval / gap-to-leader toggle (control, default, keyboard
      shortcut), and the position-change arrow rule (compared with what, and for how long it shows).
- [ ] **Pop-ups:** a table of the 4 required events with trigger, text template, duration in s,
      priority, and queue/merge rule when several fire on the same lap. Battle = interval ≤ 1.0 s,
      with a rule that stops the same battle repeating every lap.
- [ ] **Radio card:** speaker label (ENGINEER / DRIVER), the sound-wave bar's behaviour while
      speaking and while idle, and the full list of radio lines. That list includes the 4 lines
      named in the brief plus tyre warnings, each with its trigger and speaker.
- [ ] **Audio:** the sequence for one radio call (beep → static → speech → static → beep), described
      in terms of Web Audio oscillators and noise, not files. Pit-stop and lights-out sounds are
      included. Mute button, voice on/off setting (default plus where it is shown), the rule that
      nothing plays before the first click, the fallback when no voice is available, and a rule
      that keeps speech from piling up at Fast speed (queue, drop or truncate; specify which).
- [ ] **Reduced motion:** for `prefers-reduced-motion: reduce`, say exactly what changes for the map
      dots, pop-ups and wave bar (e.g. dots update once per lap, pop-ups appear without sliding).
- [ ] **Originality:** no official F1 fonts (use system font stacks only), logos, liveries, graphics
      or real radio phrases beyond the generic ones the boss listed.
- [ ] Add 8–12 new Given/When/Then tests that can be checked in the browser. Together they must
      cover map spacing, pit lane, SC marker, tower toggle, each pop-up type, radio card, mute,
      voice off, first-click gating and reduced motion.

## Status
done (2026-11-30). Written before track-mapping.md existed; interface listed by topic in Appendix B of design-doc-v3.md.

## Blockers
none

# Task 43 — developer: Fix two UI bugs from the boss's playtest

**Owner:** developer
**Created by:** Producer
**Depends on:** none. The approved set is unchanged from task 39 (model `model-spec-v8.md` + `params-v3.json`, design
`design-doc-v10.md`). The boss reported these bugs on 2026-12-04, after build review 24 missed them.

## Goal
Fix two UI bugs the boss found while playing the build at `2b186b8`, and add an automated check for each so neither can return.

## Inputs
- Bug reports (boss, 2026-12-04), quoted from the producer's message:
  1. "The engineer suggestion text overlaps its label and the SET TYRE button whenever it advises a stop."
     Producer's evidence: `game.js:842` toggles the class `box` on `#suggestion-text`, which collides with the
     layout class `.box { position: absolute; … }` at `style.css:47`. The intended colour rule is `.sugg-text.box`
     (`style.css:249`).
  2. "A retired car's map label stays visible after retirement (KER after lap 16, seed 53)." Design v10 line 266
     says: "Retired cars leave the map." Producer's evidence: `map.js:111` hides the car's `<g>`, but the label
     `<text>` keeps its own `visibility="visible"` attribute (`map.js` near line 124). In SVG, a child's own
     `visible` overrides a hidden parent.
- `output/race-engineer/model-spec-v8.md`, `output/game-designer/design-doc-v10.md`, `roles/developer.md`

## Expected output
- Fixes in `output/developer/`, committed locally as `fix: …`. BUILD_NOTES lists "Fixed: boss playtest #1, #2".

## Acceptance criteria
- [x] **#1:** the suggestion state class no longer shares a name with any layout class (for example, rename it to
      `advise-stop`). In a stop-advising state at 1280×800, the bounding boxes of `#suggestion-text`, its label and
      the SET TYRE button do not intersect, and the text keeps the design's amber colour.
- [x] **#1 check:** a browser acceptance case puts the race in a state where the suggestion advises a stop (a model
      override or a known seed), then asserts the three bounding boxes are pairwise non-intersecting and that
      `#suggestion-text`'s computed `position` is not `absolute`. It must fail on `2b186b8`: run it there and
      paste the FAIL line.
- [x] **#2:** after a car retires, no element of that car (dot, halo, ring, label) is rendered on the map: computed
      visibility is `hidden`, or the element is removed, through the rest of the race.
- [x] **#2 check:** a browser case with `?seed=53` (or `dnf=SLOT@N` from the model's override contract) asserts that
      for every lap after the retirement, the retired car's label and dot are not visible. It must fail on `2b186b8`:
      run it there and paste the FAIL line.
- [x] **Regression sweep:** search for any other state class that reuses a layout class name (`box`, or any class
      with layout rules in `style.css`), and list the result in BUILD_NOTES.
- [x] Every node and browser test passes, with logs regenerated, 0 BLOCKED, and golden races unchanged. Zero
      console errors and network requests, 1280×800 with no scroll.
- [x] Commits: Conventional Commits, made locally, with no AI mentions.

## Status
done (developer, 2026-12-04). Commit `98f06a4` (fixes, U1/U2, class sweep) plus a notes commit. Details:
`output/developer/BUILD_NOTES.md`, section "Task 43".

FAIL lines on `2b186b8` (`tools/u-checks-on-2b186b8.log`, run with `PITWALL_BASE` pointing at `git archive 2b186b8`):
```
FAIL U1 Stop-advising suggestion: text, label and SET TYRE do not overlap; text not absolute; amber — "Box lap 15 for Hard" (action box); position absolute; colour rgb(255, 176, 32); … overlapping pairs: text×label, text×button
FAIL U2 Retired car (KER, dnf=11@10): no dot, hole or label rendered on the map on any later frame — 1452 frames, laps 11–20; frames with a visible KER element: 1452 (first: lap 11, label true "KER", dot false, hole false); tower INT/GAP cell "OUT"
```
After the fix (`tools/accept-weekend.log`):
```
PASS U1 … position static; colour rgb(255, 176, 32); … overlapping pairs: none
PASS U2 … 1450 frames, laps 11–20; frames with a visible KER element: 0; tower INT/GAP cell "OUT"
```
Regression sweep (`node output/developer/tools/class-sweep.mjs`): PASS, no state class shares a name with a layout class
(on `2b186b8` it reports exactly the `.box` clash). Logs regenerated:
- node: 7 files, exit 0 each, 122 PASS;
- browser runners: 14 / 19 / 25 PASS, exit 0 each, 0 BLOCKED;
- zero console errors and network requests; 1280×800 with no scroll; race length 150.8 s;
- golden 240/240 unchanged (no sim change).

## Blockers
none

# Review 15 — game-designer v1

**Reviewer:** Race Steward
**Task reviewed:** `tasks/done/14-game-designer-broadcast-design.md`
**Files reviewed:** `output/game-designer/design-doc-v3.md`, `output/game-designer/design-doc-v2.md`, `output/race-engineer/track-mapping.md`, `tasks/00b-brief-broadcast-upgrade.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Header cites task/inputs and confirms v2 rules, scoring and tests unchanged | PASS | `design-doc-v3.md:1-19` cites task 14 and inputs and scopes v2 rules/scoring/tests as unchanged; §4-8 content and v2 acceptance tests remain present. |
| Original track path, corners, pit fractions, originality check, ASCII wireframe | PASS | §3.2 has the race-screen wireframe (`:233-294`); §3.5 defines P0–P21, 14 corners, and arc-length fractions (`:360-440`). Pit entry 0.9363 and exit 0.1036 are stated at `:428-434`; the real-circuit check and its limitation are at `:441-449`. |
| Six fictional colors, player/SC styles, originality and text contrast | PASS | §3.6 lists six hex colors and one-color/no-pattern hue-gap method (`:451-498`), player and SC styles (`:480-498`), and lists text ratios (`:499-527`). Independent WCAG calculations: `#F1F4F8` on `#0B0F14` = 17.42:1; `#0B0F14` on `#E5484D` = 4.91:1; `#111111` on `#FFB020` = 10.33:1. Each clears AA 4.5:1. |
| Tower columns, stripe, round compound letter/color, toggle, arrow rule/duration | PASS | §3.7 `:535-574` specifies columns and stripe, S/M/H circles with letters, INT default/G shortcut, and position-change comparison and display window. |
| Four event categories and popup trigger/text/duration/priority/queue, battle threshold/repeat suppression | PASS | §3.8 `:576-623` covers safety car, pit stop, battle (≤1.0 s), and fastest lap; defines templates, durations, priorities, queue/merge behavior and repeat suppression. E1a/E1b are the deploy/last-lap sub-events. |
| Radio speakers, active/idle wave, full lines and tyre warnings | PASS | §3.9 `:624-689` identifies speaker labels, wave behavior while speaking/idle and catalogue triggers/speakers, including tyre warnings and the four requested phrases. |
| Web Audio sequence/effects, mute/voice controls, first-click, fallback and Fast queue policy | PASS | §9 `:935-1048` uses oscillator/noise synthesis and specifies pit/lights-out effects, first-click gating, mute/voice controls, silent fallback and bounded preempt/wait/drop policy. It also acknowledges speech cannot be routed through Web Audio, consistent with brief assumption 3. |
| Exact reduced-motion behavior | PASS | §10 `:1049-1082` specifies once-per-lap map updates, immediate popups and fixed wave behavior, plus no halo pulse or SC flash. |
| Originality constraints | PASS | §11 `:1084-1107` limits fonts to system stacks and excludes official marks, graphics, liveries and non-generic radio phrases. |
| 8–12 browser Given/When/Then tests covering listed features | PASS | §12 `:1109-1197` provides B1–B12, covering map spacing/pit/SC, tower, popup types, radio, mute, voice-off, gating, reduced motion and unchanged results. |
| v2 rules, scoring and tests are unchanged except [v3] sections | PASS | Section-by-section comparison of `design-doc-v2.md` to v3 shows the v2 rules/scoring/test content retained. Differences in 3.1 are explicitly marked `[v3]`; 3.2 is the explicitly marked broadcast rewrite; the remaining structural differences are the added `[v3]` sections and a trailing separator. |
| Pit-lane fractions, exact key names and derived signals agree with mapping | FAIL | Numeric pit entry/exit fractions match mapping inputs: 0.9363 and 0.1036 (`design-doc-v3.md:428-434`; `track-mapping.md:8-10`). Appendix B maps all eight consumed topics to the appropriate mapping sections (`design-doc-v3.md:1247-1254`). However, it expressly says no mapping key/variable names are used (`:1228-1230`): it calls progress `p` where mapping names it `p_i`, omits the exact `pitEntryFraction` / `pitExitFraction` names, and describes signals by topic rather than naming the mapping outputs (`interval_s`, `gap_s`, `fastestLap_s`, `fastestSlot`, `sc_in_this_lap`). This does not satisfy task 15's exact key-name cross-check. |
| Audio/motion feasibility for a static page using Web Audio and speechSynthesis | PASS | The described synthesis, oscillator/noise effects, browser speech, click gating, and CSS/JS motion are buildable in a static page. The document does not claim speech is filterable/routable through Web Audio; §9 documents the limitation. Reduced-motion behavior is implementable with CSS/JS. |

## Fixes (only if CHANGES REQUESTED)
1. Update Appendix B to use the mapping's exact interface names: `pitEntryFraction`, `pitExitFraction`, `p_i`, `interval_s`, `gap_s`, `fastestLap_s`, `fastestSlot`, and `sc_in_this_lap`. For pit-lane placement, name the mapping's `r` progress and `delay_s`/`P_s` relationship; retain the matching 0.9363/0.1036 values. Then verify the design references each key and signal without renaming or redefining it.

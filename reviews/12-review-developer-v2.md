# Review 12 — Developer v2

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/11-developer-revise-v2.md` and `tasks/done/04-developer-build-game.md`  
**Files reviewed:** `output/developer/tools/accept-browser.mjs`, `output/developer/sim.test.mjs`, `output/developer/BUILD_NOTES.md`, `output/developer/tools/accept-browser.log`, unchanged game/runtime files, approved model/design set, `reviews/05-review-developer-v1.md`

## Verdict
APPROVED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Review 05 fix #1: replace vacuous browser test 9 with meaningful UI coverage | PASS | `accept-browser.mjs:190-228,242-256` uses `?seed=42&sc=8`, computes eligibility, requires at least one eligible rival, checks PIT tags equal the eligible set, and checks every eligible rival has an under-SC radio line. EASY is compared with the same-seed no-SC run. Both new checks passed in the browser rerun. |
| Task 11: browser test fails if no rival is eligible; no unconditional pass | PASS | `accept-browser.mjs:246-248` includes `eligible.length >= 1` in the condition passed to `record`; there is no unconditional `true`. |
| Task 11: HARD eligible rivals display PIT and under-SC radio | PASS | `accept-browser.mjs:243-251` asserts exact eligible/PIT-set equality and no missing radio lines. Rerun found three eligible rivals (Vireo, Talon, Ardent), all three tagged PIT, with all three “(under SC)” messages visible. |
| Task 11: EASY shows no SC-only stop against same seed | PASS | `accept-browser.mjs:252-256` compares PIT-tag lists for laps 8–10 under SC and without SC, after confirming eligibility. Browser rerun found all lists empty in both EASY runs. |
| Task 11: BUILD_NOTES leads with Fixed #1 and explains replacement setup | PASS | `BUILD_NOTES.md:6-17` explains why literal `sc=20` is vacuous, why `sc=8` keeps all relevant messages visible, and that no AI rule/parameter changed. |
| Task 11: both test commands exit 0 and outputs are recorded | PASS | Reran simulation and browser commands; both exited 0. Their output is included in `BUILD_NOTES.md` and pasted below from this review run. |
| Task 11: no params, AI rules or game features changed | PASS | `git diff --stat 9a24a78..ab33796` lists only `BUILD_NOTES.md`, `sim.test.mjs`, `tools/accept-browser.log`, `tools/accept-browser.mjs`, and task 11. `git diff 9a24a78..ab33796 -- output/developer/params.json output/developer/params.js output/developer/sim.js output/developer/game.js output/developer/index.html output/developer/style.css` is empty. |
| Task 11: local commit follows Conventional Commits and has no prohibited mention | PASS | Commit is `ab33796 fix: make rival safety-car acceptance test non-vacuous`; subject is conventional, imperative, and contains no prohibited mention. |
| Task 04: copied approved params, documented copy command, identical file | PASS | `BUILD_NOTES.md` documents the approved `cp` command. `diff output/race-engineer/params-v2.json output/developer/params.json` produced no output and exited 0. |
| Task 04: pure sim has no DOM access; game.js handles rendering | PASS | No changes to either file since reviewed commit `9a24a78`; review 05 verified no `document`/`window` references in `sim.js` and rendering in `game.js`. |
| Task 04: simulation test reproduces all worked-example totals within ±1 s | PASS | Reran `node output/developer/sim.test.mjs`; exit code 0. Each worked example is within 0.03 s. Full output is below. |
| Task 04: direct file:// load has zero console errors and zero external requests | PASS | Reran the browser suite against the local `file://` page; it exited 0 and emitted no console-error or external-request failures. Runtime HTML/assets were unchanged since review 05. |
| Task 04: every design G/W/T test passes and is recorded | PASS | Browser rerun passed tests 1–8, 9a/9b, and 10–12; the browser output is below. Test 9 is now meaningfully checked with three eligible rivals on HARD, including visible PIT tags and radio lines; EASY is compared with the no-SC run. `BUILD_NOTES.md:85-100` records each check. |
| Task 04: default full race takes 2–5 minutes and is measured | PASS | Browser rerun measured 150.7 s (2:31) at Normal speed, with SC pause excluded. |
| Task 04: no physics numbers hard-coded outside params; no extra features | PASS | Runtime/game files and params are unchanged from `9a24a78` (diff command above is empty). The only changes are test harnesses and documentation/log output for the approved test fix. |
| Task 04: no official F1 names or logos | PASS | The UI/code files are unchanged from the files checked in review 05; that search found no official-name matches. |
| Task 04: local commits are Conventional Commits and contain no prohibited mention | PASS | `ab33796 fix: make rival safety-car acceptance test non-vacuous` meets the repository commit rules. |

## Simulation test output

Command: `node output/developer/sim.test.mjs`

```text
PASS  worked example M→H (25,25)  (sim 4654.43 s, expected 4654.4 s, diff 0.03 s)
PASS  worked example S→M→S (17,16,17)  (sim 4636.98 s, expected 4637 s, diff -0.02 s)
PASS  worked example S→H→S (15,20,15)  (sim 4649.10 s, expected 4649.1 s, diff -0.00 s)
PASS  player grid slot on NORMAL
PASS  grid starting offsets
PASS  player grid slot on HARD
PASS  same seed, same race
PASS  forced SC starts on lap 20
PASS  SC stop costs sc_pit_loss_s  (lap-20 delta 12.000 s)
PASS  SC stop recorded on lap 20
PASS  rivals always use two compounds (600 races)
PASS  one-compound player classified last with RULE (600 races)
PASS  HARD: eligible rivals box under SC on lap 8  (eligible [1,3,5] pitted [1,3,5])
PASS  HARD: eligible rivals box under SC on lap 12  (eligible [1,2,3,4,5] pitted [1,2,3,4,5])
PASS  EASY: rivals ignore the SC on laps 8–10  (with SC [[],[],[]] without [[],[],[]])
PASS  EASY: rivals ignore the SC on laps 12–14  (with SC [[],[],[3,5]] without [[],[],[3,5]])
PASS  score arithmetic  (P4 score 300)
PASS  no stop on last lap

All tests passed.
```

Exit code: `0`.

## Browser acceptance output

Command: `node output/developer/tools/accept-browser.mjs`

```text
22:11:34 PASS 1 Setup defaults — selected normal/medium; "Target: finish P2 or better"; "Grid slot: P4"; cliffs 15/25/36; START enabled; errors 0
22:11:59 PASS 3 Pit stop — next=hard; armed "BOX ARMED ✔"; my row ["6","► T. Varga (Halcyon)","H0","1","+38.9","PIT"]; stops "1   Compounds used: M, H"; radio "L10Engineer: Good stop. Out in P6 on Hard."
22:12:03 PASS 4 Cancel box — armed then cancelled on L12; stops 1→1; tyre H1→H2; PIT tag ""
22:12:41 PASS 6 Tyre cliff — AMBER at age 13 (radio true); RED at age 15; avg laps 11–13 92.534 s vs 19–21 93.478 s
22:14:02 PASS 5 Last-lap lock — ["LAP 50 / 50",true,"No stops on the last lap"]
22:14:05 PASS 2 Race length — GO→Result 150.7 s racing (SC pause excluded 0.0 s)
22:14:05 PASS 11 2-compound rule — last row ["6","► T. Varga (Halcyon)","1:20:49.1","+173.1","0","M50","RULE"]; RULE rows 1; banner TARGET MISSED — P6
22:14:05 PASS 10 End of race and scoring — 6 rows, legal cars ordered by time; player P6; score rows [["Cars beaten","0 × 100","0"],["Positions gained","+0 × 50","0"],["Target met","","0"],["Subtotal","","0"],["Difficulty ×1.5 (NORMAL)","NEW BEST!","0"]]; expected total 0
22:14:06 PASS Best score persists (§7) — Best score (NORMAL): 0
22:14:06 PASS 7 Safety car alert — paused on LAP 20 / 50; overlay "■ SAFETY CAR DEPLOYED — LAP 20 / Pit loss this lap ~12s instead of ~23s / SC out for 3 laps. / Rejoin if you box: ~P4 / BOX + RESUME / STAY OUT + RESUME"; flag "■ SAFETY CAR — 3 laps left"; auto-paused 1.5 s later: true
22:14:06 PASS 8 Cheap stop under SC — lap 20 boxed 2:05.184 (+31.89) vs stayed 1:53.184 (+19.89): +12.000 s; result line "YOUR RACE: Your stop under safety car on lap 20 saved ~11s."
22:14:06 PASS 9a Rivals react to SC — HARD ?seed=42&sc=8 — SC overlay on lap 8; tower before ["L. Okafor (Vireo) S7","I. Moreau (Talon) S7","R. Hollander (Ardent) S7","M. Delacroix (Kestrel) M7","S. Brandt (Corvid) M7","► T. Varga (Halcyon) M7"]; eligible ["L. Okafor (Vireo)","I. Moreau (Talon)","R. Hollander (Ardent)"]; PIT tags after lap 8 ["L. Okafor (Vireo)","I. Moreau (Talon)","R. Hollander (Ardent)"]; radio "L8Talon (Moreau) pitted: Soft → Medium (under SC) / L8Ardent (Hollander) pitted: Soft → Hard (under SC) / L8Vireo (Okafor) pitted: Soft → Medium (under SC)"; missing radio []
22:14:06 PASS 9b Rivals ignore SC — EASY ?seed=42&sc=8 vs ?seed=42 — eligible-by-age on EASY ["L. Okafor (Vireo)","I. Moreau (Talon)","R. Hollander (Ardent)"]; PIT tags laps 8–10 with SC {"8":[],"9":[],"10":[]} vs without {"8":[],"9":[],"10":[]}
22:14:06 PASS 12 Same seed, same race — classification tables identical

SUMMARY
PASS  1 Setup defaults
PASS  3 Pit stop
PASS  4 Cancel box
PASS  6 Tyre cliff
PASS  5 Last-lap lock
PASS  2 Race length
PASS  11 2-compound rule
PASS  10 End of race and scoring
PASS  Best score persists (§7)
PASS  7 Safety car alert
PASS  8 Cheap stop under SC
PASS  9a Rivals react to SC — HARD ?seed=42&sc=8
PASS  9b Rivals ignore SC — EASY ?seed=42&sc=8 vs ?seed=42
PASS  12 Same seed, same race
```

Exit code: `0`. No console errors or external network requests were reported.

## Approved params diff output

Command: `diff output/race-engineer/params-v2.json output/developer/params.json`

```text
```

No output; exit code: `0`.

## Commit diff against reviewed build

Commands:

```sh
git diff --stat 9a24a78..ab33796
git diff 9a24a78..ab33796 -- output/developer/params.json output/developer/params.js output/developer/sim.js output/developer/game.js output/developer/index.html output/developer/style.css
```

The stat lists only `BUILD_NOTES.md`, `sim.test.mjs`, `tools/accept-browser.log`, `tools/accept-browser.mjs`, and `tasks/done/11-developer-revise-v2.md`. The second command emitted no output. Thus the diff changes only the acceptance test, test evidence and notes/task record; it changes no parameter, AI rule or game feature.

## Fixes

None.

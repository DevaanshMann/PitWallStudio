# Review 05 — Developer v1

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/04-developer-build-game.md`  
**Files reviewed:** `output/developer/` (especially `sim.js`, `game.js`, `index.html`, `params.json`, `sim.test.mjs`, `tools/accept-browser.mjs`, `BUILD_NOTES.md`), approved `output/race-engineer/model-spec-v3.md`, `params-v2.json`, `worked-example-v3.md`, approved `output/game-designer/design-doc-v2.md`, `roles/developer.md`, `tasks/00-brief.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Task 04: params copied by script; exact copy command documented and diff empty | PASS | `BUILD_NOTES.md` documents `cp output/race-engineer/params-v2.json output/developer/params.json` and the embed step. Ran `diff output/race-engineer/params-v2.json output/developer/params.json`; it emitted no output and exited 0. |
| Task 04: simulation has no DOM access; rendering in game.js | PASS | `rg -n 'document|window' output/developer/sim.js` found no matches. `game.js` owns DOM rendering and input (for example `game.js:28,274-347,457-472`). |
| Task 04: sim test exits 0 and reproduces worked example within ±1 s | PASS | Ran `node output/developer/sim.test.mjs`; exit code 0. All three model v3 totals match within 0.03 s. Full output is pasted below. |
| Task 04: open directly from file:// with zero console errors and zero external requests | PASS | Ran `node output/developer/tools/accept-browser.mjs`, which launches headless Chrome and opens the `file://` URL (`tools/accept-browser.mjs:1-3,17-23`). It exited 0. No console-error or external-request failure was emitted; `index.html:10-11,164-166` loads only a data favicon and local CSS/JS. |
| Task 04: all design Given/When/Then tests pass and BUILD_NOTES records each | FAIL | `BUILD_NOTES.md:59-73` lists all tests, but test 9 is marked “PASS (vacuous).” On the specified HARD `?seed=42&sc=20` run, every rival is below the SC eligibility threshold and none pits (`BUILD_NOTES.md:48,72`; latest browser run reproduced the same lap-19 tyre ages). The browser runner unconditionally records test 9 as passing (`tools/accept-browser.mjs:214`), without asserting the UI reaction. `sim.test.mjs:93-112` does meaningfully check model events at forced SC lap 12 (all five HARD rivals eligible and pitted; EASY pit list unchanged), but does not verify the browser PIT tags/radio. |
| Task 04: full race at default speed takes 2–5 minutes and is measured | PASS | In the browser run, NORMAL GO→Result took **151.0 s** (2:31), excluding SC pauses; `BUILD_NOTES.md` independently reports 150.9 s. |
| Task 04: physics values sourced from params; no features beyond design | PASS | `sim.js:60-70,143-155,220-233` reads degradation, fuel, pit, SC and traffic values from params. The numeric `DESIGN` constants (`sim.js:10-36`) implement design-owned AI/game rules and score values; `game.js:11-16` labels UI timing/frame constants. The screen/control implementation matches design §§2–8. |
| Task 04: no official F1 names/logos in UI or code strings | PASS | Search `rg -ni 'formula.?1|\\bfia\\b|red bull|mercedes|ferrari|mclaren|aston martin|williams|alpine|haas|sauber|pirelli|aramco' output/developer` returned no matches. UI uses the fictional Port Aurelia/Halcyon/Vireo/etc. names (`index.html:18-20`, `sim.js:11-18`). |
| Task 04: local commits are Conventional Commits and contain no prohibited mention | PASS | `git log -8 --oneline` shows the build commit `feat: build Pit Wall static game with simulation and tests`; it is Conventional Commit form and contains no prohibited mention. |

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
PASS  HARD: eligible rivals box under SC on lap 20  (eligible [] pitted [])
PASS  HARD: eligible rivals box under SC on lap 12  (eligible [1,2,3,4,5] pitted [1,2,3,4,5])
PASS  EASY: rivals ignore the SC  (with SC [] without [])
PASS  score arithmetic  (P4 score 300)
PASS  no stop on last lap

All tests passed.
```

Exit code: `0`.

## Approved-parameter diff output

Command: `diff output/race-engineer/params-v2.json output/developer/params.json`

```text
```

No output; exit code: `0`.

## Browser acceptance checks (design v2 §8)

Ran `node output/developer/tools/accept-browser.mjs` in headless Chrome. It opened the local `file://` page, reported exit code `0`, and emitted no console-error or external-network-request failures. The runner reports every listed scenario as PASS; test 9 is rated FAIL below because the prescribed browser setup never makes its key behavior eligible and its runner records `true` unconditionally.

| # | Result | Reproduction steps and evidence |
|---|---|---|
| 1 Setup defaults | PASS | Open `index.html?seed=42`; setup shows NORMAL/MEDIUM, P2, P4, cliff laps 15/25/36 and enabled START. Browser runner reports zero errors. |
| 2 Race length | PASS | Start the default NORMAL race, press GO, dismiss any SC overlay immediately; the browser run measured 151.0 s to Result (SC pause excluded). |
| 3 Pit stop | PASS | On lap 10 with next tyre H, press B before the lap completes; lap 10 records PIT, H0 and one stop, with the Hard stop radio message. |
| 4 Cancel box | PASS | On lap 12 arm the stop and cancel before the boundary; no additional stop/PIT tag occurs and tyre age advances H1→H2. |
| 5 Last-lap lock | PASS | Reach LAP 50/50; BOX THIS LAP is disabled and its tooltip reads “No stops on the last lap.” |
| 6 Tyre cliff | PASS | Run `?seed=42`, NORMAL, SOFT, with no stop; AMBER appears at age 13 with a radio warning, RED at age 15, and the measured late average (laps 19–21: 93.478 s) exceeds the earlier average (laps 11–13: 92.534 s). |
| 7 Safety-car alert | PASS | Run `?seed=42&sc=20`; after lap 19 the page pauses on lap 20, shows 12 s vs 23 s, three SC laps, the SC flag and alert radio; it remains paused after 1.5 s. |
| 8 Cheap stop under SC | PASS | Compare seeded lap 20 with BOX + RESUME against STAY OUT; the boxed lap costs exactly 12.000 s more, and Result reports an ~11 s saving. |
| 9 Rivals react to SC | FAIL — vacuous UI check | Run HARD `?seed=42&sc=20`. At the end of lap 19 rival tyre ages are only 4–5, below `ceil(0.4 × cliff)`; none is eligible, so the vacuous universal assertion cannot demonstrate a PIT tag or “(under SC)” radio. The browser runner labels this PASS unconditionally (`tools/accept-browser.mjs:214`). `sim.test.mjs:93-112` verifies engine events at forced lap 12, but not browser presentation. EASY lap 20 is also not a meaningful contrast. |
| 10 End of race and scoring | PASS | Complete the full race; Result shows six classified rows in order, target banner and score arithmetic. The tested P6 score is 0, matching §7. |
| 11 Two-compound rule | PASS | Start MEDIUM and never pit; Result puts the player last with RULE, TARGET MISSED and “Classified last: only one compound used.” |
| 12 Same seed, same race | PASS | Run two identical `?seed=42` races with the same compound/pit choices (runner compares Normal and Fast); classification tables match. |
| Best score persistence (§7) | PASS | Complete the race and reload; setup shows the stored NORMAL best score. |

## Brief checks

| Brief item | Result | Evidence |
|---|---|---|
| Choose compound before and during race | PASS | Starting cards in `index.html:42-48`; next-tyre controls and box action in `:97-105`; tests 1 and 3. |
| Pit timing | PASS | Stop is booked on the in-lap and next tyres begin on the following lap (`sim.js:232-257`); tests 3–5 and SC test 8. |
| AI rivals | PASS | Five named fictional AI cars and rival strategies in `sim.js:13-18`; 600-race rule checks and SC behavior checks pass. |
| Tyre wear | PASS | Wear/cliff formula in `sim.js:60-65`; browser cliff test 6 passes. |
| Fuel load/burn | PASS | `fuelAtLap` reads approved params (`sim.js:67-70`); race view displays fuel (`game.js:326`). |
| Pit loss | PASS | Green/SC losses are selected from params (`sim.js:143-145,232-233`); SC comparison yields +12.000 s. |
| Random safety cars | PASS | Seeded per-boundary SC roll uses `sc_trigger_prob_per_lap` (`sim.js:263-270`); forced and random seeded cases run. |
| 2–5 minute race | PASS | Measured NORMAL run was 151.0 s (2:31). |
| Static page/no backend | PASS | Local HTML loads local CSS/JS/params only (`index.html:10-11,164-166`); browser run detected no external requests. |
| No official F1 names/logos | PASS | Search of developer output found no official-name matches; names are fictional. |

## Fixes

1. Replace the vacuous browser test 9 with a non-vacuous hard-difficulty SC case that asserts at least one rival is eligible and that each eligible rival displays the `PIT` tag plus “(under SC)” radio message; also verify EASY does not gain an SC-only stop compared with the same-seed no-SC case. One reproducible setup is `?seed=42&sc=12`, where the existing simulation test finds all five rivals eligible.

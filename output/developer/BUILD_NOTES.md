# Pit Wall — Build notes (v2)

**Tasks:** `tasks/in-progress/11-developer-revise-v2.md` (v2, review fixes), `tasks/done/04-developer-build-game.md` (v1 build)
**Review addressed:** `reviews/05-review-developer-v1.md`

**Fixed: #1.** Browser test 9 now really checks the rivals' safety-car reaction. It used to pass unconditionally.
- **New setup:** `index.html?seed=42&sc=8`, run on HARD (test 9a). It is compared with EASY on the same URL and with EASY on `?seed=42` without an SC (test 9b).
- **Why this replaces design test 9's literal `?seed=42&sc=20`:** at the end of lap 19 every rival is on a fresh set (ages 4–5), below ⌈0.4 × cliff⌉. No rival is eligible, so the test could not show the behaviour (Design observations #1–#2).
  The producer kept the design's behaviour and changed only the reproduction setup (task 11). No AI rule, param or feature was changed.
- **Why `sc=8` rather than the review's example `sc=12`:**
  - At lap 12 all five rivals pit at once, and the player's position-change line is added as well. The radio panel shows only the last 5 lines (design §3.2), so one "(under SC)" line scrolls out of view and cannot be checked in the UI.
  - At lap 8 the three soft starters are eligible (age 7 ≥ ⌈0.4 × 15⌉ = 6), so all three of their radio lines stay visible.
  - The two medium starters are *not* eligible (age 7 < ⌈0.4 × 25⌉ = 10). That also shows the rule leaves ineligible cars out.
  - `sc=12` is still covered by the sim test.
- **The test now fails rather than passing vacuously.** 9a fails unless at least one rival is eligible, eligible and PIT-tagged rivals are the same set, and every eligible rival has an "(under SC)" radio line. 9b fails unless at least one rival is old enough to be eligible on EASY and the PIT tags on laps 8–10 match the no-SC run.
- `sim.test.mjs` now uses SC laps 8 and 12, requires at least one eligible rival in each HARD case, and compares EASY stops over the whole SC window. The old lap-20 case, which passed with no eligible rival, is gone.
- Changed files: `tools/accept-browser.mjs`, `tools/accept-browser.log`, `sim.test.mjs`, `BUILD_NOTES.md`. `params.json`, `sim.js`, `game.js`, `index.html` and `style.css` are unchanged.

**Inputs (approved set named in task 04):**
- `output/race-engineer/model-spec-v3.md` (model; APPROVED in `reviews/10-review-race-engineer-v3.md`)
- `output/race-engineer/params-v2.json` (params; model v3 says they are unchanged)
- `output/race-engineer/worked-example-v3.md` + `worked_example_v3.py` (expected totals)
- `output/game-designer/design-doc-v2.md` (design; APPROVED in `reviews/10-review-game-designer-v3.md`)
- `roles/developer.md`, `AGENTS.md`

## How to run
- **Play:** open `output/developer/index.html` in Chrome by double-clicking it (`file://`). No server, no build step, no network.
- **Sim tests:** `node output/developer/sim.test.mjs` (exits 0 when everything passes).
- **Browser acceptance tests (optional tool):** `node output/developer/tools/accept-browser.mjs`.
  It launches headless Chrome on ports 9311–9319 and runs design §8 tests 1–12. It takes about 2.5 minutes.
  The output from this build is in `tools/accept-browser.log`.
- Test hooks (design §8): `index.html?seed=42` and `index.html?sc=20`.

## Params: copy and embed (both are script steps, never hand edits)
```sh
cp output/race-engineer/params-v2.json output/developer/params.json
output/developer/embed-params.sh        # writes params.js = "globalThis.PITWALL_PARAMS = <params.json>;"
diff output/race-engineer/params-v2.json output/developer/params.json   # no output
```
Chrome blocks `fetch()` of `params.json` under `file://`, so the page loads the generated `params.js`
through a plain `<script>`. Rerun `embed-params.sh` whenever `params.json` changes.

## Files
| File | Contents |
|---|---|
| `sim.js` | All simulation logic: the lap-time formula, tyres, fuel, grid, traffic, SC, AI rivals (§5), classification and score (§7). It never touches the page (`grep -E "document\|window" sim.js` returns nothing). It works as a classic script in the browser and as CommonJS in Node. |
| `game.js` | All rendering, input, real-time clock, radio and overlays. |
| `index.html`, `style.css` | Screens A/B/C and the overlays from design §3. |
| `params.json`, `params.js` | The script copy and the generated embed. |
| `sim.test.mjs` | Worked example plus rule checks. |
| `tools/` | The headless-Chrome acceptance runner and its log. Not loaded by the game. |

## Sim test output (`node output/developer/sim.test.mjs`, v2 run)
```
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
exit 0
```
The worked example runs through the real race engine: the player on NORMAL from P4, with SC,
traffic and noise turned off as in the worked example. The `disable` option exists only for this test.

## Design §8 acceptance tests
I checked every test in headless Chrome from `file://` with `tools/accept-browser.mjs`. The full evidence is in `tools/accept-browser.log`.
None of the runs logged a console error, warning or uncaught exception. The only requests were the
five local `file://` files.

| # | Test | Result | How it was checked / evidence |
|---|---|---|---|
| 1 | Setup defaults | PASS | Loaded `?seed=42`. NORMAL and MEDIUM are selected, the page shows "Target: finish P2 or better" and "Grid slot: P4", the cliff laps read 15/25/36, START is enabled, and the console has 0 errors. |
| 2 | Race length | PASS | Normal speed from GO to the Result screen took **151.4 s** in the v2 run (150.9 s in v1) (target 150 ± 5). The seed-42 SC overlay on lap 32 was dismissed at once, and its pause is excluded. |
| 3 | Pit stop | PASS | On lap 10 Next tyre defaulted to H, and pressing B showed BOX ARMED ✔. After lap 10 my row showed `PIT`, the tyre read `H0` and Stops was 1. The radio said "Good stop. Out in P6 on Hard." |
| 4 | Cancel box | PASS | Armed on lap 12, then pressed CANCEL BOX. After lap 12 Stops stayed at 1, the tyre went H1→H2 and there was no PIT tag. |
| 5 | Last-lap lock | PASS | At `LAP 50 / 50` BOX THIS LAP is disabled and its tooltip reads "No stops on the last lap". |
| 6 | Tyre cliff | PASS | NORMAL, seed 42, SOFT, no stops. The bar turned AMBER at age 13 (= 15 − 2) and the radio gave the warning. It turned RED at age 15. Laps 11–13 averaged 92.534 s and laps 19–21 averaged 93.478 s. |
| 7 | Safety car alert | PASS | With `?seed=42&sc=20` the game auto-paused after lap 19. The overlay read "Pit loss this lap ~12s instead of ~23s", the flag read "■ SAFETY CAR — 3 laps left" and the radio said "SAFETY CAR, SAFETY CAR. Box opportunity." It was still paused 1.5 s later. |
| 8 | Cheap stop under SC | PASS | Two runs with the same URL. With BOX + RESUME lap 20 took 2:05.184, and with STAY OUT it took 1:53.184, so the stop cost exactly +12.000 s (= `sc_pit_loss_s`). The result line read "Your stop under safety car on lap 20 saved ~11s." |
| 9a | Rivals react to SC: HARD (Fixed #1) | PASS | Setup is `?seed=42&sc=8` on HARD, replacing the design's literal `sc=20` (see Fixed #1 at the top). The SC overlay appeared on lap 8. The tower before lap 8 showed Vireo, Talon and Ardent on S7, which is eligible (≥ ⌈0.4 × 15⌉ = 6), and Kestrel and Corvid on M7, which is not (< 10). After lap 8 exactly those three showed `PIT`, and the radio carried "Talon (Moreau) pitted: Soft → Medium (under SC)", "Ardent (Hollander) pitted: Soft → Hard (under SC)" and "Vireo (Okafor) pitted: Soft → Medium (under SC)". The test fails if no rival is eligible. |
| 9b | Rivals ignore SC: EASY (Fixed #1) | PASS | EASY with `?seed=42&sc=8` against EASY with `?seed=42`. The same three rivals were old enough to be eligible, yet the PIT tags on laps 8–10 were identical in both runs (none) and no "(under SC)" line appeared. The sim test also covers an EASY SC on laps 12–14, where planned stops (Ardent, Talon) fall inside the window and match the no-SC run. |
| 10 | End of race and scoring | PASS | The Result screen shows 6 rows, legal cars ordered by time, and a banner that matches the target. The score breakdown matches §7 (this run P6 = 0). A non-zero case (P4 → 300) is in the sim test. |
| 11 | 2-compound rule | PASS | Started on MEDIUM and never boxed. My row was last with `RULE` (the only RULE row), the banner read "TARGET MISSED — P6" and the line read "YOUR RACE: Classified last: only one compound used." |
| 12 | Same seed, same race | PASS | Two separate `?seed=42` races with identical inputs (MEDIUM, no box), one at Normal and one at Fast speed, gave identical classification tables. |
| — | Best score persists (§7) | PASS | After the race, reloading the page showed "Best score (NORMAL): 0" from `localStorage`. Storage calls are wrapped in try/catch. |

**Race time at default speed:** 151.4 s measured in the v2 run (150.9 s in v1), about 2:31,, inside the 2–5 minute window. Adding
setup and the result screen gives about 3 minutes for a session.

## Implemented (design-doc-v2 / model-spec-v3)
- The lap-time formula exactly as in model v3: base + compound + degradation (wear + cliff²) + fuel + car pace + traffic + noise, × SC multiplier, then + pit loss.
  Fuel is computed at the start of each lap, the pit loss is charged on the in-lap and new tyres start on the next lap.
- The grid: rivals sorted by effective pace and the player inserted at the difficulty slot, with 1.5 s starting offsets. Order is recalculated from cumulative time, and traffic uses the time gap to the car ahead.
- The SC is rolled at each boundary when none is active, with forced start via `?sc=`. It lasts 3 laps, applies the multiplier and uses the SC pit loss.
- One seeded RNG (mulberry32). Each lap draws one noise value per car in slot order, then the SC roll, so player choices never shift the random sequence.
- The tick order is design §2 steps 1–7. Speeds are 3.0 s per lap (Normal) and 2.4 s (Fast), plus Pause.
- Screens A/B/C, the lights-out and SC overlays, the timing tower (PIT tag, gain/loss row flash), the car panel (wear bar with difficulty-dependent warning), the pit call box (rejoin projection hidden on HARD), the radio feed (last 5) and every message trigger in §6.3.
- Controls D1–D8 with shortcuts Space/N/F/B/1/2/3. Boxing is locked on the final lap and for 1 s after a stop.
- AI rivals follow §5 rules 1–6 with the personalities, plans and margins as given. SC reaction and undercut cover follow the §7 difficulty table.
- Classification and RULE tag, score, banner, YOUR RACE line, RACE AGAIN and CHANGE SETUP.

## Assumptions (where the docs leave a gap)
1. **Seed for RACE AGAIN.** Design §3.4 says RACE AGAIN uses a new random seed, so it does even when `?seed=` is set.
   START RACE (from Screen A, including after CHANGE SETUP) uses the `?seed=` value. That is how test 12 is repeated inside one page.
2. **SC roll timing.** The SC is rolled only at boundaries after completed laps 1 to `race_laps` − 1 (design §2 step 4), so lap 1 can never be an SC lap and `?sc=1` has no effect.
3. **Rival `next` with nothing legal that reaches the flag.** If a one-compound rival has no *different* compound with `cliff ≥ left − 1`, it takes the hardest different compound. Design §5 only says it "must be a different compound".
4. **Radio wording.** Lap prefixes use the lap just completed for boundary events and the coming lap for coach and SC-last-lap lines. SC lines have no "Engineer:" speaker. The amber message pluralises the compound ("Softs are 2 laps…").
5. **Green wear bar text.** Design §3.2 gives text only for AMBER and RED, so GREEN shows only the bar.
6. **SC result line.** It reads "Your stop under safety car on lap X saved ~Ys." and names the first SC stop. It contains the exact phrase from test 8.
7. **Lap counter during lights-out** reads `LAP 0 / 50` ("paused at lap 0", design §3.1).

## Design observations (for the Race Steward and Game Designer; built as written, not changed)
1. **§5 rule 5 fires early for M→H rivals.** "One compound used and `left ≤ cliff(next)`" is true as soon as `left ≤ 36` (hard cliff). Kestrel and Corvid therefore stop on lap 15 every race,
   before their rule-4 planned stop at about lap 23–25. Seed 42 NORMAL gives M15→H35 for both. The game still works and every rival finishes legal. However, the conservative and opportunist personalities rarely behave as their plans describe.
2. **Test 9 with `sc=20` is vacuous for seed 42.** Because of #1 and the rule-4 soft stops on laps 14–15, every rival is usually on a fresh set at lap 19. Only 213 of 2,000 seeds on HARD have any eligible rival, and seed 42 is not one of them. No rival meets ⌈0.4 × cliff⌉, so the design's literal test 9 passed without any rival reacting. **Resolved in v2 (Fixed #1):** the browser test now uses `?seed=42&sc=8` and fails if no rival is eligible.

## Known gaps
- No visual check of the layout below 900 px wide (design calls stacking a nice-to-have). CSS switches to one column at that width.
- Not tested in browsers other than Chrome (the brief targets desktop Chrome).

## Fixed
- **#1** (`reviews/05-review-developer-v1.md`): test 9 is no longer vacuous. Browser tests 9a/9b use `?seed=42&sc=8` and assert eligibility, PIT tags, "(under SC)" radio lines and the EASY no-SC comparison. Test-only change (see top).

## Browser acceptance output (`node output/developer/tools/accept-browser.mjs`, v2 run)
```
22:06:59 PASS 1 Setup defaults — selected normal/medium; "Target: finish P2 or better"; "Grid slot: P4"; cliffs 15/25/36; START enabled; errors 0
22:07:25 PASS 3 Pit stop — next=hard; armed "BOX ARMED ✔"; my row ["6","► T. Varga (Halcyon)","H0","1","+38.9","PIT"]; stops "1   Compounds used: M, H"; radio "L10Engineer: Good stop. Out in P6 on Hard."
22:07:29 PASS 4 Cancel box — armed then cancelled on L12; stops 1→1; tyre H1→H2; PIT tag ""
22:08:07 PASS 6 Tyre cliff — AMBER at age 13 (radio true); RED at age 15; avg laps 11–13 92.534 s vs 19–21 93.478 s
22:09:28 PASS 5 Last-lap lock — ["LAP 50 / 50",true,"No stops on the last lap"]
22:09:31 PASS 2 Race length — GO→Result 151.4 s racing (SC pause excluded 0.0 s)
22:09:31 PASS 11 2-compound rule — last row ["6","► T. Varga (Halcyon)","1:20:49.1","+173.1","0","M50","RULE"]; RULE rows 1; banner TARGET MISSED — P6
22:09:31 PASS 10 End of race and scoring — 6 rows, legal cars ordered by time; player P6; score rows [["Cars beaten","0 × 100","0"],["Positions gained","+0 × 50","0"],["Target met","","0"],["Subtotal","","0"],["Difficulty ×1.5 (NORMAL)","NEW BEST!","0"]]; expected total 0
22:09:32 PASS Best score persists (§7) — Best score (NORMAL): 0
22:09:32 PASS 7 Safety car alert — paused on LAP 20 / 50; overlay "■ SAFETY CAR DEPLOYED — LAP 20 / Pit loss this lap ~12s instead of ~23s / SC out for 3 laps. / Rejoin if you box: ~P4 / BOX + RESUME / STAY OUT + RESUME"; flag "■ SAFETY CAR — 3 laps left"; auto-paused 1.5 s later: true
22:09:32 PASS 8 Cheap stop under SC — lap 20 boxed 2:05.184  (+31.89) vs stayed 1:53.184  (+19.89): +12.000 s; result line "YOUR RACE: Your stop under safety car on lap 20 saved ~11s."
22:09:32 PASS 9a Rivals react to SC — HARD ?seed=42&sc=8 — SC overlay on lap 8; tower before ["L. Okafor (Vireo) S7","I. Moreau (Talon) S7","R. Hollander (Ardent) S7","M. Delacroix (Kestrel) M7","S. Brandt (Corvid) M7","► T. Varga (Halcyon) M7"]; eligible ["L. Okafor (Vireo)","I. Moreau (Talon)","R. Hollander (Ardent)"]; PIT tags after lap 8 ["L. Okafor (Vireo)","I. Moreau (Talon)","R. Hollander (Ardent)"]; radio "L8Talon (Moreau) pitted: Soft → Medium (under SC) / L8Ardent (Hollander) pitted: Soft → Hard (under SC) / L8Vireo (Okafor) pitted: Soft → Medium (under SC)"; missing radio []
22:09:32 PASS 9b Rivals ignore SC — EASY ?seed=42&sc=8 vs ?seed=42 — eligible-by-age on EASY ["L. Okafor (Vireo)","I. Moreau (Talon)","R. Hollander (Ardent)"]; PIT tags laps 8–10 with SC {"8":[],"9":[],"10":[]} vs without {"8":[],"9":[],"10":[]}
22:09:32 PASS 12 Same seed, same race — classification tables identical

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
exit 0
```


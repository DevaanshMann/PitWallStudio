# Pit Wall — Game Design Doc (v2)

**Author:** Game Designer
**Task:** `tasks/in-progress/07-game-designer-revise-v2.md` (revises v1 from task 02)
**Inputs:**
- `reviews/03-review-game-designer-v1.md`
- `output/race-engineer/model-spec-v2.md`
- `output/race-engineer/params-v2.json`
- `output/game-designer/design-doc.md` (v1, unchanged)
- `tasks/00-brief.md`
- `roles/game-designer.md`
- `AGENTS.md`

**Fixed: #1, #2**
- **#1:** the v1 safety-car probability key is renamed to `sc_trigger_prob_per_lap`
  (§2, §6.1). The v1 plural cliff key is now the per-compound `compounds.<c>.cliff_lap`
  (§3.1, §3.2, §5, §8).
- **#2:** the provisional keys are gone.
  - Rival pace uses `car_pace_offset_s_by_slot` and `difficulty_rival_pace_delta_s` (§5, §7).
  - The grid uses `player_grid_slot_index_by_difficulty` and `grid_gap_s_per_slot` (§3.1, §5, §7).
  - Every key used is listed in Appendix A.

**Other alignment changes with model-spec-v2.** These are not review fixes. They remove the
"model spec wins" hedges from v1.
- a. **Tick order (§2).** The safety car is rolled *before* the box decisions for the
  coming lap. The pit loss is charged on the in-lap, so decisions are made for that lap.
- b. **Safety-car trigger windows (§6.1).** v1's own exclusion windows are dropped. The
  trigger rule is exactly the one in the spec.
- c. **2-compound rule (§4 D6, §5 rule 5, §7).** The spec enforces the rule, so the rule
  badge always shows. This doc defines what happens when the *player* breaks the rule: they
  are classified behind all cars that obeyed it. That is a game rule and uses no time penalty number.
- d. **Tyre-age convention (§3.2, §5).** The tyre age shown in the UI equals the spec's
  `age` of the last completed lap (0 right after a stop).
- e. **Acceptance test 6 (cliff).** It now compares multi-lap averages, so the spec's
  `lap_noise_range_s` noise can't make it flaky.

## Assumptions
1. **Physics numbers are owned by the Race Engineer.** Every physics value is read from
   `params-v2.json` by key (Appendix A). The only numbers in this doc are UI timings, AI
   strategy margins, target positions and scoring.
2. **Race length** is `race_laps` from params (50 in v2). The sim-speed arithmetic in §2
   holds for any `race_laps` from 50 to 70. A value outside that range is a blocker.
3. **No pace modes (push or conserve) and no rain.** The brief lists both as optional. We
   leave them out so the player has one clear decision type.
4. **Fuel is fixed** by `fuel_start_kg` and `fuel_burn_kg_per_lap`. It is shown to the
   player but cannot be chosen. There is no refuelling.
5. **Tyre colours:** Soft = red, Medium = yellow, Hard = white. The compounds are labelled
   with the letters **S, M, H**.
6. **One car per team.** The field is 6 cars. Slot 0 is the player. Slots 1–5 are the rivals
   in the model-spec order: Vireo, Kestrel, Ardent, Corvid, Talon.
7. **No overtake animation.** The spec has no overtake mechanic. The race order is
   recalculated from cumulative time after each lap, and a position change is shown as a
   row flash (§3.2).

---

## 1. Pitch and target player

**Pitch:** *You're the strategist on the pit wall at Port Aurelia. You choose the tyres and
call the stops, the sim runs lap by lap, and one safety car can make or break your race.*

**Target player:** F1 fans aged 14 and up who know what an undercut is, playing a
**3–5 minute session** in desktop Chrome. Nobody drives. The game is all about decisions.

**Fictional setting:** the *Port Aurelia Grand Prix* at the Port Aurelia Circuit.
The player's team is **Halcyon Racing** and its driver is **Theo Varga** (#7).

---

## 2. Core loop

```
 PRE-RACE SETUP ──► RACE LAPS ──► PIT DECISIONS ──► RESULT
  pick difficulty     sim ticks one lap      BOX THIS LAP +       classification,
  pick start tyre     per N real seconds     next tyre choice     score, win/lose
  press START         (watch the tower)      (react to SC/cliff)  RACE AGAIN
                           ▲                      │
                           └──────────────────────┘  repeat until race_laps done
```

### Sim speed and race time (fixed)

| Speed | Real seconds per simulated lap | `race_laps` = 50 (v2) | `race_laps` = 70 (upper bound) |
|---|---|---|---|
| **Normal** (default) | **3.0 s** | 150 s = 2:30 | 210 s = 3:30 |
| **Fast** | **2.4 s** | 120 s = 2:00 | 168 s = 2:48 |
| **Pause** | the clock stops | — | — |

- With v2's `race_laps` = 50, any mix of Normal and Fast gives **120–150 s of racing**.
  Setup (about 20 s) and the result screen (about 15 s) bring a full session to about 2.5–3.5
  minutes, which is inside the 2–5 minute window.
- Safety-car laps play at the same real speed as other laps. `sc_lap_multiplier` only changes
  simulated time.
- Paused time does not count. The player controls it. Auto-pauses (§6) last only until
  the player presses a resume button.
- Each lap is one **tick**. During the tick, a lap progress bar fills from 0 to 100 % over the
  seconds-per-lap value. A speed change applies from the next tick.

### One lap tick, in order (the Developer implements exactly this)
1. The progress bar reaches 100 % for lap N.
2. Decisions for lap N are frozen:
   - The player's box call and next-tyre choice.
   - The rivals' stop decisions, which were made at the previous boundary (step 5).
3. The sim computes lap N for all cars exactly as in `model-spec-v2.md`.
   - A car that boxes on lap N has its pit loss charged on lap N, which is the in-lap.
   - The loss is `sc_pit_loss_s` if lap N is an SC lap, otherwise `pit_loss_s`.
   - The new tyres start on lap N+1.
4. If N < `race_laps` and no SC is active for lap N+1, the safety car is rolled with
   `sc_trigger_prob_per_lap`. If it triggers, laps N+1 to N+`sc_duration_laps` are SC laps (§6.1).
5. The AI rivals decide whether they will box on lap N+1, using the SC state from step 4 (§5).
6. The UI refreshes: the tower, the player panel and radio messages. If an SC began, the game
   auto-pauses with the SC overlay.
7. If N = `race_laps`, go to the Result screen. Otherwise start the lap N+1 tick.

All random draws use one seeded random number generator. That covers the SC roll and the
spec's per-lap `lap_noise_range_s` noise. The seed comes from `?seed=` if it is given,
otherwise from the current time.

---

## 3. Screens (ASCII wireframes)

There are 3 screens and 1 overlay. Everything is one `index.html`, and screens are shown or hidden.
Width is 1280 px or more. The layout may stack vertically below 900 px (nice-to-have).

### 3.1 Screen A — Pre-race setup

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  PIT WALL                                   Port Aurelia Grand Prix · 6 cars │
│  You are the strategist for HALCYON RACING — driver Theo Varga (#7)          │
├──────────────────────────────────────────────────────────────────────────────┤
│  HOW TO PLAY (30 seconds)                                                    │
│   1. Pick a starting tyre.  Softs are fast but wear out; Hards last.         │
│   2. During the race press  [BOX THIS LAP]  to pit at the end of the lap.    │
│   3. Watch for the SAFETY CAR: pitting under it costs much less time.        │
├──────────────────────────────────────────────────────────────────────────────┤
│  DIFFICULTY:   ( ) EASY      (•) NORMAL      ( ) HARD                        │
│     Target: finish P3 or better | P2 or better | P1          [shown live]    │
│     Grid slot: P{g}   where g = player_grid_slot_index_by_difficulty + 1     │
├──────────────────────────────────────────────────────────────────────────────┤
│  STARTING TYRE:                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                        │
│  │ [ S  SOFT ]  │  │ [ M MEDIUM ] │  │ [ H  HARD ]  │                        │
│  │ Pace: fastest│  │ Pace: middle │  │ Pace: slowest│                        │
│  │ Cliff: lap a │  │ Cliff: lap b │  │ Cliff: lap c │  a/b/c =               │
│  └──────────────┘  └──────────────┘  └──────────────┘  compounds.<c>.cliff_lap│
│  Selected: MEDIUM (default)                                                  │
│                                                                              │
│  Race: {race_laps} laps · Pit loss ~{pit_loss_s}s (~{sc_pit_loss_s}s under SC)│
│  Rule: you must use at least 2 different compounds (or be classified last)   │
├──────────────────────────────────────────────────────────────────────────────┤
│  Best score (NORMAL): 1 240                       [ START RACE ▶ ]           │
└──────────────────────────────────────────────────────────────────────────────┘
```

Controls:
- **Difficulty radio** (`EASY` / `NORMAL` / `HARD`; default NORMAL).
  - The Target line updates when it changes (targets are game rules, §7).
  - The Grid slot line also updates. It reads `player_grid_slot_index_by_difficulty.<level>` + 1.
  - The Best score line shows the `localStorage` best for that difficulty, or "Best score: —"
    if there is none.
- **Starting tyre cards** (`S SOFT`, `M MEDIUM`, `H HARD`).
  - Clicking a card selects it and highlights it with a thick border in the compound colour.
    Default is MEDIUM.
  - The "Pace" words come from ranking `compounds.<c>.pace_offset_s`: the lowest value is
    "fastest", the middle one "middle" and the highest "slowest".
  - "Cliff: lap" shows `compounds.<c>.cliff_lap`.
  - No physics number is hard-coded in the UI.
- **START RACE ▶**: always enabled because a default tyre is selected. It goes to Screen B,
  paused at lap 0 with the "Lights out" overlay (§3.3).

### 3.2 Screen B — Race view

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ LAP 23 / 50  [██████████░░░░░░░ lap progress]   ● GREEN FLAG                 │
│ [ ❚❚ PAUSE ]  [ ▶ NORMAL ]  [ ▶▶ FAST ]                       [ ABANDON ✕ ]  │
├───────────────────────────────────────────────┬──────────────────────────────┤
│ TIMING TOWER                                  │ YOUR CAR — #7 Theo Varga     │
│ P  Driver (Team)            Tyre  Stops  Gap  │ Position: P3  (grid P4, +1)  │
│ 1  L. Okafor (Vireo)        M 4    1   LEAD   │ Tyre: [M] Medium  age 22 laps│
│ 2  M. Delacroix (Kestrel)   M 23   0   +2.1   │ Wear: [███████████░░░] AMBER  │
│ 3 ►T. Varga (Halcyon)       M 22   0   +4.8   │       "Cliff in 3 laps"      │
│ 4  R. Hollander (Ardent)    H 9    1   +6.0   │ Last lap: 1:32.418  (+0.21)  │
│ 5  S. Brandt (Corvid)       M 23   0   +11.3  │ Fuel: 62.6 kg                │
│ 6  I. Moreau (Talon)        M 7    1   +14.9  │ Gap ahead: 2.7  behind: 1.2  │
│    (PIT tag shown next to a car on the lap   │ Stops: 0   Compounds used: M  │
│     it stops; your row highlighted)           │ ⚠ 2-compound rule not yet met│
│                                               ├──────────────────────────────┤
│                                               │ PIT CALL                     │
│                                               │ Next tyre: [S] [M] [•H]      │
│                                               │ If you box now: rejoin ~P5   │
│                                               │ [   BOX THIS LAP   ]         │
│                                               │ (when armed:  BOX ARMED ✔    │
│                                               │   [ CANCEL BOX ] )           │
├───────────────────────────────────────────────┴──────────────────────────────┤
│ RADIO (newest first, last 5)                                                 │
│  L23  Engineer: Mediums are 3 laps from the cliff. Think about boxing.       │
│  L22  Vireo (Okafor) pitted: Soft → Medium.                                  │
│  L20  Engineer: Last lap 1:32.2 — tyres holding.                             │
└──────────────────────────────────────────────────────────────────────────────┘
```
(The numbers in the wireframes are illustrative layout only. Real values come from the sim.)

Elements and controls:
- **Lap counter** `LAP n / race_laps`, plus the **lap progress bar** described in §2.
- **Flag status**: `● GREEN FLAG` (green) or `■ SAFETY CAR — n laps left` (amber, flashing
  once a second). On the last SC lap it reads `■ SAFETY CAR IN THIS LAP`.
- **[ ❚❚ PAUSE ]**: pauses the tick. While paused the label changes to `[ ▶ RESUME ]`.
  Shortcut: **Space**.
- **[ ▶ NORMAL ]** and **[ ▶▶ FAST ]**: choose the speed (§2). The active one is highlighted.
  Pressing either one while paused also resumes. Shortcuts: **N** and **F**.
- **[ ABANDON ✕ ]**: opens the browser `confirm("Abandon race? Progress is lost.")`.
  OK returns to Screen A. Cancel keeps the race running.
- **Timing tower**: 6 rows sorted by cumulative time, with these columns:
  - P: the position.
  - Driver (Team).
  - Tyre: a compound letter on a coloured chip plus the **tyre age**. Tyre age is the number of
    laps completed on the current set, which equals the spec's `age` of the last completed lap.
    It reads 0 right after a stop.
  - Stops: the number of stops.
  - Gap: the gap to the leader in seconds with 1 decimal, or `LEAD` for the leader.
  - The player's row has a ► marker and a highlight.
  - A car whose stop was charged on the lap just completed shows a `PIT` tag for one lap.
  - Rows that changed position flash for 1 s: green if they gained, red if they lost.
- **Your car panel** (read-only):
  - Position, with the change versus the grid.
  - Tyre compound and age.
  - **Wear bar**, where `cl` = `compounds.<current>.cliff_lap`. The cliff term in the spec
    starts on the first lap with `age` > `cl`.
    - GREEN while age < `cl` − warn.
    - AMBER from age `cl` − warn up to `cl` − 1. The panel reads "Cliff in k laps", where k =
      `cl` − age.
    - RED once age ≥ `cl`, meaning the next lap is past the cliff. The panel reads
      "PAST CLIFF — losing time".
    - `warn` depends on the difficulty (§7).
    - The bar's fill is age ÷ `compounds.<c>.stint_life_laps`, capped at 100 %.
  - Last lap time, with the delta to the previous lap.
  - Fuel in kg, from the spec's fuel formula.
  - Gaps to the cars ahead and behind.
  - Stops, and the compounds used so far.
  - The 2-compound rule badge (§4 D6).
- **PIT CALL box**: the Next tyre selector, the rejoin projection and the BOX / CANCEL
  buttons (§4). "If you box now: rejoin ~Pk":
  - Computing it: add the pit loss for the current lap to the player's cumulative time. That
    is `sc_pit_loss_s` if the current lap is an SC lap, otherwise `pit_loss_s`. Then count the
    cars whose cumulative time is lower.
  - Hidden on HARD.
  - Recomputed every tick.
- **Radio feed**: the last 5 messages, newest first, each prefixed with its lap (§6.3).

### 3.3 Overlay — Lights out / auto-pause banner

```
           ┌────────────────────────────────────────────┐
           │  LIGHTS OUT ON YOUR CALL                   │   (lap 0)
           │  Starting on: [M] MEDIUM · Grid P4         │
           │  Tip: press B or click BOX THIS LAP to pit │
           │            [ ▶ GO ]                         │
           └────────────────────────────────────────────┘

           ┌────────────────────────────────────────────┐
           │  ■ SAFETY CAR DEPLOYED — LAP 31            │   (auto-pause, §6)
           │  Pit loss this lap ~{sc_pit_loss_s}s       │
           │  instead of ~{pit_loss_s}s                 │
           │  SC out for {sc_duration_laps} laps.        │
           │  Rejoin if you box: ~P4                     │
           │  [ BOX + RESUME ]      [ STAY OUT + RESUME ]│
           └────────────────────────────────────────────┘
```

- **[ ▶ GO ]** starts the lap-1 tick at Normal speed. Shortcut: Space.
- **[ BOX + RESUME ]** arms a box call for the current (SC) lap with the selected Next tyre,
  then resumes.
- **[ STAY OUT + RESUME ]** just resumes.
- The overlay dims the race view, but the tower stays readable behind it.

### 3.4 Screen C — Result

```
┌──────────────────────────────────────────────────────────────────────────────┐
│            ★ TARGET MET — P2 ★              (or:  TARGET MISSED — P5)        │
│            Port Aurelia GP · NORMAL · target P2                              │
├──────────────────────────────────────────────────────────────────────────────┤
│ CLASSIFICATION                                                               │
│ P  Driver (Team)         Total time    Gap      Stops  Strategy              │
│ 1  L. Okafor (Vireo)     1:16:41.3     —        2      S14 → M18 → S18        │
│ 2 ►T. Varga (Halcyon)    1:16:44.9     +3.6     1      M24 → H26             │
│ 3  M. Delacroix (Kestrel)1:16:52.0     +10.7    1      M23 → H27             │
│ ...                                                                          │
│ 6  (a car breaking the 2-compound rule shows tag RULE and is listed last)    │
├──────────────────────────────────────────────────────────────────────────────┤
│ SCORE                                                                        │
│  Cars beaten            4 × 100  =  400                                      │
│  Positions gained       +2 × 50  =  100                                      │
│  Target met                      =  300                                      │
│  Subtotal                           800                                      │
│  Difficulty ×1.5 (NORMAL)        = 1 200     NEW BEST! (was 1 040)           │
├──────────────────────────────────────────────────────────────────────────────┤
│ YOUR RACE: 1 stop under safety car on lap 31 saved ~{pit_loss_s − sc_pit_loss_s}s│
│          [ RACE AGAIN ↻ ]          [ CHANGE SETUP ]                          │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Strategy column**: compound letters and stint lengths in laps, for example `M24 → H26`.
- **YOUR RACE line**: one sentence, picked by the first rule that matches:
  1. You broke the rule: "Classified last: only one compound used."
  2. You pitted under the SC: "…stop under safety car on lap X saved ~Ys", where Y =
     `pit_loss_s` − `sc_pit_loss_s`.
  3. You ran more than 3 laps past the cliff: "You ran N laps past the cliff on [compound]."
  4. Otherwise: "Clean race: N stop(s)."
- **[ RACE AGAIN ↻ ]**: same difficulty and starting tyre, new random seed. It goes straight
  to Screen B (lights-out overlay).
- **[ CHANGE SETUP ]**: goes to Screen A.

---

## 4. Player controls: every decision and when it is allowed

| # | Decision | Where | Allowed when | Default / notes |
|---|---|---|---|---|
| D1 | **Difficulty** | Screen A | Before START RACE only | NORMAL |
| D2 | **Starting compound** S/M/H | Screen A | Before START RACE only | MEDIUM |
| D3 | **Box call**: `[BOX THIS LAP]` or **B** | Screen B | During lap N, for any N from 1 to `race_laps` − 1, **until the lap-N progress bar reaches 100 %**. Also allowed while paused. | Arming shows `BOX ARMED ✔` and the radio line "Box, box. [Tyre] ready." Lap N becomes the in-lap: its pit loss is charged on lap N, and the new tyres start on lap N+1 (model-spec-v2). |
| D4 | **Cancel box**: `[CANCEL BOX]` or **B** again | Screen B | Same window as D3 | The armed call is cleared. |
| D5 | **Next tyre** S/M/H (keys **1/2/3**) | Screen B, PIT CALL box | Any time before lap N is frozen. A change after arming updates the armed call. | Defaults to the next-harder compound different from the current one (S→M, M→H, H→M). The same compound as the current one *is* allowed. |
| D6 | (2-compound rule badge, not a decision) | Your car panel | Always shown until 2 different compounds have been used, then it disappears | Reads "⚠ 2-compound rule not yet met". From 10 laps to go it turns red. If the player finishes with one compound they are classified behind every car that obeyed the rule (§7). |
| D7 | **Pause / Normal / Fast** | Screen B | Any time | §2 |
| D8 | **Abandon** | Screen B | Any time | Needs confirmation |

Rules for the box call:
- `[BOX THIS LAP]` is **disabled** on the final lap (N = `race_laps`), with the tooltip
  "No stops on the last lap". It is also disabled during the 1 s after a stop executes, so a
  double-click can't book two stops.
- **No stop limit.** Each stop costs pit loss, so extra stops punish themselves.
- At most one stop per lap.

### How the UI teaches a new player in 30 seconds
1. Screen A has a three-line HOW TO PLAY box, Pace/Cliff text on each tyre card, and a
   one-line statement of the 2-compound rule.
2. The lights-out overlay repeats the one key action: "press B to pit".
3. The coach radio sends scripted lines on laps 1–3: "Tyres are fresh — watch the wear bar";
   "Box with B when the bar goes amber"; "Safety car = cheap pit stop".
4. Every button has a `title` tooltip. The wear bar colours carry the meaning on their own,
   even without reading any text.

### Visible consequence within 3 laps (quality-bar check)
| Decision | What the player sees, and when |
|---|---|
| Starting compound | Lap 1–3 last-lap times and tower gaps differ, following the ranking of `compounds.<c>.pace_offset_s`. |
| Box call | At the end of the in-lap the car drops down the tower with a `PIT` tag (immediately), the tyre age resets to 0, and last-lap times on the next 1–2 laps are faster than on the old tyres. |
| Next tyre | Lap times on the next 1–3 laps reflect that compound's pace. |
| Ignoring the cliff | The wear bar turns RED, last-lap times climb lap on lap, and rivals close in on the gaps. |
| Pitting under SC | The rejoin position is better than the green-flag projection, as shown on the overlay and the tower at the end of the in-lap. |

---

## 5. AI rivals

**Count: 5 rival teams, one car each.** The slot numbers come from model-spec-v2.

| Slot | Team | Driver (#) | Personality | Start tyre | Planned sequence | Margin m |
|---|---|---|---|---|---|---|
| 1 | Vireo Motorsport | Lena Okafor (#3) | **Aggressive** | S | S → M → S | 0 |
| 2 | Kestrel GP | Marco Delacroix (#11) | **Conservative** | M | M → H | 2 |
| 3 | Ardent Racing | Rafe Hollander (#22) | **Balanced** | S | S → H | 1 |
| 4 | Corvid Engineering | Sami Brandt (#5) | **Opportunist** | M | M → H | 0 |
| 5 | Talon Works | Ines Moreau (#18) | **Reactive** | S | S → M | 1 |

Every planned sequence uses at least 2 compounds, so each plan meets the spec's 2-compound rule.

### Pace and grid (model-spec-v2 only; no extra keys)
- **Pace:** a rival's car pace offset is `car_pace_offset_s_by_slot[slot]` plus
  `difficulty_rival_pace_delta_s.<difficulty>`. The player (slot 0) uses
  `car_pace_offset_s_by_slot[0]` with no difficulty delta. There is no other random pace assignment.
- **Grid:**
  1. Sort the rivals by effective pace offset, fastest first (ties by slot number).
  2. Insert the player at the zero-based position `player_grid_slot_index_by_difficulty.<difficulty>`.
  3. Each car starts with a cumulative time of its zero-based grid position ×
     `grid_gap_s_per_slot`.
- **Order** after each lap is by cumulative time, with traffic handled as in the spec.

### Notation (evaluated at the boundary after lap N; see §2 step 5)
- `age`: laps completed on the current set.
- `cliff(c)`: `compounds.<c>.cliff_lap`.
- `left` = `race_laps` − N, the laps still to run.
- "Box" means the rival boxes on lap N+1: lap N+1 is its in-lap, charged as in §2 step 3.
- `next`:
  - The next compound in the rival's planned sequence.
  - Once the sequence has run out: the softest compound with `cliff(c)` ≥ `left` − 1, or HARD
    if no compound has that.
  - If the rival has used only one compound, `next` must be a different compound.

### Rules, checked in this order; the first match fires
1. **Never** box if `left` < 2, because lap N+1 would be the final lap, or if `age` < 3.
2. **Safety-car stop.** Which rivals react depends on difficulty (§7). The rival boxes if all
   of these hold:
   - Lap N+1 is an SC lap.
   - `age` ≥ ⌈0.4 × cliff(current)⌉.
   - `left` > 5.

   It fits the softest compound with `cliff(c)` ≥ `left` − 1 that still satisfies the
   2-compound rule. If none qualifies, it fits `next`.
3. **Undercut cover** (Reactive only, NORMAL and HARD). The rival boxes if both hold:
   - The car directly ahead of it or directly behind it in the current order shows a `PIT`
     tag at this boundary or showed one at the previous boundary.
   - `age` ≥ ⌈0.5 × cliff(current)⌉.

   It fits `next`.
4. **Planned stop.** The rival boxes if both hold:
   - `age` + 1 ≥ cliff(current) − m.
   - `left` − 1 > cliff(current) − (`age` + 1), meaning the set can't reach the flag without
     running past its cliff.

   It fits `next`.
5. **Rule stop.** The rival has used only one compound, and `left` ≤ cliff(`next`) or `left` = 2.
   It boxes and fits `next`, so that every rival finishes legal.
6. Otherwise the rival stays out.

When a rival stops, its radio line is: "[Team] ([Driver]) pitted: [old] → [new]". If the
in-lap was an SC lap, the line ends "(under SC)".

---

## 6. Events

### 6.1 Safety car
- **Trigger:** exactly as model-spec-v2. At each lap boundary where no SC is active, one
  seeded random draw is compared with `sc_trigger_prob_per_lap` (§2 step 4). The design adds
  no extra trigger windows.
- **Duration and effect:** `sc_duration_laps` consecutive SC laps, starting with the coming
  lap. Lap time is multiplied by `sc_lap_multiplier`, and a stop whose in-lap is an SC lap
  costs `sc_pit_loss_s` instead of `pit_loss_s`.
- **Alert to the player:**
  1. **Auto-pause** with the SC overlay (§3.3), showing both pit-loss values, the SC length
     and the rejoin projection (shown even on HARD).
  2. Flag status turns amber and flashes.
  3. Radio: "SAFETY CAR, SAFETY CAR. Box opportunity."
- **Reaction window:** the player can make a cheap stop by arming a box during **any** SC lap.
  That gives them `sc_duration_laps` laps. At Normal speed that is `sc_duration_laps` × 3.0 s
  of real time on top of the auto-pause, which has no time limit. On the last SC lap the flag
  reads `SAFETY CAR IN THIS LAP` and the radio says "SC in this lap — last chance for a cheap stop."
- **SC end:** the flag returns to green, and the radio says "Green flag. Push."

### 6.2 Rain
Out of scope for v2 (brief assumption 5). No UI is reserved for it.

### 6.3 Radio message catalogue (exact triggers)
| Trigger | Message |
|---|---|
| Laps 1, 2, 3 (coach) | the three teaching lines in §4 |
| Player tyre enters AMBER | "Engineer: [Compound] are k laps from the cliff. Think about boxing." |
| Player tyre enters RED | "Engineer: We're past the cliff — losing time every lap!" |
| Player arms a box | "Engineer: Box, box. [Compound] ready." |
| Player stop completes (end of in-lap) | "Engineer: Good stop. Out in P k on [Compound]." |
| 10 laps to go and the rule is not met | "Engineer: We still need a second compound — we have to stop." |
| 2 laps to go and the rule is not met | "Engineer: LAST CHANCE — box this lap or we're classified last." |
| A rival stops | per §5 |
| SC deploys / last lap / ends | per §6.1 |
| 5 laps to go | "Engineer: Five laps to go. Bring it home." |
| Player position changes | "Engineer: P k! Gained on [Driver]." / "Engineer: Lost P k to [Driver]." |

---

## 7. Win/lose, scoring, difficulty

**Race end:** the race ends after lap `race_laps` and the Result screen appears automatically.
- **Classification:** cars that used 2 or more compounds are ordered by cumulative race time.
  Any car that used only one compound comes after all of them, also ordered by time, and gets
  the tag `RULE`.
  - This is the game's way of enforcing the spec's 2-compound rule. It adds no time penalty.
  - Only the player can break the rule, because rivals always comply (§5 rule 5).
- There are no DNFs.

**Win:** the player is classified in the **target position or better** for the chosen
difficulty. **Lose:** the player is classified below the target. Neither outcome ends the
session early.

**Score**, shown as a breakdown on Screen C:
- **Cars beaten**: +100 for each rival classified behind the player (0–5 cars).
- **Positions gained**: +50 for each place gained compared with the grid slot. No negative
  points for places lost.
- **Target met**: +300 if the target was met.
- **Difficulty multiplier**: ×1.0 EASY, ×1.5 NORMAL, ×2.0 HARD. Round to the nearest integer.
- **Best score**: one `localStorage` best per difficulty (key `pitwall.best.<difficulty>`).
  When it is beaten, the screen shows "NEW BEST!". Storage calls are wrapped in try/catch,
  and the game works without storage.

**Difficulty levels**, described as behaviours. All physics values come from params-v2.

| Behaviour | EASY | NORMAL | HARD |
|---|---|---|---|
| Target position (game rule) | P3 or better | P2 or better | P1 |
| Player grid slot | `player_grid_slot_index_by_difficulty.easy` + 1 | `.normal` + 1 | `.hard` + 1 |
| Rival pace | Shifted by `difficulty_rival_pace_delta_s.easy` (slower rivals) | `.normal` (unchanged) | `.hard` (faster rivals) |
| Rivals reacting to SC (§5 rule 2) | **None.** Rivals follow their plan only. | Opportunist and Reactive | **All five** |
| Undercut cover (§5 rule 3) | Off | Reactive | Reactive |
| Cliff warning (`warn`, §3.2) | 3 laps | 2 laps | 0. No AMBER; it goes straight to RED. |
| Rejoin projection in PIT CALL | Shown | Shown | Hidden (the SC overlay still shows it) |
| Auto-pause on SC | Yes | Yes | Yes |

---

## 8. Acceptance tests (check by hand in Chrome)

The test hooks below are static and need no backend.
- `index.html?seed=42` fixes the random number generator, so a run can be repeated.
- `index.html?sc=20` forces an SC to start on lap 20. It is applied at the boundary after
  lap 19 unless an SC is already active, and works alongside the random rolls.

Both are read from `location.search`. Without them the game behaves normally.

1. **Setup defaults.** **Given** I open `index.html`, **when** the page loads, **then** I see
   Screen A with NORMAL and MEDIUM selected, the target "P2 or better", and the grid slot
   "P{`player_grid_slot_index_by_difficulty.normal` + 1}". The three tyre cards show
   `compounds.<c>.cliff_lap`, START RACE is enabled, and there are no console errors.
2. **Race length.** **Given** NORMAL speed, **when** I press START RACE, then GO, and time the
   race, **then** the Result screen appears after `race_laps` × 3.0 s (150 s ± 5 s with
   v2's 50 laps). Time spent in any SC auto-pause is excluded (press STAY OUT + RESUME at once).
3. **Pit stop.** **Given** I am on lap 10 with Next tyre = H, **when** I press B before the
   lap-10 bar fills, **then** BOX ARMED ✔ shows. At the end of lap 10 my row shows a `PIT`
   tag, my tyre reads `H 0`, my Stops value is 1, and the radio says "Good stop. Out in P k on Hard".
4. **Cancel box.** **Given** a box is armed on lap 12, **when** I press CANCEL BOX before
   the bar fills, **then** no stop happens at the end of lap 12: Stops is unchanged and the
   tyre age keeps going up.
5. **Last-lap lock.** **Given** the lap counter shows `race_laps / race_laps`, **then**
   BOX THIS LAP is disabled and its tooltip reads "No stops on the last lap".
6. **Tyre cliff.** **Given** NORMAL, `?seed=42`, the start on SOFT and no stops,
   **then** all of the following happen:
   - The wear bar turns AMBER when the tyre age reaches `compounds.soft.cliff_lap` − 2,
     with the radio warning.
   - It turns RED when the age reaches `compounds.soft.cliff_lap`.
   - The average of my last-lap times over the 3 laps starting 4 laps after the cliff lap is
     clearly higher than the average over the 3 laps ending 2 laps before the cliff lap,
     despite the fuel burning off.
7. **Safety car alert.** **Given** `?seed=42&sc=20`, **when** lap 19 completes, **then** the
   game auto-pauses with the SC overlay showing both `sc_pit_loss_s` and `pit_loss_s`, the flag
   reads `■ SAFETY CAR — n laps left`, and the radio reads "SAFETY CAR, SAFETY CAR".
8. **Cheap stop under SC.** **Given** test 7's state, **when** I press BOX + RESUME, **then**
   my lap-20 time is about `sc_pit_loss_s` slower than an SC lap without a stop, not
   `pit_loss_s` slower. The Result line says "stop under safety car on lap 20 saved ~Ys",
   where Y = `pit_loss_s` − `sc_pit_loss_s`.
9. **Rivals react to SC.** **Given** HARD with `?seed=42&sc=20`, **when** the SC deploys,
   **then** at the end of lap 20 every rival with age ≥ ⌈0.4 × `compounds.<c>.cliff_lap` for its compound⌉
   at the end of lap 19 shows a `PIT` tag and a radio line ending "(under SC)". On EASY with
   the same URL, a rival boxes on lap 20 only if its planned stop (rule 4) or rule stop
   (rule 5) was due anyway.
10. **End of race and scoring.** **Given** the final lap completes, **then** Screen C shows
    6 classified cars ordered as in §7, a TARGET MET or TARGET MISSED banner that matches the
    difficulty's target, and a score breakdown whose arithmetic matches §7.
11. **2-compound rule.** **Given** I start on MEDIUM and never box, **when** the race ends,
    **then** my row is last with the tag `RULE`, the banner reads TARGET MISSED, and the YOUR
    RACE line reads "Classified last: only one compound used." No rival row carries `RULE`.
12. **Same seed, same race.** **Given** `?seed=42`, **when** I run two races with identical
    inputs (the same tyre and box laps), **then** both classifications and total times are identical.

The best-score persistence check from v1 is still a requirement (§7). It was dropped from
this list only to keep the list at 12 tests.

---

## Appendix A — `params-v2.json` keys used in this doc

| Key | Used in |
|---|---|
| `race_laps` | §2 arithmetic and tick, §3.2 lap counter, §4 D3, §5 `left`, §7, §8 tests 2, 5 |
| `pit_loss_s` | §2 step 3, §3.1, §3.2 projection, §3.3, §3.4, §6.1, §8 tests 7, 8 |
| `sc_pit_loss_s` | §2 step 3, §3.1, §3.2 projection, §3.3, §3.4, §6.1, §8 tests 7, 8 |
| `sc_trigger_prob_per_lap` | §2 step 4, §6.1 |
| `sc_duration_laps` | §2 step 4, §3.3, §6.1 |
| `sc_lap_multiplier` | §2, §6.1 |
| `lap_noise_range_s` | §2 (seeded RNG), §8 test 6 rationale |
| `fuel_start_kg` | Assumption 4, §3.2 fuel display |
| `fuel_burn_kg_per_lap` | Assumption 4, §3.2 fuel display |
| `car_pace_offset_s_by_slot` | §5 pace and grid |
| `difficulty_rival_pace_delta_s` | §5 pace, §7 difficulty table |
| `player_grid_slot_index_by_difficulty` | §3.1, §5 grid, §7 difficulty table, §8 test 1 |
| `grid_gap_s_per_slot` | §5 grid |
| `compounds.<c>.cliff_lap` | §3.1, §3.2 wear bar, §5 `cliff(c)`, §8 tests 1, 6, 9 |
| `compounds.<c>.pace_offset_s` | §3.1 pace ranking, §4 consequences |
| `compounds.<c>.stint_life_laps` | §3.2 wear bar fill |

Keys owned by the model and not referenced in the design (the sim uses them directly):
`base_lap_s`, `fuel_effect_s_per_kg`, `traffic_gap_s`, `traffic_penalty_s_per_lap`,
`compounds.<c>.wear_s_per_age_lap`, `compounds.<c>.cliff_extra_s_per_lap_squared`.

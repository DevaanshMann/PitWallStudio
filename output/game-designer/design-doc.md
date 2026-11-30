# Pit Wall — Game Design Doc (v1)

**Author:** Game Designer
**Task:** `tasks/in-progress/02-game-designer-design-doc.md`
**Inputs:** `tasks/00-brief.md`, `roles/game-designer.md`, `AGENTS.md`.
`output/race-engineer/model-spec.md` and `params.json` did **not exist yet** when this
was written (task 01 was running in parallel).

## Assumptions
1. **Params key names are provisional.** Wherever this doc needs a physics value it
   cites a `params.json` key in `code` font. The names follow the convention in
   `roles/race-engineer.md`. If the Race Engineer's final names differ, the Race
   Engineer's names win and the Steward reconciles them in task 03. **This doc
   contains no physics numbers.** The only numbers here are UI timings, strategy
   margins for the AI, and scoring.
2. **Race length.** This doc needs `race_laps` to be between **50 and 70** so the
   sim-speed arithmetic in §2 holds. A value outside that range is a blocker for the Steward.
3. **The 2-compound rule follows the model spec.** If the spec enforces it, the UI shows
   the rule badge described in §4 (D6). If the spec rejects it, the badge is hidden and
   nothing else changes.
4. **No pace modes (push or conserve) and no rain.** The brief lists both as optional. We
   leave them out so the player has one clear decision type and the Developer has less to build.
5. **Fuel is fixed.** Every car starts with the fuel load from the model spec. Fuel is shown
   to the player but cannot be chosen.
6. **Tyre colours** follow the usual convention: Soft = red, Medium = yellow, Hard = white.
   The compounds are labelled with the letters **S, M, H**. No real brand names are used.
7. **One car per team.** The field is 6 cars: the player plus 5 rival teams.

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

| Speed | Real seconds per simulated lap | `race_laps` = 50 | `race_laps` = 70 |
|---|---|---|---|
| **Normal** (default) | **3.0 s** | 150 s = 2:30 | 210 s = 3:30 |
| **Fast** | **2.4 s** | 120 s = 2:00 | 168 s = 2:48 |
| **Pause** | the clock stops | — | — |

- The arithmetic is: race time = `race_laps` × seconds per lap. For `race_laps` from 50 to 70,
  any mix of Normal and Fast gives **120–210 s of racing**, which is inside the 2–5 minute window.
  Setup (about 20 s) and the result screen (about 15 s) bring a full session to roughly 2.5–4 minutes.
- Safety-car laps play at the same real speed as other laps.
- Paused time does not count. The player controls it. Auto-pauses (§6) last only until
  the player presses RESUME.
- Each lap is one **tick**. During the tick, a lap progress bar fills from 0 to 100 %
  over the seconds-per-lap value. When it reaches 100 %, the sim computes the lap for every car
  and the UI refreshes. A speed change applies from the next tick.

### One lap tick, in order (the Developer implements exactly this)
1. The progress bar reaches 100 % for lap N.
2. Decisions for lap N are frozen: the player's box call and next-tyre choice.
3. The sim computes lap N for all cars using the model spec. That includes any pit stop
   booked at the end of lap N, the safety-car state and the cliff.
4. The AI rivals make their pit decisions for the next boundary (§5).
5. The safety-car trigger is rolled for lap N+1 using `sc_prob_per_lap`. If it triggers, see §6.
6. The UI refreshes: the tower, the player panel and radio messages.
7. If N = `race_laps`, go to the Result screen. Otherwise start the lap N+1 tick.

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
│     Grid slot: P4                | P4          | P6                          │
├──────────────────────────────────────────────────────────────────────────────┤
│  STARTING TYRE:                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                        │
│  │ [ S  SOFT ]  │  │ [ M MEDIUM ] │  │ [ H  HARD ]  │                        │
│  │ Pace: fastest│  │ Pace: middle │  │ Pace: slowest│                        │
│  │ Cliff: lap ~a│  │ Cliff: lap ~b│  │ Cliff: lap ~c│  a/b/c = cliff_laps    │
│  └──────────────┘  └──────────────┘  └──────────────┘  from params.json      │
│  Selected: MEDIUM (default)                                                  │
│                                                                              │
│  Race: {race_laps} laps · Pit loss ~{pit_loss_s}s (~{sc_pit_loss_s}s under SC)│
│  Rule: use at least 2 compounds   [only shown if model spec enforces it]     │
├──────────────────────────────────────────────────────────────────────────────┤
│  Best score (NORMAL): 1 240                       [ START RACE ▶ ]           │
└──────────────────────────────────────────────────────────────────────────────┘
```

Controls:
- **Difficulty radio** (`EASY` / `NORMAL` / `HARD`; default NORMAL). The Target and Grid
  slot lines update when it changes. The Best score line shows the `localStorage` best for
  that difficulty, or "Best score: —" if there is none.
- **Starting tyre cards** (`S SOFT`, `M MEDIUM`, `H HARD`). Clicking a card selects it and
  highlights it with a thick border in the compound colour. Default is MEDIUM. The Pace and
  Cliff text is read from params (the compound offsets are ranked, and the cliff lap is shown
  as a number). No raw physics numbers are typed into the UI code.
- **START RACE ▶**: always enabled because a default tyre is selected. It goes to Screen B,
  paused at lap 0 with the "Lights out" overlay (§3.3).

### 3.2 Screen B — Race view

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ LAP 23 / 58  [██████████░░░░░░░ lap progress]   ● GREEN FLAG                 │
│ [ ❚❚ PAUSE ]  [ ▶ NORMAL ]  [ ▶▶ FAST ]                       [ ABANDON ✕ ]  │
├───────────────────────────────────────────────┬──────────────────────────────┤
│ TIMING TOWER                                  │ YOUR CAR — #7 Theo Varga     │
│ P  Driver (Team)            Tyre  Stops  Gap  │ Position: P3  (grid P4, +1)  │
│ 1  L. Okafor (Vireo)        M 4    1   LEAD   │ Tyre: [M] Medium  age 18 laps│
│ 2  M. Delacroix (Kestrel)   M 23   0   +2.1   │ Wear: [███████████░░░] AMBER  │
│ 3 ►T. Varga (Halcyon)       M 18   0   +4.8   │       "Cliff in 2 laps"      │
│ 4  R. Hollander (Ardent)    H 9    1   +6.0   │ Last lap: 1:32.418  (+0.21)  │
│ 5  S. Brandt (Corvid)       M 23   0   +11.3  │ Fuel: 64.2 kg                │
│ 6  I. Moreau (Talon)        M 7    1   +14.9  │ Gap ahead: 2.7  behind: 1.2  │
│    (PIT tag shown next to a car on the lap   │ Stops: 0   Compounds used: M  │
│     it stops; your row highlighted)           ├──────────────────────────────┤
│                                               │ PIT CALL                     │
│                                               │ Next tyre: [S] [M] [•H]      │
│                                               │ If you box now: rejoin ~P5   │
│                                               │ [   BOX THIS LAP   ]         │
│                                               │ (when armed:  BOX ARMED ✔    │
│                                               │   [ CANCEL BOX ] )           │
├───────────────────────────────────────────────┴──────────────────────────────┤
│ RADIO (newest first, last 5)                                                 │
│  L23  Engineer: Mediums are 2 laps from the cliff. Think about boxing.       │
│  L22  Vireo (Okafor) pitted: Soft → Medium.                                  │
│  L20  Engineer: Last lap 1:32.2 — tyres holding.                             │
└──────────────────────────────────────────────────────────────────────────────┘
```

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
- **Timing tower**: 6 rows sorted by race position, with these columns:
  - P: the position.
  - Driver (Team).
  - Tyre: a compound letter on a coloured chip plus the tyre age in laps.
  - Stops: the number of stops.
  - Gap: the gap to the leader in seconds with 1 decimal, or `LEAD` for the leader.
  - The player's row has a ► marker and a highlight.
  - A car that stopped at the last boundary shows a `PIT` tag for one lap.
  - Cars that changed position flash for 1 s: green if they gained, red if they lost.
- **Your car panel** (read-only):
  - Position, with the change versus the grid.
  - Tyre compound and age.
  - **Wear bar** coloured by tyre state:
    - GREEN while age < cliff − warn.
    - AMBER from cliff − warn up to the cliff. The panel reads "Cliff in k laps".
    - RED at the cliff or beyond. The panel reads "PAST CLIFF — losing time".
    - Here `warn` comes from the difficulty (§7) and the cliff from `cliff_laps` for the compound.
  - Last lap time, with the delta to the previous lap.
  - Fuel in kg.
  - Gaps to the cars ahead and behind.
  - Stops, and the compounds used so far.
- **PIT CALL box**: the Next tyre selector, the rejoin projection and the BOX / CANCEL
  buttons (see §4 for the rules). "If you box now: rejoin ~Pk":
  - Computing it: add `pit_loss_s` to the player's cumulative race time, or `sc_pit_loss_s`
    while the SC is out. Then count the cars whose cumulative time is lower.
  - Hidden on HARD.
  - Recomputed every tick.
- **Radio feed**: the last 5 messages, newest first, each prefixed with its lap. The
  message catalogue is in §6.3.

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
           │  Pit loss now ~{sc_pit_loss_s}s            │
           │  instead of ~{pit_loss_s}s                 │
           │  SC out for {k} laps. Rejoin if you box: ~P4│
           │  [ BOX + RESUME ]      [ STAY OUT + RESUME ]│
           └────────────────────────────────────────────┘
```

- **[ ▶ GO ]** starts the lap-1 tick at Normal speed. Shortcut: Space.
- **[ BOX + RESUME ]** arms a box call with the currently selected Next tyre and resumes.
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
│ 1  L. Okafor (Vireo)     1:29:41.3     —        2      S14 → M22 → S22        │
│ 2 ►T. Varga (Halcyon)    1:29:44.9     +3.6     1      M27 → H31             │
│ 3  M. Delacroix (Kestrel)1:29:52.0     +10.7    1      M30 → H28             │
│ ...                                                                          │
│ (penalty column shown only if the 2-compound rule is enforced and broken)    │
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

- **Strategy column**: compound letters and stint lengths in laps, for example `M27 → H31`.
- **YOUR RACE line**: one sentence, picked by the first rule that matches:
  1. You pitted under the SC: "…stop under safety car on lap X saved ~Ys".
  2. You ran more than 3 laps past the cliff: "You ran N laps past the cliff on [compound]."
  3. Otherwise: "Clean race: N stop(s)."
- **[ RACE AGAIN ↻ ]**: same difficulty and starting tyre, new random seed. It goes straight
  to Screen B (lights-out overlay).
- **[ CHANGE SETUP ]**: goes to Screen A.

---

## 4. Player controls: every decision and when it is allowed

| # | Decision | Where | Allowed when | Default / notes |
|---|---|---|---|---|
| D1 | **Difficulty** | Screen A | Before START RACE only | NORMAL |
| D2 | **Starting compound** S/M/H | Screen A | Before START RACE only | MEDIUM |
| D3 | **Box call**: `[BOX THIS LAP]` or **B** | Screen B | During lap N, for any N from 1 to `race_laps` − 1, **until the lap-N progress bar reaches 100 %**. Also allowed while paused. | Arming shows `BOX ARMED ✔` and a radio line "Box, box. [Tyre] ready." The stop is executed at the end of lap N, and the pit loss is booked as the model spec defines. |
| D4 | **Cancel box**: `[CANCEL BOX]` or **B** again | Screen B | Same window as D3 | The armed call is cleared. |
| D5 | **Next tyre** S/M/H (keys **1/2/3**) | Screen B, PIT CALL box | Any time before the stop executes. A change after arming updates the armed call. | Defaults to the next-harder compound different from the current one (S→M, M→H, H→M). The same compound as the current one *is* allowed. |
| D6 | (Rule badge, not a decision) | PIT CALL box | Shown only if the model spec enforces the 2-compound rule | Shows "⚠ 2-compound rule not yet met" until 2 different compounds have been used. On the final 10 laps the badge turns red. |
| D7 | **Pause / Normal / Fast** | Screen B | Any time | §2 |
| D8 | **Abandon** | Screen B | Any time | Needs confirmation |

Rules for the box call:
- `[BOX THIS LAP]` is **disabled** on the final lap (N = `race_laps`), with the tooltip
  "No stops on the last lap". It is also disabled during the 1 s after a stop executes, so
  a double-click can't book two stops.
- **No stop limit.** Each stop costs pit loss, so extra stops punish themselves.
- A stop executes at most once per lap boundary.

### How the UI teaches a new player in 30 seconds
1. Screen A has a three-line HOW TO PLAY box and Pace/Cliff text on each tyre card.
2. The lights-out overlay repeats the one key action: "press B to pit".
3. The coach radio sends scripted lines on laps 1–3: "Tyres are fresh — watch the wear bar";
   "Box with B when the bar goes amber"; "Safety car = cheap pit stop".
4. Every button has a `title` tooltip. The wear bar colours carry the meaning on their own,
   even without reading any text.

### Visible consequence within 3 laps (quality-bar check)
| Decision | What the player sees, and when |
|---|---|
| Starting compound | Lap 1–3 last-lap times and tower gaps differ: softs gain on the cars around them, hards lose. |
| Box call | At the next boundary the car drops down the tower with a `PIT` tag (immediately), the tyre age resets to 0, and the last-lap delta turns negative on the next 1–2 laps. |
| Next tyre | Lap times on the next 1–3 laps reflect the compound's pace. |
| Ignoring the cliff | The wear bar turns RED, lap-time deltas grow every lap, and rivals close in on the gaps (within 1–3 laps). |
| Pitting under SC | The rejoin position is better than the green-flag projection, as shown on the overlay and the tower at the next boundary. |

---

## 5. AI rivals

**Count: 5 rival teams, one car each.** Every rival has a fixed name, a pace offset from
params, and one strategy personality.

| Team | Driver (#) | Personality | Start tyre | Planned sequence | Margin m |
|---|---|---|---|---|---|
| Vireo Motorsport | Lena Okafor (#3) | **Aggressive** | S | S → M → S | 0 |
| Kestrel GP | Marco Delacroix (#11) | **Conservative** | M | M → H | 2 |
| Ardent Racing | Rafe Hollander (#22) | **Balanced** | S | S → H | 1 |
| Corvid Engineering | Sami Brandt (#5) | **Opportunist** | M | M → H | 0 |
| Talon Works | Ines Moreau (#18) | **Reactive** | S | S → M | 1 |

- Pace: each rival's pace offset comes from the params per-car offset (provisional key
  `car_pace_offset_s`, one value per team). On each difficulty that offset is changed by the
  difficulty key (`difficulty_rival_pace_delta_s`). The Race Engineer owns all of these numbers.
- **Grid order**: rivals start sorted by pace, fastest first. The player is inserted at the
  grid slot set by the difficulty. Start gaps follow the model spec.

### Notation
- `age`: laps on the current tyres.
- `cliff(c)`: `cliff_laps` for compound c.
- `left` = `race_laps` − the lap just completed.
- `next`: the next compound in the rival's planned sequence. Once the sequence has run out,
  `next` is the softest compound with `cliff(c) ≥ left`, or HARD if no compound has that.
- If the 2-compound rule is enforced and not yet met, `next` must differ from every compound
  used so far.

### Rules, checked in this order at each lap boundary (§2 step 4); the first match fires
1. **Never** pit if `left` = 0 or `age` < 3.
2. **Safety-car stop** (who reacts depends on difficulty, see §7). The rival pits now if all
   of these hold:
   - The SC is out for the coming lap.
   - `age` ≥ ⌈0.4 × cliff(current)⌉.
   - `left` > 5.

   It fits the softest compound with `cliff(c) ≥ left`. If none qualifies, it fits `next`.
3. **Undercut cover** (Reactive only, NORMAL and HARD). The rival pits now if both hold:
   - The car directly ahead of it or directly behind it pitted at this boundary or the previous one.
   - `age` ≥ ⌈0.5 × cliff(current)⌉.

   It fits `next`.
4. **Planned stop.** The rival pits now if both hold:
   - `age` ≥ cliff(current) − m.
   - `left` > cliff(current) − `age`, which means the tyres can't reach the finish before the cliff.

   It fits `next`.
5. **Rule stop.** This only applies if the 2-compound rule is enforced and not met. The rival
   pits at the first boundary where `left` ≤ cliff(next) or `left` = 2, whichever comes first.
6. Otherwise the rival stays out.

When a rival stops, its radio line is: "[Team] ([Driver]) pitted: [old] → [new]". Under SC
the line ends "(under SC)".

---

## 6. Events

### 6.1 Safety car
- **Trigger:** rolled once per lap boundary (§2 step 5) with probability `sc_prob_per_lap`,
  using a seeded random number generator. No trigger happens on lap 1, on the final 3 laps,
  or while an SC is already out. (If the model spec defines different windows, the model
  spec wins.)
- **Duration:** `sc_duration_laps`. SC lap pace, field bunching and the reduced
  `sc_pit_loss_s` are all as defined in the model spec.
- **Alert to the player:**
  1. **Auto-pause** and the SC overlay (§3.3), showing:
     - The reduced and normal pit loss.
     - The laps remaining.
     - The rejoin projection (shown even on HARD).
  2. Flag status turns amber and flashes.
  3. Radio: "SAFETY CAR, SAFETY CAR. Box opportunity."
- **Reaction window:** the player can box with the reduced loss at **any boundary while the
  SC is out**. That gives them `sc_duration_laps` laps. At Normal speed that is
  `sc_duration_laps` × 3.0 s of real time on top of the auto-pause, which has no time limit.
  On the last SC lap the flag reads `SAFETY CAR IN THIS LAP` and the radio says
  "SC in this lap — last chance for a cheap stop."
- **SC end:** the flag returns to green, and the radio says "Green flag. Push."

### 6.2 Rain
Out of scope for v1 (brief assumption 5). No UI is reserved for it.

### 6.3 Radio message catalogue (exact triggers)
| Trigger | Message |
|---|---|
| Laps 1, 2, 3 (coach) | the three teaching lines in §4 |
| Player tyre enters AMBER | "Engineer: [Compound] are k laps from the cliff. Think about boxing." |
| Player tyre enters RED | "Engineer: We're past the cliff — losing time every lap!" |
| Player arms a box | "Engineer: Box, box. [Compound] ready." |
| Player stop executes | "Engineer: Good stop. Out in P k on [Compound]." |
| A rival stops | per §5 |
| SC deploys / last lap / ends | per §6.1 |
| 5 laps to go | "Engineer: Five laps to go. Bring it home." |
| Overtake involving the player | "Engineer: P k! Gained on [Driver]." / "Engineer: Lost P k to [Driver]." |

---

## 7. Win/lose, scoring, difficulty

**Race end:** the race ends after lap `race_laps` and the Result screen appears automatically.
The order is by cumulative race time plus any penalty from the model spec.

**Win:** the player finishes in the **target position or better** for the chosen
difficulty. **Lose:** the player finishes below the target. Neither outcome ends the session
early. There are no DNFs.

**Score**, shown as a breakdown on Screen C:
- **Cars beaten**: +100 for each rival classified behind the player (0–5 cars).
- **Positions gained**: +50 for each place gained from the grid slot. No negative points
  for places lost.
- **Target met**: +300 if the target was met.
- **Difficulty multiplier**: ×1.0 EASY, ×1.5 NORMAL, ×2.0 HARD. Round to the nearest integer.
- **Best score**: one `localStorage` best per difficulty (key `pitwall.best.<difficulty>`).
  When it is beaten, the screen shows "NEW BEST!". Storage calls are wrapped in try/catch,
  and the game works without storage.

**Difficulty levels**, described as behaviours. The numbers they depend on are owned by the
Race Engineer.

| Behaviour | EASY | NORMAL | HARD |
|---|---|---|---|
| Target position | P3 or better | P2 or better | P1 |
| Player grid slot | P4 | P4 | P6 (last) |
| Rival pace | Rivals slower, per `difficulty_rival_pace_delta_s.easy` | As params (`.normal`) | Rivals faster (`.hard`) |
| Rivals reacting to SC (rule 2) | **None.** Rivals follow their plan only. | Opportunist and Reactive | **All five** |
| Undercut cover (rule 3) | Off | Reactive | Reactive |
| Cliff warning (`warn`) | 3 laps before the cliff | 2 laps before | 0. Only RED at the cliff, with no AMBER. |
| Rejoin projection in PIT CALL | Shown | Shown | Hidden (the SC overlay still shows it) |
| Auto-pause on SC | Yes | Yes | Yes |

---

## 8. Acceptance tests (check by hand in Chrome)

The test hooks below are static and need no backend.
- `index.html?seed=42` fixes the random number generator, so a run can be repeated.
- `index.html?sc=20` forces a safety car to deploy at the start of lap 20, in addition to
  the random rolls.

Both are read from `location.search`. Without them the game behaves normally.

1. **Setup defaults.** **Given** I open `index.html`, **when** the page loads, **then** I see
   Screen A with NORMAL and MEDIUM selected, the target "P2 or better", the grid slot "P4",
   the three tyre cards with their cliff laps, and START RACE enabled. There are no console errors.
2. **Race length.** **Given** NORMAL speed and no pauses, **when** I press START RACE, then
   GO, and time the race, **then** the Result screen appears after `race_laps` × 3.0 s
   (±5 s), which is between 2:30 and 3:30. Time spent in any SC auto-pause is excluded
   (press STAY OUT + RESUME at once).
3. **Pit stop.** **Given** I am on lap 10 with Next tyre = H, **when** I press B before the
   lap-10 bar fills, **then** BOX ARMED ✔ shows. At the lap-10 boundary my row shows a `PIT`
   tag, my tyre reads `H 0`, my Stops value is 1, and the radio says "Good stop. Out in P k on Hard".
4. **Cancel box.** **Given** a box is armed on lap 12, **when** I press CANCEL BOX before
   the bar fills, **then** no stop happens at the lap-12 boundary: Stops is unchanged and the
   tyre age keeps going up.
5. **Last-lap lock.** **Given** the lap counter shows `race_laps / race_laps`, **then**
   BOX THIS LAP is disabled and its tooltip reads "No stops on the last lap".
6. **Tyre cliff.** **Given** NORMAL and the start on SOFT, **when** I never pit, **then** the
   wear bar turns AMBER 2 laps before `cliff_laps.soft` with a radio warning, turns RED at the
   cliff, and for the next 3 laps each last-lap delta is positive and larger than the one before.
7. **Safety car alert.** **Given** `?seed=42&sc=20`, **when** lap 20 begins, **then** the game
   auto-pauses with the SC overlay showing both pit-loss values, the flag reads
   `■ SAFETY CAR — n laps left`, and the radio reads "SAFETY CAR, SAFETY CAR".
8. **Cheap stop under SC.** **Given** test 7's state, **when** I press BOX + RESUME, **then** at
   the boundary my lost time (the jump in my gap to the leader, minus that lap's pace difference)
   matches `sc_pit_loss_s` rather than `pit_loss_s`, and the Result line says
   "stop under safety car on lap 20 saved ~…s".
9. **Rivals react to SC.** **Given** HARD with `?seed=42&sc=20`, **when** the SC deploys,
   **then** within 1 boundary every rival with `age` ≥ 0.4 × its compound's cliff gets a
   `PIT` tag and a radio line ending "(under SC)". On EASY with the same URL, no rival pits
   at that boundary unless its planned stop (rule 4) is due.
10. **End of race and scoring.** **Given** the final lap completes, **then** Screen C shows
    6 classified cars sorted by total time, a TARGET MET or TARGET MISSED banner that matches
    the difficulty's target, and a score breakdown whose arithmetic matches §7.
11. **Best score persists.** **Given** I finish with a score higher than the stored best,
    **when** I press CHANGE SETUP, **then** Screen A shows the new best for that difficulty,
    and the new best is still shown after a page reload.
12. **Same seed, same race.** **Given** `?seed=42`, **when** I run two races with identical
    inputs (the same tyre and box laps), **then** both classifications and total times are identical.

# Pit Wall — Game Design Doc (v4: broadcast race screen + audio, revision 2)

**Author:** Game Designer
**Task:** `tasks/in-progress/18-game-designer-revise-broadcast-v2.md` (revises v3 from task 14)

**Fixed: #1 (review 15).** References to `output/race-engineer/track-mapping.md` now use its exact
names: `pitEntryFraction`, `pitExitFraction`, `p_i`, `interval_s`, `gap_s`, `fastestLap_s`,
`fastestSlot`, `sc_in_this_lap`, and the pit-lane `r` / `delay_s` / `P_s` relationship. The affected
sections are §3.5, §3.6, §3.7, §3.8, §10, §12 and Appendix B. Nothing else changed from v3.

**Inputs added in v4:** `reviews/15-review-game-designer-v1.md`; `output/race-engineer/track-mapping.md`
(approved in `reviews/15-review-race-engineer-v1.md`); `output/game-designer/design-doc-v3.md` (not modified).

*(The v3 header follows. Its note that track-mapping.md did not exist yet applied when v3 was written.)*

**Inputs:**
- `tasks/00b-brief-broadcast-upgrade.md` (brief #2; assumptions 3–6)
- `output/game-designer/design-doc-v2.md` (approved design; this file copies it verbatim
  outside the `[v3]` sections; v2 is not modified)
- `output/developer/index.html`, `output/developer/game.js` (read only: current race screen,
  element ids and keyboard shortcuts Space/N/F/B/1/2/3)
- `output/race-engineer/track-mapping.md`: **did not exist yet when this was written** (task
  13 is running in parallel). This doc refers to it by file and topic only and names none of
  its keys (see Appendix B).

**[v3] Scope statement.** v2's rules, sim speeds, decisions, rivals, events, scoring,
difficulty and acceptance tests (§2, §4–§8, Appendix A) are **unchanged**. The race outcome
for a given seed and set of inputs must be identical to build `ab33796`. Everything new is
presentation: it reads sim output and never writes to it, and its randomness uses
`Math.random`, never the sim's seeded generator.

**[v3] What changed**

| Section | Change |
|---|---|
| §3.1 | Added a Sound row (sound and voice settings) |
| §3.2 | The race view is rewritten as a broadcast layout with a track map |
| §3.5 | New: track map geometry (Port Aurelia circuit, pit lane) |
| §3.6 | New: markers, team colours, contrast table |
| §3.7 | New: broadcast timing tower |
| §3.8 | New: event pop-ups |
| §3.9 | New: radio card and radio line list |
| §9 | New: audio |
| §10 | New: motion and reduced motion |
| §11 | New: originality checks |
| §12 | New: broadcast acceptance tests B1–B12 (v2's §8 tests still apply unchanged) |
| Appendix B | New: interface with `track-mapping.md` |

**[v3] Assumptions**
- A1. The map, tower, pop-ups and radio card take every time value from the sim or from
  `track-mapping.md`. This doc contains no physics numbers. It cites the existing
  `params-v2.json` keys `pit_loss_s` and `sc_pit_loss_s` only as displayed values.
- A2. The design constants owned here are display values, not params. They are: circuit
  points, pit-lane points and fractions, colours, durations, sizes and the battle threshold of
  1.0 s, which the boss fixed. The Developer puts them in `game.js` (or a display module)
  under names of the Developer's choice. They never go into `params.json`.
- A3. Desktop Chrome is the target, as in v2. Speech voices differ by OS. The design works
  with zero voices (§9.5).

---

*(The v2 header follows unchanged, for traceability.)*

## v2 header (unchanged)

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

**[v3] Addition to Screen A: Sound row.** A row is placed directly above the footer
(START RACE):
`Sound: [♪ SOUND ON] [VOICE ON] — audio starts after your first click.`

The buttons are the same toggles as on the race top bar. They have the same defaults (§9.4)
and save to the same storage. If no voice is available, the voice button reads `[VOICE N/A]`
(§9.5). The rest of Screen A is unchanged from v2.

### 3.2 Screen B — Race view (broadcast layout) [v3]

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ LAP 23 / 50 [████████░░░░ lap progress]  ● GREEN FLAG     [❚❚ PAUSE] [▶ NORMAL] [▶▶ FAST]              │
│                                                     [♪ SOUND ON] [VOICE ON]                [ABANDON ✕] │
├──────────────────────────────────┬─────────────────────────────────────────────┬─────────────────────────┤
│ TIMING TOWER   [ INT | GAP ] (G) │ TRACK MAP — PORT AURELIA                    │ YOUR CAR — #7 T. Varga  │
│ ▲1  1 ▌OKA Okafor   (M) 4  1 LEAD│      ┌────────────────────────────┐ POP-UP │ Position P3 (grid P4,+1)│
│     2 ▌DEL Delacroix(M)23  0 +2.1│      │ BATTLE FOR P3              │  SLOT  │ Tyre (M) Medium age 22  │
│ ▲1  3 ▌VAR Varga ►  (M)22  0 +2.7│      │ HOL vs VAR · 0.6 s         │◄slides │ Wear [██████████░░] AMBER│
│ ▼1  4 ▌HOL Hollander(H) 9  1 +1.2│      └────────────────────────────┘        │      "Cliff in 3 laps"  │
│     5 ▌BRA Brandt   (M)23  0 +5.3│            T5 ___                          │ Last lap 1:32.418(+0.21)│
│     6 ▌MOR Moreau   (S) 7  1 +3.6│      T10 _/    \__ T4                      │ Fuel 62.6 kg            │
│        FL badge ★ next to holder │     /  T8 /\_/     \                       │ Gap ahead 2.7 behind 1.2│
│  (▌ = team-colour stripe;        │  T11\  T9      T6/  T3                     │ Stops 0  Used: M        │
│   (M) = round tyre icon;         │      \__ T12       \_  T2                  │ ⚠ 2-compound rule ...   │
│   ► + violet row = you)          │   T13 |   ●DEL ◎VAR    \ T1                ├─────────────────────────┤
│                                  │  T14  \_S/F____●OKA_____/ ← main straight  │ PIT CALL                │
│                                  │      `-- - PIT - - - - -´  (dashed lane)   │ Next tyre [S][M][•H]    │
│                                  │   [SC] marker shown only on SC laps        │ If you box now: ~P5     │
│                                  │                                            │ [   BOX THIS LAP   ]    │
├──────────────────────────────────┴─────────────────────────────────────────────┴─────────────────────────┤
│ RADIO  ENGINEER  ▂▅█▃▆▂▇▄▂▅▃▆  ● LIVE        "Box, box. Hard ready."                              L23  │
│   transcript (newest first, last 5):  L23 ENGINEER Box, box. Hard ready. · L22 RACE INFO Vireo ...     │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```
(The values shown are illustrative layout only. Real values come from the sim. The map
sketch is schematic; the geometry is defined in §3.5.)

**Layout.** The screen is a three-column grid at a width of 1280 px or more:
- the tower is 360 px wide
- the map fills the remaining space, with a minimum of 480 px
- Your car / Pit call is 300 px wide

Below 1100 px the columns stack in this order: map, tower, your car / pit call. That is a
nice-to-have, as in v2. The radio card spans the full width at the bottom.

**Kept from v2 §3.2, with the same behaviour and DOM ids where they exist:**
- lap counter and lap progress bar
- flag status (§10 covers flashing)
- PAUSE / NORMAL / FAST buttons and the Space/N/F shortcuts
- ABANDON
- the whole *Your car* panel
- the whole *Pit call* box, with B and 1/2/3
- the rejoin projection rule
- the wear-bar colour rule and the `warn` values

The SC overlay and the lights-out overlay are unchanged (§3.3).

**New on this screen:**
- **[♪ SOUND ON] / [♪ MUTED]**: toggles all audio (§9.4). Shortcut **M**.
- **[VOICE ON] / [VOICE OFF]**: toggles speech only (§9.4). Shortcut **V**. If no voice is
  available it reads **[VOICE N/A]**, is disabled, and has the tooltip "No speech voice in this
  browser".
- **Track map**: §3.5 and §3.6.
- **Timing tower**: replaces the v2 tower table (§3.7). The **[ INT | GAP ]** toggle has the
  shortcut **G**.
- **Pop-up slot**: §3.8.
- **Radio card**: replaces the v2 radio list (§3.9).
- **Keyboard shortcuts:** the new keys M, V and G do not clash with the v2 keys Space, N, F,
  B and 1/2/3. All shortcuts are ignored while focus is in a form field.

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

### 3.5 Track map: Port Aurelia circuit geometry [v3]

**Coordinate system.** Points are normalised `(x, y)` in [0, 1] on a **square** grid, with x
to the right and y **down** (SVG convention). The map is drawn as an SVG with
`viewBox="0 100 1000 880"`, where a point is drawn at (1000·x, 1000·y). The scale is equal on
both axes, so distances are not distorted. The SVG scales to fit the map column and keeps its
aspect ratio (`preserveAspectRatio="xMidYMid meet"`).

**Circuit.** The circuit is a closed polyline P0 → P1 → … → P21 → P0 with straight segments.
It is drawn with `stroke-linejoin: round` and `stroke-linecap: round`, so the corners appear
rounded. The direction of travel is P0 → P1 (rightward along the main straight), which makes the
loop run anticlockwise on screen.

**Lap fraction.** The lap fraction of any point on the circuit is its arc length from P0 along
the polyline, divided by the total length. Arc length is measured in normalised units; the
total is 3.0892. Fraction 0 is the start/finish line at P0. `track-mapping.md` supplies each
car's lap progress `p_i` (Appendix B). The map converts `p_i` to (x, y) by walking that fraction of
the arc length along this polyline.

| Pt | x | y | Lap fraction | Note |
|---|---|---|---|---|
| P0 | 0.30 | 0.85 | 0.0000 | **Start/finish line**; pit box alongside (Q2) |
| P1 | 0.78 | 0.85 | 0.1554 | End of main straight (the "Quay Straight") |
| P2 | 0.88 | 0.80 | 0.1916 | T1 |
| P3 | 0.90 | 0.68 | 0.2309 | T2 |
| P4 | 0.82 | 0.60 | 0.2676 | T3 |
| P5 | 0.86 | 0.48 | 0.3085 | kink (not counted) |
| P6 | 0.92 | 0.36 | 0.3519 | T4 |
| P7 | 0.90 | 0.22 | 0.3977 | T5 entry |
| P8 | 0.80 | 0.15 | 0.4372 | **T5 "Harbour Hairpin"** apex |
| P9 | 0.68 | 0.20 | 0.4793 | T5 exit |
| P10 | 0.60 | 0.32 | 0.5260 | T6 |
| P11 | 0.50 | 0.36 | 0.5609 | T7 |
| P12 | 0.42 | 0.28 | 0.5975 | T8 ("Lighthouse Esses", T7–T9) |
| P13 | 0.34 | 0.32 | 0.6264 | T9 |
| P14 | 0.22 | 0.22 | 0.6770 | T10 entry |
| P15 | 0.10 | 0.24 | 0.7164 | T10 |
| P16 | 0.06 | 0.36 | 0.7573 | T11 entry |
| P17 | 0.10 | 0.50 | 0.8045 | T11 |
| P18 | 0.20 | 0.56 | 0.8422 | T12 |
| P19 | 0.16 | 0.70 | 0.8893 | kink (not counted) |
| P20 | 0.10 | 0.80 | 0.9271 | T13 |
| P21 | 0.16 | 0.86 | 0.9546 | T14 (final corner onto the main straight) |

**Corners: 14 (T1–T14).** A corner is counted where the heading changes by 30° or more, or
where adjacent vertices form one corner. The sequence of turn directions is:

**L L R L L R R L R L L R L L**

where L = left and R = right as seen by the driver. The **T** labels are drawn in the muted
text colour (§3.6) at a 16-unit font size, 30 units outside the track, at the listed vertices.
Labelling the corners is optional. If it is done, every one of T1–T14 is labelled.

**Pit lane.** A separate polyline Q0 → Q4, drawn outside the loop, below the main straight:

| Pt | x | y | Lap fraction (on the circuit) | Pit-lane fraction | Note |
|---|---|---|---|---|---|
| Q0 | 0.12 | 0.82 | **0.9363** (`pitEntryFraction`) | 0.0000 | **Pit entry**: lies on segment P20→P21 |
| Q1 | 0.15 | 0.91 | — | — | |
| Q2 | 0.30 | 0.93 | — | 0.4086 | **Pit box** (level with the S/F line) |
| Q3 | 0.55 | 0.93 | — | — | |
| Q4 | 0.62 | 0.85 | **0.1036** (`pitExitFraction`) | 1.0000 | **Pit exit**: lies on segment P0→P1 |

- **Pit-lane fractions** (the mapping's lane progress `r` ∈ [0,1]) use arc length along Q0→Q4, which is 0.6025 normalised units long.
- **Track length between the same points:** on the circuit, Q0 → P0 → Q4 is 0.5169 units.
- **Wrap past S/F:** the pit lane spans the start/finish line. A car leaves the circuit at lap
  fraction 0.9363 and rejoins at 0.1036 of the next lap.
- **Timing:** how a car's time is spread along the pit lane, and therefore where its dot is on
  Q0→Q4 at a given moment, is defined in `track-mapping.md` (its pit-lane section: at lane
  progress `r` the display delay is `delay_s = r * P_s`). This doc
  only supplies the geometry.

**Other drawn elements** (sizes are in viewBox units):

| Element | Drawing |
|---|---|
| Track | 14 units wide, colour `#66738C` |
| Pit lane | 6 units wide, dashed 14/10, colour `#5F6B80` |
| Start/finish line | 4-unit white (`#F1F4F8`) bar across the track at P0, with the label "S/F" in muted text |
| Pit box | small "PIT" label at Q2 |
| Map background | `#10161E` |

**Real-circuit check (originality).** The layout was built from scratch, point by point, for
this game.
- **What was checked:** I compared the turn-direction sequence above, the corner count (14),
  the relative length of the main straight (15.5 % of the lap, ending in a two-part left), the
  hairpin at the far end and the R-L-R esses. I compared them against every circuit layout I
  know from recent and historic top-level calendars, as drawn and also mirrored and rotated.
- **Result:** none has this sequence of features.
- **Limitation:** this was a comparison against memory, not a pixel overlay against
  real maps. The Steward may repeat the check.

### 3.6 Markers, team colours and contrast [v3]

**Team colours.** All six are fictional. Each car's 3-letter code is used on the map and in the tower.

| Slot | Team | Code | Colour | Name |
|---|---|---|---|---|
| 0 | Halcyon Racing (player) | VAR | `#8B5CF6` | violet |
| 1 | Vireo Motorsport | OKA | `#E0B12E` | gold |
| 2 | Kestrel GP | DEL | `#8A9A2B` | olive |
| 3 | Ardent Racing | HOL | `#D46BD8` | orchid |
| 4 | Corvid Engineering | BRA | `#A8774E` | bronze-brown |
| 5 | Talon Works | MOR | `#E3D5B8` | sand |

**How copying real liveries was avoided.**
1. I listed the signature hues of current and recent top-level team liveries: pure red,
   papaya orange, teal/turquoise, cyan/light blue, royal and navy blue, racing green, neon
   green, pink, burgundy, and silver/white/black.
2. Every colour here was picked from the **hue gaps** between those (gold/olive 45–75°,
   violet/orchid 260–300°), or as a **low-saturation earth tone** (bronze-brown, sand) that no
   team uses as its main colour.
3. Each team uses one flat colour with **no secondary livery colour, pattern or logo**, so no
   real two-tone livery can be reproduced.
4. The codes and team names are the fictional ones from v2.

**Car dots.**
- **Rivals:**
  - A circle of radius 11 in the team colour, with a 2-unit outline in the map background
    colour `#10161E` so that touching dots stay separable.
  - A text label with the 3-letter code, size 18, colour `#F1F4F8`, placed 16 units up and
    right of the dot.
  - **Overlapping labels:** if two dots are less than 30 units apart, only the label of the car
    ahead in race order is shown. The player's label is always shown.
- **Player (highlight style):**
  - A circle of radius 15 in `#8B5CF6`, with a 3-unit white ring (`#F1F4F8`).
  - A halo ring of radius 26, 2-unit stroke in `#8B5CF6` at 50 % opacity, that pulses (§10).
  - The label `VAR ►` is bold.
  - The player's dot is drawn last, so it sits on top of other dots.
  - In the tower, the player's row has the background `#2B2147` and a ► after the name.
- **Pitting car:** while a car's dot is on the pit lane, its label reads `CODE PIT`.
- **Tooltip:** every dot has an SVG `<title>` reading `CODE · P k · lap fraction 0.xxx`, which
  is `p_i` from `track-mapping.md` to 3 decimals. QA uses it (test B1).
- **Safety-car marker:**
  - A rounded rectangle 44 × 26 (corner radius 6) in amber `#FFB020`, with the text "SC" in
    bold 16 in `#111111`.
  - It is drawn above all dots.
  - It is shown only while `track-mapping.md`'s safety-car section says the SC is on track.
    Its position comes from that section: this doc defines only how the marker looks.

**Contrast.** Text pairs must reach 4.5:1 (WCAG AA). Non-text marks must reach 3:1 (WCAG
1.4.11). The ratios were computed with the WCAG 2 relative-luminance formula.

| Use | Foreground | Background | Ratio |
|---|---|---|---|
| Body text on page | `#F1F4F8` | `#0B0F14` | 17.42 |
| Text on panels / tower | `#F1F4F8` | `#141A22` | 15.86 |
| Muted text on panels | `#A9B3C1` | `#141A22` | 8.25 |
| Muted text on page | `#A9B3C1` | `#0B0F14` | 9.07 |
| Player row text | `#F1F4F8` | `#2B2147` | 13.49 |
| Player row muted text | `#C9CFDA` | `#2B2147` | 9.51 |
| Tyre icon **S** letter | `#0B0F14` | `#E5484D` | 4.91 |
| Tyre icon **M** letter | `#0B0F14` | `#FFD23F` | 13.31 |
| Tyre icon **H** letter | `#0B0F14` | `#F1F4F8` | 17.42 |
| `PIT` tag | `#0B0F14` | `#FFD23F` | 13.31 |
| SC marker / SC pop-up text | `#111111` | `#FFB020` | 10.33 |
| ▲ gained arrow | `#3FCF6E` | `#141A22` | 8.63 |
| ▼ lost arrow | `#FF7A7A` | `#141A22` | 6.93 |
| ENGINEER label | `#FFB020` | `#141A22` | 9.56 |
| DRIVER label | `#B9A2FF` | `#141A22` | 8.06 |
| RACE INFO label | `#A9B3C1` | `#141A22` | 8.25 |
| Pop-up text | `#F1F4F8` | `#1C2430` | 14.16 |
| Pop-up secondary text | `#A9B3C1` | `#1C2430` | 7.37 |
| Green flag text | `#3FCF6E` | `#0B0F14` | 9.48 |
| SC flag text | `#FFB020` | `#0B0F14` | 10.51 |
| Map dot labels | `#F1F4F8` | `#10161E` | 16.47 |
| Buttons | `#F1F4F8` | `#263142` | 11.89 |
| Active toggle segment | `#0B0F14` | `#F1F4F8` | 17.42 |
| *Non-text:* dots on map: VAR / OKA / DEL / HOL / BRA / MOR | team colour | `#10161E` | 4.29 / 9.08 / 5.83 / 5.97 / 4.68 / 12.53 |
| *Non-text:* track line / pit lane | `#66738C` / `#5F6B80` | `#10161E` | 3.80 / 3.38 |
| *Non-text:* team stripes on tower | team colour | `#141A22` | 4.13 / 8.74 / 5.61 / 5.74 / 4.51 / 12.06 |
| *Non-text:* player white ring on violet | `#F1F4F8` | `#8B5CF6` | 3.84 |

Team colour is never the only cue. Every dot and every tower row also carries the 3-letter
code, and every tyre icon carries its letter.

### 3.7 Timing tower (broadcast) [v3]

There are 6 rows sorted by race order, as in v2. The columns, left to right:

| Column | Content |
|---|---|
| Δ | Position-change arrow (rule below) |
| P | Position |
| Stripe | 6 px wide, full-height bar in the team colour (§3.6) |
| Driver | `CODE Surname`, for example `OKA Okafor`. The player's row adds ► and the violet background. |
| Tyre | **Round icon**: an 18 px circle filled with the compound colour (S `#E5484D`, M `#FFD23F`, H `#F1F4F8`) with the letter **S/M/H** in bold `#0B0F14` in the centre, followed by the tyre age as in v2. Letter + colour, so colour is not the only cue. |
| Stops | Number of stops, as in v2 |
| INT / GAP | Depends on the toggle (below) |
| Tags | `PIT` tag (v2 rule). **★ FL** badge (in `#F1F4F8`) on the current holder of the race fastest lap, as given by `track-mapping.md`'s `fastestSlot` (time `fastestLap_s`). `RULE` is not shown live; it only appears on the result screen, as in v2. |

**Interval / gap toggle.**
- **Control:** a two-segment toggle `[ INT | GAP ]` in the tower header. The active segment
  uses the "active toggle" colours. Clicking a segment selects it. The **G** key flips between
  them.
- **Default:** **INT**, at the start of every race. The choice is not saved between page loads.
- **INT:** each car's interval to the car directly ahead, formatted `+s.s`. Above 60 s it reads
  `+m:ss.s`. The leader shows `LEAD`.
- **GAP:** the gap to the leader, formatted the same way. The leader shows `LEAD`.
- **Values:** INT shows `interval_s` and GAP shows `gap_s`, both from `track-mapping.md`'s
  derived-signals section. If that section says a car is a lap or more down, the cell reads
  `+1 LAP` (or `+n LAPS`).
- **Header:** the column header text reads `INT` or `GAP` to match the toggle.

**Position-change arrows.**
- **Compared with what:** at each lap boundary N, a car's position after lap N is compared with
  its position after lap N−1. After lap 1 the comparison is with its grid position.
- **Shown:**
  - `▲k` in `#3FCF6E` if the car gained k places.
  - `▼k` in `#FF7A7A` if it lost k places.
  - Nothing if its position is unchanged.
- **How long:** for **3 lap boundaries**. The arrow set at boundary N stays visible until
  boundary N+3, unless a newer change replaces it first. The new arrow then starts its own
  3-boundary window.
- **Kept from v2:** the 1 s green/red row highlight on a position change (§10 covers its
  reduced-motion form).

### 3.8 Event pop-ups [v3]

**Slot.** There is one pop-up slot in the top-right corner of the map panel. It is 340 px
wide, with the background `#1C2430` and a 6 px left accent stripe. The first line is bold
`#F1F4F8` and the second line is `#A9B3C1`.
- **Motion:** the pop-up slides in from the right in 250 ms and slides out to the right in
  200 ms (§10 covers reduced motion).
- **Timing:** durations below are real seconds at **Normal** speed. At **Fast** speed they are
  multiplied by 0.8. **Pause** freezes the pop-up timer. On ABANDON or at the result screen the
  slot and the queue are cleared.
- **Gating:** no pop-up is shown while the lights-out or SC overlay is open. Pop-ups queued
  during an overlay wait until it closes.

| # | Event | Trigger (checked at each lap boundary, after v2 §2 step 6) | Text template (line 1 / line 2) | Accent | Duration | Priority (1 = highest) |
|---|---|---|---|---|---|---|
| E1a | **Safety car deployed** | An SC period begins on the coming lap (v2 §6.1). The pop-up shows when the SC overlay closes. | `SAFETY CAR DEPLOYED` / `Pit loss {sc_pit_loss_s} s this lap` (background `#FFB020`, text `#111111` for both lines) | — | 4.0 s | 1 |
| E1b | **Safety car in this lap** | The coming lap is the last SC lap, when `sc_in_this_lap` (from `track-mapping.md`'s derived-signals section) is true | `SAFETY CAR IN THIS LAP` / `Last chance for a cheap stop` (same amber style) | — | 3.0 s | 1 |
| E2 | **Pit stop** | A car's in-lap has just been completed (a `PIT` tag appears) | `PIT STOP · {CODE}` / `{Old} → {New} · {loss} s` where `{loss}` is the pit loss the sim charged on that in-lap: the `pit_loss_s` value, or the `sc_pit_loss_s` value with ` (SC)` added. Shown to 1 decimal. | team colour | 3.0 s | 2 if it is the player, 3 if it is a rival |
| E3 | **Battle** | Green-flag lap only. Neither car has a `PIT` tag this boundary. The car in P k+1 has `interval_s` **≤ 1.0 s** to the car in P k (from `track-mapping.md`). Repeat rule below. | `BATTLE FOR P{k}` / `{CODE ahead} vs {CODE behind} · {interval} s` | ahead car's colour (top half) / behind car's colour (bottom half) | 2.5 s | 4 if it involves the player, 6 otherwise |
| E4 | **Fastest lap** | A car sets a new race fastest lap, so that `fastestLap_s` from `track-mapping.md` drops and `fastestSlot` names that car. It must be strictly faster. Fastest laps on laps 1 and 2 are tracked (and the ★ FL badge moves) but get **no pop-up**. | `FASTEST LAP · {CODE}` / `{m:ss.sss}` | `#F1F4F8` | 2.5 s | 5 |

**Merging and queueing when several events fire at one boundary:**
1. **Merge rival pit stops.** All E2 events for rivals at one boundary merge into one pop-up:
   line 1 is `PIT STOPS`, line 2 is up to 3 entries like `OKA 23.0 s · HOL 23.0 s`, plus `+n`
   if there are more. The player's E2 is always its own pop-up.
2. **One battle per boundary.** If several pairs qualify, the one involving the player is
   shown. If none involves the player, the pair at the highest position (lowest k) is shown.
   The others are dropped. They do not trigger the repeat rule.
3. **One fastest lap per boundary.** If several cars beat the record at the same boundary, only
   the fastest lap is shown.
4. **Queue order.** New pop-ups join a queue sorted by priority and then by arrival order. The
   queue holds at most **3** waiting items. When a 4th arrives, the lowest-priority waiting item
   is dropped; on a tie, the oldest one goes.
5. **Stale items.** At each new boundary, any waiting E3 or E4 from an earlier boundary is
   dropped. Waiting E1 and E2 items stay.
6. **Pre-emption.** If an E1 arrives while a lower-priority pop-up is showing, the showing
   pop-up leaves at once (slide-out only) and the E1 shows next. No other event pre-empts.
7. **No SC overlap.** E1a and E1b can never both be waiting, because the SC duration is
   2 laps or more. If they ever were, only the newer one would be kept.

**Battle repeat rule.**
- A battle is identified by the **unordered pair** of cars.
- Once a pair's pop-up has been shown, that pair is not shown again until **both** of these hold:
  - (a) at least **5 lap boundaries** have passed since it was shown, and
  - (b) the pair's interval has been **above 1.0 s at 3 consecutive boundaries** since it was
    shown, or the two cars have swapped order since it was shown.
- So a pair running nose to tail for 20 laps produces one pop-up, not 20.

### 3.9 Radio card [v3]

The radio card replaces the v2 radio list and spans the full width at the bottom of Screen B.

```
┌ RADIO ───────────────────────────────────────────────────────────────────────────┐
│ [ENGINEER]  ▂▅█▃▆▂▇▄▂▅▃▆   ● LIVE     Box, box. Hard ready.                 L23 │
│ ─ transcript (newest first, last 5) ─────────────────────────────────────────── │
│  L23  DRIVER     Copy.                                                          │
│  L23  ENGINEER   Box, box. Hard ready.                                          │
│  L22  RACE INFO  Vireo (Okafor) pitted: Soft → Medium.                          │
└──────────────────────────────────────────────────────────────────────────────────┘
```

**Speaker label.** Each message has one of three speakers:
- **ENGINEER**, in `#FFB020`.
- **DRIVER**, in `#B9A2FF`.
- **RACE INFO**, in `#A9B3C1`. These are lines that are not team radio: rival pit lines from
  v2 §5. They go into the transcript only and are never spoken or animated.

The text label is always shown, so the speaker is not identified by colour alone.

**Transcript text.**
- The v2 §6.3 message wording is **unchanged**. The display strips the `Engineer: ` prefix and
  shows it as the ENGINEER label instead.
- v2 lines that have no prefix (the SC lines, "Green flag. Push.") are ENGINEER.
- The DRIVER lines added in v3 are listed below.
- The transcript shows the last 5 lines, newest first, as in v2.

**Headline.**
- While a radio call is in progress (§9.3), the headline shows that call's transcript line and
  its speaker.
- Otherwise the headline shows the most recent ENGINEER or DRIVER line, with the wave bar idle.

**Sound-wave bar.** 12 vertical bars, each 4 px wide with 3 px gaps, 24 px tall at most.
- **While speaking:** for the whole duration of a radio call, with or without audio:
  - The bars are in the speaker's colour.
  - Each bar's height is redrawn every 90 ms to a random 20–100 % of the maximum, using
    `Math.random`.
  - `● LIVE` is shown in the speaker's colour.
- **While idle:** all bars are 2 px high in `#A9B3C1` and `● LIVE` is hidden.
- **Reduced motion:** see §10.

**Radio lines (complete list).** "Voice" means the line is spoken (§9). "Text" means it goes
into the transcript and headline only, with no call.

| # | Trigger (v2 reference) | Speaker | Transcript line (v2 wording unless marked new) | Spoken text | Mode | Call priority |
|---|---|---|---|---|---|---|
| R1 | Laps 1–3 coach lines (§4) | ENGINEER | the three coach lines | — | Text | — |
| R2 | Player arms a box (D3) | ENGINEER, then DRIVER | "Box, box. [Compound] ready." + **new** DRIVER "Copy." | "Box, box. Box this lap." … "Copy." | Voice (paired call) | 2 |
| R3 | SC deploys (§6.1) | ENGINEER, then DRIVER | "SAFETY CAR, SAFETY CAR. Box opportunity." + **new** DRIVER "Copy." | "Safety car, safety car." … "Copy." | Voice (paired call) | 1 |
| R4 | Last SC lap begins (§6.1) | ENGINEER | "SC in this lap — last chance for a cheap stop." | "Safety car in this lap." | Voice | 1 |
| R5 | SC ends (§6.1) | ENGINEER | "Green flag. Push." | "Green flag. Push." | Voice | 4 |
| R6 | **Tyre warning:** player tyre enters AMBER (§3.2) | ENGINEER | "[Compound] are k laps from the cliff. Think about boxing." | "Tyres are going off. Cliff in k laps." | Voice | 4 |
| R7 | **Tyre warning:** player tyre enters RED (§3.2) | ENGINEER, then DRIVER | "We're past the cliff — losing time every lap!" + **new** DRIVER "Tyres are gone." | "Past the cliff. We're losing time." … "Tyres are gone." | Voice (paired call) | 3 |
| R8 | Player stop completes (§6.3) | ENGINEER | "Good stop. Out in P k on [Compound]." | "Good stop. P k." | Voice | 4 |
| R9 | 10 laps to go, rule not met (§6.3) | ENGINEER | "We still need a second compound — we have to stop." | — | Text | — |
| R10 | 2 laps to go, rule not met (§6.3) | ENGINEER | "LAST CHANCE — box this lap or we're classified last." | "Last chance. Box this lap." | Voice | 2 |
| R11 | 5 laps to go (§6.3) | ENGINEER | "Five laps to go. Bring it home." | — | Text | — |
| R12 | Player position changes (§6.3) | ENGINEER | "P k! Gained on [Driver]." / "Lost P k to [Driver]." | — | Text | — |
| R13 | A rival stops (§5) | RACE INFO | "[Team] ([Driver]) pitted: [old] → [new]" (+ " (under SC)") | — | Text | — |

The 4 lines the brief names are R2 ("Box, box. Box this lap."), R3 ("Safety car, safety
car."), "Copy." in R2 and R3, and the tyre warnings R6 and R7.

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

## 9. Audio [v3]

All sound is synthesized with the Web Audio API (`AudioContext`, `OscillatorNode`,
`AudioBufferSourceNode`, `BiquadFilterNode`, `GainNode`) plus `speechSynthesis`. There are
**no audio files**. Every node connects to one **master gain** (0.8), which connects to
`destination`.

**Noise source.** At unlock (§9.1), one 1 s mono `AudioBuffer` is filled once with white
noise using `Math.random() * 2 − 1`. It is played through `AudioBufferSourceNode`s, looping
where a sound needs it. The sim's seeded generator is never used for audio.

**Envelopes.** Every sound has a gain envelope: a 5 ms linear attack from 0 to peak, then a
10 ms linear release to 0 at the end. This prevents clicks.

### 9.1 First-click gating
- Before the page receives its first trusted `pointerdown` or `keydown` event anywhere, the
  audio layer is **locked**:
  - No `AudioContext` is created.
  - `speechSynthesis.speak` is never called.
  - Every sound or call requested while locked is **discarded**, not queued.
- The first such event **unlocks** audio. Inside that event handler:
  - The `AudioContext` is created and `resume()` is called on it.
  - The noise buffer is built.
  - `speechSynthesis.getVoices()` is called to start loading voices.
- In practice the first click is usually START RACE.
- For QA, the audio layer exposes the read-only `window.PitWallAudio.state`. It reads
  `"locked"` before the unlock, then the AudioContext's state (`"running"` or `"suspended"`).

### 9.2 Sound effects

| Sound | When | Recipe |
|---|---|---|
| **Radio beep (open)** | Start of every radio call | Sine `OscillatorNode` at 1400 Hz, 70 ms, peak gain 0.25 |
| **Radio beep (close)** | End of every radio call (also when a call is cut short) | Sine at 1000 Hz, 60 ms, peak gain 0.25 |
| **Static burst** | After the open beep (180 ms) and before the close beep (150 ms) | Noise → `BiquadFilterNode` bandpass at 1800 Hz, Q 0.8 → gain 0.12 |
| **Static bed** | Under the speech, for the whole utterance | The same noise and bandpass, looping, at gain 0.03. Stopped on the utterance's `onend` or `onerror`, or when the call is cut short. |
| **Lights out** | When the player presses GO (lights-out overlay) | 5 square-wave blips at 660 Hz, 100 ms each, starting every 200 ms (gain 0.15). Then 150 ms of silence, then a 300 ms "launch" whoosh: noise through a lowpass whose cutoff ramps exponentially from 400 Hz to 2000 Hz, peak gain 0.2. **The sim is not delayed.** The lap-1 tick starts at GO, exactly as in v2. The sound plays over it. |
| **Pit stop** | The player's in-lap completes (their `PIT` tag appears). Not played for rivals. | "Wheel guns": 4 bursts of noise through a highpass at 3000 Hz, 40 ms each, starting every 60 ms (gain 0.2). Then a 400 ms sawtooth that ramps linearly from 110 Hz to 220 Hz through a lowpass at 900 Hz (gain 0.08), for the car pulling away. |

### 9.3 One radio call, step by step

A **radio call** is the sequence for one Voice line from §3.9. A paired call (R2, R3, R7)
contains two utterances.
1. **Open beep**: 70 ms.
2. **Static burst**: 180 ms.
3. **Speech**:
   - A `SpeechSynthesisUtterance` with the spoken text, `rate` 1.1, `volume` 1.
   - ENGINEER uses the engineer voice with `pitch` 1.0. DRIVER uses the driver voice with
     `pitch` 0.85 (see §9.5 for voice choice).
   - The static bed plays underneath.
   - Speech cannot be routed through Web Audio (brief assumption 3), so it is not filtered.
   - **Paired call:** after the first utterance ends, play 120 ms of static burst, then the
     second utterance, also with the bed underneath.
4. **Static burst**: 150 ms.
5. **Close beep**: 60 ms.

The wave bar animates and the headline shows the call from step 1 to step 5 (§3.9).
- **Silent call:** if voice is OFF or unavailable, step 3 is replaced by a **silent hold**. Its
  length is 0.06 s × the number of characters in the transcript line, clamped to 1.2–4.0 s. For
  a paired call it is computed per line, with a 120 ms static burst between the two holds. Beeps
  and static still play unless muted.
- **Muted:** if sound is MUTED, the call runs on the same timeline (with the silent hold) but
  produces no audio. The card still animates.
- **Speech stalls:** if `onend` has not fired 8 s after an utterance started, the audio layer
  calls `speechSynthesis.cancel()` and continues with step 4.

### 9.4 Mute and voice settings

| Setting | Values (default **bold**) | Where it is shown | Effect |
|---|---|---|---|
| Sound | **ON** / MUTED | Race top bar `[♪ SOUND ON]`/`[♪ MUTED]` (key **M**), and the Screen A Sound row (§3.1 addition) | MUTED immediately calls `speechSynthesis.cancel()`, stops every playing node, and sets the master gain to 0. Calls keep running silently. |
| Voice | **ON** / OFF | Race top bar `[VOICE ON]`/`[VOICE OFF]` (key **V**), and the Screen A Sound row | OFF stops any current utterance (`cancel()`, moving on to step 4) and makes later calls silent calls. Beeps, static, lights-out and pit-stop sounds keep playing. |

- **Saved settings:** both are saved in `localStorage` under `pitwall.sound` and `pitwall.voice`
  (values `"on"` / `"off"`), with try/catch as in v2. If storage fails, the defaults apply.
- **Accessibility:** both buttons have `aria-pressed`, and a `title` that states the shortcut.
- **Pause:** pause cuts the current call short (close beep, unless muted) and clears the
  waiting slot. Resume does not replay it.
- **ABANDON and the result screen** stop all audio and clear the queue.

### 9.5 Voice choice and fallback
- **Voice choice:**
  - Engineer voice: the first voice from `speechSynthesis.getVoices()` whose `lang` starts with
    `"en"`.
  - Driver voice: the second such voice, or the engineer voice if there is only one.
  - Re-check on the `voiceschanged` event.
- **Fallback:** voice is treated as **unavailable** if `"speechSynthesis" in window` is false,
  or if `getVoices()` is still empty 2 s after unlock, even after a `voiceschanged` event. If
  voices exist but none has an English `lang`, the first voice is used for both speakers. That
  counts as available.

  When voice is unavailable:
  - The Voice button reads `[VOICE N/A]`, is disabled, and has the tooltip "No speech voice in
    this browser".
  - Every Voice line runs as a silent call.
  - The radio card and transcript work exactly as with voice on.

### 9.6 No pile-up at Fast speed: **pre-empt + single waiting slot + drop**
- **At most one call plays, and at most one call waits.**
- **A higher-priority call pre-empts.** If a new call's priority (§3.9; 1 is highest) is
  strictly higher than the playing call's, the playing call is **cut short**: `cancel()`, stop
  the static, play the close beep. The new call then starts at once.
- **Otherwise the new call goes to the waiting slot:**
  - It replaces a waiting call of equal or lower priority.
  - If the waiting call has higher priority, the new call is **dropped**.
- **Stale calls are dropped.** When a waiting call's turn comes, it is dropped if it was
  created more than **1 lap** before the current lap.
- **The transcript is never dropped.** Dropped or cut-short calls still have their transcript
  line.
- **Paired calls:** the two parts of a paired call are atomic. Both are kept, or both are cut
  short or dropped.

---

## 10. Motion and reduced motion [v3]

**Full motion (default).**
- **Map dots:**
  - Redrawn every animation frame (`requestAnimationFrame`).
  - Each car's `p_i`, and its pit-lane progress `r` when it is in the pit lane, is computed by
    `track-mapping.md`'s formula from the sim data and the real-time fraction of the current
    tick. The map converts it to (x, y) as in §3.5.
  - No other easing or random motion is added, so dot spacing always equals the mapped sim gaps.
  - While paused, the dots freeze.
- **SC marker:** moves with its mapped position every frame.
- **Player halo:** scales from 1.0 to 1.3 and back over 1.2 s, looping.
- **Pop-ups:** slide in and out as described in §3.8.
- **Tower rows:** v2's 1 s green/red row highlight fades out.
- **SC flag:** flashes once a second (v2).
- **Wave bar:** animated as described in §3.9.

**Reduced motion.** Applies when `matchMedia("(prefers-reduced-motion: reduce)")` matches.
The media query is checked live, with a `change` listener, so toggling it mid-race applies at once.

| Element | Reduced-motion behaviour |
|---|---|
| Map dots | **Updated once per lap**, at the lap boundary (v2 §2 step 6). They are drawn at `p_i` evaluated at the boundary moment. They jump with no interpolation or transition. Spacing still equals the sim gaps. |
| Pitting car | At the boundary that completes a car's in-lap, its label reads `CODE PIT` for that lap. Its position is the boundary position from `track-mapping.md`. |
| SC marker | Updated once per lap with the dots. It appears and disappears with no transition. |
| Player halo | Static ring at scale 1.0, with no pulse. |
| Pop-ups | **Appear and disappear instantly**, with no slide or fade. Durations, queue and priorities are unchanged. |
| Wave bar | No animation. While speaking it shows a **fixed** pattern (heights 40, 70, 100, 60, 85, 50, 95, 65, 45, 80, 55, 75 %) in the speaker colour, plus `● LIVE`. Idle: flat, as in full motion. |
| Tower | Rows re-order instantly, as in v2. The 1 s highlight is a solid colour that switches off after 1 s, with no fade. Arrows are unchanged. |
| SC flag | Steady amber, with no flashing. |
| Lap progress bar | Unchanged. It is an essential progress indicator and is not decorative. |
| Audio | Unchanged. Reduced motion does not mute anything. |

---

## 11. Originality [v3]

- **Fonts:**
  - System font stacks only, with no web fonts and no font files.
  - UI text: `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
  - Times and numbers: the same stack with `font-variant-numeric: tabular-nums`.
- **Logos and graphics:**
  - There are none.
  - Teams are shown by a flat colour stripe, the fictional name and a 3-letter code (§3.6).
  - There are no chequered-flag artwork, real broadcast pop-up shapes, sector colour schemes or
    timing-graphic layouts copied from any broadcaster.
  - The pop-up design is a plain rounded panel with a side stripe.
- **Liveries:** see §3.6 (the hue-gap method, one flat colour per team, no patterns).
- **Circuit:** original, with the check described in §3.5.
- **Radio:**
  - No recordings.
  - The spoken lines are limited to the generic phrases the boss listed ("Box, box. Box this
    lap.", "Safety car, safety car.", "Copy.", tyre warnings) and short generic engineering
    lines written for this game (§3.9).
  - No famous real team-radio quotes are used.
- **Assets:** no image or audio files. Everything is SVG, CSS, Web Audio and speechSynthesis
  (brief #2).

---

## 12. Broadcast acceptance tests (check by hand in Chrome) [v3]

The v2 tests in §8 still apply unchanged and must still pass. The hooks `?seed=` and `?sc=`
are as in v2. "Lap fraction" means the `p_i` shown in a dot's tooltip (§3.6). The map's
behaviour depends on `track-mapping.md`. Where these tests say "per the mapping", QA compares
with that file's formula or its worked example.

B1. **Map spacing.** **Given** `?seed=42` on NORMAL, **when** I pause at any green-flag
moment and hover the P1 and P2 dots, **then** the difference between their lap fractions equals
P2's gap to P1 divided by the lap time, per the mapping, within ±0.02. The ordering of the dots
along the track matches the tower.

B2. **Pit lane.** **Given** `?seed=42`, **when** I box on lap 10, **then** during lap 10 my dot
leaves the track at the pit entry (near T13–T14) and follows the dashed pit lane, labelled
`VAR PIT`. It rejoins at the pit exit after the S/F line. After the lap-10 boundary, my dot sits
behind the cars ahead of me in the tower, by a lap fraction consistent with my new gap (as in B1).

B3. **Safety car marker and SC pop-ups.** **Given** `?seed=42&sc=20`, **when** I close the SC
overlay with STAY OUT + RESUME, **then**:
- The amber `SAFETY CAR DEPLOYED` pop-up shows for about 4 s.
- The `SC` marker is visible on the map, placed per the mapping, during laps 20 to
  19 + `sc_duration_laps`.
- When the last SC lap begins, the `SAFETY CAR IN THIS LAP` pop-up appears.
- After the SC period, the marker is gone. It is never visible before lap 20.

B4. **Tower toggle and arrows.** **Given** a race just started, **then**:
- The tower header reads `INT`. Each value equals that car's gap minus the gap of the car
  ahead, and the leader shows `LEAD`.
- **When** I press G, the header reads `GAP` and the values are gaps to the leader. Pressing G
  again returns to `INT`.
- Every row shows a round tyre icon with its letter and a team-colour stripe.
- When a car changes position, a ▲k or ▼k arrow appears in its row and is still visible for
  the next 2 boundaries. It is gone at the 3rd.

B5. **Pit-stop pop-up.** **Given** `?seed=42`, **when** I box on lap 10 with Next tyre = H,
**then** at the end of lap 10 a pop-up reads `PIT STOP · VAR` / `{start} → Hard · {pit_loss_s} s`,
I hear the wheel-gun pit-stop sound (sound on), and the radio card shows R8. If several rivals
pit at one boundary, there is a single `PIT STOPS` pop-up listing them.

B6. **Battle pop-up.** **Given** any race, **when** a `BATTLE FOR Pk` pop-up appears, **then**:
- In INT mode, the tower shows the car in P(k+1) with an interval of 1.0 or less at that
  boundary, and the flag is green.
- If the same two cars stay within 1.0 s, no second pop-up for that pair appears for at least
  the next 5 boundaries.

B7. **Fastest-lap pop-up.** **Given** any race, **then**:
- No `FASTEST LAP` pop-up appears at the boundaries after laps 1 or 2.
- From lap 3 on, each `FASTEST LAP · CODE` pop-up's car matches the car carrying the ★ FL badge
  in the tower.
- The pop-up's time is lower than any earlier fastest-lap pop-up's time.

B8. **Radio card and call sequence.** **Given** sound and voice ON in Chrome with an English
voice, **when** I press B, **then**:
- The card headline shows `ENGINEER` and "Box, box. [Compound] ready.", the wave bar animates
  and `● LIVE` shows.
- I hear: beep → static → "Box, box. Box this lap." → static → a second voice saying
  "Copy." → static → beep.
- The transcript gains an ENGINEER line and a DRIVER "Copy." line.
- When the call ends, the bars go flat and `● LIVE` hides.

B9. **Mute.** **Given** a race running with sound ON, **when** I press M (the button reads
`♪ MUTED`), **then**:
- Any current speech stops and no further sound plays.
- Radio calls still animate the card and add transcript lines.
- After a page reload, Sound is still MUTED, on Screen A and in the race.

B10. **Voice off and fallback.** **Given** Voice OFF (key V), **when** a Voice line fires, for
example a box call, **then** I hear beep → static → beep with no speech. The card animates for
about 0.06 s per character (1.2–4 s). **Given** a browser with no voices (or
`speechSynthesis` removed in DevTools before load), **then** the button reads `VOICE N/A` and is
disabled, and radio calls behave like Voice OFF.

B11. **First-click gating.** **Given** I load `index.html` and do not touch the page, **then**
`window.PitWallAudio.state` is `"locked"` in the DevTools console, and
`speechSynthesis.speaking` is `false`. **When** I click anything once, **then** the state
becomes `"running"`. Pressing GO plays the lights-out blips while the lap-1 progress bar is
already filling.

B12. **Reduced motion, and results unchanged.**
- **Given** DevTools → Rendering → "Emulate CSS prefers-reduced-motion: reduce", **then**:
  - Map dots and the SC marker move only at lap boundaries.
  - Pop-ups appear and disappear without sliding.
  - The wave bar shows a fixed pattern while speaking.
  - The player halo and the SC flag do not pulse or flash.
- **Given** `?seed=42`, the same tyre and the same box laps, run once with reduced motion and
  once without, and once on build `ab33796`, **then** all three classifications and total times
  are identical.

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

---

## Appendix B — Interface with `output/race-engineer/track-mapping.md` [v3, names updated in v4]

The names below are the exact names used in the approved `track-mapping.md`. This doc uses them
without renaming or redefining them.

**Inputs this doc supplies to the mapping (owned by the Game Designer, brief #2 assumption 6):**

| Mapping name | Value | Defined in |
|---|---|---|
| Circuit path (closed normalised path) and the lap-fraction convention (0 = S/F, arc length) | P0–P21 | §3.5 |
| `pitEntryFraction` | 0.9363 | §3.5 |
| `pitExitFraction` | 0.1036 | §3.5 |
| Pit-lane path, along which lane progress `r` ∈ [0,1] is measured by arc length | Q0–Q4, length 0.6025 | §3.5 |
| Pit box position (display only, as a value of `r`) | 0.4086 | §3.5 |
| Battle threshold (display rule, set by the boss) | `interval_s` ≤ 1.0 s | §3.8 |

**Outputs this doc consumes from the mapping:**

| Mapping name | Meaning | Used by |
|---|---|---|
| `p_i` | Lap progress ∈ [0,1) of car i at any real-time moment | map dots §3.5/§10, tooltips §3.6, B1 |
| `r`, `delay_s`, `P_s` | Pit-lane placement: at lane progress `r` the display delay is `delay_s = r * P_s`, where `P_s` is the sim's charged `pit_loss_s` or `sc_pit_loss_s` | map §3.5, pop-up E2 `{loss}`, B2 |
| SC marker at the leader's `p_i` while the lap is an SC lap | Safety-car marker position and visibility | §3.6, B3 |
| `gap_s` (lap deficit when `gap_s` ≥ one map lap) | Gap to leader; `+n LAP(S)` when lapped | tower §3.7 |
| `interval_s` | Interval to the car ahead | tower §3.7, battle E3 |
| `fastestLap_s`, `fastestSlot` | Race fastest lap time and the car holding it | ★ FL badge §3.7, pop-up E4 |
| `sc_in_this_lap` | True on the last SC lap | pop-up E1b, radio R4 |

**Name check** (run from the repo root; each count must be ≥ 1):

```sh
for n in pitEntryFraction pitExitFraction p_i interval_s gap_s fastestLap_s fastestSlot sc_in_this_lap delay_s P_s 'progress `r'; do
  printf '%-18s %s\n' "$n" "$(grep -c -- "$n" output/race-engineer/track-mapping.md)"
done
```

Output when this doc was written (lines containing each name):

```
pitEntryFraction   2
pitExitFraction    2
p_i                4
interval_s         1
gap_s              2
fastestLap_s       1
fastestSlot        1
sc_in_this_lap     1
delay_s            2
P_s                2
progress `r`       1
```

If any detail here disagrees with `track-mapping.md`, the mapping file wins.

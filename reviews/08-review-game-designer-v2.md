# Review 08 — Game Designer v2

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/07-game-designer-revise-v2.md` and original `tasks/done/02-game-designer-design-doc.md`  
**Files reviewed:** `output/game-designer/design-doc-v2.md`, `output/race-engineer/model-spec-v2.md`, `output/race-engineer/params-v2.json`, `roles/game-designer.md`

## Verdict
CHANGES REQUESTED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| V1 fix #1: remove stale SC and cliff names | PASS | `rg -n 'sc_prob_per_lap|cliff_laps' output/game-designer/design-doc-v2.md` returns no matches; correct names appear at `design-doc-v2.md:108-110,230-238,428-434`. |
| V1 fix #2: rival pace, grid and difficulty use supported v2 parameters | PASS | `design-doc-v2.md:373-382,490-501` uses `car_pace_offset_s_by_slot`, `difficulty_rival_pace_delta_s`, `player_grid_slot_index_by_difficulty`, and `grid_gap_s_per_slot`, all present in params. |
| Task 07: top lists fixes and v2 inputs | PASS | Header at `design-doc-v2.md:3-21` cites v2 inputs and maps fixes #1/#2 to sections. |
| Task 07: banned stale keys absent | PASS | The required grep returns no output (command shown above). |
| Task 07: all design parameter keys exist and appendix maps use | PASS | Appendix A at `design-doc-v2.md:563-586` lists every design-used key and its section; all 16 key paths were checked against nested JSON and found. The audit command and output follow the checklist. |
| Task 07: no provisional keys/physics values; rival and grid rules use v2 | PASS | `design-doc-v2.md:38-53,373-382,490-501` uses the engineer's keys and says physics comes from params; demo values in the wireframes are explicitly marked illustrative at `:204`. |
| Task 07: v1 sections, wireframes, tests and timing retained | PASS | Eight sections appear in role order at `:57,70,121,319,359,426,466,505`; setup/race/result/overlay wireframes at `:128-155,175-203,253-277,281-304`; 12 G/W/T tests at `:514-556`; 50 × 3.0 = 150 s at `:81-97`. |
| Task 07: v1 design file not overwritten | PASS | V1 remains `output/game-designer/design-doc.md`; revision is a distinct `design-doc-v2.md`. |
| Original 02: header cites task/inputs and assumptions | PASS | `design-doc-v2.md:3-53` lists task and inputs, fixes, and seven assumptions. |
| Original 02: all eight role sections in order | PASS | Sections 1–8 appear in order at `design-doc-v2.md:57,70,121,319,359,426,466,505`. |
| Original 02: screens have ASCII wireframes and labelled controls | PASS | Setup/race/result/overlay wireframes at `:128-155,175-203,253-277,281-304`, with controls described in adjacent sections (`:157-171,206-250,273-277,306-315`). |
| Original 02: exact decisions and allowed windows | PASS | `design-doc-v2.md:321-337` describes start tyre, difficulty, pit/cancel window, next tyre, pause/speed and abandon controls. |
| Original 02: fixed speed/laps gives 2–5 minutes; pause/speed defined | PASS | `design-doc-v2.md:81-97` gives Normal 3.0 s/lap and Fast 2.4 s/lap; v2 `race_laps` is 50, so racing takes 150 s or 120 s (2:30 or 2:00). Pause and speed controls are specified. |
| Original 02: rival count, names, strategy and SC response | PASS | Five fictional rivals and planned compounds appear at `design-doc-v2.md:359-371`; pace, grid and strategic reaction rules at `:373-422,492-501`, including SC behavior. |
| Original 02: SC alert and reaction window | PASS | `design-doc-v2.md:428-444` defines auto-pause, flag, overlay, radio and opportunity across SC laps; model provides 3-lap duration (`params-v2.json:23`). |
| Original 02: win/lose, scoring and at least two difficulties | PASS | `design-doc-v2.md:466-501` defines classification, target, score and three difficulty behavior sets. |
| Original 02: 8–12 hand-checkable G/W/T tests cover required events | PASS | Twelve tests at `design-doc-v2.md:514-556`; pit (3), SC (7–9), cliff (6), end (10), plus compound rule and seeded repeatability. |
| Original 02: no invented physics numbers; references params | PASS | Physics parameters are read from v2 and cross-listed in Appendix A (`design-doc-v2.md:38-46,563-586`); wireframe numbers are explicitly illustrative at `:204`. |
| Original 02: no official names or backend/network feature | PASS | Setting/teams/drivers are fictional (`design-doc-v2.md:65-66,363-369`); storage is localStorage (`:486-488`); implementation is one static page at `:123`; rain is excluded at `:446-447`. |
| First-time-player walkthrough and buildability | PASS | Player can choose setup, enter the paused lights-out overlay, follow lap ticks, arm/cancel stops, change tyres, react to SC and see results (`design-doc-v2.md:99-117,157-171,253-277,319-355`). The documented static controls and seeded hooks are implementable without a backend. |
| Cross-check: all player decisions/model rule behavior agree | FAIL | Compound, pit, fuel display and SC decisions use model inputs. However, the model says an invalid two-compound strategy is rejected before the race (`model-spec-v2.md:34`) while the design permits the player to finish one compound and classifies them last (`design-doc-v2.md:328,469-473,552-554`). Align model wording with this run-and-classify behavior. |

**Parameter-key audit command:**

```sh
python3 -c 'import json,re,pathlib; p=json.loads(pathlib.Path("output/race-engineer/params-v2.json").read_text()); t=pathlib.Path("output/game-designer/design-doc-v2.md").read_text(); rows=re.findall(r"^\| `([^`]+)` \|",t,re.M); missing=[]
for key in rows:
 cur=p
 for part in key.split("."):
  part={"<c>":"soft","<difficulty>":"normal"}.get(part,part)
  if part.startswith("["): part=part[1:-1]
  if isinstance(cur,list): cur=cur[int(part)] if part.isdigit() else None
  elif isinstance(cur,dict): cur=cur.get(part)
  else: cur=None
  if cur is None: missing.append(key); break
print("Appendix keys:",len(rows)); print("Missing:",missing); raise SystemExit(bool(missing))'
```

Output: `Appendix keys: 16`, `Missing: []`.

## First-time-player walkthrough

Setup teaches the three choices, displays difficulty and grid position, and starts a paused race. GO begins lap ticks; the player can choose a next tyre and arm or cancel a pit before the lap freezes. The race view exposes wear/cliff and fuel, while safety-car alerts pause for a pit decision. Results show classification and score. Each major screen and control is defined. The only identified model-design inconsistency is how the two-compound rule handles a player who never pits.

## Fixes
1. Change `model-spec-v2.md:34` to explicitly permit the player's simulated race to finish on one compound and defer the outcome to the design's last-place classification rule; keep the standard two-compound requirement stated for legal classification.

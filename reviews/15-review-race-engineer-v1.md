# Review 15 — race-engineer v1

**Reviewer:** Race Steward
**Task reviewed:** `tasks/done/13-race-engineer-track-mapping.md`
**Files reviewed:** `output/race-engineer/track-mapping.md`, `output/race-engineer/model-spec-v3.md`, `output/race-engineer/params-v2.json`, `output/developer/sim.js`, `tasks/00b-brief-broadcast-upgrade.md`

## Verdict
APPROVED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Header cites task and inputs; exact no-change statement | PASS | `track-mapping.md:1-4` cites task 13 and all four inputs; line 4 states “No change to model v3 or params-v2.json.” |
| Real-time normalized progress formula; gap spacing within tolerance | PASS | `track-mapping.md:14-20` defines `gap_i_s`, `p_i = frac(alpha - gap_i_s/L_map)`, and shared-scale separation; the formula gives `g/L_map` exactly modulo a lap. |
| S/F origin, normalized direction, designer-owned geometry inputs | PASS | `track-mapping.md:8-10` defines `[0,1)`, S/F direction and named `pitEntryFraction` / `pitExitFraction` designer inputs. |
| Pit loss spread across lane and correct rejoin gap | PASS | `track-mapping.md:24-28` ramps `delay_s = r*P_s`, then transitions to cumulative sim time containing the full stop loss and clears transient delay. |
| SC marker and compressed gaps only from sim | PASS | `track-mapping.md:30-32` co-locates marker with leader and uses common simulated cumulative gaps and lap scale without added compression. |
| Lapped cars and >1-lap deficits | PASS | `track-mapping.md:22` derives `laps_behind_i=floor(gap_i_s/L_map)` and shows lap count plus remainder. |
| Interval, leader gap, fastest lap, SC-in-this-lap formulas | PASS | `track-mapping.md:36-39` defines each signal from order, cumulative times, retained completed lap history, and `isScLap`/`scEnd`. |
| New display numbers in display-params with units and no duplicates | PASS | `track-mapping.md:4` explicitly says no `display-params.json` is needed; no new display numbers are introduced. |
| Seeded six-car worked example | PASS | `track-mapping.md:41-54` gives seed 20261130, NORMAL lap 5, all six cars, cumulative times, gaps and fractions. Independently checked: Talon `frac(0.4 - 2.256315/92.025258) = 0.375482`; Halcyon `frac(0.4 - 10.516646/92.025258) = 0.285720`. Both match the table to six decimals. |
| Approved model and parameters are unchanged | PASS | `git diff HEAD -- output/race-engineer/params-v2.json output/race-engineer/model-spec-v3.md` returned empty output (HEAD `cfa3579`). |

## Fixes (only if CHANGES REQUESTED)
None.

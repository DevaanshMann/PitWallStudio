<!-- Task: tasks/in-progress/20-race-engineer-model-v4.md | Inputs: tasks/00c-brief-race-weekend.md, output/race-engineer/track-mapping.md, output/race-engineer/model-spec-v4.md, output/developer/sim.js (read only) -->
# Track position mapping — v2

## Field and unchanged geometry

The 12-car field uses stable slots 0–11 and team colors/identities from `model-spec-v4.md`. Map all active cars; slot 5 is the player. **Circuit path, pit path, geometry, normalized arc-length convention, `pitEntryFraction`, `pitExitFraction`, pit box, map animation clock, and pit-lane interpolation are unchanged from v1.** Reuse the path and position equations in `track-mapping.md` without alteration.

## Gaps under green, SC, and VSC

For every active car, use model `cum_s` values and the common `lap_time_scale_s` from the current flag-state-adjusted lap time. `gap_s = max(0, cum_s[i]-cum_s[leader])`; `p_i = frac(alpha-gap_s/lap_time_scale_s)`. Under green, intervals derive directly from adjacent active cars' cumulative times, as in v1.

During SC, `active_order` is locked by the order at deployment. Use each corrected `cum_s` after the model's per-lap bunching adjustment; render intervals from those values. The first SC lap displays the model's target compressed intervals (0.75 s); by SC lap 2 each nonleader interval is bounded to 0.5–1.0 s. Lapped cars keep their order and show a `+N LAPS` badge using the same lap-scale calculation; do not visually move them ahead to imply they have unlapped. The SC marker remains attached to the leader. At restart, use the corrected cumulative times, so no artificial animation expands the field.

During VSC, use VSC-adjusted lap time scale and `cum_s`. Since the model freezes non-pitting intervals to within 0.2 s each VSC lap, the map must not add bunching or visual compression. Cars that pit follow the unchanged v1 pit-lane rule, using `vsc_pit_loss_s` as actual `P_s`; after the lap boundary, use their updated cumulative time and clear transient lane delay.

## Retirements and classification

An active car has `is_active=true`. A DNF car is removed from track motion and the active timing tower immediately after its retirement lap; never freeze a DNF dot on the racing line. Keep its stable slot, `dnf_lap`, final `cum_s`, and `classification` record for results. Its final classification row is shown below all finishers in retirement order (earlier DNF lap first, then lower cumulative time, then lower qualifying position). A car that stops moving due to a puncture remains active and is shown at the slow-lap position; only a puncture DNF is removed.

## Tower values and display-only derivations

`interval_s = cum_s[current]-cum_s[ahead]` for adjacent cars in `active_order`; leader is `—`. `gap_s` uses leader cumulative time. Lapped state is `floor(gap_s/lap_time_scale_s)`. Twelve dots use the team identity/color by stable slot, never by current position. Qualifying grid marker is `grid_position`, race tower ordering is `race_position`/`active_order`. Map interpolation, fastest-lap history, pit-lane path, contrast, animation and reduced-motion behaviour are **unchanged from v1**.

## Inputs and outputs

New sim inputs are `flag_state`, `sc_start_lap`, `sc_end_lap`, `vsc_start_lap`, `vsc_end_lap`, `active_order`, `is_active`, `cum_s`, `dnf_lap`, `is_lapped`, and the flag-specific pit loss keys in `params-v3.json`. Existing inputs `pitThisLap`, `pitLaps`, `boxCall`, `alpha`, `lastLap`, and circuit path are unchanged from v1; map their v4 names `last_lap_s`/`pit_laps` at the integration boundary without changing the equations. New output is the set of 12 active-car map positions plus the DNF classification rows; all v1 geometry outputs are unchanged.

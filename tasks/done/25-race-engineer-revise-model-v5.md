# Task 25 — race-engineer: Revise model v4 → v5 (review 22)

**Owner:** race-engineer
**Created by:** Producer
**Depends on:** none. Review `reviews/22-review-race-engineer-v1.md` is CHANGES REQUESTED.

## Goal
Fix every numbered item in `reviews/22-review-race-engineer-v1.md`. Also add a deterministic
test-override contract to the interface, which review 22 game-designer fix #1 needs. The design
cannot cite hooks the model does not define.

## Inputs
- `reviews/22-review-race-engineer-v1.md`: the fixes to make
- `reviews/22-review-game-designer-v1.md`, fixes #1–#2 only: the hooks and indexing that design v5 needs from you
- `output/race-engineer/model-spec-v4.md`, `params-v3.json`, `worked-example-v4.md`, `track-mapping-v2.md`, `montecarlo-v4.md`
- `output/game-designer/design-doc-v5.md` Appendix C M3 and M18 (read only): what the design currently assumes

## Expected output
- `output/race-engineer/model-spec-v5.md`, with "Fixed: #1 (review 22)" and the test-override addition at the top
- `params-v4.json`, **only if** a param changes. Otherwise state "params-v3.json unchanged" in the header.
- Updated worked example / mapping / Monte Carlo as new files (`-v5` / `-v3` / `-v5`) **only if** their content changes
- v4 files stay unchanged

## Acceptance criteria
- [x] **Indexing:** the interface contract defines `grid_position` (and every position in the
      qualifying output) as 1-based (P1 = 1) or 0-based. It names separately the stable `slot` (0–11)
      and any internal zero-based index, and gives one worked line mapping slot → grid_position for P1.
- [x] **Test overrides:** an "Override contract" subsection in the interface defines, with exact names and
      types, how a seeded race can: disable all incidents; force an SC starting on lap N; force a VSC
      starting on lap N; force a DNF for car `slot` on lap N; force a puncture for car `slot` on lap N.
      For each override it states when in the lap loop it applies and what RNG draws it consumes, so
      that **non-overridden behaviour for the same seed is unchanged**. The transport (e.g. URL query
      keys) is named.
- [x] With no overrides set, every number in worked-example-v4 and montecarlo-v4 is reproduced exactly.
      Re-run both scripts and paste the exit codes and key figures in the spec header.
- [x] Nothing else changes. A short diff summary v4 → v5 is in the header.

## Status
done (completed 2026-12-03)

## Blockers
none

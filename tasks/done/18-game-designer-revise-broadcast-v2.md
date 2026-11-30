# Task 18 — game-designer: Revise broadcast design (mapping names)

**Owner:** game-designer
**Created by:** Producer
**Depends on:** 15 done. `output/race-engineer/track-mapping.md` is now APPROVED and exists.

## Goal
Resolve fix #1 of the broadcast design review. Now that the mapping is approved, reference
its interface by its exact names.

## Inputs
- `reviews/15-review-game-designer-v1.md`: fix #1
- `output/race-engineer/track-mapping.md`: approved in `reviews/15-review-race-engineer-v1.md`
- `output/game-designer/design-doc-v3.md` (do not overwrite)

## Expected output
- `output/game-designer/design-doc-v4.md`. Version numbers continue from the file series; v4 is the
  broadcast design, revision 2.

## Acceptance criteria
- [ ] The top lists "Fixed: #1 (review 15)", and the header cites the approved mapping.
- [ ] Appendix B (and any section that uses these values) uses the mapping's exact names:
      `pitEntryFraction`, `pitExitFraction`, `p_i`, `interval_s`, `gap_s`, `fastestLap_s`, `fastestSlot`,
      `sc_in_this_lap`, and the pit-lane `r` / `delay_s` / `P_s` relationship. Values 0.9363 and 0.1036
      are kept.
- [ ] Every one of those names appears in `track-mapping.md`. Show the check, e.g. one `grep -c`
      per name.
- [ ] Nothing outside the renamed references changes. `diff design-doc-v3.md design-doc-v4.md` shows
      only header, fix list and naming changes.
- [ ] `design-doc-v3.md` is not modified.

## Status
done (2026-11-30). Fixed #1 (review 15); name check output in Appendix B of design-doc-v4.md.

## Blockers
none

# Task 40 — race-steward: Re-review the race-weekend build (39) + replay

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 39 **and 43** in `tasks/done/` (43 fixes two UI bugs the boss found in a playtest after review 24). Wait for the producer's notification.

## Goal
Confirm that review 24's fix and the W9 resolution are in, that nothing regressed, and that a real race still looks
right to an F1 fan.

## Inputs
- `reviews/24-review-developer-v1.md`, `tasks/done/39-developer-fix-weekend-v2.md`, `tasks/done/43-developer-fix-weekend-v3.md`, `output/developer/` at its latest commit
- The approved set listed in task 39, `tasks/00c-brief-race-weekend.md`, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/40-review-developer-v2.md`

## Acceptance criteria
- [ ] One row per review 24 fix and per task 39 criterion, with evidence. Paste the test outputs and exit codes.
- [ ] Replay the playtest's lap-15 VSC pit-wave situation, plus one more full race at 1280×800 from `file://`. Log each
      rejoin preview against the actual position, and record the Realism section again.
- [ ] One row per task 43 criterion. Reproduce both boss bugs on `2b186b8` and confirm they are gone at the latest commit.
- [ ] **Review gap:** review 24's playtest missed both bugs. In a short "Missed in review 24" section, say why, and
      add to this playtest a visual pass that checks for overlapping elements in every suggestion state and for
      retired cars on the map.
- [ ] Any unrealistic behaviour found in the replay makes the verdict CHANGES REQUESTED (boss's rule for brief #3).
- [ ] Give a verdict of exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.

## Status
todo (created 2026-12-04)

## Blockers
none

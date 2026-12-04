# Task 24 — race-steward: Review the race-weekend build (23) + fan playtest

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 23 in `tasks/done/`. Wait for the producer's notification.

**Note (producer, 2026-12-04):** design test W9 is BLOCKED by a contradiction inside design v8 (task 23
blocker 3). The Game Designer is fixing it in task 35 → design v9 (your task 36). Review W9 as **BLOCKED, pending design
v9**. Do not count it as a build FAIL, but do not mark it PASS. Everything else is reviewed in full now.

## Goal
Verify that the build meets brief #3 and the approved specs. Then, as the boss required, play
one full race as an F1 fan and fail the build if anything looks unrealistic, **even if every
written criterion passes**.

## Inputs
- `tasks/done/23-developer-build-weekend.md`, `roles/developer.md`
- `output/developer/` at its latest commit
- The approved model and design set listed under "Approved set" in task 23
- `tasks/00c-brief-race-weekend.md`, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/24-review-developer-v1.md`
- Optional: screenshots in `reviews/24-playtest/` (review evidence only, never in `output/`)

## Acceptance criteria
- [ ] One row for every task 23 criterion, with evidence. Paste the output and exit codes of every
      node test, both browser runners and the params `diff`.
- [ ] Mark each of the 10 brief items and each brief constraint PASS or FAIL.
- [ ] **Fan playtest:** one full race in Chrome at 1280×800 from `file://`, played with real decisions
      (at least one stop, and the box call made from the dashboard). Write a "Playtest log" section
      that records:
      the briefing planner rows; the grid; each SC/VSC with the leader's lead before and at the restart;
      each DNF and puncture; whether the rejoin preview matched the actual rejoin position; whether the
      suggestion line made sense; the final result vs the team target; the real time taken.
- [ ] **Realism verdict:** a "Realism" section listing everything an F1 fan would find wrong (for
      example, gaps not closing under SC, VSC gaps changing, a puncture on fresh tyres, impossible lap
      times, cars passing under SC). **Any such item makes the verdict CHANGES REQUESTED.**
- [ ] Inspect every automated check and confirm that it can fail; no unconditional passes.
- [ ] Give a verdict of exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.
      Never approve v1 without the full checklist and the playtest.

## Status
done (review completed 2026-12-04); verdict: CHANGES REQUESTED; review: `reviews/24-review-developer-v1.md`

## Blockers
none

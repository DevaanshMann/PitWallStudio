# Task 03 — race-steward: Review model spec (01) and design doc (02)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 01 and 02 in `tasks/done/`

## Goal
Review the Race Engineer's model and the Game Designer's design against their task
acceptance criteria and role quality bars, and check the two are consistent with each
other, before any code is written.

## Inputs
- `tasks/done/01-race-engineer-model-spec.md`, `roles/race-engineer.md`
- `output/race-engineer/model-spec.md`, `params.json`, `worked-example.md`
- `tasks/done/02-game-designer-design-doc.md`, `roles/game-designer.md`
- `output/game-designer/design-doc.md`
- `tasks/00-brief.md`
- `reviews/_TEMPLATE.md`

## Expected output
- `reviews/03-review-race-engineer-v1.md`
- `reviews/03-review-game-designer-v1.md`

## Acceptance criteria
- [ ] Both reviews use `reviews/_TEMPLATE.md` and end with a verdict of exactly `APPROVED` or `CHANGES REQUESTED`.
- [ ] Each review has a checklist table row for **every** acceptance criterion in the
      reviewed task, marked PASS or FAIL with evidence (file + line, number, or quote).
- [ ] Race Engineer review: you recompute at least one worked-example strategy yourself
      (show the calculation or script) and confirm the best-to-worst gap is 5–30 s.
- [ ] Race Engineer review: every `params.json` value is checked against the ranges in
      `roles/race-engineer.md`, and spec↔params key parity is checked.
- [ ] Game Designer review: walk through the full core loop as a first-time player and flag
      any screen or decision that is undefined or cannot be built as a static page.
- [ ] Cross-check: every player decision in the design doc is supported by the model, and
      the design's sim speed × `race_laps` comes to 2–5 real minutes. Record any mismatch
      as a FAIL in the relevant review(s).
- [ ] Every fix is numbered and actionable, with a target value or exact change. Nothing vague.
- [ ] Per `roles/race-steward.md`, do not approve on v1 without the full checklist.

## Status
done (2026-11-30)

## Blockers
None. The v1 reviews are complete and record requested revisions before approval.

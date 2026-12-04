# Task 22 — race-steward: Review model v4 (20) and design v5 (21)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 20 and 21 in `tasks/done/`. Wait for the producer's notification.

## Goal
Check the new model and design against their tasks, against each other and against brief #3,
before any code is written. Judge the model as an F1 fan as well as against the numbers.

## Inputs
- `tasks/00c-brief-race-weekend.md`
- `tasks/done/20-race-engineer-model-v4.md`, and `output/race-engineer/` files: `model-spec-v4.md`,
  `params-v3.json`, `worked-example-v4.md` + script, `track-mapping-v2.md`, `montecarlo-v4.md` + script
- `tasks/done/21-game-designer-design-v5.md`, `output/game-designer/design-doc-v5.md`
- `output/race-engineer/model-spec-v3.md`, `params-v2.json`, `output/game-designer/design-doc-v4.md`
- `roles/race-engineer.md`, `roles/game-designer.md`, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/22-review-race-engineer-v1.md`
- `reviews/22-review-game-designer-v1.md`

## Acceptance criteria
- [ ] Each review has one row for every acceptance criterion in its task, with evidence.
- [ ] Model: re-run the worked-example and Monte Carlo scripts and paste the key figures and exit codes.
      Recompute by hand the SC-bunching case (≥ 20 s lead → ≤ 1.0 s) and one rejoin preview.
- [ ] Model: check every value against `roles/race-engineer.md` ranges and real-F1 plausibility
      (SC/VSC frequency, DNF rate, puncture behaviour, VSC slowdown and pit loss).
- [ ] Model: confirm v3 files, `params-v2.json` and `track-mapping.md` are unchanged (`git diff HEAD --` empty).
- [ ] Design: add up the pixel boxes and confirm the dashboard fits 1280×800. Recompute WCAG contrast
      for at least 3 new colour pairs, including the flag banner.
- [ ] Cross-check: every name in design Appendix C exists in the model's interface list, and every
      number the design displays comes from a model function. Every mismatch is a FAIL.
- [ ] Each verdict is exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.
      Do not approve on v1 without the full checklist.

## Status
done (completed 2026-12-03). Outputs: `reviews/22-review-race-engineer-v1.md`, `reviews/22-review-game-designer-v1.md`.

## Blockers
none

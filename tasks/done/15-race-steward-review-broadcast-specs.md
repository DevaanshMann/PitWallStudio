# Task 15 — race-steward: Review track mapping (13) and broadcast design (14)

**Owner:** race-steward
**Created by:** Producer
**Depends on:** 13 and 14 in `tasks/done/`. Wait for the producer's notification.

## Goal
Check the mapping and the broadcast design against their tasks, against each other, and
against the brief, before any code is written.

## Inputs
- `tasks/00b-brief-broadcast-upgrade.md`
- `tasks/done/13-race-engineer-track-mapping.md`, `output/race-engineer/track-mapping.md`,
  `display-params.json` (if present)
- `tasks/done/14-game-designer-broadcast-design.md`, `output/game-designer/design-doc-v3.md`
- `output/race-engineer/model-spec-v3.md`, `params-v2.json`, `output/game-designer/design-doc-v2.md`
- `roles/race-engineer.md`, `roles/game-designer.md`, `reviews/_TEMPLATE.md`

## Expected output
- `reviews/15-review-race-engineer-v1.md`
- `reviews/15-review-game-designer-v1.md`

## Acceptance criteria
- [ ] Each review has one row for every acceptance criterion in its task, with evidence.
- [ ] Mapping: recompute the worked example's `p` values for at least 2 cars and show the arithmetic.
- [ ] Mapping: confirm that `params-v2.json` and `model-spec-v3.md` are unchanged. `git diff HEAD --`
      on those two paths must be empty. Use HEAD: these files were first committed after `ab33796`
      (in `acc4131` and `79b916c`), so a diff against `ab33796` would wrongly show them as added.
- [ ] Design: `git diff` (or a section-by-section check) shows that the v2 rules, scoring and tests
      are unchanged in v3, apart from sections marked `[v3]`.
- [ ] Design: recompute the WCAG contrast ratio for at least 3 listed colour pairs.
- [ ] Cross-check: the pit-lane fractions, key names and derived signals in the design match the
      mapping doc exactly. Every mismatch is a FAIL.
- [ ] Feasibility: flag any audio or motion behaviour that a static page with Web Audio and
      speechSynthesis cannot do.
- [ ] Each verdict is exactly `APPROVED` or `CHANGES REQUESTED`, with numbered actionable fixes.
      Do not approve on v1 without the full checklist.

## Status
done (2026-11-30)

## Blockers
none

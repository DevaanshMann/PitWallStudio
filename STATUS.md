# Studio status (maintained by the Producer)

_Last updated: 2026-12-04. Briefs #1, #2 and #3 DONE. All final reviews APPROVED. `tasks/todo/` and `tasks/in-progress/` are empty._

| Task | Owner | State | Latest review |
|---|---|---|---|
| 00-brief | producer | done | — |
| 01-race-engineer-model-spec | race-engineer | done | 03-review-race-engineer-v1: CHANGES REQUESTED |
| 02-game-designer-design-doc | game-designer | done | 03-review-game-designer-v1: CHANGES REQUESTED |
| 03-race-steward-review-specs | race-steward | done | — |
| 06-race-engineer-revise-v2 | race-engineer | done | 08-review-race-engineer-v2: CHANGES REQUESTED |
| 07-game-designer-revise-v2 | game-designer | done | 08-review-game-designer-v2: CHANGES REQUESTED (fix owned by model) |
| 08-race-steward-review-specs-v2 | race-steward | done | — |
| 09-race-engineer-revise-v3 | race-engineer | done | 10-review-race-engineer-v3: **APPROVED** |
| 10-race-steward-review-specs-v3 | race-steward | done | 10-review-game-designer-v3: **APPROVED** |
| 04-developer-build-game | developer | done (9a24a78) | 05-review-developer-v1: CHANGES REQUESTED |
| 05-race-steward-review-build | race-steward | done | — |
| 11-developer-revise-v2 | developer | done (ab33796) | 12-review-developer-v2: **APPROVED** |
| 12-race-steward-review-build-v2 | race-steward | done | — |

**Approved set:** model `output/race-engineer/model-spec-v3.md` + `params-v2.json` ·
design `output/game-designer/design-doc-v2.md` · game `output/developer/index.html`

## Brief #2: broadcast race screen (`tasks/00b-brief-broadcast-upgrade.md`)

| Task | Owner | State | Latest review |
|---|---|---|---|
| 13-race-engineer-track-mapping | race-engineer | done | 15-review-race-engineer-v1: **APPROVED** |
| 14-game-designer-broadcast-design | game-designer | done | 15-review-game-designer-v1: CHANGES REQUESTED (names only) |
| 15-race-steward-review-broadcast-specs | race-steward | done | — |
| 18-game-designer-revise-broadcast-v2 | game-designer | done | 19-review-game-designer-v2: **APPROVED** |
| 19-race-steward-review-broadcast-design-v2 | race-steward | done | — |
| 16-developer-build-broadcast | developer | done (704c096) | 17-review-developer-v1: **APPROVED** |
| 17-race-steward-review-broadcast-build | race-steward | done | — |

**Brief #2 approved set:** mapping `output/race-engineer/track-mapping.md` · design
`output/game-designer/design-doc-v4.md` · build `output/developer/` at `704c096`

## Brief #3: race weekend (`tasks/00c-brief-race-weekend.md`)

| Task | Owner | State | Latest review |
|---|---|---|---|
| 20-race-engineer-model-v4 | race-engineer | done | 22-review-race-engineer-v1: CHANGES REQUESTED (grid_position indexing) |
| 21-game-designer-design-v5 | game-designer | done | 22-review-game-designer-v1: CHANGES REQUESTED (test hooks, indexing, sample pit-loss values) |
| 22-race-steward-review-weekend-specs | race-steward | done | — |
| 25-race-engineer-revise-model-v5 | race-engineer | done | 27-review-race-engineer-v2: CHANGES REQUESTED (no override entry point; retired-target case) |
| 26-game-designer-revise-design-v6 | game-designer | done | 27-review-game-designer-v2: CHANGES REQUESTED (name the override entry point) |
| 27-race-steward-review-weekend-specs-v2 | race-steward | done | — |
| 28-race-engineer-revise-model-v6 | race-engineer | done | 30-review-race-engineer-v3: **APPROVED** |
| 29-game-designer-revise-design-v7 | game-designer | done | 30-review-game-designer-v3: CHANGES REQUESTED (stale model-spec-v5 citation in §13.0) |
| 30-race-steward-review-weekend-specs-v3 | race-steward | done | — |
| 31-game-designer-revise-design-v8 | game-designer | done | 32-review-game-designer-v4: **APPROVED** |
| 32-race-steward-review-weekend-design-v4 | race-steward | done | — |
| 23-developer-build-weekend | developer | done (bdb3696) | 24-review-developer-v1: CHANGES REQUESTED (rejoin preview P7 vs actual P4; W9 pending design v9) |
| 35-game-designer-revise-design-v9 | game-designer | done | 36-review-game-designer-v5: CHANGES REQUESTED (W9 bullet 2 wording; log order confirmed) |
| 36-race-steward-review-design-v9 | race-steward | done | — |
| 41-game-designer-revise-design-v10 | game-designer | done | 42-review-game-designer-v6: **APPROVED** |
| 42-race-steward-review-design-v10 | race-steward | done | — |
| 33-race-engineer-clarify-model-v7 | race-engineer | done | 34-review-race-engineer-v4: **APPROVED** (M-1 corrected, M-2…M-9 confirmed) |
| 34-race-steward-review-model-v7 | race-steward | done | — |
| 24-race-steward-review-weekend-build | race-steward | done (fan playtest: SC/VSC realistic; rejoin preview not) | — |
| 37-race-engineer-revise-rejoin-v8 | race-engineer | done (rejoin within 1 place: 99.91 % GREEN / 100 % SC / 99.91 % VSC) | 38-review-race-engineer-v5: **APPROVED** |
| 38-race-steward-review-model-v8 | race-steward | done | — |
| 39-developer-fix-weekend-v2 | developer | done (2b186b8) | 40-review-developer-v2: **APPROVED** |
| 43-developer-fix-weekend-v3 | developer | done (98f06a4/ecfe2e4; boss playtest bugs) | 40-review-developer-v2: **APPROVED** |
| 40-race-steward-review-weekend-build-v2 | race-steward | done (replay: rejoin P4→P4, P10→P10; race 151.1 s) | — |

**Brief #3 approved set:** model `output/race-engineer/model-spec-v8.md` + `params-v3.json` (+ worked-example-v6, rejoin-accuracy-v8, montecarlo-v4, track-mapping-v2) · design `output/game-designer/design-doc-v10.md` · build `output/developer/` at `ecfe2e4`

**Brief #3 rounds:** 13 reviews (model 5, design 6, build 2). One build issue (rejoin preview) was caught by the Steward's playtest; two UI bugs were caught by the boss's playtest after review 24 missed them.

Note: this brief changes sim results on purpose. The `ab33796` golden test is replaced at the brief #3 build.

## Evaluation (AGENTS.md rules 14–15)

| Item | Owner | State | Notes |
|---|---|---|---|
| `baseline/` single-prompt run | boss | captured 2026-12-03, not committed yet | `baseline/output/`: Claude Code, 1 message, 23 min 4 s. Did **not** run on first open. "First impressions" still blank in `NOTES.md`. |
| `comparison/` team vs baseline | unassigned | not started | Template only. No role file owns this, so it waits on the boss's decision about who fills it in. |


# Pit Wall Studio — a one-person AI game studio (CS4680 Assignment 5)

I'm the boss. A team of five AI agents, each running in its own Herdr terminal, builds
**Pit Wall**: a browser game where F1 fans act as race strategists, choosing tyres and pit
stops while the race is simulated lap by lap.

## The team
| Role | Tool | Instruction file | Delivers |
|---|---|---|---|
| Producer (coordinator, the only one I talk to) | Claude Code | `roles/producer.md` | Task files, `STATUS.md` |
| Race Engineer | Codex | `roles/race-engineer.md` | Simulation model + `params.json` |
| Game Designer | Claude Code | `roles/game-designer.md` | Design doc + acceptance tests |
| Developer | Claude Code | `roles/developer.md` | The playable game |
| Race Steward (reviewer/QA) | Codex | `roles/race-steward.md` | Reviews with verdicts |

Two AI tools are used, and the reviewer runs on a different tool from the developer,
so the team's work gets checked by a second model.

## Workflow
```
Boss ──brief──▶ Producer ──task files──▶ tasks/todo/
                                   │
       ┌───────────────────────────┼───────────────────────────┐
  Race Engineer                Game Designer                    │
  output/race-engineer/        output/game-designer/            │
       └────────────┬──────────────┘                            │
              Race Steward ── reviews/ ── CHANGES REQUESTED ──▶ v2 (loop)
                    │ APPROVED
                Developer ── output/developer/ (index.html)
                    │
              Race Steward ── review build ── fix loop ──▶ APPROVED ──▶ Producer reports to Boss
```
Task files move `tasks/todo/` → `in-progress/` → `done/`. Agents read each other's files
directly, so no work is copied between agents by hand.

## Herdr workspace layout
One workspace with five terminals, each opened in this folder:

| Terminal | Command | First message |
|---|---|---|
| `producer` | `claude` | "Read AGENTS.md and roles/producer.md. Here is the brief:" + `baseline/prompt.md` |
| `race-engineer` | `codex` | "Read AGENTS.md and roles/race-engineer.md, then pick up your task." |
| `game-designer` | `claude` | "Read AGENTS.md and roles/game-designer.md, then pick up your task." |
| `developer` | `claude` | "Read AGENTS.md and roles/developer.md, then wait for task 04." |
| `race-steward` | `codex` | "Read AGENTS.md and roles/race-steward.md, then pick up your review task." |

## Prompt-engineering techniques used
- **Role prompting:** each role file defines a persona along with what the agent must not do.
- **Structured I/O contracts:** fixed input and output paths, templates for tasks and reviews.
- **Measurable acceptance criteria:** numeric realism ranges and Given/When/Then tests.
- **Few-shot example:** `roles/race-steward.md` includes a sample review.
- **Self-verification checklists:** each agent checks its own work before marking a task done.
- **Step-by-step decomposition:** the Producer restates the brief, lists assumptions, then maps deliverables to roles.
- **Cross-model review:** a Codex reviewer checks work done with Claude Code.

## Running the game
```bash
open output/developer/index.html
node output/developer/sim.test.mjs
```

## Setup
```bash
git config core.hooksPath .githooks   # blocks AI mentions in commit messages
uv sync
cp .env.example .env
```

## Evaluation
- `baseline/` holds the same brief given to one AI in one prompt.
- `comparison/` has the side-by-side comparison of team vs. baseline.

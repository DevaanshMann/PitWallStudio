# One-Person Company — CS4680 Assignment 5

A team of AI agents (run in Herdr, using Claude Code + Codex) that works like a small company.
The human is the boss and talks only to the coordinator.

## Layout
| Path | Purpose |
|---|---|
| `AGENTS.md` / `CLAUDE.md` | Shared rules for every agent |
| `roles/` | One instruction file per agent role |
| `tasks/{todo,in-progress,done}/` | Task handoff queue |
| `output/<role>/` | Deliverables |
| `reviews/` | Reviewer verdicts and revision history |
| `baseline/` | Single-prompt, single-AI result |
| `comparison/` | Team vs. baseline analysis |

## Setup
```bash
git config core.hooksPath .githooks   # enables the commit-message rule
uv sync                               # Python env (for helper scripts)
cp .env.example .env
```

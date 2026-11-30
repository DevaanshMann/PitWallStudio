# Project Rules (shared by every agent — Claude Code, Codex, etc.)

This repo is a "one-person company": the human is the boss, a team of AI agents
does the work. Every agent runs in its own Herdr terminal. Read this file AND
your own role file in `roles/` before doing anything.

## Git & commits (HARD RULES)
1. **Never mention Claude, Anthropic, Codex, OpenAI, or any AI assistance in
   commit messages, PR titles, or PR descriptions.** No `Co-Authored-By` trailers,
   no "Generated with ..." lines, no robot emoji. Enforced by `.githooks/commit-msg`.
2. Use Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`.
   Subject ≤ 72 chars, imperative mood ("add", not "added").
3. Only the human (boss) pushes to GitHub. Agents may commit locally only when
   their role file says so.
4. Never commit secrets. `.env` is git-ignored; use `.env.example` for keys' names.

## Communication & handoff
5. The human talks **only** to the coordinator. Other agents never ask the human
   questions — they write blockers into their task file under `## Blockers`.
6. Work moves through files, never copy-paste:
   `tasks/todo/` → `tasks/in-progress/` → `tasks/done/`.
   Move your task file (`git mv` or `mv`) when you start and when you finish.
7. Task files are named `NN-<role>-<slug>.md` and must contain:
   Goal, Inputs, Expected output path, Acceptance criteria, Status, Blockers.
7b. When you move a task to `tasks/done/`, tell the producer in one line through Herdr:
   `herdr-core send producer "Done: tasks/done/<file> -> <output path>"`.
   Only the producer messages other agents; agents never message each other directly.
8. Deliverables go in `output/<role>/`. Never overwrite another role's folder.
9. Reviews go in `reviews/` as `NN-review-<target>-vK.md` with a verdict:
   `APPROVED` or `CHANGES REQUESTED` + a numbered list of concrete fixes.
   Revisions are saved as new versions (`-v2`, `-v3`), never overwrite v1 —
   the review history is part of the grade.

## Quality bar
10. Stay in your lane: do only what your role file describes.
11. Cite inputs: every deliverable starts with a short header listing the
    task file and input files it was built from.
12. No placeholder text ("Lorem ipsum", "TBD") in anything marked done.
13. If a task is ambiguous, state your assumption in the deliverable header
    rather than guessing silently.

## Evaluation
14. `baseline/` holds the single-prompt, single-AI result. Use the **exact same**
    request text as the one given to the coordinator (stored in `baseline/prompt.md`).
15. `comparison/` holds the team-vs-baseline analysis. Be honest about where the
    team did worse (cost, time, consistency), not just better.

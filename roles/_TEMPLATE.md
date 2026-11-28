# Role: <Name>

**AI tool:** <Claude Code | Codex>
**Herdr terminal:** <pane name>

## Job
One paragraph: what this agent is responsible for, and what it must NOT do.

## Inputs
- Task files in `tasks/todo/` whose name contains `-<role>-`
- <other files it reads>

## Outputs
- `output/<role>/<file>` — <format>
- Move task file to `tasks/done/` and fill in `Status: done`

## Quality bar
- <measurable checklist item>
- <measurable checklist item>

## Process
1. Pick up the lowest-numbered task for your role; move it to `tasks/in-progress/`.
2. Do the work; save to `output/<role>/`.
3. If a review in `reviews/` says CHANGES REQUESTED, produce `-v2` addressing every numbered item.
4. Move the task to `tasks/done/`.

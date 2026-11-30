#!/bin/sh
# Launch the Pit Wall Studio team: one Herdr terminal per agent, all in this repo.
# Usage: scripts/start-team.sh        (then: herdr-core attach producer)
#
# First run (no tasks/00-brief.md yet): the producer waits for the boss's brief.
# Later runs (brief exists): every agent resumes from the files automatically.
# DRY_RUN=1 scripts/start-team.sh prints what each agent would be told, without starting anything.
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
H=herdr-core

start() { # name, tool, role-file, instruction
  msg="Read AGENTS.md and roles/$3.md. You are the $1 of Pit Wall Studio. $4"
  if [ -n "$DRY_RUN" ]; then
    printf '%s (%s):\n  %s\n' "$1" "$2" "$msg"; return
  fi
  if ! command -v "$2" >/dev/null 2>&1; then
    echo "✗ $1: '$2' not found on PATH (install it or open a new terminal)"; exit 1
  fi
  if $H get "$1" >/dev/null 2>&1; then
    echo "• $1 already running"; return
  fi
  $H run --bg --no-parent --keep --name "$1" --cwd "$ROOT" \
     --label team=pitwall --label role="$1" --label tool="$2" \
     -- env PATH="$PATH" "$2" "$msg" >/dev/null
  echo "✓ $1 ($2)"
}

if [ -f tasks/00-brief.md ]; then
  MODE=resume
  echo "Brief found (tasks/00-brief.md): resuming where the team left off."
  P="Resume: read tasks/00-brief.md, STATUS.md, tasks/, output/ and reviews/ to see where the team left off. Update STATUS.md, then notify whichever agents have work waiting via herdr-core send. Do not ask the boss for the brief again."
  W="Resume: if a task of yours is in tasks/in-progress/, finish it. Otherwise check tasks/todo/ for a task of yours whose dependencies are met and start it. If there is none, wait; the producer will notify you."
else
  MODE=fresh
  echo "No brief yet: starting fresh. Paste baseline/prompt.md into the producer."
  P="Wait for the boss's brief."
  W="Wait for your task file in tasks/todo/; the producer will notify you."
fi

start producer      claude producer      "$P"
start race-engineer codex  race-engineer "$W"
start game-designer claude game-designer "$W"
if [ "$MODE" = fresh ]; then
  start developer   claude developer     "Wait until the producer tells you task 04 is ready."
else
  start developer   claude developer     "$W"
fi
start race-steward  codex  race-steward  "$W"

[ -n "$DRY_RUN" ] && exit 0
echo
echo "Team is up. Talk to the producer with:  herdr-core attach producer   (ctrl+\\ to detach)"
echo "See everyone:                          herdr-core ls"

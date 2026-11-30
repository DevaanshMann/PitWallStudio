#!/bin/sh
# Launch the Pit Wall Studio team: one Herdr terminal per agent, all in this repo.
# Usage: scripts/start-team.sh        (then: herdr-core attach producer)
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
H=herdr-core

start() { # name, tool, role-file, extra instruction
  if $H get "$1" >/dev/null 2>&1; then
    echo "• $1 already running"; return
  fi
  $H run --bg --no-parent --keep --name "$1" --cwd "$ROOT" \
     --label team=pitwall --label role="$1" --label tool="$2" \
     -- "$2" "Read AGENTS.md and roles/$3.md. You are the $1 of Pit Wall Studio. $4" >/dev/null
  echo "✓ $1 ($2)"
}

start producer      claude producer      "Wait for the boss's brief."
start race-engineer codex  race-engineer "Wait for your task file in tasks/todo/; the producer will notify you."
start game-designer claude game-designer "Wait for your task file in tasks/todo/; the producer will notify you."
start developer     claude developer     "Wait until the producer tells you task 04 is ready."
start race-steward  codex  race-steward  "Wait for a review task in tasks/todo/; the producer will notify you."

echo
echo "Team is up. Talk to the producer with:  herdr-core attach producer   (ctrl+\\ to detach)"
echo "See everyone:                          herdr-core ls"

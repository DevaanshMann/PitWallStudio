#!/bin/sh
# Stop every Pit Wall Studio agent terminal and remove it, so start-team.sh can relaunch it.
for t in producer race-engineer game-designer developer race-steward; do
  herdr-core get "$t" >/dev/null 2>&1 || continue
  herdr-core kill "$t" >/dev/null 2>&1
  # rm only works once the terminal has finished, so retry for a few seconds.
  i=0
  until herdr-core rm "$t" >/dev/null 2>&1; do
    i=$((i + 1))
    if [ "$i" -ge 10 ]; then echo "✗ could not remove $t (try: herdr-core rm $t)"; continue 2; fi
    sleep 0.5
  done
  echo "stopped $t"
done

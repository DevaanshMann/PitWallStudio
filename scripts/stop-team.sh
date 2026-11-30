#!/bin/sh
# Stop every Pit Wall Studio agent terminal.
for t in producer race-engineer game-designer developer race-steward; do
  herdr-core kill "$t" >/dev/null 2>&1 && echo "stopped $t" || true
done

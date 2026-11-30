#!/usr/bin/env python3
"""Print the full lap-by-lap v3 comparison using params-v2.json only."""
import json
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

PARAMS = Path(__file__).with_name("params-v2.json")
STRATEGIES = {
    "M→H (25,25)": [("medium", 25), ("hard", 25)],
    "S→M→S (17,16,17)": [("soft", 17), ("medium", 16), ("soft", 17)],
    "S→H→S (15,20,15)": [("soft", 15), ("hard", 20), ("soft", 15)],
}


def tenth(value):
    # Nudge binary floating-point residue at exact half-tenths before decimal rounding.
    return str(Decimal(str(value + 1e-9)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def main():
    p = json.loads(PARAMS.read_text())
    grid_index = p["player_grid_slot_index_by_difficulty"]["normal"]
    grid_offset = grid_index * p["grid_gap_s_per_slot"]
    results = {}
    for strategy_name, stints in STRATEGIES.items():
        lap = 0
        stops = len(stints) - 1
        total = p["race_laps"] * p["base_lap_s"] + stops * p["pit_loss_s"] + grid_offset
        print(f"\n{strategy_name}")
        print("lap | age | fuel_kg | compound+deg_s | pit_s | grid_s | lap_total_s")
        for stint_index, (compound, stint_laps) in enumerate(stints):
            cp = p["compounds"][compound]
            for age in range(1, stint_laps + 1):
                lap += 1
                fuel = max(0.0, p["fuel_start_kg"] - (lap - 1) * p["fuel_burn_kg_per_lap"])
                deg = (cp["wear_s_per_age_lap"] * max(age - 1, 0)
                       + cp["cliff_extra_s_per_lap_squared"]
                       * max(age - cp["cliff_lap"], 0) ** 2)
                compound_term = cp["pace_offset_s"] + deg
                pit = p["pit_loss_s"] if stint_index < stops and age == stint_laps else 0.0
                grid = grid_offset if lap == 1 else 0.0
                lap_total = (p["base_lap_s"] + compound_term
                             + fuel * p["fuel_effect_s_per_kg"] + pit + grid)
                print(f"{lap:>3} | {age:>3} | {fuel:>7.3f} | {compound_term:>14.3f} | "
                      f"{pit:>5.1f} | {grid:>6.1f} | {lap_total:>11.3f}")
                total += compound_term + fuel * p["fuel_effect_s_per_kg"]
        results[strategy_name] = total
        print(f"Total: {tenth(total)} s")
    spread = max(results.values()) - min(results.values())
    print(f"\nBest/worst spread: {tenth(spread)} s")


if __name__ == "__main__":
    main()

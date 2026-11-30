<!-- Task: tasks/in-progress/09-race-engineer-revise-v3.md | Inputs: tasks/00-brief.md, roles/race-engineer.md, output/race-engineer/params-v2.json, output/race-engineer/model-spec-v2.md, output/race-engineer/worked-example-v2.md -->
# Worked strategy comparison — v3

This comparison is fully reproducible from this example, `worked_example_v3.py`, and `params-v2.json`; the script reads no other inputs. Run:

```sh
python3 output/race-engineer/worked_example_v3.py
```

The script prints every one of the 50 laps for all three strategies, including race lap, tyre stint age, fuel load, compound pace plus degradation, pit loss, grid offset, and lap total. It also prints each full-race total to 0.1 s. Parameters are loaded from the same directory as the script. The comparison disables safety cars, traffic and random noise; all three cases are the player (slot 0, pace offset 0.0 s) on NORMAL difficulty, starting P4 (index 3) with a shared 4.5 s initial grid offset. Strategies are M→H (25,25), S→M→S (17,16,17), and S→H→S (15,20,15).

Expected totals are 4,654.4 s, 4,637.0 s and 4,649.1 s respectively. The spread remains 17.5 s, matching v2; the rule/classification change does not change any pace or timing parameter. The first lap row shows the complete shared grid offset, while the total includes it once. The stop's pit loss appears on the stint's last lap and is included once in each total.

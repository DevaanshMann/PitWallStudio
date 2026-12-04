# Team vs. baseline comparison

**Written by:** the boss (playtest notes), with evidence gathered from the repository.
**Inputs:** `baseline/prompt.md`, `baseline/output/` + `NOTES.md`, `output/developer/` at `ecfe2e4`,
`tasks/00-brief.md`, `tasks/00b-brief-broadcast-upgrade.md`, `tasks/00c-brief-race-weekend.md`,
`reviews/` (25 reviews), `STATUS.md`, `git log`.

**Fairness note:** the baseline got the request once, in one prompt. The team got that same request
(brief #1) and then two follow-up briefs from the boss: #2 (broadcast race screen) and #3 (race weekend).
Brief #3 was written after the boss had played the baseline. The comparison below is between the
final versions of both games, so it measures "team + three briefs" against "one AI + one prompt".

## Verdict

**The team's game is the better strategy game; the baseline's game looks better.**

1. **Choosing a strategy (the biggest difference).** In the studio game, choosing a strategy is the
   centre of the briefing: a planner with six ranked strategies (compounds, stops, pit windows, time
   delta), a radio button on each row, and one click sets the plan and starting tyre. The baseline does
   have a planner, but picking a plan means finding small per-car chips (`BRA` / `MEH`) beside each row.
   While playing it, the boss did not find them, so in practice the baseline felt like it gave no
   strategy choice. A feature that players can't find is effectively missing.
2. **Race events behave correctly, and that is verified.** In the studio game, the safety car, VSC,
   pit stops and rejoin forecasts are specified by the Race Engineer, checked by the Race Steward,
   and covered by automated tests:
   - Safety car bunching: a 10.6 s lead shrank to 0.8 s at the restart (`reviews/24-review-developer-v1.md`).
   - VSC freezes the gaps and costs less in the pits (17 s vs 23 s green, 12 s under SC).
   - Rejoin forecast ("rejoin P__ if you box now") is right 99.7–100 % of the time (`reviews/40-review-developer-v2.md`).
   The baseline also has a safety car, VSC and pit stops, and its bunching looked right in play, but
   none of it is specified or tested, so there is no way to show it is correct.
3. **UI is secondary, and the baseline wins it.** The baseline has the more polished, broadcast-style
   look: team and circuit cards, track outlines with smooth curves, a weather radar, and two-car control.
   The studio's dashboard is complete (it fits 1280×800, with tower, map, logs, car panel and charts) but
   plainer, with a track drawn from straight lines and sharp corners.

## Side by side

| Criterion | Baseline (1 AI, 1 prompt) | Team (5 agents, 3 briefs) | Evidence |
|---|---|---|---|
| Opens as a static page (`index.html`, no server) | Yes, but it failed on the boss's first open; it worked in later tests | Yes | `baseline/output/NOTES.md`; review 40 |
| Console errors / network requests | None found in testing | None (checked in 55+ browser checks) | review 40 |
| Choosing a strategy | Planner exists, but the per-car chips are easy to miss | Six-row planner with radio buttons, the core of the briefing | playtest |
| Tyre wear and cliff | Yes, plus punctures | Yes, plus punctures past the cliff | both games |
| Fuel load | Yes, and the player sets it | Yes, burns off and is shown in the car panel | both games |
| Pit loss (green / SC / VSC) | about 23 / 12 / 15 s | 23 / 12 / 17 s, from `params-v3.json` | briefing screens |
| Safety car bunches the field | Yes, observed | Yes, specified, tested and measured | review 24 |
| VSC | Yes | Yes, with frozen gaps | both games |
| Rejoin forecast accuracy | Not measured | 99.7–100 % | review 40 |
| Strategy choices matter (best vs worst plan) | Planner spread 2.3 s | Planner spread 27.1 s (target was 5–30 s) | briefing screens; model v7 |
| Race length at normal speed | about 2.8 min | 2:31 (151 s) | measured |
| Field / player cars | 20 cars, player runs 2 | 12 cars, player runs 1 | both games |
| Circuits / teams to choose from | 4 circuits, 10 teams | 1 circuit, 1 team | both games |
| Extras | Weather and rain, pace modes, fuel choice | Sound and radio voice, scoring, test hooks | both games |
| Visual quality | Higher | Complete but plainer | playtest |
| Automated tests | None | 7 Node suites and 3 browser suites | `output/developer/BUILD_NOTES.md` |
| Wall-clock time | 23 min 4 s | About 15.5 h of active work: brief #1 about 1 h, #2 about 2.5 h, #3 about 12 h | `git log`, task files |
| Boss effort | 1 message | 3 briefs, about 6 decisions and permission approvals, plus 1 playtest bug report | this repo |
| Review rounds / bugs caught by review | n/a | 25 reviews; 13 returned CHANGES REQUESTED | `reviews/` |

## Where the team did better

- **Strategy is the game.** Choosing a plan is obvious and central, and plans differ by up to 27 s, so a
  bad call clearly costs the player. In the baseline the best and worst plans are only 2.3 s apart.
- **It is correct, and it can be proven.** Every number traces back to an approved spec, and the race
  rules are covered by tests that are shown to fail on broken builds (review 40 replayed the old build
  to show the new checks catch the bugs).
- **Review caught real problems before the boss did.** Examples:
  - a contradiction in the model about which tyre to suggest (Medium vs Hard)
  - a rejoin forecast that was off by three places
  - design and model numbers that disagreed (22 s vs 23 s pit loss)
- **It is traceable.** 43 task files and 25 reviews show who decided what and why.

## Where the team did worse

- **Time and cost.** About 15.5 hours of agent time across three briefs, against 23 minutes. That is roughly
  40 times slower, and five agents used far more tokens than one.
- **Ambition and polish.** One circuit, one team, one player car and a plainer UI. The baseline delivered
  more features and a better look from a single prompt. The team only does what its briefs and
  acceptance criteria ask for. Its first brief even ruled out extras ("no extra features").
- **Coordination overhead.** Many review rounds were about consistency between documents (a stale
  "model-spec-v5" heading, test-hook names, grid-position indexing), not about the game. Spec work
  needed four review rounds before the build could start.
- **Reviews still missed visible bugs.** The boss's own playtest found two UI bugs after 55 automated
  checks and the Steward's review had passed:
  - the engineer's advice text overlapped its label
  - a retired car's name stayed on the map
  Checking against written criteria did not replace a person looking at the screen.
- **The boss had to do more.** Three briefs, decisions on blocked steps, and approving the reviewer's
  browser runs, compared with one message for the baseline.

## Conclusion

For a quick, good-looking prototype, one AI with one prompt was far cheaper and looked better. For a
strategy game where the rules have to be right and choices have to matter, the team produced the
better game, and it can show why: specs, tests and a review trail. Its weaknesses were speed, cost, and
a review process that checks documents more closely than it checks what the player sees.

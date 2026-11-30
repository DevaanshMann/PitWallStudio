# 00 — Boss's brief

**Received:** 2026-11-30 · **Recorded by:** Producer
**Source:** boss, pasted in chat (identical to `baseline/prompt.md`)

## Request (verbatim)

Build "Pit Wall", a browser game for Formula 1 fans where the player is the race
strategist for a fictional team. Before and during a race, the player chooses tyre
compounds and when to pit, while the race is simulated lap by lap against AI rival
teams, with tyre wear, fuel load, pit-stop time loss and random safety cars. Strategy
choices should matter and feel realistic to an F1 fan. A full race should take 2–5
minutes to play. It must run as a static web page (open index.html, no backend) and
use no official F1 names or logos.

## Producer's interpretation

We are shipping a single-player, browser-only strategy game in which the player
does not drive. They are on the pit wall, choosing a starting tyre and deciding
during the race when to pit and which compound to fit. Meanwhile a lap-by-lap
simulation runs their car against several AI-strategist rivals. The simulation
models tyre compound pace, tyre wear (including a degradation cliff), fuel-load
burn-off, pit-lane time loss and randomly triggered safety cars that make pitting
cheaper. Success means an F1 fan sees plausible numbers and real trade-offs: no
strategy dominates, and a good or bad call clearly changes the result. A race
fits into 2–5 real minutes, and the game runs by opening `index.html` with no
server, build step or network. All team, driver, track and brand names are
fictional.

## Assumptions (stated, not silently guessed)

1. **Single player and single race per session.** There are no championships,
   accounts or saving. An optional `localStorage` best score is allowed.
2. **Strategy only.** The player never steers. Pace modes such as "push" or
   "conserve" are optional and up to the Game Designer.
3. **Rivals:** at least 3 AI teams. The Game Designer sets the exact number and
   how they behave.
4. **Race length:** fixed by the Race Engineer and Game Designer together, within
   the 2–5 minute limit. The number of laps and the seconds per simulated lap are
   their decision.
5. **Rain is out of scope** unless the Designer marks it optional and the
   Developer has finished everything else.
6. **No external assets.** That means no CDNs, no fonts from the network, and no
   real F1, FIA, team, driver, sponsor or circuit names or logos.
7. **Target browser:** current desktop Chrome. Mobile is nice to have, not required.

## Deliverables → owner

| # | Deliverable | Owner |
|---|---|---|
| 01 | Simulation model spec, params, worked example | Race Engineer |
| 02 | Game design doc (screens, controls, rivals, events, tests) | Game Designer |
| 03 | Review of 01 + 02 | Race Steward |
| 04 | Playable static game + sim tests | Developer |
| 05 | Review of the build | Race Steward |

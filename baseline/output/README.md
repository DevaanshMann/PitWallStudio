# Pit Wall

A browser strategy game for Formula 1 fans: you are the race strategist for a
fictional team. Pick starting tyres and fuel, then call pit stops, compounds and
pace modes live while the race is simulated lap by lap against nine AI teams.

Open `index.html` in any modern browser. No build step, no server, no network.

## What's simulated

- **Tyres** — Soft / Medium / Hard / Intermediate / Wet with distinct pace,
  wear rates, warm-up and a performance cliff past ~62% wear; punctures above 85%.
- **Fuel** — every kg costs ~0.03 s/lap; under-fuel and you'll need lift & coast.
- **Pit stops** — pit-lane loss per circuit, variable stationary times, slow
  stops, double-stacking; cheaper stops under Safety Car and VSC.
- **Racing** — dirty air, DRS, circuit-specific overtaking difficulty, lap-1 chaos.
- **Race control** — random crashes, mechanical DNFs and debris bring out the
  Safety Car or VSC; the field bunches up behind the SC.
- **Weather** — rain showers with an imperfect radar forecast, track wetness,
  slick/inter/wet crossovers.
- **Rules** — two dry compounds required in a dry race (DSQ otherwise).
- **AI strategists** — plan from practice data, re-plan each lap, react to
  Safety Cars, undercuts and rain.

The race engine (`js/sim.js`) has no DOM dependencies and can run headless in Node.

## Files

- `index.html`, `css/style.css` — page and styles
- `js/data.js` — teams, drivers, circuits, tyre compounds (all fictional)
- `js/sim.js` — tyre/fuel model, strategy planner, AI, race engine
- `js/render.js` — track map canvas
- `js/ui.js` — screens, controls, real-time loop

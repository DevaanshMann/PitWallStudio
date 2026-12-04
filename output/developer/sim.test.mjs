// Pit Wall simulation tests (brief #3). Run: node output/developer/sim.test.mjs
// Built from: tasks/in-progress/23-developer-build-weekend.md (Model match criterion),
//   output/race-engineer/model-spec-v8.md, worked-example-v6.md (+ worked_example_v6.py output), rejoin-accuracy-v8.md,
//   params-v3.json, design-doc-v8.md §5 and §7 (AI rules, classification, score).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Sim = require('./sim.js');
const params = JSON.parse(readFileSync(new URL('./params.json', import.meta.url), 'utf8'));
const approved = readFileSync(new URL('../race-engineer/params-v3.json', import.meta.url), 'utf8');

let failures = 0;
let blocked = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures += 1;
}
function blockedCase(name, detail) {
  console.log(`BLOCKED  ${name}  (${detail})`);
  blocked += 1;
}

const SEED = 20261203;
const near = (a, b, tol) => Math.abs(a - b) <= tol;

function runRace(options, overrides, box = {}) {
  const race = Sim.createRace(params, options, overrides);
  const events = [];
  while (!race.finished) {
    const n = race.lap + 1;
    if (box[n]) Sim.setPlayerBox(race, box[n]);
    const r = Sim.stepRaceLap(race, params);
    events.push(...r.events);
  }
  return { race, events };
}

// 0. Params are the approved file, byte for byte.
check('params.json equals params-v3.json', readFileSync(new URL('./params.json', import.meta.url), 'utf8') === approved);

// 1. Generator: CPython random.Random values (python3 -c "import random; r=random.Random(20261203); print(r.random())").
{
  const r = Sim.createRng(SEED);
  check('seeded generator matches CPython random()', Sim.rand(r) === 0.8805389562662652 && Sim.rand(r) === 0.044713406977040626);
  check('seed 0 and 4294967295 match CPython', Sim.rand(Sim.createRng(0)) === 0.8444218515250481 &&
    Sim.rand(Sim.createRng(4294967295)) === 0.6353574441341173);
}

// 2. Qualifying (worked-example-v4 table): every lap to 3 decimals, P1 = slot 0, spread 2.176 s.
{
  const want = [89.546, 89.645, 89.861, 90.073, 90.250, 90.548, 90.656, 90.851, 91.104, 91.349, 91.523, 91.722];
  const q = Sim.qualifyingTimes(params, SEED);
  const ok = q.every((r, i) => r.slot === i && r.grid_position === i + 1 && r.qualifying_lap_s.toFixed(3) === want[i].toFixed(3));
  check('qualifying order and times (seed 20261203)', ok, q.map((r) => `P${r.grid_position}=${r.slot}:${r.qualifying_lap_s.toFixed(3)}`).join(' '));
  const spread = q[11].qualifying_lap_s - q[0].qualifying_lap_s;
  check('pole-to-P12 spread 2.176 s', spread.toFixed(3) === '2.176', spread.toFixed(3));
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: SEED });
  check('race grid = qualifyingTimes; cum_s = (grid_position-1) × grid gap', q.every((r) =>
    race.cars[r.slot].grid_position === r.grid_position &&
    race.cars[r.slot].cum_s === (r.grid_position - 1) * params.grid_gap_s_per_slot));
}

// 3. Planner (worked-example-v4): order, stops, windows, totals and deltas to 0.1 s.
{
  const want = [
    ['S→M→S', 2, [16, 32], [18, 34], '4637.4', '0.0'],
    ['S→H→S', 2, [14, 34], [16, 36], '4649.5', '12.1'],
    ['M→H', 1, [24], [26], '4654.8', '17.4'],
    ['S→M→H', 2, [14, 34], [16, 36], '4656.3', '18.9'],
    ['M→S→H', 2, [19, 34], [21, 36], '4656.3', '18.9'],
    ['H→M→S', 2, [24, 39], [26, 41], '4664.4', '27.1'],
  ];
  const rows = Sim.planStrategies(params, SEED, 'normal', Sim.DESIGN.trackLengthKm);
  const ok = rows.length === 6 && rows.every((r, i) => r.strategy_id === want[i][0] && r.stops === want[i][1] &&
    r.pit_lap_first.join() === want[i][2].join() && r.pit_lap_last.join() === want[i][3].join() &&
    r.predicted_race_time_s.toFixed(1) === want[i][4] && r.delta_to_fastest_s.toFixed(1) === want[i][5]);
  check('planner rows exactly as worked-example-v4', ok,
    rows.map((r) => `${r.strategy_id} ${r.predicted_race_time_s.toFixed(1)} +${r.delta_to_fastest_s.toFixed(1)}`).join(' | '));
  const totals = { 'M→H': 4654.8, 'S→M→S': 4637.4, 'S→H→S': 4649.5 };
  for (const [id, t] of Object.entries(totals)) {
    const r = rows.find((x) => x.strategy_id === id);
    check(`worked example total ${id} within ±1 s`, near(r.predicted_race_time_s, t, 1), `${r.predicted_race_time_s.toFixed(2)} vs ${t}`);
  }
  check('every candidate covers race_laps with ≥ 2 compounds', Sim.STRATEGY_CANDIDATES.every((c) =>
    c.stints.reduce((s, [, n]) => s + n, 0) === params.race_laps && new Set(c.stints.map(([x]) => x)).size >= 2));
}

// 4. Briefing values.
{
  check('raceDistanceKm = race_laps × length', Sim.raceDistanceKm(params, 5.032) === 50 * 5.032);
  const pl = Sim.pitLossByFlag(params);
  check('pit loss ordering SC < VSC < green (12 < 17 < 23)', pl.sc_pit_loss_s === 12 && pl.vsc_pit_loss_s === 17 && pl.green_pit_loss_s === 23);
  const risk = Sim.scRisk(params);
  check('scRisk formula', near(risk, 100 * (1 - (1 - 0.053 * 0.48) ** 50), 1e-9), `${risk.toFixed(2)} %`);
  const d = Sim.degradationLevel(params);
  check('degradationLevel label matches its value', d.degradation_level === (d.degradation_level_s_per_lap < 0.08 ? 'LOW' :
    d.degradation_level_s_per_lap < 0.16 ? 'MEDIUM' : 'HIGH'), `${d.degradation_level_s_per_lap.toFixed(4)} s/lap ${d.degradation_level}`);
}

// 5. Lap-time formula (brief #3 assumption 6): with incidents off, every lap of every car equals the
// model-spec-v6 green formula recomputed here from an independent copy of the draw layout.
{
  let worst = 0; let laps = 0;
  for (const difficulty of ['easy', 'normal', 'hard']) {
    for (const seed of [1, 42, SEED]) {
      const race = Sim.createRace(params, { difficulty, startCompound: 'soft', seed }, { incidents_off: true });
      const rng = Sim.createRng(seed);
      for (let i = 0; i < 12; i++) Sim.rand(rng); // qualifying draws
      while (!race.finished) {
        const n = race.lap + 1;
        if (n === 18) Sim.setPlayerBox(race, 'hard');
        const before = race.cars.map((c) => ({ cum: c.cum_s, age: c.tyre_age_laps, comp: c.tyre_compound, box: c.box_call }));
        const order = race.active_order.slice();
        const noise = [];
        for (let s = 0; s < 12; s++) { noise.push(Sim.uniform(rng, -0.25, 0.25)); Sim.rand(rng); Sim.rand(rng); Sim.rand(rng); }
        for (let k = 0; k < 5; k++) Sim.rand(rng);
        Sim.stepRaceLap(race, params);
        for (const car of race.cars) {
          const b = before[car.slot];
          const i = order.indexOf(car.slot);
          const traffic = i > 0 && b.cum - before[order[i - 1]].cum < params.traffic_gap_s ? params.traffic_penalty_s_per_lap : 0;
          const delta = car.slot === race.player_slot ? 0 : params.difficulty_rival_pace_delta_s[difficulty];
          const c = params.compounds[b.comp];
          const age = b.age + 1;
          const deg = c.wear_s_per_age_lap * Math.max(age - 1, 0) + c.cliff_extra_s_per_lap_squared * Math.max(age - c.cliff_lap, 0) ** 2;
          let t = params.base_lap_s + c.pace_offset_s + deg + Math.max(0, params.fuel_start_kg - (n - 1) * params.fuel_burn_kg_per_lap) * params.fuel_effect_s_per_kg +
            params.car_pace_offset_s_by_slot[car.slot] + delta + traffic + noise[car.slot];
          if (b.box && n < params.race_laps) t += params.pit_loss_s;
          worst = Math.max(worst, Math.abs(car.last_lap_s - t));
          laps += 1;
        }
      }
    }
  }
  check('incidents off: every lap follows the green lap formula', worst < 1e-9, `${laps} car-laps, max error ${worst.toExponential(1)}`);
}

// 6. SC bunching (worked-example-v4): P1 leads by 20.8 s, P3 27.1 s back; after SC lap 1 the gaps are
// 0.00/0.75/1.50 s, order unchanged; SC lap 2 retains 0.75 s.
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: SEED }, { incidents_off: true, force_sc_start_lap: 21 });
  while (race.lap < 20) Sim.stepRaceLap(race, params);
  const o = race.active_order;
  const lead = race.cars[o[0]].cum_s;
  // Set the example's gaps: P2 +20.8 s, P3 +27.1 s, the rest further back in their order.
  race.cars[o[1]].cum_s = lead + 20.8;
  race.cars[o[2]].cum_s = lead + 27.1;
  o.slice(3).forEach((s, k) => { race.cars[s].cum_s = lead + 30 + 3 * k; });
  const before = o.slice();
  Sim.stepRaceLap(race, params);
  const gaps = race.active_order.map((s) => race.cars[s].cum_s - race.cars[race.active_order[0]].cum_s);
  check('SC lap 1: 20.8 s lead → intervals 0.75 s, gaps 0.00/0.75/1.50', race.active_order.join() === before.join() &&
    gaps.slice(0, 3).map((g) => g.toFixed(2)).join('/') === '0.00/0.75/1.50', gaps.slice(0, 3).map((g) => g.toFixed(2)).join('/'));
  Sim.stepRaceLap(race, params);
  const ints = race.active_order.slice(1).map((s, k) => race.cars[s].cum_s - race.cars[race.active_order[k]].cum_s);
  check('SC lap 2: order locked, every interval within [0.5, 1.0] (0.75)', race.active_order.join() === before.join() &&
    ints.every((x) => near(x, 0.75, 1e-9)), `max ${Math.max(...ints).toFixed(3)}`);
}
// Natural SCs over many seeds: any lead ≥ 20 s before deployment is ≤ 1.0 s after SC lap 1, no position change.
{
  let cases = 0; let big = 0; let ok = true;
  for (let seed = 1; seed <= 400; seed++) {
    const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed });
    while (!race.finished) {
      const n = race.lap + 1;
      const firstSc = race.flag_state === 'SC' && race.sc_start_lap === n;
      const before = race.active_order.slice();
      const leadBefore = before.length > 1 ? race.cars[before[1]].cum_s - race.cars[before[0]].cum_s : 0;
      const pitters = new Set(race.cars.filter((c) => c.box_call).map((c) => c.slot));
      Sim.stepRaceLap(race, params);
      if (!firstSc) continue;
      cases += 1;
      const ints = race.active_order.slice(1).map((s, k) => race.cars[s].cum_s - race.cars[race.active_order[k]].cum_s);
      if (!ints.every((x) => x >= 0.5 - 1e-9 && x <= 1.0 + 1e-9)) ok = false;
      const kept = before.filter((s) => !pitters.has(s) && race.cars[s].is_active && !race.cars[s].pit_this_lap);
      const now = race.active_order.filter((s) => kept.includes(s));
      if (now.join() !== kept.join()) ok = false;
      big = Math.max(big, leadBefore);
    }
  }
  check('natural SCs: every interval 0.5–1.0 s after SC lap 1; non-pitting order unchanged', ok && cases > 100,
    `${cases} SC deployments, largest P1–P2 lead before one ${big.toFixed(1)} s`);
}

// 7. VSC freeze: non-pitting intervals move 0.0 s (≤ 0.2 s) per VSC lap; a pitting car pays 17 s.
{
  const race = Sim.createRace(params, { difficulty: 'easy', startCompound: 'medium', seed: SEED }, { incidents_off: true, force_vsc_start_lap: 12 });
  while (race.lap < 11) Sim.stepRaceLap(race, params);
  const o = race.active_order.slice();
  const lead = race.cars[o[0]].cum_s;
  race.cars[o[1]].cum_s = lead + 4.0;
  race.cars[o[2]].cum_s = lead + 10.0;
  o.slice(3).forEach((s, k) => { race.cars[s].cum_s = lead + 12 + 2 * k; });
  Sim.setPlayerBox(race, 'hard');
  const ints = (r) => r.active_order.slice(1).map((s, k) => [s, r.cars[s].cum_s - r.cars[r.active_order[k]].cum_s]);
  const beforeCum = race.cars.map((c) => c.cum_s);
  Sim.stepRaceLap(race, params);
  const p = race.player_slot;
  const leaderInc = race.cars[o[0]].cum_s - beforeCum[o[0]];
  const nonPit = o.filter((s) => s !== p);
  const incOk = nonPit.every((s) => near(race.cars[s].cum_s - beforeCum[s], leaderInc, 1e-9));
  const gaps = [o[1], o[2]].map((s) => race.cars[s].cum_s - race.cars[o[0]].cum_s);
  check('VSC lap: every non-pitting car gets the leader increment; P2/P3 gaps stay 4.0/10.0', incOk &&
    near(gaps[0], 4, 1e-9) && near(gaps[1], 10, 1e-9), `leader inc ${leaderInc.toFixed(2)} s`);
  check('VSC stop charges vsc_pit_loss_s (17 s) and the car is reinserted by cumulative time',
    race.cars[p].pit_loss_this_lap === 17 && race.cars[p].pit_laps.includes(12) &&
    race.active_order.every((s, k) => k === 0 || race.cars[s].cum_s >= race.cars[race.active_order[k - 1]].cum_s));
  const i2 = ints(race).filter(([s]) => s !== p);
  Sim.stepRaceLap(race, params);
  const i3 = new Map(ints(race));
  const compared = i2.filter(([s]) => i3.has(s) && !race.cars[s].pit_this_lap);
  check('VSC lap 2: interval change ≤ 0.2 s for non-pitting cars', compared.length >= 9 &&
    compared.every(([s, v]) => Math.abs(i3.get(s) - v) <= 0.2), `${compared.length} intervals`);
}
// Pit loss by flag on a real stop: green 23, SC 12, VSC 17 on the in-lap.
for (const [flag, ov, loss] of [['GREEN', {}, 23], ['SC', { force_sc_start_lap: 20 }, 12], ['VSC', { force_vsc_start_lap: 20 }, 17]]) {
  const { race, events } = runRace({ difficulty: 'normal', startCompound: 'medium', seed: 7 }, { incidents_off: true, ...ov }, { 20: 'hard' });
  const e = events.find((x) => x.type === 'pit_stop' && x.slot === race.player_slot);
  check(`${flag} stop on lap 20 costs ${loss} s`, e && e.lap === 20 && e.pit_loss_s === loss && e.old_compound === 'medium' && e.new_compound === 'hard');
}

// 8. Rejoin preview (model-spec-v8, worked-example-v6, rejoin-accuracy-v8; review 24 fix #1).
{
  const clone = (x) => JSON.parse(JSON.stringify(x));
  // Review 24 / worked-example-v6 case: seed 53, Normal, Soft start, lap-14 boundary, VSC lap 15, 7 known AI stops.
  const st = Sim.createRace(params, { difficulty: 'normal', startCompound: 'soft', seed: 53 });
  while (st.lap < 14) Sim.stepRaceLap(st, params);
  const wave = st.active_order.filter((x) => x !== st.player_slot && st.cars[x].box_call).length;
  const pred = Sim.rejoinPreview(st, params);
  const br = clone(st);
  Sim.setPlayerBox(br, 'medium');
  Sim.stepRaceLap(br, params);
  const actual = br.active_order.indexOf(st.player_slot) + 1;
  check('lap-15 VSC pit wave (seed 53): 7 known AI stops, preview P4, actual P4', st.flag_state === 'VSC' && wave === 7 &&
    pred.rejoin_label === 'P4' && actual === 4, `flag ${st.flag_state}, AI calls ${wave}, preview ${pred.rejoin_label}, actual P${actual}`);

  // Same projection as the Race Engineer's reference implementation (rejoin_accuracy_v8.js), on every boundary of
  // 60 seeded races (its 1,000-seed experiment is switched off with RACES=0 and its console output muted).
  const saved = [process.env.RACES, console.log];
  process.env.RACES = '0';
  console.log = () => {};
  const { rejoinPreviewV8 } = require('../race-engineer/rejoin_accuracy_v8.js');
  console.log = saved[1];
  if (saved[0] === undefined) delete process.env.RACES; else process.env.RACES = saved[0];
  let same = 0; let total = 0;
  const acc = { GREEN: [0, 0], SC: [0, 0], VSC: [0, 0] };
  for (let seed = 0; seed < 60; seed++) {
    const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'soft', seed });
    while (!race.finished && race.lap < params.race_laps - 1) {
      if (race.cars[race.player_slot].is_active) {
        const mine = Sim.rejoinPreview(race, params);
        const ref = rejoinPreviewV8(race, params);
        total += 1;
        if (mine.rejoin_position === ref.rejoin_position && Math.abs(mine.projected_player_cum_s - ref.projected_player_cum_s) < 1e-9) same += 1;
        const b2 = clone(race);
        Sim.setPlayerBox(b2, 'hard');
        Sim.stepRaceLap(b2, params);
        if (b2.cars[race.player_slot].is_active) {
          const a = acc[race.flag_state];
          a[0] += 1;
          if (Math.abs(b2.active_order.indexOf(race.player_slot) + 1 - mine.rejoin_position) <= 1) a[1] += 1;
        }
      }
      Sim.stepRaceLap(race, params);
    }
  }
  check('rejoinPreview equals the reference projection on every boundary (60 races)', total > 2000 && same === total, `${same}/${total} identical`);
  // Model's stated accuracy: ≥ 95 % within one place for every flag state.
  const pct = (f) => (acc[f][0] ? (100 * acc[f][1]) / acc[f][0] : 0);
  check('preview within 1 place of the actual position ≥ 95 % (GREEN, SC, VSC)', ['GREEN', 'SC', 'VSC'].every((f) => acc[f][0] > 50 && pct(f) >= 95),
    ['GREEN', 'SC', 'VSC'].map((f) => `${f} ${acc[f][1]}/${acc[f][0]} (${pct(f).toFixed(2)} %)`).join(', '));

  // SC queue rule: a stopper rejoins behind cars it now trails, then every interval is 0.75 s.
  const sc = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 42 }, { incidents_off: true, force_sc_start_lap: 20 });
  while (sc.lap < 19) Sim.stepRaceLap(sc, params);
  const sp = Sim.rejoinPreview(sc, params);
  const sb = clone(sc);
  Sim.setPlayerBox(sb, 'hard');
  Sim.stepRaceLap(sb, params);
  check('SC lap: preview equals the actual position with incidents off', sp.rejoin_position === sb.active_order.indexOf(sc.player_slot) + 1,
    `preview ${sp.rejoin_label}, actual P${sb.active_order.indexOf(sc.player_slot) + 1}`);
}

// 9. Engineer suggestion (worked-example-v4 cases).
{
  const base = { race_laps: 50, is_active: true };
  const a = Sim.engineerSuggestion({ ...base, current_lap: 14, flag_state: 'GREEN', tyre_compound: 'soft', tyre_age_laps: 14 }, params);
  // model-spec-v7 / worked-example-v5 case A: Box lap 15 for hard (CLIFF_WINDOW).
  check('case A: Box lap 15 for Hard (CLIFF_WINDOW)', a.action === 'box' && a.target_lap === 15 && a.compound === 'hard' && a.reason_code === 'CLIFF_WINDOW', JSON.stringify(a));
  const b = Sim.engineerSuggestion({ ...base, current_lap: 21, flag_state: 'SC', tyre_compound: 'medium', tyre_age_laps: 20 }, params);
  check('case B: Box lap 22 for Hard (SC_WINDOW)', b.action === 'box' && b.target_lap === 22 && b.compound === 'hard' && b.reason_code === 'SC_WINDOW', JSON.stringify(b));
  const c = Sim.engineerSuggestion({ ...base, current_lap: 8, flag_state: 'GREEN', tyre_compound: 'medium', tyre_age_laps: 7 }, params);
  check('case C: Stay out (BELOW_THRESHOLD)', c.action === 'stay_out' && c.compound === null && c.reason_code === 'BELOW_THRESHOLD', JSON.stringify(c));
  const r = Sim.engineerSuggestion({ ...base, is_active: false, current_lap: 30, flag_state: 'GREEN', tyre_compound: 'soft', tyre_age_laps: 30 }, params);
  check('retired → stay_out RETIRED', r.action === 'stay_out' && r.reason_code === 'RETIRED');
  const v = Sim.engineerSuggestion({ ...base, current_lap: 21, flag_state: 'VSC', tyre_compound: 'medium', tyre_age_laps: 20 }, params);
  check('VSC uses the green threshold, not SC (age 20 < 24)', v.action === 'stay_out' && v.reason_code === 'BELOW_THRESHOLD');
}

// 10. Overrides contract.
{
  const opts = { difficulty: 'normal', startCompound: 'soft', seed: 99 };
  const snap = (r) => JSON.stringify({ c: r.race.classification, l: r.race.cars.map((c) => c.lap_times), e: r.events });
  const plain = snap(runRace(opts, undefined, { 18: 'hard' }));
  check('omitted, undefined and {} overrides give the same race', plain === snap(runRace(opts, {}, { 18: 'hard' })) &&
    plain === snap(runRace({ ...opts }, undefined, { 18: 'hard' })));
  // Hooks add zero draws: the generator position after every lap is the same with and without overrides.
  const a = Sim.createRace(params, opts);
  const b = Sim.createRace(params, opts, { incidents_off: true, force_sc_start_lap: 10, force_dnf: { slot: 2, lap: 15 }, force_puncture: { slot: 3, lap: 20 } });
  let same = true;
  while (!a.finished) { Sim.stepRaceLap(a, params); Sim.stepRaceLap(b, params); if (a.rng.idx !== b.rng.idx || a.rng.mt.join() !== b.rng.mt.join()) same = false; }
  check('overrides consume exactly the reference draws (generator state equal every lap)', same);

  const sc = runRace(opts, { force_sc_start_lap: 20 });
  const w = sc.race.windows.find((x) => x.forced);
  check('?sc=20 → SC laps 20–22 (sc_duration_laps_min)', w.kind === 'SC' && w.start === 20 && w.end === 22 &&
    [19, 20, 22, 23].map((n) => Sim.isScLap(sc.race, n)).join() === 'false,true,true,false' &&
    sc.events.some((e) => e.type === 'sc_deploy' && e.lap === 20 && e.end_lap === 22 && e.slot === null));
  const vsc = runRace(opts, { force_vsc_start_lap: 30 });
  check('?vsc=30 → VSC laps 30–31', [29, 30, 31, 32].map((n) => Sim.isVscLap(vsc.race, n)).join() === 'false,true,true,false');
  check('flag_state_change events at start and restart', sc.events.some((e) => e.type === 'flag_state_change' && e.lap === 20 && e.flag_state === 'SC') &&
    sc.events.some((e) => e.type === 'flag_state_change' && e.lap === 23 && e.flag_state === 'GREEN'));

  const off = runRace(opts, { incidents_off: true });
  check('?incidents=off → no natural SC/VSC/DNF/puncture', !off.events.some((e) => ['sc_deploy', 'vsc_deploy', 'mechanical_dnf', 'puncture'].includes(e.type)));

  const dnf = runRace(opts, { incidents_off: true, force_dnf: { slot: 3, lap: 12 } });
  const c3 = dnf.race.cars[3];
  check('?dnf=3@12 → mechanical_dnf, dnf_lap 12, removed from active_order, classified after finishers',
    dnf.events.some((e) => e.type === 'mechanical_dnf' && e.slot === 3 && e.lap === 12) && c3.dnf_lap === 12 && !c3.is_active &&
    c3.race_position === null && !dnf.race.active_order.includes(3) && c3.lap_times.length === 12 &&
    dnf.race.classification[11].slot === 3);

  const pun = runRace(opts, { incidents_off: true, force_puncture: { slot: 4, lap: 10 } });
  const pe = pun.events.find((e) => e.type === 'puncture');
  const ps = pun.events.find((e) => e.type === 'pit_stop' && e.slot === 4 && e.lap === 10);
  check('?puncture=4@10 → puncture (no DNF), slow lap + 23 s stop, next harder compound, age reset',
    pe && pe.slot === 4 && pe.lap === 10 && pe.puncture_dnf === false && ps && ps.old_compound === 'medium' && ps.new_compound === 'hard' &&
    ps.pit_loss_s === params.puncture_pit_loss_s && pun.race.cars[4].puncture_count === 1 && pun.race.cars[4].is_active);
  const ref = runRace(opts, { incidents_off: true });
  const extra = pun.race.cars[4].lap_times[9] - ref.race.cars[4].lap_times[9];
  check('puncture lap costs puncture_slow_lap_s + puncture_pit_loss_s', near(extra, 45 + 23, 0.5), `${extra.toFixed(2)} s`);

  const twice = runRace(opts, { incidents_off: true, force_dnf: { slot: 6, lap: 10 }, force_puncture: { slot: 6, lap: 20 } });
  check('forced puncture on a retired car → test_override_error TARGET_ALREADY_RETIRED, race continues',
    twice.events.some((e) => e.type === 'test_override_error' && e.code === 'TARGET_ALREADY_RETIRED' && e.override_kind === 'force_puncture' && e.slot === 6 && e.lap === 20) &&
    twice.race.finished && twice.race.cars[6].puncture_count === 0);

  const under = runRace(opts, { incidents_off: true, force_sc_start_lap: 10, force_dnf: { slot: 1, lap: 11 } });
  check('forced DNF during SC keeps the flag', Sim.isScLap(under.race, 11) && Sim.isScLap(under.race, 12) && under.race.cars[1].dnf_lap === 11);

  const throws = (o) => { try { Sim.createRace(params, opts, o); return null; } catch (e) { return e; } };
  const bad = [{ force_sc_start_lap: 0 }, { force_sc_start_lap: 51 }, { force_vsc_start_lap: 2.5 }, { force_dnf: { slot: 12, lap: 3 } },
    { incidents_off: 'yes' }, { sc: 3 }, { force_sc_start_lap: 10, force_vsc_start_lap: 12 },
    { force_dnf: { slot: 2, lap: 9 }, force_puncture: { slot: 2, lap: 9 } }];
  check('invalid/conflicting overrides throw RaceTestOverrideError INVALID_TEST_OVERRIDES', bad.every((o) => {
    const e = throws(o); return e && e.name === 'RaceTestOverrideError' && e.code === 'INVALID_TEST_OVERRIDES';
  }), `${bad.length} cases`);
  check('adjacent forced SC (10–12) then VSC (13–14) is accepted', throws({ force_sc_start_lap: 10, force_vsc_start_lap: 13 }) === null);
  const frozen = Sim.createRace(params, opts, { force_sc_start_lap: 5 });
  check('overrides are stored normalized and frozen in race_state.test_overrides',
    Object.isFrozen(frozen.test_overrides) && frozen.test_overrides.force_sc_start_lap === 5 && frozen.test_overrides.incidents_off === false);

  const q = Sim.parseTestQuery('?seed=42&incidents=off&sc=20&vsc=30&dnf=3@12&puncture=VAR@9', (code) => ({ VAR: 5 })[code]);
  check('query adapter parses seed, incidents, sc, vsc, SLOT@N and CODE@N', q.seed === 42 && q.overrides.incidents_off === true &&
    q.overrides.force_sc_start_lap === 20 && q.overrides.force_vsc_start_lap === 30 && q.overrides.force_dnf.slot === 3 &&
    q.overrides.force_dnf.lap === 12 && q.overrides.force_puncture.slot === 5);
  let codeErr = null;
  try { Sim.parseTestQuery('?dnf=XXX@4', () => undefined); } catch (e) { codeErr = e; }
  check('unknown driver code → RaceTestOverrideError', codeErr && codeErr.name === 'RaceTestOverrideError' && codeErr.code === 'INVALID_TEST_OVERRIDES');
}

// 11. Same seed and inputs give the same race.
{
  const a = runRace({ difficulty: 'hard', startCompound: 'soft', seed: 42 }, undefined, { 18: 'hard' });
  const b = runRace({ difficulty: 'hard', startCompound: 'soft', seed: 42 }, undefined, { 18: 'hard' });
  check('same seed, same race', JSON.stringify(a.race.classification) === JSON.stringify(b.race.classification) &&
    JSON.stringify(a.events) === JSON.stringify(b.events));
}

// 12. Per-car and race output fields exist with the contract names.
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 1 });
  Sim.stepRaceLap(race, params);
  const carFields = ['slot', 'team_id', 'cum_s', 'last_lap_s', 'best_lap_s', 'tyre_compound', 'tyre_age_laps', 'tyre_deg_s', 'grid_position',
    'race_position', 'is_active', 'is_lapped', 'pit_laps', 'puncture_count', 'dnf_lap', 'qualifying_lap_s'];
  const raceFields = ['lap', 'race_laps', 'flag_state', 'sc_start_lap', 'sc_end_lap', 'vsc_start_lap', 'vsc_end_lap', 'active_order',
    'classification', 'race_distance_km', 'green_pit_loss_s', 'sc_pit_loss_s', 'vsc_pit_loss_s', 'degradation_level_s_per_lap',
    'degradation_level', 'sc_risk_pct', 'strategy_rows', 'test_overrides'];
  check('contract field names present', race.cars.every((c) => carFields.every((f) => f in c)) && raceFields.every((f) => f in race));
  check('team membership by slot (model-spec-v6)', Object.entries(Sim.TEAM_SLOTS).every(([t, ss]) => ss.every((s) => race.cars[s].team_id === t)));
  check('race_position 1-based and equals active_order index + 1', race.active_order.every((s, i) => race.cars[s].race_position === i + 1));
}

// 13. AI rules (design-doc-v8 §5) and results (§7).
{
  let legal = true; let lastLap = true; let races = 0;
  for (const difficulty of ['easy', 'normal', 'hard']) {
    for (let seed = 1; seed <= 200; seed++) {
      const { race, events } = runRace({ difficulty, startCompound: 'medium', seed });
      races += 1;
      const res = Sim.classifyResults(race);
      if (res.some((r) => r.slot !== race.player_slot && r.rule)) legal = false;
      if (events.some((e) => e.type === 'pit_stop' && e.lap === params.race_laps)) lastLap = false;
    }
  }
  check(`every running AI car finishes with 2 compounds (${races} races)`, legal);
  check('no stop on the last lap', lastLap);

  // HARD: every car reacts to an SC when its tyres are old enough; EASY: none react.
  for (const [difficulty, expectAll] of [['hard', true], ['easy', false]]) {
    const race = Sim.createRace(params, { difficulty, startCompound: 'medium', seed: 42 }, { incidents_off: true, force_sc_start_lap: 12 });
    while (race.lap < 11) Sim.stepRaceLap(race, params);
    const eligible = race.cars.filter((c) => !c.is_player && c.tyre_age_laps >= 3 &&
      c.tyre_age_laps >= Math.ceil(0.4 * params.compounds[c.tyre_compound].cliff_lap)).map((c) => c.slot);
    const boxing = race.cars.filter((c) => !c.is_player && c.box_call).map((c) => c.slot);
    if (expectAll) check('HARD: every SC-eligible AI car boxes on SC lap 12', eligible.length > 0 && eligible.every((s) => boxing.includes(s)),
      `eligible [${eligible}] boxing [${boxing}]`);
    else {
      const ref = Sim.createRace(params, { difficulty, startCompound: 'medium', seed: 42 }, { incidents_off: true });
      while (ref.lap < 11) Sim.stepRaceLap(ref, params);
      const refBox = ref.cars.filter((c) => !c.is_player && c.box_call).map((c) => c.slot);
      check('EASY: AI stop calls for lap 12 are the same with and without the SC', boxing.join() === refBox.join(), `[${boxing}] vs [${refBox}]`);
    }
  }
  // One-compound player is classified behind every legal running car with RULE.
  const { race } = runRace({ difficulty: 'normal', startCompound: 'medium', seed: 5 }, { incidents_off: true });
  const res = Sim.classifyResults(race);
  const me = res.find((r) => r.slot === race.player_slot);
  check('one-compound player classified last of the running cars with RULE', me.rule && me.position === race.active_order.length);
  // Score arithmetic and points.
  const run = runRace({ difficulty: 'normal', startCompound: 'medium', seed: 7 }, undefined, { 24: 'hard' });
  const r7 = Sim.classifyResults(run.race);
  const s = Sim.scoreRace(run.race, r7);
  const expect = Math.round((s.carsBeaten * 100 + s.gained * 50 + (s.targetMet ? 300 : 0)) * 1.5);
  check('score arithmetic and points table', s.total === expect && s.carsBeaten === 12 - s.position &&
    r7.slice(0, 8).every((r, i) => !r.is_active || r.points === [20, 15, 12, 10, 8, 6, 4, 2][i]) && r7.slice(8).every((r) => r.points === 0),
    `P${s.position} score ${s.total}`);
}

console.log(failures === 0 ? `\nAll tests passed${blocked ? ` (${blocked} BLOCKED, see task 23 Blockers)` : ''}.` : `\n${failures} test(s) failed.`);
process.exit(failures === 0 ? 0 : 1);

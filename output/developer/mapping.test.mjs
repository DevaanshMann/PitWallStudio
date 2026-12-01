// Mapping tests. Run: node output/developer/mapping.test.mjs
// Built from: output/race-engineer/track-mapping.md (formulas + worked example),
//   output/game-designer/design-doc-v4.md §3.5 (geometry table).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Sim = require('./sim.js');
const M = require('./mapping.js');
const params = JSON.parse(readFileSync(new URL('./params.json', import.meta.url), 'utf8'));

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures += 1;
}

// 1. Geometry matches the design's table (lengths and fractions to 4 decimals).
{
  const listed = [0.0000, 0.1554, 0.1916, 0.2309, 0.2676, 0.3085, 0.3519, 0.3977, 0.4372, 0.4793, 0.5260,
    0.5609, 0.5975, 0.6264, 0.6770, 0.7164, 0.7573, 0.8045, 0.8422, 0.8893, 0.9271, 0.9546];
  const got = M.circuitPath.cum.slice(0, -1).map((d) => d / M.circuitPath.length);
  const worst = Math.max(...got.map((f, i) => Math.abs(f - listed[i])));
  check('circuit length 3.0892', Math.abs(M.circuitPath.length - 3.0892) < 5e-5, M.circuitPath.length.toFixed(5));
  check('vertex lap fractions match design §3.5', worst < 6e-5, `max diff ${worst.toExponential(1)}`);
  check('pit lane length 0.6025', Math.abs(M.lanePath.length - 0.6025) < 5e-5, M.lanePath.length.toFixed(5));
  const q2 = M.lanePath.cum[2] / M.lanePath.length;
  check('pit box at r = 0.4086', Math.abs(q2 - M.PIT_BOX_R) < 6e-5, q2.toFixed(5));
  const entry = M.pointAt(M.circuitPath, M.pitEntryFraction);
  const exit = M.pointAt(M.circuitPath, M.pitExitFraction);
  check('pit entry fraction lands on Q0', Math.hypot(entry[0] - 0.12, entry[1] - 0.82) < 5e-4, entry.map((v) => v.toFixed(4)).join(','));
  check('pit exit fraction lands on Q4', Math.hypot(exit[0] - 0.62, exit[1] - 0.85) < 5e-4, exit.map((v) => v.toFixed(4)).join(','));
}

// 2. track-mapping.md worked example: seed 20261130, NORMAL, medium, five steps, alpha 0.4.
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 20261130 });
  for (let i = 0; i < 5; i++) Sim.stepLap(race);
  const expected = [
    [1, 458.908158, 0.400000], [5, 461.164473, 0.375482], [3, 462.767424, 0.358063],
    [0, 469.424804, 0.285720], [2, 472.198522, 0.255579], [4, 475.284800, 0.222042],
  ];
  const L = M.mapLapTime(race);
  check('L_map = 92.025258', Math.abs(L - 92.025258) < 5e-7, L.toFixed(6));
  const placed = M.placeAll(race, 0.4);
  const ok = expected.every(([slot, cum, p], i) => race.order[i] === slot &&
    Math.abs(race.cars[slot].cum - cum) < 5e-7 && Math.abs(placed.cars[slot].p - p) < 5e-7);
  check('worked example order, cum and p_i to 6 decimals', ok,
    race.order.map((s) => `${s}:${placed.cars[s].p.toFixed(6)}`).join(' '));
}

// 3. Spacing equals gap / L_map for every green-flag car pair at random alphas, many seeds.
{
  let worst = 0;
  for (let seed = 1; seed <= 50; seed++) {
    const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed, disable: { sc: true } });
    for (let lap = 0; lap < 30; lap++) {
      Sim.stepLap(race);
      const alpha = (seed * 0.37 + lap * 0.11) % 1;
      const placed = M.placeAll(race, alpha);
      const [a, b] = race.order;
      if (placed.cars[a].onPitLane || placed.cars[b].onPitLane || race.cars[a].pitThisLap || race.cars[b].pitThisLap ||
          race.cars[a].boxCall || race.cars[b].boxCall) continue;
      const want = M.frac((race.cars[b].cum - race.cars[a].cum) / placed.L_map);
      const got = M.frac(placed.cars[a].p - placed.cars[b].p);
      worst = Math.max(worst, Math.abs(got - want));
    }
  }
  check('P1–P2 spacing = gap / L_map (50 seeds × 30 laps)', worst < 1e-9, `max error ${worst.toExponential(1)}`);
}

// 4. Pit lane: the race leader boxes. It enters at pitEntryFraction, stays on the lane across the
// S/F boundary, and rejoins at pitExitFraction exactly at its cumulative-time position (no double count).
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 42, disable: { sc: true } });
  for (let i = 0; i < 9; i++) Sim.stepLap(race);
  const slot = race.order[0];
  race.cars[slot].boxCall = { compound: 'hard' };
  const L0 = M.mapLapTime(race);
  const samples = [];
  for (let a = 0; a < 1; a += 0.0005) samples.push(M.placeCar(race, slot, a, L0));
  const enteredAt = samples.findIndex((s) => s.onPitLane);
  const lastBefore = samples[enteredAt - 1];
  const first = samples[enteredAt];
  check('dot enters pit lane at pitEntryFraction (at Q0)', enteredAt > 0 && Math.abs(lastBefore.p - M.pitEntryFraction) < 0.001 &&
    Math.hypot(first.xy[0] - 0.12, first.xy[1] - 0.82) < 0.002, `p before entry ${lastBefore && lastBefore.p.toFixed(4)}`);
  const before = M.placeCar(race, slot, 0.9999, L0);
  Sim.stepLap(race);
  const after = M.placeCar(race, slot, 0, M.mapLapTime(race));
  check('still on the pit lane across the S/F boundary', before.onPitLane && after.onPitLane && after.r > before.r - 1e-3,
    `r ${before.r.toFixed(3)} → ${after.r.toFixed(3)}`);
  const L1 = M.mapLapTime(race);
  let exit = null;
  for (let a = 0; a < 1; a += 0.0005) {
    const s = M.placeCar(race, slot, a, L1);
    if (!s.onPitLane) { exit = { a, s }; break; }
  }
  const cumBased = exit && M.frac(exit.a - M.gapS(race, slot) / L1);
  check('rejoins at pitExitFraction at its cum-based position (full P_s applied once)',
    exit && Math.abs(exit.s.p - M.pitExitFraction) < 0.002 && Math.abs(exit.s.p - cumBased) < 1e-9,
    `rejoin p ${exit && exit.s.p.toFixed(4)}, cum-based p ${cumBased && cumBased.toFixed(4)}`);
}

// 5. Fastest lap, interval/gap, sc_in_this_lap.
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'soft', seed: 9, forcedScLap: 20 });
  while (race.lap < 25) Sim.stepLap(race);
  const f = M.fastestLap(race);
  const all = race.cars.flatMap((c) => c.lapTimes);
  check('fastestLap_s is the minimum completed lap', f.fastestLap_s === Math.min(...all) &&
    race.cars[f.fastestSlot].lapTimes.includes(f.fastestLap_s));
  const sumInt = race.order.slice(1).reduce((s, slot) => s + M.intervalS(race, slot), 0);
  check('intervals sum to the last car gap', Math.abs(sumInt - M.gapS(race, race.order[5])) < 1e-9);
  check('sc_in_this_lap only on scEnd', [20, 21, 22, 23].map((n) => M.scInThisLap(race, n)).join() === 'false,false,true,false');
}

console.log(failures === 0 ? '\nAll mapping tests passed.' : `\n${failures} mapping test(s) failed.`);
process.exit(failures === 0 ? 0 : 1);

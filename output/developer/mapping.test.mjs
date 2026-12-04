// Mapping tests. Run: node output/developer/mapping.test.mjs
// Built from: output/race-engineer/track-mapping-v2.md (12 active cars, lap_time_scale_s, SC/VSC gaps,
//   retirements, lapped count), track-mapping.md (unchanged v1 pit-lane and p_i rules),
//   output/game-designer/design-doc-v8.md §3.5 (geometry table).
// Rewritten for brief #3: the v1 worked example (6 cars, seed 20261130) has no v2 counterpart and is
// retired; every other v1 check is kept on the 12-car sim, and SC/VSC/DNF checks are added.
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
const step = (race) => Sim.stepRaceLap(race, params);

// 1. Geometry matches the design's table (lengths and fractions to 4 decimals). Unchanged from v1.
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

// 2. Spacing equals gap_s / lap_time_scale_s for every adjacent active pair, green, SC and VSC laps.
{
  const worst = { GREEN: 0, SC: 0, VSC: 0 };
  const seen = { GREEN: 0, SC: 0, VSC: 0 };
  for (let seed = 1; seed <= 40; seed++) {
    const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed },
      { force_sc_start_lap: 10, force_vsc_start_lap: 20 });
    for (let lap = 0; lap < 30; lap++) {
      step(race);
      const alpha = (seed * 0.37 + lap * 0.11) % 1;
      const placed = M.placeAll(race, params, alpha);
      const flag = race.flag_state;
      const byslot = new Map(placed.cars.map((c) => [c.slot, c]));
      for (let k = 1; k < race.active_order.length; k++) {
        const a = race.active_order[k - 1];
        const b = race.active_order[k];
        const ca = race.cars[a]; const cb = race.cars[b];
        if (byslot.get(a).onPitLane || byslot.get(b).onPitLane || ca.box_call || cb.box_call ||
            M.stopState(race, ca, params) || M.stopState(race, cb, params)) continue;
        const want = M.frac((cb.cum_s - ca.cum_s) / placed.lap_time_scale_s);
        const got = M.frac(byslot.get(a).p - byslot.get(b).p);
        worst[flag] = Math.max(worst[flag], Math.min(Math.abs(got - want), 1 - Math.abs(got - want)));
        seen[flag] += 1;
      }
    }
  }
  for (const f of ['GREEN', 'SC', 'VSC']) {
    check(`${f}: adjacent spacing = interval_s / lap_time_scale_s`, seen[f] > 50 && worst[f] < 1e-9,
      `${seen[f]} pairs, max error ${worst[f].toExponential(1)}`);
  }
}

// 3. Lap-time scale follows the running lap's flag; SC bunching shows as 0.75 / scale spacing.
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 42 },
    { incidents_off: true, force_sc_start_lap: 20 });
  while (race.lap < 19) step(race);
  const green = M.lapTimeScale(race, params);
  const leader = race.cars[race.active_order[0]];
  check('scale before the SC lap = leader clean lap × sc multiplier', Math.abs(green - leader.clean_lap_s * params.sc_lap_multiplier) < 1e-9,
    `${green.toFixed(3)} s`);
  step(race);
  const placed = M.placeAll(race, params, 0.5);
  const sp = placed.cars.slice(1).map((c, k) => M.frac(placed.cars[k].p - c.p) * placed.lap_time_scale_s);
  check('SC lap: dots 0.75 s apart, SC marker on the leader', sp.every((x) => Math.abs(x - 0.75) < 1e-9) &&
    placed.sc && placed.sc.p === placed.cars[0].p, `spacing ${sp[0].toFixed(3)} s`);
  while (race.lap < 22) step(race);
  check('no SC marker on the restart lap', M.placeAll(race, params, 0.5).sc === null);
}

// 4. Retired cars have no dot and are skipped in intervals.
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 3 },
    { incidents_off: true, force_dnf: { slot: 4, lap: 8 } });
  while (race.lap < 8) step(race);
  const placed = M.placeAll(race, params, 0.3);
  const i = race.active_order.length;
  check('DNF car removed from the map right after its lap', placed.cars.length === 11 && !placed.cars.some((c) => c.slot === 4) && i === 11);
  const sum = race.active_order.slice(1).reduce((s, slot) => s + M.intervalS(race, slot), 0);
  check('intervals of running cars sum to the last car gap', Math.abs(sum - M.gapS(race, race.active_order[10])) < 1e-9);
}

// 5. Pit lane (v1 rule, unchanged): the leader boxes, enters at pitEntryFraction, stays on the lane across
// S/F and rejoins at pitExitFraction at its cumulative-time position (P_s applied once).
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 42 }, { incidents_off: true });
  for (let i = 0; i < 9; i++) step(race);
  const slot = race.active_order[0];
  race.cars[slot].box_call = 'hard';
  const L0 = M.lapTimeScale(race, params);
  const samples = [];
  for (let a = 0; a < 1; a += 0.0005) samples.push(M.placeCar(race, params, slot, a, L0));
  const enteredAt = samples.findIndex((s) => s.onPitLane);
  const lastBefore = samples[enteredAt - 1];
  const first = samples[enteredAt];
  check('dot enters pit lane at pitEntryFraction (at Q0)', enteredAt > 0 && Math.abs(lastBefore.p - M.pitEntryFraction) < 0.001 &&
    Math.hypot(first.xy[0] - 0.12, first.xy[1] - 0.82) < 0.002, `p before entry ${lastBefore && lastBefore.p.toFixed(4)}`);
  const before = M.placeCar(race, params, slot, 0.9999, L0);
  step(race);
  const L1 = M.lapTimeScale(race, params);
  const after = M.placeCar(race, params, slot, 0, L1);
  check('still on the pit lane across the S/F boundary', before.onPitLane && after.onPitLane && after.r > before.r - 1e-3,
    `r ${before.r.toFixed(3)} → ${after.r.toFixed(3)}`);
  let exit = null;
  for (let a = 0; a < 1; a += 0.0005) {
    const s = M.placeCar(race, params, slot, a, L1);
    if (!s.onPitLane) { exit = { a, s }; break; }
  }
  const cumBased = exit && M.frac(exit.a - M.gapS(race, slot) / L1);
  check('rejoins at pitExitFraction at its cum-based position (full P_s applied once)',
    exit && Math.abs(exit.s.p - M.pitExitFraction) < 0.002 && Math.abs(exit.s.p - cumBased) < 1e-9,
    `rejoin p ${exit && exit.s.p.toFixed(4)}, cum-based p ${cumBased && cumBased.toFixed(4)}`);
  // Under VSC, P_s is vsc_pit_loss_s.
  const v = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 42 }, { incidents_off: true, force_vsc_start_lap: 12 });
  while (v.lap < 11) step(v);
  v.cars[5].box_call = 'hard';
  check('VSC lap: pit-lane P_s = vsc_pit_loss_s', M.stopState(v, v.cars[5], params).loss === params.vsc_pit_loss_s);
}

// 6. Fastest lap and lapped count.
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'soft', seed: 9 }, { force_sc_start_lap: 20 });
  while (race.lap < 25) step(race);
  const f = M.fastestLap(race);
  const green = race.cars.flatMap((c) => c.lap_times.filter((t, i) => c.lap_flags[i] === 'GREEN' && !c.stop_log.some((s) => s.lap === i + 1)));
  check('fastestLap_s is the minimum completed green lap', f.fastestLap_s === Math.min(...green) &&
    race.cars[f.fastestSlot].lap_times[f.lap - 1] === f.fastestLap_s);
  const L = M.lapTimeScale(race, params);
  check('lapped count = floor(gap_s / lap_time_scale_s) for every car', race.active_order.every((s) =>
    M.lapsDown(race, s, L) === Math.floor(M.gapS(race, s) / L)));
}

console.log(failures === 0 ? '\nAll mapping tests passed.' : `\n${failures} mapping test(s) failed.`);
process.exit(failures === 0 ? 0 : 1);

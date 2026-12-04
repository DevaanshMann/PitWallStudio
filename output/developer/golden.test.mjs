// Golden check: the current sim.js must produce exactly the race results of the brief #3 reference.
// Run: node output/developer/golden.test.mjs
// Built from: tasks/in-progress/23-developer-build-weekend.md (Old tests criterion) and
//   tasks/00c-brief-race-weekend.md assumption 6: the ab33796 reference is retired because brief #3
//   changes the simulation on purpose. The new reference is tools/golden/sim-brief3.js, a frozen copy of
//   sim.js at this build (sha256 in BUILD_NOTES.md). Both modules run live with identical inputs; every
//   lap time, flag window, event and classification row must be ===.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Current = require('./sim.js');
const Reference = require('./tools/golden/sim-brief3.js');
const params = JSON.parse(readFileSync(new URL('./params.json', import.meta.url), 'utf8'));

// Start tyre, player box plan (in-lap -> compound) and test overrides.
const INPUTS = [
  { name: 'soft, box L18 hard', start: 'soft', box: { 18: 'hard' }, ov: undefined },
  { name: 'medium, never box', start: 'medium', box: {}, ov: undefined },
  { name: 'medium, sc=20, box L20 soft, L38 hard', start: 'medium', box: { 20: 'soft', 38: 'hard' }, ov: { force_sc_start_lap: 20 } },
  { name: 'hard, vsc=12, box L12 medium, dnf 3@30, puncture 5@40', start: 'hard', box: { 12: 'medium' },
    ov: { force_vsc_start_lap: 12, force_dnf: { slot: 3, lap: 30 }, force_puncture: { slot: 5, lap: 40 } } },
];
const DIFFICULTIES = ['easy', 'normal', 'hard'];
const SEEDS = Array.from({ length: 20 }, (_, i) => 1 + i * 7919);

// Records everything observable.
function run(Sim, difficulty, seed, input) {
  const race = Sim.createRace(params, { difficulty, startCompound: input.start, seed }, input.ov);
  const events = [];
  while (!race.finished) {
    const n = race.lap + 1;
    if (input.box[n]) Sim.setPlayerBox(race, input.box[n]);
    events.push(...Sim.stepRaceLap(race, params).events);
  }
  return {
    laps: race.cars.map((c) => c.lap_times),
    pitLaps: race.cars.map((c) => c.pit_laps),
    windows: race.windows,
    events,
    classification: race.classification,
    results: Sim.classifyResults(race),
    strategy_rows: race.strategy_rows,
  };
}

function firstDifference(a, b, path = '') {
  if (typeof a !== typeof b) return `${path}: type ${typeof a} vs ${typeof b}`;
  if (a === null || typeof a !== 'object') return a === b ? null : `${path}: ${a} vs ${b}`;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const d = firstDifference(a[k], b[k], `${path}.${k}`);
    if (d) return d;
  }
  return null;
}

let races = 0;
let laps = 0;
let failures = 0;
for (const difficulty of DIFFICULTIES) {
  for (const input of INPUTS) {
    for (const seed of SEEDS) {
      const cur = run(Current, difficulty, seed, input);
      const ref = run(Reference, difficulty, seed, input);
      const diff = firstDifference(cur, ref);
      races += 1;
      laps += cur.laps.reduce((s, l) => s + l.length, 0);
      if (diff) {
        failures += 1;
        console.log(`FAIL  ${difficulty} seed ${seed} [${input.name}]  ${diff}`);
      }
    }
  }
}
console.log(`${failures === 0 ? 'PASS' : 'FAIL'}  golden check vs sim-brief3: ${races} races ` +
  `(${SEEDS.length} seeds × ${DIFFICULTIES.length} difficulties × ${INPUTS.length} input sets), ` +
  `${laps} car-laps, ${races - failures} identical`);
process.exit(failures === 0 ? 0 : 1);

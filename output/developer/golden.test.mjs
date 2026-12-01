// Golden check: the current sim.js must produce exactly the race results of the approved build.
// Run: node output/developer/golden.test.mjs
// Built from: tasks/in-progress/16-developer-build-broadcast.md (golden-check criterion).
// Reference: tools/golden/sim-ab33796.js, produced by
//   git show ab33796:output/developer/sim.js > output/developer/tools/golden/sim-ab33796.js
// Both modules run live with identical inputs; every lap time, stop and classification must be ===.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Current = require('./sim.js');
const Reference = require('./tools/golden/sim-ab33796.js');
const params = JSON.parse(readFileSync(new URL('./params.json', import.meta.url), 'utf8'));

// Fixed inputs: start tyre, player box plan (in-lap -> compound) and an optional forced SC lap.
const INPUTS = [
  { name: 'soft, box L18 hard', start: 'soft', box: { 18: 'hard' } },
  { name: 'medium, never box', start: 'medium', box: {} },
  { name: 'medium, sc=20, box L20 soft, box L38 hard', start: 'medium', box: { 20: 'soft', 38: 'hard' }, sc: 20 },
];
const DIFFICULTIES = ['easy', 'normal', 'hard'];
const SEEDS = Array.from({ length: 20 }, (_, i) => 1 + i * 7919);

// Records everything observable: per-lap times of every car, stops, pit laps, SC windows, classification.
function run(Sim, difficulty, seed, input) {
  const race = Sim.createRace(params, { difficulty, startCompound: input.start, seed, forcedScLap: input.sc || null });
  const laps = race.cars.map(() => []);
  while (!race.finished) {
    const n = race.lap + 1;
    if (input.box[n]) race.cars[0].boxCall = { compound: input.box[n] };
    Sim.stepLap(race);
    race.cars.forEach((c, i) => laps[i].push(c.lastLap));
  }
  return {
    laps,
    stops: race.cars.map((c) => c.stops),
    pitLaps: race.cars.map((c) => c.pitLaps),
    sc: race.scHistory,
    classification: Sim.classify(race),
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
console.log(`${failures === 0 ? 'PASS' : 'FAIL'}  golden check vs ab33796: ${races} races ` +
  `(${SEEDS.length} seeds × ${DIFFICULTIES.length} difficulties × ${INPUTS.length} input sets), ` +
  `${laps} car-laps, ${races - failures} identical`);
process.exit(failures === 0 ? 0 : 1);

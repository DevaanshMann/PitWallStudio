// Pit Wall simulation tests. Run: node output/developer/sim.test.mjs
// Built from: tasks/in-progress/04-developer-build-game.md,
//   output/race-engineer/worked-example-v3.md (expected totals), model-spec-v3.md, design-doc-v2.md §5, §7.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Sim = require('./sim.js');
const params = JSON.parse(readFileSync(new URL('./params.json', import.meta.url), 'utf8'));

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures += 1;
}

// Runs a full race; `boxPlan` maps in-lap -> next compound for the player.
function runRace(opts, boxPlan = {}) {
  const race = Sim.createRace(params, opts);
  while (!race.finished) {
    const n = race.lap + 1;
    if (boxPlan[n]) race.cars[0].boxCall = { compound: boxPlan[n] };
    Sim.stepLap(race);
  }
  return race;
}

// 1. Worked example (worked-example-v3.md): player, NORMAL, P4, no SC/traffic/noise.
const worked = [
  { name: 'M→H (25,25)', start: 'medium', box: { 25: 'hard' }, expected: 4654.4 },
  { name: 'S→M→S (17,16,17)', start: 'soft', box: { 17: 'medium', 33: 'soft' }, expected: 4637.0 },
  { name: 'S→H→S (15,20,15)', start: 'soft', box: { 15: 'hard', 35: 'soft' }, expected: 4649.1 },
];
for (const w of worked) {
  const race = runRace({ difficulty: 'normal', startCompound: w.start, seed: 1, disable: { noise: true, traffic: true, sc: true } }, w.box);
  const total = race.cars[0].cum;
  check(`worked example ${w.name}`, Math.abs(total - w.expected) <= 1, `sim ${total.toFixed(2)} s, expected ${w.expected} s, diff ${(total - w.expected).toFixed(2)} s`);
}

// 2. Grid: NORMAL puts the player P4 with 1.5 s steps (model-spec-v3).
{
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 1 });
  check('player grid slot on NORMAL', race.cars[0].gridPos === params.player_grid_slot_index_by_difficulty.normal + 1);
  check('grid starting offsets', race.gridOrder.every((s, i) => Math.abs(race.cars[s].cum - i * params.grid_gap_s_per_slot) < 1e-9));
  const hard = Sim.createRace(params, { difficulty: 'hard', startCompound: 'medium', seed: 1 });
  check('player grid slot on HARD', hard.cars[0].gridPos === params.player_grid_slot_index_by_difficulty.hard + 1);
}

// 3. Same seed and inputs give the same race (design test 12).
{
  const a = runRace({ difficulty: 'normal', startCompound: 'soft', seed: 42 }, { 18: 'hard' });
  const b = runRace({ difficulty: 'normal', startCompound: 'soft', seed: 42 }, { 18: 'hard' });
  check('same seed, same race', JSON.stringify(Sim.classify(a)) === JSON.stringify(Sim.classify(b)));
}

// 4. Forced SC and cheap stop (design tests 7–8): lap 20 is an SC lap; boxing costs sc_pit_loss_s.
{
  const opts = { difficulty: 'normal', startCompound: 'medium', seed: 42, forcedScLap: 20 };
  const stay = runRace(opts);
  const box = runRace(opts, { 20: 'hard' });
  check('forced SC starts on lap 20', stay.scHistory.some((s) => s.start === 20));
  // Same seed and same history up to lap 20: the lap-20 difference is the pit loss alone.
  const race1 = Sim.createRace(params, opts);
  const race2 = Sim.createRace(params, opts);
  let t1 = 0; let t2 = 0;
  while (race1.lap < 20) {
    if (race2.lap + 1 === 20) race2.cars[0].boxCall = { compound: 'hard' };
    Sim.stepLap(race1); Sim.stepLap(race2);
    t1 = race1.cars[0].lastLap; t2 = race2.cars[0].lastLap;
  }
  const diff = t2 - t1;
  check('SC stop costs sc_pit_loss_s', Math.abs(diff - params.sc_pit_loss_s) < 1e-9, `lap-20 delta ${diff.toFixed(3)} s`);
  check('SC stop recorded on lap 20', box.cars[0].scPitLaps.includes(20) && stay.cars[0].stops === 0);
}

// 5. One-compound player is classified last with RULE; rivals always legal (design §7, test 11).
{
  let rivalsLegal = true;
  let playerLast = true;
  for (const difficulty of ['easy', 'normal', 'hard']) {
    for (let seed = 1; seed <= 200; seed += 1) {
      const race = runRace({ difficulty, startCompound: 'medium', seed });
      const cls = Sim.classify(race);
      if (cls.some((r) => r.slot !== 0 && r.rule)) rivalsLegal = false;
      const me = cls.find((r) => r.slot === 0);
      if (!me.rule || me.pos !== 6) playerLast = false;
    }
  }
  check('rivals always use two compounds (600 races)', rivalsLegal);
  check('one-compound player classified last with RULE (600 races)', playerLast);
}

// 6. HARD: every SC-eligible rival boxes under a forced SC (design test 9).
// Lap 8 is the browser setup (task 11; the design's sc=20 has no eligible rival); lap 12 is the
// review's example. Each case must have at least one eligible rival or it fails.
for (const scLap of [8, 12]) {
  const race = Sim.createRace(params, { difficulty: 'hard', startCompound: 'medium', seed: 42, forcedScLap: scLap });
  while (race.lap < scLap - 1) Sim.stepLap(race);
  const eligible = race.cars.filter((c) => c.slot !== 0 &&
    c.age >= Math.ceil(Sim.DESIGN.scStopAgeFactor * params.compounds[c.compound].cliff_lap)).map((c) => c.slot);
  Sim.stepLap(race);
  const pitted = race.cars.filter((c) => c.pitThisLap).map((c) => c.slot);
  check(`HARD: eligible rivals box under SC on lap ${scLap}`, eligible.length >= 1 &&
    eligible.every((s) => pitted.includes(s)) && pitted.every((s) => eligible.includes(s)),
    `eligible [${eligible}] pitted [${pitted}]`);
}
// EASY: no rival reacts to the SC; stops over the SC laps match the same seed without an SC.
for (const scLap of [8, 12]) {
  const race = Sim.createRace(params, { difficulty: 'easy', startCompound: 'medium', seed: 42, forcedScLap: scLap });
  const noSc = Sim.createRace(params, { difficulty: 'easy', startCompound: 'medium', seed: 42 });
  const a = []; const b = [];
  while (race.lap < scLap + params.sc_duration_laps - 1) {
    Sim.stepLap(race); Sim.stepLap(noSc);
    if (race.lap >= scLap) {
      a.push(race.cars.filter((c) => c.pitThisLap).map((c) => c.slot));
      b.push(noSc.cars.filter((c) => c.pitThisLap).map((c) => c.slot));
    }
  }
  check(`EASY: rivals ignore the SC on laps ${scLap}–${race.lap}`, JSON.stringify(a) === JSON.stringify(b),
    `with SC ${JSON.stringify(a)} without ${JSON.stringify(b)}`);
}

// 7. Score arithmetic (design §7).
{
  const race = runRace({ difficulty: 'normal', startCompound: 'medium', seed: 7 }, { 24: 'hard' });
  const cls = Sim.classify(race);
  const s = Sim.scoreRace(race, cls);
  const expect = Math.round((s.carsBeaten * 100 + s.gained * 50 + (s.targetMet ? 300 : 0)) * 1.5);
  check('score arithmetic', s.total === expect && s.carsBeaten === 6 - s.position, `P${s.position} score ${s.total}`);
}

// 8. No stop is possible on the final lap.
{
  const race = runRace({ difficulty: 'normal', startCompound: 'medium', seed: 3 }, { [params.race_laps]: 'hard' });
  check('no stop on last lap', race.cars[0].stops === 0);
}

console.log(failures === 0 ? '\nAll tests passed.' : `\n${failures} test(s) failed.`);
process.exit(failures === 0 ? 0 : 1);

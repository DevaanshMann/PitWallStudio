// Monte Carlo match. Run: node output/developer/montecarlo.test.mjs
// Built from: tasks/in-progress/23-developer-build-weekend.md (Monte Carlo criterion),
//   output/race-engineer/montecarlo-v4.md (approved rates, 5,000 races), model-spec-v6.md.
// Runs the real createRace/stepRaceLap on seeds 1–N (Normal, player M→H boxing on lap 25) and compares
// the SC/VSC race rates (±3 percentage points) and the DNF/puncture means (±0.1 per race).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Sim = require('./sim.js');
const params = JSON.parse(readFileSync(new URL('./params.json', import.meta.url), 'utf8'));

const N = 2000;
const REPORT = { sc_pct: 66.820, vsc_pct: 93.420, dnf_mean: 0.405, puncture_mean: 0.056 };
let sc = 0; let vsc = 0; let dnf = 0; let punctures = 0;
for (let seed = 1; seed <= N; seed++) {
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed });
  let hasSc = false; let hasVsc = false;
  while (!race.finished) {
    if (race.lap + 1 === 25) Sim.setPlayerBox(race, 'hard');
    for (const e of Sim.stepRaceLap(race, params).events) {
      if (e.type === 'sc_deploy') hasSc = true;
      if (e.type === 'vsc_deploy') hasVsc = true;
      if (e.type === 'mechanical_dnf') dnf += 1;
      if (e.type === 'puncture') { punctures += 1; if (e.puncture_dnf) dnf += 1; }
    }
  }
  sc += hasSc; vsc += hasVsc;
}
const got = { sc_pct: 100 * sc / N, vsc_pct: 100 * vsc / N, dnf_mean: dnf / N, puncture_mean: punctures / N };
let failures = 0;
for (const [k, tol] of [['sc_pct', 3], ['vsc_pct', 3], ['dnf_mean', 0.1], ['puncture_mean', 0.1]]) {
  const ok = Math.abs(got[k] - REPORT[k]) <= tol;
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${k} over ${N} seeds: ${got[k].toFixed(3)} (report ${REPORT[k]}, tolerance ±${tol})`);
}
process.exit(failures === 0 ? 0 : 1);

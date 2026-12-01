// Broadcast logic tests. Run: node output/developer/broadcast.test.mjs
// Built from: output/game-designer/design-doc-v4.md §3.7 (arrows), §3.8 (pop-ups, queue, battle repeat).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Sim = require('./sim.js');
const B = require('./broadcast.js');
const params = JSON.parse(readFileSync(new URL('./params.json', import.meta.url), 'utf8'));

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures += 1;
}

// Runs a race and records each boundary's pop-up items (marking every battle as shown at once).
function runRace(opts, box = {}) {
  const race = Sim.createRace(params, opts);
  const bs = B.createState(race);
  const log = [];
  while (!race.finished) {
    const n = race.lap + 1;
    if (box[n]) race.cars[0].boxCall = { compound: box[n] };
    const events = Sim.stepLap(race);
    B.updateArrows(bs, race);
    const items = B.boundaryPopups(bs, race, events);
    for (const it of items) if (it.family === 'E3') B.markBattleShown(bs, race, it, race.lap);
    log.push({ lap: race.lap, items, order: race.order.slice(), arrows: race.cars.map((c) => B.visibleArrow(bs, c.slot, race.lap)) });
  }
  return { race, log };
}

// 1. Arrows: visible at boundaries N, N+1, N+2 and gone at N+3 unless replaced.
{
  let ok = true; let seen = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const { log } = runRace({ difficulty: 'normal', startCompound: 'soft', seed }, { 16: 'hard' });
    for (let i = 1; i < log.length; i++) {
      log[i].order.forEach((slot, pos) => {
        const prev = log[i - 1].order.indexOf(slot);
        const a = log[i].arrows[slot];
        if (prev !== pos) {
          seen += 1;
          if (!a || a.k !== Math.abs(prev - pos) || a.dir !== (pos < prev ? 'up' : 'down') || a.setAt !== log[i].lap) ok = false;
        }
      });
      for (const a of log[i].arrows) if (a && !(log[i].lap - a.setAt >= 0 && log[i].lap - a.setAt <= 2)) ok = false;
    }
  }
  check('arrows: ▲k/▼k set on change, visible 3 boundaries', ok && seen > 0, `${seen} position changes checked`);
}

// 2. Battle pop-ups: interval ≤ 1.0, green flag, no PIT tags, one per boundary, repeat rule.
{
  let ok = true; let shown = 0; let repeatOk = true;
  for (let seed = 1; seed <= 60; seed++) {
    const { race, log } = runRace({ difficulty: 'normal', startCompound: 'medium', seed });
    const lastShown = {};
    for (const b of log) {
      const battles = b.items.filter((it) => it.family === 'E3');
      if (battles.length > 1) ok = false;
      for (const it of battles) {
        shown += 1;
        const [a, c] = it.pair;
        if (b.order.indexOf(c) !== b.order.indexOf(a) + 1) ok = false;
        const key = B.pairKey(a, c);
        if (lastShown[key] !== undefined && b.lap - lastShown[key] < 5) repeatOk = false;
        lastShown[key] = b.lap;
      }
    }
    if (race.scHistory.length) {
      for (const sc of race.scHistory) {
        for (const b of log) if (b.lap >= sc.start - 1 && b.lap <= sc.end && b.items.some((it) => it.family === 'E3')) ok = false;
      }
    }
  }
  check('battle pop-ups: adjacent pair, one per boundary, never on SC laps', ok && shown > 0, `${shown} battle pop-ups`);
  check('battle repeat: same pair not again within 5 boundaries', repeatOk);
}

// 3. Fastest-lap pop-ups: none for laps 1–2, strictly decreasing times, holder = mapping fastestSlot.
{
  let ok = true; let count = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const { log } = runRace({ difficulty: 'hard', startCompound: 'soft', seed }, { 14: 'medium', 30: 'soft' });
    let last = Infinity;
    for (const b of log) {
      for (const it of b.items.filter((x) => x.family === 'E4')) {
        count += 1;
        if (b.lap < 3 || !(it.time < last)) ok = false;
        last = it.time;
      }
    }
  }
  check('fastest lap: no pop-up laps 1–2, each strictly faster', ok && count > 0, `${count} pop-ups`);
}

// 4. Pit pop-ups: rivals merged into one, player separate, loss text from params.
{
  const { log } = runRace({ difficulty: 'hard', startCompound: 'medium', seed: 42, forcedScLap: 12 }, { 12: 'hard' });
  const b12 = log.find((b) => b.lap === 12);
  const e2 = b12.items.filter((it) => it.family === 'E2');
  const player = e2.find((it) => it.kind === 'E2player');
  const rival = e2.find((it) => it.kind === 'E2rival');
  check('pit pop-ups: player own, rivals merged', e2.length === 2 && player.line1 === 'PIT STOP · VAR' &&
    player.line2 === 'Medium → Hard · 12.0 s (SC)' && rival.line1 === 'PIT STOPS' && /^(\w{3} 12\.0 s \(SC\)( · )?){3} \+2$/.test(rival.line2),
    `${player && player.line2} | ${rival && rival.line2}`);
  const b11 = log.find((b) => b.lap === 11);
  check('SC deployed pop-up at the boundary before the SC lap', b11.items.some((it) => it.kind === 'E1a' && it.line2 === 'Pit loss 12 s this lap'));
  check('SC in this lap pop-up on the last SC lap only', log.filter((b) => b.items.some((it) => it.kind === 'E1b')).map((b) => b.lap).join() === '13');
}

// 5. Queue: max 3 waiting, drop lowest priority (oldest on tie), stale E3/E4, E1 pre-empts, Fast ×0.8.
{
  const q = B.createQueue();
  const it = (kind, family, priority, boundary, duration = 3) => ({ kind, family, priority, boundary, duration });
  B.enqueue(q, it('E3', 'E3', 6, 5));
  B.enqueue(q, it('E4', 'E4', 5, 5));
  B.enqueue(q, it('E2', 'E2', 3, 5));
  B.enqueue(q, it('E3p', 'E3', 4, 5));
  check('queue drops the lowest-priority item when a 4th arrives', q.waiting.map((x) => x.priority).join() === '3,4,5');
  B.newBoundary(q, 6);
  check('stale E3/E4 dropped at the next boundary', q.waiting.map((x) => x.priority).join() === '3');
  B.advance(q, 0, false, false);
  B.enqueue(q, it('E1a', 'E1', 1, 6, 4));
  check('E1 pre-empts the showing pop-up (slide-out)', q.current.phase === 'out' && q.waiting[0].family === 'E1');
  B.advance(q, 200, false, false);
  B.advance(q, 0, false, false);
  check('E1 shows next', q.current && q.current.item.family === 'E1');
  const normal = B.createQueue(); B.enqueue(normal, it('E2', 'E2', 3, 1, 3));
  const fast = B.createQueue(); B.enqueue(fast, it('E2', 'E2', 3, 1, 3));
  let tn = 0; while (B.advance(normal, 10, false, true) || normal.current) tn += 10;
  let tf = 0; while (B.advance(fast, 10, true, true) || fast.current) tf += 10;
  check('Fast speed shortens durations by 0.8', Math.abs(tf / tn - 0.8) < 0.01, `${tn} ms vs ${tf} ms`);
}

console.log(failures === 0 ? '\nAll broadcast tests passed.' : `\n${failures} broadcast test(s) failed.`);
process.exit(failures === 0 ? 0 : 1);

// Broadcast logic tests. Run: node output/developer/broadcast.test.mjs
// Built from: output/game-designer/design-doc-v8.md §3.6a (roster), §3.7/§3.7a (arrows), §3.8 (pop-ups, queue,
//   battle repeat), §3.8a (E1c, E1d, E5, E6, merging, green-only battles).
// Rewritten for brief #3: the v4 checks are kept on the 12-car sim (state names changed); the E1c/E1d/E5/E6
// and roster checks are new.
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
function runRace(opts, overrides, box = {}) {
  const race = Sim.createRace(params, opts, overrides);
  const bs = B.createState(race);
  const log = [];
  while (!race.finished) {
    const n = race.lap + 1;
    if (box[n]) Sim.setPlayerBox(race, box[n]);
    const { events } = Sim.stepRaceLap(race, params);
    B.updateArrows(bs, race);
    const items = B.boundaryPopups(bs, race, params, events);
    for (const it of items) if (it.family === 'E3') B.markBattleShown(bs, race, it, race.lap);
    log.push({ lap: race.lap, items, events, order: race.active_order.slice(),
      arrows: race.cars.map((c) => B.visibleArrow(bs, c.slot, race.lap)) });
  }
  return { race, log };
}

// 0. Roster (§3.6a / Appendix C M1): 12 distinct codes, team by model slot, player slot 5 = VAR #7.
{
  const codes = B.ROSTER.map((r) => r.code);
  check('roster: 12 distinct codes, slot order LIN OKA DEL HOL BRA VAR BAT SAA RAM FEN MOR KER',
    new Set(codes).size === 12 && codes.join(' ') === 'LIN OKA DEL HOL BRA VAR BAT SAA RAM FEN MOR KER');
  check('roster: VAR #7 Halcyon car A (player), LIN #8 Halcyon car B', B.ROSTER[5].number === 7 && B.ROSTER[5].car === 'A' &&
    B.ROSTER[0].number === 8 && B.ROSTER[0].car === 'B' && B.ROSTER[0].teamId === 'halcyon' && B.ROSTER[5].teamId === 'halcyon');
  check('roster: both cars of a team share the colour', Object.values(Sim.TEAM_SLOTS).every(([a, b]) => B.ROSTER[a].colour === B.ROSTER[b].colour));
}

// 1. Arrows: visible at boundaries N, N+1, N+2 and gone at N+3 unless replaced; none for retired cars.
{
  let ok = true; let seen = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const { log, race } = runRace({ difficulty: 'normal', startCompound: 'soft', seed }, undefined, { 16: 'hard' });
    for (let i = 1; i < log.length; i++) {
      const prev = log[i - 1].order.filter((s) => log[i].order.includes(s));
      log[i].order.forEach((slot, pos) => {
        const before = prev.indexOf(slot);
        const a = log[i].arrows[slot];
        if (before !== pos) {
          seen += 1;
          if (!a || a.k !== Math.abs(before - pos) || a.dir !== (pos < before ? 'up' : 'down') || a.setAt !== log[i].lap) ok = false;
        }
      });
      for (const a of log[i].arrows) if (a && !(log[i].lap - a.setAt >= 0 && log[i].lap - a.setAt <= 2)) ok = false;
    }
    for (const c of race.cars) if (!c.is_active && log[log.length - 1].arrows[c.slot]) ok = false;
  }
  check('arrows: ▲k/▼k set on change, visible 3 boundaries, none on retired cars', ok && seen > 0, `${seen} position changes checked`);
}

// 2. Battle pop-ups: adjacent running pair, one per boundary, green laps only (never SC or VSC), repeat rule.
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
        if (Sim.flagForLap(race, b.lap) !== 'GREEN' || Sim.flagForLap(race, b.lap + 1) !== 'GREEN') ok = false;
        if (!race.cars[a].is_active && race.cars[a].dnf_lap <= b.lap) ok = false;
        const key = B.pairKey(a, c);
        if (lastShown[key] !== undefined && b.lap - lastShown[key] < 5) repeatOk = false;
        lastShown[key] = b.lap;
      }
    }
  }
  check('battle pop-ups: adjacent pair, one per boundary, never on SC/VSC laps', ok && shown > 0, `${shown} battle pop-ups`);
  check('battle repeat: same pair not again within 5 boundaries', repeatOk);
}

// 3. Fastest-lap pop-ups: none for laps 1–2, strictly decreasing times.
{
  let ok = true; let count = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const { log } = runRace({ difficulty: 'hard', startCompound: 'soft', seed }, undefined, { 14: 'medium', 30: 'soft' });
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

// 4. Pit pop-ups, SC pop-ups (HARD, forced SC on lap 12, player boxes on lap 12).
{
  const { log } = runRace({ difficulty: 'hard', startCompound: 'medium', seed: 42 }, { incidents_off: true, force_sc_start_lap: 12 }, { 12: 'hard' });
  const b12 = log.find((b) => b.lap === 12);
  const e2 = b12.items.filter((it) => it.family === 'E2');
  const player = e2.find((it) => it.kind === 'E2player');
  const rival = e2.find((it) => it.kind === 'E2rival');
  const nRivals = b12.events.filter((e) => e.type === 'pit_stop' && e.slot !== 5).length;
  check('pit pop-ups: player own, rivals merged (3 codes then +n)', e2.length === 2 && player.line1 === 'PIT STOP · VAR' &&
    player.line2 === 'Medium → Hard · 12.0 s (SC)' && rival.line1 === 'PIT STOPS' &&
    new RegExp(`^(\\w{3} 12\\.0 s \\(SC\\)( · )?){3} \\+${nRivals - 3}$`).test(rival.line2),
    `${player && player.line2} | ${rival && rival.line2}`);
  const b11 = log.find((b) => b.lap === 11);
  check('E1a SAFETY CAR DEPLOYED at the boundary before the SC lap', b11.items.some((it) => it.kind === 'E1a' && it.line2 === 'Pit loss 12 s this lap'));
  check('E1b SAFETY CAR IN THIS LAP on the last SC lap only', log.filter((b) => b.items.some((it) => it.kind === 'E1b')).map((b) => b.lap).join() === '13');
}

// 5. VSC pop-ups E1c / E1d (forced VSC laps 20–21).
{
  const { log } = runRace({ difficulty: 'normal', startCompound: 'medium', seed: 42 }, { incidents_off: true, force_vsc_start_lap: 20 });
  const c = log.filter((b) => b.items.some((it) => it.kind === 'E1c'));
  const d = log.filter((b) => b.items.some((it) => it.kind === 'E1d'));
  check('E1c VIRTUAL SAFETY CAR at the lap-19 boundary', c.map((b) => b.lap).join() === '19' &&
    c[0].items.find((it) => it.kind === 'E1c').line2 === 'Pit loss 17 s this lap · gaps frozen');
  check('E1d VSC ENDING at the lap-20 boundary (lap 21 is the last VSC lap)', d.map((b) => b.lap).join() === '20' &&
    d[0].items.find((it) => it.kind === 'E1d').line1 === 'VSC ENDING');
  check('no battle pop-ups on the VSC boundaries', log.filter((b) => b.lap >= 19 && b.lap <= 21).every((b) => !b.items.some((it) => it.family === 'E3')));
}

// 6. E5 retirements and E6 punctures (priorities, merging, player excluded from E5).
{
  const t = runRace({ difficulty: 'normal', startCompound: 'medium', seed: 42 }, { incidents_off: true, force_dnf: { slot: 0, lap: 15 }, force_puncture: { slot: 5, lap: 25 } });
  const e5 = t.log.find((b) => b.lap === 15).items.find((it) => it.family === 'E5');
  check('E5 teammate retirement: RETIRED · LIN / Lindqvist — mechanical, priority 2', e5 && e5.line1 === 'RETIRED · LIN' &&
    e5.line2 === 'Lindqvist — mechanical' && e5.priority === 2);
  const e6 = t.log.find((b) => b.lap === 25).items.find((it) => it.family === 'E6');
  check('E6 player puncture: PUNCTURE · VAR / Medium · pitting, priority 2', e6 && e6.line1 === 'PUNCTURE · VAR' &&
    e6.line2 === 'Medium · pitting' && e6.priority === 2);
  const r = runRace({ difficulty: 'normal', startCompound: 'medium', seed: 42 }, { incidents_off: true, force_dnf: { slot: 6, lap: 10 } });
  const e5r = r.log.find((b) => b.lap === 10).items.find((it) => it.family === 'E5');
  check('E5 rival retirement priority 3', e5r && e5r.line1 === 'RETIRED · BAT' && e5r.priority === 3);
  const me = runRace({ difficulty: 'normal', startCompound: 'medium', seed: 42 }, { incidents_off: true, force_dnf: { slot: 5, lap: 10 } });
  check('player retirement makes no E5 pop-up (overlay instead)', !me.log.find((b) => b.lap === 10).items.some((it) => it.family === 'E5'));
  // Merging: build a synthetic boundary with four retirements.
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 1 }, { incidents_off: true });
  Sim.stepRaceLap(race, params);
  for (const s of [1, 2, 3, 4]) { race.cars[s].is_active = false; race.cars[s].dnf_lap = 1; }
  const items = B.boundaryPopups(B.createState(race), race, params, [1, 2, 3, 4].map((s) => ({ type: 'mechanical_dnf', lap: 1, slot: s })));
  const merged = items.find((it) => it.family === 'E5');
  check('E5 merges: RETIRED / OKA · DEL · HOL +1', merged && merged.line1 === 'RETIRED' && merged.line2 === 'OKA · DEL · HOL +1', merged && merged.line2);
}

// 7. Queue: max 3 waiting, drop lowest priority (oldest on tie), stale E3/E4, E1 pre-empts, Fast ×0.8.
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
  B.enqueue(q, it('E1c', 'E1', 1, 6, 4));
  check('E1c pre-empts the showing pop-up (slide-out)', q.current.phase === 'out' && q.waiting[0].family === 'E1');
  B.enqueue(q, it('E1d', 'E1', 1, 7, 3));
  check('only the newer of two E1 items waits', q.waiting.filter((x) => x.family === 'E1').map((x) => x.kind).join() === 'E1d');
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

// Build verification tool (not part of the game). Run: node output/developer/tools/accept-browser.mjs
// Runs the design §8 acceptance tests 1–12 as kept or rewritten in design-doc-v8 §13.2 (brief #3, task 23),
// plus best-score persistence, against output/developer/index.html in headless Chrome (file://).
// Every check asserts measured values; a test that throws records FAIL.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { launch, openPage, sleep } from './cdp.mjs';
import { AUDIO_SPY, FAKE_SPEECH } from './instrument.mjs';

const require = createRequire(import.meta.url);
const B = require('../broadcast.js');
const params = JSON.parse(readFileSync(new URL('../params.json', import.meta.url), 'utf8'));
const BASE = new URL('../index.html', import.meta.url).href;
const ME = B.PLAYER_SLOT;

const results = [];
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
function record(test, pass, evidence) { results.push({ test, pass, evidence }); log(pass ? 'PASS' : 'FAIL', test, '—', evidence); }

const txt = (id) => `document.getElementById('${id}').innerText`;
const visible = (id) => `!document.getElementById('${id}').hidden`;
const lapNow = `Number(document.getElementById('lap-counter').textContent.match(/LAP (\\d+)/)[1])`;
const onScreen = (s) => `!document.getElementById('screen-${s}').hidden`;
const towerRows = `[...document.querySelectorAll('#tower-body tr')].map(tr => ({ slot: Number(tr.dataset.slot), cells: [...tr.cells].map(c => c.innerText.trim()) }))`;
const towerMe = `[...document.querySelectorAll('#tower-body tr.me td')].map(td => td.innerText.trim())`;
const resultRows = `[...document.querySelectorAll('#result-body tr')].map(tr => ({ slot: Number(tr.dataset.slot), cells: [...tr.cells].map(c => c.innerText.trim()) }))`;
// Tower cells: Δ, P, stripe, driver, tyre, stops, INT/GAP, tags. Result cells: P, stripe, driver, team, grid→fin, gap, st, pts.
const T = { pos: 1, driver: 3, tyre: 4, stops: 5, value: 6, tags: 7 };
const R = { pos: 0, driver: 2, gridFin: 4, gap: 5, stops: 6, pts: 7 };
const hasPit = (cells) => cells[T.tags].includes('PIT');
const POINTS = [20, 15, 12, 10, 8, 6, 4, 2];

async function withPage(port, query, fn, opts = {}) {
  const b = await launch(port);
  try {
    const p = await openPage(b, BASE + query, { initScripts: [AUDIO_SPY, FAKE_SPEECH], ...opts });
    const out = await fn(p);
    if (p.errors.length) record(`console errors (${query})`, false, p.errors.join(' | '));
    const net = p.requests.filter((u) => !u.startsWith('file://'));
    if (net.length) record(`network requests (${query})`, false, net.join(' '));
    return out;
  } finally { b.proc.kill(); }
}

// Briefing → grid → START RACE → GO.
async function start(p, { difficulty = 'normal', tyre = 'medium', fast = false } = {}) {
  await p.waitFor(`document.readyState === 'complete' && !!document.querySelector('[data-compound=${tyre}]')`, 20000);
  await p.eval(`document.querySelector('input[value=${difficulty}]').click()`);
  await p.eval(`document.querySelector('[data-compound=${tyre}]').click()`);
  await p.eval(`document.getElementById('btn-grid').click()`);
  await p.eval(`document.getElementById('btn-start').click()`);
  await p.waitFor(visible('overlay-lights'), 10000);
  await p.eval(`document.getElementById('btn-go').click()`);
  if (fast) await p.eval(`document.getElementById('btn-fast').click()`);
}

// Polls until `cond`; presses STAY OUT + RESUME at once on SC/VSC overlays and returns the overlay time.
async function until(p, cond, { stayOut = true, timeout = 400000 } = {}) {
  const t0 = Date.now(); let pausedMs = 0;
  while (Date.now() - t0 < timeout) {
    if (await p.eval(cond)) return pausedMs;
    if (stayOut && await p.eval(visible('overlay-neutral'))) {
      const s = Date.now(); await p.eval(`document.getElementById('btn-neutral-stay').click()`); pausedMs += Date.now() - s;
    }
    await sleep(30);
  }
  throw new Error('timeout ' + cond);
}

// Records every radio transcript line as it appears (the card shows only the last 5).
const TRANSCRIPT_SPY = `(() => { window.__lines = []; const seen = new Set(); const ul = document.getElementById('radio');
  new MutationObserver(() => { const lis = [...ul.querySelectorAll('li')].map(li => li.querySelector('.who').textContent + ' ' + li.lastChild.textContent).reverse();
    for (const t of lis) if (!seen.has(t)) { seen.add(t); window.__lines.push(t); } }).observe(ul, { childList: true }); })()`;

// Test 1 (rewritten): Setup defaults.
async function test1() {
  await withPage(9311, '?seed=42', async (p) => {
    const setup = await p.eval(txt('screen-setup'));
    const checked = await p.eval(`document.querySelector('input[name=difficulty]:checked').value`);
    const row1 = await p.eval(`(() => { const tr = document.querySelector('#planner-body tr'); return { selected: tr.classList.contains('selected'), radio: tr.querySelector('input').checked, first: tr.querySelector('.chip').textContent }; })()`);
    const card = await p.eval(`(() => { const c = document.querySelector('.tyre-card.selected'); return { c: c.dataset.compound, tick: c.innerText.includes('✔') }; })()`);
    const enabled = await p.eval(`!document.getElementById('btn-grid').disabled`);
    const cliffs = [...setup.matchAll(/Cliff lap (\d+)/g)].map((m) => Number(m[1]));
    const want = ['soft', 'medium', 'hard'].map((c) => params.compounds[c].cliff_lap);
    record('1 Setup defaults (rewritten)', checked === 'normal' && setup.includes('Target: finish P5 or better') && row1.selected && row1.radio &&
      card.c[0].toUpperCase() === row1.first && card.tick && JSON.stringify(cliffs) === JSON.stringify(want) && enabled && !/Grid slot/.test(setup),
      `difficulty ${checked}; "Target: finish P5 or better"; planner row 1 selected ${row1.selected} (first compound ${row1.first}); card ${card.c} ✔ ${card.tick}; ` +
      `cliffs ${cliffs.join('/')}; TO THE GRID enabled ${enabled}; no grid-slot line on Screen A`);
  });
}

// Tests 2 (rewritten), 5, 10 (rewritten) and best-score persistence: one full race at Normal speed.
async function test2() {
  await withPage(9312, '?seed=42&sc=20&vsc=35&incidents=off', async (p) => {
    await start(p);
    const t0 = Date.now();
    let paused = await until(p, `${lapNow} === 50`);
    const lock = await p.eval(`[document.getElementById('lap-counter').textContent, document.getElementById('btn-box').disabled, document.getElementById('btn-box').title, document.getElementById('rejoin').textContent]`);
    record('5 Last-lap lock (kept)', lock[0] === 'LAP 50 / 50' && lock[1] === true && lock[2] === 'No stops on the last lap' && lock[3] === 'No stops on the last lap', JSON.stringify(lock));
    paused += await until(p, onScreen('result'));
    const secs = (Date.now() - t0 - paused) / 1000;
    record('2 Race length (rewritten: ?seed=42&sc=20&vsc=35&incidents=off, Normal)', Math.abs(secs - params.race_laps * 3) <= 5,
      `GO→Results ${secs.toFixed(1)} s racing (overlay time excluded ${(paused / 1000).toFixed(1)} s); expected ${params.race_laps * 3} ± 5 s`);

    await sleep(300);
    const rows = await p.eval(resultRows);
    const res = await p.eval(txt('screen-result'));
    const score = await p.eval(`[...document.querySelectorAll('#score-body tr')].map(tr => [...tr.cells].map(c => c.innerText.trim()))`);
    const me = rows.find((r) => r.slot === ME);
    const pos = Number(me.cells[R.pos].replace(/\D/g, ''));
    const running = rows.filter((r) => r.cells[R.pos] !== '—');
    const ptsOk = running.every((r, i) => Number(r.cells[R.pts]) === (POINTS[i] || 0)) && rows.filter((r) => r.cells[R.pos] === '—').every((r) => r.cells[R.pts] === '0');
    const beaten = rows.filter((r) => rows.indexOf(r) > rows.indexOf(me)).length;
    const grid = Number(me.cells[R.gridFin].split('→')[0]);
    const met = pos <= 5;
    const total = Math.round((beaten * 100 + Math.max(0, grid - pos) * 50 + (met ? 300 : 0)) * 1.5);
    const shown = Number(score[3][2].replace(/\s/g, ''));
    // Order (§7): legal running cars by the model's finishing order, then a RULE player, then DNFs.
    const order = rows.map((r) => r.cells[R.driver].includes('RULE') ? 'R' : r.cells[R.pos] === '—' ? 'D' : 'L').join('');
    record('10 End of race and scoring (rewritten)', rows.length === 12 && /^L*R?D*$/.test(order) && ptsOk && res.includes(met ? 'TARGET MET' : 'TARGET MISSED') && shown === total,
      `12 rows, order pattern ${order}; Pts ${running.map((r) => r.cells[R.pts]).join(',')}; player P${pos} (grid ${grid}), beaten ${beaten}; ` +
      `score rows ${JSON.stringify(score)}; expected total ${total}`);

    await p.send('Page.reload'); await sleep(800);
    const best = await p.eval(`document.getElementById('setup-best').textContent`);
    record('Best score persists (§7, key pitwall.best.v5.normal)', best === `Best score (NORMAL): ${total}` &&
      (await p.eval(`localStorage.getItem('pitwall.best.v5.normal')`)) === String(total), best);
  });
}

// Tests 3 and 4 (kept), with incidents off (§13.0 rerun rule).
async function test3and4() {
  await withPage(9313, '?seed=42&incidents=off', async (p) => {
    await start(p, { fast: true });
    await until(p, `${lapNow} === 10`);
    const next = await p.eval(`document.querySelector('#next-tyre-buttons .selected').dataset.next`);
    await p.eval(`document.getElementById('btn-box').click()`);
    const armed = await p.eval(`document.getElementById('btn-box').textContent`);
    await until(p, `${lapNow} === 11`);
    const row = await p.eval(towerMe);
    const stops = await p.eval(`document.getElementById('car-stops').textContent`);
    const radio = await p.eval(txt('radio'));
    record('3 Pit stop (kept)', next === 'hard' && armed.startsWith('BOX ARMED ✔') && hasPit(row) && row[T.tyre] === 'H0' && stops.startsWith('Stops 1') &&
      /Good stop\. Out in P\d+ on Hard/.test(radio),
      `next=${next}; "${armed}"; my row ${JSON.stringify(row)}; "${stops}"; radio "${radio.split('\n').find((l) => l.includes('Good stop'))}"`);

    await until(p, `${lapNow} === 12`);
    const before = await p.eval(towerMe);
    await p.key('b');
    const armed2 = await p.eval(`document.getElementById('btn-box').classList.contains('armed') && ${visible('btn-cancel-box')}`);
    await p.eval(`document.getElementById('btn-cancel-box').click()`);
    const cancelled = await p.eval(`!document.getElementById('btn-box').classList.contains('armed') && document.getElementById('btn-cancel-box').hidden`);
    await until(p, `${lapNow} === 13`);
    const after = await p.eval(towerMe);
    record('4 Cancel box (kept)', armed2 && cancelled && after[T.stops] === before[T.stops] && !hasPit(after) && after[T.tyre] === 'H2' && before[T.tyre] === 'H1',
      `armed then cancelled on L12; stops ${before[T.stops]}→${after[T.stops]}; tyre ${before[T.tyre]}→${after[T.tyre]}; tags "${after[T.tags]}"`);
  });
}

// Test 6 (rewritten: ?seed=42&incidents=off, SOFT card), Normal speed as specified.
async function test6() {
  await withPage(9314, '?seed=42&incidents=off', async (p) => {
    await start(p, { tyre: 'soft' });
    const laps = {};
    let amberAge = null; let redAge = null; let amberRadio = false;
    for (let lap = 2; lap <= 23; lap++) {
      await until(p, `${lapNow} === ${lap}`);
      const s = await p.eval(`[document.getElementById('car-tyre').innerText, document.getElementById('wear-fill').className, document.getElementById('car-last-lap').textContent, document.getElementById('radio').innerText]`);
      const age = Number(s[0].match(/age (\d+)/)[1]);
      const [m, sec] = s[2].trim().split(/\s/)[0].split(':');
      laps[age] = Number(m) * 60 + Number(sec);
      if (s[1] === 'amber' && amberAge === null) { amberAge = age; amberRadio = /Softs are \d+ laps from the cliff/.test(s[3]); }
      if (s[1] === 'red' && redAge === null) redAge = age;
    }
    const cl = params.compounds.soft.cliff_lap;
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const before = avg([cl - 4, cl - 3, cl - 2].map((a) => laps[a]));
    const after = avg([cl + 4, cl + 5, cl + 6].map((a) => laps[a]));
    record('6 Tyre cliff (rewritten)', amberAge === cl - 2 && amberRadio && redAge === cl && after > before + 0.5,
      `AMBER at age ${amberAge} (radio ${amberRadio}); RED at age ${redAge}; avg laps ${cl - 4}–${cl - 2} ${before.toFixed(3)} s vs ${cl + 4}–${cl + 6} ${after.toFixed(3)} s`);
  });
}

// Tests 7 and 8 (rewritten): ?seed=42&sc=20&incidents=off.
async function test7and8() {
  await withPage(9315, '?seed=42&sc=20&incidents=off', async (p) => {
    await start(p, { fast: true });
    await until(p, visible('overlay-neutral'), { stayOut: false });
    const lap = await p.eval(lapNow);
    const overlay = await p.eval(txt('overlay-neutral'));
    const banner = await p.eval(`document.getElementById('flag-text').textContent`);
    const radio = await p.eval(txt('radio'));
    await sleep(1500);
    const still = await p.eval(`${visible('overlay-neutral')} && ${lapNow} === 20`);
    record('7 Safety car alert (rewritten)', lap === 20 && overlay.includes('~12.0 s instead of ~23.0 s') && overlay.includes('every gap closes to about a second') &&
      overlay.includes('SC out for 3 laps') && banner === '■ SAFETY CAR — 3 LAPS LEFT' && radio.includes('SAFETY CAR, SAFETY CAR') && still,
      `paused on lap ${lap}; overlay "${overlay.replace(/\n+/g, ' / ')}"; banner "${banner}"; auto-paused 1.5 s later: ${still}`);
    await p.eval(`document.getElementById('btn-neutral-box').click()`);
    await until(p, `${lapNow} === 21`);
    const logLine = await p.eval(`[...document.querySelectorAll('#race-log li')].map(li => li.innerText.replace(/\\s+/g, ' ').trim()).find(t => t.startsWith('L20 PIT VAR'))`);
    await until(p, onScreen('result'));
    const res = await p.eval(txt('screen-result'));
    record('8 Cheap stop under SC (rewritten)', /^L20 PIT VAR ► Medium → Hard · 12\.0 s \(SC\)$/.test(logLine || '') &&
      res.includes(`stop under safety car on lap 20 saved ~${params.pit_loss_s - params.sc_pit_loss_s}s`),
      `log "${logLine}"; result line "${res.split('\n').find((l) => l.startsWith('YOUR RACE'))}"`);
  });
}

// Test 9 (rewritten): HARD and EASY with ?seed=42&sc=20&incidents=off; EASY compared with the no-SC run.
async function pitWatch(port, difficulty, query) {
  return withPage(port, query, async (p) => {
    await start(p, { difficulty, fast: true });
    await p.eval(TRANSCRIPT_SPY);
    if (query.includes('sc=')) await until(p, visible('overlay-neutral'), { stayOut: false });
    else await until(p, `${lapNow} === 20`);
    const before = await p.eval(towerRows);
    if (query.includes('sc=')) await p.eval(`document.getElementById('btn-neutral-stay').click()`);
    await until(p, `${lapNow} === 21`);
    const after = await p.eval(towerRows);
    const lines = await p.eval('window.__lines');
    return { before, pitted: after.filter((r) => hasPit(r.cells)).map((r) => r.slot).sort((a, b) => a - b), lines };
  });
}

async function test9() {
  const [hard, easy, easyRef] = await Promise.all([
    pitWatch(9316, 'hard', '?seed=42&sc=20&incidents=off'),
    pitWatch(9317, 'easy', '?seed=42&sc=20&incidents=off'),
    pitWatch(9318, 'easy', '?seed=42&incidents=off'),
  ]);
  const byLetter = { S: 'soft', M: 'medium', H: 'hard' };
  const left = params.race_laps - 19;
  const eligible = hard.before.filter((r) => r.slot !== ME).filter((r) => {
    const age = Number(r.cells[T.tyre].slice(1));
    return age >= 3 && age >= Math.ceil(0.4 * params.compounds[byLetter[r.cells[T.tyre][0]]].cliff_lap) && left > 5;
  }).map((r) => r.slot).sort((a, b) => a - b);
  const radioFor = (slot) => hard.lines.some((l) => l.includes(`${B.ROSTER[slot].short} (${B.ROSTER[slot].last}) pitted:`) && l.endsWith('(under SC)'));
  const missing = eligible.filter((s) => !radioFor(s));
  const extra = hard.pitted.filter((s) => s !== ME && !eligible.includes(s));
  record('9a AI cars react to SC — HARD (rewritten)', eligible.length >= 1 && eligible.every((s) => hard.pitted.includes(s)) && missing.length === 0,
    `tower at the lap-19 boundary ${JSON.stringify(hard.before.map((r) => `${r.cells[T.driver].slice(0, 3)} ${r.cells[T.tyre]}`))}; ` +
    `eligible ${eligible.map((s) => B.ROSTER[s].code)}; PIT after lap 20 ${hard.pitted.map((s) => B.ROSTER[s].code)} (not SC-eligible but due anyway: ${extra.map((s) => B.ROSTER[s].code).join(',') || 'none'}); R13 "(under SC)" missing for ${JSON.stringify(missing)}`);
  record('9b AI cars ignore SC — EASY (rewritten): lap-20 stops equal the no-SC run', JSON.stringify(easy.pitted) === JSON.stringify(easyRef.pitted) &&
    !easy.lines.some((l) => l.includes('(under SC)')),
    `EASY with SC pitted ${JSON.stringify(easy.pitted.map((s) => B.ROSTER[s].code))} vs without ${JSON.stringify(easyRef.pitted.map((s) => B.ROSTER[s].code))}; "(under SC)" lines ${easy.lines.filter((l) => l.includes('(under SC)')).length}`);
}

// Test 11 (rewritten): NORMAL, ?seed=42&incidents=off, MEDIUM, never box.
async function test11() {
  await withPage(9319, '?seed=42&incidents=off', async (p) => {
    await start(p, { fast: true });
    await until(p, onScreen('result'));
    await sleep(200);
    const rows = await p.eval(resultRows);
    const res = await p.eval(txt('screen-result'));
    const i = rows.findIndex((r) => r.slot === ME);
    const me = rows[i];
    const legalAbove = rows.slice(0, i).every((r) => r.cells[R.pos] !== '—' && !r.cells[R.driver].includes('RULE'));
    const dnfBelow = rows.slice(i + 1).every((r) => r.cells[R.pos] === '—');
    const aiRule = rows.filter((r) => r.slot !== ME && r.cells[R.driver].includes('RULE')).length;
    record('11 2-compound rule (rewritten)', me.cells[R.driver].includes('RULE') && me.cells[R.pts] === '0' && legalAbove && dnfBelow && aiRule === 0 &&
      res.includes('TARGET MISSED') && res.includes('YOUR RACE: Classified last: only one compound used.'),
      `my row ${i + 1} of ${rows.length}: ${JSON.stringify(me.cells)}; legal cars above ${legalAbove}; only DNFs below ${dnfBelow}; AI RULE rows ${aiRule}`);
  });
}

// Test 12 (kept): two identical races with ?seed=42 (incidents on), same tyre and box laps.
async function test12run(port) {
  return withPage(port, '?seed=42', async (p) => {
    await start(p, { fast: true });
    await until(p, `${lapNow} === 15`);
    await p.eval(`document.getElementById('btn-box').click()`);
    await until(p, onScreen('result'));
    await sleep(200);
    return JSON.stringify(await p.eval(resultRows));
  });
}

const guard = (name, fn) => fn().catch((e) => record(`${name} (error)`, false, (e.stack || e.message).split('\n').slice(0, 2).join(' ')));
await Promise.all([guard('1', test1), guard('2/5/10', test2), guard('3/4', test3and4), guard('6', test6)]);
await Promise.all([guard('7/8', test7and8), guard('9', test9), guard('11', test11)]);
const [c1, c2] = await Promise.all([test12run(9320), test12run(9321)]).catch((e) => { record('12 (error)', false, e.message); return [null, null]; });
if (c1 !== null) record('12 Same seed, same race (kept)', c1 === c2 && JSON.parse(c1).length === 12, c1 === c2 ? `classification tables identical: ${c1}` : `${c1}\n${c2}`);

console.log('\nSUMMARY');
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.test}`);
process.exit(results.length > 0 && results.every((r) => r.pass) ? 0 : 1);

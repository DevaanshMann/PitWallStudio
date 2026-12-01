// Build verification tool (not part of the game). Run: node output/developer/tools/accept-browser.mjs
// Runs design-doc-v2 §8 acceptance tests (kept unchanged in design-doc-v4) against output/developer/index.html
// in headless Chrome. v3: tower cells follow the broadcast tower columns (Δ, P, stripe, driver, tyre, stops, INT/GAP, tags).
import { readFileSync } from 'node:fs';
import { launch, openPage, sleep } from './cdp.mjs';
import { AUDIO_SPY, FAKE_SPEECH } from './instrument.mjs';

const params = JSON.parse(readFileSync(new URL('../params.json', import.meta.url), 'utf8'));

const BASE = new URL('../index.html', import.meta.url).href;
const results = [];
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
function record(test, pass, evidence) { results.push({ test, pass, evidence }); log(pass ? 'PASS' : 'FAIL', test, '—', evidence); }

const txt = (id) => `document.getElementById('${id}').innerText`;
const hidden = (id) => `document.getElementById('${id}').hidden`;
const lapNow = `Number(document.getElementById('lap-counter').textContent.match(/LAP (\\d+)/)[1])`;
const onScreen = (s) => `!document.getElementById('screen-${s}').hidden`;
const towerMe = `[...document.querySelectorAll('#tower-body tr.me td')].map(td=>td.innerText.trim())`;
// Broadcast tower cell indexes.
const T = { pos: 1, driver: 3, tyre: 4, stops: 5, value: 6, tags: 7 };
const hasPit = (row) => row[T.tags].includes('PIT');

async function withPage(port, query, fn) {
  const b = await launch(port);
  try {
    const p = await openPage(b, BASE + query, { initScripts: [AUDIO_SPY, FAKE_SPEECH] });
    await fn(p);
    if (p.errors.length) record(`console errors (${query})`, false, p.errors.join(' | '));
    const net = p.requests.filter((u) => !u.startsWith('file://'));
    if (net.length) record(`network requests (${query})`, false, net.join(' '));
    return p;
  } finally { b.proc.kill(); }
}

async function start(p, { difficulty = 'normal', tyre = 'medium' } = {}) {
  await p.eval(`document.querySelector('input[value=${difficulty}]').click()`);
  await p.eval(`document.querySelector('[data-compound=${tyre}]').click()`);
  await p.eval(`document.getElementById('btn-start').click()`);
  await sleep(100);
  await p.eval(`document.getElementById('btn-go').click()`);
}

// Polls until `cond`; auto-presses STAY OUT on SC overlays and returns paused ms.
async function until(p, cond, { stayOut = true, timeout = 400000 } = {}) {
  const t0 = Date.now(); let pausedMs = 0;
  while (Date.now() - t0 < timeout) {
    if (await p.eval(cond)) return pausedMs;
    if (stayOut && await p.eval(`!document.getElementById('overlay-sc').hidden`)) {
      const s = Date.now(); await p.eval(`document.getElementById('btn-sc-stay').click()`); pausedMs += Date.now() - s;
    }
    await sleep(40);
  }
  throw new Error('timeout ' + cond);
}

// Test 1, 2, 5, 10, 11 and best-score persistence: one full NORMAL race at Normal speed, no box.
async function fullRace() {
  let cls1;
  await withPage(9311, '?seed=42', async (p) => {
    const setup = await p.eval(txt('screen-setup'));
    const checked = await p.eval(`document.querySelector('input[name=difficulty]:checked').value + '/' + document.querySelector('.tyre-card.selected').dataset.compound`);
    const startEnabled = await p.eval(`!document.getElementById('btn-start').disabled`);
    record('1 Setup defaults', checked === 'normal/medium' && setup.includes('Target: finish P2 or better') && setup.includes('Grid slot: P4') &&
      /Cliff: lap 15[\s\S]*Cliff: lap 25[\s\S]*Cliff: lap 36/.test(setup) && startEnabled && p.errors.length === 0,
      `selected ${checked}; "Target: finish P2 or better"; "Grid slot: P4"; cliffs 15/25/36; START enabled; errors ${p.errors.length}`);

    await p.eval(`document.getElementById('btn-start').click()`);
    await sleep(100);
    const t0 = Date.now();
    await p.eval(`document.getElementById('btn-go').click()`);
    // Run to lap 50, checking the last-lap lock while SC pauses are skipped instantly.
    let paused = await until(p, `${lapNow} === 50`);
    const lock = await p.eval(`[document.getElementById('lap-counter').textContent, document.getElementById('btn-box').disabled, document.getElementById('btn-box').title]`);
    record('5 Last-lap lock', lock[0] === 'LAP 50 / 50' && lock[1] === true && lock[2] === 'No stops on the last lap', JSON.stringify(lock));
    paused += await until(p, onScreen('result'));
    const secs = (Date.now() - t0 - paused) / 1000;
    record('2 Race length', Math.abs(secs - 150) <= 5, `GO→Result ${secs.toFixed(1)} s racing (SC pause excluded ${(paused / 1000).toFixed(1)} s)`);

    const res = await p.eval(txt('screen-result'));
    const rows = await p.eval(`[...document.querySelectorAll('#result-body tr')].map(tr=>[...tr.cells].map(c=>c.innerText.trim()))`);
    cls1 = JSON.stringify(rows);
    const last = rows[rows.length - 1];
    const ruleRows = rows.filter((r) => r[6] === 'RULE');
    record('11 2-compound rule', last[1].includes('Varga') && last[6] === 'RULE' && ruleRows.length === 1 &&
      res.includes('TARGET MISSED') && res.includes('YOUR RACE: Classified last: only one compound used.'),
      `last row ${JSON.stringify(last)}; RULE rows ${ruleRows.length}; banner ${res.split('\n')[0]}`);

    // Test 10: ordering and score arithmetic.
    const times = rows.slice(0, 5).map((r) => r[2]);
    const sorted = times.every((t, i) => i === 0 || t >= times[i - 1]);
    const score = await p.eval(`[...document.querySelectorAll('#score-body tr')].map(tr=>[...tr.cells].map(c=>c.innerText.trim()))`);
    const me = rows.find((r) => r[1].includes('Varga'));
    const beaten = rows.filter((r) => Number(r[0]) > Number(me[0])).length;
    const gained = Math.max(0, 4 - Number(me[0]));
    const target = Number(me[0]) <= 2 ? 300 : 0;
    const total = Math.round((beaten * 100 + gained * 50 + target) * 1.5);
    record('10 End of race and scoring', rows.length === 6 && sorted && res.includes(Number(me[0]) <= 2 ? 'TARGET MET' : 'TARGET MISSED') &&
      Number(score[4][2].replace(/\s/g, '')) === total, `6 rows, legal cars ordered by time; player P${me[0]}; score rows ${JSON.stringify(score)}; expected total ${total}`);

    // Best-score persistence: reload the page and read Screen A.
    await p.send('Page.reload'); await sleep(800);
    const best = await p.eval(`document.getElementById('setup-best').textContent`);
    record('Best score persists (§7)', best === `Best score (NORMAL): ${total}`, best);
  });
  return cls1;
}

// Test 12: second identical race (same seed, no box) at Fast speed.
async function sameSeed() {
  let cls2;
  await withPage(9312, '?seed=42', async (p) => {
    await start(p);
    await p.key('f');
    await until(p, onScreen('result'));
    cls2 = JSON.stringify(await p.eval(`[...document.querySelectorAll('#result-body tr')].map(tr=>[...tr.cells].map(c=>c.innerText.trim()))`));
  });
  return cls2;
}

// Tests 3, 4 at Fast speed.
async function pitAndCancel() {
  await withPage(9313, '?seed=42', async (p) => {
    await start(p);
    await p.key('f');
    await until(p, `${lapNow} === 10`);
    const next = await p.eval(`document.querySelector('#next-tyre-buttons .selected').dataset.next`);
    await p.key('b');
    const armed = await p.eval(`!document.getElementById('box-armed').hidden && document.getElementById('box-armed').innerText`);
    await until(p, `${lapNow} === 11`);
    const row = await p.eval(towerMe);
    const stops = await p.eval(`document.getElementById('car-stops').textContent`);
    const radio = await p.eval(txt('radio'));
    record('3 Pit stop', next === 'hard' && armed && armed.includes('BOX ARMED ✔') && hasPit(row) && row[T.tyre] === 'H0' && stops.startsWith('1') && /Good stop\. Out in P\d on Hard/.test(radio),
      `next=${next}; armed "${armed && armed.split('\n')[0]}"; my row ${JSON.stringify(row)}; stops "${stops}"; radio "${radio.split('\n').find((l) => l.includes('Good stop'))}"`);

    await until(p, `${lapNow} === 12`);
    const before = await p.eval(towerMe);
    await p.key('b');
    const armed2 = await p.eval(`!document.getElementById('box-armed').hidden`);
    await p.eval(`document.getElementById('btn-cancel-box').click()`);
    const cancelled = await p.eval(`document.getElementById('box-armed').hidden && !document.getElementById('btn-box').hidden`);
    await until(p, `${lapNow} === 13`);
    const after = await p.eval(towerMe);
    record('4 Cancel box', armed2 && cancelled && after[T.stops] === before[T.stops] && !hasPit(after) && after[T.tyre] === 'H2' && before[T.tyre] === 'H1',
      `armed then cancelled on L12; stops ${before[T.stops]}→${after[T.stops]}; tyre ${before[T.tyre]}→${after[T.tyre]}; tags "${after[T.tags]}"`);
  });
}

// Test 6 at Normal speed (as specified), SOFT, no stops.
async function cliff() {
  await withPage(9314, '?seed=42', async (p) => {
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
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const before = avg([11, 12, 13].map((a) => laps[a]));
    const after = avg([19, 20, 21].map((a) => laps[a]));
    record('6 Tyre cliff', amberAge === 13 && amberRadio && redAge === 15 && after > before + 0.5,
      `AMBER at age ${amberAge} (radio ${amberRadio}); RED at age ${redAge}; avg laps 11–13 ${before.toFixed(3)} s vs 19–21 ${after.toFixed(3)} s`);
  });
}

// Tests 7, 8: two runs with ?seed=42&sc=20, one boxes under SC, one stays out.
async function scRun(port, box) {
  const out = {};
  await withPage(port, '?seed=42&sc=20', async (p) => {
    await start(p);
    await p.key('f');
    await until(p, `!document.getElementById('overlay-sc').hidden`, { stayOut: false });
    out.lapCounter = await p.eval(`document.getElementById('lap-counter').textContent`);
    out.overlay = await p.eval(txt('overlay-sc'));
    out.flag = await p.eval(`document.getElementById('flag-status').textContent`);
    out.radio = await p.eval(txt('radio'));
    await sleep(1500);
    out.stillPaused = await p.eval(`!document.getElementById('overlay-sc').hidden && ${lapNow} === 20`);
    await p.eval(`document.getElementById('${box ? 'btn-sc-box' : 'btn-sc-stay'}').click()`);
    await until(p, `${lapNow} === 21`);
    out.lap20 = await p.eval(`document.getElementById('car-last-lap').textContent`);
    await until(p, onScreen('result'));
    out.result = await p.eval(txt('screen-result'));
  });
  return out;
}

// Test 9 setup (task 11, replaces the design's literal sc=20, where no rival is eligible):
// ?seed=42&sc=8 puts the three soft starters past ⌈0.4 × cliff⌉ and keeps both medium starters below it.
const SC9_LAP = 8;
const towerRows = `[...document.querySelectorAll('#tower-body tr')].map(tr=>[...tr.cells].map(c=>c.innerText.trim()))`;

// Records the tower when lap `scLap` starts, then the PIT-tagged cars after laps scLap..scLap+2.
async function pitWatch(port, difficulty, query) {
  const out = { pits: {} };
  await withPage(port, query, async (p) => {
    await start(p, { difficulty });
    await p.key('f');
    if (query.includes('sc=')) await until(p, `!document.getElementById('overlay-sc').hidden`, { stayOut: false });
    else await until(p, `${lapNow} === ${SC9_LAP}`);
    out.lapAtSc = await p.eval(lapNow);
    out.before = await p.eval(towerRows);
    if (query.includes('sc=')) await p.eval(`document.getElementById('btn-sc-stay').click()`);
    for (let lap = SC9_LAP; lap <= SC9_LAP + 2; lap++) {
      await until(p, `${lapNow} === ${lap + 1}`);
      const rows = await p.eval(towerRows);
      out.pits[lap] = rows.filter(hasPit).map((r) => r[T.driver]);
      if (lap === SC9_LAP) { out.after = rows; out.radio = await p.eval(txt('radio')); }
    }
  });
  return out;
}

// Eligibility (design §5 rule 2) from the tower's tyre column, e.g. "S7" → soft, age 7.
function scEligible(rows) {
  const byLetter = Object.fromEntries(Object.keys(params.compounds).map((c) => [c[0].toUpperCase(), c]));
  return rows.filter((r) => !r[T.driver].startsWith('VAR')).filter((r) => {
    const compound = byLetter[r[T.tyre][0]];
    return Number(r[T.tyre].slice(1)) >= Math.ceil(0.4 * params.compounds[compound].cliff_lap);
  }).map((r) => r[T.driver]);
}

// Tower driver cell "OKA Okafor" → the v2 radio wording "Vireo (Okafor) pitted: …".
const TEAM_BY_CODE = { OKA: 'Vireo', DEL: 'Kestrel', HOL: 'Ardent', BRA: 'Corvid', MOR: 'Talon' };
function scRadioLine(name) {
  const [, code, surname] = name.match(/^(\w{3}) (\S+)/);
  return new RegExp(`${TEAM_BY_CODE[code]} \\(${surname}\\) pitted: \\w+ → \\w+ \\(under SC\\)`);
}

const [cls1, cls2, , , stay, boxed, hard, easySc, easyNoSc] = await Promise.all([
  fullRace(), sameSeed(), pitAndCancel(), cliff(), scRun(9315, false), scRun(9316, true),
  pitWatch(9317, 'hard', `?seed=42&sc=${SC9_LAP}`), pitWatch(9318, 'easy', `?seed=42&sc=${SC9_LAP}`), pitWatch(9319, 'easy', '?seed=42'),
]);

record('7 Safety car alert', stay.overlay.includes('~12s') && stay.overlay.includes('~23s') && /■ SAFETY CAR — \d laps left/.test(stay.flag) &&
  stay.radio.includes('SAFETY CAR, SAFETY CAR') && stay.stillPaused,
  `paused on ${stay.lapCounter}; overlay "${stay.overlay.replace(/\n+/g, ' / ')}"; flag "${stay.flag}"; auto-paused 1.5 s later: ${stay.stillPaused}`);
const sec = (s) => { const [m, x] = s.trim().split(/\s/)[0].split(':'); return Number(m) * 60 + Number(x); };
const delta = sec(boxed.lap20) - sec(stay.lap20);
record('8 Cheap stop under SC', Math.abs(delta - 12) < 0.5 && boxed.result.includes('stop under safety car on lap 20 saved ~11s'),
  `lap 20 boxed ${boxed.lap20.trim()} vs stayed ${stay.lap20.trim()}: +${delta.toFixed(3)} s; result line "${boxed.result.split('\n').find((l) => l.startsWith('YOUR RACE'))}"`);
{
  const eligible = scEligible(hard.before);
  const pitted = hard.pits[SC9_LAP];
  const missingRadio = eligible.filter((n) => !scRadioLine(n).test(hard.radio));
  record(`9a Rivals react to SC — HARD ?seed=42&sc=${SC9_LAP}`,
    hard.lapAtSc === SC9_LAP && eligible.length >= 1 && eligible.every((n) => pitted.includes(n)) &&
      pitted.every((n) => eligible.includes(n)) && missingRadio.length === 0,
    `SC overlay on lap ${hard.lapAtSc}; tower before ${JSON.stringify(hard.before.map((r) => `${r[T.driver]} ${r[T.tyre]}`))}; ` +
    `eligible ${JSON.stringify(eligible)}; PIT tags after lap ${SC9_LAP} ${JSON.stringify(pitted)}; ` +
    `radio "${hard.radio.split('\n').filter((l) => l.includes('under SC')).join(' / ')}"; missing radio ${JSON.stringify(missingRadio)}`);
  const same = JSON.stringify(easySc.pits) === JSON.stringify(easyNoSc.pits);
  record(`9b Rivals ignore SC — EASY ?seed=42&sc=${SC9_LAP} vs ?seed=42`,
    easySc.lapAtSc === SC9_LAP && scEligible(easySc.before).length >= 1 && same && !/under SC/.test(easySc.radio),
    `eligible-by-age on EASY ${JSON.stringify(scEligible(easySc.before))}; PIT tags laps ${SC9_LAP}–${SC9_LAP + 2} with SC ` +
    `${JSON.stringify(easySc.pits)} vs without ${JSON.stringify(easyNoSc.pits)}`);
}
record('12 Same seed, same race', cls1 === cls2, cls1 === cls2 ? 'classification tables identical' : `${cls1}\n${cls2}`);

console.log('\nSUMMARY');
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.test}`);
process.exit(results.every((r) => r.pass) ? 0 : 1);

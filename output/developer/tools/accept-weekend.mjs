// Build verification tool (not part of the game). Run: node output/developer/tools/accept-weekend.mjs
// Runs design-doc-v8 §13.1 race-weekend acceptance tests W1–W14 (W9 per design-doc-v10), plus R24: the rejoin preview
// under a same-lap VSC pit wave (review 24 fix #1, model-spec-v8, task 39) against output/developer/index.html in headless
// Chrome (file://) at a 1280×800 viewport (DPR 1), plus the task-23 "1280×800" criterion.
// Expected values come from the model (sim.js run in Node with the same inputs), params.json or the design
// text, never from the page under test. Every check asserts measured values; a test that throws records FAIL.
// ONLY=W3,W7 (comma-separated) runs a subset.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { launch, openPage, sleep } from './cdp.mjs';
import { AUDIO_SPY, FAKE_SPEECH } from './instrument.mjs';

const require = createRequire(import.meta.url);
const Sim = require('../sim.js');
const B = require('../broadcast.js');
const params = JSON.parse(readFileSync(new URL('../params.json', import.meta.url), 'utf8'));
// PITWALL_BASE=file:///…/index.html runs the same checks against another build (used to show U1/U2 fail on 2b186b8).
const BASE = process.env.PITWALL_BASE || new URL('../index.html', import.meta.url).href;
const ME = B.PLAYER_SLOT;
const code = (slot) => B.ROSTER[slot].code;

const results = [];
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
function record(test, pass, evidence) { results.push({ test, pass, evidence }); log(pass ? 'PASS' : 'FAIL', test, '—', evidence); }

const txt = (id) => `document.getElementById('${id}').innerText`;
const visible = (id) => `!document.getElementById('${id}').hidden`;
const lapNow = `Number(document.getElementById('lap-counter').textContent.match(/LAP (\\d+)/)[1])`;
const onScreen = (s) => `!document.getElementById('screen-${s}').hidden`;
const dims = `[document.documentElement.scrollWidth, document.documentElement.scrollHeight]`;
const towerRows = `[...document.querySelectorAll('#tower-body tr')].map(tr => ({ slot: Number(tr.dataset.slot), cells: [...tr.cells].map(c => c.innerText.trim()) }))`;
const logLines = `[...document.querySelectorAll('#race-log li')].map(li => li.innerText.replace(/\\s+/g, ' ').trim())`;
const resultRows = `[...document.querySelectorAll('#result-body tr')].map(tr => ({ slot: Number(tr.dataset.slot), cells: [...tr.cells].map(c => c.innerText.trim()) }))`;
const T = { pos: 1, driver: 3, tyre: 4, stops: 5, value: 6, tags: 7 };
const R = { pos: 0, driver: 2, team: 3, gridFin: 4, gap: 5, stops: 6, pts: 7 };
const num = (s) => { const m = String(s).match(/^\+?(?:(\d+):)?([\d.]+)$/); return m ? Number(m[1] || 0) * 60 + Number(m[2]) : NaN; };
const lapSec = (s) => { const [m, x] = s.trim().split(/\s/)[0].split(':'); return Number(m) * 60 + Number(x); };
const POINTS = [20, 15, 12, 10, 8, 6, 4, 2];
const label = (c) => c[0].toUpperCase() + c.slice(1);

async function withPage(port, query, fn, opts = {}) {
  const b = await launch(port);
  try {
    const p = await openPage(b, BASE + query, { initScripts: [AUDIO_SPY, FAKE_SPEECH], ...opts });
    await p.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await sleep(200);
    const out = await fn(p);
    if (p.errors.length) record(`console errors (${query})`, false, p.errors.join(' | '));
    const net = p.requests.filter((u) => !u.startsWith('file://'));
    if (net.length) record(`network requests (${query})`, false, net.join(' '));
    return out;
  } finally { b.proc.kill(); }
}

async function toGrid(p, { difficulty = 'normal', tyre = null } = {}) {
  await p.waitFor(`document.readyState === 'complete' && !!document.getElementById('btn-grid')`, 20000);
  await p.eval(`document.querySelector('input[value=${difficulty}]').click()`);
  if (tyre) await p.eval(`document.querySelector('[data-compound=${tyre}]').click()`);
  await p.eval(`document.getElementById('btn-grid').click()`);
}
async function start(p, { difficulty = 'normal', tyre = 'medium', fast = false, trusted = false } = {}) {
  await toGrid(p, { difficulty, tyre });
  if (trusted) await p.clickEl('#btn-start'); else await p.eval(`document.getElementById('btn-start').click()`);
  await p.waitFor(visible('overlay-lights'), 10000);
  await p.eval(`document.getElementById('btn-go').click()`);
  if (fast) await p.eval(`document.getElementById('btn-fast').click()`);
}
async function until(p, cond, { stayOut = true, timeout = 400000 } = {}) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await p.eval(cond)) return;
    if (stayOut && await p.eval(visible('overlay-neutral'))) await p.eval(`document.getElementById('btn-neutral-stay').click()`);
    await sleep(25);
  }
  throw new Error('timeout ' + cond);
}
// Page-side recorders.
async function startRecorder(p, snap) {
  await p.eval(`(() => { window.__rec = []; window.__recOn = true;
    const f = () => { if (!window.__recOn) return; window.__rec.push(Object.assign({ t: performance.now() }, ${snap})); requestAnimationFrame(f); };
    requestAnimationFrame(f); })()`);
}
const stopRecorder = (p) => p.eval(`(() => { window.__recOn = false; return window.__rec; })()`);
// Every radio transcript line with the lap counter when it appeared (the card shows only the last 5).
// Line text is built from its parts: innerText runs the inline-block lap/speaker spans together.
const TRANSCRIPT_SPY = `(() => { window.__lines = []; const ul = document.getElementById('radio');
  new MutationObserver(() => { const lis = [...ul.querySelectorAll('li')].map(li => li.querySelector('.who').textContent + ' ' + li.lastChild.textContent);
    const counter = Number(document.getElementById('lap-counter').textContent.match(/LAP (\\d+)/)[1]);
    for (const t of lis.reverse()) if (!window.__seen || !window.__seen.has(t)) { (window.__seen = window.__seen || new Set()).add(t); window.__lines.push({ t, counter }); } })
    .observe(ul, { childList: true }); })()`;

// Node replica with the browser's inputs.
function replica({ seed, difficulty = 'normal', tyre = 'medium', overrides, laps, box = {} }) {
  const race = Sim.createRace(params, { difficulty, startCompound: tyre, seed }, overrides);
  while (race.lap < laps && !race.finished) {
    if (box[race.lap + 1]) Sim.setPlayerBox(race, box[race.lap + 1]);
    Sim.stepRaceLap(race, params);
  }
  return race;
}

// ---------- W1 Briefing content ----------
async function w1() {
  await withPage(9601, '?seed=42', async (p) => {
    const facts = await p.eval(`['fact-distance','fact-pit-green','fact-pit-vsc','fact-pit-sc','fact-deg','fact-sc-risk'].map(id => document.getElementById(id).innerText.trim())`);
    const heads = await p.eval(`[...document.querySelectorAll('#planner thead th')].map(th => th.innerText.trim())`);
    const rows = await p.eval(`[...document.querySelectorAll('#planner-body tr')].map(tr => ({ sel: tr.classList.contains('selected'), cells: [...tr.cells].map(c => c.innerText.trim()), seq: [...tr.querySelectorAll('.chip')].map(c => c.textContent).join('') }))`);
    const card = await p.eval(`document.querySelector('.tyre-card.selected').dataset.compound + (document.querySelector('.tyre-card.selected').innerText.includes('✔') ? '✔' : '')`);
    const d = await p.eval(dims);
    const pl = Sim.pitLossByFlag(params);
    const deg = Sim.degradationLevel(params);
    const deltas = rows.map((r) => num(r.cells[6]));
    const ok = facts[0] === `${params.race_laps} laps · ${Sim.raceDistanceKm(params, 5.032).toFixed(1)} km` &&
      facts[1] === `${pl.green_pit_loss_s.toFixed(1)} s` && facts[2] === `${pl.vsc_pit_loss_s.toFixed(1)} s` && facts[3] === `${pl.sc_pit_loss_s.toFixed(1)} s` &&
      pl.green_pit_loss_s > pl.vsc_pit_loss_s && pl.vsc_pit_loss_s > pl.sc_pit_loss_s && facts[4] === deg.degradation_level &&
      facts[5] === `${Math.round(Sim.scRisk(params))} %` && rows.length >= 5 &&
      ['Strategy', 'Stops', 'Pit-lap window', 'Race time', 'Delta'].every((h) => heads.includes(h)) &&
      deltas.every((v, i) => i === 0 || v >= deltas[i - 1]) && rows[0].cells[6] === '+0.0' && rows[0].sel && card === `${{ S: 'soft', M: 'medium', H: 'hard' }[rows[0].seq[0]]}✔` &&
      d[0] <= 1280 && d[1] <= 800;
    record('W1 Briefing content (?seed=42)', ok, `facts ${JSON.stringify(facts)}; headers ${JSON.stringify(heads)}; ${rows.length} rows, deltas ${deltas.join(',')}; ` +
      `row 1 selected ${rows[0].sel}, card ${card}; scroll ${d.join('×')}`);
  });
  await withPage(9602, '?seed=20261203', async (p) => {
    const rows = await p.eval(`[...document.querySelectorAll('#planner-body tr')].map(tr => ({ seq: [...tr.querySelectorAll('.chip')].map(c => c.textContent).join('→'), cells: [...tr.cells].map(c => c.innerText.trim()) }))`);
    // worked-example-v4.md planner table for seed 20261203.
    const want = [['S→M→S', '2', 'L16–L18 / L32–L34', '+0.0'], ['S→H→S', '2', 'L14–L16 / L34–L36', '+12.1'], ['M→H', '1', 'L24–L26', '+17.4'],
      ['S→M→H', '2', 'L14–L16 / L34–L36', '+18.9'], ['M→S→H', '2', 'L19–L21 / L34–L36', '+18.9'], ['H→M→S', '2', 'L24–L26 / L39–L41', '+27.1']];
    const got = rows.map((r) => [r.seq, r.cells[3], r.cells[4], r.cells[6]]);
    record('W1 Planner rows = worked-example-v4 (?seed=20261203, NORMAL)', JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got));
  });
}

// ---------- W2 Picking the start tyre from the planner ----------
async function w2() {
  await withPage(9603, '?seed=42', async (p) => {
    const first = await p.eval(`[...document.querySelectorAll('#planner-body tr')].map(tr => tr.querySelector('.chip').textContent)`);
    const k = first.findIndex((c) => c !== first[0]);
    await p.eval(`document.querySelectorAll('#planner-body tr')[${k}].click()`);
    const after = await p.eval(`({ card: document.querySelector('.tyre-card.selected').dataset.compound, tick: document.querySelector('.tyre-card.selected').innerText.includes('✔'),
      row: [...document.querySelectorAll('#planner-body tr')].findIndex(tr => tr.classList.contains('selected')), arrow: document.querySelectorAll('#planner-body tr')[${k}].cells[1].innerText })`);
    const letters = { S: 'soft', M: 'medium', H: 'hard' };
    const unused = ['soft', 'medium', 'hard'].filter((c) => !first.map((l) => letters[l]).includes(c));
    let ownOk; let ownEv;
    if (unused.length) {
      await p.eval(`document.querySelector('[data-compound=${unused[0]}]').click()`);
      const own = await p.eval(`({ sel: document.querySelectorAll('#planner-body tr.selected').length, text: document.getElementById('planner-own').hidden ? '' : document.getElementById('planner-own').textContent })`);
      ownOk = own.sel === 0 && own.text === `Your own plan: start on ${label(unused[0])}`;
      ownEv = `card ${unused[0]} (no row starts on it): ${own.sel} rows selected, "${own.text}"`;
    } else {
      // Every compound starts some row for this seed; check that a card click selects the best row on that tyre.
      const c = letters[first[k]] === 'hard' ? 'medium' : 'hard';
      await p.eval(`document.querySelector('[data-compound=${c}]').click()`);
      const row = await p.eval(`[...document.querySelectorAll('#planner-body tr')].findIndex(tr => tr.classList.contains('selected'))`);
      ownOk = row === first.findIndex((l) => letters[l] === c);
      ownEv = `every compound starts a row for seed 42, so the "own plan" case cannot occur; card ${c} selected row ${row + 1}, the best row starting on ${c}`;
      await p.eval(`document.querySelectorAll('#planner-body tr')[${k}].click()`);
    }
    if (unused.length) await p.eval(`document.querySelectorAll('#planner-body tr')[${k}].click()`);
    await p.eval(`document.getElementById('btn-grid').click()`);
    await p.eval(`document.getElementById('btn-start').click()`);
    await p.eval(`document.getElementById('btn-go').click()`);
    await until(p, `${lapNow} === 2`);
    const me = await p.eval(`[...document.querySelectorAll('#tower-body tr.me td')].map(td => td.innerText.trim())`);
    const want = first[k];
    record('W2 Start tyre from the planner', after.card === letters[want] && after.tick && after.row === k && after.arrow.startsWith('►') && ownOk && me[T.tyre] === `${want}1`,
      `clicked row ${k + 1} (first compound ${want}): card ${after.card} ✔ ${after.tick}, row ► "${after.arrow}"; ${ownEv}; tower after lap 1 "${me[T.tyre]}"`);
  });
}

// ---------- W3 Starting grid ----------
async function w3() {
  await withPage(9604, '?seed=42', async (p) => {
    await toGrid(p);
    await sleep(500);
    const rows = await p.eval(`[...document.querySelectorAll('#grid-body tr')].map(tr => ({ slot: Number(tr.dataset.slot), me: tr.classList.contains('me'),
      stripe: !!tr.querySelector('.stripe'), cells: [...tr.cells].map(c => c.innerText.trim()) }))`);
    const q = Sim.qualifyingTimes(params, 42);
    const times = rows.map((r) => lapSec(r.cells[5]));
    const pole = times[0];
    const gapOk = [1, 5, 11].every((i) => rows[i].cells[6] === `+${(q[i].qualifying_lap_s - q[0].qualifying_lap_s).toFixed(3)}`);
    const nameOk = rows.every((r) => { const ro = B.ROSTER[r.slot]; return r.stripe && r.cells[2] === String(ro.number) && r.cells[3] === `${ro.code} ${ro.first} ${ro.last}` && r.cells[4] === ro.team; });
    const me = rows.find((r) => r.slot === ME); const tm = rows.find((r) => r.slot === 0);
    const posOk = rows.map((r) => Number(r.cells[0].replace(/\D/g, ''))).join() === '1,2,3,4,5,6,7,8,9,10,11,12';
    await p.eval(`document.getElementById('btn-start').click()`);
    await p.eval(`document.getElementById('btn-go').click()`);
    await until(p, `${lapNow} === 2`);
    const tower = (await p.eval(towerRows)).map((r) => code(r.slot)).sort().join();
    record('W3 Starting grid (?seed=42)', rows.length === 12 && nameOk && times.every((t, i) => i === 0 || t >= times[i - 1]) && rows[0].cells[6] === 'POLE' && gapOk &&
      me.me && me.cells[0].includes('►') && me.cells[8] === 'YOU' && tm.cells[8] === 'TM' && posOk && tower === rows.map((r) => code(r.slot)).sort().join(),
      `${rows.length} rows; P1 ${rows[0].cells[3]} ${rows[0].cells[5]} ${rows[0].cells[6]}; gaps P2/P6/P12 ${[1, 5, 11].map((i) => rows[i].cells[6]).join(', ')} (model ` +
      `${[1, 5, 11].map((i) => (q[i].qualifying_lap_s - q[0].qualifying_lap_s).toFixed(3)).join(', ')}); my row "${me.cells.join(' | ')}"; LIN tag ${tm.cells[8]}; Pos column 1–12 ${posOk}; lap-1 tower has the same 12 codes`);
    void pole;
  });
  await withPage(9605, '?seed=20261203', async (p) => {
    await toGrid(p);
    const rows = await p.eval(`[...document.querySelectorAll('#grid-body tr')].map(tr => ({ slot: Number(tr.dataset.slot), cells: [...tr.cells].map(c => c.innerText.trim()) }))`);
    record('W3 Grid for seed 20261203: P1 is #8 LIN (slot 0), P12 gap +2.176', rows[0].slot === 0 && rows[0].cells[0] === '1' && rows[0].cells[3].startsWith('LIN') && rows[11].cells[6] === '+2.176',
      `P1 ${rows[0].cells.slice(0, 4).join(' ')}; P12 gap ${rows[11].cells[6]}`);
  });
}

// ---------- W4 No scrollbar at 1280×800 (and the task-23 1280×800 criterion) ----------
const BOXES = { 'b-tower': [0, 84, 360, 520], 'b-map': [360, 84, 560, 520], 'b-car': [920, 84, 360, 400], 'b-pit': [920, 484, 360, 316], 'b-log': [0, 604, 460, 196], 'b-radio': [460, 604, 460, 196] };
async function w4() {
  await withPage(9606, '?seed=42&sc=5', async (p) => {
    const a = await p.eval(dims);
    await toGrid(p);
    const a2 = await p.eval(dims);
    await p.eval(`document.getElementById('btn-start').click()`);
    await p.eval(`document.getElementById('btn-go').click()`);
    await until(p, `${lapNow} === 3`);
    const b = await p.eval(dims);
    const geo = await p.eval(`(() => { const o = {}; for (const c of ${JSON.stringify(Object.keys(BOXES))}) { const r = document.querySelector('.' + c).getBoundingClientRect(); o[c] = [r.x, r.y, r.width, r.height]; } return o; })()`);
    const rowsVisible = await p.eval(`[...document.querySelectorAll('#tower-body tr')].filter(tr => { const r = tr.getBoundingClientRect(); return r.top >= 84 && r.bottom <= 604 && r.height >= 30; }).length`);
    const box = await p.eval(`(() => { const r = document.getElementById('btn-box').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()`);
    await until(p, visible('overlay-neutral'), { stayOut: false });
    const sc = await p.eval(dims);
    const overlay = await p.eval(`(() => { const r = document.getElementById('overlay-neutral').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()`);
    await p.eval(`document.getElementById('btn-neutral-stay').click()`);
    await p.eval(`document.getElementById('btn-fast').click()`);
    await until(p, onScreen('result'));
    await sleep(300);
    const c = await p.eval(dims);
    const geoOk = Object.entries(BOXES).every(([k, v]) => v.every((x, i) => Math.abs(geo[k][i] - x) <= 1));
    const fits = [a, a2, b, sc, c].every(([w, h]) => w <= 1280 && h <= 800);
    record('W4 No scrollbar at 1280×800 on A, A2, B (+ SC overlay) and C; 12 tower rows; BOX ≥ 200×56; boxes ±1 px', fits && rowsVisible === 12 &&
      box[2] >= 200 && box[3] >= 56 && box[0] >= 0 && box[1] >= 0 && box[0] + box[2] <= 1280 && box[1] + box[3] <= 800 && geoOk && overlay[2] === 520 && overlay[3] <= 300,
      `scroll A ${a.join('×')}, A2 ${a2.join('×')}, B ${b.join('×')}, B+SC overlay ${sc.join('×')}, C ${c.join('×')}; tower rows fully visible ${rowsVisible}; ` +
      `BOX ${box.map((v) => Math.round(v)).join(',')}; boxes ${JSON.stringify(geo)}; overlay ${overlay.map(Math.round).join(',')}`);
  });
}

// ---------- W5 Car panel and rejoin preview ----------
async function w5() {
  await withPage(9607, '?seed=42&incidents=off', async (p) => {
    await start(p);
    await until(p, `${lapNow} === 10`);
    await p.eval(`document.getElementById('btn-pause').click()`);
    const panel = await p.eval(`({ cliff: parseFloat(document.getElementById('wear-cliff').style.left), barW: document.querySelector('.wear').clientWidth,
      last: document.getElementById('car-last-lap').textContent, best: document.getElementById('car-best-lap').textContent,
      ahead: document.getElementById('car-ahead').textContent, behind: document.getElementById('car-behind').textContent,
      rejoin: document.getElementById('rejoin').innerText.replace(/\\s+/g, ' ').trim(), qa: window.PitWallQA.rejoin, tyre: document.getElementById('car-tyre').innerText })`);
    const rows = await p.eval(towerRows);
    const i = rows.findIndex((r) => r.slot === ME);
    const c = params.compounds.medium;
    const cliffOk = Math.abs(panel.cliff / 218 - c.cliff_lap / c.stint_life_laps) < 0.01;
    const aheadOk = panel.ahead.startsWith(`P${i} ${code(rows[i - 1].slot)}`) && Math.abs(num(panel.ahead.match(/\+([\d.]+) s/)[1]) - num(rows[i].cells[T.value])) < 0.051;
    const behindOk = panel.behind.startsWith(`P${i + 2} ${code(rows[i + 1].slot)}`) && Math.abs(num(panel.behind.match(/ ([\d.]+) s$/)[1]) - num(rows[i + 1].cells[T.value])) < 0.051;
    const rejoinOk = panel.rejoin === `Rejoin P${panel.qa} if you box now · loss ${params.pit_loss_s.toFixed(1)} s (GREEN)`;
    await p.eval(`document.getElementById('btn-box').click()`);
    await p.eval(`document.getElementById('btn-pause').click()`);
    await until(p, `${lapNow} === 11`);
    const pos = await p.eval(`Number(document.querySelector('#tower-body tr.me').cells[1].innerText)`);
    // Model replica: same rejoin value.
    const race = replica({ seed: 42, overrides: { incidents_off: true }, laps: 9 });
    const model = Sim.rejoinPreview(race, params).rejoin_position; // model-spec-v8 signature
    record('W5 Car panel and rejoin preview (lap 10)', cliffOk && /^1:\d\d\.\d{3}/.test(panel.last) && /^1:\d\d\.\d{3} \(L\d+\)$/.test(panel.best) && aheadOk && behindOk && rejoinOk &&
      panel.qa === model && Math.abs(pos - panel.qa) <= 1,
      `cliff marker at ${(panel.cliff / 218).toFixed(3)} of the bar (cliff/life ${(c.cliff_lap / c.stint_life_laps).toFixed(3)}); last "${panel.last}", best "${panel.best}"; ahead "${panel.ahead}" / behind "${panel.behind}" vs tower INT ${rows[i].cells[T.value]} / ${rows[i + 1].cells[T.value]}; ` +
      `"${panel.rejoin}", QA rejoin ${panel.qa} (model ${model}); position after boxing on lap 10: P${pos}`);
  });
}

// ---------- W6 Banner and outline under the SC; W7 gaps close; W14 reduced motion ----------
const flagSnap = `({ lap: ${lapNow}, banner: document.getElementById('flag-text').textContent, loss: document.getElementById('flag-loss').textContent,
  bg: getComputedStyle(document.getElementById('flag-banner')).backgroundColor, fg: getComputedStyle(document.getElementById('flag-banner')).color,
  track: document.querySelector('#map .track').getAttribute('stroke'), title: document.getElementById('map-title').innerText,
  overlay: !document.getElementById('overlay-neutral').hidden, paused: document.getElementById('btn-pause').textContent.includes('RESUME') || !document.getElementById('overlay-neutral').hidden,
  sugg: document.getElementById('suggestion-text').textContent })`;
async function w6() {
  await withPage(9608, '?seed=42&sc=20&incidents=off', async (p) => {
    await start(p, { fast: true });
    await startRecorder(p, flagSnap);
    await until(p, visible('overlay-neutral'), { stayOut: false });
    const at19 = await p.eval(flagSnap);
    await p.eval(`document.getElementById('btn-neutral-stay').click()`);
    await until(p, `${lapNow} === 25`);
    const frames = await stopRecorder(p);
    const byLap = (n) => frames.find((f) => f.lap === n && !f.overlay);
    const agree = frames.filter((f) => f.paused || f.overlay).every((f) => (f.banner.includes('SAFETY CAR') ? f.track === '#FFB020' : f.track === '#66738C'));
    const allAgree = frames.every((f) => (f.banner.includes('SAFETY CAR') ? f.track === '#FFB020' : f.track === '#66738C'));
    const l22 = byLap(22); const l23 = byLap(23); const l24 = byLap(24);
    record('W6 Flag banner and outline under the SC', at19.overlay && at19.lap === 20 && at19.banner === '■ SAFETY CAR — 3 LAPS LEFT' && at19.fg === 'rgb(17, 17, 17)' &&
      at19.bg === 'rgb(255, 176, 32)' && at19.loss === `Pit loss now ${params.sc_pit_loss_s.toFixed(1)} s (SC)` && at19.track === '#FFB020' && at19.title.endsWith('· SC') &&
      l22.banner === '■ SAFETY CAR IN THIS LAP' && l23.banner === '● GREEN FLAG — RESTART' && l23.track === '#66738C' && l24.banner === '● GREEN FLAG' && agree && allAgree,
      `at the lap-19 boundary (overlay open): "${at19.banner}" ${at19.fg} on ${at19.bg}, "${at19.loss}", outline ${at19.track}, title "${at19.title}"; lap 22 "${l22.banner}"; ` +
      `lap 23 "${l23.banner}" outline ${l23.track}; lap 24 "${l24.banner}"; banner and outline agree in all ${frames.length} frames: ${allAgree}`);
  });
}

async function w7() {
  await withPage(9609, '?seed=42&sc=20&incidents=off', async (p) => {
    await start(p, { fast: true });
    await until(p, visible('overlay-neutral'), { stayOut: false });
    const before = await p.eval(towerRows);
    await p.eval(`document.getElementById('btn-neutral-stay').click()`);
    await until(p, `${lapNow} === 22`);
    await p.eval(`document.getElementById('btn-pause').click()`);
    const intRows = await p.eval(towerRows);
    await p.key('g');
    const gapRows = await p.eval(towerRows);
    await p.key('g');
    // Model: exact intervals after SC lap 2 (the tower rounds to 0.1).
    const race = replica({ seed: 42, overrides: { incidents_off: true, force_sc_start_lap: 20 }, laps: 21 });
    const pitted = race.cars.filter((c) => c.pit_laps.some((l) => l >= 20)).map((c) => c.slot);
    const ints = race.active_order.slice(1).filter((s) => !pitted.includes(s)).map((s) => race.cars[s].cum_s - race.cars[race.active_order[race.active_order.indexOf(s) - 1]].cum_s);
    const shownOk = intRows.slice(1).filter((r) => !pitted.includes(r.slot)).every((r) => { const v = num(r.cells[T.value]); return v >= 0.5 && v <= 1.0; });
    const p12 = num(gapRows[11].cells[T.value]);
    const orderSame = JSON.stringify(before.map((r) => r.slot).filter((s) => !pitted.includes(s))) === JSON.stringify(intRows.map((r) => r.slot).filter((s) => !pitted.includes(s)));
    await p.eval(`document.getElementById('btn-pause').click()`);
    await until(p, `${lapNow} === 22 && parseFloat(document.getElementById('lap-progress').style.width) > 40`);
    await p.eval(`document.getElementById('btn-pause').click()`);
    const dots = await p.eval(`[...document.querySelectorAll('#map g.car')].filter(g => g.getAttribute('visibility') !== 'hidden').map(g => ({ slot: Number(g.dataset.slot), p: Number(g.querySelector('title').textContent.match(/lap fraction ([\\d.]+)/)[1]) }))`);
    const tower = (await p.eval(towerRows)).map((r) => r.slot);
    const pOf = Object.fromEntries(dots.map((d) => [d.slot, d.p]));
    const lead = pOf[tower[0]];
    const behind = tower.map((s) => ((lead - pOf[s]) % 1 + 1) % 1);
    const bunched = behind.every((v, i) => i === 0 || v >= behind[i - 1] - 1e-9) && behind[11] < 0.15;
    const sc = await p.eval(`document.querySelector('#map .sc-marker').getAttribute('visibility')`);
    record('W7 Gaps close on screen under the SC (?seed=42&sc=20&incidents=off, STAY OUT)', shownOk && ints.every((v) => v >= 0.5 && v <= 1.0) && p12 <= 11.0 && orderSame && bunched && sc === 'visible',
      `after lap 21: INT ${intRows.slice(1).map((r) => r.cells[T.value]).join(' ')} (model ${ints.map((v) => v.toFixed(2)).join(' ')}); P12 GAP ${p12}; ` +
      `order kept (pitters ${pitted.map(code).join(',') || 'none'} excluded): ${orderSame}; paused mid lap 22: dots in tower order, last car ${behind[11].toFixed(3)} lap behind the leader, SC marker ${sc}`);
  });
  // Worked-example bunching case: a lead of 20 s or more at deployment. seed 410, SC forced on lap 40 (found by a
  // Node search over seeds 1–3000 × SC laps 20/25/30/35/40 with incidents off: P1–P2 lead 20.2 s before lap 40).
  await withPage(9610, '?seed=410&sc=40&incidents=off', async (p) => {
    await start(p, { fast: true });
    await until(p, visible('overlay-neutral'), { stayOut: false });
    const before = await p.eval(towerRows);
    await p.eval(`document.getElementById('btn-neutral-stay').click()`);
    await until(p, `${lapNow} === 43`);
    await p.eval(`document.getElementById('btn-pause').click()`);
    const restart = await p.eval(towerRows);
    const banner = await p.eval(`document.getElementById('flag-text').textContent`);
    const race = replica({ seed: 410, overrides: { incidents_off: true, force_sc_start_lap: 40 }, laps: 39 });
    const lead = race.cars[race.active_order[1]].cum_s - race.cars[race.active_order[0]].cum_s;
    record('W7 A 20 s lead at deployment is ≤ 1.0 s on the restart lap (?seed=410&sc=40)', lead >= 20 && num(restart[1].cells[T.value]) <= 1.0 && banner === '● GREEN FLAG — RESTART',
      `P1–P2 lead before lap 40: model ${lead.toFixed(1)} s, tower "${before[1].cells[T.value]}"; on the restart lap 43 ("${banner}") P2 INT "${restart[1].cells[T.value]}"`);
  });
}

// ---------- W8 VSC ----------
async function w8() {
  await withPage(9611, '?seed=42&vsc=20&incidents=off', async (p) => {
    await start(p, { fast: true });
    await p.eval(TRANSCRIPT_SPY);
    await until(p, visible('overlay-neutral'), { stayOut: false });
    const ov = await p.eval(txt('overlay-neutral'));
    const s = await p.eval(flagSnap);
    const before = await p.eval(towerRows);
    await startRecorder(p, `({ l1: document.getElementById('popup-line1').textContent, cls: document.getElementById('popup').className })`);
    await p.eval(`document.getElementById('btn-neutral-stay').click()`);
    await until(p, `${lapNow} === 21`);
    const mid = await p.eval(towerRows);
    await until(p, `${lapNow} === 22`);
    const after = await p.eval(towerRows);
    const pops = await stopRecorder(p);
    const lines = await p.eval('window.__lines');
    const e1c = pops.some((f) => f.l1 === 'VIRTUAL SAFETY CAR' && f.cls.includes('shown') && !f.cls.includes('gated'));
    const nonPit = (rows) => rows.filter((r) => !r.cells[T.tags].includes('PIT'));
    const intMap = (rows) => Object.fromEntries(rows.slice(1).map((r) => [r.slot, num(r.cells[T.value])]));
    const [a, b, c] = [before, mid, after].map(intMap);
    // The model's own interval change (exact) for every non-pitting car over the two VSC laps.
    const r19 = replica({ seed: 42, overrides: { incidents_off: true, force_vsc_start_lap: 20 }, laps: 19 });
    const r21 = replica({ seed: 42, overrides: { incidents_off: true, force_vsc_start_lap: 20 }, laps: 21 });
    const iv = (race, s) => { const i = race.active_order.indexOf(s); return i > 0 ? race.cars[s].cum_s - race.cars[race.active_order[i - 1]].cum_s : null; };
    const stopped = r21.cars.filter((x) => x.pit_laps.some((l) => l >= 20)).map((x) => x.slot);
    const modelMax = Math.max(...r21.active_order.slice(1).filter((x) => !stopped.includes(x) && !stopped.includes(r21.active_order[r21.active_order.indexOf(x) - 1])).map((x) => Math.abs(iv(r21, x) - iv(r19, x))));
    const screenMax = Math.max(...nonPit(mid).slice(1).filter((r) => a[r.slot] !== undefined && !stopped.includes(r.slot)).map((r) => Math.abs(b[r.slot] - a[r.slot])),
      ...nonPit(after).slice(1).filter((r) => b[r.slot] !== undefined && !stopped.includes(r.slot)).map((r) => Math.abs(c[r.slot] - b[r.slot])));
    const orderKept = JSON.stringify(before.map((r) => r.slot).filter((x) => !stopped.includes(x))) === JSON.stringify(after.map((r) => r.slot).filter((x) => !stopped.includes(x)));
    const pl = Sim.pitLossByFlag(params);
    record('W8 VSC: overlay, banner, outline, R14, E1c; gaps frozen', ov.includes(`~${pl.vsc_pit_loss_s.toFixed(1)} s instead of ~${pl.green_pit_loss_s.toFixed(1)} s`) &&
      pl.sc_pit_loss_s < pl.vsc_pit_loss_s && pl.vsc_pit_loss_s < pl.green_pit_loss_s && s.banner.startsWith('◆ VIRTUAL SAFETY CAR') && s.bg === 'rgb(255, 210, 63)' &&
      s.track === '#FFD23F' && lines.some((l) => l.t.includes('VSC, VSC. Cheaper stop if we want it.')) && e1c && modelMax <= 0.2 && screenMax <= 0.2 + 0.1 && orderKept,
      `overlay "${ov.replace(/\n+/g, ' / ')}"; banner "${s.banner}" on ${s.bg}; outline ${s.track}; R14 in transcript; E1c shown ${e1c}; ` +
      `interval change per VSC lap: model max ${modelMax.toFixed(3)} s, tower max ${screenMax.toFixed(2)} s (display rounding 0.1); order kept ${orderKept}`);
  });
  await withPage(9612, '?seed=42&vsc=20&incidents=off', async (p) => {
    await start(p, { fast: true });
    await until(p, visible('overlay-neutral'), { stayOut: false });
    await p.eval(`document.getElementById('btn-neutral-box').click()`);
    await until(p, `${lapNow} === 21`);
    const line = (await p.eval(logLines)).find((l) => l.startsWith('L20 PIT VAR'));
    record('W8 Box under VSC: log "PIT VAR {Old} → {New} · 17.0 s (VSC)" at the end of lap 20', line === `L20 PIT VAR ► Medium → Hard · ${params.vsc_pit_loss_s.toFixed(1)} s (VSC)`, `"${line}"`);
  });
}

// ---------- W9 Race control log ----------
async function w9() {
  await withPage(9613, '?seed=42&sc=20&dnf=6@15&puncture=1@25&incidents=off', async (p) => {
    await start(p, { fast: true });
    await p.eval(`(() => { window.__logs = []; const ul = document.getElementById('race-log');
      new MutationObserver(() => window.__logs.push({ counter: Number(document.getElementById('lap-counter').textContent.match(/LAP (\\d+)/)[1]),
        lines: [...ul.querySelectorAll('li')].map(li => li.innerText.replace(/\\s+/g, ' ').trim()) })).observe(ul, { childList: true }); })()`);
    await until(p, visible('overlay-neutral'), { stayOut: false });
    await p.eval(`document.getElementById('btn-neutral-box').click()`);
    await until(p, `${lapNow} === 27`);
    const snaps = await p.eval('window.__logs');
    const at = (boundary) => snaps.filter((s) => s.counter === boundary + 1).pop();
    const s15 = at(15); const s19 = at(19); const s20 = at(20); const s25 = at(25);
    // Lines of one boundary sit above older ones; the §3.2b in-boundary order (top to bottom).
    // design-doc-v10 §3.2b (v9 order): FASTEST LAP, flag, RETIRED, PIT, PUNCTURE.
    const RANK = { 'FASTEST LAP': 0, 'SAFETY CAR': 1, VSC: 1, 'GREEN FLAG': 1, RETIRED: 2, PIT: 3, PUNCTURE: 4 };
    const cat = (l) => Object.keys(RANK).find((k) => l.replace(/^L\d+ /, '').startsWith(k));
    let orderOk = true; let maxVisible = 0; let earlyFl = false;
    for (const s of snaps) {
      maxVisible = Math.max(maxVisible, s.lines.length);
      const laps = s.lines.map((l) => Number(l.match(/^L(\d+)/)[1]));
      for (let i = 1; i < s.lines.length; i++) {
        if (laps[i] > laps[i - 1] + 1) orderOk = false; // newest boundary first (flag lines carry the coming lap)
      }
      if (s.lines.some((l) => /^L[12] FASTEST LAP/.test(l))) earlyFl = true;
    }
    const b15 = s15.lines.filter((l) => /^L1[56] /.test(l));
    const top15 = s15.lines[0];
    const sc19 = s19.lines[0];
    const pit20 = s20.lines.filter((l) => /^L20 PIT/.test(l));
    const iP = s25.lines.findIndex((l) => l.startsWith('L25 PUNCTURE OKA Okafor — puncture on'));
    const iPit = s25.lines.findIndex((l) => l.startsWith('L25 PIT OKA'));
    const b25 = s25.lines.filter((l) => l.startsWith('L25') || l.startsWith('L26'));
    const ranks = b25.map(cat).map((k) => RANK[k]);
    record('W9 Race control log (design v10)', top15 === 'L15 RETIRED BAT Batista — mechanical. Out on lap 15.' &&
      /^L20 SAFETY CAR Deployed — incident on track\. Pit loss 12\.0 s\.$/.test(sc19) && pit20.length >= 1 && pit20.every((l) => l.endsWith('(SC)')) &&
      iP >= 0 && /Pitting\.$/.test(s25.lines[iP]) && iPit >= 0 && iPit < iP && ranks.every((r, i) => i === 0 || r >= ranks[i - 1]) && orderOk && maxVisible <= 7 && !earlyFl,
      `lap-15 boundary top line "${top15}" (boundary ${JSON.stringify(b15)}); lap-19 boundary top "${sc19}"; lap-20 PIT lines ${JSON.stringify(pit20)}; lap-25 boundary ${JSON.stringify(b25)}; ` +
      `newest first in every snapshot: ${orderOk}; max visible lines ${maxVisible}; FASTEST LAP before lap 3: ${earlyFl}`);
  });
}

// ---------- W10 Engineer suggestion ----------
const suggestionText = (s) => (s.action === 'stay_out' ? 'Stay out' : `Box lap ${s.target_lap} for ${label(s.compound)}`);
async function w10() {
  await withPage(9614, '?seed=42&incidents=off', async (p) => {
    await start(p, { tyre: 'soft', trusted: true });
    await startRecorder(p, `({ lap: ${lapNow}, text: document.getElementById('suggestion-text').textContent, qa: JSON.stringify(window.PitWallQA.suggestion) })`);
    await until(p, `${lapNow} === 11`);
    const frames = await stopRecorder(p);
    let midLap = 0; let mismatch = 0; let boundaries = 0;
    for (let i = 1; i < frames.length; i++) {
      if (frames[i].text !== frames[i - 1].text && frames[i].lap === frames[i - 1].lap) midLap += 1;
      if (frames[i].lap !== frames[i - 1].lap) {
        boundaries += 1;
        if (frames[i].text !== suggestionText(JSON.parse(frames[i].qa))) mismatch += 1;
      }
    }
    // Soft start: the model's first box suggestion comes at the lap-14 boundary (age 14 ≥ cliff − 1).
    await until(p, `${lapNow} === 15`);
    const t0 = await p.eval('performance.now()');
    void t0;
    const sugg = await p.eval('window.PitWallQA.suggestion');
    const text = await p.eval(`document.getElementById('suggestion-text').textContent`);
    await p.key('e');
    const after = await p.eval(`({ next: document.querySelector('#next-tyre-buttons .selected').dataset.next, armed: document.getElementById('btn-box').classList.contains('armed') })`);
    await sleep(2500);
    const spoken = await p.eval(`window.__audioLog.filter(e => e.ev === 'speak').map(e => e.text)`);
    const race = replica({ seed: 42, tyre: 'soft', overrides: { incidents_off: true }, laps: 14 });
    const model = Sim.engineerSuggestion(race, params);
    record('W10 Suggestion: boundary-only changes, template = QA, SET TYRE (E), R19a spoken', midLap === 0 && mismatch === 0 && boundaries >= 9 &&
      JSON.stringify(sugg) === JSON.stringify(model) && sugg.action === 'box' && text === suggestionText(sugg) && after.next === sugg.compound && !after.armed &&
      spoken.includes(`Box this lap. ${label(sugg.compound)}.`),
      `laps 1–10: ${frames.length} frames, ${boundaries} boundaries, mid-lap changes ${midLap}, template mismatches ${mismatch}; at the lap-14 boundary "${text}" ` +
      `(QA ${JSON.stringify(sugg)}, model ${JSON.stringify(model)}); after E: next tyre ${after.next}, armed ${after.armed}; spoken ${JSON.stringify(spoken.slice(-3))}`);
  });
  await withPage(9615, '?seed=42&incidents=off&sc=20', async (p) => {
    await start(p, { fast: true });
    await startRecorder(p, flagSnap);
    await until(p, visible('overlay-neutral'), { stayOut: false });
    await sleep(100);
    const frames = await stopRecorder(p);
    const firstSc = frames.findIndex((f) => f.banner.includes('SAFETY CAR'));
    const firstNew = frames.findIndex((f, i) => i > 0 && f.sugg !== frames[i - 1].sugg && f.lap === 20);
    record('W10 With &sc=20 the suggestion updates in the same frame as the banner', firstSc > 0 && firstNew === firstSc && frames[firstSc].sugg.startsWith('Box lap 20'),
      `banner first SC in frame ${firstSc}, suggestion changed in frame ${firstNew} to "${frames[firstSc] && frames[firstSc].sugg}"`);
  });
}

// ---------- W11 New radio lines ----------
async function w11() {
  await withPage(9616, '?seed=42&vsc=12&sc=30&dnf=0@20&puncture=5@40&incidents=off', async (p) => {
    await start(p, { fast: true, trusted: true });
    await p.eval(TRANSCRIPT_SPY);
    await until(p, `${lapNow} === 42`);
    const lines = await p.eval('window.__lines');
    const spoken = await p.eval(`window.__audioLog.filter(e => e.ev === 'speak').map(e => e.text)`);
    const opens = await p.eval(`window.__audioLog.filter(e => e.ev === 'osc' && e.type === 'sine' && e.freq === 1400).length`);
    const closes = await p.eval(`window.__audioLog.filter(e => e.ev === 'osc' && e.type === 'sine' && e.freq === 1000).length`);
    // Boundary N = the counter after the line appeared, minus 1.
    const find = (re) => lines.find((l) => re.test(l.t));
    const r14 = find(/ENGINEER VSC, VSC\. Cheaper stop if we want it\./);
    const r15 = find(/ENGINEER VSC ending this lap — get ready to push\./);
    const r18 = find(/ENGINEER Lindqvist is out — mechanical\. It's down to us now\./);
    const r3 = find(/ENGINEER SAFETY CAR, SAFETY CAR/);
    const r16 = find(/ENGINEER The field is bunching up behind the safety car/);
    const r17 = find(/DRIVER Puncture! I've got a puncture!/);
    const b = (l) => (l ? l.counter - 1 : null);
    const voiced = ['Virtual safety car, virtual safety car.', 'V S C ending.', 'Kai is out. It\'s down to us now.', 'Safety car, safety car.', 'Puncture! Puncture!']
      .filter((x) => spoken.includes(x));
    record('W11 New radio lines R14, R15, R18, R3 → R16, R17 with the call sequence', b(r14) === 11 && b(r15) === 12 && b(r18) === 20 && b(r3) === 29 && b(r16) === 30 &&
      b(r17) === 40 && voiced.length === 5 && opens >= 5 && opens === closes,
      `boundaries: R14 ${b(r14)}, R15 ${b(r15)}, R18 ${b(r18)}, R3 ${b(r3)}, R16 ${b(r16)}, R17 ${b(r17)}; spoken ${JSON.stringify(voiced)}; OPEN beeps ${opens}, CLOSE beeps ${closes}`);
  });
}

// ---------- W12 Results screen ----------
async function w12() {
  await withPage(9617, '?seed=42&sc=20&dnf=6@15&incidents=off', async (p) => {
    await start(p, { fast: true });
    await until(p, visible('overlay-neutral'), { stayOut: false });
    await p.eval(`document.getElementById('btn-neutral-box').click()`);
    await until(p, onScreen('result'));
    await sleep(1200);
    const d = await p.eval(dims);
    const rows = await p.eval(resultRows);
    const verdict = await p.eval(`document.getElementById('result-banner').textContent + ' | ' + document.getElementById('result-sub').textContent`);
    const strat = await p.eval(`[...document.querySelectorAll('#strategy-chart svg title')].map(t => t.textContent)`);
    const stratRows = await p.eval(`document.querySelectorAll('#strategy-chart svg rect.bar').length`);
    const dnfMark = await p.eval(`[...document.querySelectorAll('#strategy-chart svg text')].map(t => t.textContent).filter(t => t.startsWith('✕'))`);
    const pos = await p.eval(`(() => { const svg = document.querySelector('#position-chart svg'); const t = [...svg.querySelectorAll('text')];
      const y = (s) => { const e = t.find(x => x.textContent === s); return e ? Number(e.getAttribute('y')) : null; };
      const pts = svg.querySelector('polyline').getAttribute('points').split(' ').map(s => s.split(',').map(Number));
      return { p1: y('P1'), p12: y('P12'), x0: t.find(x => x.textContent === '0') ? 1 : 0, x50: t.find(x => x.textContent === '50') ? 1 : 0, first: pts[0], n: pts.length,
        pMarks: [...svg.querySelectorAll('circle title')].map(x => x.textContent), bands: [...svg.querySelectorAll('rect title')].map(x => x.textContent) }; })()`);
    const race = replica({ seed: 42, overrides: { incidents_off: true, force_sc_start_lap: 20, force_dnf: { slot: 6, lap: 15 } }, laps: 50, box: { 20: 'hard' } });
    const res = Sim.classifyResults(race);
    const me = rows.find((r) => r.slot === ME);
    const myPos = Number(me.cells[R.pos].replace(/\D/g, ''));
    const bat = rows[11];
    const ptsOk = rows.slice(0, 11).every((r, i) => Number(r.cells[R.pts]) === (POINTS[i] || 0)) && bat.cells[R.pts] === '0';
    const team = Number(me.cells[R.pts]) + Number(rows.find((r) => r.slot === 0).cells[R.pts]);
    const arrowsOk = rows.slice(0, 11).every((r) => { const m = r.cells[R.gridFin].match(/^(\d+) → (\d+) (▲(\d+)|▼(\d+)|─)$/); if (!m) return false;
      const k = Number(m[1]) - Number(m[2]); return k > 0 ? Number(m[4]) === k : k < 0 ? Number(m[5]) === -k : m[3] === '─'; });
    // Strategy chart: per-car stint laps from the rectangle tooltips "{Compound}, laps a–b (n laps)".
    const stintLaps = strat.filter((t) => /laps \d+–\d+ \(\d+ laps\)/.test(t)).map((t) => Number(t.match(/\((\d+) laps\)/)[1]));
    const finisherLaps = res.slice(0, 11).map((r) => race.cars[r.slot].stints.reduce((s, st) => s + st.laps, 0));
    const scBand = strat.includes('Safety car, laps 20–22');
    const gridLine = Math.abs(pos.first[1] - (pos.p1 - 4 + ((race.cars[ME].grid_position - 1) * (pos.p12 - pos.p1)) / 11)) < 1.5;
    record('W12 Results screen', d[0] <= 1280 && d[1] <= 800 && verdict.startsWith(myPos <= 5 ? '★ TARGET MET' : 'TARGET MISSED') && verdict.includes('team target P5 or better') &&
      rows.length === 12 && bat.slot === 6 && bat.cells[R.pos] === '—' && bat.cells[R.gridFin] === `${race.cars[6].grid_position} → DNF` && bat.cells[R.gap] === 'L15 mechanical' &&
      ptsOk && verdict.includes(`Halcyon Racing ${team} pts`) && arrowsOk && stratRows >= 12 && finisherLaps.every((l) => l === 50) &&
      stintLaps.reduce((s, x) => s + x, 0) === 50 * 11 + 15 && dnfMark.includes('✕ L15') && scBand && pos.p1 < pos.p12 && pos.x0 && pos.x50 && pos.n === 51 &&
      pos.pMarks.includes('Pit stop, lap 20') && pos.bands.includes('Safety car, laps 20–22'),
      `scroll ${d.join('×')}; "${verdict}"; BAT row ${JSON.stringify(bat.cells)}; Pts ${rows.map((r) => r.cells[R.pts]).join(',')}; team ${team}; arrows match ${arrowsOk}; ` +
      `strategy rects ${stratRows}, stint laps total ${stintLaps.reduce((s, x) => s + x, 0)} (11 × 50 + 15), ${JSON.stringify(dnfMark)}, SC band laps 20–22 ${scBand}; ` +
      `position chart P1 y ${pos.p1} above P12 y ${pos.p12}, axis 0–50, ${pos.n} points starting at grid P${race.cars[ME].grid_position} (${gridLine}), markers ${JSON.stringify(pos.pMarks)}, bands ${JSON.stringify(pos.bands)}`);
  });
}

// ---------- W13 Player retirement ----------
async function w13() {
  await withPage(9618, '?seed=42&dnf=5@12&incidents=off', async (p) => {
    await start(p, { fast: true });
    await p.eval(TRANSCRIPT_SPY);
    await until(p, visible('overlay-retired'), { stayOut: false });
    const lap = await p.eval(lapNow);
    const ov = await p.eval(txt('overlay-retired'));
    await sleep(300);
    const lines = await p.eval('window.__lines');
    await p.eval(`document.getElementById('btn-watch').click()`);
    await sleep(500);
    const pit = await p.eval(`({ disabled: document.getElementById('btn-box').disabled, retired: !document.getElementById('pit-retired').hidden && document.getElementById('pit-retired').textContent })`);
    record('W13 Player retirement: overlay, R20, WATCH disables the pit call', lap === 13 && ov.includes('#7 Theo Varga: mechanical.') &&
      lines.some((l) => l.t.includes("DRIVER The car's stopped. I'm out.")) && lines.some((l) => l.t.includes('ENGINEER Copy. Sorry, Theo — mechanical.')) && pit.disabled && pit.retired === 'Retired',
      `overlay at the lap-12 boundary (counter ${lap}): "${ov.replace(/\n+/g, ' / ')}"; transcript ${JSON.stringify(lines.slice(-3).map((l) => l.t))}; after WATCH: BOX disabled ${pit.disabled}, pit call "${pit.retired}"`);
  });
  await withPage(9619, '?seed=42&dnf=5@12&incidents=off', async (p) => {
    await start(p, { fast: true });
    await until(p, visible('overlay-retired'), { stayOut: false });
    const t0 = Date.now();
    await p.eval(`document.getElementById('btn-skip').click()`);
    await p.waitFor(onScreen('result'), 5000, 20);
    const ms = Date.now() - t0;
    const verdict = await p.eval(`document.getElementById('result-banner').textContent`);
    const me = (await p.eval(resultRows)).find((r) => r.slot === ME);
    const yr = await p.eval(`document.getElementById('your-race').textContent`);
    const chart = await p.eval(`(() => { const svg = document.querySelector('#position-chart svg'); const pts = svg.querySelector('polyline').getAttribute('points').split(' ');
      return { n: pts.length, cross: [...svg.querySelectorAll('text')].some(t => t.textContent === '✕') }; })()`);
    record('W13 SKIP TO RESULTS: Screen C within 2 s, RETIRED verdict, DNF row, chart ends at lap 12 with ✕, YOUR RACE', ms <= 2000 && verdict === 'RETIRED — TARGET MISSED' &&
      me.cells[R.pos].startsWith('—') && / → DNF$/.test(me.cells[R.gridFin]) && me.cells[R.gap] === 'L12 mechanical' && chart.n === 13 && chart.cross &&
      yr === 'YOUR RACE: Retired on lap 12: mechanical.',
      `${ms} ms to Screen C; "${verdict}"; my row ${JSON.stringify(me.cells)}; position line ${chart.n} points (laps 0–12), ✕ ${chart.cross}; "${yr}"`);
  });
}

// ---------- W14 Reduced motion for the new elements ----------
async function w14run(port, reduced) {
  return withPage(port, '?seed=42&sc=20&incidents=off', async (p) => {
    await toGrid(p, { tyre: 'medium' });
    const gridAnim = await p.eval(`(() => { const tr = document.querySelector('#grid-body tr:last-child'); return getComputedStyle(tr).animationName + '|' + getComputedStyle(tr).animationDelay; })()`);
    await p.eval(`document.getElementById('btn-start').click()`);
    await p.eval(`document.getElementById('btn-go').click()`);
    await p.eval(`document.getElementById('btn-fast').click()`);
    await until(p, visible('overlay-neutral'), { stayOut: false });
    const m = await p.eval(`({ banner: getComputedStyle(document.getElementById('flag-banner')).animationName, track: getComputedStyle(document.querySelector('#map .track')).transitionDuration,
      log: (() => { const li = document.querySelector('#race-log li.new'); return li ? getComputedStyle(li).animationTimingFunction : 'none'; })(),
      sugg: (() => { const s = document.getElementById('suggestion'); return s.classList.contains('flash') ? getComputedStyle(s).animationTimingFunction : 'no-flash'; })() })`);
    await p.eval(`document.getElementById('btn-neutral-stay').click()`);
    await until(p, onScreen('result'));
    const charts = await p.eval(`({ bar: getComputedStyle(document.querySelector('#strategy-chart .bar')).animationName, line: getComputedStyle(document.querySelector('#position-chart .pline')).animationName })`);
    const cls = await p.eval(resultRows);
    return { gridAnim, m, charts, cls: JSON.stringify(cls) };
  }, { reducedMotion: reduced });
}
async function w14() {
  const [red, full] = await Promise.all([w14run(9620, true), w14run(9621, false)]);
  const steps = (v) => /^steps\(1(, end)?\)$/.test(v);
  record('W14 Reduced motion: instant banner/outline, no log slide, solid suggestion highlight, grid at once, charts drawn',
    red.m.banner === 'none' && red.m.track === '0s' && steps(red.m.log) && steps(red.m.sugg) && red.gridAnim.startsWith('none') && red.charts.bar === 'none' && red.charts.line === 'none',
    `reduced: banner animation "${red.m.banner}", outline transition ${red.m.track}, new log line timing "${red.m.log}", suggestion highlight timing "${red.m.sugg}", ` +
    `grid row "${red.gridAnim}", chart bar "${red.charts.bar}", line "${red.charts.line}"`);
  record('W14 Full motion (control): banner pulse, outline transition, fades, staggered grid, animated charts',
    full.m.banner === 'pulse' && full.m.track === '0.4s' && !steps(full.m.log) && full.gridAnim.startsWith('reveal') && full.gridAnim.includes('0.33s') &&
      full.charts.bar === 'grow' && full.charts.line === 'draw',
    `full: banner "${full.m.banner}", outline ${full.m.track}, log timing "${full.m.log}", suggestion "${full.m.sugg}", grid row "${full.gridAnim}", charts "${full.charts.bar}"/"${full.charts.line}"`);
  record('W14 Same URL with and without reduced motion: identical classifications and times', red.cls === full.cls && JSON.parse(red.cls).length === 12, red.cls === full.cls ? 'identical' : `${red.cls}\n${full.cls}`);
}

// ---------- R24 Rejoin preview under a same-lap VSC pit wave (review 24 fix #1, model-spec-v8) ----------
// ?seed=53&vsc=15&incidents=off, Normal, Soft start: at the lap-14 boundary the model already has 7 AI box calls
// for VSC lap 15 (a Node search over seeds 1–3, 7, 42, 53 and VSC laps 8–30 found this the largest wave).
// The dashboard's preview before the stop must be within the model's stated accuracy (±1 place, rejoin-accuracy-v8)
// of the player's position straight after the stop, and must equal the model's own value.
async function r24() {
  await withPage(9622, '?seed=53&vsc=15&incidents=off', async (p) => {
    await start(p, { tyre: 'soft', fast: true });
    await until(p, visible('overlay-neutral'), { stayOut: false });
    const before = await p.eval(`({ lap: ${lapNow}, qa: window.PitWallQA.rejoin, pit: document.getElementById('rejoin').innerText.replace(/\\s+/g, ' ').trim(),
      overlay: document.getElementById('neutral-length').textContent, flag: window.PitWallQA.flag })`);
    await p.eval(`document.getElementById('btn-neutral-box').click()`);
    await until(p, `${lapNow} === 16`);
    await p.eval(`document.getElementById('btn-pause').click()`);
    const rows = await p.eval(towerRows);
    const me = rows.find((r) => r.slot === ME);
    const actual = Number(me.cells[T.pos]);
    const pitted = rows.filter((r) => r.slot !== ME && r.cells[T.tags].includes('PIT')).map((r) => code(r.slot));
    const race = replica({ seed: 53, tyre: 'soft', overrides: { incidents_off: true, force_vsc_start_lap: 15 }, laps: 14 });
    const model = Sim.rejoinPreview(race, params).rejoin_position;
    const calls = race.active_order.filter((s) => s !== ME && race.cars[s].box_call).length;
    record('R24 Rejoin preview under a same-lap VSC pit wave: preview before the stop within ±1 of the position after it',
      before.flag === 'vsc' && before.lap === 15 && calls === 7 && pitted.length === 7 && before.qa === model &&
        before.pit === `Rejoin P${model} if you box now · loss ${params.vsc_pit_loss_s.toFixed(1)} s (VSC)` && before.overlay.endsWith(`Rejoin P${model} if you box`) &&
        me.cells[T.tags].includes('PIT') && Math.abs(actual - before.qa) <= 1,
      `?seed=53&vsc=15&incidents=off, Soft: at the lap-14 boundary (flag ${before.flag}) the model has ${calls} AI box calls; pit call "${before.pit}", overlay "${before.overlay}", ` +
      `QA ${before.qa}, model ${model}; after BOX + RESUME, end of lap 15: ${pitted.length} AI PIT tags (${pitted.join(',')}), my position P${actual} (difference ${actual - before.qa})`);
  });
}

// ---------- U1 Suggestion line layout when it advises a stop (boss playtest #1, task 43) ----------
// ?seed=42&incidents=off, Soft start: at the lap-14 boundary the model advises "Box lap 15 for Hard" (as in W10).
async function u1() {
  await withPage(9623, '?seed=42&incidents=off', async (p) => {
    await start(p, { tyre: 'soft', fast: true });
    await until(p, `${lapNow} === 15`);
    await p.eval(`document.getElementById('btn-pause').click()`);
    const m = await p.eval(`(() => { const r = (el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
      const t = document.getElementById('suggestion-text');
      return { text: t.textContent, action: window.PitWallQA.suggestion.action, pos: getComputedStyle(t).position, colour: getComputedStyle(t).color,
        boxes: { text: r(t), label: r(document.querySelector('#suggestion .sugg-label')), button: r(document.getElementById('btn-set-tyre')) } }; })()`);
    const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const area = (a) => (a[2] - a[0]) * (a[3] - a[1]);
    const { text, label, button } = m.boxes;
    const overlaps = [['text', 'label', hit(text, label)], ['text', 'button', hit(text, button)], ['label', 'button', hit(label, button)]].filter((x) => x[2]).map((x) => `${x[0]}×${x[1]}`);
    record('U1 Stop-advising suggestion: text, label and SET TYRE do not overlap; text not absolute; amber',
      m.action === 'box' && m.text === 'Box lap 15 for Hard' && [text, label, button].every((b) => area(b) > 0) && overlaps.length === 0 &&
        m.pos !== 'absolute' && m.colour === 'rgb(255, 176, 32)',
      `"${m.text}" (action ${m.action}); position ${m.pos}; colour ${m.colour}; boxes ${JSON.stringify(m.boxes)}; overlapping pairs: ${overlaps.join(', ') || 'none'}`);
  });
}

// ---------- U2 Retired car leaves the map completely (boss playtest #2, task 43) ----------
// ?seed=42&dnf=11@10&incidents=off: KER (slot 11) retires after lap 10. Every frame from the lap-10 boundary to lap 20
// must render no part of KER's marker (dot, hole, label): computed visibility hidden, display none, or no box.
async function u2() {
  await withPage(9624, '?seed=42&dnf=11@10&incidents=off', async (p) => {
    await start(p, { fast: true });
    await until(p, `${lapNow} === 10`);
    await startRecorder(p, `(() => { const g = document.querySelector('#map g.car[data-slot="11"]');
      const shown = (el) => { if (!el || !el.isConnected) return false; const cs = getComputedStyle(el); const b = el.getBoundingClientRect();
        return cs.visibility !== 'hidden' && cs.display !== 'none' && b.width > 0 && b.height > 0; };
      return { lap: ${lapNow}, label: shown(g && g.querySelector('.label')), dot: shown(g && g.querySelector('.dot')), hole: shown(g && g.querySelector('.hole')),
        text: g && g.querySelector('.label') ? g.querySelector('.label').textContent : null }; })()`);
    await until(p, `${lapNow} === 21`);
    const frames = (await stopRecorder(p)).filter((f) => f.lap >= 11);
    const before = frames.length;
    const shown = frames.filter((f) => f.label || f.dot || f.hole);
    const towerOut = await p.eval(`(() => { const tr = document.querySelector('#tower-body tr[data-slot="11"]'); return tr ? tr.cells[6].innerText.trim() : null; })()`);
    record('U2 Retired car (KER, dnf=11@10): no dot, hole or label rendered on the map on any later frame',
      before > 50 && shown.length === 0 && towerOut === 'OUT',
      `${before} frames, laps 11–20; frames with a visible KER element: ${shown.length}${shown.length ? ` (first: lap ${shown[0].lap}, label ${shown[0].label} "${shown[0].text}", dot ${shown[0].dot}, hole ${shown[0].hole})` : ''}; tower INT/GAP cell "${towerOut}"`);
  });
}

const guard = (name, fn) => fn().catch((e) => record(`${name} (error)`, false, (e.stack || e.message).split('\n').slice(0, 2).join(' ')));
const GROUPS = [
  [['W1', w1], ['W2', w2], ['W3', w3], ['W5', w5]],
  [['W4', w4], ['W6', w6], ['W8', w8], ['W9', w9]],
  [['W7', w7], ['W10', w10], ['W12', w12]],
  [['W11', w11], ['W13', w13], ['W14', w14], ['R24', r24]],
  [['U1', u1], ['U2', u2]],
];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const group of GROUPS) await Promise.all(group.filter(([n]) => !only || only.includes(n)).map(([n, f]) => guard(n, f)));

console.log('\nSUMMARY');
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.test}`);
process.exit(results.length > 0 && results.every((r) => r.pass) ? 0 : 1);

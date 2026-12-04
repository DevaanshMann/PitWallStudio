// Build verification tool (not part of the game). Run: node output/developer/tools/accept-broadcast.mjs
// Runs design-doc-v4 §12 broadcast acceptance tests B1–B12, kept or rewritten per design-doc-v8 §13.2, against
// output/developer/index.html in headless Chrome (file://), plus the first-click gating, reduced motion and map
// spacing checks. Brief #3 (task 23): 12 cars, player slot 5, track-mapping-v2 lap_time_scale_s, the new
// briefing → grid → race flow and the VSC-aware overlay; B12 compares reduced vs full motion only (§13.2).
// Every check asserts a measured value; none passes unconditionally. Expected values for map spacing
// are computed independently in Node from sim.js (same seed and inputs) and the design's circuit points.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { launch, openPage, sleep } from './cdp.mjs';
import { AUDIO_SPY, FAKE_SPEECH, NO_SPEECH, NO_VOICES, SPY_SPEECH } from './instrument.mjs';

const require = createRequire(import.meta.url);
const Sim = require('../sim.js');
const M = require('../mapping.js');
const B = require('../broadcast.js');
const ME = B.PLAYER_SLOT;
const params = JSON.parse(readFileSync(new URL('../params.json', import.meta.url), 'utf8'));
const BASE = new URL('../index.html', import.meta.url).href;

const results = [];
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
function record(test, pass, evidence) { results.push({ test, pass, evidence }); log(pass ? 'PASS' : 'FAIL', test, '—', evidence); }

const lapNow = `Number(document.getElementById('lap-counter').textContent.match(/LAP (\\d+)/)[1])`;
const visible = (id) => `!document.getElementById('${id}').hidden`;

async function withPage(port, url, opts, fn) {
  const b = await launch(port);
  try {
    const p = await openPage(b, url, { initScripts: [AUDIO_SPY, FAKE_SPEECH], ...opts });
    const out = await fn(p);
    if (p.errors.length) record(`console errors (${url.split('/').pop()})`, false, p.errors.join(' | '));
    const net = p.requests.filter((u) => !u.startsWith('file://'));
    if (net.length) record(`network requests (${url.split('/').pop()})`, false, net.join(' '));
    return out;
  } finally { b.proc.kill(); }
}

// Briefing → grid, then a trusted click on START RACE (unlocks audio), then Space for GO.
async function start(p, { difficulty = 'normal', tyre = 'medium', fast = false } = {}) {
  await p.waitFor(`document.readyState === 'complete' && !!document.querySelector('input[value=${difficulty}]') && !!document.querySelector('[data-compound=${tyre}]')`, 20000);
  await p.eval(`document.querySelector('input[value=${difficulty}]').click()`);
  await p.eval(`document.querySelector('[data-compound=${tyre}]').click()`);
  await p.eval(`document.getElementById('btn-grid').click()`);
  await p.clickEl('#btn-start');
  await p.waitFor(`!document.getElementById('screen-race').hidden && !document.getElementById('overlay-lights').hidden`, 20000);
  await p.key(' ');
  await p.waitFor(`document.getElementById('overlay-lights').hidden`, 20000);
  if (fast) await p.key('f');
}

async function until(p, cond, { stayOut = true, timeout = 400000 } = {}) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await p.eval(cond)) return;
    if (stayOut && await p.eval(visible('overlay-neutral'))) await p.clickEl('#btn-neutral-stay');
    await sleep(25);
  }
  throw new Error('timeout ' + cond);
}

// Page-side per-frame recorder: `snap` is an expression evaluated every animation frame.
async function startRecorder(p, snap) {
  await p.eval(`(() => { window.__rec = []; window.__recOn = true;
    const f = () => { if (!window.__recOn) return; window.__rec.push(Object.assign({ t: performance.now() }, ${snap})); requestAnimationFrame(f); };
    requestAnimationFrame(f); })()`);
}
async function stopRecorder(p) {
  return p.eval(`(() => { window.__recOn = false; return window.__rec; })()`);
}

const towerSnap = `[...document.querySelectorAll('#tower-body tr')].map(tr => ({ slot: Number(tr.dataset.slot),
  cells: [...tr.cells].map(c => c.innerText.trim()) }))`;
const popupSnap = `{ lap: ${lapNow}, line1: document.getElementById('popup-line1').textContent, line2: document.getElementById('popup-line2').textContent,
  cls: document.getElementById('popup').className, transform: getComputedStyle(document.getElementById('popup')).transform,
  flag: document.getElementById('flag-text').textContent }`;
const dotSnap = (slot) => `(() => { const g = document.querySelector('#map g.car[data-slot="${slot}"]'); const d = g.querySelector('.dot');
  return { x: Number(d.getAttribute('cx')), y: Number(d.getAttribute('cy')), lane: g.dataset.pitLane, label: g.querySelector('.label').textContent }; })()`;

// ---------- Independent geometry (design §3.5 points) ----------
const CIRCUIT = [[0.30, 0.85], [0.78, 0.85], [0.88, 0.80], [0.90, 0.68], [0.82, 0.60], [0.86, 0.48], [0.92, 0.36], [0.90, 0.22],
  [0.80, 0.15], [0.68, 0.20], [0.60, 0.32], [0.50, 0.36], [0.42, 0.28], [0.34, 0.32], [0.22, 0.22], [0.10, 0.24], [0.06, 0.36],
  [0.10, 0.50], [0.20, 0.56], [0.16, 0.70], [0.10, 0.80], [0.16, 0.86]].map(([x, y]) => [x * 1000, y * 1000]);
const LANE = [[0.12, 0.82], [0.15, 0.91], [0.30, 0.93], [0.55, 0.93], [0.62, 0.85]].map(([x, y]) => [x * 1000, y * 1000]);
function project(points, closed, [x, y]) {
  const pts = closed ? points.concat([points[0]]) : points;
  let total = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push([total, l]); total += l; }
  let best = { d: Infinity, s: 0 };
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]; const [bx, by] = pts[i]; const [s0, l] = seg[i - 1];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l)));
    const d = Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y);
    if (d < best.d) best = { d, s: (s0 + t * l) / total };
  }
  return best; // { d: distance to the path, s: arc fraction }
}
const frac = (v) => v - Math.floor(v);

// Node replica of a browser race (same seed, difficulty, start tyre, box plan, overrides) up to `laps` laps.
function replica(seed, laps, box = {}, overrides = undefined) {
  const race = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed }, overrides);
  while (race.lap < laps) {
    if (box[race.lap + 1]) Sim.setPlayerBox(race, box[race.lap + 1]);
    Sim.stepRaceLap(race, params);
  }
  return race;
}
const mapLap = (race) => M.lapTimeScale(race, params);

// ---------- B1 Map spacing ----------
async function b1() {
  await withPage(9401, `${BASE}?seed=42&incidents=off`, {}, async (p) => {
    await start(p);
    await until(p, `${lapNow} === 6 && parseFloat(document.getElementById('lap-progress').style.width) >= 50`);
    await p.key(' ');
    await sleep(200);
    const dots = await p.eval(`[...document.querySelectorAll('#map g.car')].map(g => ({ slot: Number(g.dataset.slot),
      x: Number(g.querySelector('.dot').getAttribute('cx')), y: Number(g.querySelector('.dot').getAttribute('cy')),
      title: g.querySelector('title').textContent }))`);
    const tower = (await p.eval(towerSnap)).map((r) => r.slot);
    const race = replica(42, 5, {}, { incidents_off: true });
    const L = mapLap(race);
    const pos = {};
    for (const d of dots) pos[d.slot] = project(CIRCUIT, true, [d.x, d.y]);
    const [s1, s2] = race.active_order;
    const onScreen = frac(pos[s1].s - pos[s2].s);
    const formula = (race.cars[s2].cum_s - race.cars[s1].cum_s) / L;
    const ahead = race.active_order.map((s) => frac(pos[s1].s - pos[s].s));
    const ordered = ahead.every((v, i) => i === 0 || v >= ahead[i - 1]);
    const titleOk = dots.every((d) => Math.abs(Number(d.title.match(/lap fraction ([\d.]+)/)[1]) - pos[d.slot].s) < 0.002);
    record('B1 Map spacing (12 dots): P1–P2 dot spacing = gap / lap_time_scale_s (±0.02)', dots.length === 12 && Math.abs(onScreen - formula) <= 0.02 &&
      JSON.stringify(tower) === JSON.stringify(race.active_order) && ordered && titleOk,
      `?seed=42&incidents=off, paused mid lap 6; ${dots.length} dots; on-screen spacing ${onScreen.toFixed(5)} lap vs gap ${(race.cars[s2].cum_s - race.cars[s1].cum_s).toFixed(3)} s / lap_time_scale_s ${L.toFixed(3)} s = ${formula.toFixed(5)} ` +
      `(error ${Math.abs(onScreen - formula).toExponential(1)}); tower order ${tower} = sim order ${race.active_order}; dots ordered along track: ${ordered}; tooltips match screen: ${titleOk}`);
  });
}

// ---------- B2 Pit lane ----------
async function b2() {
  await withPage(9402, `${BASE}?seed=42&incidents=off`, {}, async (p) => {
    await start(p);
    await until(p, `${lapNow} === 10`);
    await p.key('b');
    await startRecorder(p, `Object.assign({ lap: ${lapNow} }, ${dotSnap(ME)})`);
    await until(p, `${lapNow} === 12 && parseFloat(document.getElementById('lap-progress').style.width) >= 60`);
    await p.key(' ');
    const frames = await stopRecorder(p);
    const lane = frames.filter((f) => f.lane === '1');
    const first = lane[0]; const last = lane[lane.length - 1];
    const onLane = lane.every((f) => project(LANE, false, [f.x, f.y]).d < 1);
    const labels = lane.every((f) => f.label === 'VAR PIT ►');
    const after = frames[frames.indexOf(last) + 1];
    const distQ0 = first ? Math.hypot(first.x - LANE[0][0], first.y - LANE[0][1]) : Infinity;
    const distQ4 = last ? Math.hypot(last.x - LANE[4][0], last.y - LANE[4][1]) : Infinity;
    const exitProj = after ? project(CIRCUIT, true, [after.x, after.y]) : null;
    // Positions are sampled once per frame, so entry/exit can only be resolved to one frame's travel.
    const step = Math.max(...lane.slice(1).map((f, k) => Math.hypot(f.x - lane[k].x, f.y - lane[k].y)));
    // After the stop, spacing to the car ahead must match the sim's new gap (as in B1).
    const race = replica(42, 11, { 10: 'hard' }, { incidents_off: true });
    const L = mapLap(race);
    const dots = await p.eval(`[...document.querySelectorAll('#map g.car')].map(g => ({ slot: Number(g.dataset.slot),
      x: Number(g.querySelector('.dot').getAttribute('cx')), y: Number(g.querySelector('.dot').getAttribute('cy')) }))`);
    const pos = {}; for (const d of dots) pos[d.slot] = project(CIRCUIT, true, [d.x, d.y]).s;
    const i = race.active_order.indexOf(ME); const aheadSlot = race.active_order[i - 1];
    const spacing = frac(pos[aheadSlot] - pos[ME]);
    const expected = frac((race.cars[ME].cum_s - race.cars[aheadSlot].cum_s) / L);
    record('B2 Pit lane: enters at pit entry, follows lane as VAR PIT, rejoins after S/F at the new gap',
      lane.length > 10 && distQ0 <= step + 1 && distQ4 <= step + 1 && onLane && labels && exitProj && Math.abs(exitProj.s - 0.1036) < 0.01 &&
        Math.abs(spacing - expected) <= 0.02,
      `${lane.length} lane frames (display laps ${first && first.lap}–${last && last.lap}); first lane point ${distQ0.toFixed(1)} units from Q0, last ${distQ4.toFixed(1)} from Q4 (largest per-frame step ${step.toFixed(1)}); ` +
      `all on lane polyline: ${onLane}; label "VAR PIT ►": ${labels}; rejoin at lap fraction ${exitProj && exitProj.s.toFixed(4)} (pitExitFraction 0.1036); ` +
      `lap 12 spacing behind P${i} ${spacing.toFixed(4)} vs sim gap/L_map ${expected.toFixed(4)}`);
  });
}

// ---------- B3 Safety car marker and SC pop-ups ----------
async function b3() {
  await withPage(9403, `${BASE}?seed=42&sc=20&incidents=off`, {}, async (p) => {
    await start(p, { fast: true });
    await startRecorder(p, `Object.assign({ lap: ${lapNow}, overlay: ${visible('overlay-neutral')},
      sc: document.querySelector('#map .sc-marker').getAttribute('visibility'),
      scX: Number(document.querySelector('#map .sc-marker rect').getAttribute('x')) + 22, scY: Number(document.querySelector('#map .sc-marker rect').getAttribute('y')) + 13,
      lead: Number(document.querySelector('#tower-body tr').dataset.slot), track: document.querySelector('#map .track').getAttribute('stroke') }, ${popupSnap})`);
    await until(p, visible('overlay-neutral'), { stayOut: false });
    await p.key('n');
    await sleep(500);
    await p.clickEl('#btn-neutral-stay');
    await until(p, `${lapNow} === 24`, { stayOut: false });
    const frames = await stopRecorder(p);
    const before = frames.filter((f) => f.lap < 20);
    const during = frames.filter((f) => f.lap >= 20 && f.lap <= 22);
    const afterSc = frames.filter((f) => f.lap >= 23);
    const e1a = frames.filter((f) => f.line1 === 'SAFETY CAR DEPLOYED' && !f.cls.includes('gated'));
    const shownStart = e1a.find((f) => f.cls.includes('shown'));
    const leaveStart = e1a.find((f) => f.cls.includes('leaving'));
    const shownS = shownStart && leaveStart ? (leaveStart.t - shownStart.t) / 1000 : null;
    const e1b = frames.find((f) => f.line1 === 'SAFETY CAR IN THIS LAP' && f.cls.includes('shown'));
    const amber = e1a.length && e1a[0].cls.includes('sc');
    // §13.2 B3 addition: the outline is amber exactly while the SC marker is shown (frames after the overlay
    // opened at the lap-19 boundary, where the banner and outline already describe SC lap 20, are excluded).
    const racing = frames.filter((f) => !f.overlay);
    const outlineBad = racing.filter((f) => (f.sc === 'visible') !== (f.track === '#FFB020'));
    record('B3 SC marker visible laps 20–22 only; outline amber exactly while it shows; SAFETY CAR DEPLOYED ~4 s; IN THIS LAP on the last SC lap',
      before.length > 0 && before.every((f) => f.sc === 'hidden') && during.length > 0 && during.every((f) => f.sc === 'visible') &&
        afterSc.every((f) => f.sc === 'hidden') && shownS !== null && Math.abs(shownS - 4.25) < 0.3 && e1b && e1b.lap === 22 && amber && outlineBad.length === 0,
      `?seed=42&sc=20&incidents=off; marker hidden in ${before.length} frames before lap 20, visible in ${during.length} frames laps 20–22, hidden in ${afterSc.length} after; ` +
      `outline/marker disagreements in ${outlineBad.length} of ${racing.length} racing frames; ` +
      `SAFETY CAR DEPLOYED (amber) on screen ${shownS && shownS.toFixed(2)} s at Normal (250 ms slide-in + 4.0 s); SAFETY CAR IN THIS LAP first shown on lap ${e1b && e1b.lap}`);
  });
}

// B3 placement: SC marker drawn at the leader's mapped position, every frame of laps 20–22.
async function b3place() {
  await withPage(9404, `${BASE}?seed=42&sc=20&incidents=off`, {}, async (p) => {
    await start(p, { fast: true });
    await until(p, visible('overlay-neutral'), { stayOut: false });
    await p.clickEl('#btn-neutral-stay');
    await startRecorder(p, `(() => { const lead = Number(document.querySelector('#tower-body tr').dataset.slot);
      const d = document.querySelector('#map g.car[data-slot="' + lead + '"] .dot');
      const r = document.querySelector('#map .sc-marker rect');
      return { lap: ${lapNow}, sc: document.querySelector('#map .sc-marker').getAttribute('visibility'),
        dx: Number(r.getAttribute('x')) + 22 - Number(d.getAttribute('cx')), dy: Number(r.getAttribute('y')) + 13 - Number(d.getAttribute('cy')) }; })()`);
    await until(p, `${lapNow} === 23`, { stayOut: false });
    const frames = (await stopRecorder(p)).filter((f) => f.sc === 'visible');
    const worst = Math.max(...frames.map((f) => Math.hypot(f.dx, f.dy)));
    record('B3 SC marker placed at the leader\'s mapped position (p_sc = p_leader)', frames.length > 20 && worst < 0.5,
      `${frames.length} frames; max distance between SC marker centre and leader dot ${worst.toFixed(3)} units`);
  });
}

// ---------- B4 Tower toggle, icons, stripes and arrows ----------
async function b4() {
  await withPage(9405, `${BASE}?seed=42&incidents=off`, {}, async (p) => {
    await start(p, { fast: true });
    const headStart = await p.eval(`document.getElementById('tower-mode-head').textContent`);
    // Arrows: snapshot the tower at every boundary from lap 1 to lap 30.
    const snaps = { 0: { order: (await p.eval(towerSnap)).map((r) => r.slot) } };
    let lap = await p.eval(lapNow);
    while (lap < 30) {
      const now = await p.eval(lapNow);
      if (now !== lap) {
        const rows = await p.eval(towerSnap);
        snaps[now - 1] = { order: rows.map((r) => r.slot), arrows: Object.fromEntries(rows.map((r) => [r.slot, r.cells[0]])) };
        lap = now;
      }
      await sleep(15);
    }
    let changes = 0; const bad = [];
    const boundaries = Object.keys(snaps).map(Number).filter((n) => n > 0).sort((a, b) => a - b);
    for (const N of boundaries) {
      if (!snaps[N - 1]) { bad.push(`missing snapshot ${N - 1}`); continue; }
      for (const slot of snaps[N].order) {
        // Expected arrow: the latest change at a boundary m with N-2 <= m <= N.
        let expect = '';
        for (let m = N; m >= Math.max(1, N - 2); m--) {
          if (!snaps[m] || !snaps[m - 1]) { bad.push(`missing snapshot near ${m}`); break; }
          const d = snaps[m - 1].order.indexOf(slot) - snaps[m].order.indexOf(slot);
          if (d !== 0) { expect = `${d > 0 ? '▲' : '▼'}${Math.abs(d)}`; break; }
        }
        if (snaps[N - 1].order.indexOf(slot) !== snaps[N].order.indexOf(slot)) changes += 1;
        if (snaps[N].arrows[slot] !== expect) bad.push(`L${N} slot${slot} got "${snaps[N].arrows[slot]}" want "${expect}"`);
      }
    }
    record('B4 Position arrows ▲k/▼k shown for 3 boundaries', changes > 0 && bad.length === 0 && boundaries.length === 29,
      `${boundaries.length} consecutive boundaries snapshotted, ${changes} position changes; mismatches: ${bad.length ? bad.slice(0, 3).join('; ') : 'none'}`);

    // INT / GAP toggle while paused.
    await p.key(' ');
    const head1 = await p.eval(`document.getElementById('tower-mode-head').textContent`);
    const int = await p.eval(towerSnap);
    await p.key('g');
    const head2 = await p.eval(`document.getElementById('tower-mode-head').textContent`);
    const gap = await p.eval(towerSnap);
    await p.key('g');
    const head3 = await p.eval(`document.getElementById('tower-mode-head').textContent`);
    const num = (s) => { const m = s.match(/^\+(?:(\d+):)?([\d.]+)$/); return m ? Number(m[1] || 0) * 60 + Number(m[2]) : NaN; };
    const intOk = int.every((r, i) => i === 0 ? r.cells[6] === 'LEAD' && gap[0].cells[6] === 'LEAD'
      : Math.abs(num(r.cells[6]) - (num(gap[i].cells[6]) - (i === 1 ? 0 : num(gap[i - 1].cells[6])))) <= 0.11);
    const looks = await p.eval(`[...document.querySelectorAll('#tower-body tr')].map(tr => { const chip = tr.querySelector('.chip');
      const st = getComputedStyle(tr.querySelector('td.stripe-cell .stripe')); const r = tr.getBoundingClientRect(); const t = document.querySelector('.b-tower').getBoundingClientRect(); const box = { top: r.top - t.top + 84, bottom: r.bottom - t.top + 84 };
      return { letter: chip.textContent, bg: getComputedStyle(chip).backgroundColor, radius: getComputedStyle(chip).borderRadius,
        stripeColour: st.backgroundColor, stripeImage: st.backgroundImage, slot: Number(tr.dataset.slot), top: box.top, bottom: box.bottom }; })`);
    const tyreRgb = { S: 'rgb(229, 72, 77)', M: 'rgb(255, 210, 63)', H: 'rgb(241, 244, 248)' };
    const hex = (h) => `rgb(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)})`;
    // Car A: a solid stripe in the team colour. Car B (§3.6a): a split stripe, two 2 px bars with a 2 px gap.
    const stripeOk = (l) => B.ROSTER[l.slot].car === 'A'
      ? l.stripeColour === hex(B.ROSTER[l.slot].colour) && l.stripeImage === 'none'
      : l.stripeImage.includes(hex(B.ROSTER[l.slot].colour)) && /transparent 2px, transparent 4px|rgba\(0, 0, 0, 0\) 2px, rgba\(0, 0, 0, 0\) 4px/.test(l.stripeImage);
    const looksOk = looks.every((l) => tyreRgb[l.letter] === l.bg && l.radius === '50%' && stripeOk(l));
    const allVisible = looks.length === 12 && looks.every((l) => l.top >= 84 && l.bottom <= 604);
    record('B4 Tower: 12 rows all visible, INT/GAP toggle (G), round tyre icons, team stripes (split for car B)',
      headStart === 'INT' && head1 === 'INT' && head2 === 'GAP' && head3 === 'INT' && intOk && looksOk && allVisible,
      `header at start ${headStart}; at lap 30: ${head1} → G → ${head2} → G → ${head3}; INT = GAP difference to car ahead for all rows (±0.11 rounding): ${intOk}; ` +
      `INT ${JSON.stringify(int.map((r) => r.cells[6]))} GAP ${JSON.stringify(gap.map((r) => r.cells[6]))}; icons/stripes correct: ${looksOk}; ` +
      `${looks.length} rows inside the tower box (y 84–604, measured from the tower box): ${allVisible}; stripes ${JSON.stringify(looks.slice(0, 2).map((l) => l.stripeImage === 'none' ? l.stripeColour : l.stripeImage))}…`);
  });
}

// ---------- B5 Pit-stop pop-up, sound, radio; merged rival pit stops ----------
async function b5() {
  await withPage(9406, `${BASE}?seed=42&incidents=off`, {}, async (p) => {
    await start(p, { fast: true });
    await startRecorder(p, popupSnap);
    await until(p, `${lapNow} === 10`);
    const tBox = await p.eval('performance.now()');
    await p.key('b');
    await until(p, `${lapNow} === 11`);
    const radio = await p.eval(`document.getElementById('radio').innerText`);
    await until(p, `${lapNow} === 17`);
    const frames = await stopRecorder(p);
    const shown = (f) => f.cls.includes('shown') && !f.cls.includes('gated');
    const popups = [];
    for (const f of frames) if (shown(f) && (!popups.length || popups[popups.length - 1].line1 + popups[popups.length - 1].line2 !== f.line1 + f.line2)) popups.push(f);
    const mine = popups.find((f) => f.line1 === 'PIT STOP · VAR');
    const audio = await p.eval(`window.__audioLog.filter(e => e.t > ${tBox})`);
    const guns = audio.filter((e) => e.ev === 'noise' && e.filter === 'highpass' && e.freq === 3000).length;
    const saw = audio.some((e) => e.ev === 'osc' && e.type === 'sawtooth' && e.filter === 'lowpass');
    const merged = popups.filter((f) => f.line1 === 'PIT STOPS');
    // Independent count from a Node replica: boundaries with 2+ rival stops must never show a single PIT STOP pop-up.
    const rep = Sim.createRace(params, { difficulty: 'normal', startCompound: 'medium', seed: 42 }, { incidents_off: true });
    const multi = new Set(); const multiCodes = {};
    while (rep.lap < 16) {
      if (rep.lap + 1 === 10) Sim.setPlayerBox(rep, 'hard');
      const ev = Sim.stepRaceLap(rep, params).events.filter((e) => e.type === 'pit_stop' && e.slot !== ME);
      if (ev.length >= 2) { multi.add(rep.lap); for (const e of ev) multiCodes[B.ROSTER[e.slot].code] = rep.lap; }
    }
    const wrongSingles = popups.filter((f) => /^PIT STOP · (\w{3})$/.test(f.line1) && f.line1 !== 'PIT STOP · VAR' && multiCodes[f.line1.slice(-3)] !== undefined);
    record('B5 Pit-stop pop-up, wheel-gun sound and R8; rival stops merged',
      mine && mine.line2 === 'Medium → Hard · 23.0 s' && mine.lap === 11 && guns === 4 && saw && /ENGINEER\s*Good stop\. Out in P\d+ on Hard\./.test(radio) &&
        multi.size >= 1 && merged.length >= 1 && merged.every((f) => /^(\w{3} [\d.]+ s( \((SC|VSC)\))?)( · \w{3} [\d.]+ s( \((SC|VSC)\))?)+( \+\d+)?$/.test(f.line2)) && wrongSingles.length === 0,
      `?seed=42&incidents=off; "${mine && mine.line1}" / "${mine && mine.line2}" shown on lap ${mine && mine.lap}; wheel-gun bursts ${guns}, sawtooth pull-away ${saw}; ` +
      `radio R8 present; boundaries with 2+ rival stops (replica) ${[...multi].join(',')}; merged pop-ups ${JSON.stringify(merged.map((f) => f.line2))}; single pop-ups for those cars ${wrongSingles.length}`);
  });
}

// ---------- B6 Battle, B7 Fastest lap (full race, seed 42) ----------
async function b6b7() {
  await withPage(9407, `${BASE}?seed=42&incidents=off`, {}, async (p) => {
    await start(p, { fast: true });
    await startRecorder(p, popupSnap);
    const snaps = {};
    let lap = 1;
    while (!(await p.eval(`!document.getElementById('screen-result').hidden`))) {
      if (await p.eval(visible('overlay-neutral'))) await p.clickEl('#btn-neutral-stay');
      const now = await p.eval(`document.getElementById('screen-race').hidden ? 0 : ${lapNow}`);
      if (now && now !== lap) {
        snaps[now - 1] = await p.eval(`({ rows: ${towerSnap}, flag: document.getElementById('flag-text').textContent })`);
        lap = now;
      }
      await sleep(20);
    }
    const frames = await stopRecorder(p);
    const firsts = [];
    for (const f of frames) {
      if (!(f.cls.includes('shown') && !f.cls.includes('gated'))) continue;
      const prev = firsts[firsts.length - 1];
      if (!prev || prev.line1 + prev.line2 !== f.line1 + f.line2) firsts.push(f);
    }
    const battles = firsts.filter((f) => f.line1.startsWith('BATTLE FOR P'));
    const bBad = [];
    const lastByPair = {};
    for (const f of battles) {
      const k = Number(f.line1.match(/P(\d+)/)[1]);
      const [a, b] = f.line2.match(/^(\w{3}) vs (\w{3})/).slice(1);
      const snap = snaps[f.lap - 1];
      const row = snap && snap.rows[k];
      const val = row ? Number(row.cells[6].replace('+', '')) : NaN;
      if (!row || !(val <= 1.0) || !snap.flag.includes('GREEN') || !row.cells[3].startsWith(b) || !snap.rows[k - 1].cells[3].startsWith(a)) {
        bBad.push(`L${f.lap} snapshot ${snap ? JSON.stringify([snap.flag, snap.rows[k - 1].cells[3], row && row.cells[3], row && row.cells[6]]) : 'missing'}`);
      }
      const key = [a, b].sort().join('-');
      if (lastByPair[key] !== undefined && f.lap - lastByPair[key] < 5) bBad.push(`${key} repeated`);
      lastByPair[key] = f.lap;
    }
    record('B6 Battle pop-ups: P(k+1) INT ≤ 1.0 on green; no repeat within 5 boundaries', battles.length >= 1 && bBad.length === 0,
      `${battles.length} battle pop-ups: ${battles.map((f) => `L${f.lap} "${f.line1} / ${f.line2}"`).join('; ')}; problems: ${bBad.join(', ') || 'none'}`);

    const fls = firsts.filter((f) => f.line1.startsWith('FASTEST LAP · '));
    const fBad = [];
    let last = Infinity;
    for (const f of fls) {
      const [m, s] = f.line2.split(':');
      const t = Number(m) * 60 + Number(s);
      if (!(t < last)) fBad.push(`L${f.lap} not faster`);
      last = t;
      if (f.lap <= 3) fBad.push(`L${f.lap} too early`);
      const snap = snaps[f.lap - 1];
      const holder = snap && snap.rows.find((r) => r.cells[7].includes('★ FL'));
      if (!holder || !holder.cells[3].startsWith(f.line1.slice(-3))) fBad.push(`L${f.lap} badge ${snap ? (holder ? holder.cells[3] : 'none') : 'no snapshot'}`);
    }
    record('B7 Fastest-lap pop-ups: none for laps 1–2, holder = ★ FL badge, strictly faster', fls.length >= 1 && fBad.length === 0,
      `${fls.length} pop-ups: ${fls.map((f) => `L${f.lap} ${f.line1.slice(-3)} ${f.line2}`).join(', ')}; problems: ${fBad.join(', ') || 'none'}`);
  });
}

// ---------- Radio call helpers ----------
const callTokens = (events) => events.map((e) => {
  if (e.ev === 'osc' && e.type === 'sine') return e.freq === 1400 ? 'OPEN' : e.freq === 1000 ? 'CLOSE' : `SINE${e.freq}`;
  if (e.ev === 'noise' && e.filter === 'bandpass') return e.loop ? 'BED' : 'STATIC';
  if (e.ev === 'speak') return `SPEAK(${e.text}|${e.voice}|${e.pitch}|${e.rate})`;
  if (e.ev === 'cancel') return 'CANCEL';
  return null;
}).filter(Boolean);
const liveSnap = `({ live: ${visible('radio-live')}, speaker: document.getElementById('radio-speaker').textContent,
  headline: document.getElementById('radio-headline').textContent,
  bars: [...document.querySelectorAll('#wave span')].map(s => parseFloat(s.style.height)),
  colour: document.querySelector('#wave span').style.background })`;
// Times the ● LIVE indicator with a MutationObserver (independent of animation-frame rate).
async function watchLive(p) {
  await p.eval(`(() => { window.__live = []; let last = null; const el = document.getElementById('radio-live');
    new MutationObserver(() => { if (el.hidden !== last) { last = el.hidden; window.__live.push({ t: performance.now(), live: !el.hidden }); } })
      .observe(el, { attributes: true, attributeFilter: ['hidden'] }); })()`);
}
async function liveDuration(p) {
  const log = await p.eval('window.__live');
  const on = log.findIndex((e) => e.live);
  const off = log.findIndex((e, i) => i > on && !e.live);
  return on >= 0 && off > on ? (log[off].t - log[on].t) / 1000 : null;
}

// B arms a box (R2 radio call) and B again cancels it, so the call runs alone with no pit stop after it.
async function boxCallOnly(p) {
  await p.key('b');
  await p.key('b');
}
const transcriptRows = `[...document.querySelectorAll('#radio li')].map(li => li.querySelector('.who').textContent + ' ' + li.lastChild.textContent)`;
const firstCall = (tokens) => tokens.slice(0, tokens.indexOf('CLOSE') + 1);

// ---------- B8 Radio card and call sequence ----------
async function b8() {
  await withPage(9408, `${BASE}?seed=42`, {}, async (p) => {
    await start(p);
    await until(p, `${lapNow} === 2`);
    const t0 = await p.eval('performance.now()');
    await startRecorder(p, liveSnap);
    await boxCallOnly(p);
    await sleep(300);
    const a = await p.eval(liveSnap);
    await sleep(200);
    const b = await p.eval(liveSnap);
    await until(p, `!(${visible('radio-live')})`, { stayOut: false });
    await sleep(150);
    const end = await p.eval(liveSnap);
    await stopRecorder(p);
    const tokens = firstCall(callTokens(await p.eval(`window.__audioLog.filter(e => e.t >= ${t0})`)));
    const expected = ['OPEN', 'STATIC', 'BED', 'SPEAK(Box, box. Box this lap.|Fake Engineer|1|1.1)', 'STATIC', 'BED', 'SPEAK(Copy.|Fake Driver|0.85|1.1)', 'STATIC', 'CLOSE'];
    const rows = await p.eval(transcriptRows);
    const iBox = rows.indexOf('ENGINEER Box, box. Hard ready.');
    const transcript = rows.slice(Math.max(0, iBox - 1), iBox + 1);
    record('B8 Radio card and call sequence (beep → static → engineer → static → driver "Copy." → static → beep)',
      a.live && a.speaker === 'ENGINEER' && a.headline === 'Box, box. Hard ready.' && a.colour === 'rgb(255, 176, 32)' &&
        JSON.stringify(a.bars) !== JSON.stringify(b.bars) && JSON.stringify(tokens) === JSON.stringify(expected) &&
        iBox >= 1 && rows[iBox - 1] === 'DRIVER Copy.' && !end.live && end.bars.every((h) => h === 2),
      `headline "${a.speaker}: ${a.headline}", LIVE ${a.live}, bars animating (${a.bars.join(',')} → ${b.bars.join(',')}); ` +
      `audio sequence ${tokens.join(' → ')}; transcript ${JSON.stringify(transcript)}; after the call: LIVE ${end.live}, bars ${end.bars.join(',')}`);
  });
}

// ---------- B9 Mute ----------
async function b9() {
  await withPage(9409, `${BASE}?seed=42`, {}, async (p) => {
    await start(p);
    await until(p, `${lapNow} === 2`);
    await boxCallOnly(p);
    await until(p, `window.__audioLog.some(e => e.ev === 'speak')`, { stayOut: false, timeout: 15000 }).catch(async (e) => {
      throw new Error(`no speech: ${await p.eval(`JSON.stringify([PitWallAudio.state, PitWallAudio.sound, PitWallAudio.voice, PitWallAudio.voiceUnavailable, document.getElementById('radio').innerText.slice(0, 200)])`)}`);
    });
    const tMute = await p.eval('performance.now()');
    await p.key('m');
    const label = await p.eval(`document.getElementById('btn-sound').textContent + '|' + document.getElementById('btn-sound').getAttribute('aria-pressed')`);
    const speaking = await p.eval('speechSynthesis.speaking');
    await until(p, `!(${visible('radio-live')})`, { stayOut: false });
    await startRecorder(p, liveSnap);
    await boxCallOnly(p); // a new radio call while muted
    await sleep(400);
    const during = await p.eval(liveSnap);
    await until(p, `!(${visible('radio-live')})`, { stayOut: false });
    await stopRecorder(p);
    const after = await p.eval(`window.__audioLog.filter(e => e.t > ${tMute} + 20)`);
    const sounds = after.filter((e) => e.ev === 'osc' || e.ev === 'noise' || e.ev === 'speak');
    const cancelled = after.some((e) => e.ev === 'cancel') || (await p.eval(`window.__audioLog.some(e => e.ev === 'cancel' && e.t >= ${tMute})`));
    const lines = await p.eval(`[...document.querySelectorAll('#radio li')].filter(li => li.innerText.includes('Box, box.')).length`);
    await p.send('Page.reload');
    await sleep(800);
    const setupLabel = await p.eval(`document.getElementById('setup-sound').textContent`);
    await p.eval(`document.getElementById('btn-grid').click()`);
    await p.clickEl('#btn-start');
    await sleep(150);
    const raceLabel = await p.eval(`document.getElementById('btn-sound').textContent`);
    record('B9 Mute (M): speech stops, no further sound, card still animates, setting persists',
      label === '♪ MUTED|false' && cancelled && !speaking && sounds.length === 0 && during.live && lines === 2 && setupLabel === '♪ MUTED' && raceLabel === '♪ MUTED',
      `button "${label}"; speech cancelled ${cancelled}, speaking ${speaking}; audio events after mute ${sounds.length}; ` +
      `muted call still animates (LIVE ${during.live}); "Box, box." transcript lines ${lines}; after reload: Screen A "${setupLabel}", race "${raceLabel}"`);
  });
}

// ---------- B10 Voice off and fallback ----------
const HOLD_EXPECT = (0.07 + 0.18 + Math.max(1.2, 0.06 * 'Box, box. Hard ready.'.length) + 0.12 + Math.max(1.2, 0.06 * 'Copy.'.length) + 0.15 + 0.06);
async function silentCall(port, initScripts, toggleVoiceOff) {
  return withPage(port, `${BASE}?seed=42`, { initScripts: [AUDIO_SPY, ...initScripts] }, async (p) => {
    await start(p);
    if (toggleVoiceOff) {
      await p.key('v');
      await p.waitFor('PitWallAudio.voice === false', 5000);
    }
    await until(p, `${lapNow} === 2`);
    await sleep(toggleVoiceOff ? 0 : 2300 - 0); // let the 2 s voice wait expire for the no-voices case
    const button = await p.eval(`(() => { const b = document.getElementById('btn-voice'); return [b.textContent, b.disabled, b.title]; })()`);
    const t0 = await p.eval('performance.now()');
    await watchLive(p);
    await boxCallOnly(p);
    await sleep(500);
    await until(p, `!(${visible('radio-live')})`, { stayOut: false });
    const tokens = firstCall(callTokens(await p.eval(`window.__audioLog.filter(e => e.t >= ${t0})`)));
    return { button, tokens, live: await liveDuration(p) };
  });
}
async function b10() {
  const [off, none, empty] = await Promise.all([
    silentCall(9410, [FAKE_SPEECH], true),
    silentCall(9411, [NO_SPEECH], false),
    silentCall(9412, [NO_VOICES], false),
  ]);
  const silentSeq = JSON.stringify(['OPEN', 'STATIC', 'STATIC', 'STATIC', 'CLOSE']);
  record('B10 Voice OFF (V): beep → static → beep, no speech, card ≈ 0.06 s/char (1.2–4 s per line)',
    off.button[0] === 'VOICE OFF' && JSON.stringify(off.tokens) === silentSeq && Math.abs(off.live - HOLD_EXPECT) < 0.3,
    `button "${off.button[0]}"; audio ${off.tokens.join(' → ')}; card live ${off.live && off.live.toFixed(2)} s (expected ${HOLD_EXPECT.toFixed(2)} s)`);
  record('B10 Fallback: no speechSynthesis → VOICE N/A (disabled), calls run silent',
    none.button[0] === 'VOICE N/A' && none.button[1] === true && none.button[2] === 'No speech voice in this browser' &&
      JSON.stringify(none.tokens) === silentSeq && Math.abs(none.live - HOLD_EXPECT) < 0.3,
    `button ${JSON.stringify(none.button)}; audio ${none.tokens.join(' → ')}; card live ${none.live && none.live.toFixed(2)} s`);
  record('B10 Fallback: speechSynthesis with no voices after 2 s → VOICE N/A, calls run silent',
    empty.button[0] === 'VOICE N/A' && empty.button[1] === true && JSON.stringify(empty.tokens) === silentSeq,
    `button ${JSON.stringify(empty.button)}; audio ${empty.tokens.join(' → ')}`);
}

// ---------- B11 First-click gating ----------
async function b11() {
  await withPage(9413, `${BASE}?seed=42`, { initScripts: [AUDIO_SPY, SPY_SPEECH] }, async (p) => {
    // Drive a race with untrusted (scripted) clicks only: GRID, START, GO, FAST, BOX. None may unlock audio.
    await p.eval(`document.getElementById('btn-grid').click()`);
    await p.eval(`document.getElementById('btn-start').click()`);
    await sleep(100);
    await p.eval(`document.getElementById('btn-go').click()`);
    await p.eval(`document.getElementById('btn-fast').click()`);
    await until(p, `${lapNow} === 3`, { stayOut: false });
    await p.eval(`document.getElementById('btn-box').click()`);
    await until(p, `${lapNow} === 5`, { stayOut: false });
    const locked = await p.eval(`({ state: PitWallAudio.state, ctx: window.__ctxCount, speak: window.__speakCalls, speaking: speechSynthesis.speaking,
      lines: document.querySelectorAll('#radio li').length, live: ${visible('radio-live')} })`);
    await p.eval(`document.getElementById('btn-pause').click()`);
    await p.clickEl('.radio-card .transcript-title'); // one trusted click on plain text
    await sleep(200);
    const unlocked = await p.eval(`({ state: PitWallAudio.state, ctx: window.__ctxCount, resumed: window.__audioLog.some(e => e.ev === 'resume') })`);
    record('B11 First-click gating: locked until the first trusted gesture, then running',
      locked.state === 'locked' && locked.ctx === 0 && locked.speak === 0 && locked.speaking === false && locked.lines >= 3 && !locked.live &&
        unlocked.state === 'running' && unlocked.ctx === 1 && unlocked.resumed,
      `after 4 laps driven by scripted clicks (incl. a box call): state "${locked.state}", AudioContexts ${locked.ctx}, speak() calls ${locked.speak}, ` +
      `speaking ${locked.speaking}, transcript lines ${locked.lines}; after one real click: state "${unlocked.state}", AudioContexts ${unlocked.ctx}, resume() called ${unlocked.resumed}`);
  });
  await withPage(9414, `${BASE}?seed=42`, {}, async (p) => {
    await p.eval(`document.getElementById('btn-grid').click()`);
    await p.clickEl('#btn-start');
    await sleep(150);
    const t0 = await p.eval('performance.now()');
    await p.clickEl('#btn-go');
    await sleep(250);
    const bar = await p.eval(`parseFloat(document.getElementById('lap-progress').style.width)`);
    const sfx = await p.eval(`window.__audioLog.filter(e => e.t >= ${t0})`);
    const blips = sfx.filter((e) => e.ev === 'osc' && e.type === 'square' && e.freq === 660).map((e) => e.at);
    const whoosh = sfx.find((e) => e.ev === 'noise' && e.filter === 'lowpass');
    const spacing = blips.every((at, i) => Math.abs(at - i * 0.2) < 0.02);
    record('B11 GO plays lights-out blips while the lap-1 bar is already filling',
      blips.length === 5 && spacing && whoosh && Math.abs(whoosh.at - 1.05) < 0.02 && bar > 0,
      `5 square 660 Hz blips scheduled at ${blips.map((a) => a.toFixed(2)).join(', ')} s, whoosh at ${whoosh && whoosh.at.toFixed(2)} s; lap-1 bar ${bar.toFixed(1)} % after 250 ms`);
  });
}

// ---------- B12 Reduced motion ----------
async function motionProbe(port, reduced) {
  return withPage(port, `${BASE}?seed=42&sc=4&incidents=off`, { reducedMotion: reduced }, async (p) => {
    await start(p, { fast: true });
    // Dots within one lap.
    await until(p, `${lapNow} === 2`);
    await startRecorder(p, `Object.assign({ lap: ${lapNow} }, ${dotSnap(ME)})`);
    await until(p, `${lapNow} === 3`);
    const frames = (await stopRecorder(p)).filter((f) => f.lap === 2);
    const moves = new Set(frames.map((f) => `${f.x.toFixed(3)},${f.y.toFixed(3)}`)).size;
    const halo = await p.eval(`getComputedStyle(document.querySelector('#map .halo')).animationName`);
    // Radio call: wave pattern.
    await boxCallOnly(p);
    await sleep(400);
    const w1 = await p.eval(liveSnap);
    await sleep(250);
    const w2 = await p.eval(liveSnap);
    // Pop-up slide and SC flag (SC on lap 4).
    await startRecorder(p, popupSnap);
    await until(p, visible('overlay-neutral'), { stayOut: false });
    const flagAnim = await p.eval(`getComputedStyle(document.getElementById('flag-banner')).animationName`);
    await p.clickEl('#btn-neutral-stay');
    await until(p, `${lapNow} === 7`, { stayOut: false });
    const pf = await stopRecorder(p);
    const isShown = (f) => f.cls.includes('shown') && !f.cls.includes('gated');
    const firstShown = pf.find((f, i) => i > 0 && isShown(f) && !(isShown(pf[i - 1]) && pf[i - 1].line1 === f.line1));
    const transition = await p.eval(`getComputedStyle(document.getElementById('popup')).transitionDuration`);
    const rowAnim = await p.eval(`(() => { const tr = document.createElement('tr'); tr.className = 'gain'; document.getElementById('tower-body').appendChild(tr);
      const v = getComputedStyle(tr).animationTimingFunction; tr.remove(); return v; })()`);
    return { moves, frames: frames.length, halo, w1, w2, flagAnim, firstShown, transition, rowAnim };
  });
}

// B12 results: same seed and inputs with reduced motion, full motion and build ab33796.
async function resultRun(port, url, reduced) {
  return withPage(port, url, { reducedMotion: reduced }, async (p) => {
    await start(p, { fast: true });
    await until(p, `${lapNow} === 10`);
    await p.key('b');
    await until(p, `!document.getElementById('screen-result').hidden`);
    return p.eval(`[...document.querySelectorAll('#result-body tr')].map(tr => tr.innerText.replace(/\\s+/g, ' ').trim())`);
  });
}

async function b12() {
  const [red, full] = await Promise.all([motionProbe(9415, true), motionProbe(9416, false)]);
  const [rRed, rFull] = await Promise.all([resultRun(9417, `${BASE}?seed=42`, true), resultRun(9418, `${BASE}?seed=42`, false)]);
  const fixed = [10, 17, 24, 14, 20, 12, 23, 16, 11, 19, 13, 18];
  const identity = (t) => t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)';
  record('B12 Reduced motion: dots/SC only at boundaries, no slide, fixed wave, no pulse/flash',
    red.moves === 1 && red.frames > 20 && red.halo === 'none' && JSON.stringify(red.w1.bars) === JSON.stringify(fixed) &&
      JSON.stringify(red.w2.bars) === JSON.stringify(fixed) && red.flagAnim === 'none' && red.firstShown && identity(red.firstShown.transform) &&
      red.transition === '0s' && /^steps\(1(, end)?\)$/.test(red.rowAnim),
    `reduced: player dot ${red.moves} position over ${red.frames} frames of lap 2; halo animation "${red.halo}"; wave while speaking ${red.w1.bars.join(',')} then ${red.w2.bars.join(',')}; ` +
    `SC banner animation "${red.flagAnim}"; first pop-up frame transform "${red.firstShown && red.firstShown.transform}", transition ${red.transition}; row highlight timing "${red.rowAnim}"`);
  record('B12 Full motion (control): dots move every frame, slide-in, random wave, halo and banner pulse on',
    full.moves > 20 && full.halo === 'halo' && JSON.stringify(full.w1.bars) !== JSON.stringify(full.w2.bars) && full.flagAnim === 'pulse' &&
      full.firstShown && !identity(full.firstShown.transform) && full.transition !== '0s',
    `full: player dot ${full.moves} positions over ${full.frames} frames; halo "${full.halo}"; wave ${full.w1.bars.join(',')} then ${full.w2.bars.join(',')}; ` +
    `SC banner "${full.flagAnim}"; first pop-up frame transform "${full.firstShown && full.firstShown.transform}", transition ${full.transition}; row highlight timing "${full.rowAnim}"`);
  // §13.2: the comparison with build ab33796 is retired (brief #3 changes the sim on purpose).
  const same = JSON.stringify(rRed) === JSON.stringify(rFull);
  record('B12 Results unchanged: reduced motion = full motion (same seed, tyre and box laps)', same && rFull.length === 12,
    `seed 42, MEDIUM, box lap 10 (Hard): ${same ? 'both classification tables identical' : 'DIFFER'} (${rFull.length} rows); ${JSON.stringify(rFull)}${same ? '' : ` | ${JSON.stringify(rRed)}`}`);
}

// A thrown error is a FAIL for that test, never a silent pass. Tests run in small groups: two dozen
// headless Chromes at once starve the frame rate and distort every real-time measurement.
const guard = (name, fn) => fn().catch((e) => record(`${name} (error)`, false, (e.stack || e.message).split('\n').slice(0, 2).join(' ')));
const GROUPS = [
  [['B1', b1], ['B2', b2], ['B3', b3], ['B3 placement', b3place]],
  [['B4', b4], ['B5', b5], ['B8', b8], ['B9', b9]],
  [['B6/B7', b6b7], ['B10', b10]],
  [['B11', b11], ['B12', b12]],
];
// ONLY=B9 (comma-separated) runs a subset.
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const group of GROUPS) await Promise.all(group.filter(([n]) => !only || only.includes(n)).map(([n, f]) => guard(n, f)));

console.log('\nSUMMARY');
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.test}`);
process.exit(results.length > 0 && results.every((r) => r.pass) ? 0 : 1);

// Pit Wall — rendering, input and real-time clock. All race maths lives in sim.js.
// Built from: tasks/in-progress/04-developer-build-game.md, output/game-designer/design-doc-v2.md
//   §2 (tick and speeds), §3 (screens), §4 (controls), §6 (events, radio), §7 (result), §8 (test hooks).
(function () {
  'use strict';

  const P = globalThis.PITWALL_PARAMS;
  const Sim = globalThis.PitWallSim;
  const D = Sim.DESIGN;

  // UI timings from design §2 and §3.2 (not physics).
  const SECONDS_PER_LAP = { normal: 3.0, fast: 2.4 };
  const BOX_LOCK_MS = 1000;
  const RADIO_LINES = 5;
  const RULE_URGENT_LAPS = 10;
  const MAX_FRAME_MS = 250;
  const COACH_LINES = {
    1: 'Engineer: Tyres are fresh — watch the wear bar.',
    2: 'Engineer: Box with B when the bar goes amber.',
    3: 'Engineer: Safety car = cheap pit stop.',
  };

  // Design §8 test hooks.
  const query = new URLSearchParams(location.search);
  const urlSeed = query.has('seed') ? Number(query.get('seed')) : null;
  const urlScLap = query.has('sc') ? Number(query.get('sc')) : null;

  const $ = (id) => document.getElementById(id);
  const softness = Sim.compoundsBySoftness(P);
  const letter = (c) => c[0].toUpperCase();
  const label = (c) => c[0].toUpperCase() + c.slice(1);
  const chip = (c) => `<span class="chip ${c}">${letter(c)}</span>`;
  const shortName = (slot) => {
    const info = Sim.carInfo(slot);
    const [first, last] = info.driver.split(' ');
    return `${first[0]}. ${last} (${info.short})`;
  };
  const surname = (slot) => Sim.carInfo(slot).driver.split(' ')[1];
  const spaced = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const targetText = (d) => (D.targetPosition[d] === 1 ? 'P1' : `P${D.targetPosition[d]} or better`);

  function formatLap(s) {
    const m = Math.floor(s / 60);
    return `${m}:${(s - m * 60).toFixed(3).padStart(6, '0')}`;
  }

  function formatTotal(s) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s - h * 3600) / 60);
    const sec = (s - h * 3600 - m * 60).toFixed(1).padStart(4, '0');
    return `${h}:${String(m).padStart(2, '0')}:${sec}`;
  }

  // Best score storage (design §7); the game works without storage.
  function loadBest(d) {
    try {
      const v = localStorage.getItem(`pitwall.best.${d}`);
      return v === null ? null : Number(v);
    } catch (e) {
      return null;
    }
  }

  function saveBest(d, score) {
    try {
      localStorage.setItem(`pitwall.best.${d}`, String(score));
    } catch (e) {
      // Storage unavailable: best score simply is not kept.
    }
  }

  const ui = {
    screen: 'setup',
    difficulty: 'normal',
    startCompound: 'medium',
    race: null,
    speed: 'normal',
    paused: true,
    overlay: null, // 'lights' | 'sc' | null
    progress: 0,
    lastFrame: null,
    nextTyre: null,
    boxLockUntil: 0,
    radio: [],
    tyreLevel: 'green',
  };

  function show(screen) {
    ui.screen = screen;
    $('screen-setup').hidden = screen !== 'setup';
    $('screen-race').hidden = screen !== 'race';
    $('screen-result').hidden = screen !== 'result';
  }

  // ---------- Screen A ----------
  function renderSetup() {
    const d = ui.difficulty;
    $('setup-target').textContent = `Target: finish ${targetText(d)}`;
    $('setup-grid').textContent = `Grid slot: P${P.player_grid_slot_index_by_difficulty[d] + 1}`;
    const paceWords = ['fastest', 'middle', 'slowest'];
    $('tyre-cards').innerHTML = softness.map((c, i) => `
      <button class="tyre-card ${c}${c === ui.startCompound ? ' selected' : ''}" data-compound="${c}"
        title="Start the race on ${label(c)}">
        <strong>${chip(c)} ${c.toUpperCase()}</strong>
        Pace: ${paceWords[Math.min(i, paceWords.length - 1)]}<br>
        Cliff: lap ${P.compounds[c].cliff_lap}
      </button>`).join('');
    $('setup-selected').textContent = `Selected: ${ui.startCompound.toUpperCase()}`;
    $('setup-race-info').textContent =
      `Race: ${P.race_laps} laps · Pit loss ~${P.pit_loss_s}s (~${P.sc_pit_loss_s}s under SC)`;
    const best = loadBest(d);
    $('setup-best').textContent = best === null ? 'Best score: —' : `Best score (${d.toUpperCase()}): ${spaced(best)}`;
  }

  function showSetup() {
    ui.race = null;
    show('setup');
    renderSetup();
  }

  // ---------- Race ----------
  function startRace(seed) {
    ui.race = Sim.createRace(P, {
      difficulty: ui.difficulty,
      startCompound: ui.startCompound,
      seed,
      forcedScLap: urlScLap,
    });
    ui.nextTyre = Sim.defaultNextTyre(P, ui.startCompound);
    ui.radio = [];
    ui.speed = 'normal';
    ui.paused = true;
    ui.overlay = 'lights';
    ui.progress = 0;
    ui.boxLockUntil = 0;
    ui.tyreLevel = 'green';
    $('lights-info').innerHTML =
      `Starting on: ${chip(ui.startCompound)} ${ui.startCompound.toUpperCase()} · Grid P${ui.race.cars[0].gridPos}`;
    show('race');
    renderTower({});
    renderRace();
  }

  function radio(lap, text) {
    ui.radio.unshift({ lap, text });
    ui.radio.length = Math.min(ui.radio.length, RADIO_LINES);
  }

  function currentLap() {
    return ui.race.lap + 1;
  }

  function playerArmed() {
    return ui.race.cars[0].boxCall !== null;
  }

  function canArmBox() {
    const race = ui.race;
    return ui.screen === 'race' && ui.overlay !== 'lights' && !race.finished &&
      Sim.canBox(race, currentLap()) && performance.now() >= ui.boxLockUntil;
  }

  function armBox() {
    if (!canArmBox() || playerArmed()) return;
    ui.race.cars[0].boxCall = { compound: ui.nextTyre };
    radio(currentLap(), `Engineer: Box, box. ${label(ui.nextTyre)} ready.`);
    renderRace();
  }

  function cancelBox() {
    if (!playerArmed() || ui.race.finished) return;
    ui.race.cars[0].boxCall = null;
    renderRace();
  }

  function selectNextTyre(c) {
    if (ui.screen !== 'race') return;
    ui.nextTyre = c;
    if (playerArmed()) ui.race.cars[0].boxCall = { compound: c };
    renderRace();
  }

  function go() {
    ui.overlay = null;
    ui.paused = false;
    ui.speed = 'normal';
    radio(1, COACH_LINES[1]);
    renderRace();
  }

  function resume() {
    ui.overlay = null;
    ui.paused = false;
    renderRace();
  }

  function setSpeed(speed) {
    ui.speed = speed;
    if (!ui.overlay) ui.paused = false;
    renderRace();
  }

  function togglePause() {
    if (ui.overlay) return;
    ui.paused = !ui.paused;
    renderRace();
  }

  // Design §2 steps 2–7 for lap n; the sim does steps 3–5.
  function tick() {
    const race = ui.race;
    const n = currentLap();
    const prevOrder = race.order.slice();
    const prevPos = prevOrder.indexOf(0) + 1;
    const events = Sim.stepLap(race);
    const me = race.cars[0];
    const pos = race.order.indexOf(0) + 1;
    const left = race.raceLaps - n;

    for (const e of events) {
      if (e.type !== 'pit') continue;
      if (e.slot === 0) {
        radio(n, `Engineer: Good stop. Out in P${pos} on ${label(e.to)}.`);
        ui.nextTyre = Sim.defaultNextTyre(P, me.compound);
        ui.boxLockUntil = performance.now() + BOX_LOCK_MS;
        setTimeout(renderRace, BOX_LOCK_MS + 20);
      } else {
        const info = Sim.carInfo(e.slot);
        radio(n, `${info.short} (${surname(e.slot)}) pitted: ${label(e.from)} → ${label(e.to)}${e.underSc ? ' (under SC)' : ''}`);
      }
    }

    if (pos < prevPos) radio(n, `Engineer: P${pos}! Gained on ${Sim.carInfo(race.order[pos]).driver}.`);
    else if (pos > prevPos) radio(n, `Engineer: Lost P${prevPos} to ${Sim.carInfo(race.order[prevPos - 1]).driver}.`);

    const st = Sim.tyreStatus(P, me.compound, me.age, race.difficulty);
    if (st.level !== ui.tyreLevel) {
      if (st.level === 'amber') radio(n, `Engineer: ${label(me.compound)}s are ${st.lapsToCliff} laps from the cliff. Think about boxing.`);
      if (st.level === 'red') radio(n, 'Engineer: We\'re past the cliff — losing time every lap!');
      ui.tyreLevel = st.level;
    }

    if (left === 10 && me.used.length < 2) radio(n, 'Engineer: We still need a second compound — we have to stop.');
    if (left === 5) radio(n, 'Engineer: Five laps to go. Bring it home.');
    if (left === 2 && me.used.length < 2) radio(n, 'Engineer: LAST CHANCE — box this lap or we\'re classified last.');

    if (Sim.isScLap(race, n) && !Sim.isScLap(race, n + 1) && !race.finished) radio(n, 'Green flag. Push.');
    const deployed = events.some((e) => e.type === 'sc');
    if (deployed) radio(n, 'SAFETY CAR, SAFETY CAR. Box opportunity.');
    if (!race.finished && Sim.isScLap(race, n + 1) && race.scEnd === n + 1) {
      radio(n + 1, 'SC in this lap — last chance for a cheap stop.');
    }
    if (COACH_LINES[n + 1] && !race.finished) radio(n + 1, COACH_LINES[n + 1]);

    const flashes = {};
    race.order.forEach((slot, i) => {
      const before = prevOrder.indexOf(slot);
      if (i < before) flashes[slot] = 'gain';
      if (i > before) flashes[slot] = 'loss';
    });

    if (race.finished) {
      showResult();
      return;
    }
    if (deployed) {
      ui.overlay = 'sc';
      ui.paused = true;
    }
    renderTower(flashes);
    renderRace();
  }

  function renderTower(flashes) {
    const race = ui.race;
    const leader = race.cars[race.order[0]].cum;
    $('tower-body').innerHTML = race.order.map((slot, i) => {
      const car = race.cars[slot];
      const cls = [slot === 0 ? 'me' : '', flashes[slot] || ''].join(' ').trim();
      return `<tr class="${cls}">
        <td>${i + 1}</td>
        <td>${slot === 0 ? '► ' : ''}${shortName(slot)}</td>
        <td>${chip(car.compound)}${car.age}</td>
        <td>${car.stops}</td>
        <td>${i === 0 ? 'LEAD' : `+${(car.cum - leader).toFixed(1)}`}</td>
        <td>${car.pitThisLap ? '<span class="tag pit">PIT</span>' : ''}</td>
      </tr>`;
    }).join('');
  }

  function renderRace() {
    const race = ui.race;
    if (!race || ui.screen !== 'race') return;
    const lap = currentLap();
    const me = race.cars[0];
    const pos = race.order.indexOf(0) + 1;

    $('lap-counter').textContent = `LAP ${ui.overlay === 'lights' ? 0 : lap} / ${race.raceLaps}`;
    const flag = $('flag-status');
    if (ui.overlay !== 'lights' && Sim.isScLap(race, lap)) {
      const lapsLeft = race.scEnd - lap + 1;
      flag.textContent = lapsLeft === 1 ? '■ SAFETY CAR IN THIS LAP' : `■ SAFETY CAR — ${lapsLeft} laps left`;
      flag.className = 'flag sc';
    } else {
      flag.textContent = '● GREEN FLAG';
      flag.className = 'flag green';
    }

    $('btn-pause').textContent = ui.paused && !ui.overlay ? '▶ RESUME' : '❚❚ PAUSE';
    $('btn-normal').classList.toggle('active', ui.speed === 'normal');
    $('btn-fast').classList.toggle('active', ui.speed === 'fast');

    // Your car panel
    const delta = me.gridPos - pos;
    $('car-position').textContent = `P${pos}  (grid P${me.gridPos}, ${delta > 0 ? '+' : delta < 0 ? '−' : '±'}${Math.abs(delta)})`;
    $('car-tyre').innerHTML = `${chip(me.compound)} ${label(me.compound)}  age ${me.age} laps`;
    const st = Sim.tyreStatus(P, me.compound, me.age, race.difficulty);
    $('wear-fill').style.width = `${st.fill * 100}%`;
    $('wear-fill').className = st.level;
    const wearText = $('wear-text');
    wearText.className = st.level;
    wearText.textContent = st.level === 'red' ? 'PAST CLIFF — losing time'
      : st.level === 'amber' ? `Cliff in ${st.lapsToCliff} laps` : '';
    $('car-last-lap').textContent = me.lastLap === null ? '—'
      : `${formatLap(me.lastLap)}${me.prevLap === null ? '' : `  (${me.lastLap >= me.prevLap ? '+' : '−'}${Math.abs(me.lastLap - me.prevLap).toFixed(2)})`}`;
    $('car-fuel').textContent = `${Sim.fuelAtLap(P, lap).toFixed(1)} kg`;
    const ahead = pos > 1 ? race.cars[race.order[pos - 2]] : null;
    const behind = pos < race.order.length ? race.cars[race.order[pos]] : null;
    $('car-gaps').textContent = `ahead: ${ahead ? (me.cum - ahead.cum).toFixed(1) : '—'}  behind: ${behind ? (behind.cum - me.cum).toFixed(1) : '—'}`;
    $('car-stops').textContent = `${me.stops}   Compounds used: ${me.used.map(letter).join(', ')}`;
    const badge = $('rule-badge');
    badge.hidden = me.used.length >= 2;
    badge.classList.toggle('urgent', race.raceLaps - race.lap <= RULE_URGENT_LAPS);

    // Pit call
    $('next-tyre-buttons').innerHTML = softness.map((c, i) =>
      `<button class="${c}${c === ui.nextTyre ? ' selected' : ''}" data-next="${c}" title="Next tyre: ${label(c)} (${i + 1})">${letter(c)}</button>`).join(' ');
    const rejoin = $('rejoin');
    rejoin.hidden = race.difficulty === 'hard';
    rejoin.textContent = `If you box now: rejoin ~P${Sim.rejoinProjection(race, lap)}`;
    const box = $('btn-box');
    box.hidden = playerArmed();
    $('box-armed').hidden = !playerArmed();
    box.disabled = !canArmBox();
    box.title = Sim.canBox(race, lap) ? 'Pit at the end of this lap (B)' : 'No stops on the last lap';

    $('radio').innerHTML = ui.radio.map((r) => `<li><span class="lap">L${r.lap}</span>${r.text}</li>`).join('');

    $('overlay-lights').hidden = ui.overlay !== 'lights';
    $('overlay-sc').hidden = ui.overlay !== 'sc';
    if (ui.overlay === 'sc') {
      $('sc-title').textContent = `■ SAFETY CAR DEPLOYED — LAP ${race.scStart}`;
      $('sc-loss').textContent = `Pit loss this lap ~${P.sc_pit_loss_s}s instead of ~${P.pit_loss_s}s`;
      $('sc-length').textContent = `SC out for ${P.sc_duration_laps} laps.`;
      $('sc-rejoin').textContent = `Rejoin if you box: ~P${Sim.rejoinProjection(race, race.scStart)}`;
      $('btn-sc-box').disabled = !Sim.canBox(race, race.scStart) || performance.now() < ui.boxLockUntil;
    }
  }

  // ---------- Screen C ----------
  function showResult() {
    const race = ui.race;
    const cls = Sim.classify(race);
    const score = Sim.scoreRace(race, cls);
    const me = race.cars[0];
    const d = race.difficulty;

    const banner = $('result-banner');
    banner.textContent = score.targetMet ? `★ TARGET MET — P${score.position} ★` : `TARGET MISSED — P${score.position}`;
    banner.className = score.targetMet ? 'met' : 'missed';
    $('result-sub').textContent = `Port Aurelia GP · ${d.toUpperCase()} · target P${D.targetPosition[d]}`;

    $('result-body').innerHTML = cls.map((r) => `<tr class="${r.slot === 0 ? 'me' : ''}">
      <td>${r.pos}</td>
      <td>${r.slot === 0 ? '► ' : ''}${shortName(r.slot)}</td>
      <td>${formatTotal(r.cum)}</td>
      <td>${r.pos === 1 ? '—' : `+${r.gap.toFixed(1)}`}</td>
      <td>${r.stops}</td>
      <td>${r.stints.map((s) => `${letter(s.compound)}${s.laps}`).join(' → ')}</td>
      <td>${r.rule ? '<span class="tag rule">RULE</span>' : ''}</td>
    </tr>`).join('');

    const best = loadBest(d);
    const newBest = best === null || score.total > best;
    if (newBest) saveBest(d, score.total);
    const s = D.score;
    $('score-body').innerHTML = `
      <tr><td>Cars beaten</td><td>${score.carsBeaten} × ${s.perCarBeaten}</td><td>${spaced(score.carsBeaten * s.perCarBeaten)}</td></tr>
      <tr><td>Positions gained</td><td>+${score.gained} × ${s.perPositionGained}</td><td>${spaced(score.gained * s.perPositionGained)}</td></tr>
      <tr><td>Target met</td><td></td><td>${score.targetMet ? s.targetMet : 0}</td></tr>
      <tr><td>Subtotal</td><td></td><td>${spaced(score.subtotal)}</td></tr>
      <tr class="total"><td>Difficulty ×${score.multiplier.toFixed(1)} (${d.toUpperCase()})</td>
        <td>${newBest ? `<span class="new-best">NEW BEST!${best === null ? '' : ` (was ${spaced(best)})`}</span>` : ''}</td>
        <td>${spaced(score.total)}</td></tr>`;

    // Design §3.4 YOUR RACE line: first matching rule.
    const pastCliff = me.stints.reduce((worst, st) => (st.pastCliff > worst.pastCliff ? st : worst), { pastCliff: 0 });
    let line;
    if (me.used.length < 2) line = 'Classified last: only one compound used.';
    else if (me.scPitLaps.length) line = `Your stop under safety car on lap ${me.scPitLaps[0]} saved ~${P.pit_loss_s - P.sc_pit_loss_s}s.`;
    else if (pastCliff.pastCliff > 3) line = `You ran ${pastCliff.pastCliff} laps past the cliff on ${label(pastCliff.compound)}.`;
    else line = `Clean race: ${me.stops} stop${me.stops === 1 ? '' : 's'}.`;
    $('your-race').textContent = `YOUR RACE: ${line}`;
    show('result');
  }

  // ---------- Clock ----------
  function frame(t) {
    if (ui.lastFrame === null) ui.lastFrame = t;
    const dt = Math.min(t - ui.lastFrame, MAX_FRAME_MS);
    ui.lastFrame = t;
    if (ui.screen === 'race' && !ui.paused && !ui.overlay) {
      ui.progress += dt / 1000 / SECONDS_PER_LAP[ui.speed];
      if (ui.progress >= 1) {
        ui.progress = 0;
        tick();
      }
    }
    if (ui.screen === 'race') $('lap-progress').style.width = `${Math.min(ui.progress, 1) * 100}%`;
    requestAnimationFrame(frame);
  }

  // ---------- Input ----------
  $('difficulty-radios').addEventListener('change', (e) => {
    ui.difficulty = e.target.value;
    renderSetup();
  });
  $('tyre-cards').addEventListener('click', (e) => {
    const card = e.target.closest('[data-compound]');
    if (!card) return;
    ui.startCompound = card.dataset.compound;
    renderSetup();
  });
  $('btn-start').addEventListener('click', () => startRace(urlSeed !== null ? urlSeed : Date.now()));
  $('btn-go').addEventListener('click', go);
  $('btn-pause').addEventListener('click', togglePause);
  $('btn-normal').addEventListener('click', () => setSpeed('normal'));
  $('btn-fast').addEventListener('click', () => setSpeed('fast'));
  $('btn-abandon').addEventListener('click', () => {
    if (confirm('Abandon race? Progress is lost.')) showSetup();
    ui.lastFrame = null;
  });
  $('btn-box').addEventListener('click', armBox);
  $('btn-cancel-box').addEventListener('click', cancelBox);
  $('next-tyre-buttons').addEventListener('click', (e) => {
    const b = e.target.closest('[data-next]');
    if (b) selectNextTyre(b.dataset.next);
  });
  $('btn-sc-box').addEventListener('click', () => {
    armBox();
    resume();
  });
  $('btn-sc-stay').addEventListener('click', resume);
  $('btn-again').addEventListener('click', () => startRace(Date.now()));
  $('btn-setup').addEventListener('click', showSetup);

  document.addEventListener('keydown', (e) => {
    if (ui.screen !== 'race' || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === ' ') {
      e.preventDefault();
      if (ui.overlay === 'lights') go();
      else togglePause();
    } else if (key === 'n') setSpeed('normal');
    else if (key === 'f') setSpeed('fast');
    else if (key === 'b') {
      if (playerArmed()) cancelBox();
      else armBox();
    } else if (['1', '2', '3'].includes(key)) {
      selectNextTyre(softness[Number(key) - 1]);
    }
  });

  showSetup();
  requestAnimationFrame(frame);
})();

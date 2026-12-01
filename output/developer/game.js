// Pit Wall — rendering, input and real-time clock. All race maths lives in sim.js; map positions
// in mapping.js; pop-up rules in broadcast.js; sound in audio.js.
// Built from: tasks/in-progress/16-developer-build-broadcast.md, output/game-designer/design-doc-v4.md
//   §2 (tick and speeds), §3 (screens, broadcast race view, tower, pop-ups, radio card), §4 (controls),
//   §6 (events, radio), §7 (result), §8/§12 (test hooks), §9 (audio hooks), §10 (reduced motion).
(function () {
  'use strict';

  const P = globalThis.PITWALL_PARAMS;
  const Sim = globalThis.PitWallSim;
  const M = globalThis.PitWallMapping;
  const B = globalThis.PitWallBroadcast;
  const Audio = globalThis.PitWallAudio;
  const MapView = globalThis.PitWallMap;
  const D = Sim.DESIGN;

  // UI timings from design §2, §3.2 and §3.9 (not physics).
  const SECONDS_PER_LAP = { normal: 3.0, fast: 2.4 };
  const BOX_LOCK_MS = 1000;
  const RADIO_LINES = 5;
  const RULE_URGENT_LAPS = 10;
  const MAX_FRAME_MS = 250;
  const WAVE_BARS = 12;
  const WAVE_FRAME_MS = 90;
  const WAVE_MIN = 0.2;
  const WAVE_FIXED = [40, 70, 100, 60, 85, 50, 95, 65, 45, 80, 55, 75];
  const SPEAKER_COLOURS = { ENGINEER: '#FFB020', DRIVER: '#B9A2FF' };
  const COACH_LINES = {
    1: 'Engineer: Tyres are fresh — watch the wear bar.',
    2: 'Engineer: Box with B when the bar goes amber.',
    3: 'Engineer: Safety car = cheap pit stop.',
  };
  // §3.9 call priorities (1 is highest).
  const CALL = { R2: 2, R3: 1, R4: 1, R5: 4, R6: 4, R7: 3, R8: 4, R10: 2 };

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
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');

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

  // §3.7: `+s.s`, above 60 s `+m:ss.s`.
  function formatDelta(s) {
    if (s < 60) return `+${s.toFixed(1)}`;
    const m = Math.floor(s / 60);
    return `+${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`;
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
    towerMode: 'int',
    flashes: {},
    bstate: null,
    popups: B.createQueue(),
    popupShown: null,
    call: null, // { speaker, text, lap } while a radio call runs
    reduced: reducedQuery.matches,
    map: null,
  };

  function show(screen) {
    ui.screen = screen;
    $('screen-setup').hidden = screen !== 'setup';
    $('screen-race').hidden = screen !== 'race';
    $('screen-result').hidden = screen !== 'result';
  }

  // ---------- Sound settings (§9.4, §9.5) ----------
  function renderSoundButtons() {
    document.querySelectorAll('.sound-toggle').forEach((b) => {
      b.textContent = Audio.sound ? '♪ SOUND ON' : '♪ MUTED';
      b.setAttribute('aria-pressed', String(Audio.sound));
      b.title = 'Turn all sound on or off (M)';
    });
    document.querySelectorAll('.voice-toggle').forEach((b) => {
      if (Audio.voiceUnavailable) {
        b.textContent = 'VOICE N/A';
        b.disabled = true;
        b.setAttribute('aria-pressed', 'false');
        b.title = 'No speech voice in this browser';
      } else {
        b.textContent = Audio.voice ? 'VOICE ON' : 'VOICE OFF';
        b.disabled = false;
        b.setAttribute('aria-pressed', String(Audio.voice));
        b.title = 'Turn the radio voice on or off (V)';
      }
    });
  }

  function toggleSound() {
    Audio.setSound(!Audio.sound);
  }

  function toggleVoice() {
    if (!Audio.voiceUnavailable) Audio.setVoice(!Audio.voice);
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
    renderSoundButtons();
  }

  function stopBroadcast() {
    Audio.stopAll();
    B.clearQueue(ui.popups);
    ui.popupShown = null;
    renderPopup();
  }

  function showSetup() {
    stopBroadcast();
    ui.race = null;
    show('setup');
    renderSetup();
  }

  // ---------- Race ----------
  function startRace(seed) {
    stopBroadcast();
    ui.race = Sim.createRace(P, {
      difficulty: ui.difficulty,
      startCompound: ui.startCompound,
      seed,
      forcedScLap: urlScLap,
    });
    ui.nextTyre = Sim.defaultNextTyre(P, ui.startCompound);
    ui.radio = [];
    ui.call = null;
    ui.speed = 'normal';
    ui.paused = true;
    ui.overlay = 'lights';
    ui.progress = 0;
    ui.boxLockUntil = 0;
    ui.tyreLevel = 'green';
    ui.towerMode = 'int';
    ui.flashes = {};
    ui.bstate = B.createState(ui.race);
    $('lights-info').innerHTML =
      `Starting on: ${chip(ui.startCompound)} ${ui.startCompound.toUpperCase()} · Grid P${ui.race.cars[0].gridPos}`;
    show('race');
    if (!ui.map) ui.map = MapView.create($('map'));
    renderTower();
    renderRace();
    renderMap();
    renderRadio();
  }

  // §3.9: transcript lines carry a speaker; the "Engineer: " prefix becomes the ENGINEER label.
  function transcript(lap, speaker, text) {
    ui.radio.unshift({ lap, speaker, text: text.replace(/^Engineer: /, '') });
    ui.radio.length = Math.min(ui.radio.length, RADIO_LINES);
  }

  const engineer = (lap, text) => transcript(lap, 'ENGINEER', text);

  // A Voice line (§3.9): transcript first (never dropped), then the radio call.
  function voice(lap, priority, lines) {
    for (const l of lines) transcript(lap, l.speaker, l.text);
    Audio.request({ priority, lines: lines.map((l) => ({ speaker: l.speaker, text: l.text.replace(/^Engineer: /, ''), spoken: l.spoken })) });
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
    voice(currentLap(), CALL.R2, [
      { speaker: 'ENGINEER', text: `Engineer: Box, box. ${label(ui.nextTyre)} ready.`, spoken: 'Box, box. Box this lap.' },
      { speaker: 'DRIVER', text: 'Copy.', spoken: 'Copy.' },
    ]);
    renderRace();
    renderRadio();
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
    engineer(1, COACH_LINES[1]);
    Audio.sfx.lightsOut(); // plays over the lap-1 tick; the sim is not delayed (§9.2)
    renderRace();
    renderRadio();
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
    if (ui.paused) Audio.pause();
    renderRace();
  }

  function toggleTowerMode(mode) {
    if (ui.screen !== 'race') return;
    ui.towerMode = mode || (ui.towerMode === 'int' ? 'gap' : 'int');
    renderTower();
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
        voice(n, CALL.R8, [{ speaker: 'ENGINEER', text: `Engineer: Good stop. Out in P${pos} on ${label(e.to)}.`, spoken: `Good stop. P ${pos}.` }]);
        Audio.sfx.pitStop();
        ui.nextTyre = Sim.defaultNextTyre(P, me.compound);
        ui.boxLockUntil = performance.now() + BOX_LOCK_MS;
        setTimeout(renderRace, BOX_LOCK_MS + 20);
      } else {
        const info = Sim.carInfo(e.slot);
        transcript(n, 'RACE INFO', `${info.short} (${surname(e.slot)}) pitted: ${label(e.from)} → ${label(e.to)}${e.underSc ? ' (under SC)' : ''}`);
      }
    }

    if (pos < prevPos) engineer(n, `Engineer: P${pos}! Gained on ${Sim.carInfo(race.order[pos]).driver}.`);
    else if (pos > prevPos) engineer(n, `Engineer: Lost P${prevPos} to ${Sim.carInfo(race.order[prevPos - 1]).driver}.`);

    const st = Sim.tyreStatus(P, me.compound, me.age, race.difficulty);
    if (st.level !== ui.tyreLevel) {
      if (st.level === 'amber') {
        voice(n, CALL.R6, [{ speaker: 'ENGINEER', text: `Engineer: ${label(me.compound)}s are ${st.lapsToCliff} laps from the cliff. Think about boxing.`,
          spoken: `Tyres are going off. Cliff in ${st.lapsToCliff} laps.` }]);
      }
      if (st.level === 'red') {
        voice(n, CALL.R7, [
          { speaker: 'ENGINEER', text: 'Engineer: We\'re past the cliff — losing time every lap!', spoken: 'Past the cliff. We\'re losing time.' },
          { speaker: 'DRIVER', text: 'Tyres are gone.', spoken: 'Tyres are gone.' },
        ]);
      }
      ui.tyreLevel = st.level;
    }

    if (left === 10 && me.used.length < 2) engineer(n, 'Engineer: We still need a second compound — we have to stop.');
    if (left === 5) engineer(n, 'Engineer: Five laps to go. Bring it home.');
    if (left === 2 && me.used.length < 2) {
      voice(n, CALL.R10, [{ speaker: 'ENGINEER', text: 'Engineer: LAST CHANCE — box this lap or we\'re classified last.', spoken: 'Last chance. Box this lap.' }]);
    }

    if (Sim.isScLap(race, n) && !Sim.isScLap(race, n + 1) && !race.finished) {
      voice(n, CALL.R5, [{ speaker: 'ENGINEER', text: 'Green flag. Push.', spoken: 'Green flag. Push.' }]);
    }
    const deployed = events.some((e) => e.type === 'sc');
    if (deployed) {
      voice(n, CALL.R3, [
        { speaker: 'ENGINEER', text: 'SAFETY CAR, SAFETY CAR. Box opportunity.', spoken: 'Safety car, safety car.' },
        { speaker: 'DRIVER', text: 'Copy.', spoken: 'Copy.' },
      ]);
    }
    if (!race.finished && M.scInThisLap(race, n + 1)) {
      voice(n + 1, CALL.R4, [{ speaker: 'ENGINEER', text: 'SC in this lap — last chance for a cheap stop.', spoken: 'Safety car in this lap.' }]);
    }
    if (COACH_LINES[n + 1] && !race.finished) engineer(n + 1, COACH_LINES[n + 1]);

    ui.flashes = {};
    race.order.forEach((slot, i) => {
      const before = prevOrder.indexOf(slot);
      if (i < before) ui.flashes[slot] = 'gain';
      if (i > before) ui.flashes[slot] = 'loss';
    });

    if (race.finished) {
      showResult();
      return;
    }

    // Broadcast layer (§3.7, §3.8): arrows, then pop-ups for this boundary.
    B.updateArrows(ui.bstate, race);
    B.newBoundary(ui.popups, race.lap);
    for (const item of B.boundaryPopups(ui.bstate, race, events)) B.enqueue(ui.popups, item);

    if (deployed) {
      ui.overlay = 'sc';
      ui.paused = true;
    }
    renderTower();
    renderRace();
    renderRadio();
    renderMap();
  }

  function renderTower() {
    const race = ui.race;
    const L = M.mapLapTime(race);
    const fastest = M.fastestLap(race);
    $('tower-mode-head').textContent = ui.towerMode.toUpperCase();
    $('btn-int').setAttribute('aria-pressed', String(ui.towerMode === 'int'));
    $('btn-gap').setAttribute('aria-pressed', String(ui.towerMode === 'gap'));
    $('tower-body').innerHTML = race.order.map((slot, i) => {
      const car = race.cars[slot];
      const team = B.TEAMS[slot];
      const cls = [slot === 0 ? 'me' : '', ui.flashes[slot] || ''].join(' ').trim();
      const arrow = B.visibleArrow(ui.bstate, slot, race.lap);
      const gap = M.gapS(race, slot);
      const lapsDown = Math.floor(gap / L);
      let value;
      if (i === 0) value = 'LEAD';
      else if (lapsDown > 0) value = `+${lapsDown} LAP${lapsDown > 1 ? 'S' : ''} <span class="lapped-rest">${formatDelta(gap - lapsDown * L)}</span>`;
      else value = formatDelta(ui.towerMode === 'int' ? M.intervalS(race, slot) : gap);
      const tags = `${car.pitThisLap ? '<span class="tag pit">PIT</span>' : ''}${fastest && fastest.fastestSlot === slot ? '<span class="tag fl" title="Fastest lap">★ FL</span>' : ''}`;
      return `<tr class="${cls}" data-slot="${slot}">
        <td class="arrow ${arrow ? arrow.dir : ''}">${arrow ? `${arrow.dir === 'up' ? '▲' : '▼'}${arrow.k}` : ''}</td>
        <td>${i + 1}</td>
        <td class="stripe"><span style="background:${team.colour}"></span></td>
        <td><span class="code">${team.code}</span> ${surname(slot)}${slot === 0 ? ' ►' : ''}</td>
        <td>${chip(car.compound)}${car.age}</td>
        <td>${car.stops}</td>
        <td>${value}</td>
        <td>${tags}</td>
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
    renderSoundButtons();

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

  // ---------- Map (§3.5, §10) ----------
  // Full motion: every frame at the tick's real-time fraction. Reduced motion: boundary position only.
  function renderMap() {
    if (!ui.map || !ui.race || ui.screen !== 'race') return;
    MapView.update(ui.map, ui.race, ui.reduced ? 0 : Math.min(ui.progress, 0.999999), ui.reduced);
  }

  // ---------- Pop-up slot (§3.8) ----------
  function renderPopup() {
    const el = $('popup');
    const c = ui.popups.current;
    const gated = ui.overlay !== null;
    el.classList.toggle('gated', gated);
    if (!c) {
      el.classList.remove('shown', 'leaving');
      ui.popupShown = null;
      return;
    }
    if (ui.popupShown !== c.item) {
      ui.popupShown = c.item;
      $('popup-line1').textContent = c.item.line1;
      $('popup-line2').textContent = c.item.line2;
      el.classList.toggle('amber', !!c.item.amber);
      const acc = el.querySelector('.popup-accent');
      const [top, bottom] = c.item.accent || ['transparent'];
      acc.style.background = bottom ? `linear-gradient(${top} 50%, ${bottom} 50%)` : top;
      el.dataset.kind = c.item.kind;
    }
    el.style.transitionDuration = `${c.phase === 'out' ? B.SLIDE_OUT_MS : B.SLIDE_IN_MS}ms`;
    el.classList.toggle('shown', c.phase !== 'out');
    el.classList.toggle('leaving', c.phase === 'out');
  }

  // ---------- Radio card (§3.9) ----------
  function renderRadio() {
    if (!ui.race) return;
    $('radio').innerHTML = ui.radio.map((r) =>
      `<li><span class="lap">L${r.lap}</span><span class="who ${r.speaker.replace(' ', '-')}">${r.speaker}</span>${r.text}</li>`).join('');
    const head = ui.call || ui.radio.find((r) => r.speaker !== 'RACE INFO') || null;
    $('radio-speaker').textContent = head ? head.speaker : '';
    $('radio-speaker').className = `speaker ${head ? head.speaker : ''}`;
    $('radio-headline').textContent = head ? head.text : '';
    $('radio-headline-lap').textContent = head ? `L${head.lap}` : '';
    $('radio-live').hidden = !ui.call;
    if (ui.call) $('radio-live').style.color = SPEAKER_COLOURS[ui.call.speaker];
    renderWave();
  }

  function renderWave() {
    const bars = $('wave').children;
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      if (!ui.call) {
        b.style.height = '2px';
        b.style.background = '';
      } else {
        const h = ui.reduced ? WAVE_FIXED[i] / 100 : WAVE_MIN + Math.random() * (1 - WAVE_MIN);
        b.style.height = `${Math.round(h * 24)}px`;
        b.style.background = SPEAKER_COLOURS[ui.call.speaker];
      }
    }
  }

  $('wave').innerHTML = '<span></span>'.repeat(WAVE_BARS);
  setInterval(() => {
    if (ui.call && !ui.reduced) renderWave();
  }, WAVE_FRAME_MS);

  Audio.setLapProvider(() => (ui.race ? currentLap() : 0));
  Audio.on((type, detail) => {
    if (type === 'settings') {
      renderSoundButtons();
      return;
    }
    if (type === 'call-start' || type === 'call-line') {
      ui.call = { speaker: detail.line.speaker, text: detail.line.text, lap: detail.call.lap };
    } else if (type === 'call-end') {
      ui.call = null;
    } else {
      return;
    }
    renderRadio();
  });

  // ---------- Screen C ----------
  function showResult() {
    stopBroadcast();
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
    if (ui.screen === 'race') {
      const running = !ui.paused && !ui.overlay;
      if (running) {
        ui.progress += dt / 1000 / SECONDS_PER_LAP[ui.speed];
        if (ui.progress >= 1) {
          ui.progress = 0;
          tick();
        }
      }
      if (ui.screen === 'race') {
        $('lap-progress').style.width = `${Math.min(ui.progress, 1) * 100}%`;
        // Re-check after tick(): a boundary that opens the SC overlay freezes the pop-up slot at once.
        if (!ui.paused && !ui.overlay) {
          const started = B.advance(ui.popups, dt, ui.speed === 'fast', ui.reduced);
          if (started && started.family === 'E3') B.markBattleShown(ui.bstate, ui.race, started, ui.race.lap);
        }
        renderPopup();
        if (!ui.reduced) renderMap();
      }
    }
    requestAnimationFrame(frame);
  }

  reducedQuery.addEventListener('change', (e) => {
    ui.reduced = e.matches;
    renderMap();
    renderWave();
  });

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
  $('btn-int').addEventListener('click', () => toggleTowerMode('int'));
  $('btn-gap').addEventListener('click', () => toggleTowerMode('gap'));
  document.querySelectorAll('.sound-toggle').forEach((b) => b.addEventListener('click', toggleSound));
  document.querySelectorAll('.voice-toggle').forEach((b) => b.addEventListener('click', toggleVoice));

  document.addEventListener('keydown', (e) => {
    if (ui.screen !== 'race' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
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
    } else if (key === 'm') toggleSound();
    else if (key === 'v') toggleVoice();
    else if (key === 'g') toggleTowerMode();
  });

  showSetup();
  requestAnimationFrame(frame);
})();

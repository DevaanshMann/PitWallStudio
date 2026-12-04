// Pit Wall — rendering, input and real-time clock. All race maths lives in sim.js; map positions in
// mapping.js; pop-up rules and the roster in broadcast.js; sound in audio.js; the SVG map in map.js.
// Built from: tasks/in-progress/23-developer-build-weekend.md, output/game-designer/design-doc-v8.md
//   §2 (tick order and speeds), §3.1 (briefing), §3.1b (grid), §3.2/§3.2a–c (dashboard, banner, log order per
//   design-doc-v10 §3.2b, car
//   panel, pit call, suggestion), §3.3 (overlays), §3.4 (results and charts), §3.7a (tower), §3.8a (pop-ups),
//   §3.9/§3.9a (radio lines), §4 (controls), §6 (events), §7 (scoring), §10/§10a (motion), §13.0 (hooks, QA).
(function () {
  'use strict';

  const P = globalThis.PITWALL_PARAMS;
  const Sim = globalThis.PitWallSim;
  const M = globalThis.PitWallMapping;
  const B = globalThis.PitWallBroadcast;
  const Audio = globalThis.PitWallAudio;
  const MapView = globalThis.PitWallMap;
  const D = Sim.DESIGN;
  const ROSTER = B.ROSTER;
  const ME = B.PLAYER_SLOT;
  const TM = B.TEAMMATE_SLOT;

  // UI timings and limits from design §2, §3.2b, §3.9 and §10a (not physics).
  const SECONDS_PER_LAP = { normal: 3.0, fast: 2.4 };
  const BOX_LOCK_MS = 1000;
  const RADIO_LINES = 5;
  const LOG_VISIBLE = 7;
  const LOG_KEEP = 200;
  const PLANNER_MAX_ROWS = 8;
  const RULE_URGENT_LAPS = 10;
  const MAX_FRAME_MS = 250;
  const GRID_ROW_DELAY_MS = 30;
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
  // §3.9 / §3.9a call priorities (1 is highest).
  const CALL = { R2: 2, R3: 1, R4: 1, R5: 4, R6: 4, R7: 3, R8: 4, R10: 2, R14: 1, R15: 1, R17: 1, R18: 3, R19a: 3, R20: 1 };

  // §13.0 hooks: one query adapter, read once.
  let query = { seed: null, overrides: {} };
  let queryError = null;
  try {
    query = Sim.parseTestQuery(location.search, (code) => {
      const r = ROSTER.find((x) => x.code === code);
      return r ? r.slot : undefined;
    });
  } catch (e) {
    queryError = e;
  }
  const hasOverrides = Object.keys(query.overrides).length > 0;
  const newSeed = () => (Date.now() % 4294967296) >>> 0;

  const $ = (id) => document.getElementById(id);
  const softness = Sim.compoundsBySoftness(P);
  const letter = (c) => c[0].toUpperCase();
  const label = (c) => c[0].toUpperCase() + c.slice(1);
  const chip = (c, extra = '') => `<span class="chip ${c}${extra}">${letter(c)}</span>`;
  const seqChips = (list) => `<span class="seq">${list.map((c) => chip(c)).join('→')}</span>`;
  const code = (slot) => ROSTER[slot].code;
  const surname = (slot) => ROSTER[slot].last;
  const fullName = (slot) => `${ROSTER[slot].first} ${ROSTER[slot].last}`;
  const spaced = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const targetText = (d) => `P${D.targetPosition[d]} or better`;
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const windowsText = (row) => row.pit_lap_first.map((f, k) => `L${f}–L${row.pit_lap_last[k]}`).join(' / ');

  function stripe(slot) {
    const r = ROSTER[slot];
    const bg = r.car === 'B'
      ? `linear-gradient(to right, ${r.colour} 0 2px, transparent 2px 4px, ${r.colour} 4px 6px)`
      : r.colour;
    return `<span class="stripe" style="background:${bg}" title="${esc(r.team)} car ${r.car}"></span>`;
  }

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

  // Best score storage (§7, new key); the game works without storage.
  function loadBest(d) {
    try {
      const v = localStorage.getItem(`pitwall.best.v5.${d}`);
      return v === null ? null : Number(v);
    } catch (e) {
      return null;
    }
  }

  function saveBest(d, score) {
    try {
      localStorage.setItem(`pitwall.best.v5.${d}`, String(score));
    } catch (e) {
      // Storage unavailable: best score simply is not kept.
    }
  }

  const ui = {
    screen: 'setup',
    difficulty: 'normal',
    startCompound: null,
    seed: query.seed !== null ? query.seed : newSeed(),
    rows: [],
    planId: null, // strategy_id of "your plan", or null for an own plan
    grid: null,
    race: null,
    speed: 'normal',
    paused: true,
    overlay: null, // 'lights' | 'neutral' | 'retired' | null
    progress: 0,
    lastFrame: null,
    nextTyre: null,
    boxLockUntil: 0,
    radio: [],
    log: [],
    logFresh: 0,
    tyreLevel: 'green',
    towerMode: 'int',
    flashes: {},
    bstate: null,
    popups: B.createQueue(),
    popupShown: null,
    call: null, // { speaker, text, lap } while a radio call runs
    reduced: reducedQuery.matches,
    map: null,
    suggestion: null,
    rejoin: null,
    dnfReason: {},
    history: null, // per-lap player record for the results charts (§3.4 "Data")
    silent: false, // SKIP TO RESULTS: no animation, no audio
    testOverrideErrors: [],
  };

  // §13.0 read-only QA read-out.
  globalThis.PitWallQA = Object.freeze({
    get suggestion() { return ui.suggestion; },
    get rejoin() { return ui.rejoin; },
    get flag() { return ui.race ? ui.race.flag_state.toLowerCase() : null; },
    get testOverrideErrors() { return ui.testOverrideErrors.slice(); },
  });

  function show(screen) {
    ui.screen = screen;
    for (const s of ['setup', 'grid', 'race', 'result']) $(`screen-${s}`).hidden = screen !== s;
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

  // ---------- Screen A (§3.1) ----------
  function computeRows() {
    ui.rows = Sim.planStrategies(P, ui.seed, ui.difficulty, D.trackLengthKm).slice(0, PLANNER_MAX_ROWS);
  }

  function planRow() {
    return ui.rows.find((r) => r.strategy_id === ui.planId) || null;
  }

  function selectRow(id) {
    ui.planId = id;
    const row = planRow();
    if (row) ui.startCompound = row.compounds[0];
    renderSetup();
  }

  function selectStartTyre(c) {
    ui.startCompound = c;
    const best = ui.rows.find((r) => r.compounds[0] === c);
    ui.planId = best ? best.strategy_id : null;
    renderSetup();
  }

  function renderSetup() {
    const d = ui.difficulty;
    $('setup-target').textContent = `Target: finish ${targetText(d)}`;
    const pl = Sim.pitLossByFlag(P);
    $('fact-distance').textContent = `${P.race_laps} laps · ${Sim.raceDistanceKm(P, D.trackLengthKm).toFixed(1)} km`;
    $('fact-pit-green').textContent = `${pl.green_pit_loss_s.toFixed(1)} s`;
    $('fact-pit-vsc').textContent = `${pl.vsc_pit_loss_s.toFixed(1)} s`;
    $('fact-pit-sc').textContent = `${pl.sc_pit_loss_s.toFixed(1)} s`;
    const deg = Sim.degradationLevel(P);
    const cells = { LOW: 1, MEDIUM: 2, HIGH: 3 }[deg.degradation_level];
    $('fact-deg').innerHTML = `<span class="meter">${[1, 2, 3].map((i) => `<i class="${i <= cells ? 'on' : ''}"></i>`).join('')}</span>${deg.degradation_level}`;
    $('fact-deg').title = `${deg.degradation_level_s_per_lap.toFixed(2)} s per lap`;
    $('fact-sc-risk').textContent = `${Math.round(Sim.scRisk(P))} %`;

    $('planner-body').innerHTML = ui.rows.map((r, i) => {
      const sel = r.strategy_id === ui.planId;
      return `<tr class="${sel ? 'selected' : ''}" data-row="${esc(r.strategy_id)}" title="Start on ${label(r.compounds[0])}">
        <td><input type="radio" name="plan" ${sel ? 'checked' : ''} aria-label="Plan ${i + 1}" tabindex="-1"></td>
        <td>${sel ? '► ' : ''}${i + 1}</td>
        <td>${seqChips(r.compounds)}</td>
        <td>${r.stops}</td>
        <td>${windowsText(r)}</td>
        <td>${formatTotal(r.predicted_race_time_s)}</td>
        <td>+${r.delta_to_fastest_s.toFixed(1)}</td>
      </tr>`;
    }).join('');
    $('planner-own').hidden = ui.planId !== null;
    $('planner-own').textContent = `Your own plan: start on ${label(ui.startCompound)}`;

    const paceWords = ['fastest', 'middle', 'slowest'];
    $('tyre-cards').innerHTML = softness.map((c, i) => `
      <button class="tyre-card ${c}${c === ui.startCompound ? ' selected' : ''}" data-compound="${c}"
        title="Start the race on ${label(c)}">
        <strong>${chip(c)} ${c.toUpperCase()}${c === ui.startCompound ? ' ✔' : ''}</strong>
        Pace ${paceWords[Math.min(i, paceWords.length - 1)]}<br>
        Cliff lap ${P.compounds[c].cliff_lap}
      </button>`).join('');
    const best = loadBest(d);
    $('setup-best').textContent = best === null ? `Best score (${d.toUpperCase()}): —` : `Best score (${d.toUpperCase()}): ${spaced(best)}`;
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
    computeRows();
    if (ui.startCompound === null) selectRow(ui.rows[0].strategy_id);
    show('setup');
    renderSetup();
  }

  // ---------- Screen A2 (§3.1b) ----------
  function planLine() {
    const row = planRow();
    const me = ui.grid.find((g) => g.slot === ME);
    const plan = row ? `Your plan: ${seqChips(row.compounds)} · box ${windowsText(row)}` : `Own plan: start on ${chip(ui.startCompound)} ${label(ui.startCompound)}`;
    return `${plan} · Grid P${me.grid_position} · Target ${targetText(ui.difficulty)}`;
  }

  function showGrid() {
    stopBroadcast();
    ui.race = null;
    computeRows();
    ui.grid = Sim.qualifyingTimes(P, ui.seed);
    const pole = ui.grid[0].qualifying_lap_s;
    $('grid-sub').textContent = `Qualifying · ${ui.difficulty.toUpperCase()}`;
    $('grid-body').innerHTML = ui.grid.map((g, i) => {
      const r = ROSTER[g.slot];
      const tyre = g.slot === ME ? ui.startCompound : D.ai[g.slot].plan[0];
      const delay = ui.reduced ? '' : ` style="animation-delay:${i * GRID_ROW_DELAY_MS}ms"`;
      return `<tr class="${g.slot === ME ? 'me ' : ''}${ui.reduced ? '' : 'reveal'}"${delay} data-slot="${g.slot}">
        <td>${g.grid_position}${g.slot === ME ? ' ►' : ''}</td>
        <td class="stripe-cell">${stripe(g.slot)}</td>
        <td>${r.number}</td>
        <td><strong>${r.code}</strong> ${esc(r.first)} ${esc(r.last)}</td>
        <td>${esc(r.team)}</td>
        <td>${formatLap(g.qualifying_lap_s)}</td>
        <td>${i === 0 ? 'POLE' : `+${(g.qualifying_lap_s - pole).toFixed(3)}`}</td>
        <td>${chip(tyre)}</td>
        <td>${g.slot === ME ? '<span class="tag you">YOU</span>' : g.slot === TM ? '<span class="tag tm">TM</span>' : ''}</td>
      </tr>`;
    }).join('');
    $('grid-plan').innerHTML = planLine();
    $('grid-error').hidden = true;
    show('grid');
  }

  // ---------- Race ----------
  function startRace() {
    stopBroadcast();
    const opts = { difficulty: ui.difficulty, startCompound: ui.startCompound, seed: ui.seed };
    try {
      if (queryError) throw queryError;
      ui.race = hasOverrides ? Sim.createRace(P, opts, query.overrides) : Sim.createRace(P, opts);
    } catch (e) {
      // §13.0: a rejected setup keeps the UI on Screen A2 with the message in red.
      $('grid-error').textContent = `${e.name}: ${e.message}`;
      $('grid-error').hidden = false;
      return;
    }
    const race = ui.race;
    ui.nextTyre = Sim.nextHarder(P, ui.startCompound) === ui.startCompound
      ? softness[softness.length - 2] : Sim.nextHarder(P, ui.startCompound);
    ui.radio = [];
    ui.log = [];
    ui.logFresh = 0;
    ui.call = null;
    ui.speed = 'normal';
    ui.paused = true;
    ui.overlay = 'lights';
    ui.progress = 0;
    ui.boxLockUntil = 0;
    ui.tyreLevel = 'green';
    ui.towerMode = 'int';
    ui.flashes = {};
    ui.dnfReason = {};
    ui.silent = false;
    ui.testOverrideErrors = [];
    ui.bstate = B.createState(race);
    ui.history = { pos: [race.cars[ME].grid_position] };
    refreshAdvice();
    const me = race.cars[ME];
    $('lights-info').innerHTML = `Starting on ${chip(ui.startCompound)} ${ui.startCompound.toUpperCase()} · Grid P${me.grid_position}`;
    const row = planRow();
    $('lights-plan').innerHTML = row ? `Plan: ${seqChips(row.compounds)} · box ${windowsText(row)}` : `Own plan: start on ${label(ui.startCompound)}`;
    show('race');
    if (!ui.map) ui.map = MapView.create($('map'));
    renderTower();
    renderRace();
    renderFlag(false);
    renderMap();
    renderLog();
    renderRadio();
  }

  // §3.9: transcript lines carry a speaker; the "Engineer: " prefix becomes the ENGINEER label.
  function transcript(lap, speaker, text) {
    ui.radio.unshift({ lap, speaker, text: text.replace(/^Engineer: /, '') });
    ui.radio.length = Math.min(ui.radio.length, RADIO_LINES);
  }

  const engineer = (lap, text) => transcript(lap, 'ENGINEER', text);
  const raceInfo = (lap, text) => transcript(lap, 'RACE INFO', text);

  // A Voice line (§3.9): transcript first (never dropped), then the radio call (not while skipping).
  function voice(lap, priority, lines) {
    for (const l of lines) transcript(lap, l.speaker, l.text);
    if (ui.silent) return;
    Audio.request({ priority, lines: lines.map((l) => ({ speaker: l.speaker, text: l.text.replace(/^Engineer: /, ''), spoken: l.spoken })) });
  }

  function currentLap() {
    return ui.race.lap + 1;
  }

  function playerCar() {
    return ui.race.cars[ME];
  }

  function playerArmed() {
    return playerCar().box_call !== null;
  }

  function canBoxLap(n) {
    return n >= 1 && n < ui.race.race_laps;
  }

  function canArmBox() {
    const race = ui.race;
    return ui.screen === 'race' && ui.overlay !== 'lights' && !race.finished && playerCar().is_active &&
      canBoxLap(currentLap()) && performance.now() >= ui.boxLockUntil;
  }

  function armBox() {
    if (!canArmBox() || playerArmed()) return;
    Sim.setPlayerBox(ui.race, ui.nextTyre);
    voice(currentLap(), CALL.R2, [
      { speaker: 'ENGINEER', text: `Engineer: Box, box. ${label(ui.nextTyre)} ready.`, spoken: 'Box, box. Box this lap.' },
      { speaker: 'DRIVER', text: 'Copy.', spoken: 'Copy.' },
    ]);
    renderRace();
    renderRadio();
  }

  function cancelBox() {
    if (!playerArmed() || ui.race.finished) return;
    Sim.setPlayerBox(ui.race, null);
    renderRace();
  }

  function selectNextTyre(c) {
    if (ui.screen !== 'race' || !playerCar().is_active) return;
    ui.nextTyre = c;
    if (playerArmed()) Sim.setPlayerBox(ui.race, c);
    renderRace();
  }

  function setTyreFromSuggestion() {
    const s = ui.suggestion;
    if (!s || s.action === 'stay_out' || !playerCar().is_active) return;
    selectNextTyre(s.compound);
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

  // §2 step 6: rejoin preview (M9) and engineer suggestion (M10) for the running lap.
  function refreshAdvice() {
    const race = ui.race;
    // model-spec-v8: one-lap projection with the known AI box calls for the running lap.
    ui.rejoin = playerCar().is_active && !race.finished ? Sim.rejoinPreview(race, P).rejoin_position : null;
    ui.suggestion = Sim.engineerSuggestion(race, P);
  }

  const suggestionText = (s) => (s.action === 'stay_out' ? 'Stay out' : `Box lap ${s.target_lap} for ${label(s.compound)}`);

  // ---------- Race control log (§3.2b) ----------
  function logEntry(lap, cat, msg, slot) {
    ui.log.unshift({ lap, cat, msg, me: slot === ME });
    ui.logFresh += 1;
    if (ui.log.length > LOG_KEEP) ui.log.length = LOG_KEEP;
  }

  // Entries for boundary N, pushed in the order things happened (PUNCTURE, PIT, RETIRED, flag, FASTEST LAP), so that
  // newest-first shows them top to bottom as FASTEST LAP, flag, RETIRED, PIT, PUNCTURE (design-doc-v10 §3.2b; the
  // model retires a car after that lap's stop and puncture accounting).
  function logBoundary(race, events, items, N) {
    const coming = N + 1;
    for (const e of events.filter((x) => x.type === 'puncture')) {
      logEntry(N, 'PUNCTURE', `${code(e.slot)}${e.slot === ME ? ' ►' : ''} ${surname(e.slot)} — puncture on ${label(e.old_compound)}. ${e.puncture_dnf ? 'Out.' : 'Pitting.'}`, e.slot);
    }
    for (const e of events.filter((x) => x.type === 'pit_stop')) {
      const suffix = isNeutral(race, e.lap) ? ` (${Sim.flagForLap(race, e.lap)})` : '';
      logEntry(N, 'PIT', `${code(e.slot)}${e.slot === ME ? ' ►' : ''} ${label(e.old_compound)} → ${label(e.new_compound)} · ${e.pit_loss_s.toFixed(1)} s${suffix}`, e.slot);
    }
    for (const slot of race.cars.filter((c) => c.dnf_lap === N).map((c) => c.slot)) {
      logEntry(N, 'RETIRED', `${code(slot)}${slot === ME ? ' ►' : ''} ${surname(slot)} — ${ui.dnfReason[slot]}. Out on lap ${N}.`, slot);
    }
    if (!race.finished) {
      const sc = events.find((e) => e.type === 'sc_deploy');
      const vsc = events.find((e) => e.type === 'vsc_deploy');
      const where = (e) => (e.slot === null ? 'incident on track' : `incident, ${code(e.slot)}`);
      if (sc) logEntry(coming, 'SAFETY CAR', `Deployed — ${where(sc)}. Pit loss ${P.sc_pit_loss_s.toFixed(1)} s.`);
      else if (vsc) logEntry(coming, 'VSC', `Virtual safety car — ${where(vsc)}. Gaps frozen. Pit loss ${P.vsc_pit_loss_s.toFixed(1)} s.`);
      else if (race.flag_state === 'SC' && race.sc_end_lap === coming) logEntry(coming, 'SAFETY CAR', 'In this lap.');
      else if (race.flag_state === 'VSC' && race.vsc_end_lap === coming) logEntry(coming, 'VSC', 'Ending this lap.');
      else if (race.flag_state === 'GREEN' && isNeutral(race, N)) logEntry(coming, 'GREEN FLAG', 'Track clear. Racing resumes.');
    }
    const fl = items.find((it) => it.family === 'E4');
    if (fl) logEntry(fl.lap, 'FASTEST LAP', `${code(fl.slot)}${fl.slot === ME ? ' ►' : ''} ${formatLap(fl.time)}`, fl.slot);
  }

  const isNeutral = (race, lap) => lap >= 1 && Sim.flagForLap(race, lap) !== 'GREEN';

  // §2 steps 2–8 for lap n; the model does steps 3–5 in one stepRaceLap call.
  function tick() {
    const race = ui.race;
    const n = currentLap();
    const prevOrder = race.active_order.slice();
    const me = playerCar();
    const wasActive = me.is_active;
    const prevPos = me.race_position;
    const prevSuggestion = ui.suggestion;
    const { events } = Sim.stepRaceLap(race, P);
    const left = race.race_laps - n;
    const pos = me.race_position;

    for (const e of events) if (e.type === 'test_override_error') ui.testOverrideErrors.push(e);
    for (const c of race.cars) if (c.dnf_lap === n) ui.dnfReason[c.slot] = B.reasonOf(events, c.slot);
    // §3.4: the position line ends at the retirement lap, at the place the car held on that lap.
    ui.history.pos.push(me.is_active ? pos : wasActive ? prevPos : null);
    refreshAdvice();

    const playerDnf = wasActive && !me.is_active;
    const scDeployed = events.some((e) => e.type === 'sc_deploy');
    const vscDeployed = events.some((e) => e.type === 'vsc_deploy');
    const playerPuncture = events.some((e) => e.type === 'puncture' && e.slot === ME && !e.puncture_dnf);

    // Pit stops (R8 player, R13 others).
    for (const e of events.filter((x) => x.type === 'pit_stop')) {
      const neutral = isNeutral(race, e.lap) ? ` (under ${Sim.flagForLap(race, e.lap)})` : '';
      if (e.slot === ME) {
        if (!playerPuncture) {
          voice(n, CALL.R8, [{ speaker: 'ENGINEER', text: `Engineer: Good stop. Out in P${pos} on ${label(e.new_compound)}.`, spoken: `Good stop. P ${pos}.` }]);
        }
        if (!ui.silent) Audio.sfx.pitStop();
        ui.nextTyre = Sim.nextHarder(P, me.tyre_compound) === me.tyre_compound ? softness[softness.length - 2] : Sim.nextHarder(P, me.tyre_compound);
        ui.boxLockUntil = performance.now() + BOX_LOCK_MS;
        setTimeout(renderRace, BOX_LOCK_MS + 20);
      } else {
        raceInfo(n, `${ROSTER[e.slot].short} (${surname(e.slot)}) pitted: ${label(e.old_compound)} → ${label(e.new_compound)}${neutral}`);
      }
    }

    // Punctures and retirements (R17, R18, R20, R21, R22).
    for (const e of events.filter((x) => x.type === 'puncture')) {
      if (e.slot === ME && !e.puncture_dnf) {
        voice(n, CALL.R17, [
          { speaker: 'DRIVER', text: 'Puncture! I\'ve got a puncture!', spoken: 'Puncture! Puncture!' },
          { speaker: 'ENGINEER', text: 'Copy. We\'ve changed the tyres.', spoken: 'Copy.' },
        ]);
      } else if (e.slot !== ME) {
        raceInfo(n, `${ROSTER[e.slot].short} (${surname(e.slot)}) has a puncture.`);
      }
    }
    for (const c of race.cars.filter((x) => x.dnf_lap === n)) {
      const reason = ui.dnfReason[c.slot];
      if (c.slot === ME) {
        voice(n, CALL.R20, [
          { speaker: 'DRIVER', text: 'The car\'s stopped. I\'m out.', spoken: 'The car\'s stopped. I\'m out.' },
          { speaker: 'ENGINEER', text: `Copy. Sorry, Theo — ${reason}.`, spoken: 'Copy. Sorry, Theo.' },
        ]);
      } else if (c.slot === TM) {
        voice(n, CALL.R18, [{ speaker: 'ENGINEER', text: `Lindqvist is out — ${reason}. It's down to us now.`, spoken: 'Kai is out. It\'s down to us now.' }]);
      } else {
        raceInfo(n, `${ROSTER[c.slot].short} (${surname(c.slot)}) retired: ${reason}.`);
      }
    }

    if (me.is_active && pos !== null && prevPos !== null) {
      if (pos < prevPos) engineer(n, `Engineer: P${pos}! Gained on ${fullName(race.active_order[pos])}.`);
      else if (pos > prevPos) engineer(n, `Engineer: Lost P${prevPos} to ${fullName(race.active_order[prevPos - 1])}.`);
    }

    if (me.is_active) {
      const st = Sim.tyreStatus(P, me.tyre_compound, me.tyre_age_laps, race.difficulty);
      if (st.level !== ui.tyreLevel) {
        if (st.level === 'amber') {
          voice(n, CALL.R6, [{ speaker: 'ENGINEER', text: `Engineer: ${label(me.tyre_compound)}s are ${st.lapsToCliff} laps from the cliff. Think about boxing.`,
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
      if (left === 10 && me.compounds_used.length < 2) engineer(n, 'Engineer: We still need a second compound — we have to stop.');
      if (left === 5) engineer(n, 'Engineer: Five laps to go. Bring it home.');
      if (left === 2 && me.compounds_used.length < 2) {
        voice(n, CALL.R10, [{ speaker: 'ENGINEER', text: 'Engineer: LAST CHANCE — box this lap or we\'re classified last.', spoken: 'Last chance. Box this lap.' }]);
      }
    }

    // Flag radio (R3, R4, R5, R14, R15, R16).
    if (!race.finished) {
      const coming = n + 1;
      if (race.flag_state === 'GREEN' && isNeutral(race, n)) {
        voice(n, CALL.R5, [{ speaker: 'ENGINEER', text: 'Green flag. Push.', spoken: 'Green flag. Push.' }]);
      }
      if (scDeployed) {
        voice(n, CALL.R3, [
          { speaker: 'ENGINEER', text: 'SAFETY CAR, SAFETY CAR. Box opportunity.', spoken: 'Safety car, safety car.' },
          { speaker: 'DRIVER', text: 'Copy.', spoken: 'Copy.' },
        ]);
      }
      if (vscDeployed) {
        voice(n, CALL.R14, [
          { speaker: 'ENGINEER', text: 'VSC, VSC. Cheaper stop if we want it.', spoken: 'Virtual safety car, virtual safety car.' },
          { speaker: 'DRIVER', text: 'Copy.', spoken: 'Copy.' },
        ]);
      }
      if (race.flag_state === 'SC' && race.sc_end_lap === coming && race.sc_start_lap !== coming) {
        voice(coming, CALL.R4, [{ speaker: 'ENGINEER', text: 'SC in this lap — last chance for a cheap stop.', spoken: 'Safety car in this lap.' }]);
      }
      if (race.flag_state === 'VSC' && race.vsc_end_lap === coming && race.vsc_start_lap !== coming) {
        voice(coming, CALL.R15, [{ speaker: 'ENGINEER', text: 'VSC ending this lap — get ready to push.', spoken: 'V S C ending.' }]);
      }
      if (race.sc_start_lap === n && Sim.isScLap(race, n)) {
        engineer(n, 'The field is bunching up behind the safety car — the gaps will be gone at the restart.');
      }
      // R19a / R19b (suggestion changes), with the clash rule.
      const s = ui.suggestion;
      const clash = scDeployed || vscDeployed || playerPuncture || playerDnf;
      const wasBox = prevSuggestion && prevSuggestion.action !== 'stay_out';
      if (me.is_active && s.action !== 'stay_out' && (!wasBox || prevSuggestion.compound !== s.compound) && !playerArmed() && !clash) {
        voice(coming, CALL.R19a, [{ speaker: 'ENGINEER', text: `Box lap ${s.target_lap} for ${label(s.compound)}.`, spoken: `Box this lap. ${label(s.compound)}.` }]);
      } else if (me.is_active && s.action === 'stay_out' && wasBox) {
        engineer(coming, 'Plan: stay out.');
      }
      if (COACH_LINES[coming]) engineer(coming, COACH_LINES[coming]);
    }

    ui.flashes = {};
    race.active_order.forEach((slot, i) => {
      const before = prevOrder.indexOf(slot);
      if (i < before) ui.flashes[slot] = 'gain';
      if (i > before) ui.flashes[slot] = 'loss';
    });

    // Broadcast layer (§3.7, §3.8, §3.8a): arrows, pop-ups, then the log for this boundary.
    B.updateArrows(ui.bstate, race);
    const items = B.boundaryPopups(ui.bstate, race, P, events);
    logBoundary(race, events, items, n);

    if (race.finished) {
      showResult();
      return;
    }
    if (!ui.silent) {
      B.newBoundary(ui.popups, race.lap);
      for (const item of items) B.enqueue(ui.popups, item);
    }

    // §2 step 7 overlay precedence: own retirement, else a neutralisation beginning on lap N+1.
    if (playerDnf) {
      ui.overlay = 'retired';
      ui.paused = true;
    } else if ((scDeployed || vscDeployed) && me.is_active && !ui.silent) {
      ui.overlay = 'neutral';
      ui.paused = true;
    }
    if (ui.silent) return;
    const flagChanged = events.some((e) => e.type === 'flag_state_change');
    renderTower();
    renderRace();
    renderFlag(flagChanged && race.flag_state !== 'GREEN');
    renderLog();
    renderRadio();
    renderMap();
  }

  // SKIP TO RESULTS (§3.3): the remaining laps with the model at once, no animation and no audio.
  function skipToResults() {
    stopBroadcast();
    ui.silent = true;
    ui.overlay = null;
    while (ui.race && !ui.race.finished) tick();
  }

  // ---------- Banner and outline (§3.2a) ----------
  function renderFlag(pulse) {
    const race = ui.race;
    const lap = currentLap();
    const flag = race.flag_state;
    const banner = $('flag-banner');
    let text;
    if (flag === 'SC') {
      const left = race.sc_end_lap - lap + 1;
      text = left <= 1 ? '■ SAFETY CAR IN THIS LAP' : `■ SAFETY CAR — ${left} LAPS LEFT`;
    } else if (flag === 'VSC') {
      const left = race.vsc_end_lap - lap + 1;
      text = left <= 1 ? '◆ VSC ENDING' : `◆ VIRTUAL SAFETY CAR — ${left} LAPS LEFT`;
    } else {
      text = isNeutral(race, lap - 1) && race.lap > 0 ? '● GREEN FLAG — RESTART' : '● GREEN FLAG';
    }
    $('flag-text').textContent = text;
    $('flag-loss').textContent = `Pit loss now ${Sim.pitLossForFlag(P, flag).toFixed(1)} s (${flag})`;
    banner.className = `box b-flag ${flag.toLowerCase()}`;
    if (pulse && !ui.reduced) {
      void banner.offsetWidth; // restart the 3-pulse animation
      banner.classList.add('pulse');
    }
    if (ui.map) MapView.setFlag(ui.map, flag);
    const suffix = $('map-flag');
    suffix.textContent = flag === 'GREEN' ? '' : ` · ${flag}`;
    suffix.className = flag.toLowerCase();
  }

  // ---------- Tower (§3.7, §3.7a) ----------
  function renderTower() {
    const race = ui.race;
    const L = M.lapTimeScale(race, P);
    const fastest = M.fastestLap(race);
    $('tower-mode-head').textContent = ui.towerMode.toUpperCase();
    $('btn-int').setAttribute('aria-pressed', String(ui.towerMode === 'int'));
    $('btn-gap').setAttribute('aria-pressed', String(ui.towerMode === 'gap'));
    const retired = race.classification.filter((r) => !r.is_active).map((r) => r.slot);
    const rows = race.active_order.map((slot, i) => {
      const car = race.cars[slot];
      const cls = [slot === ME ? 'me' : '', ui.flashes[slot] || ''].join(' ').trim();
      const arrow = B.visibleArrow(ui.bstate, slot, race.lap);
      const gap = M.gapS(race, slot);
      const down = M.lapsDown(race, slot, L);
      let value;
      if (i === 0) value = 'LEAD';
      else if (down > 0) value = `+${down} LAP${down > 1 ? 'S' : ''} <span class="lapped-rest">${formatDelta(gap - down * L)}</span>`;
      else value = formatDelta(ui.towerMode === 'int' ? M.intervalS(race, slot) : gap);
      const tags = `${car.pit_this_lap ? '<span class="tag pit">PIT</span>' : ''}${fastest && fastest.fastestSlot === slot ? '<span class="tag fl" title="Fastest lap">★ FL</span>' : ''}`;
      return `<tr class="${cls}" data-slot="${slot}">
        <td class="arrow ${arrow ? arrow.dir : ''}">${arrow ? `${arrow.dir === 'up' ? '▲' : '▼'}${arrow.k}` : ''}</td>
        <td>${i + 1}</td>
        <td class="stripe-cell">${stripe(slot)}</td>
        <td title="${esc(fullName(slot))}"><span class="code">${code(slot)}</span>${surname(slot)}${slot === ME ? ' ►' : ''}</td>
        <td>${chip(car.tyre_compound)}${car.tyre_age_laps}</td>
        <td>${car.pit_laps.length}</td>
        <td>${value}</td>
        <td>${tags}</td>
      </tr>`;
    });
    for (const slot of retired) {
      const car = race.cars[slot];
      rows.push(`<tr class="out${slot === ME ? ' me' : ''}" data-slot="${slot}">
        <td></td><td>—</td><td class="stripe-cell">${stripe(slot)}</td>
        <td title="${esc(fullName(slot))}"><span class="code">${code(slot)}</span>${surname(slot)}${slot === ME ? ' ►' : ''}</td>
        <td>${chip(car.tyre_compound)}${car.tyre_age_laps}</td><td>${car.pit_laps.length}</td><td>OUT</td><td></td></tr>`);
    }
    $('tower-body').innerHTML = rows.join('');
  }

  // ---------- Dashboard (§3.2, §3.2c, §3.3) ----------
  function bestLapNumber(car) {
    for (let i = 0; i < car.lap_times.length; i++) {
      if (car.lap_flags[i] === 'GREEN' && car.lap_times[i] === car.best_lap_s) return i + 1;
    }
    return null;
  }

  function renderRace() {
    const race = ui.race;
    if (!race || ui.screen !== 'race') return;
    const lap = currentLap();
    const me = playerCar();
    const active = me.is_active;
    const pos = me.race_position;

    $('lap-counter').textContent = `LAP ${ui.overlay === 'lights' ? 0 : Math.min(lap, race.race_laps)} / ${race.race_laps}`;
    $('btn-pause').textContent = ui.paused && !ui.overlay ? '▶ RESUME' : '❚❚ PAUSE';
    $('btn-normal').classList.toggle('active', ui.speed === 'normal');
    $('btn-fast').classList.toggle('active', ui.speed === 'fast');
    renderSoundButtons();

    // Your car panel.
    if (active) {
      const delta = me.grid_position - pos;
      $('car-position').textContent = `P${pos} (grid P${me.grid_position}${delta > 0 ? ` ▲${delta}` : delta < 0 ? ` ▼${-delta}` : ''})`;
    } else {
      $('car-position').textContent = `OUT (lap ${me.dnf_lap})`;
    }
    $('car-tyre').innerHTML = `${chip(me.tyre_compound)} ${label(me.tyre_compound)} · age ${me.tyre_age_laps}`;
    const c = P.compounds[me.tyre_compound];
    const st = Sim.tyreStatus(P, me.tyre_compound, me.tyre_age_laps, race.difficulty);
    $('wear-fill').style.width = `${st.fill * 100}%`;
    $('wear-fill').className = st.level;
    $('wear-cliff').style.left = `${Math.min(1, c.cliff_lap / c.stint_life_laps) * 218}px`;
    const wearText = $('wear-text');
    if (me.punctured_this_lap && active) {
      wearText.className = 'puncture';
      wearText.textContent = 'PUNCTURE';
    } else {
      wearText.className = st.level;
      wearText.textContent = st.level === 'red' ? `RED · PAST CLIFF +${me.tyre_age_laps - c.cliff_lap} laps`
        : st.level === 'amber' ? `AMBER · Cliff in ${st.lapsToCliff} laps` : 'GREEN';
    }
    const lt = me.lap_times;
    $('car-last-lap').textContent = me.last_lap_s === null ? '—'
      : `${formatLap(me.last_lap_s)}${lt.length < 2 ? '' : ` (${me.last_lap_s >= lt[lt.length - 2] ? '+' : '−'}${Math.abs(me.last_lap_s - lt[lt.length - 2]).toFixed(2)})`}`;
    $('car-best-lap').textContent = me.best_lap_s === null ? '—' : `${formatLap(me.best_lap_s)} (L${bestLapNumber(me)})`;
    const order = race.active_order;
    const i = order.indexOf(ME);
    if (!active) {
      $('car-ahead').textContent = '—';
      $('car-behind').textContent = '—';
    } else {
      const ahead = i > 0 ? order[i - 1] : null;
      const behind = i < order.length - 1 ? order[i + 1] : null;
      $('car-ahead').textContent = ahead === null ? '— leading —' : `P${i} ${code(ahead)} ${surname(ahead)} +${M.intervalS(race, ME).toFixed(1)} s`;
      $('car-behind').textContent = behind === null ? '—' : `P${i + 2} ${code(behind)} ${surname(behind)} ${M.intervalS(race, behind).toFixed(1)} s`;
    }
    $('car-fuel').textContent = `${Sim.fuelAtLap(P, Math.min(lap, race.race_laps)).toFixed(1)} kg`;
    $('car-stops').textContent = `Stops ${me.pit_laps.length} · Used ${me.compounds_used.map(letter).join(', ')}`;
    const badge = $('rule-badge');
    badge.hidden = me.compounds_used.length >= 2 || !active;
    badge.classList.toggle('urgent', race.race_laps - race.lap <= RULE_URGENT_LAPS);

    // Pit call.
    const s = ui.suggestion;
    $('suggestion').hidden = !active || !s || s.reason_code === 'RETIRED';
    if (s) {
      const text = suggestionText(s);
      const el = $('suggestion-text');
      if (el.textContent !== text) {
        if (el.textContent) {
          const box = $('suggestion');
          box.classList.remove('flash');
          void box.offsetWidth;
          box.classList.add('flash');
        }
        el.textContent = text;
      }
      el.classList.toggle('advise-stop', s.action !== 'stay_out'); // state class; never a layout class name (task 43)
      $('btn-set-tyre').hidden = s.action === 'stay_out';
    }
    $('next-tyre-buttons').innerHTML = softness.map((cc, k) =>
      `<button class="${cc}${cc === ui.nextTyre ? ' selected' : ''}" data-next="${cc}" title="Next tyre: ${label(cc)} (${k + 1})" ${active ? '' : 'disabled'}>${chip(cc)}</button>`).join('');
    const flag = race.flag_state;
    const rejoin = $('rejoin');
    if (!active) rejoin.textContent = '';
    else if (!canBoxLap(lap)) rejoin.textContent = 'No stops on the last lap';
    else rejoin.innerHTML = `Rejoin P${ui.rejoin} if you box now<span class="muted"> · loss ${Sim.pitLossForFlag(P, flag).toFixed(1)} s (${flag})</span>`;
    const box = $('btn-box');
    const armed = active && playerArmed();
    box.classList.toggle('armed', armed);
    box.textContent = armed ? `BOX ARMED ✔ — ${label(me.box_call)}` : 'BOX THIS LAP (B)';
    box.disabled = armed ? false : !canArmBox();
    box.title = !active ? 'Retired' : canBoxLap(lap) ? 'Pit at the end of this lap (B)' : 'No stops on the last lap';
    $('btn-cancel-box').hidden = !armed;
    $('pit-retired').hidden = active;

    // Overlays (§3.3).
    $('screen-race').classList.toggle('dimmed', ui.overlay !== null);
    $('overlay-lights').hidden = ui.overlay !== 'lights';
    $('overlay-neutral').hidden = ui.overlay !== 'neutral';
    $('overlay-retired').hidden = ui.overlay !== 'retired';
    if (ui.overlay === 'neutral') {
      const sc = flag === 'SC';
      const start = sc ? race.sc_start_lap : race.vsc_start_lap;
      const end = sc ? race.sc_end_lap : race.vsc_end_lap;
      $('overlay-neutral').className = `overlay ${sc ? 'sc' : 'vsc'}`;
      $('neutral-title').textContent = sc ? `■ SAFETY CAR DEPLOYED — LAP ${start}` : `◆ VIRTUAL SAFETY CAR — LAP ${start}`;
      $('neutral-incident').textContent = 'Incident on track';
      $('neutral-loss').textContent = `Pit loss this lap ~${Sim.pitLossForFlag(P, flag).toFixed(1)} s instead of ~${P.pit_loss_s.toFixed(1)} s`;
      $('neutral-explain').textContent = sc ? 'The field will bunch up behind the SC: every gap closes to about a second.'
        : 'Everyone slows down: the gaps stay frozen.';
      const laps = end - start + 1;
      $('neutral-length').textContent = `${sc ? 'SC out for' : 'VSC for'} ${laps} laps · Rejoin P${ui.rejoin} if you box`;
      $('btn-neutral-box').disabled = !canBoxLap(start) || performance.now() < ui.boxLockUntil;
    }
    if (ui.overlay === 'retired') {
      $('overlay-retired').className = 'overlay retired';
      $('retired-title').textContent = `✕ RETIRED — LAP ${me.dnf_lap}`;
      $('retired-reason').textContent = `#7 Theo Varga: ${ui.dnfReason[ME]}.`;
      const t = race.cars[TM];
      $('retired-teammate').textContent = t.is_active
        ? `Your race is over. Halcyon still has #8 Kai Lindqvist running in P${t.race_position}.`
        : 'Your race is over. #8 Kai Lindqvist is also out.';
    }
  }

  // ---------- Map (§3.5, §10) ----------
  // Full motion: every frame at the tick's real-time fraction. Reduced motion: boundary position only.
  function renderMap() {
    if (!ui.map || !ui.race || ui.screen !== 'race') return;
    MapView.update(ui.map, ui.race, P, ui.reduced ? 0 : Math.min(ui.progress, 0.999999), ui.reduced);
  }

  // ---------- Pop-up slot (§3.8, §3.8a) ----------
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
      el.classList.toggle('sc', c.item.style === 'sc');
      el.classList.toggle('vsc', c.item.style === 'vsc');
      const acc = el.querySelector('.popup-accent');
      const [top, bottom] = c.item.accent || ['transparent'];
      acc.style.background = bottom ? `linear-gradient(${top} 50%, ${bottom} 50%)` : top;
      el.dataset.kind = c.item.kind;
    }
    el.style.transitionDuration = `${c.phase === 'out' ? B.SLIDE_OUT_MS : B.SLIDE_IN_MS}ms`;
    el.classList.toggle('shown', c.phase !== 'out');
    el.classList.toggle('leaving', c.phase === 'out');
  }

  // ---------- Race control log (§3.2b) ----------
  function renderLog() {
    const fresh = ui.logFresh;
    ui.logFresh = 0;
    $('race-log').innerHTML = ui.log.slice(0, LOG_VISIBLE).map((e, i) =>
      `<li class="${e.me ? 'me' : ''}${i < fresh ? ' new' : ''}" title="L${e.lap} ${esc(e.cat)} ${esc(e.msg)}"><span class="lap">L${e.lap}</span>` +
      `<span class="cat ${e.cat.replace(' ', '-')}">${e.cat}</span><span class="msg">${esc(e.msg)}</span></li>`).join('');
  }

  // ---------- Radio card (§3.9, §3.9a) ----------
  function renderRadio() {
    if (!ui.race) return;
    $('radio').innerHTML = ui.radio.map((r) =>
      `<li title="${esc(r.text)}"><span class="lap">L${r.lap}</span><span class="who ${r.speaker.replace(' ', '-')}">${r.speaker}</span>${esc(r.text)}</li>`).join('');
    const head = ui.call || ui.radio.find((r) => r.speaker !== 'RACE INFO') || null;
    $('radio-speaker').textContent = head ? head.speaker : '';
    $('radio-speaker').className = `speaker ${head ? head.speaker : ''}`;
    $('radio-headline').textContent = head ? `${head.text}` : '';
    $('radio-headline').title = head ? `L${head.lap} ${head.text}` : '';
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

  // ---------- Screen C (§3.4) ----------
  const NS = 'http://www.w3.org/2000/svg';
  const COMPOUND_FILL = { soft: '#E5484D', medium: '#FFD23F', hard: '#F1F4F8' };

  // SC / VSC bands for a chart: x(lap) maps a lap boundary to px; laps a..b cover [x(a-1), x(b)].
  function bands(race, x, top, height) {
    let out = '<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<line x1="0" y1="0" x2="0" y2="6" stroke="#FFD23F" stroke-opacity="0.35" stroke-width="2"/></pattern></defs>';
    for (const w of race.windows) {
      const end = Math.min(w.end, race.race_laps);
      if (w.start > race.lap) continue;
      const x0 = x(w.start - 1);
      const x1 = x(Math.min(end, race.lap));
      if (w.kind === 'SC') {
        out += `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${height}" fill="#FFB020" fill-opacity="0.18"><title>Safety car, laps ${w.start}–${end}</title></rect>`;
        out += `<text x="${(x0 + x1) / 2}" y="${top - 3}" fill="#FFB020" font-size="10" text-anchor="middle">SC</text>`;
      } else {
        out += `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${height}" fill="#FFD23F" fill-opacity="0.10"><title>VSC, laps ${w.start}–${end}</title></rect>`;
        out += `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${height}" fill="url(#hatch)"/>`;
        out += `<text x="${(x0 + x1) / 2}" y="${top - 3}" fill="#FFD23F" font-size="10" text-anchor="middle">VSC</text>`;
      }
    }
    return out;
  }

  function lapAxis(x, y, laps) {
    let out = `<line x1="${x(0)}" y1="${y}" x2="${x(laps)}" y2="${y}" stroke="#263142"/>`;
    for (let l = 0; l <= laps; l += 10) {
      out += `<line x1="${x(l)}" y1="${y}" x2="${x(l)}" y2="${y + 4}" stroke="#A9B3C1"/>` +
        `<text x="${x(l)}" y="${y + 15}" fill="#A9B3C1" font-size="10" text-anchor="middle">${l}</text>`;
    }
    return `${out}<text x="${x(laps)}" y="${y + 27}" fill="#A9B3C1" font-size="10" text-anchor="end">Lap</text>`;
  }

  function strategyChart(race, results) {
    const W = 616; const labelW = 90; const plotW = 510; const top = 14; const rowH = 28;
    const laps = race.race_laps;
    const x = (l) => labelW + (l / laps) * plotW;
    const H = top + results.length * rowH + 32;
    let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tyre strategy of every car">`;
    svg += bands(race, x, top, results.length * rowH);
    results.forEach((r, i) => {
      const car = race.cars[r.slot];
      const y = top + i * rowH;
      if (r.slot === ME) svg += `<rect x="0" y="${y}" width="${W}" height="${rowH}" fill="#2B2147"/>`;
      svg += `<text x="4" y="${y + 18}" fill="${r.is_active ? '#F1F4F8' : '#A9B3C1'}" font-size="12" font-weight="${r.slot === ME ? 700 : 400}">${r.slot === ME ? '►' : ''}${r.is_active ? `P${r.position}` : '—'} ${code(r.slot)}</text>`;
      let lap = 0;
      for (const s of car.stints.filter((st) => st.laps > 0)) {
        const a = lap + 1; const b = lap + s.laps;
        const x0 = x(lap) + (lap > 0 ? 1 : 0); const x1 = x(b) - 1;
        const w = Math.max(0, x1 - x0);
        svg += `<rect class="bar" x="${x0}" y="${y + 4}" width="${w}" height="20" fill="${COMPOUND_FILL[s.compound]}"><title>${label(s.compound)}, laps ${a}–${b} (${s.laps} laps)</title></rect>`;
        if (w >= 28) svg += `<text x="${x0 + 4}" y="${y + 18}" fill="#0B0F14" font-size="12" font-weight="700">${letter(s.compound)}${s.laps}</text>`;
        lap = b;
      }
      if (!r.is_active) svg += `<text x="${x(car.dnf_lap) + 4}" y="${y + 18}" fill="#FF7A7A" font-size="12" font-weight="700">✕ L${car.dnf_lap}</text>`;
    });
    svg += lapAxis(x, top + results.length * rowH + 2, laps);
    return `${svg}</svg>`;
  }

  function positionChart(race) {
    const W = 616; const H = 196;
    const laps = race.race_laps;
    const x = (l) => 36 + (l / laps) * 568;
    const y = (p) => 20 + ((p - 1) * 140) / 11;
    let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your position by lap">`;
    for (let p = 1; p <= 12; p++) svg += `<line x1="${x(0)}" y1="${y(p)}" x2="${x(laps)}" y2="${y(p)}" stroke="#263142" stroke-width="1"/>`;
    for (const p of [1, 4, 8, 12]) svg += `<text x="${x(0) - 6}" y="${y(p) + 4}" fill="#A9B3C1" font-size="10" text-anchor="end">P${p}</text>`;
    svg += bands(race, x, y(1) - 4, y(12) - y(1) + 8);
    const pts = [];
    ui.history.pos.forEach((p, l) => { if (p !== null) pts.push(`${x(l)},${y(p)}`); });
    svg += `<polyline class="pline" points="${pts.join(' ')}" fill="none" stroke="#B9A2FF" stroke-width="2"/>`;
    const me = race.cars[ME];
    for (const lap of me.pit_laps) {
      const p = ui.history.pos[lap];
      if (p === null || p === undefined) continue;
      svg += `<circle cx="${x(lap)}" cy="${y(p)}" r="4" fill="#141A22" stroke="#F1F4F8" stroke-width="1.5"><title>Pit stop, lap ${lap}</title></circle>` +
        `<text x="${x(lap)}" y="${y(p) - 7}" fill="#F1F4F8" font-size="9" text-anchor="middle">P</text>`;
    }
    if (!me.is_active) {
      const p = ui.history.pos[me.dnf_lap];
      if (p !== null && p !== undefined) svg += `<text x="${x(me.dnf_lap)}" y="${y(p) + 4}" fill="#FF7A7A" font-size="12" font-weight="700" text-anchor="middle">✕</text>`;
    }
    svg += lapAxis(x, y(12) + 6, laps);
    return `${svg}</svg>`;
  }

  function showResult() {
    stopBroadcast();
    ui.silent = false;
    const race = ui.race;
    const results = Sim.classifyResults(race);
    const score = Sim.scoreRace(race, results);
    const me = race.cars[ME];
    const d = race.difficulty;
    const myRow = results.find((r) => r.slot === ME);
    const team = results.filter((r) => r.slot === ME || r.slot === TM).reduce((s, r) => s + r.points, 0);

    const banner = $('result-banner');
    banner.textContent = score.retired ? 'RETIRED — TARGET MISSED'
      : score.targetMet ? `★ TARGET MET — P${score.position} ★` : `TARGET MISSED — P${score.position}`;
    banner.className = score.targetMet ? 'met' : 'missed';
    $('result-sub').textContent = `Port Aurelia GP · ${d.toUpperCase()} · team target ${targetText(d)} · ${myRow.points} pts · Halcyon Racing ${team} pts`;

    const L = M.lapTimeScale(race, P);
    const winner = results[0];
    $('result-body').innerHTML = results.map((r) => {
      const car = race.cars[r.slot];
      let gridFin;
      let gap;
      if (!r.is_active) {
        gridFin = `${r.grid_position} → DNF`;
        gap = `L${r.dnf_lap} ${ui.dnfReason[r.slot]}`;
      } else {
        const k = r.grid_position - r.position;
        gridFin = `${r.grid_position} → ${r.position} ${k > 0 ? `▲${k}` : k < 0 ? `▼${-k}` : '─'}`;
        const down = r.is_lapped ? Math.floor((r.cum_s - winner.cum_s) / L) : 0;
        gap = r.position === 1 ? formatTotal(r.cum_s) : down > 0 ? `+${down} LAP${down > 1 ? 'S' : ''}` : `+${(r.cum_s - winner.cum_s).toFixed(1)}`;
      }
      return `<tr class="${r.slot === ME ? 'me' : ''}${r.is_active ? '' : ' dnf'}" data-slot="${r.slot}">
        <td>${r.is_active ? r.position : '—'}${r.slot === ME ? ' ►' : ''}</td>
        <td class="stripe-cell">${stripe(r.slot)}</td>
        <td title="${esc(fullName(r.slot))}">${code(r.slot)} ${surname(r.slot)}${r.rule ? ' <span class="tag rule">RULE</span>' : ''}</td>
        <td>${ROSTER[r.slot].short}</td>
        <td>${gridFin}</td>
        <td title="${r.is_active ? '' : `Retired on lap ${r.dnf_lap}: ${ui.dnfReason[r.slot]}`}">${gap}</td>
        <td>${car.pit_laps.length}</td>
        <td>${r.points}</td>
      </tr>`;
    }).join('');

    $('strategy-legend').innerHTML = `${chip('soft')}Soft ${chip('medium')}Medium ${chip('hard')}Hard` +
      '<span class="sw" style="background:rgba(255,176,32,0.35)"></span>SC<span class="sw" style="background:repeating-linear-gradient(45deg,rgba(255,210,63,0.5) 0 2px,transparent 2px 5px)"></span>VSC';
    $('strategy-chart').className = 'chart';
    $('strategy-chart').innerHTML = strategyChart(race, results);
    $('position-chart').className = 'chart';
    $('position-chart').innerHTML = positionChart(race);

    const best = loadBest(d);
    const newBest = best === null || score.total > best;
    if (newBest) saveBest(d, score.total);
    const s = D.score;
    $('score-body').innerHTML = `
      <tr><td>Cars beaten</td><td>${score.carsBeaten} × ${s.perCarBeaten}</td><td>${spaced(score.carsBeaten * s.perCarBeaten)}</td></tr>
      <tr><td>Positions gained</td><td>${score.gained} × ${s.perPositionGained}</td><td>${spaced(score.gained * s.perPositionGained)}</td></tr>
      <tr><td>Target met</td><td>${score.targetMet ? 'yes' : 'no'}</td><td>${score.targetMet ? s.targetMet : 0}</td></tr>
      <tr class="total"><td>Subtotal ${spaced(score.subtotal)} · ×${score.multiplier.toFixed(1)} (${d.toUpperCase()})</td>
        <td>${newBest ? `<span class="new-best">NEW BEST!${best === null ? '' : ` (was ${spaced(best)})`}</span>` : ''}</td>
        <td>${spaced(score.total)}</td></tr>`;

    // YOUR RACE line: the first matching rule (§3.4).
    const scStop = me.stop_log.find((x) => x.flag === 'SC' && !x.puncture);
    const vscStop = me.stop_log.find((x) => x.flag === 'VSC' && !x.puncture);
    const punct = me.stop_log.find((x) => x.puncture);
    let pastCliff = { laps: 0, compound: null };
    for (const st of me.stints) {
      const over = Math.max(0, st.laps - P.compounds[st.compound].cliff_lap);
      if (over > pastCliff.laps) pastCliff = { laps: over, compound: st.compound };
    }
    let line;
    if (!me.is_active) line = `Retired on lap ${me.dnf_lap}: ${ui.dnfReason[ME]}.`;
    else if (myRow.rule) line = 'Classified last: only one compound used.';
    else if (scStop) line = `Your stop under safety car on lap ${scStop.lap} saved ~${P.pit_loss_s - P.sc_pit_loss_s}s.`;
    else if (vscStop) line = `Your stop under VSC on lap ${vscStop.lap} saved ~${P.pit_loss_s - P.vsc_pit_loss_s}s.`;
    else if (punct) line = `Puncture on lap ${punct.lap} on ${label(punct.old_compound)}.`;
    else if (pastCliff.laps > 3) line = `You ran ${pastCliff.laps} laps past the cliff on ${label(pastCliff.compound)}.`;
    else line = `Clean race: ${me.pit_laps.length} stop${me.pit_laps.length === 1 ? '' : 's'}.`;
    $('your-race').textContent = `YOUR RACE: ${line}`;

    const stints = me.stints.filter((x) => x.laps > 0);
    const raceText = stints.map((x) => `${letter(x.compound)}${x.laps}`).join(' → ');
    const row = ui.rows.find((r) => r.strategy_id === ui.planId);
    if (row) {
      const onPlan = stints.map((x) => x.compound).join() === row.compounds.join() &&
        me.pit_laps.length === row.stops && me.pit_laps.every((l, k) => l >= row.pit_lap_first[k] && l <= row.pit_lap_last[k]);
      $('plan-vs-race').innerHTML = `Plan ${seqChips(row.compounds)} ${windowsText(row)} · Race ${raceText} · ${onPlan ? 'on plan' : 'off plan'}`;
    } else {
      $('plan-vs-race').textContent = `Own plan · Race ${raceText}`;
    }
    show('result');
  }

  // ---------- Clock ----------
  function frame(t) {
    if (ui.lastFrame === null) ui.lastFrame = t;
    const dt = Math.min(t - ui.lastFrame, MAX_FRAME_MS);
    ui.lastFrame = t;
    if (ui.screen === 'race' && ui.race) {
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
        // Re-check after tick(): a boundary that opens an overlay freezes the pop-up slot at once.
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
    const keep = ui.planId;
    computeRows();
    if (keep !== null && ui.rows.some((r) => r.strategy_id === keep)) selectRow(keep);
    else renderSetup();
  });
  $('planner-body').addEventListener('click', (e) => {
    const tr = e.target.closest('[data-row]');
    if (tr) selectRow(tr.dataset.row);
  });
  $('tyre-cards').addEventListener('click', (e) => {
    const card = e.target.closest('[data-compound]');
    if (card) selectStartTyre(card.dataset.compound);
  });
  $('btn-grid').addEventListener('click', showGrid);
  $('btn-back').addEventListener('click', showSetup);
  $('btn-start').addEventListener('click', startRace);
  $('btn-go').addEventListener('click', go);
  $('btn-pause').addEventListener('click', togglePause);
  $('btn-normal').addEventListener('click', () => setSpeed('normal'));
  $('btn-fast').addEventListener('click', () => setSpeed('fast'));
  $('btn-abandon').addEventListener('click', () => {
    if (confirm('Abandon race? Progress is lost.')) showSetup();
    ui.lastFrame = null;
  });
  $('btn-box').addEventListener('click', () => (playerArmed() ? cancelBox() : armBox()));
  $('btn-cancel-box').addEventListener('click', cancelBox);
  $('btn-set-tyre').addEventListener('click', setTyreFromSuggestion);
  $('next-tyre-buttons').addEventListener('click', (e) => {
    const b = e.target.closest('[data-next]');
    if (b) selectNextTyre(b.dataset.next);
  });
  $('btn-neutral-box').addEventListener('click', () => {
    ui.overlay = null; // the box is armed for the coming neutralised lap
    armBox();
    resume();
  });
  $('btn-neutral-stay').addEventListener('click', resume);
  $('btn-watch').addEventListener('click', resume);
  $('btn-skip').addEventListener('click', skipToResults);
  $('btn-again').addEventListener('click', () => {
    ui.seed = newSeed();
    showGrid();
  });
  $('btn-setup').addEventListener('click', showSetup);
  $('btn-int').addEventListener('click', () => toggleTowerMode('int'));
  $('btn-gap').addEventListener('click', () => toggleTowerMode('gap'));
  document.querySelectorAll('.sound-toggle').forEach((b) => b.addEventListener('click', toggleSound));
  document.querySelectorAll('.voice-toggle').forEach((b) => b.addEventListener('click', toggleVoice));

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input[type=text], select, textarea')) return;
    const key = e.key.toLowerCase();
    if (ui.screen === 'setup') {
      if (key === 'enter') { e.preventDefault(); showGrid(); }
      else if (key === 'arrowdown' || key === 'arrowup') {
        e.preventDefault();
        const i = ui.rows.findIndex((r) => r.strategy_id === ui.planId);
        const j = Math.max(0, Math.min(ui.rows.length - 1, (i < 0 ? 0 : i) + (key === 'arrowdown' ? 1 : -1)));
        selectRow(ui.rows[j].strategy_id);
      }
      return;
    }
    if (ui.screen === 'grid') {
      if (key === 'enter') { e.preventDefault(); startRace(); }
      else if (key === 'escape') showSetup();
      return;
    }
    if (ui.screen !== 'race') return;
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
    } else if (key === 'e') setTyreFromSuggestion();
    else if (key === 'm') toggleSound();
    else if (key === 'v') toggleVoice();
    else if (key === 'g') toggleTowerMode();
  });

  showSetup();
  requestAnimationFrame(frame);
})();

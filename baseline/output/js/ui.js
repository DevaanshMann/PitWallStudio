// Screens, controls and the real-time race loop.
(function () {
  'use strict';
  const { TYRES, TEAMS, TRACKS, POINTS } = PW.DATA;
  const { Race, MODES, fmtTime, CLIFF } = PW.Sim;
  const { TrackView, trackThumb } = PW.Render;

  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('pitwall.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pitwall.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };

  const REAL_SECONDS_PER_LAP = 2.8;
  const SPEEDS = [0.5, 1, 2, 4, 8];
  const SHORT = { S: 'Soft', M: 'Medium', H: 'Hard', I: 'Inter', W: 'Wet' };

  const state = {
    teamId: store.get('team', 'meridian'),
    trackId: store.get('track', 'kestrel'),
    speed: store.get('speed', 1),
    pauseOnEvents: store.get('pauseEv', true),
    race: null,
    setup: null,
    paused: false,
    gapMode: 'int',
    teamLogOnly: false,
  };
  if (!TEAMS.some((t) => t.id === state.teamId)) state.teamId = 'meridian';
  if (!TRACKS.some((t) => t.id === state.trackId)) state.trackId = 'kestrel';

  const chip = (c) => `<span class="chip ${c}" title="${TYRES[c].name}">${c}</span>`;
  const seqHtml = (seq) => `<span class="seq">${seq.map(chip).join('<span class="arr">›</span>')}</span>`;
  const team = () => TEAMS.find((t) => t.id === state.teamId);
  const track = () => TRACKS.find((t) => t.id === state.trackId);
  const expected = (t) => { const i = TEAMS.indexOf(t); return [2 * i + 1, 2 * i + 2]; };
  const tier = (t) => { const i = TEAMS.indexOf(t); return i < 2 ? 'Title contender' : i < 5 ? 'Upper midfield' : i < 8 ? 'Midfield' : 'Backmarker'; };
  const degLabel = (d) => (d < 0.9 ? 'Low' : d < 1.2 ? 'Medium' : 'High');
  const ovtLabel = (o) => (o > 1.0 ? 'Very hard' : o > 0.75 ? 'Hard' : o > 0.6 ? 'Medium' : 'Easy');
  const scLabel = (tr) => { const x = tr.incidentRate * tr.laps * 20 * 0.7 * tr.scBias; return x > 0.9 ? 'High' : x > 0.4 ? 'Medium' : 'Low'; };
  const lapStr = (s) => (s && isFinite(s) ? fmtTime(s) : '—');

  function show(id) {
    for (const s of $$('.screen')) s.hidden = s.id !== id;
    window.scrollTo(0, 0);
  }

  // ---------------------------------------------------------------- setup
  function renderSetup() {
    $('#team-grid').innerHTML = TEAMS.map((t) => {
      const [a, b] = expected(t);
      return `<button type="button" class="card ${t.id === state.teamId ? 'sel' : ''}" data-team="${t.id}" aria-pressed="${t.id === state.teamId}">
        <span class="stripe" style="background:${t.color}"></span>
        <div class="t-name">${esc(t.name)}</div>
        <div class="drv">${t.drivers.map((d) => esc(d.name)).join(' · ')}</div>
        <span class="tier">${tier(t)}</span> <span class="tier">Target P${a}–P${b}</span>
      </button>`;
    }).join('');
    $('#track-grid').innerHTML = TRACKS.map((tr) => `
      <button type="button" class="card track-card ${tr.id === state.trackId ? 'sel' : ''}" data-track="${tr.id}" aria-pressed="${tr.id === state.trackId}">
        <div class="thumb">${trackThumb(tr, 120, 90)}</div>
        <div>
          <div class="t-name">${esc(tr.name)}</div>
          <div class="t-sub">${esc(tr.place)}</div>
          <div class="stats"><span><b>${tr.laps}</b> laps</span><span>Deg <b>${degLabel(tr.deg)}</b></span>
            <span>Overtaking <b>${ovtLabel(tr.overtake)}</b></span><span>Safety Car <b>${scLabel(tr)}</b></span>
            <span>Rain <b>${Math.round(tr.rainChance * 100)}%</b></span></div>
          <div class="blurb">${esc(tr.blurb)}</div>
        </div>
      </button>`).join('');
  }
  $('#team-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-team]');
    if (!b) return;
    state.teamId = b.dataset.team;
    store.set('team', state.teamId);
    renderSetup();
  });
  $('#track-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-track]');
    if (!b) return;
    state.trackId = b.dataset.track;
    store.set('track', state.trackId);
    renderSetup();
  });
  $('#to-brief').addEventListener('click', () => openBriefing());
  $('#back-setup').addEventListener('click', () => { renderSetup(); show('screen-setup'); });

  // ------------------------------------------------------------- briefing
  function openBriefing() {
    const seed = (Math.random() * 2 ** 32) >>> 0;
    const race = new Race({ trackId: state.trackId, teamId: state.teamId, seed });
    state.race = race;
    const plans = race.prePlans[state.teamId];
    const best = plans[0];
    state.setup = race.playerCars.map(() => ({ compound: best.seq[0], fuelDelta: 1, plan: best }));
    renderBriefing();
    show('screen-brief');
  }

  function renderBriefing() {
    const race = state.race, tr = race.track, t = team();
    $('#brief-place').textContent = `${tr.place} · ${t.name}`;
    $('#brief-title').textContent = tr.name;
    const tempDiff = race.raceTemp - race.practiceTemp;
    const pitLoss = tr.pitLane + t.crew;
    // Real and false-alarm cells look alike on the pre-race forecast; merge overlapping ones.
    const cells = [];
    for (const e of race.weatherEvents.slice().sort((a, b) => a.start - b.start)) {
      const prev = cells[cells.length - 1];
      if (prev && e.start - prev.start <= 4) prev.p = Math.max(prev.p, e.p0);
      else cells.push({ start: e.start, p: e.p0 });
    }
    const rainTxt = cells.length ? cells.map((e) => `Showers ~L${e.start} (${Math.round(e.p * 100)}%)`).join(', ') : 'Dry all race';
    const facts = [
      ['Race distance', `${tr.laps} laps`, `~${fmtTime(tr.base * tr.laps).replace(/\.\d+$/, '')} race time`],
      ['Pit stop loss', `~${pitLoss.toFixed(1)}s`, `Under SC ~${(tr.pitLane * 0.45 + t.crew).toFixed(0)}s · VSC ~${(tr.pitLane * 0.6 + t.crew).toFixed(0)}s`],
      ['Track temp', `${race.raceTemp}°C`, `Practice ran at ${race.practiceTemp}°C`, Math.abs(tempDiff) >= 5],
      ['Tyre deg', degLabel(tr.deg * race.degEstimate), Math.abs(tempDiff) >= 5 ? `Expect ${tempDiff > 0 ? 'MORE' : 'LESS'} than practice` : 'Practice data looks representative', Math.abs(tempDiff) >= 5],
      ['Overtaking', ovtLabel(tr.overtake), tr.overtake > 1 ? 'Track position matters' : 'Undercut & DRS effective'],
      ['Safety Car risk', scLabel(tr), 'Cheap stops if you time it'],
      ['Forecast', race.weatherEvents.length ? 'Unsettled' : 'Dry', rainTxt, race.weatherEvents.length > 0],
    ];
    $('#brief-facts').innerHTML = facts.map(([k, v, n, w]) => `<div class="fact ${w ? 'warn' : ''}"><div class="k">${k}</div><div class="v">${esc(v)}</div><div class="n">${esc(n)}</div></div>`).join('');

    const plans = race.prePlans[state.teamId].slice(0, 7);
    $('#planner-note').textContent = `Predicted from practice long runs at ${race.practiceTemp}°C, in clean air, no Safety Car. Real deg will be confirmed after ~5 laps.`;
    const cars = race.playerCars;
    $('#planner').innerHTML = `<tr><th>Strategy</th><th>Stops</th><th>Box laps</th><th>Δ time</th><th></th></tr>` +
      plans.map((p, i) => `<tr class="${i === 0 ? 'best' : ''}">
        <td>${seqHtml(p.seq)}</td><td>${p.seq.length - 1}</td>
        <td class="num">${p.window && p.window[0] !== p.window[1] ? `L${p.window[0]}–${p.window[1]}` : p.pits.map((x) => 'L' + x).join(' / ')}</td>
        <td class="num">${i === 0 ? 'fastest' : '+' + p.delta.toFixed(1) + 's'}</td>
        <td><div class="use">${cars.map((c) => `<button type="button" class="tiny" data-plan="${i}" data-car="${c.idx}" title="Use for ${esc(c.driver.name)}">${c.code}</button>`).join('')}</div></td>
      </tr>`).join('');

    $('#gridlist').innerHTML = race.grid.map((c) => `<li class="${c.isPlayer ? 'me' : ''}"><span class="p">${c.grid}</span><span class="dot" style="background:${c.team.color}"></span>${c.code}<span class="muted">${fmtTime(c.quali)}</span></li>`).join('');
    renderSetupCars();
  }

  function renderSetupCars() {
    const race = state.race, tr = race.track;
    const need = tr.laps * tr.fuelPerLap;
    $('#setup-cars').innerHTML = race.playerCars.map((c) => {
      const s = state.setup[c.idx];
      const p = s.plan;
      const planTxt = p ? `${seqHtml(p.seq)} &nbsp;box ${p.window && p.window[0] !== p.window[1] ? `L${p.window[0]}–${p.window[1]}` : p.pits.map((x) => 'L' + x).join(' / ')}` : '<span class="muted">No plan — call it live</span>';
      const mismatch = p && p.seq[0] !== s.compound;
      return `<div class="panel setup-car" style="border-top:3px solid ${c.team.color}">
        <h4>${esc(c.driver.name)} <span class="muted" style="font-family:var(--mono);font-weight:500">${c.code} · P${c.grid}</span></h4>
        <div class="field"><span class="lab">Starting tyre</span>
          <div class="tyre-pick">${['S', 'M', 'H'].map((x) => `<button type="button" class="${s.compound === x ? 'on' : ''}" data-start="${x}" data-car="${c.idx}">${chip(x)}${TYRES[x].name}</button>`).join('')}</div></div>
        <div class="field"><label for="fuel-${c.idx}">Fuel load</label>
          <input type="range" id="fuel-${c.idx}" min="-3" max="3" step="0.5" value="${s.fuelDelta}" data-fuel="${c.idx}">
          <div class="fuelread">${(need + s.fuelDelta).toFixed(1)} kg · <span class="${s.fuelDelta < 0 ? 'down' : ''}">${s.fuelDelta >= 0 ? '+' : ''}${s.fuelDelta.toFixed(1)} kg vs. race need</span>
          <span class="muted small"> · ${s.fuelDelta < 0 ? `~${(-s.fuelDelta * 0.03 * tr.laps / 2 + 0).toFixed(1)}s quicker overall but needs lift &amp; coast` : s.fuelDelta > 1.5 ? 'safe, but heavy' : 'normal margin'}</span></div></div>
        <div class="field"><span class="lab">Plan A</span><div class="plan-txt">${planTxt}</div>
          ${mismatch ? '<div class="warnline">Starting tyre differs from the plan — the planner will adapt.</div>' : ''}</div>
      </div>`;
    }).join('');
  }
  $('#planner').addEventListener('click', (e) => {
    const b = e.target.closest('[data-plan]');
    if (!b) return;
    const p = state.race.prePlans[state.teamId][+b.dataset.plan];
    const s = state.setup[+b.dataset.car];
    s.plan = p;
    s.compound = p.seq[0];
    renderSetupCars();
  });
  $('#setup-cars').addEventListener('click', (e) => {
    const b = e.target.closest('[data-start]');
    if (!b) return;
    state.setup[+b.dataset.car].compound = b.dataset.start;
    renderSetupCars();
  });
  $('#setup-cars').addEventListener('input', (e) => {
    const r = e.target.closest('[data-fuel]');
    if (!r) return;
    state.setup[+r.dataset.fuel].fuelDelta = +r.value;
    const id = r.id;
    renderSetupCars();
    const again = document.getElementById(id);
    if (again) again.focus();
  });
  const optPause = $('#opt-pause');
  optPause.checked = state.pauseOnEvents;
  optPause.addEventListener('change', () => { state.pauseOnEvents = optPause.checked; store.set('pauseEv', state.pauseOnEvents); });
  $('#start-race').addEventListener('click', startRace);

  // ----------------------------------------------------------------- race
  let view = null, cards = [], rafId = 0, lastFrame = 0, lastUi = 0, finishTimer = 0;
  const logSeen = new Set();

  function startRace() {
    const race = state.race;
    race.applySetup(state.setup);
    for (const c of race.playerCars) { c.boxCompound = null; c.userPicked = false; }
    state.paused = false;
    logSeen.clear();
    $('#log').innerHTML = '';
    $('#pause-banner').hidden = true;
    $('#lap-total').textContent = race.L;
    show('screen-race');
    if (!view) view = new TrackView($('#track'));
    view.setTrack(race.track);
    buildCards();
    setSpeed(state.speed);
    setPaused(false);
    clearTimeout(finishTimer);
    finishTimer = 0;
    cancelAnimationFrame(rafId);
    lastFrame = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function frame(now) {
    const race = state.race;
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    if (!state.paused && !race.done) {
      const scale = race.track.base / REAL_SECONDS_PER_LAP;
      const notice = race.advance(dt * scale * state.speed, state.pauseOnEvents);
      if (notice) {
        setPaused(true);
        $('#pb-title').textContent = notice.text;
        $('#pause-banner').hidden = false;
      }
    }
    const standings = race.standings();
    view.draw(race, { standings, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches });
    if (now - lastUi > 120) {
      lastUi = now;
      updateUi(standings);
    }
    if (race.done && !finishTimer) {
      updateUi(standings);
      finishTimer = setTimeout(showResults, 2500);
    }
    if (!$('#screen-race').hidden) rafId = requestAnimationFrame(frame);
  }

  function setPaused(p) {
    state.paused = p;
    const b = $('#pause-btn');
    b.textContent = p ? '▶' : '❚❚';
    b.classList.toggle('paused', p);
    b.setAttribute('aria-label', p ? 'Resume' : 'Pause');
    if (!p) $('#pause-banner').hidden = true;
  }
  function setSpeed(s) {
    state.speed = s;
    store.set('speed', s);
    for (const b of $$('.speed [data-speed]')) b.classList.toggle('on', +b.dataset.speed === s);
  }
  $('#pause-btn').addEventListener('click', () => setPaused(!state.paused));
  for (const b of $$('.speed [data-speed]')) b.addEventListener('click', () => setSpeed(+b.dataset.speed));
  $('#gap-mode').addEventListener('click', (e) => {
    state.gapMode = state.gapMode === 'int' ? 'gap' : 'int';
    e.target.textContent = state.gapMode === 'int' ? 'Interval' : 'To leader';
  });
  $('#log-team').addEventListener('change', (e) => {
    state.teamLogOnly = e.target.checked;
    $('#log').classList.toggle('team-only', state.teamLogOnly);
    for (const li of $$('#log li.other')) li.hidden = state.teamLogOnly;
  });
  window.addEventListener('resize', () => { if (view && !$('#screen-race').hidden) view.resize(); });
  document.addEventListener('keydown', (e) => {
    if ($('#screen-race').hidden || (e.target.matches && e.target.matches('input, textarea')) || e.metaKey || e.ctrlKey) return;
    if (e.code === 'Space') { e.preventDefault(); setPaused(!state.paused); }
    else if (e.key === '1' || e.key === '2') { const c = state.race.playerCars[+e.key - 1]; if (c) toggleBox(c); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const i = SPEEDS.indexOf(state.speed) + (e.key === 'ArrowRight' ? 1 : -1);
      if (SPEEDS[i]) setSpeed(SPEEDS[i]);
    }
  });

  function buildCards() {
    const host = $('#driver-cards');
    host.innerHTML = '';
    cards = state.race.playerCars.map((car, i) => {
      const el = document.createElement('div');
      el.className = 'dcard';
      el.style.setProperty('--tc', car.team.color);
      el.innerHTML = `
        <div class="dhead"><div class="dpos" data-r="pos">P${car.grid}</div>
          <div><div class="dname">${esc(car.driver.name)}<span class="code">${car.code}</span></div><div class="muted small">Car ${i + 1} · key <kbd>${i + 1}</kbd></div></div>
          <div class="dstatus" data-r="status"></div></div>
        <div class="tyrerow"><span data-r="chip"></span>
          <div class="wear"><div class="wtop"><span data-r="tname"></span><span>Wear <b data-r="wear"></b></span></div>
            <div class="wbar"><div class="wf" data-r="wf"></div><div class="cliff" title="Cliff"></div></div>
            <div class="wtop" style="margin-top:3px"><span data-r="age"></span><span data-r="life"></span></div></div></div>
        <div class="drow">
          <div class="kv"><div class="k">Last lap</div><div class="v" data-r="last">—</div></div>
          <div class="kv"><div class="k">Best</div><div class="v" data-r="best">—</div></div>
          <div class="kv"><div class="k">Fuel margin</div><div class="v" data-r="fuel">—</div></div>
          <div class="kv"><div class="k">Car ahead</div><div class="v" data-r="ahead">—</div></div>
          <div class="kv"><div class="k">Car behind</div><div class="v" data-r="behind">—</div></div>
          <div class="kv"><div class="k">Stops</div><div class="v" data-r="stops">0</div></div>
        </div>
        <div class="seg" role="group" aria-label="Pace mode">${['push', 'std', 'save'].map((m) => `<button type="button" data-mode="${m}">${MODES[m].label}</button>`).join('')}</div>
        <div class="warnline" data-r="warn"></div>
        <div class="pitbox">
          <div class="tyre-pick" data-r="pick">${['S', 'M', 'H', 'I', 'W'].map((c) => `<button type="button" data-c="${c}">${chip(c)}${SHORT[c]}</button>`).join('')}</div>
          <button type="button" class="boxbtn" data-r="box">BOX THIS LAP</button>
          <div class="rejoin" data-r="rejoin"></div>
        </div>
        <div class="eng" data-r="eng"><span class="who">Race engineer</span><span data-r="engtxt"></span></div>
        <div class="stints" data-r="stints"></div>`;
      const refs = {};
      for (const n of $$('[data-r]', el)) refs[n.dataset.r] = n;
      el.addEventListener('click', (e) => {
        const m = e.target.closest('[data-mode]');
        if (m) { car.mode = m.dataset.mode; updateUi(); return; }
        const c = e.target.closest('[data-c]');
        if (c) {
          car.boxCompound = c.dataset.c;
          car.userPicked = true;
          if (car.boxCall) car.boxCall.compound = car.boxCompound;
          updateUi();
          return;
        }
        if (e.target.closest('[data-r="box"]')) toggleBox(car);
      });
      host.appendChild(el);
      return { car, el, refs };
    });
  }

  function toggleBox(car) {
    const race = state.race;
    if (car.boxCall) {
      race.cancelBox(car);
      localLog(`Box call for ${car.code} cancelled — stay out.`);
    } else {
      const r = race.callBox(car, car.boxCompound || 'M');
      if (!r) return;
      localLog(r.late ? `Too late for pit entry — ${car.code} will box at the end of next lap.` : `BOX, BOX — ${car.code} pits this lap for ${TYRES[car.boxCall.compound].name}s.`);
    }
    updateUi();
  }
  function localLog(text) {
    const race = state.race;
    race.log.push({ t: race.clock, lap: race.leaderLap, kind: 'radio', text, team: true, important: true });
  }

  function updateUi(standings) {
    const race = state.race;
    if (!race) return;
    standings = standings || race.standings();
    const L = race.L;

    // race bar
    const leader = standings[0];
    $('#lap-now').textContent = Math.min(L, (leader ? leader.laps : 0) + 1);
    const flag = $('#flag');
    let ft = 'GREEN', fc = '';
    if (race.flagTime != null) { ft = 'CHEQUERED FLAG'; fc = 'chq'; }
    else if (race.sc) { ft = race.sc.type === 'SC' ? 'SAFETY CAR' : 'VIRTUAL SAFETY CAR'; fc = race.sc.type.toLowerCase(); }
    else if (race.raining) { ft = race.raining > 0.7 ? 'HEAVY RAIN' : 'RAIN'; fc = 'rain'; }
    flag.textContent = ft;
    flag.className = 'flag ' + fc;
    const wetPct = Math.round(race.wet * 100);
    const wetTxt = wetPct < 5 ? 'Dry track' : wetPct < 20 ? `Damp (${wetPct}%)` : wetPct < 85 ? `Wet (${wetPct}%) — Inters` : `Soaked (${wetPct}%) — Full Wets`;
    const t = team();
    $('#cond').textContent = `${race.track.name} · ${race.raceTemp}°C · ${wetTxt} · Pit loss ~${race.pitLossFor({ team: t }, race.sc && race.sc.type).toFixed(0)}s${race.sc ? ' (reduced!)' : ''}`;

    // timing tower
    const rows = standings.map((r) => {
      const c = r.car;
      const p = c.dnf ? null : view.carPos(race, c);
      const inPit = p && p.pit;
      const chg = c.grid - r.pos;
      const g = c.dnf ? '' : state.gapMode === 'int' ? r.int : r.gap;
      return `<tr class="${c.isPlayer ? 'me' : ''} ${c.dnf ? 'out' : ''}">
        <td class="pos">${r.pos}</td><td class="bar"><i style="background:${c.team.color}"></i></td>
        <td>${c.code}</td>
        <td class="chg ${chg > 0 ? 'up' : chg < 0 ? 'down' : ''}">${race.leaderLap > 0 && chg ? (chg > 0 ? '▲' : '▼') + Math.abs(chg) : ''}</td>
        <td class="gap">${c.dnf ? '<span class="tag out">OUT</span>' : inPit ? '<span class="tag">PIT</span>' : esc(g)}</td>
        <td class="tyre">${chip(c.compound)}</td><td class="age">${c.age}</td>
        <td class="stops">${c.pits.length}</td></tr>`;
    });
    $('#tower').innerHTML = rows.join('');

    // radar
    const fc2 = race.forecast();
    $('#radar').innerHTML = fc2.map((f) => `<div class="cell"><div class="col"><i class="${f.heavy ? 'heavy' : ''}" style="height:${Math.round(f.p * 100)}%"></i></div>L${f.lap}<br>${Math.round(f.p * 100)}%</div>`).join('');
    $('#wet-fill').style.width = `${Math.max(2, wetPct)}%`;
    $('#wet-label').textContent = `${race.raining ? (race.raining > 0.7 ? 'Heavy rain · ' : 'Raining · ') : ''}Track wetness ${wetPct}%`;

    // log
    const ul = $('#log');
    const fresh = race.log.filter((e) => !logSeen.has(e) && e.t <= race.clock).sort((a, b) => a.t - b.t);
    for (const e of fresh) {
      logSeen.add(e);
      const li = document.createElement('li');
      const mine = e.team || e.car != null && race.cars[e.car].isPlayer;
      const cls = mine ? 'team' : e.kind === 'rc' || e.kind === 'weather' ? e.kind : 'other dimmed';
      li.className = cls + (e.kind === 'radio' ? ' radio' : '');
      li.innerHTML = `<span class="l">L${e.lap}</span><span>${esc(e.text)}</span>`;
      if (state.teamLogOnly && cls.includes('other')) li.hidden = true;
      ul.prepend(li);
    }
    while (ul.children.length > 150) ul.lastChild.remove();

    // driver cards
    for (const { car, el, refs } of cards) updateCard(car, el, refs, standings);
  }

  function updateCard(car, el, refs, standings) {
    const race = state.race, L = race.L;
    const idx = standings.findIndex((r) => r.car === car);
    const row = standings[idx];
    const out = !!(car.dnf || car.dnfPending && race.clock >= car.dnfPending.time);
    const finished = car.finished || race.done;
    el.classList.toggle('out', out);
    refs.pos.textContent = out ? 'OUT' : 'P' + row.pos;

    const p = out ? null : view.carPos(race, car);
    let st = '', sc = '';
    if (out) { st = 'RETIRED'; sc = 'out'; }
    else if (car.finished) { st = 'FINISHED'; sc = 'pit'; }
    else if (p && p.pit) { st = 'IN PIT'; sc = 'pit'; }
    else if (car.boxCall) { st = `BOX L${car.boxCall.forLap - 1}`; sc = 'box'; }
    refs.status.textContent = st;
    refs.status.className = 'dstatus ' + sc;

    const T = TYRES[car.compound];
    refs.chip.innerHTML = chip(car.compound);
    refs.tname.textContent = T.name;
    const w = Math.round(car.wear);
    refs.wear.textContent = w + '%';
    refs.wf.style.width = Math.min(100, car.wear) + '%';
    refs.wf.style.background = car.wear < 45 ? 'var(--good)' : car.wear < CLIFF ? 'var(--flag-yellow)' : 'var(--bad)';
    refs.age.textContent = `${car.age} lap${car.age === 1 ? '' : 's'} old`;
    const rate = car.wearRate || 0;
    refs.life.textContent = !rate ? '' : car.wear >= CLIFF ? 'PAST THE CLIFF' : `~${Math.max(0, Math.floor((CLIFF - car.wear) / rate))} laps to cliff`;

    const lastK = row ? row.laps : 0;
    refs.last.textContent = lapStr(car.lapTime[lastK]);
    refs.best.textContent = lapStr(car.best);
    const remain = L - car.lapsDone;
    const margin = car.fuel - remain * race.track.fuelPerLap;
    refs.fuel.textContent = `${margin >= 0 ? '+' : ''}${margin.toFixed(1)}kg`;
    refs.fuel.className = 'v ' + (margin < 0 ? 'down' : '');
    const ahead = standings[idx - 1], behind = standings[idx + 1];
    refs.ahead.textContent = ahead && !out ? `${ahead.car.code} ${row.int}` : '—';
    refs.behind.textContent = behind && !behind.out && !out ? `${behind.car.code} ${behind.int}` : '—';
    refs.stops.textContent = car.pits.length;

    for (const b of $$('[data-mode]', el)) {
      b.classList.toggle('on', b.dataset.mode === car.mode);
      b.disabled = out || finished;
    }
    const warns = [];
    if (!race.ruleOk(car) && !out) warns.push('⚠ Must still use a second dry compound (or Inters/Wets).');
    if (margin < -0.1 && !out && !finished) warns.push(`⚠ ${(-margin).toFixed(1)}kg short on fuel — use Lift & coast.`);
    refs.warn.innerHTML = warns.map(esc).join('<br>');

    const eng = race.engineerCall(car);
    if (!car.userPicked && eng) {
      const sug = eng.now || eng.next;
      if (sug) car.boxCompound = sug;
    }
    if (!car.boxCompound) car.boxCompound = car.compound === 'H' ? 'M' : 'H';
    for (const b of $$('[data-c]', el)) {
      b.classList.toggle('on', b.dataset.c === car.boxCompound);
      b.disabled = out || finished;
    }
    const canBox = !out && !finished && car.lapsDone < L && !(p && p.pit);
    refs.box.disabled = !canBox;
    refs.box.classList.toggle('armed', !!car.boxCall);
    refs.box.textContent = car.boxCall ? `BOXING END OF LAP ${car.boxCall.forLap - 1} — CANCEL` : `BOX THIS LAP → ${SHORT[car.boxCompound].toUpperCase()}`;

    const rj = canBox ? race.pitRejoin(car) : null;
    refs.rejoin.innerHTML = rj ? `If you box now: rejoin <b>P${rj.pos}</b>${rj.ahead ? ` · ${rj.ahead.gap.toFixed(1)}s behind ${rj.ahead.code}` : ''}${rj.behind ? ` · ${rj.behind.gap.toFixed(1)}s ahead of ${rj.behind.code}` : ''} <span class="muted">(loss ~${rj.loss.toFixed(0)}s)</span>` : '';

    refs.engtxt.textContent = out ? `${car.dnf ? car.dnf.reason : 'retired'}. Focus on the other car.` : finished ? 'Chequered flag. Great job, team.' : eng ? eng.text : '';
    refs.eng.classList.toggle('urgent', !!(eng && (eng.urgent || eng.now)) && !out && !finished);

    refs.stints.innerHTML = 'Stints: ' + car.stints.map((s) => `${chip(s.c)}<span>${((s.end != null ? s.end : car.lapsDone) - s.start + 1)}</span>`).join('<span class="arr">›</span>') +
      (car.plan ? ` &nbsp;· Plan A: ${seqHtml(car.plan.seq)} ${car.plan.pits.map((x) => 'L' + x).join('/')}` : '');
  }

  // -------------------------------------------------------------- results
  function showResults() {
    const race = state.race;
    if (!race.results) race.classify();
    cancelAnimationFrame(rafId);
    show('screen-results');
    const t = team(), tr = race.track;
    $('#res-place').textContent = `${tr.name} · ${t.name}`;
    const res = race.results;
    const mine = res.filter((r) => r.car.isPlayer);
    const pts = mine.reduce((a, r) => a + r.points, 0);
    const [ea, eb] = expected(t);
    const posTxt = (r) => (r.pos ? 'P' + r.pos : r.status);
    const avgFinish = mine.reduce((a, r) => a + (r.pos || 21), 0) / mine.length;
    const delta = (ea + eb) / 2 - avgFinish;
    const grade = delta >= 3 ? ['Masterclass', 'var(--good)'] : delta >= 1 ? ['Strong strategy', 'var(--good)'] : delta > -1 ? ['Solid — on target', 'var(--text)'] : delta > -3 ? ['Below target', 'var(--flag-yellow)'] : ['Tough day on the pit wall', 'var(--bad)'];
    const key = `best.${tr.id}.${t.id}`;
    const prev = store.get(key, null);
    const isBest = prev == null || pts > prev;
    if (isBest) store.set(key, pts);
    $('#res-title').textContent = `${mine.map(posTxt).join(' & ')} — ${pts} point${pts === 1 ? '' : 's'}`;
    const winner = res[0].car;
    $('#verdict').innerHTML = `
      <div><div class="k muted small">Verdict</div><div class="grade" style="color:${grade[1]}">${grade[0]}</div>
        <div class="muted small">Target for ${esc(t.name)}: P${ea}–P${eb}</div></div>
      ${mine.map((r) => `<div><div class="muted small">${esc(r.car.driver.name)}</div><div class="big">${posTxt(r)}</div>
        <div class="muted small">from P${r.car.grid} · ${r.car.pits.length} stop${r.car.pits.length === 1 ? '' : 's'} · ${seqHtml(r.car.stints.map((s) => s.c))}</div></div>`).join('')}
      <div><div class="muted small">Team points</div><div class="big">${pts}</div><div class="muted small">${isBest ? 'New personal best here!' : `Best here: ${prev} pts`}</div></div>
      <div><div class="muted small">Winner</div><div class="grade">${esc(winner.driver.name)}</div><div class="muted small">${esc(winner.team.name)} · ${seqHtml(winner.stints.map((s) => s.c))}</div>
        <div class="muted small">Fastest lap: ${race.fastest.car ? `${race.fastest.car.code} ${fmtTime(race.fastest.time)}` : '—'}</div></div>`;

    $('#results-table').innerHTML = res.map((r) => `<tr class="${r.car.isPlayer ? 'me' : ''}">
      <td class="num">${r.pos || '—'}</td><td><span class="dot" style="background:${r.car.team.color}"></span></td>
      <td><span class="code">${r.car.code}</span> <span class="muted small team-name">${esc(r.car.team.name)}</span></td>
      <td class="num muted">P${r.car.grid}</td><td class="num">${esc(r.gap)}</td><td class="num">${r.points || ''}</td></tr>`).join('');

    const L = race.L;
    $('#strat-chart').innerHTML = res.map((r) => `<div class="srow ${r.car.isPlayer ? 'me' : ''}"><span>${r.car.code}</span><div class="sbar">` +
      r.car.stints.map((s) => {
        const end = s.end != null ? s.end : L;
        return `<span style="width:${((end - s.start + 1) / L) * 100}%;background:${TYRES[s.c].color}" title="${TYRES[s.c].name}: laps ${s.start}–${end}"></span>`;
      }).join('') + '</div></div>').join('');
    $('#pos-chart').innerHTML = posChart(race);
  }

  function posChart(race) {
    const L = race.L, W = 640, H = 300, pl = 30, pr = 10, pt = 10, pb = 24;
    const x = (k) => pl + (k / L) * (W - pl - pr);
    const y = (p) => pt + ((p - 1) / 19) * (H - pt - pb);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Position by lap">`;
    for (const h of race.scHistory) {
      const a = h.start, b = h.end != null ? h.end : L;
      s += `<rect x="${x(a)}" y="${pt}" width="${Math.max(2, x(b) - x(a))}" height="${H - pt - pb}" fill="${h.type === 'SC' ? 'rgba(255,204,0,.16)' : 'rgba(255,204,0,.08)'}"/>`;
    }
    for (let p = 1; p <= 20; p += (p === 1 ? 4 : 5)) s += `<text x="${pl - 6}" y="${y(p) + 4}" text-anchor="end" font-size="10" fill="#8b93a7">P${p}</text>`;
    for (let k = 0; k <= L; k += 10) s += `<text x="${x(k)}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#8b93a7">${k ? 'L' + k : 'Grid'}</text>`;
    const cars = race.cars.slice().sort((a, b) => a.isPlayer - b.isPlayer);
    for (const c of cars) {
      const hist = race.posHistory[c.id];
      const pts = [];
      for (let k = 0; k < hist.length; k++) if (hist[k]) pts.push(`${x(k).toFixed(1)},${y(hist[k]).toFixed(1)}`);
      s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${c.team.color}" stroke-width="${c.isPlayer ? 3 : 1.2}" opacity="${c.isPlayer ? 1 : 0.28}" stroke-linejoin="round"/>`;
      if (c.isPlayer) {
        for (const p of c.pits) {
          const k = p.lap + 1;
          if (hist[k]) s += `<circle cx="${x(k)}" cy="${y(hist[k])}" r="4.5" fill="${TYRES[p.to].color}" stroke="#111" stroke-width="1.5"><title>${c.code} pit L${p.lap}: ${TYRES[p.to].name}</title></circle>`;
        }
        const lastK = hist.length - 1;
        s += `<text x="${Math.min(x(lastK) + 4, W - 30)}" y="${y(hist[lastK] || 20) - 5}" font-size="11" font-weight="700" fill="#fff">${c.code}</text>`;
      }
    }
    return s + '</svg>';
  }

  $('#again').addEventListener('click', () => openBriefing());
  $('#new-race').addEventListener('click', () => { renderSetup(); show('screen-setup'); });
  $('#help-btn').addEventListener('click', () => {
    const d = $('#help');
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    if (state.race && !$('#screen-race').hidden) setPaused(true);
  });

  renderSetup();
  if (!store.get('seenHelp', false)) {
    store.set('seenHelp', true);
    const d = $('#help');
    if (typeof d.showModal === 'function') d.showModal();
  }
})();

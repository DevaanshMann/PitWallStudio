// Pit Wall — broadcast presentation logic: roster display data, tower arrows, event pop-up detection
// and the pop-up queue. Pure functions, no page access, no random numbers.
// Built from: tasks/in-progress/23-developer-build-weekend.md,
//   output/game-designer/design-doc-v8.md §3.6a + Appendix C M1 (12-car roster, codes, colours),
//   §3.7 (arrows), §3.8 (pop-ups E1–E4, merging, queue, battle repeat rule), §3.8a (E1c, E1d, E5, E6,
//   merging, green-only battles), output/race-engineer/track-mapping-v2.md (derived signals).
(function (root) {
  'use strict';

  const node = typeof module === 'object' && module.exports;
  const Sim = node ? require('./sim.js') : root.PitWallSim;
  const Mapping = node ? require('./mapping.js') : root.PitWallMapping;

  // §3.6a roster, indexed by model slot (Appendix C M1).
  const TEAM_INFO = {
    halcyon: { name: 'Halcyon Racing', short: 'Halcyon', colour: '#8B5CF6' },
    vireo: { name: 'Vireo Motorsport', short: 'Vireo', colour: '#E0B12E' },
    kestrel: { name: 'Kestrel GP', short: 'Kestrel', colour: '#8A9A2B' },
    ardent: { name: 'Ardent Racing', short: 'Ardent', colour: '#D46BD8' },
    corvid: { name: 'Corvid Engineering', short: 'Corvid', colour: '#A8774E' },
    talon: { name: 'Talon Works', short: 'Talon', colour: '#E3D5B8' },
  };
  const DRIVERS = [
    ['LIN', 8, 'Kai', 'Lindqvist', 'B'],
    ['OKA', 3, 'Lena', 'Okafor', 'A'],
    ['DEL', 11, 'Marco', 'Delacroix', 'A'],
    ['HOL', 22, 'Rafe', 'Hollander', 'A'],
    ['BRA', 5, 'Sami', 'Brandt', 'A'],
    ['VAR', 7, 'Theo', 'Varga', 'A'],
    ['BAT', 12, 'Aurelio', 'Batista', 'B'],
    ['SAA', 15, 'Henrik', 'Saarela', 'B'],
    ['RAM', 19, 'Priya', 'Raman', 'B'],
    ['FEN', 21, 'Dario', 'Fenoglio', 'B'],
    ['MOR', 18, 'Ines', 'Moreau', 'A'],
    ['KER', 26, 'Ayla', 'Kerrigan', 'B'],
  ];
  const ROSTER = DRIVERS.map(([code, number, first, last, car], slot) => {
    const teamId = Sim.TEAM_ID_BY_SLOT[slot];
    const t = TEAM_INFO[teamId];
    return { slot, code, number, first, last, car, teamId, team: t.name, short: t.short, colour: t.colour };
  });
  const PLAYER_SLOT = 5;
  const TEAMMATE_SLOT = 0;

  // §3.7 / §3.8 / §3.8a display rules (not physics).
  const ARROW_BOUNDARIES = 3;
  const BATTLE_THRESHOLD_S = 1.0;
  const BATTLE_REPEAT_BOUNDARIES = 5;
  const BATTLE_CLEAR_STREAK = 3;
  const FASTEST_LAP_FIRST_POPUP_LAP = 3;
  const QUEUE_MAX_WAITING = 3;
  const MERGE_LIST_MAX = 3;
  const SLIDE_IN_MS = 250;
  const SLIDE_OUT_MS = 200;
  const FAST_DURATION_FACTOR = 0.8;
  const POPUP = {
    E1a: { priority: 1, duration: 4.0 },
    E1b: { priority: 1, duration: 3.0 },
    E1c: { priority: 1, duration: 4.0 },
    E1d: { priority: 1, duration: 3.0 },
    E2player: { priority: 2, duration: 3.0 },
    E2rival: { priority: 3, duration: 3.0 },
    E3player: { priority: 4, duration: 2.5 },
    E3: { priority: 6, duration: 2.5 },
    E4: { priority: 5, duration: 2.5 },
    E5: { duration: 3.0 },
    E6: { duration: 3.0 },
  };
  const PUNCTURE_ACCENT = '#FF9F5A';

  const pairKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const label = (c) => c[0].toUpperCase() + c.slice(1);
  const lapClock = (s) => {
    const m = Math.floor(s / 60);
    return `${m}:${(s - m * 60).toFixed(3).padStart(6, '0')}`;
  };
  const flagOf = (race, lap) => Sim.flagForLap(race, lap);
  const reasonOf = (events, slot) => (events.some((e) => e.type === 'puncture' && e.slot === slot && e.puncture_dnf)
    ? 'puncture damage' : 'mechanical');

  // Lists up to 3 codes, then `+n` (the rival pit-stop merge rule).
  function mergedList(parts) {
    const listed = parts.slice(0, MERGE_LIST_MAX).join(' · ');
    return listed + (parts.length > MERGE_LIST_MAX ? ` +${parts.length - MERGE_LIST_MAX}` : '');
  }

  function createState(race) {
    return {
      prevOrder: race.grid_order.slice(),
      arrows: {}, // slot -> { dir: 'up'|'down', k, setAt }
      battles: {}, // pairKey -> { shownAt, aheadAtShown, streak, maxStreak, swapped }
      fastest: null, // { fastestLap_s, fastestSlot }
    };
  }

  // §3.7 arrows: running order after lap N against the order after lap N-1 (grid after lap 1). Retired cars
  // get no arrow (§3.7a).
  function updateArrows(bs, race) {
    const N = race.lap;
    const prev = bs.prevOrder.filter((s) => race.cars[s].is_active);
    race.active_order.forEach((slot, i) => {
      const before = prev.indexOf(slot);
      if (before !== i) bs.arrows[slot] = { dir: i < before ? 'up' : 'down', k: Math.abs(before - i), setAt: N };
    });
    for (const car of race.cars) if (!car.is_active) delete bs.arrows[car.slot];
    bs.prevOrder = race.active_order.slice();
  }

  function visibleArrow(bs, slot, boundary) {
    const a = bs.arrows[slot];
    return a && boundary < a.setAt + ARROW_BOUNDARIES ? a : null;
  }

  // Battle repeat state (§3.8): update every tracked pair at each boundary.
  function updateBattlePairs(bs, race) {
    for (const key of Object.keys(bs.battles)) {
      const b = bs.battles[key];
      const [x, y] = key.split('-').map(Number);
      const ahead = race.cars[x].cum_s <= race.cars[y].cum_s ? x : y;
      if (ahead !== b.aheadAtShown) b.swapped = true;
      const diff = Math.abs(race.cars[x].cum_s - race.cars[y].cum_s);
      b.streak = diff > BATTLE_THRESHOLD_S ? b.streak + 1 : 0;
      b.maxStreak = Math.max(b.maxStreak, b.streak);
    }
  }

  function battleAllowed(bs, key, boundary) {
    const b = bs.battles[key];
    if (!b) return true;
    return boundary - b.shownAt >= BATTLE_REPEAT_BOUNDARIES && (b.maxStreak >= BATTLE_CLEAR_STREAK || b.swapped);
  }

  // Called by the UI when a battle pop-up actually appears.
  function markBattleShown(bs, race, item, boundary) {
    const [a, b] = item.pair;
    bs.battles[pairKey(a, b)] = {
      shownAt: boundary,
      aheadAtShown: race.cars[a].cum_s <= race.cars[b].cum_s ? a : b,
      streak: 0,
      maxStreak: 0,
      swapped: false,
    };
  }

  function lossText(race, slot, lap) {
    const s = race.cars[slot].stop_log.find((x) => x.lap === lap);
    return `${s.loss.toFixed(1)} s${s.flag === 'GREEN' ? '' : ` (${s.flag})`}`;
  }

  // Pop-up items for boundary N = race.lap (after the model step), from the step's events.
  function boundaryPopups(bs, race, params, events) {
    const N = race.lap;
    const items = [];
    const make = (kind, extra) => Object.assign({ kind, boundary: N, priority: POPUP[kind].priority, duration: POPUP[kind].duration }, extra);
    const coming = N + 1;
    const live = !race.finished;

    // E1a–E1d (flag pop-ups for the coming lap).
    if (events.some((e) => e.type === 'sc_deploy')) {
      items.push(make('E1a', { family: 'E1', style: 'sc', line1: 'SAFETY CAR DEPLOYED', line2: `Pit loss ${params.sc_pit_loss_s} s this lap` }));
    }
    if (live && race.sc_end_lap === coming && flagOf(race, coming) === 'SC') {
      items.push(make('E1b', { family: 'E1', style: 'sc', line1: 'SAFETY CAR IN THIS LAP', line2: 'Last chance for a cheap stop' }));
    }
    if (events.some((e) => e.type === 'vsc_deploy')) {
      items.push(make('E1c', { family: 'E1', style: 'vsc', line1: 'VIRTUAL SAFETY CAR', line2: `Pit loss ${params.vsc_pit_loss_s} s this lap · gaps frozen` }));
    }
    if (live && race.vsc_end_lap === coming && flagOf(race, coming) === 'VSC' && race.vsc_start_lap !== coming) {
      items.push(make('E1d', { family: 'E1', style: 'vsc', line1: 'VSC ENDING', line2: 'Last chance for a cheaper stop' }));
    }

    // E2 pit stops: the player's own; rivals merged.
    const pits = events.filter((e) => e.type === 'pit_stop');
    for (const e of pits.filter((x) => x.slot === PLAYER_SLOT)) {
      const r = ROSTER[PLAYER_SLOT];
      items.push(make('E2player', { family: 'E2', accent: [r.colour], line1: `PIT STOP · ${r.code}`,
        line2: `${label(e.old_compound)} → ${label(e.new_compound)} · ${lossText(race, e.slot, e.lap)}` }));
    }
    const rivals = pits.filter((x) => x.slot !== PLAYER_SLOT);
    if (rivals.length) {
      const first = ROSTER[rivals[0].slot];
      items.push(rivals.length === 1
        ? make('E2rival', { family: 'E2', accent: [first.colour], line1: `PIT STOP · ${first.code}`,
          line2: `${label(rivals[0].old_compound)} → ${label(rivals[0].new_compound)} · ${lossText(race, rivals[0].slot, rivals[0].lap)}` })
        : make('E2rival', { family: 'E2', accent: [first.colour], line1: 'PIT STOPS',
          line2: mergedList(rivals.map((e) => `${ROSTER[e.slot].code} ${lossText(race, e.slot, e.lap)}`)) }));
    }

    // E5 retirements (not the player: overlay), merged.
    const dnfs = race.cars.filter((c) => c.dnf_lap === N && c.slot !== PLAYER_SLOT).map((c) => c.slot);
    if (dnfs.length) {
      const r = ROSTER[dnfs[0]];
      const priority = dnfs.includes(TEAMMATE_SLOT) ? 2 : 3;
      items.push(dnfs.length === 1
        ? make('E5', { family: 'E5', priority, accent: [r.colour], line1: `RETIRED · ${r.code}`, line2: `${r.last} — ${reasonOf(events, r.slot)}` })
        : make('E5', { family: 'E5', priority, accent: [r.colour], line1: 'RETIRED', line2: mergedList(dnfs.map((s) => ROSTER[s].code)) }));
    }

    // E6 punctures, merged.
    const punctures = events.filter((e) => e.type === 'puncture');
    if (punctures.length) {
      const e0 = punctures[0];
      const priority = punctures.some((e) => e.slot === PLAYER_SLOT) ? 2 : 3;
      items.push(punctures.length === 1
        ? make('E6', { family: 'E6', priority, accent: [PUNCTURE_ACCENT], line1: `PUNCTURE · ${ROSTER[e0.slot].code}`,
          line2: `${label(e0.old_compound)} · ${e0.puncture_dnf ? 'out' : 'pitting'}` })
        : make('E6', { family: 'E6', priority, accent: [PUNCTURE_ACCENT], line1: 'PUNCTURE',
          line2: mergedList(punctures.map((e) => ROSTER[e.slot].code)) }));
    }

    // E3 battle: green flag on the lap just run and the coming lap (not SC, not VSC), no stop on either car.
    updateBattlePairs(bs, race);
    if (live && flagOf(race, N) === 'GREEN' && flagOf(race, coming) === 'GREEN') {
      const order = race.active_order;
      const candidates = [];
      for (let k = 1; k < order.length; k++) {
        const ahead = order[k - 1];
        const behind = order[k];
        const interval = Mapping.intervalS(race, behind);
        if (interval <= BATTLE_THRESHOLD_S && !race.cars[ahead].pit_this_lap && !race.cars[behind].pit_this_lap &&
            battleAllowed(bs, pairKey(ahead, behind), N)) {
          candidates.push({ k, ahead, behind, interval });
        }
      }
      const pick = candidates.find((c) => c.ahead === PLAYER_SLOT || c.behind === PLAYER_SLOT) || candidates[0];
      if (pick) {
        const involvesPlayer = pick.ahead === PLAYER_SLOT || pick.behind === PLAYER_SLOT;
        items.push(make(involvesPlayer ? 'E3player' : 'E3', { family: 'E3', pair: [pick.ahead, pick.behind],
          accent: [ROSTER[pick.ahead].colour, ROSTER[pick.behind].colour], line1: `BATTLE FOR P${pick.k}`,
          line2: `${ROSTER[pick.ahead].code} vs ${ROSTER[pick.behind].code} · ${pick.interval.toFixed(1)} s` }));
      }
    }

    // E4 fastest lap: strictly faster record; laps 1–2 tracked without a pop-up.
    const f = Mapping.fastestLap(race);
    if (f && (bs.fastest === null || f.fastestLap_s < bs.fastest.fastestLap_s)) {
      bs.fastest = f;
      if (N >= FASTEST_LAP_FIRST_POPUP_LAP && live) {
        items.push(make('E4', { family: 'E4', accent: ['#F1F4F8'], slot: f.fastestSlot, time: f.fastestLap_s, lap: f.lap,
          line1: `FASTEST LAP · ${ROSTER[f.fastestSlot].code}`, line2: lapClock(f.fastestLap_s) }));
      }
    }
    return items;
  }

  // ---------- Pop-up queue (§3.8 rules 4–7) ----------
  function createQueue() {
    return { waiting: [], current: null, seq: 0 };
  }

  function sortWaiting(q) {
    q.waiting.sort((a, b) => a.priority - b.priority || a.seq - b.seq);
  }

  // Rule 5: at each new boundary, waiting E3/E4 from earlier boundaries are dropped.
  function newBoundary(q, boundary) {
    q.waiting = q.waiting.filter((it) => !((it.family === 'E3' || it.family === 'E4') && it.boundary < boundary));
  }

  function enqueue(q, item) {
    item.seq = q.seq++;
    if (item.family === 'E1') q.waiting = q.waiting.filter((it) => it.family !== 'E1'); // rule 7
    q.waiting.push(item);
    sortWaiting(q);
    while (q.waiting.length > QUEUE_MAX_WAITING) {
      // Rule 4: drop the lowest-priority waiting item; on a tie, the oldest.
      let drop = 0;
      q.waiting.forEach((it, i) => {
        const d = q.waiting[drop];
        if (it.priority > d.priority || (it.priority === d.priority && it.seq < d.seq)) drop = i;
      });
      q.waiting.splice(drop, 1);
    }
    // Rule 6: an E1 pre-empts a lower-priority pop-up that is showing.
    if (item.family === 'E1' && q.current && q.current.item.priority > item.priority && q.current.phase !== 'out') {
      q.current.phase = 'out';
      q.current.elapsed = 0;
    }
  }

  // Advances the slot by dtMs of real (unpaused) time. Returns the item that just started showing, if any.
  function advance(q, dtMs, fast, reduced) {
    const inMs = reduced ? 0 : SLIDE_IN_MS;
    const outMs = reduced ? 0 : SLIDE_OUT_MS;
    let started = null;
    if (!q.current && q.waiting.length) {
      q.current = { item: q.waiting.shift(), phase: 'in', elapsed: 0 };
      started = q.current.item;
    }
    const c = q.current;
    if (!c) return started;
    c.elapsed += dtMs;
    if (c.phase === 'in' && c.elapsed >= inMs) { c.phase = 'show'; c.elapsed = 0; }
    if (c.phase === 'show' && c.elapsed * (fast ? 1 / FAST_DURATION_FACTOR : 1) >= c.item.duration * 1000) { c.phase = 'out'; c.elapsed = 0; }
    if (c.phase === 'out' && c.elapsed >= outMs) q.current = null;
    return started;
  }

  function clearQueue(q) {
    q.waiting = [];
    q.current = null;
  }

  const api = {
    ROSTER, TEAM_INFO, PLAYER_SLOT, TEAMMATE_SLOT, SLIDE_IN_MS, SLIDE_OUT_MS, BATTLE_THRESHOLD_S, createState, updateArrows,
    visibleArrow, boundaryPopups, markBattleShown, createQueue, newBoundary, enqueue, advance, clearQueue, pairKey, reasonOf,
  };
  if (node) module.exports = api;
  else root.PitWallBroadcast = api;
})(globalThis);

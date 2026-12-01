// Pit Wall — broadcast presentation logic: team display data, tower arrows, event pop-up detection
// and the pop-up queue. Pure functions, no page access, no random numbers.
// Built from: tasks/in-progress/16-developer-build-broadcast.md,
//   output/game-designer/design-doc-v4.md §3.6 (codes, colours), §3.7 (arrows), §3.8 (pop-ups E1–E4,
//   merging, queue, battle repeat rule), output/race-engineer/track-mapping.md (derived signals).
(function (root) {
  'use strict';

  const node = typeof module === 'object' && module.exports;
  const Sim = node ? require('./sim.js') : root.PitWallSim;
  const Mapping = node ? require('./mapping.js') : root.PitWallMapping;

  // §3.6 team display (fictional), indexed by sim slot.
  const TEAMS = [
    { code: 'VAR', colour: '#8B5CF6' },
    { code: 'OKA', colour: '#E0B12E' },
    { code: 'DEL', colour: '#8A9A2B' },
    { code: 'HOL', colour: '#D46BD8' },
    { code: 'BRA', colour: '#A8774E' },
    { code: 'MOR', colour: '#E3D5B8' },
  ];

  // §3.7 / §3.8 display rules (not physics).
  const ARROW_BOUNDARIES = 3;
  const BATTLE_THRESHOLD_S = 1.0;
  const BATTLE_REPEAT_BOUNDARIES = 5;
  const BATTLE_CLEAR_STREAK = 3;
  const FASTEST_LAP_FIRST_POPUP_LAP = 3;
  const QUEUE_MAX_WAITING = 3;
  const RIVAL_PIT_LIST_MAX = 3;
  const SLIDE_IN_MS = 250;
  const SLIDE_OUT_MS = 200;
  const FAST_DURATION_FACTOR = 0.8;
  const POPUP = {
    E1a: { priority: 1, duration: 4.0 },
    E1b: { priority: 1, duration: 3.0 },
    E2player: { priority: 2, duration: 3.0 },
    E2rival: { priority: 3, duration: 3.0 },
    E3player: { priority: 4, duration: 2.5 },
    E3: { priority: 6, duration: 2.5 },
    E4: { priority: 5, duration: 2.5 },
  };

  const pairKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const label = (c) => c[0].toUpperCase() + c.slice(1);
  const lapClock = (s) => {
    const m = Math.floor(s / 60);
    return `${m}:${(s - m * 60).toFixed(3).padStart(6, '0')}`;
  };

  function createState(race) {
    return {
      prevOrder: race.gridOrder.slice(),
      arrows: {}, // slot -> { dir: 'up'|'down', k, setAt }
      battles: {}, // pairKey -> { shownAt, aheadAtShown, streak, maxStreak, swapped }
      fastest: null, // { fastestLap_s, fastestSlot }
    };
  }

  // §3.7 arrows: compare order after lap N with the order after lap N-1 (grid after lap 1).
  function updateArrows(bs, race) {
    const N = race.lap;
    race.order.forEach((slot, i) => {
      const before = bs.prevOrder.indexOf(slot);
      if (before !== i) bs.arrows[slot] = { dir: i < before ? 'up' : 'down', k: Math.abs(before - i), setAt: N };
    });
    bs.prevOrder = race.order.slice();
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
      const ahead = race.cars[x].cum <= race.cars[y].cum ? x : y;
      if (ahead !== b.aheadAtShown) b.swapped = true;
      const diff = Math.abs(race.cars[x].cum - race.cars[y].cum);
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
      aheadAtShown: race.cars[a].cum <= race.cars[b].cum ? a : b,
      streak: 0,
      maxStreak: 0,
      swapped: false,
    };
  }

  // Pop-up items for boundary N = race.lap (after the sim step). `scEvent` is the sim's 'sc' event.
  function boundaryPopups(bs, race, events) {
    const p = race.params;
    const N = race.lap;
    const items = [];
    const make = (kind, extra) => Object.assign({ kind, boundary: N, priority: POPUP[kind].priority, duration: POPUP[kind].duration }, extra);

    if (events.some((e) => e.type === 'sc')) {
      items.push(make('E1a', { family: 'E1', amber: true, line1: 'SAFETY CAR DEPLOYED', line2: `Pit loss ${p.sc_pit_loss_s} s this lap` }));
    }
    if (!race.finished && Mapping.scInThisLap(race, N + 1)) {
      items.push(make('E1b', { family: 'E1', amber: true, line1: 'SAFETY CAR IN THIS LAP', line2: 'Last chance for a cheap stop' }));
    }

    const pits = events.filter((e) => e.type === 'pit');
    const lossText = (e) => {
      const sc = race.cars[e.slot].scPitLaps.includes(e.lap);
      return `${(sc ? p.sc_pit_loss_s : p.pit_loss_s).toFixed(1)} s${sc ? ' (SC)' : ''}`;
    };
    for (const e of pits.filter((x) => x.slot === 0)) {
      items.push(make('E2player', { family: 'E2', accent: [TEAMS[0].colour], line1: `PIT STOP · ${TEAMS[0].code}`,
        line2: `${label(e.from)} → ${label(e.to)} · ${lossText(e)}` }));
    }
    const rivals = pits.filter((x) => x.slot !== 0);
    if (rivals.length) {
      const listed = rivals.slice(0, RIVAL_PIT_LIST_MAX).map((e) => `${TEAMS[e.slot].code} ${lossText(e)}`).join(' · ');
      const more = rivals.length > RIVAL_PIT_LIST_MAX ? ` +${rivals.length - RIVAL_PIT_LIST_MAX}` : '';
      items.push(rivals.length === 1
        ? make('E2rival', { family: 'E2', accent: [TEAMS[rivals[0].slot].colour], line1: `PIT STOP · ${TEAMS[rivals[0].slot].code}`,
          line2: `${label(rivals[0].from)} → ${label(rivals[0].to)} · ${lossText(rivals[0])}` })
        : make('E2rival', { family: 'E2', accent: [TEAMS[rivals[0].slot].colour], line1: 'PIT STOPS', line2: listed + more }));
    }

    // E3 battle: green flag (lap just run and the coming lap), no PIT tag on either car.
    updateBattlePairs(bs, race);
    const green = !Sim.isScLap(race, N) && (race.finished || !Sim.isScLap(race, N + 1));
    if (green && !race.finished) {
      const candidates = [];
      for (let k = 1; k < race.order.length; k++) {
        const ahead = race.order[k - 1];
        const behind = race.order[k];
        const interval = Mapping.intervalS(race, behind);
        if (interval <= BATTLE_THRESHOLD_S && !race.cars[ahead].pitThisLap && !race.cars[behind].pitThisLap &&
            battleAllowed(bs, pairKey(ahead, behind), N)) {
          candidates.push({ k, ahead, behind, interval });
        }
      }
      const pick = candidates.find((c) => c.ahead === 0 || c.behind === 0) || candidates[0];
      if (pick) {
        const involvesPlayer = pick.ahead === 0 || pick.behind === 0;
        items.push(make(involvesPlayer ? 'E3player' : 'E3', { family: 'E3', pair: [pick.ahead, pick.behind],
          accent: [TEAMS[pick.ahead].colour, TEAMS[pick.behind].colour], line1: `BATTLE FOR P${pick.k}`,
          line2: `${TEAMS[pick.ahead].code} vs ${TEAMS[pick.behind].code} · ${pick.interval.toFixed(1)} s` }));
      }
    }

    // E4 fastest lap: strictly faster record; laps 1–2 tracked without a pop-up.
    const f = Mapping.fastestLap(race);
    if (f && (bs.fastest === null || f.fastestLap_s < bs.fastest.fastestLap_s)) {
      bs.fastest = f;
      if (N >= FASTEST_LAP_FIRST_POPUP_LAP && !race.finished) {
        items.push(make('E4', { family: 'E4', accent: ['#F1F4F8'], slot: f.fastestSlot, time: f.fastestLap_s,
          line1: `FASTEST LAP · ${TEAMS[f.fastestSlot].code}`, line2: lapClock(f.fastestLap_s) }));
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
    TEAMS, SLIDE_IN_MS, SLIDE_OUT_MS, BATTLE_THRESHOLD_S, createState, updateArrows, visibleArrow,
    boundaryPopups, markBattleShown, createQueue, newBoundary, enqueue, advance, clearQueue, pairKey,
  };
  if (node) module.exports = api;
  else root.PitWallBroadcast = api;
})(globalThis);

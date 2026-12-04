// Pit Wall — pure race simulation (brief #3, 12-car race weekend). No rendering and no page access.
// Built from: tasks/in-progress/23-developer-build-weekend.md,
//   output/race-engineer/model-spec-v8.md (physics, flags, incidents, interface names, test overrides, rulings
//   M-1…M-9, v8 rejoin preview), output/race-engineer/params-v3.json (copied to params.json), worked-example-v6.md,
//   track-mapping-v2.md,
//   output/game-designer/design-doc-v8.md §2 (tick order), §3.6a + Appendix C M1 (roster), §5 (AI rules),
//   §7 (classification RULE, target, points, score).
// Every physics number comes from `params`. DESIGN holds game rules copied from the design doc, not physics.
// Interpretations M-1…M-9 are listed in BUILD_NOTES.md and were ruled on in model-spec-v7 (M-1 corrected wording,
// same draw tape as built; M-2…M-9 confirmed).
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------------------------
  // Seeded generator: MT19937 with CPython's seeding and random(), so seeded values match the
  // Race Engineer's Python scripts (qualifying, planner) exactly. State is plain arrays (cloneable).
  // ---------------------------------------------------------------------------------------------
  function mtInitGenrand(s) {
    const mt = new Array(624);
    mt[0] = s >>> 0;
    for (let i = 1; i < 624; i++) {
      const prev = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = (Math.imul(1812433253, prev) + i) >>> 0;
    }
    return mt;
  }

  // CPython random.seed(int): init_by_array with the absolute value split into 32-bit words.
  function createRng(seed) {
    let n = Math.abs(Math.floor(seed));
    const key = [];
    do { key.push(n % 4294967296 >>> 0); n = Math.floor(n / 4294967296); } while (n > 0);
    const mt = mtInitGenrand(19650218);
    let i = 1; let j = 0;
    for (let k = Math.max(624, key.length); k > 0; k--) {
      const prev = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(prev, 1664525)) + key[j] + j) >>> 0;
      i++; j++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
      if (j >= key.length) j = 0;
    }
    for (let k = 623; k > 0; k--) {
      const prev = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(prev, 1566083941)) - i) >>> 0;
      i++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
    }
    mt[0] = 0x80000000;
    return { mt, idx: 624 };
  }

  function genrand(rng) {
    const mt = rng.mt;
    if (rng.idx >= 624) {
      for (let k = 0; k < 624; k++) {
        const y = (mt[k] & 0x80000000) | (mt[(k + 1) % 624] & 0x7fffffff);
        mt[k] = (mt[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0)) >>> 0;
      }
      rng.idx = 0;
    }
    let y = mt[rng.idx++];
    y ^= y >>> 11;
    y = (y ^ ((y << 7) & 0x9d2c5680)) >>> 0;
    y = (y ^ ((y << 15) & 0xefc60000)) >>> 0;
    y ^= y >>> 18;
    return y >>> 0;
  }

  // CPython random.random(): 53-bit float in [0, 1).
  function rand(rng) {
    const a = genrand(rng) >>> 5;
    const b = genrand(rng) >>> 6;
    return (a * 67108864 + b) / 9007199254740992;
  }

  // CPython random.uniform(a, b).
  function uniform(rng, a, b) {
    return a + (b - a) * rand(rng);
  }

  // ---------------------------------------------------------------------------------------------
  // Field (model-spec-v6 "Field, qualifying, grid"; design §3.6a / Appendix C M1 for the roster).
  // ---------------------------------------------------------------------------------------------
  const TEAM_SLOTS = {
    halcyon: [0, 5], vireo: [1, 6], kestrel: [2, 7], ardent: [3, 8], corvid: [4, 9], talon: [10, 11],
  };
  const TEAM_ID_BY_SLOT = [];
  for (const [team, slots] of Object.entries(TEAM_SLOTS)) for (const s of slots) TEAM_ID_BY_SLOT[s] = team;

  const COMPOUND_LETTER = { soft: 'S', medium: 'M', hard: 'H' };
  const ARROW = '→';

  // model-spec-v6 planner candidates, in spec order (stint lengths are the spec's).
  const STRATEGY_CANDIDATES = [
    { stints: [['soft', 17], ['medium', 16], ['soft', 17]] },
    { stints: [['soft', 15], ['hard', 20], ['soft', 15]] },
    { stints: [['medium', 25], ['hard', 25]] },
    { stints: [['soft', 15], ['medium', 20], ['hard', 15]] },
    { stints: [['medium', 20], ['soft', 15], ['hard', 15]] },
    { stints: [['hard', 25], ['medium', 15], ['soft', 10]] },
  ].map((c) => ({ ...c, strategy_id: c.stints.map(([x]) => COMPOUND_LETTER[x]).join(ARROW) }));

  // ---------------------------------------------------------------------------------------------
  // Design rules (design-doc-v8 §5, §7). Not physics.
  // ---------------------------------------------------------------------------------------------
  const DESIGN = {
    trackLengthKm: 5.032, // Appendix C M4
    // §5 table, attached to slots by Appendix C M1. Slot 5 is the player (no AI entry).
    ai: {
      0: { personality: 'balanced', plan: ['medium', 'hard'], margin: 1 },
      1: { personality: 'aggressive', plan: ['soft', 'medium', 'soft'], margin: 0 },
      2: { personality: 'conservative', plan: ['medium', 'hard'], margin: 2 },
      3: { personality: 'balanced', plan: ['soft', 'hard'], margin: 1 },
      4: { personality: 'opportunist', plan: ['medium', 'hard'], margin: 0 },
      6: { personality: 'conservative', plan: ['hard', 'medium'], margin: 2 },
      7: { personality: 'aggressive', plan: ['soft', 'medium', 'soft'], margin: 0 },
      8: { personality: 'opportunist', plan: ['medium', 'hard'], margin: 0 },
      9: { personality: 'balanced', plan: ['hard', 'medium'], margin: 1 },
      10: { personality: 'reactive', plan: ['soft', 'medium'], margin: 1 },
      11: { personality: 'reactive', plan: ['medium', 'hard'], margin: 1 },
    },
    // §7 difficulty table.
    neutralisationReactors: {
      easy: [],
      normal: ['opportunist', 'reactive'],
      hard: ['aggressive', 'conservative', 'balanced', 'opportunist', 'reactive'],
    },
    undercutCover: { easy: false, normal: true, hard: true },
    cliffWarnLaps: { easy: 3, normal: 2, hard: 0 },
    targetPosition: { easy: 8, normal: 5, hard: 3 },
    // §5 rules 1–3.
    minStopAge: 3,
    minLapsLeftToStop: 2,
    scStopAgeFactor: 0.4,
    vscStopAgeFactor: 0.5,
    neutralisationMinLapsLeft: 5,
    undercutAgeFactor: 0.5,
    // §7 points and score.
    points: [20, 15, 12, 10, 8, 6, 4, 2],
    score: { perCarBeaten: 100, perPositionGained: 50, targetMet: 300, multiplier: { easy: 1.0, normal: 1.5, hard: 2.0 } },
  };

  // ---------------------------------------------------------------------------------------------
  // Pure model queries (model-spec-v6 "Briefing and strategy functions").
  // ---------------------------------------------------------------------------------------------
  function tyreDegradation(params, compound, age_laps) {
    const c = params.compounds[compound];
    return c.wear_s_per_age_lap * Math.max(age_laps - 1, 0) +
      c.cliff_extra_s_per_lap_squared * Math.max(age_laps - c.cliff_lap, 0) ** 2;
  }

  function fuelAtLap(params, n) {
    return Math.max(0, params.fuel_start_kg - (n - 1) * params.fuel_burn_kg_per_lap);
  }

  function compoundsBySoftness(params) {
    return Object.keys(params.compounds).sort((a, b) => params.compounds[a].pace_offset_s - params.compounds[b].pace_offset_s);
  }

  // Puncture fit: the next harder compound; the hardest stays on the hardest (BUILD_NOTES M-5).
  function nextHarder(params, compound) {
    const order = compoundsBySoftness(params);
    const i = order.indexOf(compound);
    return order[Math.min(i + 1, order.length - 1)];
  }

  function raceDistanceKm(params, trackLengthKm) {
    return params.race_laps * trackLengthKm;
  }

  function pitLossByFlag(params) {
    return { green_pit_loss_s: params.pit_loss_s, sc_pit_loss_s: params.sc_pit_loss_s, vsc_pit_loss_s: params.vsc_pit_loss_s };
  }

  function pitLossForFlag(params, flag) {
    if (flag === 'SC') return params.sc_pit_loss_s;
    if (flag === 'VSC') return params.vsc_pit_loss_s;
    return params.pit_loss_s;
  }

  // projected_deg_s = degradation reached at the end of the nominal life (BUILD_NOTES M-2).
  function degradationLevel(params) {
    const names = Object.keys(params.compounds);
    const rates = names.map((c) => {
      const life = params.compounds[c].stint_life_laps;
      return tyreDegradation(params, c, life) / life;
    });
    const v = rates.reduce((s, x) => s + x, 0) / rates.length;
    const degradation_level = v < 0.08 ? 'LOW' : v < 0.16 ? 'MEDIUM' : 'HIGH';
    return { degradation_level_s_per_lap: v, degradation_level };
  }

  function scRisk(params) {
    return 100 * (1 - (1 - params.crash_debris_incident_prob_per_lap * params.crash_to_sc_share) ** params.race_laps);
  }

  function qualifyingFromRng(params, rng) {
    const q = params.car_pace_offset_s_by_slot.map((pace, slot) => {
      const t = params.base_lap_s + pace + params.qualifying_offset_s_by_slot[slot] +
        uniform(rng, -params.qualifying_noise_range_s, params.qualifying_noise_range_s);
      return { slot, qualifying_lap_s: t };
    });
    q.sort((a, b) => a.qualifying_lap_s - b.qualifying_lap_s || a.slot - b.slot);
    return q.map((r, i) => ({ slot: r.slot, qualifying_lap_s: r.qualifying_lap_s, grid_position: i + 1 }));
  }

  function qualifyingTimes(params, seed) {
    return qualifyingFromRng(params, createRng(seed));
  }

  // Planner (model-spec-v6; reference implementation worked_example_v4.py race()): seeded lap noise,
  // green flag, no incidents or traffic, fixed P5 grid offset as in the worked example (BUILD_NOTES M-3).
  function planCandidate(params, seed, difficulty, stints) {
    const rng = createRng(seed);
    const slot = params.player_slot_by_difficulty[difficulty];
    const carPace = params.car_pace_offset_s_by_slot[slot];
    const stopLaps = [];
    let run = 0;
    for (const [, len] of stints.slice(0, -1)) { run += len; stopLaps.push(run); }
    let cum = 4 * params.grid_gap_s_per_slot;
    let lap = 0;
    for (const [compound, length] of stints) {
      let age = 0;
      for (let k = 0; k < length; k++) {
        lap += 1; age += 1;
        const fuel = fuelAtLap(params, lap);
        const pit = stopLaps.includes(lap) ? params.pit_loss_s : 0;
        const t = params.base_lap_s + params.compounds[compound].pace_offset_s + tyreDegradation(params, compound, age) +
          fuel * params.fuel_effect_s_per_kg + uniform(rng, -params.lap_noise_range_s, params.lap_noise_range_s) + pit;
        cum += t + carPace;
      }
    }
    return { total: cum, stopLaps };
  }

  function planStrategies(params, seed, difficulty, trackLengthKm) {
    void trackLengthKm; // part of the spec signature; the prediction does not depend on it
    const rows = STRATEGY_CANDIDATES.map((c) => {
      const { total, stopLaps } = planCandidate(params, seed, difficulty, c.stints);
      return {
        strategy_id: c.strategy_id,
        compounds: c.stints.map(([x]) => x),
        stint_laps: c.stints.map(([, n]) => n),
        stops: stopLaps.length,
        pit_lap_first: stopLaps.map((l) => Math.max(1, l - 1)),
        pit_lap_last: stopLaps.map((l) => Math.min(params.race_laps - 1, l + 1)),
        predicted_race_time_s: total,
      };
    });
    rows.sort((a, b) => a.predicted_race_time_s - b.predicted_race_time_s || a.stops - b.stops ||
      (a.compounds.join() < b.compounds.join() ? -1 : a.compounds.join() > b.compounds.join() ? 1 : 0));
    const best = rows[0].predicted_race_time_s;
    for (const r of rows) r.delta_to_fastest_s = r.predicted_race_time_s - best;
    return rows;
  }

  // model-spec-v8 "Rejoin preview" (review 24 fix #1). Called at the boundary after lap N, once the lap N+1 flag and
  // the AI box calls for lap N+1 are set. Assumes the player boxes on lap N+1 and projects that one lap: expected
  // green pace (noise at its mean 0, no incidents) × the lap N+1 flag multiplier, plus the flag's pit loss for the
  // player and for every AI car with a known box call, then the GREEN / VSC / SC queue rule (M-4).
  function rejoinPreview(race_state, params) {
    const p = race_state.player_slot;
    const n = race_state.lap + 1;
    const flag = race_state.flag_state;
    const mult = flag === 'SC' ? params.sc_lap_multiplier : flag === 'VSC' ? params.vsc_lap_multiplier : 1;
    const order = race_state.active_order;
    const cars = race_state.cars;
    const fuel = fuelAtLap(params, n);
    const loss = pitLossForFlag(params, flag);
    const proj = new Map();
    order.forEach((slot, i) => {
      const car = cars[slot];
      const ahead = i > 0 ? order[i - 1] : null;
      const traffic = ahead !== null && car.cum_s - cars[ahead].cum_s < params.traffic_gap_s ? params.traffic_penalty_s_per_lap : 0;
      const green = params.base_lap_s + params.compounds[car.tyre_compound].pace_offset_s +
        tyreDegradation(params, car.tyre_compound, car.tyre_age_laps + 1) + fuel * params.fuel_effect_s_per_kg +
        car.pace_offset_s + traffic;
      const stops = slot === p || Boolean(car.box_call);
      proj.set(slot, { start: car.cum_s, raw: car.cum_s + green * mult + (stops ? loss : 0), stops, grid: car.grid_position });
    });
    const byTime = (a, b) => proj.get(a).cum - proj.get(b).cum || proj.get(a).grid - proj.get(b).grid;
    for (const x of proj.values()) x.cum = x.raw;
    let result;
    if (flag === 'SC') {
      // Non-stoppers keep the lap-start order; stoppers join by raw time (after equal times); 0.75 s spacing.
      const queue = [];
      for (const slot of order) {
        if (proj.get(slot).stops) continue;
        queue.push({ slot, cum: queue.length ? queue[queue.length - 1].cum + params.sc_target_interval_s : proj.get(slot).raw });
      }
      for (const slot of order) {
        if (!proj.get(slot).stops) continue;
        let k = queue.findIndex((q) => q.cum > proj.get(slot).raw);
        if (k < 0) k = queue.length;
        queue.splice(k, 0, { slot, cum: proj.get(slot).raw });
      }
      queue.forEach((q, k) => { proj.get(q.slot).cum = k === 0 ? q.cum : proj.get(queue[k - 1].slot).cum + params.sc_target_interval_s; });
      result = queue.map((q) => q.slot);
    } else {
      if (flag === 'VSC') {
        const ref = order.find((slot) => !proj.get(slot).stops);
        if (ref !== undefined) {
          const inc = proj.get(ref).raw - proj.get(ref).start;
          for (const x of proj.values()) if (!x.stops) x.cum = x.start + inc;
        }
      }
      result = order.slice().sort(byTime);
    }
    const rejoin_position = result.indexOf(p) + 1;
    return { projected_player_cum_s: proj.get(p).cum, rejoin_position, rejoin_label: `P${rejoin_position}` };
  }

  // model-spec-v6 "Engineer suggestion". `state` is either a race state (the player's car is used)
  // or {current_lap, race_laps, flag_state, tyre_compound, tyre_age_laps, is_active}.
  function engineerSuggestion(state, params) {
    let s = state;
    if (state && state.cars) {
      const car = state.cars[state.player_slot];
      s = { current_lap: state.lap, race_laps: state.race_laps, flag_state: state.flag_state,
        tyre_compound: car.tyre_compound, tyre_age_laps: car.tyre_age_laps, is_active: car.is_active };
    }
    const raceLaps = s.race_laps === undefined ? params.race_laps : s.race_laps;
    const target_lap = s.current_lap + 1;
    const stay = (reason_code) => ({ action: 'stay_out', compound: null, target_lap, reason_code });
    if (!s.is_active) return stay('RETIRED');
    const cur = params.compounds[s.tyre_compound];
    const remaining = raceLaps - s.current_lap;
    const afterStop = raceLaps - target_lap;
    const covering = compoundsBySoftness(params)
      .filter((c) => c !== s.tyre_compound && params.compounds[c].cliff_lap >= afterStop)
      .sort((a, b) => params.compounds[a].pace_offset_s - params.compounds[b].pace_offset_s || (a < b ? -1 : 1));
    if (s.flag_state === 'SC') {
      if (s.tyre_age_laps >= Math.ceil(0.4 * cur.cliff_lap) && remaining >= 5 && covering.length > 0) {
        return { action: 'box', compound: covering[0], target_lap, reason_code: 'SC_WINDOW' };
      }
    } else if (s.tyre_age_laps >= cur.cliff_lap - 1 && remaining >= 3 && covering.length > 0) {
      return { action: 'box', compound: covering[0], target_lap, reason_code: 'CLIFF_WINDOW' };
    }
    return stay('BELOW_THRESHOLD');
  }

  // ---------------------------------------------------------------------------------------------
  // Test overrides (model-spec-v6 "Override contract").
  // ---------------------------------------------------------------------------------------------
  function overrideError(message) {
    const e = new Error(message);
    e.name = 'RaceTestOverrideError';
    e.code = 'INVALID_TEST_OVERRIDES';
    return e;
  }

  const isInt = (v) => typeof v === 'number' && Number.isInteger(v);

  function normalizeOverrides(params, o) {
    const out = { incidents_off: false, force_sc_start_lap: null, force_vsc_start_lap: null, force_dnf: null, force_puncture: null };
    if (o === undefined || o === null) return Object.freeze(out);
    if (typeof o !== 'object' || Array.isArray(o)) throw overrideError('overrides must be an object');
    const known = Object.keys(out);
    for (const k of Object.keys(o)) if (!known.includes(k)) throw overrideError(`unknown override ${k}`);
    const lapOk = (n) => isInt(n) && n >= 1 && n <= params.race_laps;
    if (o.incidents_off !== undefined) {
      if (typeof o.incidents_off !== 'boolean') throw overrideError('incidents_off must be boolean');
      out.incidents_off = o.incidents_off;
    }
    for (const k of ['force_sc_start_lap', 'force_vsc_start_lap']) {
      if (o[k] === undefined || o[k] === null) continue;
      if (!lapOk(o[k])) throw overrideError(`${k} must be an integer lap 1..${params.race_laps}`);
      out[k] = o[k];
    }
    for (const k of ['force_dnf', 'force_puncture']) {
      if (o[k] === undefined || o[k] === null) continue;
      const v = o[k];
      if (typeof v !== 'object' || !isInt(v.slot) || v.slot < 0 || v.slot > 11 || !lapOk(v.lap) ||
          Object.keys(v).some((x) => x !== 'slot' && x !== 'lap')) {
        throw overrideError(`${k} must be {slot 0..11, lap 1..${params.race_laps}}`);
      }
      out[k] = Object.freeze({ slot: v.slot, lap: v.lap });
    }
    if (out.force_sc_start_lap !== null && out.force_vsc_start_lap !== null) {
      const a0 = out.force_sc_start_lap; const a1 = a0 + params.sc_duration_laps_min - 1;
      const b0 = out.force_vsc_start_lap; const b1 = b0 + params.vsc_duration_laps_min - 1;
      if (a0 <= b1 && b0 <= a1) throw overrideError('forced SC and VSC windows overlap');
    }
    if (out.force_dnf && out.force_puncture && out.force_dnf.slot === out.force_puncture.slot &&
        out.force_dnf.lap === out.force_puncture.lap) {
      throw overrideError('force_dnf and force_puncture target the same slot and lap');
    }
    return Object.freeze(out);
  }

  // UI-side query adapter: the page query string → RaceTestOverrides (+ seed). `resolveCode(code)` maps a
  // driver code to a slot (or returns undefined) for the CODE@N compatibility form.
  function parseTestQuery(search, resolveCode) {
    const q = new URLSearchParams(search || '');
    const overrides = {};
    const intOf = (s) => (/^\d+$/.test(s) ? Number(s) : NaN);
    const target = (raw) => {
      const m = /^([^@]+)@(\d+)$/.exec(raw);
      if (!m) throw overrideError(`bad SLOT@N value ${raw}`);
      let slot = intOf(m[1]);
      if (Number.isNaN(slot)) {
        slot = resolveCode ? resolveCode(m[1].toUpperCase()) : undefined;
        if (slot === undefined) throw overrideError(`unknown driver code ${m[1]}`);
      }
      return { slot, lap: Number(m[2]) };
    };
    let seed = null;
    if (q.has('seed')) {
      seed = intOf(q.get('seed'));
      if (Number.isNaN(seed) || seed > 4294967295) throw overrideError('seed must be an integer 0..4294967295');
    }
    if (q.has('incidents')) {
      if (q.get('incidents') !== 'off') throw overrideError('incidents only accepts off');
      overrides.incidents_off = true;
    }
    if (q.has('sc')) overrides.force_sc_start_lap = intOf(q.get('sc'));
    if (q.has('vsc')) overrides.force_vsc_start_lap = intOf(q.get('vsc'));
    if (q.has('dnf')) overrides.force_dnf = target(q.get('dnf'));
    if (q.has('puncture')) overrides.force_puncture = target(q.get('puncture'));
    for (const k of ['force_sc_start_lap', 'force_vsc_start_lap']) {
      if (k in overrides && Number.isNaN(overrides[k])) throw overrideError(`${k} must be an integer`);
    }
    return { seed, overrides };
  }

  // ---------------------------------------------------------------------------------------------
  // Race state and lap step (model-spec-v6 "Green lap time", "Green, VSC, and safety-car state",
  // "Incidents and retirements", "Interface contract").
  // ---------------------------------------------------------------------------------------------
  function windowAt(race_state, lap) {
    return race_state.windows.find((w) => lap >= w.start && lap <= w.end) || null;
  }

  function flagForLap(race_state, lap) {
    const w = windowAt(race_state, lap);
    return w ? w.kind : 'GREEN';
  }

  function isScLap(race_state, lap) {
    return flagForLap(race_state, lap) === 'SC';
  }

  function isVscLap(race_state, lap) {
    return flagForLap(race_state, lap) === 'VSC';
  }

  function validateOptions(params, options) {
    if (!options || !(options.difficulty in params.difficulty_rival_pace_delta_s)) throw new TypeError('options.difficulty must be easy|normal|hard');
    if (!(options.startCompound in params.compounds)) throw new TypeError('options.startCompound must be soft|medium|hard');
    if (!isInt(options.seed) || options.seed < 0 || options.seed > 4294967295) throw new TypeError('options.seed must be an integer 0..4294967295');
  }

  function createRace(params, options, testOverrides) {
    validateOptions(params, options);
    const test_overrides = normalizeOverrides(params, testOverrides);
    const difficulty = options.difficulty;
    const player_slot = params.player_slot_by_difficulty[difficulty];
    const rng = createRng(options.seed);
    // The race stream starts with the 12 qualifying draws, so qualifyingTimes(params, seed) is this grid.
    const grid = qualifyingFromRng(params, rng);
    const bySlot = [];
    for (const g of grid) bySlot[g.slot] = g;

    const cars = params.car_pace_offset_s_by_slot.map((offset, slot) => {
      const isPlayer = slot === player_slot;
      const compound = isPlayer ? options.startCompound : DESIGN.ai[slot].plan[0];
      const g = bySlot[slot];
      return {
        slot,
        team_id: TEAM_ID_BY_SLOT[slot],
        is_player: isPlayer,
        cum_s: (g.grid_position - 1) * params.grid_gap_s_per_slot,
        last_lap_s: null,
        best_lap_s: null,
        tyre_compound: compound,
        tyre_age_laps: 0, // laps completed on the current set
        tyre_deg_s: 0,
        grid_position: g.grid_position,
        grid_position_zero_based: g.grid_position - 1,
        race_position: g.grid_position,
        is_active: true,
        is_lapped: false,
        pit_laps: [],
        puncture_count: 0,
        dnf_lap: null,
        qualifying_lap_s: g.qualifying_lap_s,
        // Bookkeeping beyond the contract fields (used by the UI and the AI rules).
        pace_offset_s: offset + (isPlayer ? 0 : params.difficulty_rival_pace_delta_s[difficulty]),
        box_call: null, // compound to fit at the end of the next lap, or null
        lap_times: [], // cumulative-time increment of every completed lap
        lap_flags: [], // flag of every completed lap
        stints: [{ compound, laps: 0 }],
        compounds_used: [compound],
        strategy_stops: 0,
        pit_this_lap: false,
        punctured_this_lap: false,
        pit_loss_this_lap: 0,
        stop_log: [], // [{lap, loss, old_compound, new_compound, flag, puncture}]
        clean_lap_s: null, // last lap without pit or puncture time (track-mapping-v2 lap-time scale)
      };
    });

    const race_state = {
      lap: 0,
      race_laps: params.race_laps,
      difficulty,
      seed: options.seed,
      player_slot,
      flag_state: 'GREEN',
      sc_start_lap: null,
      sc_end_lap: null,
      vsc_start_lap: null,
      vsc_end_lap: null,
      windows: [], // effective neutralisations [{kind, start, end, forced}]
      natural: null, // reference (no-override) neutralisation machine: {kind, start, end} | null
      active_order: grid.map((g) => g.slot),
      grid_order: grid.map((g) => g.slot),
      cars,
      classification: [],
      race_distance_km: raceDistanceKm(params, DESIGN.trackLengthKm),
      ...pitLossByFlag(params),
      ...degradationLevel(params),
      sc_risk_pct: scRisk(params),
      strategy_rows: planStrategies(params, options.seed, difficulty, DESIGN.trackLengthKm),
      test_overrides,
      rng,
      finished: false,
    };
    // Boundary "after lap 0": a forced SC/VSC on lap 1 starts here.
    scheduleBoundary(race_state, params, 0, null, []);
    refreshDerived(race_state, params);
    aiDecisions(race_state, params);
    return race_state;
  }

  function setPlayerBox(race_state, compound) {
    const car = race_state.cars[race_state.player_slot];
    car.box_call = compound && car.is_active && race_state.lap + 1 < race_state.race_laps ? compound : null;
  }

  // Fixed-layout reference draws for lap n: per slot (0–11, every slot every lap) noise, mechanical,
  // puncture and puncture-DNF uniforms, then the five neutralisation uniforms. The count never depends on
  // race state, so overrides add, skip and reorder no draws (model-spec-v7 M-1 seeded draw tape).
  function drawLap(race_state, params) {
    const rng = race_state.rng;
    const r = params.lap_noise_range_s;
    const cars = [];
    for (let s = 0; s < 12; s++) {
      cars.push({ noise: uniform(rng, -r, r), mech: rand(rng), punct: rand(rng), pdnf: rand(rng) });
    }
    return { cars, crash: rand(rng), share: rand(rng), scDur: rand(rng), vsc: rand(rng), vscDur: rand(rng) };
  }

  const durationFrom = (u, lo, hi) => lo + Math.floor(u * (hi - lo + 1));

  // Boundary after lap n, before lap m = n+1: neutralisation roll (reference machine), forced starts,
  // flag fields and events.
  function scheduleBoundary(race_state, params, n, draws, events) {
    const m = n + 1;
    let naturalStart = null;
    if (draws && n < params.race_laps) {
      const nat = race_state.natural;
      const lapNGreen = !(nat && n >= nat.start && n <= nat.end);
      if (lapNGreen) {
        if (draws.crash < params.crash_debris_incident_prob_per_lap) {
          naturalStart = draws.share < params.crash_to_sc_share
            ? { kind: 'SC', start: m, end: m + durationFrom(draws.scDur, params.sc_duration_laps_min, params.sc_duration_laps_max) - 1 }
            : { kind: 'VSC', start: m, end: m + durationFrom(draws.vscDur, params.vsc_duration_laps_min, params.vsc_duration_laps_max) - 1 };
        } else if (draws.vsc < params.vsc_trigger_prob_per_lap) {
          naturalStart = { kind: 'VSC', start: m, end: m + durationFrom(draws.vscDur, params.vsc_duration_laps_min, params.vsc_duration_laps_max) - 1 };
        }
        if (naturalStart) race_state.natural = naturalStart;
      }
    }
    if (m > params.race_laps) return;
    const o = race_state.test_overrides;
    const prevFlag = n >= 1 ? flagForLap(race_state, n) : 'GREEN';
    let started = null;
    const forcedKind = o.force_sc_start_lap === m ? 'SC' : o.force_vsc_start_lap === m ? 'VSC' : null;
    if (forcedKind) {
      // The forced flag owns lap m onward; an effective window covering m is ended after lap m-1.
      race_state.windows = race_state.windows.filter((w) => w.start < m);
      for (const w of race_state.windows) if (w.end >= m) w.end = m - 1;
      const dur = forcedKind === 'SC' ? params.sc_duration_laps_min : params.vsc_duration_laps_min;
      started = { kind: forcedKind, start: m, end: Math.min(params.race_laps, m + dur - 1), forced: true };
    } else if (naturalStart && !o.incidents_off && !windowAt(race_state, m)) {
      started = { ...naturalStart, end: Math.min(params.race_laps, naturalStart.end), forced: false };
    }
    if (started) {
      race_state.windows.push(started);
      events.push({ type: started.kind === 'SC' ? 'sc_deploy' : 'vsc_deploy', lap: m, slot: null, end_lap: started.end });
    }
    const newFlag = flagForLap(race_state, m);
    if (n >= 1 && newFlag !== prevFlag) {
      events.push({ type: 'flag_state_change', lap: m, slot: null, flag_state: newFlag, previous_flag_state: prevFlag });
    }
  }

  // Flag fields, positions, lapped state and classification after a boundary.
  function refreshDerived(race_state, params) {
    const running = Math.min(race_state.lap + 1, params.race_laps);
    race_state.flag_state = flagForLap(race_state, running);
    const latest = (kind) => race_state.windows.filter((w) => w.kind === kind && w.start <= running).pop() || null;
    const sc = latest('SC');
    const vsc = latest('VSC');
    race_state.sc_start_lap = sc ? sc.start : null;
    race_state.sc_end_lap = sc ? sc.end : null;
    race_state.vsc_start_lap = vsc ? vsc.start : null;
    race_state.vsc_end_lap = vsc ? vsc.end : null;

    const order = race_state.active_order;
    const leader = race_state.cars[order[0]];
    order.forEach((slot, i) => {
      const car = race_state.cars[slot];
      car.race_position = i + 1;
      const scale = leader && leader.clean_lap_s ? leader.clean_lap_s : params.base_lap_s;
      car.is_lapped = leader ? Math.floor((car.cum_s - leader.cum_s) / scale) >= 1 : false;
    });
    for (const car of race_state.cars) {
      if (!car.is_active) car.race_position = null;
      car.tyre_deg_s = tyreDegradation(params, car.tyre_compound, car.tyre_age_laps);
    }
    race_state.classification = classificationOf(race_state);
  }

  // Finishers in running order, then retirements: earlier dnf_lap first, then lower cum_s, then
  // lower grid position (track-mapping-v2 "Retirements and classification").
  function classificationOf(race_state) {
    const cars = race_state.cars;
    const leaderCum = race_state.active_order.length ? cars[race_state.active_order[0]].cum_s : null;
    const fin = race_state.active_order.map((s) => cars[s]);
    const out = cars.filter((c) => !c.is_active)
      .sort((a, b) => a.dnf_lap - b.dnf_lap || a.cum_s - b.cum_s || a.grid_position - b.grid_position);
    return fin.concat(out).map((c, i) => ({
      position: i + 1,
      slot: c.slot,
      cum_s: c.cum_s,
      gap_s: c.is_active ? c.cum_s - leaderCum : null,
      is_active: c.is_active,
      is_lapped: c.is_lapped,
      dnf_lap: c.dnf_lap,
      grid_position: c.grid_position,
    }));
  }

  function stepRaceLap(race_state, params) {
    if (race_state.finished) return { race_state, events: [] };
    const n = race_state.lap + 1;
    const o = race_state.test_overrides;
    const flag = flagForLap(race_state, n);
    const mult = flag === 'SC' ? params.sc_lap_multiplier : flag === 'VSC' ? params.vsc_lap_multiplier : 1;
    const events = [];
    const draws = drawLap(race_state, params);
    const startOrder = race_state.active_order.slice();
    const cumStart = race_state.cars.map((c) => c.cum_s);
    const fuel = fuelAtLap(params, n);

    for (const kind of ['force_dnf', 'force_puncture']) {
      const t = o[kind];
      if (t && t.lap === n && !race_state.cars[t.slot].is_active) {
        events.push({ type: 'test_override_error', code: 'TARGET_ALREADY_RETIRED', override_kind: kind, slot: t.slot, lap: n });
      }
    }

    const lapInfo = [];
    for (const car of race_state.cars) {
      car.pit_this_lap = false;
      car.punctured_this_lap = false;
      car.pit_loss_this_lap = 0;
      if (!car.is_active) continue;
      const d = draws.cars[car.slot];
      const age = car.tyre_age_laps + 1;
      const cliff = params.compounds[car.tyre_compound].cliff_lap;
      const pPunct = age <= cliff ? params.puncture_base_prob_per_car_lap : params.puncture_post_cliff_prob_per_car_lap;
      let mech = d.mech < params.mechanical_dnf_prob_per_car_lap;
      let punct = !mech && d.punct < pPunct;
      let pdnf = punct && d.pdnf < params.puncture_dnf_prob;
      if (o.incidents_off) { mech = false; punct = false; pdnf = false; }
      if (o.force_dnf && o.force_dnf.slot === car.slot && o.force_dnf.lap === n) { mech = true; punct = false; pdnf = false; }
      if (o.force_puncture && o.force_puncture.slot === car.slot && o.force_puncture.lap === n) { mech = false; punct = true; pdnf = false; }

      const idx = startOrder.indexOf(car.slot);
      const ahead = idx > 0 ? startOrder[idx - 1] : null;
      const traffic = ahead !== null && cumStart[car.slot] - cumStart[ahead] < params.traffic_gap_s ? params.traffic_penalty_s_per_lap : 0;
      const green = params.base_lap_s + params.compounds[car.tyre_compound].pace_offset_s +
        tyreDegradation(params, car.tyre_compound, age) + fuel * params.fuel_effect_s_per_kg +
        car.pace_offset_s + traffic + d.noise;
      const clean = green * mult;
      let lap = clean;
      let stopTo = null;
      let loss = 0;
      if (punct) lap += params.puncture_slow_lap_s;
      if (punct && !pdnf) {
        // Compulsory stop; none after the final lap (BUILD_NOTES M-6).
        if (n < params.race_laps) { loss = params.puncture_pit_loss_s; stopTo = nextHarder(params, car.tyre_compound); }
      } else if (!pdnf && car.box_call && n < params.race_laps) {
        loss = pitLossForFlag(params, flag);
        stopTo = car.box_call;
      }
      lap += loss;
      lapInfo.push({ car, age, raw: cumStart[car.slot] + lap, clean, stopTo, loss, punct, pdnf, retire: mech || pdnf,
        strategyStop: stopTo !== null && !punct });
    }

    // Cumulative time by flag state.
    const free = (i) => i.stopTo === null && !i.retire && !i.punct;
    const info = new Map(lapInfo.map((i) => [i.car.slot, i]));
    const newCum = new Map(lapInfo.map((i) => [i.car.slot, i.raw]));
    if (flag === 'VSC') {
      const ref = startOrder.map((s) => info.get(s)).find(free);
      if (ref) {
        const inc = ref.raw - cumStart[ref.car.slot];
        for (const i of lapInfo) if (free(i)) newCum.set(i.car.slot, cumStart[i.car.slot] + inc);
      }
    }
    let order;
    if (flag === 'SC') {
      // Running order is locked; non-pitting cars keep it, pitting cars rejoin by their own time, and
      // every interval is set to sc_target_interval_s (BUILD_NOTES M-4).
      const locked = startOrder.map((s) => info.get(s)).filter(free);
      const bunched = [];
      for (const i of locked) {
        const cum = bunched.length === 0 ? i.raw : bunched[bunched.length - 1].cum + params.sc_target_interval_s;
        bunched.push({ slot: i.car.slot, cum });
      }
      const pitting = startOrder.map((s) => info.get(s)).filter((i) => !free(i) && !i.retire);
      for (const i of pitting) {
        let k = bunched.findIndex((b) => b.cum > i.raw);
        if (k < 0) k = bunched.length;
        bunched.splice(k, 0, { slot: i.car.slot, cum: i.raw });
      }
      bunched.forEach((b, k) => {
        newCum.set(b.slot, k === 0 ? b.cum : newCum.get(bunched[k - 1].slot) + params.sc_target_interval_s);
      });
      order = bunched.map((b) => b.slot);
    } else {
      order = startOrder.filter((s) => info.has(s) && !info.get(s).retire)
        .sort((a, b) => newCum.get(a) - newCum.get(b) || startOrder.indexOf(a) - startOrder.indexOf(b));
    }

    for (const i of lapInfo) {
      const car = i.car;
      const old = car.tyre_compound;
      const inc = newCum.get(car.slot) - cumStart[car.slot];
      car.cum_s = newCum.get(car.slot);
      car.last_lap_s = inc;
      car.lap_times.push(inc);
      car.lap_flags.push(flag);
      car.clean_lap_s = i.stopTo === null && !i.punct ? inc : i.clean;
      if (flag === 'GREEN' && (car.best_lap_s === null || inc < car.best_lap_s)) car.best_lap_s = inc;
      car.stints[car.stints.length - 1].laps += 1;
      if (i.punct) {
        car.puncture_count += 1;
        car.punctured_this_lap = true;
        events.push({ type: 'puncture', lap: n, slot: car.slot, puncture_dnf: i.pdnf, old_compound: old,
          new_compound: i.stopTo, pit_loss_s: i.stopTo ? i.loss : 0 });
      }
      if (i.stopTo !== null) {
        car.pit_this_lap = true;
        car.pit_loss_this_lap = i.loss;
        car.pit_laps.push(n);
        car.tyre_compound = i.stopTo;
        car.tyre_age_laps = 0;
        car.stints.push({ compound: i.stopTo, laps: 0 });
        if (!car.compounds_used.includes(i.stopTo)) car.compounds_used.push(i.stopTo);
        if (i.strategyStop) car.strategy_stops += 1;
        car.stop_log.push({ lap: n, loss: i.loss, old_compound: old, new_compound: i.stopTo, flag, puncture: i.punct });
        events.push({ type: 'pit_stop', lap: n, slot: car.slot, old_compound: old, new_compound: i.stopTo, pit_loss_s: i.loss });
      } else {
        car.tyre_age_laps = i.age;
      }
      car.box_call = null;
      if (i.retire) {
        car.is_active = false;
        car.dnf_lap = n;
        if (!i.pdnf) events.push({ type: 'mechanical_dnf', lap: n, slot: car.slot });
      }
    }

    race_state.lap = n;
    race_state.active_order = order;
    scheduleBoundary(race_state, params, n, draws, events);
    refreshDerived(race_state, params);
    if (n >= params.race_laps) race_state.finished = true;
    else aiDecisions(race_state, params);
    return { race_state, events };
  }

  // ---------------------------------------------------------------------------------------------
  // AI decisions (design-doc-v8 §5), at the boundary after lap N for lap N+1.
  // ---------------------------------------------------------------------------------------------
  function softestFitting(params, car, left, mustDiffer) {
    return compoundsBySoftness(params).find((c) => params.compounds[c].cliff_lap >= left - 1 &&
      !(mustDiffer && c === car.tyre_compound)) || null;
  }

  function aiNext(params, car, left) {
    const plan = DESIGN.ai[car.slot].plan;
    let next = plan[car.strategy_stops + 1];
    if (!next) next = softestFitting(params, car, left, false) || 'hard';
    if (car.compounds_used.length < 2 && next === car.tyre_compound) {
      const order = compoundsBySoftness(params).filter((c) => c !== car.tyre_compound);
      next = softestFitting(params, car, left, true) || order[order.length - 1];
    }
    return next;
  }

  function decideAi(race_state, params, car) {
    const info = DESIGN.ai[car.slot];
    const N = race_state.lap;
    const left = race_state.race_laps - N;
    const age = car.tyre_age_laps;
    const cliff = (c) => params.compounds[c].cliff_lap;
    const cl = cliff(car.tyre_compound);
    const next = aiNext(params, car, left);
    // Rule 1
    if (left < DESIGN.minLapsLeftToStop || age < DESIGN.minStopAge) return null;
    // Rule 2: neutralisation stop (SC or VSC on lap N+1)
    if (DESIGN.neutralisationReactors[race_state.difficulty].includes(info.personality) && left > DESIGN.neutralisationMinLapsLeft) {
      const sc = isScLap(race_state, N + 1) && age >= Math.ceil(DESIGN.scStopAgeFactor * cl);
      const vsc = isVscLap(race_state, N + 1) && age >= Math.ceil(DESIGN.vscStopAgeFactor * cl);
      if (sc || vsc) return softestFitting(params, car, left, car.compounds_used.length < 2) || next;
    }
    // Rule 3: undercut cover (neighbours skip retired cars: active_order holds running cars only)
    if (info.personality === 'reactive' && DESIGN.undercutCover[race_state.difficulty]) {
      const order = race_state.active_order;
      const i = order.indexOf(car.slot);
      const neighbours = [order[i - 1], order[i + 1]].filter((s) => s !== undefined);
      const pitted = neighbours.some((s) => race_state.cars[s].pit_laps.includes(N) || race_state.cars[s].pit_laps.includes(N - 1));
      if (pitted && age >= Math.ceil(DESIGN.undercutAgeFactor * cl)) return next;
    }
    // Rule 4: planned stop
    if (age + 1 >= cl - info.margin && left - 1 > cl - (age + 1)) return next;
    // Rule 5: rule stop
    if (car.compounds_used.length < 2 && (left <= cliff(next) || left === 2)) return next;
    return null;
  }

  function aiDecisions(race_state, params) {
    for (const car of race_state.cars) {
      if (car.is_player || !car.is_active) continue;
      const c = decideAi(race_state, params, car);
      car.box_call = c && race_state.lap + 1 < race_state.race_laps ? c : null;
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Results (design-doc-v8 §7).
  // ---------------------------------------------------------------------------------------------
  // Running legal cars in model order, then a one-compound running car (RULE), then retirements.
  function classifyResults(race_state) {
    const cls = race_state.classification;
    const car = (r) => race_state.cars[r.slot];
    const legal = cls.filter((r) => r.is_active && car(r).compounds_used.length >= 2);
    const rule = cls.filter((r) => r.is_active && car(r).compounds_used.length < 2);
    const out = cls.filter((r) => !r.is_active);
    return legal.concat(rule).concat(out).map((r, i) => ({
      ...r,
      position: i + 1,
      rule: r.is_active && car(r).compounds_used.length < 2,
      points: r.is_active ? (DESIGN.points[i] || 0) : 0,
      stops: car(r).pit_laps.length,
      stints: car(r).stints.filter((s) => s.laps > 0).map((s) => ({ compound: s.compound, laps: s.laps })),
    }));
  }

  function scoreRace(race_state, results) {
    const s = DESIGN.score;
    const me = results.find((r) => r.slot === race_state.player_slot);
    const meCar = race_state.cars[race_state.player_slot];
    const retired = !meCar.is_active;
    const carsBeaten = retired
      ? results.filter((r) => !r.is_active && r.dnf_lap < meCar.dnf_lap).length
      : results.filter((r) => r.position > me.position).length;
    const gained = retired ? 0 : Math.max(0, meCar.grid_position - me.position);
    const target = DESIGN.targetPosition[race_state.difficulty];
    const targetMet = !retired && me.position <= target;
    const subtotal = carsBeaten * s.perCarBeaten + gained * s.perPositionGained + (targetMet ? s.targetMet : 0);
    const multiplier = s.multiplier[race_state.difficulty];
    return { position: me.position, retired, carsBeaten, gained, target, targetMet, subtotal, multiplier,
      total: Math.round(subtotal * multiplier) };
  }

  // Design wear bar state for a displayed age (laps completed on the set).
  function tyreStatus(params, compound, age, difficulty) {
    const cl = params.compounds[compound].cliff_lap;
    const warn = DESIGN.cliffWarnLaps[difficulty];
    const fill = Math.min(1, age / params.compounds[compound].stint_life_laps);
    if (age >= cl) return { level: 'red', lapsToCliff: 0, fill };
    if (age >= cl - warn) return { level: 'amber', lapsToCliff: cl - age, fill };
    return { level: 'green', lapsToCliff: cl - age, fill };
  }

  const api = {
    DESIGN, TEAM_SLOTS, TEAM_ID_BY_SLOT, STRATEGY_CANDIDATES,
    createRng, rand, uniform,
    createRace, stepRaceLap, setPlayerBox, isScLap, isVscLap, flagForLap,
    raceDistanceKm, pitLossByFlag, pitLossForFlag, degradationLevel, scRisk, planStrategies, rejoinPreview,
    engineerSuggestion, qualifyingTimes, tyreDegradation, fuelAtLap, compoundsBySoftness, nextHarder,
    parseTestQuery, normalizeOverrides, classifyResults, scoreRace, tyreStatus, decideAi,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PitWallSim = api;
})(globalThis);

// Pit Wall — pure race simulation. No rendering and no page access.
// Built from: tasks/in-progress/04-developer-build-game.md,
//   output/race-engineer/model-spec-v3.md (physics), params.json (copy of params-v2.json),
//   output/game-designer/design-doc-v2.md §2, §5, §7 (tick order, AI rivals, scoring).
// Every physics number comes from `params`. The constants in DESIGN are game rules and AI
// margins taken verbatim from the design doc, not physics.
(function (root) {
  'use strict';

  const DESIGN = {
    player: { slot: 0, team: 'Halcyon Racing', short: 'Halcyon', driver: 'Theo Varga', number: 7 },
    // design-doc-v2 §5 table; slot order matches model-spec-v3 "Pace and starting grid".
    rivals: [
      { slot: 1, team: 'Vireo Motorsport', short: 'Vireo', driver: 'Lena Okafor', number: 3, personality: 'aggressive', plan: ['soft', 'medium', 'soft'], margin: 0 },
      { slot: 2, team: 'Kestrel GP', short: 'Kestrel', driver: 'Marco Delacroix', number: 11, personality: 'conservative', plan: ['medium', 'hard'], margin: 2 },
      { slot: 3, team: 'Ardent Racing', short: 'Ardent', driver: 'Rafe Hollander', number: 22, personality: 'balanced', plan: ['soft', 'hard'], margin: 1 },
      { slot: 4, team: 'Corvid Engineering', short: 'Corvid', driver: 'Sami Brandt', number: 5, personality: 'opportunist', plan: ['medium', 'hard'], margin: 0 },
      { slot: 5, team: 'Talon Works', short: 'Talon', driver: 'Ines Moreau', number: 18, personality: 'reactive', plan: ['soft', 'medium'], margin: 1 },
    ],
    // §7 difficulty table.
    scReactors: {
      easy: [],
      normal: ['opportunist', 'reactive'],
      hard: ['aggressive', 'conservative', 'balanced', 'opportunist', 'reactive'],
    },
    undercutCover: { easy: false, normal: true, hard: true },
    cliffWarnLaps: { easy: 3, normal: 2, hard: 0 },
    targetPosition: { easy: 3, normal: 2, hard: 1 },
    // §5 rules 1–3.
    minStopAge: 3,
    minLapsLeftToStop: 2,
    scStopAgeFactor: 0.4,
    scStopMinLapsLeft: 5,
    undercutAgeFactor: 0.5,
    // §7 score.
    score: { perCarBeaten: 100, perPositionGained: 50, targetMet: 300, multiplier: { easy: 1.0, normal: 1.5, hard: 2.0 } },
  };

  // Deterministic seeded generator (mulberry32). State is a uint32 kept on the race object.
  function nextRandom(race) {
    race.rng = (race.rng + 0x6D2B79F5) >>> 0;
    let t = race.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Compounds ordered softest (fastest when new) to hardest, from pace_offset_s.
  function compoundsBySoftness(params) {
    return Object.keys(params.compounds).sort((a, b) => params.compounds[a].pace_offset_s - params.compounds[b].pace_offset_s);
  }

  // §4 D5: next-harder compound different from the current one; the hardest falls back one step.
  function defaultNextTyre(params, compound) {
    const order = compoundsBySoftness(params);
    const i = order.indexOf(compound);
    return i < order.length - 1 ? order[i + 1] : order[i - 1];
  }

  // model-spec-v3: degradation for spec `age` (1 on the first lap of a set).
  function tyreDegradation(params, compound, age) {
    const c = params.compounds[compound];
    return c.wear_s_per_age_lap * Math.max(age - 1, 0) +
      c.cliff_extra_s_per_lap_squared * Math.max(age - c.cliff_lap, 0) ** 2;
  }

  // model-spec-v3: fuel at the start of lap n.
  function fuelAtLap(params, n) {
    return Math.max(0, params.fuel_start_kg - (n - 1) * params.fuel_burn_kg_per_lap);
  }

  function rivalInfo(slot) {
    return DESIGN.rivals.find((r) => r.slot === slot);
  }

  function carInfo(slot) {
    return slot === 0 ? DESIGN.player : rivalInfo(slot);
  }

  // opts: { difficulty, startCompound, seed, forcedScLap, disable: { noise, traffic, sc } }
  // `disable` exists only to reproduce the Race Engineer's worked example in tests.
  function createRace(params, opts) {
    const difficulty = opts.difficulty;
    const delta = params.difficulty_rival_pace_delta_s[difficulty];
    const cars = params.car_pace_offset_s_by_slot.map((offset, slot) => {
      const compound = slot === 0 ? opts.startCompound : rivalInfo(slot).plan[0];
      return {
        slot,
        paceOffset: slot === 0 ? offset : offset + delta,
        compound,
        age: 0, // laps completed on the current set (design §3.2 tyre age)
        cum: 0,
        stops: 0,
        used: [compound],
        stints: [{ compound, laps: 0, pastCliff: 0 }],
        lastLap: null,
        prevLap: null,
        lapTimes: [], // display-only history of completed lap times (track-mapping.md fastest lap)
        pitThisLap: false,
        pitLaps: [],
        scPitLaps: [],
        boxCall: null, // { compound } — a stop booked for the next lap computed
        gridPos: 0,
      };
    });

    // model-spec-v3 grid: rivals by effective pace (fastest first, ties by slot), player inserted.
    const rivals = cars.filter((c) => c.slot !== 0)
      .sort((a, b) => a.paceOffset - b.paceOffset || a.slot - b.slot)
      .map((c) => c.slot);
    const order = rivals.slice();
    order.splice(params.player_grid_slot_index_by_difficulty[difficulty], 0, 0);
    order.forEach((slot, i) => {
      cars[slot].gridPos = i + 1;
      cars[slot].cum = i * params.grid_gap_s_per_slot;
    });

    return {
      params,
      difficulty,
      raceLaps: params.race_laps,
      lap: 0, // laps completed
      cars,
      order,
      gridOrder: order.slice(),
      scStart: null,
      scEnd: null,
      scHistory: [],
      rng: (opts.seed >>> 0),
      forcedScLap: opts.forcedScLap || null,
      disable: opts.disable || {},
      finished: false,
    };
  }

  function isScLap(race, n) {
    return race.scStart !== null && n >= race.scStart && n <= race.scEnd;
  }

  function canBox(race, n) {
    return n >= 1 && n < race.raceLaps;
  }

  function pitLossForLap(race, n) {
    return isScLap(race, n) ? race.params.sc_pit_loss_s : race.params.pit_loss_s;
  }

  // Design §3.2: "If you box now: rejoin ~Pk" for the lap in progress.
  function rejoinProjection(race, n) {
    const mine = race.cars[0].cum + pitLossForLap(race, n);
    return 1 + race.cars.filter((c) => c.slot !== 0 && c.cum < mine).length;
  }

  function softestFitting(race, car, left, mustDiffer) {
    const p = race.params;
    return compoundsBySoftness(p).find((c) => p.compounds[c].cliff_lap >= left - 1 && !(mustDiffer && c === car.compound)) || null;
  }

  // Design §5 `next`.
  function rivalNext(race, car, left) {
    const p = race.params;
    const plan = rivalInfo(car.slot).plan;
    const oneCompound = car.used.length < 2;
    let next = plan[car.stints.length];
    if (!next) {
      next = softestFitting(race, car, left, false) || 'hard';
    }
    if (oneCompound && next === car.compound) {
      // Assumption (BUILD_NOTES): when no different compound reaches the flag, take the
      // hardest different one.
      const order = compoundsBySoftness(p).filter((c) => c !== car.compound);
      next = softestFitting(race, car, left, true) || order[order.length - 1];
    }
    return next;
  }

  // Design §5 rules, evaluated at the boundary after lap N for lap N+1. Returns compound or null.
  function decideRival(race, car) {
    const p = race.params;
    const info = rivalInfo(car.slot);
    const N = race.lap;
    const left = race.raceLaps - N;
    const age = car.age;
    const cliff = (c) => p.compounds[c].cliff_lap;
    const cl = cliff(car.compound);
    const next = rivalNext(race, car, left);

    // Rule 1
    if (left < DESIGN.minLapsLeftToStop || age < DESIGN.minStopAge) return null;
    // Rule 2: safety-car stop
    if (DESIGN.scReactors[race.difficulty].includes(info.personality) && isScLap(race, N + 1) &&
        age >= Math.ceil(DESIGN.scStopAgeFactor * cl) && left > DESIGN.scStopMinLapsLeft) {
      return softestFitting(race, car, left, car.used.length < 2) || next;
    }
    // Rule 3: undercut cover
    if (info.personality === 'reactive' && DESIGN.undercutCover[race.difficulty]) {
      const i = race.order.indexOf(car.slot);
      const neighbours = [race.order[i - 1], race.order[i + 1]].filter((s) => s !== undefined);
      const pitted = neighbours.some((s) => race.cars[s].pitLaps.includes(N) || race.cars[s].pitLaps.includes(N - 1));
      if (pitted && age >= Math.ceil(DESIGN.undercutAgeFactor * cl)) return next;
    }
    // Rule 4: planned stop
    if (age + 1 >= cl - info.margin && left - 1 > cl - (age + 1)) return next;
    // Rule 5: rule stop
    if (car.used.length < 2 && (left <= cliff(next) || left === 2)) return next;
    // Rule 6
    return null;
  }

  // Design §2 steps 3–5 for lap N = race.lap + 1. The player's box call must already be set
  // on cars[0].boxCall. Returns the events of this boundary.
  function stepLap(race) {
    const p = race.params;
    const n = race.lap + 1;
    const sc = isScLap(race, n);
    const events = [];
    const startOrder = race.order.slice();
    const cumAtStart = race.cars.map((c) => c.cum);
    const fuel = fuelAtLap(p, n);

    // One noise draw per car in slot order keeps the random sequence independent of choices.
    const noise = race.cars.map(() => (race.disable.noise ? 0 : (nextRandom(race) * 2 - 1) * p.lap_noise_range_s));

    for (const car of race.cars) {
      const idx = startOrder.indexOf(car.slot);
      const ahead = idx > 0 ? startOrder[idx - 1] : null;
      const traffic = !race.disable.traffic && ahead !== null &&
        cumAtStart[car.slot] - cumAtStart[ahead] < p.traffic_gap_s ? p.traffic_penalty_s_per_lap : 0;
      const age = car.age + 1;
      let lapTime = p.base_lap_s + p.compounds[car.compound].pace_offset_s + tyreDegradation(p, car.compound, age) +
        fuel * p.fuel_effect_s_per_kg + car.paceOffset + traffic + noise[car.slot];
      if (sc) lapTime *= p.sc_lap_multiplier;
      const boxing = car.boxCall !== null && canBox(race, n);
      if (boxing) lapTime += sc ? p.sc_pit_loss_s : p.pit_loss_s;

      car.prevLap = car.lastLap;
      car.lastLap = lapTime;
      car.lapTimes.push(lapTime);
      car.cum += lapTime;
      const stint = car.stints[car.stints.length - 1];
      stint.laps += 1;
      if (age > p.compounds[car.compound].cliff_lap) stint.pastCliff += 1;
      car.pitThisLap = boxing;

      if (boxing) {
        const from = car.compound;
        const to = car.boxCall.compound;
        car.stops += 1;
        car.pitLaps.push(n);
        if (sc) car.scPitLaps.push(n);
        car.compound = to;
        car.age = 0;
        car.stints.push({ compound: to, laps: 0, pastCliff: 0 });
        if (!car.used.includes(to)) car.used.push(to);
        events.push({ type: 'pit', slot: car.slot, lap: n, from, to, underSc: sc });
      } else {
        car.age = age;
      }
      car.boxCall = null;
    }

    race.lap = n;
    race.order = race.cars.slice().sort((a, b) => a.cum - b.cum || a.slot - b.slot).map((c) => c.slot);

    // Step 4: safety-car roll for lap n+1.
    if (n < race.raceLaps && !isScLap(race, n + 1)) {
      const roll = race.disable.sc ? 1 : nextRandom(race);
      if (roll < p.sc_trigger_prob_per_lap || race.forcedScLap === n + 1) {
        race.scStart = n + 1;
        race.scEnd = n + p.sc_duration_laps;
        race.scHistory.push({ start: race.scStart, end: race.scEnd });
        events.push({ type: 'sc', startLap: race.scStart, endLap: race.scEnd });
      }
    }

    // Step 5: rivals decide for lap n+1.
    if (n < race.raceLaps) {
      for (const car of race.cars) {
        if (car.slot === 0) continue;
        const compound = decideRival(race, car);
        if (compound) car.boxCall = { compound };
      }
    } else {
      race.finished = true;
    }
    return events;
  }

  // Design §7 classification: two-compound cars by time, then rule breakers by time.
  function classify(race) {
    const legal = (c) => c.used.length >= 2;
    const byTime = (a, b) => a.cum - b.cum || a.slot - b.slot;
    const sorted = race.cars.filter(legal).sort(byTime).concat(race.cars.filter((c) => !legal(c)).sort(byTime));
    const leader = sorted[0].cum;
    return sorted.map((car, i) => ({
      pos: i + 1,
      slot: car.slot,
      cum: car.cum,
      gap: car.cum - leader,
      stops: car.stops,
      stints: car.stints.filter((s) => s.laps > 0).map((s) => ({ compound: s.compound, laps: s.laps })),
      rule: !legal(car),
    }));
  }

  // Design §7 score.
  function scoreRace(race, classification) {
    const s = DESIGN.score;
    const me = classification.find((r) => r.slot === 0);
    const carsBeaten = classification.filter((r) => r.pos > me.pos).length;
    const gained = Math.max(0, race.cars[0].gridPos - me.pos);
    const targetMet = me.pos <= DESIGN.targetPosition[race.difficulty];
    const subtotal = carsBeaten * s.perCarBeaten + gained * s.perPositionGained + (targetMet ? s.targetMet : 0);
    const multiplier = s.multiplier[race.difficulty];
    return {
      position: me.pos, carsBeaten, gained, targetMet, subtotal, multiplier,
      total: Math.round(subtotal * multiplier),
    };
  }

  // Design §3.2 wear bar state for a displayed age (laps completed on the set).
  function tyreStatus(params, compound, age, difficulty) {
    const cl = params.compounds[compound].cliff_lap;
    const warn = DESIGN.cliffWarnLaps[difficulty];
    const fill = Math.min(1, age / params.compounds[compound].stint_life_laps);
    if (age >= cl) return { level: 'red', lapsToCliff: 0, fill };
    if (age >= cl - warn) return { level: 'amber', lapsToCliff: cl - age, fill };
    return { level: 'green', lapsToCliff: cl - age, fill };
  }

  const api = {
    DESIGN, createRace, stepLap, isScLap, canBox, pitLossForLap, rejoinProjection, classify, scoreRace,
    tyreStatus, fuelAtLap, tyreDegradation, compoundsBySoftness, defaultNextTyre, carInfo, decideRival,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PitWallSim = api;
})(globalThis);

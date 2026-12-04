// Race simulation: tyre/fuel model, strategy planner, AI strategists and the
// lap-by-lap race engine. Has no DOM dependencies so it can run headless.
(function (root) {
  'use strict';
  const PW = root.PW || (root.PW = {});
  const { TYRES, TEAMS, TRACKS, POINTS } = PW.DATA;

  const FUEL_TIME = 0.03; // s per kg of fuel on board
  const FUEL_REF = 110;
  const CLIFF = 62; // wear % where the tyre falls off the cliff
  const MIN_STINT = 5;
  const DRY = ['S', 'M', 'H'];
  const MODES = {
    push: { pace: -0.3, wear: 1.35, fuel: 1.06, label: 'Push' },
    std: { pace: 0, wear: 1, fuel: 1, label: 'Standard' },
    save: { pace: 0.45, wear: 0.8, fuel: 0.88, label: 'Lift & coast' },
  };

  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rng) {
    let u = 0;
    while (!u) u = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---- Tyre model -------------------------------------------------------

  function wearLoss(w) {
    let s = w * 0.02;
    if (w > CLIFF) {
      const x = (w - CLIFF) / 10;
      s += x * x * 0.45;
    }
    return s;
  }
  // Lap time penalty for running compound c on a track of wetness w (0..1).
  function wetPenalty(c, w) {
    if (c === 'I') return 1.2 + 12 * (w - 0.5) * (w - 0.5);
    if (c === 'W') return 2.6 + 6 * (w - 0.92) * (w - 0.92);
    return Math.max(0, w - 0.12) * 28;
  }
  // Wet tyres overheat and shred on a drying track.
  function wetWearMult(c, w) {
    if (c === 'I') return 1 + Math.max(0, 0.3 - w) * 9;
    if (c === 'W') return 1 + Math.max(0, 0.65 - w) * 7;
    return 1;
  }
  const punctureRisk = (w) => (w > 85 ? (w - 85) * 0.004 : 0);
  const fuelWear = (f) => 0.85 + (0.3 * f) / FUEL_REF;
  const tempFactor = (t) => 1 + (t - 32) * 0.012;

  // ---- Strategy planner -------------------------------------------------

  // tables[c][s][len]: time cost (vs a fresh soft, fuel excluded) of a dry
  // stint of len laps on compound c starting on lap s.
  function buildTables(track, wearMult) {
    const L = track.laps, burn = track.fuelPerLap, fuel0 = L * burn + 1;
    const out = {};
    for (const c of DRY) {
      const T = TYRES[c];
      const rows = new Array(L + 2);
      for (let s = 1; s <= L; s++) {
        const n = L - s + 1;
        const cost = new Float64Array(n + 1);
        let w = 0, acc = 0;
        for (let i = 0; i < n; i++) {
          acc += T.pace + wearLoss(w) + (i === 0 ? T.warm : 0) + punctureRisk(w) * 25;
          w += T.wear * wearMult * fuelWear(fuel0 - burn * (s + i - 1));
          cost[i + 1] = acc;
        }
        rows[s] = cost;
      }
      out[c] = rows;
    }
    return out;
  }

  // Best pit laps for every legal compound sequence of 1-3 stops.
  function planRace(track, tables, pitLoss) {
    const L = track.laps, res = [];
    const t = (c, s, len) => tables[c][s][len];
    for (const a of DRY) for (const b of DRY) {
      if (a === b) continue;
      let best = Infinity, bp = 0;
      const vals = [];
      for (let p = MIN_STINT; p <= L - MIN_STINT; p++) {
        const v = t(a, 1, p) + t(b, p + 1, L - p);
        vals.push([p, v]);
        if (v < best) { best = v; bp = p; }
      }
      const win = vals.filter((x) => x[1] <= best + 1.5).map((x) => x[0]);
      res.push({ seq: [a, b], pits: [bp], cost: best + pitLoss, window: [Math.min(...win), Math.max(...win)] });
    }
    for (const a of DRY) for (const b of DRY) for (const c of DRY) {
      if (a === b && b === c) continue;
      let best = Infinity, bp = null;
      for (let p1 = MIN_STINT; p1 <= L - 2 * MIN_STINT; p1++) {
        const v1 = t(a, 1, p1);
        for (let p2 = p1 + MIN_STINT; p2 <= L - MIN_STINT; p2++) {
          const v = v1 + t(b, p1 + 1, p2 - p1) + t(c, p2 + 1, L - p2);
          if (v < best) { best = v; bp = [p1, p2]; }
        }
      }
      res.push({ seq: [a, b, c], pits: bp, cost: best + 2 * pitLoss });
    }
    for (const a of DRY) for (const b of DRY) for (const c of DRY) for (const d of DRY) {
      if (a === b && b === c && c === d) continue;
      let best = Infinity, bp = null;
      for (let p1 = MIN_STINT; p1 <= L - 3 * MIN_STINT; p1 += 1) {
        const v1 = t(a, 1, p1);
        for (let p2 = p1 + MIN_STINT; p2 <= L - 2 * MIN_STINT; p2 += 1) {
          const v2 = v1 + t(b, p1 + 1, p2 - p1);
          if (v2 >= best) continue;
          for (let p3 = p2 + MIN_STINT; p3 <= L - MIN_STINT; p3 += 1) {
            const v = v2 + t(c, p2 + 1, p3 - p2) + t(d, p3 + 1, L - p3);
            if (v < best) { best = v; bp = [p1, p2, p3]; }
          }
        }
      }
      res.push({ seq: [a, b, c, d], pits: bp, cost: best + 3 * pitLoss });
    }
    res.sort((x, y) => x.cost - y.cost);
    const top = res[0].cost;
    res.forEach((r) => { r.delta = r.cost - top; });
    return res;
  }

  // Best remaining plan for a car that has simulated car.lapsDone laps.
  // k = laps to stay out before boxing (0 = box at the end of this lap),
  // k === null = no more stops. pits are in-lap numbers.
  function replan(race, car, opt) {
    opt = opt || {};
    const tr = race.track, L = tr.laps, n = car.lapsDone, R = L - n;
    if (R <= 0) return null;
    const tables = race.tablesFor(car);
    const wm = race.planWearMult(car);
    const pen = car.stopPenalty || 0;
    const pl = race.pitLossFor(car, null) + pen;
    const plNow = race.pitLossFor(car, race.sc ? race.sc.type : null) + pen;
    const used = car.usedDry, wet = car.wetUsed;
    const okWith = (a, b) => wet || used.size >= 2 || (a && !used.has(a)) || (b && !used.has(b));

    const cur = new Float64Array(R + 1);
    if (!opt.mustStop) {
      const T = TYRES[car.compound];
      let w = car.wear, f = car.fuel, acc = 0;
      for (let k = 0; k < R; k++) {
        acc += T.pace + wearLoss(w) + punctureRisk(w) * 25;
        w += T.wear * wm * fuelWear(f);
        f -= tr.fuelPerLap;
        cur[k + 1] = acc;
      }
    }
    let best = { cost: Infinity, k: null, seq: [], pits: [] };
    let bestNow = null;
    const take = (cost, k, seq, pits) => {
      if (cost < best.cost) best = { cost, k, seq, pits };
      if (k === 0 && (!bestNow || cost < bestNow.cost)) bestNow = { cost, k, seq, pits };
    };
    let stayCost = null;
    if (!opt.mustStop && okWith()) { stayCost = cur[R]; take(cur[R], null, [], []); }
    const kMax = opt.mustStop ? 0 : R - 3;
    for (let k = 0; k <= kMax; k++) {
      const s = n + k + 1, rem = R - k;
      const base = cur[k] + (k === 0 ? plNow : pl);
      for (const a of DRY) {
        if (okWith(a)) take(base + tables[a][s][rem], k, [a], [n + k]);
        for (let j = MIN_STINT; j <= rem - 4; j++) {
          const ca = base + tables[a][s][j] + pl;
          if (ca >= best.cost && (k !== 0 || (bestNow && ca >= bestNow.cost))) continue;
          for (const b of DRY) {
            if (okWith(a, b)) take(ca + tables[b][s + j][rem - j], k, [a, b], [n + k, n + k + j]);
          }
        }
      }
    }
    best.bestNow = bestNow;
    best.stayCost = stayCost;
    return best;
  }

  // ---- Race engine ------------------------------------------------------

  class Race {
    constructor(cfg) {
      this.cfg = cfg;
      this.seed = cfg.seed >>> 0;
      this.rng = makeRng(this.seed);
      const rng = this.rng;
      this.track = TRACKS.find((t) => t.id === cfg.trackId);
      const tr = this.track;
      this.L = tr.laps;
      this.autoPlayer = !!cfg.autoPlayer;

      // Conditions. Practice data is gathered at a different track temperature,
      // so the planner's degradation estimate is never quite right.
      const [t0, t1] = tr.temp;
      this.practiceTemp = Math.round(t0 + rng() * (t1 - t0));
      this.raceTemp = Math.round(t0 + rng() * (t1 - t0));
      this.degEstimate = tempFactor(this.practiceTemp);
      this.degFactor = tempFactor(this.raceTemp) * (0.92 + rng() * 0.16);
      this.genWeather();
      this.wet = 0;
      this.raining = 0;

      this.cars = [];
      for (const team of TEAMS) {
        team.drivers.forEach((d, i) => {
          this.cars.push({
            id: this.cars.length, team, driver: d, idx: i, code: d.code,
            isPlayer: team.id === cfg.teamId,
            cum: [], lapTime: [], lapPace: [], lapCond: [], pitLaps: new Set(),
            lapsDone: 0, compound: 'M', wear: 0, age: 0, fuel: 0, mode: 'std',
            stints: [], pits: [], usedDry: new Set(), wetUsed: false,
            boxCall: null, boxCompound: null, forcePit: false,
            dnf: null, dnfPending: null, finished: false, finishLaps: 0, finishTime: 0,
            best: Infinity, radio: {}, stopPenalty: 0, earlyBias: 0, wetReact: 0,
          });
        });
      }

      // Qualifying
      for (const c of this.cars) c.quali = tr.base - 1.6 + c.team.pace + c.driver.skill + gauss(rng) * 0.18;
      const grid = this.cars.slice().sort((a, b) => a.quali - b.quali);
      grid.forEach((c, i) => { c.grid = i + 1; c.cum[0] = i * 0.2; });
      this.grid = grid;

      this.tableCache = new Map();
      this.events = [];
      this.log = [];
      this.sc = null;
      this.scHistory = [];
      this.lastScEnd = -99;
      this.lapLeader = [];
      this.leaderLap = 0;
      this.clock = 0;
      this.flagTime = null;
      this.done = false;
      this.fastest = { time: Infinity, car: null, lap: 0 };
      this.pendingPause = null;

      // Pre-race strategies (computed on practice data).
      this.prePlans = {};
      for (const team of TEAMS) {
        const tables = buildTables(tr, tr.deg * this.degEstimate * team.tyreMgmt);
        this.prePlans[team.id] = planRace(tr, tables, tr.pitLane + team.crew);
      }
      const fuelNeed = this.L * tr.fuelPerLap;
      for (const c of this.cars) {
        if (c.isPlayer && !this.autoPlayer) {
          const s = (cfg.setup && cfg.setup[c.idx]) || {};
          c.startCompound = s.compound || 'M';
          c.fuel = fuelNeed + (s.fuelDelta != null ? s.fuelDelta : 1);
          c.plan = s.plan || null;
        } else {
          const plans = this.prePlans[c.team.id].filter((p) => p.delta < 4).slice(0, 5);
          const weights = plans.map((p) => 1 / (1 + p.delta));
          let r = rng() * weights.reduce((a, b) => a + b, 0), pick = plans[0];
          for (let i = 0; i < plans.length; i++) { r -= weights[i]; if (r <= 0) { pick = plans[i]; break; } }
          c.startCompound = pick.seq[0];
          c.plan = pick;
          c.fuel = fuelNeed + 0.8 + rng() * 0.6;
          c.stopPenalty = rng() * 3;
          c.earlyBias = [0, 0, 0, 1, 1, 2][Math.floor(rng() * 6)];
          c.wetReact = rng() * 0.08;
        }
        c.startFuel = c.fuel;
        this.fitTyre(c, c.startCompound, 1);
      }
      this.log_(0, 'info', `Lights out at ${tr.name}. ${this.L} laps. Track ${this.raceTemp}°C.`);
    }

    // Player choices from the briefing screen: [{compound, fuelDelta, plan}] per car.
    applySetup(setup) {
      const fuelNeed = this.L * this.track.fuelPerLap;
      for (const c of this.playerCars) {
        const s = setup[c.idx] || {};
        c.stints = [];
        c.usedDry = new Set();
        c.wetUsed = false;
        c.startCompound = s.compound || 'M';
        c.fuel = c.startFuel = fuelNeed + (s.fuelDelta != null ? s.fuelDelta : 1);
        c.plan = s.plan || null;
        this.fitTyre(c, c.startCompound, 1);
      }
    }

    // ---- helpers ----
    get playerCars() { return this.cars.filter((c) => c.isPlayer); }
    mateOf(car) { return this.cars.find((c) => c.team === car.team && c !== car); }
    pitLossFor(car, scType) {
      const m = scType === 'SC' ? 0.45 : scType === 'VSC' ? 0.6 : 1;
      return this.track.pitLane * m + car.team.crew;
    }
    knownDeg() { return this.leaderLap >= 5 ? this.degFactor : this.degEstimate; }
    planWearMult(car) { return this.track.deg * this.knownDeg() * car.team.tyreMgmt; }
    tablesFor(car) {
      const key = car.team.id + '|' + this.knownDeg().toFixed(4);
      let t = this.tableCache.get(key);
      if (!t) { t = buildTables(this.track, this.planWearMult(car)); this.tableCache.set(key, t); }
      return t;
    }
    fitTyre(car, c, lap) {
      const last = car.stints[car.stints.length - 1];
      if (last) last.end = lap - 1;
      car.stints.push({ c, start: lap, end: null });
      car.compound = c;
      car.wear = 0;
      car.age = 0;
      if (TYRES[c].dry) car.usedDry.add(c); else car.wetUsed = true;
      car.radio = {};
    }
    log_(t, kind, text, extra) {
      const e = Object.assign({ t, lap: Math.max(1, this.leaderLap), kind, text }, extra || {});
      this.log.push(e);
      if (e.pause && !this.pendingPause) this.pendingPause = e;
      return e;
    }
    ruleOk(car) { return car.wetUsed || car.usedDry.size >= 2; }

    // ---- weather ----
    genWeather() {
      const rng = this.rng, L = this.L, tr = this.track;
      this.weatherEvents = [];
      const add = (real) => {
        const start = 6 + Math.floor(rng() * (L - 18));
        const dur = 5 + Math.floor(rng() * 16);
        this.weatherEvents.push({ start, end: start + dur, intensity: 0.3 + rng() * 0.7, real, p0: 0.45 + rng() * 0.25 });
      };
      if (rng() < tr.rainChance) { add(true); if (rng() < 0.3) add(true); }
      if (tr.rainChance > 0 && rng() < 0.5) add(false);
      this.rainAt = new Float64Array(L + 3);
      for (const e of this.weatherEvents) {
        if (!e.real) continue;
        for (let l = e.start; l < Math.min(e.end, L + 3); l++) this.rainAt[l] = Math.max(this.rainAt[l], e.intensity);
      }
    }
    updateWeather(n, t) {
      const r = this.rainAt[n] || 0, was = this.raining;
      if (r > 0) this.wet = clamp(this.wet + (r - this.wet) * 0.4, 0, 1);
      else this.wet = Math.max(0, this.wet - 0.065);
      this.raining = r;
      if (r > 0 && !was) this.log_(t, 'weather', r > 0.7 ? 'Heavy rain is falling!' : 'Rain has started to fall.', { pause: true, important: true });
      else if (!r && was) this.log_(t, 'weather', 'The rain has stopped. Track will start drying.', { important: true });
    }
    forecast() {
      const n = this.leaderLap, out = [];
      for (let l = n + 1; l <= Math.min(this.L, n + 12); l++) {
        let p = 0.04, intensity = 0;
        for (const e of this.weatherEvents) {
          if (l < e.start || l >= e.end) continue;
          const away = e.start - n;
          let conf;
          if (away > 5) conf = e.p0;
          else if (e.real) conf = 0.9;
          else conf = away > 2 ? 0.25 : 0.05;
          if (conf > p) { p = conf; intensity = e.intensity; }
        }
        out.push({ lap: l, p, heavy: intensity > 0.7 && p > 0.5 });
      }
      return out;
    }

    // ---- Safety car ----
    deploy(type, t, reason) {
      if (this.sc) {
        if (type === 'SC' && this.sc.type === 'VSC') {
          this.sc.type = 'SC';
          this.sc.lapsLeft = 3 + Math.floor(this.rng() * 2);
          this.log_(t, 'rc', `VSC upgraded to SAFETY CAR — ${reason}`, { pause: true, important: true });
        } else this.sc.lapsLeft = Math.max(this.sc.lapsLeft, 2);
        return;
      }
      if (this.flagTime != null || this.leaderLap >= this.L) return;
      const lapsLeft = type === 'SC' ? 3 + Math.floor(this.rng() * 3) : 2 + Math.floor(this.rng() * 2);
      this.sc = { type, lapsLeft, startLap: this.leaderLap };
      this.scHistory.push({ type, start: this.leaderLap, end: null });
      this.log_(t, 'rc', type === 'SC' ? `SAFETY CAR DEPLOYED — ${reason}` : `VIRTUAL SAFETY CAR — ${reason}`,
        { pause: true, important: true, sc: type });
    }

    // ---- main loop ----
    nextAction() {
      let best = null, bt = Infinity;
      for (const c of this.cars) {
        if (c.dnf || c.dnfPending || c.finished) continue;
        const t = c.cum[c.lapsDone];
        if (t < bt) { bt = t; best = c; }
      }
      let ev = null;
      for (const e of this.events) if (e.time < bt) { bt = e.time; ev = e; best = null; }
      return { t: bt, car: best, ev };
    }
    // Advance the race clock by dt seconds. Returns a pause notice if a
    // pausing event occurred (and the clock stops at it), else null.
    advance(dt, stopOnPause) {
      const target = this.clock + dt;
      while (!this.done) {
        const nx = this.nextAction();
        if (nx.t === Infinity) { this.done = true; if (!this.results) this.classify(); break; }
        if (nx.t > target) break;
        this.clock = Math.max(this.clock, nx.t);
        if (nx.ev) {
          this.events.splice(this.events.indexOf(nx.ev), 1);
          nx.ev.fn();
        } else this.lapStart(nx.car);
        if (stopOnPause && this.pendingPause && this.pendingPause.t <= this.clock) {
          const p = this.pendingPause;
          this.pendingPause = null;
          return p;
        }
      }
      if (this.pendingPause && this.pendingPause.t <= target) this.pendingPause = null;
      if (!this.done) this.clock = target;
      return null;
    }
    runToEnd() { while (!this.done) this.advance(600, false); }

    lapStart(car) {
      const k = car.lapsDone, t = car.cum[k];
      if (k === this.L || (this.flagTime != null && t >= this.flagTime)) {
        if (this.flagTime == null) {
          this.flagTime = t;
          this.log_(t, 'rc', `CHEQUERED FLAG — ${car.driver.name} wins for ${car.team.name}!`, { important: true });
        }
        car.finished = true;
        car.finishLaps = k;
        car.finishTime = t;
        if (this.cars.every((c) => c.finished || c.dnf || c.dnfPending)) {
          this.done = true;
          this.classify();
        }
        return;
      }
      this.simulateLap(car, k + 1);
    }

    onLeaderLap(n, t) {
      this.leaderLap = n;
      if (this.sc) {
        this.sc.lapsLeft--;
        if (this.sc.lapsLeft === 0) {
          this.log_(t, 'rc', this.sc.type === 'SC' ? 'Safety Car in this lap.' : 'VSC ending — prepare to race.', { important: true });
        } else if (this.sc.lapsLeft < 0) {
          this.scHistory[this.scHistory.length - 1].end = n - 1;
          this.sc = null;
          this.lastScEnd = n;
          this.log_(t, 'rc', 'GREEN FLAG — racing resumes.', { important: true });
        }
      }
      this.updateWeather(n, t);
      if (n === 5 && Math.abs(this.degFactor / this.degEstimate - 1) > 0.06) {
        const hi = this.degFactor > this.degEstimate;
        this.log_(t, 'radio', `Engineering: tyre deg is running ${hi ? 'HIGHER' : 'LOWER'} than practice (${Math.round((this.degFactor / this.degEstimate - 1) * 100)}%). Plans updated.`, { important: true, team: true });
      }
    }

    aiDecide(car, n) {
      const w = this.wet, c = car.compound;
      if (car.forcePit) return this.bestCompoundNow(car);
      if (TYRES[c].dry && w > 0.2 + car.wetReact) return w > 0.82 ? 'W' : 'I';
      if (c === 'I' && w > 0.9) return 'W';
      if (c === 'W' && w < 0.66) return 'I';
      if (!TYRES[c].dry) {
        if (w < 0.17 - car.wetReact && !this.rainSoon(n, 3)) return this.bestCompoundNow(car);
        return null;
      }
      if (w > 0.12 || car.age < 4) return null;
      const plan = replan(this, car);
      if (!plan || plan.k === null) return null;
      if (plan.k === 0) return plan.seq[0];
      if (car.age >= 8 && plan.k <= car.earlyBias) return plan.seq[0];
      // Cover an undercut from the car just behind.
      if (plan.k <= 4 && car.age >= 8) {
        for (const o of this.cars) {
          if (o === car || !o.pitLaps.has(n - 1)) continue;
          const g = o.cum[n - 2] - car.cum[n - 2];
          if (g > 0 && g < 2.5 && this.rng() < 0.6) return plan.seq[0];
        }
      }
      return null;
    }
    rainSoon(n, laps) {
      for (let l = n; l < n + laps && l < this.rainAt.length; l++) if (this.rainAt[l] > 0) return true;
      return false;
    }
    bestCompoundNow(car) {
      const w = this.wet;
      if (w > 0.82) return 'W';
      if (w > 0.2) return 'I';
      const p = replan(this, car, { mustStop: true });
      return p && p.seq[0] ? p.seq[0] : 'M';
    }
    engineerCall(car) {
      if (car.dnf || car.finished || car.dnfPending) return null;
      const key = car.lapsDone + '|' + (this.sc ? this.sc.type : '') + '|' + car.compound + '|' + this.knownDeg() + '|' + Math.round(this.wet * 20);
      if (car._engKey === key) return car._eng;
      const w = this.wet, c = car.compound;
      let r;
      if (TYRES[c].dry && w > 0.2) r = { text: `Track is too wet for slicks — box for ${w > 0.82 ? 'Wets' : 'Inters'}!`, now: w > 0.82 ? 'W' : 'I', urgent: true };
      else if (c === 'I' && w > 0.88) r = { text: 'Standing water — Full Wets are faster now.', now: 'W', urgent: true };
      else if (c === 'W' && w < 0.66) r = { text: 'Track improving — Inters are the tyre now.', now: 'I', urgent: true };
      else if (!TYRES[c].dry && w < 0.17) {
        const nc = this.bestCompoundNow(car);
        r = { text: `Dry line forming — slicks are faster. Box for ${TYRES[nc].name}s.`, now: nc, urgent: true };
      } else if (!TYRES[c].dry) r = { text: `Stay out on ${TYRES[c].name}s. Watch the radar.`, now: null };
      else if (w > 0.12) r = { text: 'Damp patches — hold position on slicks for now.', now: null };
      else {
        const p = replan(this, car);
        if (!p) r = { text: 'Bring it home.', now: null };
        else if (p.k === null) r = { text: 'No more stops needed — run to the flag.', now: null, plan: p };
        else {
          const seq = p.seq.map((x) => TYRES[x].name).join(' → ');
          const lapTxt = p.k === 0 ? 'BOX THIS LAP' : `Box lap ${p.pits[0]} (${p.k} to go)`;
          r = { text: `${lapTxt} for ${seq}${p.seq.length > 1 ? ` (${p.seq.length}-stop)` : ''}.`, now: p.k === 0 ? p.seq[0] : null, plan: p, next: p.seq[0] };
          if (p.k !== 0 && p.bestNow && p.bestNow.cost - p.cost < 1.2) r.text += ` Pitting now costs only ${(p.bestNow.cost - p.cost).toFixed(1)}s.`;
        }
        if (!this.ruleOk(car)) r.text += ' (A second dry compound is still required.)';
      }
      car._engKey = key;
      car._eng = r;
      return r;
    }

    // Choose the slot behind cars already on lap n (Safety Car queue / rejoin).
    slot(car, n, t, gap, mustFollow) {
      const list = [];
      for (const c of this.cars) if (c !== car && c.cum[n] !== undefined && c.lapsDone >= n) list.push(c);
      list.sort((a, b) => a.cum[n] - b.cum[n]);
      for (const c of list) {
        const x = c.cum[n];
        if (x <= t || (mustFollow && mustFollow(c))) { if (t < x + gap) t = x + gap; }
      }
      return t;
    }

    simulateLap(car, n) {
      const tr = this.track, rng = this.rng, start = car.cum[n - 1];
      if (!this.lapLeader[n]) { this.lapLeader[n] = car; this.onLeaderLap(n, start); }
      const scType = this.sc ? this.sc.type : null;
      car.lapCond[n] = scType;

      // --- pit decision ---
      let pit = null;
      if (n > 1) {
        if (car.isPlayer && !this.autoPlayer) {
          if (car.boxCall && car.boxCall.forLap <= n) pit = car.boxCall.compound;
          else if (car.forcePit) pit = car.boxCompound || this.bestCompoundNow(car);
        } else pit = this.aiDecide(car, n);
      }
      let pitAdd = 0;
      if (pit) {
        let stationary = Math.max(1.9, car.team.crew + gauss(rng) * 0.15);
        let slow = false, stacked = false;
        if (rng() < 0.04) { stationary += 2 + rng() * 6; slow = true; }
        const mate = this.mateOf(car);
        if (mate && mate.pitLaps.has(n) && mate.cum[n - 1] <= start) {
          const wait = mate.cum[n - 1] + mate.lastStationary + 1.2 - start;
          if (wait > 0) { stationary += wait; stacked = true; }
        }
        car.lastStationary = stationary;
        pitAdd = this.pitLossFor(car, scType) - car.team.crew + stationary;
        const from = car.compound;
        car.pits.push({ lap: n - 1, from, to: pit, stationary, slow, stacked, under: scType });
        car.pitLaps.add(n);
        this.fitTyre(car, pit, n);
        car.boxCall = null;
        car.forcePit = false;
        let txt = `${car.code} pits: ${TYRES[from].name} → ${TYRES[pit].name} (${stationary.toFixed(1)}s${slow ? ', SLOW STOP' : ''}${stacked ? ', double-stacked' : ''})`;
        if (scType) txt += ` under ${scType}`;
        this.log_(start + 4, 'pit', txt, { car: car.id, team: car.isPlayer, important: car.isPlayer || slow });
      }

      // --- out of fuel ---
      const mode = MODES[car.mode];
      const burn = tr.fuelPerLap * mode.fuel * (scType ? 0.55 : 1);
      const T = TYRES[car.compound], w = this.wet;
      let lt = tr.base + car.team.pace + car.driver.skill + car.fuel * FUEL_TIME + T.pace + wearLoss(car.wear) +
        wetPenalty(car.compound, w) + w * 6 + mode.pace;
      if (car.age === 0) lt += T.warm;
      if (car.fuel < burn) {
        const f = clamp(car.fuel / burn, 0.05, 0.95);
        this.retire(car, n, start + lt * f, f, 'out of fuel', 'mech');
        return;
      }
      lt += gauss(rng) * 0.18;
      if (rng() < 0.012 + w * 0.03) lt += 0.8 + rng() * 2.5;
      if (n === 1) lt += tr.lap1Extra + gauss(rng) * 0.5 - (car.compound === 'S' ? 0.3 : 0);

      // --- punctures and incidents ---
      if (!scType) {
        if (rng() < punctureRisk(car.wear) + 0.0003) {
          lt += 18 + rng() * 12;
          car.forcePit = true;
          this.log_(start + lt * 0.4, 'rc', `${car.code} has a PUNCTURE and limps back to the pits.`,
            { important: true, team: car.isPlayer, pause: car.isPlayer && !this.autoPlayer });
          if (rng() < 0.25) this.events.push({ time: start + lt * 0.4, fn: () => this.deploy('VSC', start + lt * 0.4, 'debris on track') });
        }
        let ir = tr.incidentRate * (n === 1 ? 6 : 1) * (1 + 3 * w);
        if (T.dry && w > 0.25) ir *= 1 + (w - 0.25) * 40;
        if (car.compound === 'I' && w > 0.85) ir *= 3;
        if (car.mode === 'push') ir *= 1.4;
        const roll = rng();
        if (roll < ir * 0.7) {
          const f = 0.1 + rng() * 0.8;
          this.retire(car, n, start + lt * f, f, 'crashed out', 'crash');
          return;
        } else if (roll < ir) {
          lt += 5 + rng() * 10;
          this.log_(start + lt * 0.5, 'rc', `${car.code} spins! Recovers and continues.`, { team: car.isPlayer, important: car.isPlayer });
        }
        if (rng() < 0.00035 * car.team.reliability) {
          const f = 0.1 + rng() * 0.8;
          this.retire(car, n, start + lt * f, f, ['engine failure', 'hydraulics', 'gearbox failure', 'power unit issue'][Math.floor(rng() * 4)], 'mech');
          return;
        }
      }

      // --- lap end time with traffic / safety car ---
      let t, held = false;
      if (scType === 'VSC') {
        t = start + tr.base * 1.35 + gauss(rng) * 0.1 + pitAdd;
        t = this.slot(car, n, t, 0.2);
      } else if (scType === 'SC') {
        const anyAhead = this.cars.some((c) => c !== car && c.cum[n] !== undefined && c.lapsDone >= n);
        if (!anyAhead) t = start + tr.base * 1.4;
        else {
          t = start + tr.base * 1.18;
          t = this.slot(car, n, t, 0.6 + rng() * 0.45, (c) => c.cum[n - 1] < start && !c.pitLaps.has(n));
        }
        if (pitAdd) t = this.slot(car, n, t + pitAdd, 0.6 + rng() * 0.45);
      } else {
        const T0 = start + lt + pitAdd;
        t = T0;
        if (pit) t = this.slot(car, n, t, 0.25);
        else {
          const aheadOf = (ref) => {
            let A = null;
            for (const c of this.cars) {
              if (c === car || c.cum[n] === undefined || c.lapsDone < n || c.pitLaps.has(n)) continue;
              const cs = c.cum[n - 1];
              if (cs < ref && (!A || cs > A.cum[n - 1])) A = c;
            }
            return A;
          };
          const A = aheadOf(start);
          if (A && T0 < A.cum[n] + 0.4) {
            const gapStart = start - A.cum[n - 1];
            const drs = gapStart < 1.0 && n >= 3 && n >= this.lastScEnd + 2;
            const diff = A.lapPace[n] - lt;
            const score = diff + (drs ? 0.45 : 0) - tr.overtake * (n === 1 ? 0.5 : 1) + (car.mode === 'push' ? 0.1 : 0) - (A.mode === 'push' ? 0.1 : 0);
            const p = 1 / (1 + Math.exp(-score / 0.3));
            if (rng() < p) {
              t = Math.min(T0, A.cum[n] - 0.1);
              A.cum[n] += 0.2;
              A.lapTime[n] += 0.2;
              const B = aheadOf(A.cum[n - 1]);
              if (B && t < B.cum[n] + 0.3) { t = B.cum[n] + 0.3 + rng() * 0.2; held = true; }
              if (car.isPlayer || A.isPlayer) {
                this.log_(t, 'pass', `${car.code} passes ${A.code}${car.isPlayer ? '' : ` — ${A.code} loses a place`}`, { team: true });
              }
            } else {
              t = A.cum[n] + 0.25 + rng() * 0.35;
              held = true;
            }
          }
        }
      }
      car.cum[n] = t;
      car.lapsDone = n;
      car.lapPace[n] = lt;
      car.lapTime[n] = t - start;
      if (!pit && !scType && n > 1 && car.lapTime[n] < car.best) car.best = car.lapTime[n];
      if (!pit && !scType && n > 1 && car.lapTime[n] < this.fastest.time) this.fastest = { time: car.lapTime[n], car, lap: n };

      // --- tyre wear & fuel ---
      const inc = T.wear * tr.deg * this.degFactor * car.team.tyreMgmt * mode.wear * fuelWear(car.fuel) *
        wetWearMult(car.compound, w) * (scType ? 0.35 : 1) * (held ? 1.06 : 1);
      car.wear += inc;
      if (!scType) car.wearRate = inc;
      car.fuel -= burn;
      car.age++;
      if (car.isPlayer && !this.autoPlayer) this.playerRadio(car, t);
    }

    playerRadio(car, t) {
      const r = car.radio;
      if (car.wear > 70 && !r.w70 && TYRES[car.compound].dry) {
        r.w70 = true;
        this.log_(t, 'radio', `${car.code}: "Tyres are going off, I'm losing the rear!"`, { team: true, important: true });
      }
      if (car.wear > 85 && !r.w85) {
        r.w85 = true;
        this.log_(t, 'radio', `${car.code}: "No grip at all! These tyres are finished — box me!"`, { team: true, important: true });
      }
      const rem = this.L - car.lapsDone;
      const proj = car.fuel - rem * this.track.fuelPerLap;
      if (proj < -0.2 && rem > 0 && !r.fuel) {
        r.fuel = true;
        this.log_(t, 'radio', `Engineering: ${car.code} fuel is ${proj.toFixed(1)} kg short of the flag — lift and coast needed.`, { team: true, important: true });
      }
      if (proj > 0.3) r.fuel = false;
    }

    retire(car, n, time, f, reason, kind) {
      car.dnfPending = { time, f, lap: n, start: car.cum[n - 1], reason };
      car.lapCond[n] = this.sc ? this.sc.type : null;
      this.events.push({
        time,
        fn: () => {
          car.dnf = { lap: n, time, f, reason, completed: n - 1 };
          car.dnfPending = null;
          this.log_(time, 'rc', `${car.code} (${car.team.name}) is OUT — ${reason}.`,
            { important: true, team: car.isPlayer, pause: car.isPlayer && !this.autoPlayer });
          if (this.cars.every((c) => c.finished || c.dnf || c.dnfPending)) { this.done = true; this.classify(); return; }
          const r = this.rng();
          if (kind === 'crash') {
            if (r < this.track.scBias) this.deploy('SC', time, `${car.code} crashed`);
            else if (r < this.track.scBias + (1 - this.track.scBias) * 0.7) this.deploy('VSC', time, `${car.code} stopped on track`);
          } else if (r < 0.5) this.deploy('VSC', time, `${car.code} stopped on track`);
        },
      });
    }

    // ---- player controls ----
    // Fraction of the current lap a car has covered at the race clock.
    progress(car) {
      const now = this.clock;
      if (car.dnf) return { lap: car.dnf.lap, frac: car.dnf.f, out: true };
      if (car.dnfPending) {
        const p = car.dnfPending;
        return { lap: p.lap, frac: Math.min(p.f, (now - p.start) / ((p.time - p.start) / p.f)), out: false };
      }
      if (car.finished) return { lap: car.finishLaps, frac: 1, done: true };
      let k = car.lapsDone;
      if (k === 0) return { lap: 0, frac: 0 };
      if (car.cum[k] > now) {
        const s = car.cum[k - 1], e = car.cum[k];
        return { lap: k, frac: clamp((now - s) / (e - s), 0, 1), inPit: car.pitLaps.has(k), s, e };
      }
      return { lap: k + 1, frac: 0 };
    }
    callBox(car, compound) {
      if (car.dnf || car.finished || car.dnfPending) return null;
      const pr = this.progress(car);
      const late = pr.frac > 0.93;
      const forLap = car.lapsDone + (late ? 2 : 1);
      if (forLap > this.L) return null;
      car.boxCall = { forLap, compound };
      return { forLap, late };
    }
    cancelBox(car) { car.boxCall = null; }

    // Projected rejoin position if the car boxes at the end of its current lap.
    pitRejoin(car) {
      if (car.dnf || car.finished || car.dnfPending) return null;
      const k = car.lapsDone;
      const scType = this.sc ? this.sc.type : null;
      const loss = this.pitLossFor(car, scType) + 0.6;
      const mine = car.cum[k] + loss;
      const others = [];
      for (const c of this.cars) {
        if (c === car || c.dnf || c.dnfPending) continue;
        let x;
        if (c.cum[k] !== undefined) x = c.cum[k];
        else if (c.finished) continue;
        else {
          const last = c.lapsDone;
          const avg = c.lapTime[last] || this.track.base;
          x = c.cum[last] + avg * (k - last);
        }
        others.push({ c, x });
      }
      others.sort((a, b) => a.x - b.x);
      let pos = 1, ahead = null, behind = null;
      for (const o of others) {
        if (o.x < mine) { pos++; ahead = o; } else { behind = o; break; }
      }
      return { pos, loss, ahead: ahead && { code: ahead.c.code, gap: mine - ahead.x }, behind: behind && { code: behind.c.code, gap: behind.x - mine } };
    }

    // ---- timing ----
    standings() {
      const now = this.clock;
      const rows = this.cars.map((c) => {
        let laps, tx;
        if (c.finished) { laps = c.finishLaps; tx = c.finishTime; }
        else if (c.dnf) { laps = c.dnf.completed; tx = Infinity; }
        else {
          let k = c.lapsDone;
          while (k > 0 && !(c.cum[k] <= now)) k--;
          laps = k;
          tx = c.cum[k];
        }
        return { car: c, laps, tx, out: !!c.dnf };
      });
      rows.sort((a, b) => (a.out - b.out) || (b.laps - a.laps) || (a.tx - b.tx));
      const lead = rows[0];
      rows.forEach((r, i) => {
        r.pos = i + 1;
        if (r.out) { r.gap = 'OUT'; r.int = 'OUT'; return; }
        r.gapS = this.gapBetween(lead, r);
        r.gap = i === 0 ? (lead.laps ? 'Leader' : '—') : fmtGap(r.gapS);
        r.int = i === 0 ? '—' : fmtGap(this.gapBetween(rows[i - 1], r));
      });
      return rows;
    }
    gapBetween(a, b) {
      if (b.laps <= 0) return { s: b.car.cum[0] - a.car.cum[0] };
      const k = b.laps;
      const ta = a.car.cum[k];
      let lapsDown = 0;
      for (let j = k + 1; j <= a.laps; j++) if (a.car.cum[j] <= b.tx) lapsDown++;
      if (lapsDown > 0) return { laps: lapsDown };
      return { s: b.tx - ta };
    }

    // ---- results ----
    classify() {
      const fin = this.cars.filter((c) => c.finished).sort((a, b) => (b.finishLaps - a.finishLaps) || (a.finishTime - b.finishTime));
      const dnf = this.cars.filter((c) => !c.finished).sort((a, b) => ((b.dnf ? b.dnf.completed : 0) - (a.dnf ? a.dnf.completed : 0)));
      const winner = fin[0];
      const res = [];
      const legal = fin.filter((c) => this.ruleOk(c)), dsq = fin.filter((c) => !this.ruleOk(c));
      legal.forEach((c, i) => {
        let gap;
        if (i === 0) gap = fmtTime(c.finishTime);
        else if (c.finishLaps < winner.finishLaps) gap = `+${winner.finishLaps - c.finishLaps} lap${winner.finishLaps - c.finishLaps > 1 ? 's' : ''}`;
        else gap = '+' + (c.finishTime - winner.finishTime).toFixed(3);
        res.push({ car: c, pos: i + 1, gap, points: POINTS[i] || 0, status: 'FIN' });
      });
      for (const c of dsq) res.push({ car: c, pos: null, gap: 'DSQ — one compound only', points: 0, status: 'DSQ' });
      for (const c of dnf) res.push({ car: c, pos: null, gap: 'DNF — ' + (c.dnf ? c.dnf.reason : 'retired'), points: 0, status: 'DNF' });
      for (const r of res) {
        const last = r.car.stints[r.car.stints.length - 1];
        if (last && last.end == null) last.end = r.car.finished ? r.car.finishLaps : (r.car.dnf ? r.car.dnf.lap : this.L);
      }
      this.results = res;
      // Lap-by-lap positions for the chart.
      this.posHistory = {};
      for (const c of this.cars) this.posHistory[c.id] = [c.grid];
      for (let k = 1; k <= this.L; k++) {
        const list = this.cars.filter((c) => c.cum[k] !== undefined && c.lapsDone >= k).sort((a, b) => a.cum[k] - b.cum[k]);
        list.forEach((c, i) => { this.posHistory[c.id][k] = i + 1; });
      }
    }
  }

  function fmtGap(g) {
    if (!g) return '';
    if (g.laps) return `+${g.laps} LAP${g.laps > 1 ? 'S' : ''}`;
    const s = Math.max(0, g.s);
    return '+' + s.toFixed(s < 60 ? 3 : 1);
  }
  function fmtTime(s) {
    if (!isFinite(s)) return '—';
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const ss = sec.toFixed(3).padStart(6, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  }

  PW.Sim = { Race, MODES, buildTables, planRace, replan, wearLoss, wetPenalty, fmtTime, fmtGap, CLIFF, makeRng };
})(typeof window !== 'undefined' ? window : globalThis);

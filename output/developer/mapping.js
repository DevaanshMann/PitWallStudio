// Pit Wall — sim time → track position for the broadcast map. Pure functions, no page access.
// Built from: tasks/in-progress/23-developer-build-weekend.md,
//   output/race-engineer/track-mapping-v2.md (12 active cars, lap_time_scale_s, SC/VSC gaps, retirements,
//   lapped count) and track-mapping.md (unchanged v1 geometry rules: p_i, pit lane r/delay_s/P_s,
//   fastest-lap history), output/game-designer/design-doc-v8.md §3.5 (circuit and pit-lane geometry).
// Reads sim state only; never writes to it and never draws random numbers.
(function (root) {
  'use strict';

  // Design §3.5: normalised (x, y), y down. Circuit P0..P21 (closed), pit lane Q0..Q4.
  const CIRCUIT = [
    [0.30, 0.85], [0.78, 0.85], [0.88, 0.80], [0.90, 0.68], [0.82, 0.60], [0.86, 0.48], [0.92, 0.36],
    [0.90, 0.22], [0.80, 0.15], [0.68, 0.20], [0.60, 0.32], [0.50, 0.36], [0.42, 0.28], [0.34, 0.32],
    [0.22, 0.22], [0.10, 0.24], [0.06, 0.36], [0.10, 0.50], [0.20, 0.56], [0.16, 0.70], [0.10, 0.80],
    [0.16, 0.86],
  ];
  const PIT_LANE = [[0.12, 0.82], [0.15, 0.91], [0.30, 0.93], [0.55, 0.93], [0.62, 0.85]];
  const pitEntryFraction = 0.9363;
  const pitExitFraction = 0.1036;
  const PIT_BOX_R = 0.4086;

  function polyline(points, closed) {
    const pts = closed ? points.concat([points[0]]) : points;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    return { pts, cum, length: cum[cum.length - 1] };
  }

  const circuitPath = polyline(CIRCUIT, true);
  const lanePath = polyline(PIT_LANE, false);

  // Walks fraction f ∈ [0,1] of the arc length.
  function pointAt(path, f) {
    const d = Math.min(Math.max(f, 0), 1) * path.length;
    let i = 1;
    while (i < path.cum.length - 1 && path.cum[i] < d) i++;
    const seg = path.cum[i] - path.cum[i - 1];
    const t = seg === 0 ? 0 : (d - path.cum[i - 1]) / seg;
    const a = path.pts[i - 1];
    const b = path.pts[i];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  const frac = (x) => x - Math.floor(x);

  function multiplier(params, flag) {
    return flag === 'SC' ? params.sc_lap_multiplier : flag === 'VSC' ? params.vsc_lap_multiplier : 1;
  }

  // lap_time_scale_s for the lap being animated (race.lap + 1): the leader's latest lap without pit or
  // puncture time, rescaled from that lap's flag multiplier to the running lap's (BUILD_NOTES M-8).
  // Before lap 1: base_lap_s × the lap-1 flag multiplier.
  function lapTimeScale(race, params) {
    const running = Math.min(race.lap + 1, race.race_laps);
    const runningFlag = race.windows.find((w) => running >= w.start && running <= w.end);
    const mRun = multiplier(params, runningFlag ? runningFlag.kind : 'GREEN');
    const leader = race.cars[race.active_order[0]];
    if (race.lap === 0 || !leader || leader.clean_lap_s === null) return params.base_lap_s * mRun;
    const lastFlag = leader.lap_flags[leader.lap_flags.length - 1];
    return leader.clean_lap_s * mRun / multiplier(params, lastFlag);
  }

  function gapS(race, slot) {
    return Math.max(0, race.cars[slot].cum_s - race.cars[race.active_order[0]].cum_s);
  }

  // interval_s to the car ahead in active_order; null for the leader (shown as LEAD).
  function intervalS(race, slot) {
    const j = race.active_order.indexOf(slot);
    return j <= 0 ? null : race.cars[slot].cum_s - race.cars[race.active_order[j - 1]].cum_s;
  }

  // Lapped count floor(gap_s / lap_time_scale_s).
  function lapsDown(race, slot, scale) {
    return Math.floor(gapS(race, slot) / scale);
  }

  // fastestLap_s / fastestSlot over completed green-flag laps (BUILD_NOTES M-9). Ties keep the earlier
  // lap, then the lower slot.
  function fastestLap(race) {
    let best = null;
    for (let lap = 0; lap < race.lap; lap++) {
      for (const car of race.cars) {
        const t = car.lap_times[lap];
        if (t !== undefined && car.lap_flags[lap] === 'GREEN' && !car.stop_log.some((s) => s.lap === lap + 1) &&
            (best === null || t < best.fastestLap_s)) {
          best = { fastestLap_s: t, fastestSlot: car.slot, lap: lap + 1 };
        }
      }
    }
    return best;
  }

  // The stop being animated for a car: pending in-lap (box_call) or a recorded stop that may still be
  // on the lane (this lap or the one before, for cars far behind the leader). P_s is the charged loss.
  function stopState(race, car, params) {
    const n = race.lap + 1;
    if (car.box_call && n < race.race_laps) {
      const w = race.windows.find((x) => n >= x.start && n <= x.end);
      const flag = w ? w.kind : 'GREEN';
      const loss = flag === 'SC' ? params.sc_pit_loss_s : flag === 'VSC' ? params.vsc_pit_loss_s : params.pit_loss_s;
      return { lap: n, loss, pending: true };
    }
    for (let i = car.stop_log.length - 1; i >= 0; i--) {
      const s = car.stop_log[i];
      if (s.lap >= race.lap - 1) return { lap: s.lap, loss: s.loss, pending: false };
    }
    return null;
  }

  // p_i and screen geometry for one active car at render clock alpha ∈ [0,1).
  function placeCar(race, params, slot, alpha, L) {
    const car = race.cars[slot];
    const gap = gapS(race, slot);
    const down = Math.floor(gap / L);
    const st = stopState(race, car, params);
    if (st) {
      // Unwrapped no-stop progress; the pit lane spans pitEntryFraction of the in-lap to
      // pitExitFraction of the next lap, and delay_s = r * P_s is spread across it.
      const gapNoStop = st.pending ? gap : gap - st.loss;
      const u = race.lap + alpha - gapNoStop / L;
      const entry = st.lap - 1 + pitEntryFraction;
      const span = 1 - pitEntryFraction + pitExitFraction;
      const extra = st.loss / L;
      if (u >= entry && u < entry + span + extra) {
        const r = (u - entry) / (span + extra);
        const delay_s = r * st.loss;
        return { slot, p: frac(u - delay_s / L), onPitLane: true, r, delay_s, P_s: st.loss, xy: pointAt(lanePath, r), lapsBehind: down };
      }
      if (u < entry) return { slot, p: frac(u), onPitLane: false, xy: pointAt(circuitPath, frac(u)), lapsBehind: down };
    }
    const p = frac(alpha - gap / L);
    return { slot, p, onPitLane: false, xy: pointAt(circuitPath, p), lapsBehind: down };
  }

  // Everything the map draws for the lap being animated (race.lap + 1) at alpha. Retired cars have no dot.
  function placeAll(race, params, alpha) {
    const L = lapTimeScale(race, params);
    const cars = race.active_order.map((slot) => placeCar(race, params, slot, alpha, L));
    const n = race.lap + 1;
    const scOnTrack = !race.finished && race.windows.some((w) => w.kind === 'SC' && n >= w.start && n <= w.end);
    const leader = cars[0];
    return {
      lap_time_scale_s: L,
      cars,
      sc: scOnTrack && leader ? { p: leader.p, xy: pointAt(circuitPath, leader.p) } : null,
    };
  }

  const api = {
    CIRCUIT, PIT_LANE, pitEntryFraction, pitExitFraction, PIT_BOX_R, circuitPath, lanePath, pointAt, frac,
    lapTimeScale, gapS, intervalS, lapsDown, fastestLap, stopState, placeCar, placeAll,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PitWallMapping = api;
})(globalThis);

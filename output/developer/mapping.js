// Pit Wall — sim time → track position for the broadcast map. Pure functions, no page access.
// Built from: tasks/in-progress/16-developer-build-broadcast.md,
//   output/race-engineer/track-mapping.md (all formulas: L_map, p_i, pit lane r/delay_s/P_s, SC marker,
//   interval_s, gap_s, fastestLap_s/fastestSlot, sc_in_this_lap),
//   output/game-designer/design-doc-v4.md §3.5 (circuit and pit-lane geometry, Appendix B fractions).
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

  // Pit loss the sim charged on `lap` for this car (sc_pit_loss_s on SC laps).
  function chargedPitLoss(race, car, lap) {
    return car.scPitLaps.includes(lap) ? race.params.sc_pit_loss_s : race.params.pit_loss_s;
  }

  // L_map: leader's latest lap minus any pit loss on it; base_lap_s before the first lap.
  function mapLapTime(race) {
    if (race.lap === 0) return race.params.base_lap_s;
    const leader = race.cars[race.order[0]];
    return leader.lastLap - (leader.pitThisLap ? chargedPitLoss(race, leader, race.lap) : 0);
  }

  function gapS(race, slot) {
    return Math.max(0, race.cars[slot].cum - race.cars[race.order[0]].cum);
  }

  // interval_s to the car ahead in race.order; null for the leader.
  function intervalS(race, slot) {
    const j = race.order.indexOf(slot);
    return j === 0 ? null : race.cars[slot].cum - race.cars[race.order[j - 1]].cum;
  }

  // fastestLap_s / fastestSlot over all completed laps. Ties keep the earlier lap (then lower slot).
  function fastestLap(race) {
    let best = null;
    for (let lap = 0; lap < race.lap; lap++) {
      for (const car of race.cars) {
        const t = car.lapTimes[lap];
        if (t !== undefined && (best === null || t < best.fastestLap_s)) best = { fastestLap_s: t, fastestSlot: car.slot, lap: lap + 1 };
      }
    }
    return best;
  }

  function scInThisLap(race, n) {
    return race.scStart !== null && n >= race.scStart && n <= race.scEnd && n === race.scEnd;
  }

  // The stop being animated for a car: pending in-lap (boxCall) or a recorded pit lap that may still
  // be on the lane (this lap or the one before, for cars far behind the leader).
  function stopState(race, car) {
    const n = race.lap + 1;
    if (car.boxCall !== null && n < race.raceLaps) {
      const sc = race.scStart !== null && n >= race.scStart && n <= race.scEnd;
      return { lap: n, loss: sc ? race.params.sc_pit_loss_s : race.params.pit_loss_s, pending: true };
    }
    for (let i = car.pitLaps.length - 1; i >= 0; i--) {
      const s = car.pitLaps[i];
      if (s >= race.lap - 1) return { lap: s, loss: chargedPitLoss(race, car, s), pending: false };
    }
    return null;
  }

  // p_i and screen geometry for one car at render clock alpha ∈ [0,1).
  function placeCar(race, slot, alpha, L) {
    const car = race.cars[slot];
    const gap = gapS(race, slot);
    const lapsBehind = Math.floor(gap / L);
    const st = stopState(race, car);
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
        return { slot, p: frac(u - delay_s / L), onPitLane: true, r, delay_s, P_s: st.loss, xy: pointAt(lanePath, r), lapsBehind };
      }
      if (u < entry) return { slot, p: frac(u), onPitLane: false, xy: pointAt(circuitPath, frac(u)), lapsBehind };
    }
    const p = frac(alpha - gap / L);
    return { slot, p, onPitLane: false, xy: pointAt(circuitPath, p), lapsBehind };
  }

  // Everything the map draws for the lap being animated (lap race.lap + 1) at alpha.
  function placeAll(race, alpha) {
    const L = mapLapTime(race);
    const cars = race.cars.map((c) => placeCar(race, c.slot, alpha, L));
    const n = race.lap + 1;
    const scOnTrack = !race.finished && race.scStart !== null && n >= race.scStart && n <= race.scEnd;
    const leader = cars[race.order[0]];
    return {
      L_map: L,
      cars,
      sc: scOnTrack ? { p: leader.p, xy: pointAt(circuitPath, leader.p) } : null,
    };
  }

  const api = {
    CIRCUIT, PIT_LANE, pitEntryFraction, pitExitFraction, PIT_BOX_R, circuitPath, lanePath, pointAt, frac,
    mapLapTime, gapS, intervalS, fastestLap, scInThisLap, stopState, placeCar, placeAll, chargedPitLoss,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PitWallMapping = api;
})(globalThis);

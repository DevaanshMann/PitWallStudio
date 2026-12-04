// Track map: a smoothed closed circuit drawn on a canvas, with cars placed by
// how far through their current lap they are.
(function (root) {
  'use strict';
  const PW = root.PW || (root.PW = {});
  const { TYRES } = PW.DATA;

  const PIT_SPAN = 0.07; // share of the lap the pit lane runs alongside

  // Closed Catmull-Rom spline through the control points, resampled to
  // equal arc length so fractions map to distance along the lap.
  function buildPath(pts, samples) {
    const raw = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      for (let s = 0; s < 40; s++) {
        const t = s / 40, t2 = t * t, t3 = t2 * t;
        raw.push([
          0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    raw.push(raw[0]);
    const len = [0];
    for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const total = len[len.length - 1];
    const out = [];
    let j = 0;
    for (let i = 0; i < samples; i++) {
      const d = (i / samples) * total;
      while (len[j + 1] < d) j++;
      const f = (d - len[j]) / (len[j + 1] - len[j] || 1);
      out.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f]);
    }
    return out;
  }

  class TrackView {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.samples = 800;
      this.drops = [];
    }
    setTrack(track) {
      this.track = track;
      this.path = buildPath(track.shape, this.samples);
      // Clockwise or anticlockwise decides which side the pit lane sits on.
      let area = 0;
      for (let i = 0; i < this.path.length; i++) {
        const a = this.path[i], b = this.path[(i + 1) % this.path.length];
        area += a[0] * b[1] - b[0] * a[1];
      }
      this.inner = area > 0 ? 1 : -1;
      this.resize();
    }
    resize() {
      const c = this.canvas, r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      this.w = Math.max(200, r.width);
      this.h = Math.max(150, r.height);
      c.width = Math.round(this.w * dpr);
      c.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pad = 28;
      this.sx = (this.w - 2 * pad);
      this.sy = (this.h - 2 * pad);
      this.pad = pad;
    }
    xy(p) { return [this.pad + p[0] * this.sx, this.pad + p[1] * this.sy]; }
    at(frac) {
      const f = ((frac % 1) + 1) % 1;
      const i = f * this.samples, i0 = Math.floor(i) % this.samples, i1 = (i0 + 1) % this.samples, t = i - Math.floor(i);
      const a = this.path[i0], b = this.path[i1];
      const p = this.xy([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      const pa = this.xy(a), pb = this.xy(b);
      const ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
      return { x: p[0], y: p[1], ang };
    }
    pitAt(u) {
      // Pit lane runs parallel to the start/finish straight, offset inward.
      const f = -0.02 + u * (PIT_SPAN + 0.02);
      const p = this.at(f), off = 11 * this.inner;
      return { x: p.x - Math.sin(p.ang) * off, y: p.y + Math.cos(p.ang) * off, ang: p.ang };
    }

    // Where a car is drawn right now.
    carPos(race, car) {
      const pr = race.progress(car);
      if (pr.lap === 0) return { ...this.at(-car.grid * 0.0045), grid: true };
      if (pr.done) return null;
      if (pr.inPit) {
        const stop = car.pits.find((p) => p.lap === pr.lap - 1);
        const laneT = race.pitLossFor(car, pr.lap && car.lapCond[pr.lap]) - car.team.crew + race.track.base * PIT_SPAN;
        const tot = laneT + (stop ? stop.stationary : 2.5);
        const el = race.clock - pr.s;
        if (el < tot) {
          const st = stop ? stop.stationary : 2.5, half = (tot - st) / 2;
          const u = el < half ? 0.5 * el / half : el < half + st ? 0.5 : 0.5 + 0.5 * (el - half - st) / half;
          return { ...this.pitAt(u), pit: true };
        }
        const f = PIT_SPAN + (1 - PIT_SPAN) * ((el - tot) / Math.max(1, pr.e - pr.s - tot));
        return this.at(f);
      }
      return { ...this.at(pr.frac), out: pr.out };
    }

    draw(race, opts) {
      const ctx = this.ctx, w = this.w, h = this.h;
      const css = getComputedStyle(document.documentElement);
      const col = (n) => css.getPropertyValue(n).trim();
      ctx.clearRect(0, 0, w, h);
      const wet = race ? race.wet : 0;
      const sc = race && race.sc ? race.sc.type : null;

      // circuit
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      const trace = () => {
        ctx.beginPath();
        this.path.forEach((p, i) => { const [x, y] = this.xy(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.closePath();
      };
      trace();
      ctx.strokeStyle = sc ? col('--flag-yellow') : col('--track-edge');
      ctx.lineWidth = 18;
      ctx.globalAlpha = sc ? 0.55 : 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
      trace();
      ctx.strokeStyle = wet > 0.05 ? mix(col('--track'), '#2d5d8c', Math.min(1, wet * 1.2)) : col('--track');
      ctx.lineWidth = 13;
      ctx.stroke();

      // pit lane
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) { const p = this.pitAt(i / 20); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
      ctx.strokeStyle = col('--pitlane');
      ctx.lineWidth = 4;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      // start / finish line
      const sf = this.at(0);
      ctx.save();
      ctx.translate(sf.x, sf.y);
      ctx.rotate(sf.ang + Math.PI / 2);
      for (let i = -3; i < 3; i++) for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#fff' : '#111';
        ctx.fillRect(i * 2.5, j * 2.5 - 2.5, 2.5, 2.5);
      }
      ctx.restore();

      if (!race) return;

      // rain
      if (race.raining > 0 && !opts.reducedMotion) {
        const n = Math.round(40 + race.raining * 120);
        while (this.drops.length < n) this.drops.push({ x: Math.random() * w, y: Math.random() * h, v: 4 + Math.random() * 4 });
        this.drops.length = n;
        ctx.strokeStyle = 'rgba(150,190,255,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const d of this.drops) {
          d.y += d.v; d.x -= d.v * 0.25;
          if (d.y > h) { d.y = -10; d.x = Math.random() * w * 1.2; }
          ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 2, d.y - 8);
        }
        ctx.stroke();
      }

      // cars: others first, player cars on top
      const order = race.cars.slice().sort((a, b) => (a.isPlayer - b.isPlayer));
      let leaderPos = null;
      const standings = opts.standings;
      if (standings && standings[0] && !race.flagTime) leaderPos = this.carPos(race, standings[0].car);
      for (const car of order) {
        if (car.dnf && race.clock - car.dnf.time > race.track.base * 1.5) continue;
        const p = this.carPos(race, car);
        if (!p) continue;
        const r = car.isPlayer ? 7 : 5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = car.dnf ? '#555' : car.team.color;
        ctx.fill();
        ctx.lineWidth = car.isPlayer ? 2.5 : 1;
        ctx.strokeStyle = car.isPlayer ? '#fff' : 'rgba(0,0,0,0.6)';
        ctx.stroke();
        if (car.isPlayer || opts.labels) {
          ctx.font = `${car.isPlayer ? 700 : 500} ${car.isPlayer ? 12 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          const label = car.dnf ? car.code + ' OUT' : car.code;
          const tw = ctx.measureText(label).width;
          const lx = p.x + 9, ly = p.y - 9;
          ctx.fillStyle = 'rgba(8,10,16,0.82)';
          ctx.fillRect(lx - 3, ly - 11, tw + 6, 15);
          ctx.fillStyle = car.isPlayer ? '#fff' : '#cdd3de';
          ctx.fillText(label, lx, ly);
        }
      }
      // safety car leads the queue
      if (sc === 'SC' && leaderPos && !leaderPos.pit && !leaderPos.grid) {
        const pr = race.progress(standings[0].car);
        const s = this.at(pr.frac + 0.02);
        ctx.beginPath();
        ctx.arc(s.x, s.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = col('--flag-yellow');
        ctx.fill();
        ctx.font = '700 9px ui-monospace, monospace';
        ctx.fillStyle = '#111';
        ctx.fillText('SC', s.x - 6, s.y + 3);
      }
    }
  }

  function mix(a, b, t) {
    const pa = hex(a), pb = hex(b);
    if (!pa || !pb) return a;
    return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
  }
  function hex(h) {
    const m = /^#?([0-9a-f]{6})$/i.exec(h);
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }

  // Small static preview used on the circuit cards.
  function trackThumb(track, w, h) {
    const path = buildPath(track.shape, 300);
    const d = path.map((p, i) => `${i ? 'L' : 'M'}${(6 + p[0] * (w - 12)).toFixed(1)},${(6 + p[1] * (h - 12)).toFixed(1)}`).join('') + 'Z';
    const s = path[0];
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/>` +
      `<circle cx="${(6 + s[0] * (w - 12)).toFixed(1)}" cy="${(6 + s[1] * (h - 12)).toFixed(1)}" r="4" fill="var(--accent)"/></svg>`;
  }

  PW.Render = { TrackView, trackThumb, TYRES };
})(window);

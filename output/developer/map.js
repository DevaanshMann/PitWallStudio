// Pit Wall — SVG track map rendering. Positions come only from mapping.js (track-mapping-v2.md).
// Built from: tasks/in-progress/23-developer-build-weekend.md,
//   output/game-designer/design-doc-v8.md §3.5 (geometry, drawn elements), §3.6 (markers, labels, tooltips,
//   SC marker), §3.6a (12 cars, hollow car-B dots, retired cars have no dot), §3.2a (yellow track outline
//   under SC / VSC), §10 / §10a (motion; halo pulse and outline transition are CSS, off under reduced motion).
(function () {
  'use strict';

  const M = globalThis.PitWallMapping;
  const B = globalThis.PitWallBroadcast;
  const NS = 'http://www.w3.org/2000/svg';
  const SCALE = 1000;

  // §3.5 / §3.6 drawing constants (viewBox units).
  const STYLE = {
    background: '#10161E',
    track: { colour: '#66738C', width: 14, SC: '#FFB020', VSC: '#FFD23F' },
    pitLane: { colour: '#5F6B80', width: 6, dash: '14 10' },
    sf: { colour: '#F1F4F8', width: 4, halfLength: 12 },
    muted: '#A9B3C1',
    labelColour: '#F1F4F8',
    rival: { r: 11, outline: 2, hollow: 4 },
    player: { r: 15, ring: 3, halo: 26, haloStroke: 2 },
    labelSize: 18,
    labelOffset: 16,
    labelMinDistance: 30,
    sc: { w: 44, h: 26, rx: 6, fill: '#FFB020', text: '#111111' },
  };

  const pt = ([x, y]) => [x * SCALE, y * SCALE];
  const pointsAttr = (list) => list.map((p) => pt(p).join(',')).join(' ');

  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }

  function create(container) {
    const svg = el('svg', { viewBox: '0 100 1000 880', preserveAspectRatio: 'xMidYMid meet', role: 'img',
      'aria-label': 'Track map of the Port Aurelia circuit' });
    el('rect', { x: 0, y: 100, width: 1000, height: 880, fill: STYLE.background }, svg);
    el('polyline', { points: pointsAttr(M.PIT_LANE), fill: 'none', stroke: STYLE.pitLane.colour,
      'stroke-width': STYLE.pitLane.width, 'stroke-dasharray': STYLE.pitLane.dash, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    const track = el('polygon', { class: 'track', points: pointsAttr(M.CIRCUIT), fill: 'none', stroke: STYLE.track.colour,
      'stroke-width': STYLE.track.width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    const [sx, sy] = pt(M.CIRCUIT[0]);
    el('line', { x1: sx, y1: sy - STYLE.sf.halfLength, x2: sx, y2: sy + STYLE.sf.halfLength, stroke: STYLE.sf.colour,
      'stroke-width': STYLE.sf.width }, svg);
    const sf = el('text', { x: sx, y: sy - 22, fill: STYLE.muted, 'font-size': 16, 'text-anchor': 'middle' }, svg);
    sf.textContent = 'S/F';
    const [bx, by] = pt(M.PIT_LANE[2]);
    const box = el('text', { x: bx, y: by + 30, fill: STYLE.muted, 'font-size': 16, 'text-anchor': 'middle' }, svg);
    box.textContent = 'PIT';

    const carsLayer = el('g', { class: 'cars' }, svg);
    const dots = {};
    // AI cars first, player last so it sits on top.
    const P = B.PLAYER_SLOT;
    for (const slot of B.ROSTER.map((r) => r.slot).filter((s) => s !== P).concat([P])) {
      const r = B.ROSTER[slot];
      const g = el('g', { class: `car${slot === P ? ' player' : ''}`, 'data-slot': slot }, carsLayer);
      const title = el('title', {}, g);
      let halo = null;
      let hole = null;
      if (slot === P) {
        halo = el('circle', { class: 'halo', r: STYLE.player.halo, fill: 'none', stroke: r.colour,
          'stroke-width': STYLE.player.haloStroke, 'stroke-opacity': 0.5 }, g);
      }
      const dot = slot === P
        ? el('circle', { class: 'dot', r: STYLE.player.r, fill: r.colour, stroke: STYLE.labelColour, 'stroke-width': STYLE.player.ring }, g)
        : el('circle', { class: 'dot', r: STYLE.rival.r, fill: r.colour, stroke: STYLE.background, 'stroke-width': STYLE.rival.outline }, g);
      if (r.car === 'B' && slot !== P) hole = el('circle', { class: 'hole', r: STYLE.rival.hollow, fill: STYLE.background }, g);
      const text = el('text', { class: 'label', fill: STYLE.labelColour, 'font-size': STYLE.labelSize,
        'font-weight': slot === P ? 700 : 400 }, g);
      dots[slot] = { g, title, halo, hole, dot, text };
    }

    const scG = el('g', { class: 'sc-marker', visibility: 'hidden' }, svg);
    el('title', {}, scG).textContent = 'Safety car deployed (status marker)';
    const scRect = el('rect', { width: STYLE.sc.w, height: STYLE.sc.h, rx: STYLE.sc.rx, fill: STYLE.sc.fill }, scG);
    const scText = el('text', { 'font-size': 16, 'font-weight': 700, fill: STYLE.sc.text, 'text-anchor': 'middle',
      'dominant-baseline': 'central' }, scG);
    scText.textContent = 'SC';

    container.appendChild(svg);
    return { svg, track, dots, scG, scRect, scText };
  }

  // Track outline by the running lap's flag (§3.2a).
  function setFlag(map, flag) {
    map.track.setAttribute('stroke', STYLE.track[flag] || STYLE.track.colour);
    map.svg.dataset.flag = flag;
  }

  // Draws every running car at alpha; retired cars have no dot. `pitLabelFromTag` (reduced motion) labels
  // in-lap cars CODE PIT for the lap.
  function update(map, race, params, alpha, pitLabelFromTag) {
    const placed = M.placeAll(race, params, alpha);
    const xy = {};
    for (const c of placed.cars) xy[c.slot] = pt(c.xy);
    const P = B.PLAYER_SLOT;

    const showLabel = {};
    race.active_order.forEach((slot, i) => {
      showLabel[slot] = slot === P || !race.active_order.slice(0, i).some((ahead) =>
        Math.hypot(xy[ahead][0] - xy[slot][0], xy[ahead][1] - xy[slot][1]) < STYLE.labelMinDistance);
    });

    // Retired cars leave the map (§3.6a). display="none" on the group removes every child from rendering; a child's
    // own visibility="visible" (the label) would override a hidden parent's visibility (task 43, boss playtest #2).
    for (const car of race.cars) {
      const d = map.dots[car.slot];
      d.g.setAttribute('display', car.is_active ? 'inline' : 'none');
      if (!car.is_active) d.text.setAttribute('visibility', 'hidden');
    }
    for (const c of placed.cars) {
      const d = map.dots[c.slot];
      const [x, y] = xy[c.slot];
      const code = B.ROSTER[c.slot].code;
      const pitting = pitLabelFromTag ? race.cars[c.slot].pit_this_lap : c.onPitLane;
      for (const circle of [d.dot, d.halo, d.hole]) {
        if (!circle) continue;
        circle.setAttribute('cx', x);
        circle.setAttribute('cy', y);
      }
      d.text.setAttribute('x', x + STYLE.labelOffset);
      d.text.setAttribute('y', y - STYLE.labelOffset);
      d.text.textContent = `${code}${pitting ? ' PIT' : ''}${c.slot === P ? ' ►' : ''}`;
      d.text.setAttribute('visibility', showLabel[c.slot] ? 'visible' : 'hidden');
      d.title.textContent = `${code} · P ${race.active_order.indexOf(c.slot) + 1} · lap fraction ${c.p.toFixed(3)}`;
      d.g.dataset.p = c.p;
      d.g.dataset.pitLane = c.onPitLane ? '1' : '0';
    }

    if (placed.sc) {
      const [x, y] = pt(placed.sc.xy);
      map.scRect.setAttribute('x', x - STYLE.sc.w / 2);
      map.scRect.setAttribute('y', y - STYLE.sc.h / 2);
      map.scText.setAttribute('x', x);
      map.scText.setAttribute('y', y);
      map.scG.setAttribute('visibility', 'visible');
    } else {
      map.scG.setAttribute('visibility', 'hidden');
    }
    return placed;
  }

  globalThis.PitWallMap = { create, update, setFlag };
})();

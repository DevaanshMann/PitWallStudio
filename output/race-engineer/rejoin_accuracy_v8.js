#!/usr/bin/env node
// Task: tasks/done/37-race-engineer-revise-rejoin-v8.md
// Inputs: model-spec-v7.md, params-v3.json, developer sim.js (race execution reference)
// Accuracy experiment for the model-owned v8 same-lap-stop rejoin projection.
const Sim = require('../developer/sim.js');
const params = require('./params-v3.json');

function clone(x) { return JSON.parse(JSON.stringify(x)); }

// Estimate one lap from the state at the decision boundary. Lap noise and incidents
// are expected at zero/no event; deterministic fuel, tyre, traffic and known box calls remain.
function rejoinPreviewV8(state, params) {
  const player_slot = state.player_slot;
  const n = state.lap + 1;
  const flag = state.flag_state;
  const mult = flag === 'SC' ? params.sc_lap_multiplier : flag === 'VSC' ? params.vsc_lap_multiplier : 1;
  const order = state.active_order.slice();
  const starts = state.cars.map(c => c.cum_s);
  const fuel = Sim.fuelAtLap(params, n);
  const lap = new Map();
  for (const slot of order) {
    const c = state.cars[slot], age = c.tyre_age_laps + 1;
    const ahead = order.indexOf(slot) > 0 ? order[order.indexOf(slot)-1] : null;
    const traffic = ahead !== null && starts[slot] - starts[ahead] < params.traffic_gap_s
      ? params.traffic_penalty_s_per_lap : 0;
    const green = params.base_lap_s + params.compounds[c.tyre_compound].pace_offset_s +
      Sim.tyreDegradation(params, c.tyre_compound, age) + fuel * params.fuel_effect_s_per_kg +
      c.pace_offset_s + traffic;
    const stops = slot === player_slot || Boolean(c.box_call);
    const loss = stops ? Sim.pitLossForFlag(params, flag) : 0;
    lap.set(slot, { raw: starts[slot] + green * mult + loss, stops });
  }

  const projected = new Map([...lap].map(([s, x]) => [s, x.raw]));
  let resultOrder;
  if (flag === 'VSC') {
    const ref = order.find(s => !lap.get(s).stops);
    if (ref !== undefined) {
      const inc = lap.get(ref).raw - starts[ref];
      for (const s of order) if (!lap.get(s).stops) projected.set(s, starts[s] + inc);
    }
    resultOrder = order.slice().sort((a,b) => projected.get(a)-projected.get(b) || state.cars[a].grid_position-state.cars[b].grid_position);
  } else if (flag === 'SC') {
    const bunched = [];
    for (const s of order) if (!lap.get(s).stops) {
      const t = bunched.length ? bunched[bunched.length-1].cum + params.sc_target_interval_s : lap.get(s).raw;
      bunched.push({slot:s,cum:t});
    }
    for (const s of order) if (lap.get(s).stops) {
      const raw = lap.get(s).raw;
      let k = bunched.findIndex(x => x.cum > raw);
      if (k < 0) k = bunched.length;
      bunched.splice(k,0,{slot:s,cum:raw});
    }
    bunched.forEach((x,i) => { if (i) x.cum = bunched[i-1].cum + params.sc_target_interval_s; projected.set(x.slot,x.cum); });
    if (bunched.length) projected.set(bunched[0].slot,bunched[0].cum);
    resultOrder = bunched.map(x=>x.slot);
  } else {
    resultOrder = order.slice().sort((a,b) => projected.get(a)-projected.get(b) || state.cars[a].grid_position-state.cars[b].grid_position);
  }
  const pos = resultOrder.indexOf(player_slot) + 1;
  return { rejoin_position: pos, rejoin_label: `P${pos}`, projected_player_cum_s: projected.get(player_slot) };
}

const counts = Object.fromEntries(['GREEN','SC','VSC'].map(f => [f,{n:0,exact:0,within1:0,stops:0}]));
const races = Number(process.env.RACES || 1000);
for (let seed=0; seed<races; seed++) {
  const state = Sim.createRace(params,{difficulty:'normal',startCompound:'soft',seed});
  while (!state.finished && state.lap < params.race_laps-1) {
    if (!state.cars[state.player_slot].is_active) { Sim.stepRaceLap(state,params); continue; }
    const flag = state.flag_state;
    const preview = rejoinPreviewV8(state,params);
    const branch = clone(state);
    Sim.setPlayerBox(branch,'hard'); // compound does not affect the in-lap before the stop
    Sim.stepRaceLap(branch,params);
    if (branch.cars[state.player_slot].is_active) {
      const actual = branch.active_order.indexOf(state.player_slot)+1;
      const c=counts[flag]; c.n++; c.exact += actual===preview.rejoin_position;
      c.within1 += Math.abs(actual-preview.rejoin_position)<=1;
      c.stops += branch.cars[state.player_slot].pit_laps.includes(state.lap+1);
    }
    Sim.stepRaceLap(state,params); // baseline branch: no earlier player stop
  }
}
console.log(`Candidate stops: player hypothetically boxes on every active lap boundary before the final lap; seeds 0–${races-1}, Normal, Soft start.`);
for (const flag of ['GREEN','SC','VSC']) {
  const c=counts[flag];
  console.log(`${flag}: n=${c.n} actual_stops=${c.stops} exact=${c.exact}/${c.n} (${(100*c.exact/c.n).toFixed(2)}%) within_1=${c.within1}/${c.n} (${(100*c.within1/c.n).toFixed(2)}%)`);
}

// The review's fan-playtest reproduction: seed 53, Normal, Soft start, VSC lap 15.
const state=Sim.createRace(params,{difficulty:'normal',startCompound:'soft',seed:53});
while (state.lap < 14) Sim.stepRaceLap(state,params);
const p=state.player_slot;
const sameLap=state.active_order.filter(s=>s!==p && Boolean(state.cars[s].box_call));
const pred=rejoinPreviewV8(state,params);
const branch=clone(state); Sim.setPlayerBox(branch,'medium'); Sim.stepRaceLap(branch,params);
const actual=branch.active_order.indexOf(p)+1;
console.log(`Review case seed=53 lap=15 flag=${state.flag_state}: known AI box calls=${sameLap.length}; predicted=${pred.rejoin_label}; actual=${actual>0?`P${actual}`:'retired'}`);

module.exports = { rejoinPreviewV8 };

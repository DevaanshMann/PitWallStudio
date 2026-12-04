// Static game data: fictional teams, drivers, circuits and tyre compounds.
(function (root) {
  'use strict';
  const PW = root.PW || (root.PW = {});

  // Dry compounds share the mandatory-two-compound rule. Pace is the gap to
  // the soft on fresh tyres; wear is % of tread life used per lap at deg 1.0.
  const TYRES = {
    S: { id: 'S', name: 'Soft', color: '#ff4d57', pace: 0.0, wear: 4.0, warm: 0.35, dry: true },
    M: { id: 'M', name: 'Medium', color: '#ffd23f', pace: 0.45, wear: 2.5, warm: 0.55, dry: true },
    H: { id: 'H', name: 'Hard', color: '#eef1f5', pace: 0.85, wear: 1.7, warm: 0.9, dry: true },
    I: { id: 'I', name: 'Intermediate', color: '#35c46a', pace: 0.0, wear: 1.9, warm: 0.5, dry: false },
    W: { id: 'W', name: 'Full Wet', color: '#3d8bff', pace: 0.0, wear: 1.5, warm: 0.5, dry: false },
  };

  // pace: car deficit to the fastest car (s/lap). tyreMgmt: wear multiplier.
  // crew: mean stationary time (s). reliability: mechanical DNF multiplier.
  const TEAMS = [
    { id: 'vantage', name: 'Vantage Racing', color: '#19c2b0', pace: 0.0, tyreMgmt: 1.0, crew: 2.3, reliability: 0.9,
      drivers: [{ name: 'Mateo Varga', code: 'VAR', skill: -0.12 }, { name: 'Lena Holt', code: 'HOL', skill: 0.05 }] },
    { id: 'aurora', name: 'Aurora GP', color: '#ff8a3d', pace: 0.12, tyreMgmt: 0.94, crew: 2.25, reliability: 1.0,
      drivers: [{ name: 'Kai Okafor', code: 'OKA', skill: -0.1 }, { name: 'Sven Lindqvist', code: 'LIN', skill: 0.0 }] },
    { id: 'kraken', name: 'Kraken Motorsport', color: '#9b6bff', pace: 0.28, tyreMgmt: 1.05, crew: 2.4, reliability: 1.1,
      drivers: [{ name: 'Rafael Duarte', code: 'DUA', skill: -0.08 }, { name: 'Yuki Tanabe', code: 'TAN', skill: 0.04 }] },
    { id: 'solstice', name: 'Solstice Racing', color: '#e6b422', pace: 0.5, tyreMgmt: 0.97, crew: 2.45, reliability: 1.0,
      drivers: [{ name: 'Elio Marchetti', code: 'MAR', skill: -0.05 }, { name: 'Noah Bryce', code: 'BRY', skill: 0.06 }] },
    { id: 'ironbark', name: 'Ironbark Racing', color: '#46b34f', pace: 0.66, tyreMgmt: 1.02, crew: 2.55, reliability: 1.0,
      drivers: [{ name: 'Aiden Kowal', code: 'KOW', skill: -0.04 }, { name: 'Tomás Reyes', code: 'REY', skill: 0.02 }] },
    { id: 'meridian', name: 'Meridian Motorsport', color: '#3b82f6', pace: 0.8, tyreMgmt: 0.96, crew: 2.5, reliability: 1.1,
      drivers: [{ name: 'Felix Brandt', code: 'BRA', skill: -0.06 }, { name: 'Arjun Mehta', code: 'MEH', skill: 0.03 }] },
    { id: 'halcyon', name: 'Halcyon GP', color: '#ec4899', pace: 0.95, tyreMgmt: 1.04, crew: 2.6, reliability: 1.15,
      drivers: [{ name: 'Leo Fontaine', code: 'FON', skill: -0.03 }, { name: 'Isaac Novak', code: 'NOV', skill: 0.05 }] },
    { id: 'corsair', name: 'Corsair Racing', color: '#e5484d', pace: 1.08, tyreMgmt: 1.0, crew: 2.65, reliability: 1.2,
      drivers: [{ name: 'Dario Conti', code: 'CON', skill: -0.04 }, { name: 'Oskar Berg', code: 'BER', skill: 0.04 }] },
    { id: 'nordlys', name: 'Nordlys Racing', color: '#7dd3fc', pace: 1.22, tyreMgmt: 0.98, crew: 2.7, reliability: 1.25,
      drivers: [{ name: 'Erik Aaland', code: 'AAL', skill: -0.02 }, { name: 'Jonah Pike', code: 'PIK', skill: 0.06 }] },
    { id: 'tempesta', name: 'Tempesta Corse', color: '#b4b8c0', pace: 1.42, tyreMgmt: 1.06, crew: 2.8, reliability: 1.3,
      drivers: [{ name: 'Luca Sereni', code: 'SER', skill: -0.03 }, { name: 'Max Ortega', code: 'ORT', skill: 0.05 }] },
  ];

  // deg: tyre wear multiplier. overtake: pace advantage (s) needed for a
  // 50/50 pass. pitLane: time lost driving the pit lane (excl. stationary).
  // incidentRate: incident chance per car per lap. scBias: share of crashes
  // that bring out a full Safety Car rather than a VSC.
  const TRACKS = [
    {
      id: 'porto', name: 'Porto Azzurro', place: 'Harbour street circuit', laps: 58, base: 86.0,
      deg: 0.75, overtake: 1.25, pitLane: 19.0, fuelPerLap: 1.6, incidentRate: 0.0019, scBias: 0.78,
      rainChance: 0.15, temp: [30, 42], lap1Extra: 3.2,
      blurb: 'Tight walls, low degradation, almost impossible to pass. Track position is king and Safety Cars are common.',
      shape: [[0.08, 0.72], [0.08, 0.3], [0.22, 0.14], [0.48, 0.14], [0.55, 0.3], [0.74, 0.3], [0.9, 0.18],
        [0.93, 0.55], [0.76, 0.6], [0.7, 0.86], [0.42, 0.86], [0.3, 0.72]],
    },
    {
      id: 'kestrel', name: 'Kestrel Park', place: 'High-speed parkland circuit', laps: 52, base: 89.0,
      deg: 1.35, overtake: 0.65, pitLane: 20.5, fuelPerLap: 1.8, incidentRate: 0.001, scBias: 0.45,
      rainChance: 0.4, temp: [20, 34], lap1Extra: 2.8,
      blurb: 'Fast sweepers chew through the fronts. High degradation makes two stops tempting, and the weather is fickle.',
      shape: [[0.14, 0.62], [0.18, 0.2], [0.45, 0.1], [0.6, 0.25], [0.85, 0.13], [0.93, 0.4], [0.7, 0.5],
        [0.86, 0.76], [0.6, 0.9], [0.42, 0.7], [0.24, 0.88]],
    },
    {
      id: 'sahra', name: 'Al Sahra', place: 'Desert night circuit', laps: 56, base: 92.5,
      deg: 1.1, overtake: 0.55, pitLane: 22.5, fuelPerLap: 1.75, incidentRate: 0.0008, scBias: 0.4,
      rainChance: 0.0, temp: [26, 46], lap1Extra: 2.6,
      blurb: 'Long straights make overtaking easy and the pit lane is long. Track temperature swings the degradation picture.',
      shape: [[0.08, 0.8], [0.08, 0.25], [0.2, 0.12], [0.36, 0.25], [0.36, 0.5], [0.5, 0.56], [0.6, 0.2],
        [0.92, 0.2], [0.92, 0.45], [0.75, 0.6], [0.92, 0.8], [0.5, 0.9]],
    },
    {
      id: 'valdora', name: 'Valdora Ring', place: 'Mountain forest circuit', laps: 48, base: 103.0,
      deg: 1.0, overtake: 0.85, pitLane: 20.0, fuelPerLap: 2.0, incidentRate: 0.0013, scBias: 0.55,
      rainChance: 0.75, temp: [12, 26], lap1Extra: 3.0,
      blurb: 'A long lap through the hills where the weather rolls in fast. Read the radar and call the crossover right.',
      shape: [[0.1, 0.58], [0.18, 0.2], [0.4, 0.1], [0.55, 0.3], [0.45, 0.45], [0.6, 0.56], [0.8, 0.3],
        [0.93, 0.5], [0.8, 0.86], [0.5, 0.76], [0.3, 0.9]],
    },
  ];

  const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

  PW.DATA = { TYRES, TEAMS, TRACKS, POINTS };
})(typeof window !== 'undefined' ? window : globalThis);

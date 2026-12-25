// The four courses the mode comes with. A level can write its own list in the same way, or change one of these.
// x is across the Gap, y up; the third number, if there is one, is how far along the piece the point stands (0 to 1).
const LEARN = [
  { at: 60, text: 'Steer with {look}. She leans, then she goes.', sec: 5 },
  { at: 1150, text: 'Hold {sprint} to boost.', sec: 5 },
  { at: 2000, text: 'Hold {crouch} to brake, and swing her round.', sec: 5 },
];

const out = (more) => ({
  id: 'open', piece: 'run', len: 2900, w: 48,
  path: [[0, 0, 0.08], [-110, -40, 0.24], [-70, -110, 0.38], [120, -50, 0.54], [150, 60, 0.68], [-30, 130, 0.86], [0, 170, 1]],
  dress: ['bollards', { frames: 720 }, { washing: 105 }, { hoops: 560 }], hints: LEARN, ...more,
}); // prettier-ignore
const narrows = (more) => ({
  id: 'narrows', piece: 'run', len: 2600, w: 42,
  path: [[0, 20, 0.05], [130, -30, 0.22], [60, -130, 0.4], [-140, -70, 0.58], [-90, 60, 0.76], [0, 130, 1]],
  dress: ['bollards', { frames: 610 }, { washing: 80 }, { hoops: 640 }], ...more,
}); // prettier-ignore

const LEG_OUT = { leg: { seed: 'out', width: 760 } };
// dark: the lamps are out down the left-hand side, and the trams stand still (once two couplers are gone)
const LEG_IN = (dark) => ({ leg: { seed: 'narrows', width: 680, cranes: 6, dark } });
const LEG_CHASE = (dark) => ({ leg: { seed: 'chase', width: 560, wires: 14, dark } });
const LEG_END = (dark) => ({ leg: { seed: 'end', width: 470, wires: 4, wrecks: 0, dark } });
const TRAM = {
  id: 'tram',
  piece: 'tram',
  len: 3300, // the thing itself early on, and then time to listen to what was in it
  tram: 1050,
  w: 40,
  path: [
    [0, 20, 0.05],
    [40, -20, 0.24],
    [-70, 20, 0.48],
    [50, 70, 0.74],
    [0, 40, 1],
  ],
  dress: ['bollards', { washing: 90 }, { frames: 1300 }],
};
const LAST = [
  {
    id: 'gate', // a breath: the hammers are straight ahead, meeting every nine seconds
    piece: 'run',
    len: 2400,
    w: 40,
    calm: true,
    path: [
      [0, 60, 0.05],
      [-46, 30, 0.3],
      [40, 70, 0.6],
      [0, 88, 1],
    ],
    dress: ['bollards', { washing: 60 }, { hoops: 520 }],
  },
  { id: 'squeeze', piece: 'squeeze' },
];

export const COURSES = {
  /** Four couplers to knock out, Vergers after you, Captain Stroud, the hammers. */
  dissent: [
    LEG_OUT,
    { id: 'drop', piece: 'drop' },
    out(),
    { id: 'coupler1', piece: 'coupler', how: 'clamps' },
    { id: 'coupler2', piece: 'coupler', how: 'tunnel' },
    LEG_IN(true),
    { id: 'door', piece: 'door', dress: ['bollards', { washing: 80 }] },
    narrows({
      foes: [{ at: 150, kind: 'verger', n: 3, every: 1.1 }, { at: 1400, kind: 'verger', n: 1 }],
      hints: [{ at: 420, text: 'Hold {aim} on one until the rings close, then let go.', sec: 6 }],
    }), // prettier-ignore
    { id: 'coupler3', piece: 'coupler', how: 'hammer', foes: 1 },
    { id: 'coupler4', piece: 'coupler', how: 'shutters', foes: 2 },
    LEG_CHASE(true),
    TRAM,
    { id: 'chase', piece: 'chase', dress: [{ washing: 70 }, { frames: 900 }] },
    LEG_END(true),
    ...LAST,
  ],
  /** The same four to keep, a frightened man flying, and a shot you do not have to take. */
  loyal: [
    LEG_OUT,
    { id: 'drop', piece: 'drop' },
    out(),
    { id: 'coupler1', piece: 'coupler', how: 'clamps' },
    { id: 'coupler2', piece: 'coupler', how: 'tunnel' },
    LEG_IN(false),
    narrows({ foes: [{ at: 200, kind: 'moth', n: 6, every: 0.3 }, { at: 1500, kind: 'moth', n: 3, every: 0.4 }] }), // prettier-ignore
    { id: 'coupler3', piece: 'coupler', how: 'hammer' },
    { id: 'coupler4', piece: 'coupler', how: 'shutters' },
    LEG_CHASE(false),
    TRAM,
    { id: 'quarry', piece: 'quarry', dress: [{ washing: 70 }, { frames: 900 }] },
    LEG_END(false),
    ...LAST,
  ],
  /** Nobody about. Out through the floor, a long look at both cities, and home. */
  tour: [
    LEG_OUT,
    { id: 'drop', piece: 'drop' },
    out({ len: 4200, dress: ['bollards', { frames: 720 }, { washing: 105 }, { hoops: 420 }], hints: [...LEARN, { at: 3000, text: '{melee} for a look at her from outside.', sec: 5 }] }), // prettier-ignore
    LEG_CHASE(false),
    { ...TRAM, len: 2400 },
    narrows({ id: 'streets', len: 3600, path: [[0, 20, 0.05], [100, -30, 0.2], [30, -130, 0.36], [-110, -70, 0.55], [-60, 70, 0.76], [0, 60, 1]], dress: ['bollards', { washing: 70 }, { hoops: 420 }] }), // prettier-ignore
  ],
  /** For ever. Two stretches, turn and turn about, with new company each time. */
  picket: [
    { leg: { seed: 'picket', width: 700 } },
    { id: 'north', piece: 'patrol', len: 6600, w: 44, path: [[0, 0, 0.04], [120, 50, 0.14], [-60, 110, 0.25], [-150, -10, 0.36], [0, -120, 0.48], [140, -60, 0.6], [60, 60, 0.72], [-120, 20, 0.86], [0, 0, 1]], dress: ['bollards', { frames: 900 }, { washing: 85 }] }, // prettier-ignore
    { leg: { seed: 'picket2', width: 580 } },
    { id: 'south', piece: 'patrol', len: 6000, w: 38, path: [[0, 0, 0.04], [-90, -50, 0.15], [70, -110, 0.27], [110, 40, 0.4], [-50, 100, 0.52], [-110, -20, 0.66], [40, -60, 0.8], [0, 0, 1]], dress: ['bollards', { frames: 700 }, { washing: 60 }] }, // prettier-ignore
  ],
};

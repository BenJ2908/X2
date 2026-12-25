// The battle on paper: where everything stands on the chart, what each kind of ship does, and what comes when.
// No page, no Three.js: tools/command-sim.mjs plays hundreds of these in Node to balance them.
//
// Chart: metres, x to your right, y away from you (toward the window). The glass has a radius of about 1.
// Bearings are radians, 0 straight away from you, positive to the left. The station turns about PIVOT.
export const RIM = 0.985; // ships come in here
export const PIVOT = [0, -0.3];
export const TURN = 0.28; // as far as Trim can turn her, either way (16 degrees)
export const LEFT = -1;
export const RIGHT = 1;

/** What the twelve measures of wind can be spent on. The order is the order of the sliders. */
export const USES = ['guns', 'shutters', 'repair', 'trim'];
export const MEASURES = 12;
export const START = [4, 0, 4, 4]; // how Accounts left it

const deg = Math.PI / 180;
const TX = 0.27; // middle of a tine

/** Five batteries, in station space (metres from PIVOT, before she turns). dir and half are the arc; reach its length. */
export const BATTERIES = [
  { n: 1, word: 'One', side: LEFT, x: -TX - 0.115, y: -0.03, dir: 88 * deg, half: 43 * deg, reach: 0.64 },
  { n: 2, word: 'Two', side: LEFT, x: -TX - 0.115, y: 0.42, dir: 30 * deg, half: 49 * deg, reach: 0.76 },
  { n: 3, word: 'Three', side: 0, x: 0, y: 0.36, dir: 0, half: 38 * deg, reach: 0.84 },
  { n: 4, word: 'Four', side: RIGHT, x: TX + 0.115, y: 0.42, dir: -30 * deg, half: 49 * deg, reach: 0.76 },
  { n: 5, word: 'Five', side: RIGHT, x: TX + 0.115, y: -0.03, dir: -88 * deg, half: 43 * deg, reach: 0.64 },
];

/** Eight districts, four to a tine, root to tip. doors: front doors, the way Plot counts. */
export const DISTRICTS = [
  { name: 'Quill Lane', side: LEFT, doors: 190, note: 'The library is there.' },
  { name: 'Penny Row', side: LEFT, doors: 240, note: 'That is the good bakery.' },
  { name: 'Saltbox', side: LEFT, doors: 365, note: 'They do the fish.' },
  { name: 'Far Mending', side: LEFT, doors: 118, note: 'It is the last stop on the tram.' },
  { name: 'Candlewick', side: RIGHT, doors: 406, note: 'They have candles, at least.' },
  { name: 'Tallow Street', side: RIGHT, doors: 280, note: 'And a pub.' },
  { name: 'Reedham', side: RIGHT, doors: 512, note: 'There is a school.' },
  { name: 'Button Hill', side: RIGHT, doors: 344, note: 'They have a brass band.' },
].map((d, i) => ({ ...d, i, k: i % 4, x: d.side * TX, y: -0.16 + (i % 4) * 0.21 }));

/** Where the bridge is, in station space, and how far out from a tine a ship lets go. */
export const YOKE = { x: 0, y: -0.43 };
export const EDGE = 0.1;

/**
 * Ships. n: how many stand on one counter. hp: hits each one takes. speed: metres a second.
 *   moths     go for a battery. Each one that gets there puts out a lamp.
 *   bombers   go for a district. Shutters turn them away. Each one that gets past puts out a lamp.
 *   tender    takes hold of a district and drinks a lamp every few seconds. Guns cannot reach it there: Repair shifts it.
 *   big       swallows the wind of whatever it faces.
 */
export const SHIPS = {
  moths: { n: 4, hp: 2.5, speed: 0.038, word: 'moths' },
  bombers: { n: 3, hp: 6.2, speed: 0.029, word: 'bombers' },
  tender: { n: 1, hp: 16, speed: 0.024, word: 'tender' },
  big: { n: 1, hp: 125, speed: 0.0115, word: 'something big' },
};

/** Settings by shift: how hard ships are to turn away, how fast they come, and the Yoke's lamps. */
export const SHIFTS = [
  { hp: 0.88, speed: 0.93, yoke: 6, sip: 1.2 },
  { hp: 0.97, speed: 1, yoke: 5, sip: 1.1 },
  { hp: 1.08, speed: 1.05, yoke: 4, sip: 0.92 },
];

/**
 * A phase is a list of waves. A wave: { at: seconds, from: word for the voice, ships: [[delay, kind, bearing, target, bow], …] }.
 * bearing: degrees on the rim. target: battery number 'b2', or district index 'd6'. bow bends the lane.
 * `at` counts from the start of the phase; a wave also comes early when the table is empty.
 */
export const PHASES = {
  // one of each, slowly, with room to try things
  lesson: {
    name: 'lesson',
    title: 'First of them',
    waves: [
      { at: 1.5, from: 'ahead', ships: [[0, 'moths', 34, 'b2', 0.1]] },
      {
        at: 17,
        from: 'left',
        ships: [
          [0, 'bombers', 74, 'd2', 0.1],
          [6, 'moths', -30, 'b4', -0.1],
        ],
      },
      {
        at: 35,
        from: 'right',
        ships: [
          [0, 'tender', -152, 'd4', -0.05],
          [5, 'bombers', -66, 'd6', -0.08],
        ],
      },
    ],
  },
  // both sides at once: what you shut on one side you cannot see from
  two: {
    name: 'two',
    title: 'Both sides',
    waves: [
      {
        at: 1.5,
        from: 'underneath',
        ships: [
          [0, 'tender', 134, 'd0', -0.12],
          [1.5, 'bombers', -70, 'd5', -0.08],
          [4, 'moths', 28, 'b2', 0.1],
          [8, 'bombers', 92, 'd1', 0.06],
          [11, 'tender', -128, 'd4', 0.12],
        ],
      },
      {
        at: 22,
        from: 'ahead',
        ships: [
          [0, 'moths', -24, 'b4', -0.1],
          [2, 'bombers', 60, 'd1', 0.08],
          [5, 'bombers', -62, 'd5', -0.08],
          [8, 'moths', 8, 'b3', 0.12],
          [9, 'bombers', 100, 'd0', 0.05],
        ],
      },
      {
        at: 43,
        from: 'both sides',
        ships: [
          [0, 'tender', 108, 'd1', 0.1],
          [2, 'tender', -108, 'd5', -0.1],
          [5, 'bombers', 82, 'd1', 0.06],
          [7, 'bombers', -82, 'd4', -0.06],
          [9, 'moths', 96, 'b1', -0.08],
        ],
      },
    ],
  },
  // the big one: there is not wind enough for everybody, and one name goes on the rail
  let: {
    name: 'let',
    title: 'Something big',
    waves: [
      {
        at: 1.5,
        from: 'high',
        big: true,
        ships: [
          [0, 'bombers', 64, 'd2', 0.08],
          [2, 'tender', -120, 'd5', 0.1],
          [4, 'big', 0, 'stand', 0],
          [5, 'moths', -40, 'b4', -0.08],
          [9, 'tender', 118, 'd1', -0.1],
        ],
      },
      {
        at: 20,
        from: 'both sides',
        ships: [
          [0, 'bombers', -70, 'd6', -0.06],
          [2, 'moths', 40, 'b2', 0.08],
          [5, 'bombers', 78, 'd1', 0.06],
          [7, 'bombers', -90, 'd5', 0.06],
        ],
      },
      {
        at: 48,
        last: true,
        from: 'ahead',
        ships: [
          [0, 'bombers', 50, 'let', 0.08],
          [2, 'bombers', -50, 'let', -0.08],
          [4, 'moths', 86, 'b1', -0.08],
          [5, 'moths', -86, 'b5', 0.08],
        ],
      },
    ],
    // where it stops, and how long it sits there
    stand: { y: 0.76, sec: 26 },
  },
};
export const ORDER = ['lesson', 'two', 'let'];

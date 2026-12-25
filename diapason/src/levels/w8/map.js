// Where everything is in Watch Eight. One line, forty floors deep at one end: it all looks north, at the window.
// Metres. x across (+ on your right as you go), -z the way the player goes, y up. y = 0 is the stage of the bridge.
export const Y = 4.05; // the floor of the Choir, the antechamber and the top of the bridge
export const P = -40; // the floor of the Bellows
const PI = Math.PI;

// ---- the Bellows ------------------------------------------------------------------------------------------------------
export const HALL = { x: [-20, 20], z: [106, 160], h: 34 };
export const LUNG = { at: [0, P, 131], w: 13, d: 17, h: 26, pleats: 14, base: 2, low: 0.55, weights: false };
/** How it breathes: its lid comes down level with G2 and goes up level with TOP. */
export const BREATH = { in: 4, out: 5, hold: 0.8, low: 0.035, high: 0.965 };
export const LID = 0.4; // how thick the lid is
/** The three levels: the first gallery, the one you step onto the lung from, and the one you step off it onto. */
export const G1 = P + 7.2;
export const G2 = P + 17.1;
export const TOP = P + 27.9;
export const BRIDGE1 = 113; // z of the footbridge behind the lung
/** The big brass handles: where they stand and the way they face. */
export const STOPS = [
  { at: [3.4, P, 142.3], ry: 0 },
  { at: [0, G1, BRIDGE1 - 0.75], ry: 0 },
  { at: [-2.6, TOP, 119.1], ry: PI / 2 },
];
export const FEEDERS = [
  [-11.6, P, 145],
  [11.2, P, 148.5],
];
/** Iron counterweights to get behind: x, z, turn, how many slabs. */
export const WEIGHTS = [
  [-1.9, 153.2, 0.1, 3],
  [2.3, 149.4, -0.12, 3],
  [-1.6, 145.6, 0.06, 3],
  [8.2, 143.4, 0.4, 2],
  [-8.6, 151.6, -0.3, 2],
  [14.2, 140.6, 0.2, 3],
  [15.2, 127.5, 0, 2],
];
/** Rooms behind the walls, for whoever comes out of them. side: which wall of the hall. */
export const NOOKS = [
  { id: 'west', side: 'w', x: [-24.6, -20.4], z: [147.4, 151.6], y: P, at: 149.5 },
  { id: 'east', side: 'e', x: [20.4, 24.6], z: [134.4, 138.6], y: P, at: 136.5 },
  { id: 'high-west', side: 'n', x: [-19.9, -16.7], z: [101.6, 105.6], y: G1, at: -18.3 },
  { id: 'high-east', side: 'n', x: [16.7, 19.9], z: [101.6, 105.6], y: G1, at: 18.3 },
];

// ---- the lift ------------------------------------------------------------------------------------------------------------
export const SHAFT = { x: 0, z: 103.5, w: 3.7, d: 3.7, y0: TOP - 2.4, y1: Y + 5.6 };
export const LOBBY = { x: [-2.8, 2.8], z: [96.5, 101.2], h: 3.4 };

// ---- the Choir --------------------------------------------------------------------------------------------------------------
export const CHOIR = { x: [-13, 13], z: [40.5, 96], h: 17 };
export const BAYS = [87.6, 76.6, 65.6];
export const PIERS = BAYS.flatMap((z) => [-1, 1].map((s) => ({ at: [s * 2.95, Y, z - 5.5], ry: -s * (PI / 2) })));
export const HORN = [0, Y, 46.9];
export const CASE_AT = { at: [0, Y, 53.4], ry: 0 };
export const ORGAN = { at: [-9.3, Y, 45.2], ry: 0.75 };
export const WAYOUT = 8.5; // x of the door Stroud stands at
export const CHAIR = { at: [10.7, Y, 43.4], ry: -0.7 };

// ---- between the Choir and the bridge ----------------------------------------------------------------------------------------
export const VESTRY = { x: [6, 11], z: [30.6, 40], h: 3.6 };
export const ANTE = { x: [-5.5, 5.5], z: [27.1, 40], h: 4.6 };
/** The dark behind the last door of the first building, and behind the first door of the second: the same door. */
export const SILL1 = { x: [7.2, 9.8], z: [27.8, 30.2], h: 3 };
export const SILL2 = { x: [-1.3, 1.3], z: [40.4, 42.8], h: 3 };

// ---- the bridge -----------------------------------------------------------------------------------------------------------------
export const DESK = [0, 0, -14];
export const SEAT = { at: [-8.6, Y, 18.6], ry: 0.3 }; // the organ, before it stands up

// ---- a corner of the Great, for one of the endings: nobody can walk there from here ------------------------------------------------
export const GREAT = { x: [109, 131], z: [-10, 8], h: 7.6 };
export const STAIR = { at: [120, 0, -0.8], w: 6, rise: 3.1, steps: 18, run: 5.02 };

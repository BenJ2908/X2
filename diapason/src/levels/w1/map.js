// Where everything in Watch One is. One list of numbers, so that the building, the beats and the snap agree with each other.
// x runs west to east, z runs from the breach (north, -35) to the tram (south, +63), y is up. The offices stand F above the hall floor.

export const F = 2.4;
export const H = 24;

/** n, x, z, radius. Four, Seven and Nine are the ones that can move: see things.js. */
export const STRINGS = [
  [1, -2.6, 23.9, 0.55],
  [2, 2.6, 22.7, 0.46],
  [3, -2.4, 17.0, 0.4],
  [4, 4.1, 15.8, 0.34],
  [5, -2.6, 11.4, 0.3],
  [6, 2.4, 9.4, 0.26],
  [7, -3.6, -7, 0.42],
  [8, 2.6, -5.2, 0.2],
  [9, 4.1, -16, 0.5],
  [10, -2.4, -13.4, 0.16],
  [11, 2.2, -22.9, 0.12],
  [12, -2.4, -24.2, 0.09],
];
export const stringAt = (n) => STRINGS[n - 1];

/** The pit is in two halves with a strip of deck between them; the duct runs through the strip. [x0, z0, x1, z1] */
export const PITS = { south: [-5, 2.4, 5, 26], north: [-5, -26, 5, -2.4] };
export const DUCT = { y: -1.5, h: 1.28, z: 0.65, x: 6.4, well: 9.4 };
/** The way up out of the duct, into the middle of the strip, between the cable drums. */
export const ALCOVE = [-1.3, -1.62, 1.5, -0.65];
export const WELLS = [
  [-DUCT.well, -0.8, -DUCT.x, 0.8],
  [DUCT.x, -0.8, DUCT.well, 0.8],
];

/** Walkways: height, the bridges across at each, and the stairs. */
export const GALLERY = { wall: 7.4, w: 2.2, south: 30.6, north: -31, topSouth: 26.2, topNorth: -20.05 };
export const BRIDGES = { floor: [20, -20], five: [6.6, -10.17], ten: [-2.2] };
export const STAIRS = {
  // side, foot z, top z. All of them climb toward the breach.
  east5: { x: 10.85, z: 14.4, y: 0 },
  east10: { x: 10.85, z: 5.6, y: 5 },
  west5: { x: -10.85, z: -2.4, y: 0 },
  west10: { x: -10.85, z: -11.2, y: 5 },
};
export const RUN = 6.75;
export const LANDING = { x: 6.4, z: 31.8, steps: 4.6 };

/** The far gantry: ten metres up, over the breach, and nothing the crew owns leads to it. */
export const GANTRY = { y: 10, z: -28.6, x0: -14.98, x1: 11.4, w: 2.4 };
/** Doors high in the walls: where the second and the last lot come out. */
export const HIGH = { east: { x: 15, z: 24.2, y: 10 }, west: { x: -15, z: -28.6, y: 10 } };
export const BREACH = [0, 0, -35];

/** Offices. */
export const PUNCH = { x: [-4.5, 4.5], z: [35.7, 49.7] };
export const CRIB = { x: [5.2, 10.2], z: [36.8, 41.6], door: 39.2 };
export const YOKE = { x: [-17.2, -5.2], z: [36.2, 62.2], door: 44.6, clock: 47.6 };
export const TRAM_AT = [-14.77, F, 50];
export const DESK = [1.7, F, 45.2];

// Where things are in Watch Seven. Metres. North (-z) is toward the drop.
export const DECK = { x: [-24, 24], z: [-32, 28], h: 18 };
export const STORES = { x: [6, 21], z: [28.4, 37.4], h: 3.4 };
export const DOOR = 15.5; // x of the way out of the stores
export const COUNTER = { x: 9.6, z: 31.6 };

/** The hole. Rail four goes one, two, three, and then it gets exciting. */
export const WELL = { x0: -8, x1: 8, z0: -29, z1: -11, deep: 96 };
export const UP = 3.4; // the gallery, the bridge across, and the gantry beside the cutter
export const GALLERY = { x: 21.6, z0: -12, z1: 21 }; // its inner edge, and how far it goes
export const STAIRS = { x: 20.6, z: 22.5 }; // foot of the way up to it
export const CROSS = -9.6; // z of the bridge that goes over everybody's heads to the gantry
export const GANTRY = { x: -5, foot: -3.9, z: -18.9 }; // foot of its stairs; the place where you climb in

/** Rails one, two and three run across the deck; the cutters on them hang like coats. */
export const RAIL_Y = 9;
export const RAILS = [
  { z: 19.5, x: [-16.5, -8.6] },
  { z: 9, x: [13.4, 5.4, -14.5] },
  { z: -1.5, x: [12.6, -15.4] },
];
export const HANG = 3.55; // from a rail down to the middle of a cutter

/** The one that was mended in somebody's dinner hours. */
export const HERS = { x: 0, y: 3.8, z: -18.2, rail: 7.35 };

/** The throat of the intake, forty metres further down and a long way from here: nobody walks from one to the other. */
export const INTAKE = { x: [62, 80], z: [-15, 17], y: -40, h: 10 };
export const WRECK = { x: 71.6, z: 1.5 };
export const STEP = { x: WRECK.x - 3.1, z: WRECK.z - 2.2 }; // the box she stands beside, or sits on
export const LEDGE = { z: -8.6, y: -37.4 }; // where the stairs go up to the door
export const DOCK_Y = 1.5; // the low stages under the cutters

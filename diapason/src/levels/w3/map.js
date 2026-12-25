// The numbers of Battery Six. Everything else that needs to know where something is asks here.
// Metres; y up; the gun looks toward -z. The gun-house stands at the origin, because the sky it looks at is built round it.

/** The round room. Its walls belong to modes/turret/house.js: 5.6 m inside, a doorway 1.5 m wide at z 5.6. */
export const GUN = { r: 5.6, cell: [-8, -0.6, -8, 8, 9.5, 5.85] };
/** Two metres of passage, where the ears are kept. */
export const NECK = { x: [-0.95, 0.95], z: [6.05, 7.85], h: 2.25 };
export const MESS = { x: [-4, 4], z: [8.2, 16.4], h: 3.1 };
/** The top of the funicular. */
export const TOP = { x: [-3.4, 3.4], z: [16.8, 20.8], h: 3.4 };
/** The hoist shaft goes down inside the battery's tower: in at the top, on an iron gallery. */
export const SHAFT = { x: [4.4, 11.4], y: -5.4, z: [7.6, 16.4], h: 8.9, door: 14.4 };

/** How far the funicular runs, on the level. It climbs half of that, and the height of its own terraces. */
export const LEN = 24;
export const CAR = [0, -LEN / 2 - 1.6, TOP.z[1] + LEN + 2.4];
export const LOW = { x: [-3.4, 3.4], y: CAR[1], z: [CAR[2] + 2.4, CAR[2] + 7.4], h: 3.4 };

/** Inside the shaft. The gallery runs along the west wall from the door; stairs go down north, turn, and go down east. */
export const GALLERY = { x: [4.4, 6.4], z: [11.6, 16.4] };
export const LANDING = { x: [4.4, 5.8], y: -2.7, z: [7.6, 8.8] };
export const STEPS = { w: 1.2, rise: 2.7, run: 2.8 };
export const HOIST = { at: [11.36, SHAFT.y, 12.2], ry: -Math.PI / 2, down: 2.2, up: 8.7, text: 'SHELLS ONLY.\nNO SANDWICHES.' };
export const STAND = { at: [11.1, SHAFT.y, 14.9], ry: -Math.PI / 2 };
/** Lockers at the end of the gallery. The green one is Six's. */
export const BAY = { at: [5.4, 0, 16.36], ry: Math.PI, n: 3, green: 1 };
/** A ledge under the gallery, where nobody has dusted since the last person looked. */
export const LEDGE = [4.62, SHAFT.y + 1.02, 15.3];

export const STOVE = [3.3, 0, 9.0];
export const TABLE = { at: [-1.95, 0, 11.7], ry: Math.PI / 2 };

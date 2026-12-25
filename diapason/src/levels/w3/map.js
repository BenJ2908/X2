// The numbers of Battery Six. Everything else that needs to know where something is asks here.
// Metres; y up; the gun looks toward -z. The gun-house stands at the origin, because the sky it looks at is built round it.

/** The round room. Its walls belong to modes/turret/house.js: 5.6 m inside, a doorway 1.5 m wide at z 5.6. */
export const GUN = { r: 5.6, cell: [-8, -0.6, -8, 8, 9.5, 5.85] };
/** Two metres of passage, where the ears are kept. */
export const NECK = { x: [-0.95, 0.95], z: [6.05, 7.85], h: 2.25 };
/** Small, warm, and lower than it need be. */
export const MESS = { x: [-3.4, 3.4], z: [8.2, 15.4], h: 2.75 };
/** The top of the funicular. */
export const TOP = { x: [-3, 3], z: [15.8, 19.6], h: 3.3 };
/** The hoist shaft goes down inside the battery's tower: in at the top, on an iron gallery. */
export const SHAFT = { x: [3.8, 11.2], y: -5.4, z: [7.6, 16.4], h: 8.9, door: 13.5 };

/** How far the funicular runs, on the level. It climbs half of that, and the height of its own terraces. */
export const LEN = 24;
export const CAR = [0, -LEN / 2 - 1.6, TOP.z[1] + LEN + 2.4];
export const LOW = { x: [-3, 3], y: CAR[1], z: [CAR[2] + 2.4, CAR[2] + 6.8], h: 3.3 };

/** Inside the shaft. The gallery runs along the west wall from the door; stairs go down north, turn, and go down east. */
export const GALLERY = { x: [3.8, 5.8], z: [12.45, 16.4] };
export const LANDING = { x: [3.8, 5.2], y: -2.7, z: [7.6, 8.8] };
export const STEPS = { w: 1.2, rise: 2.7, run: 3.65 }; // any steeper and a Tick cannot follow
export const HOIST = { at: [11.16, SHAFT.y, 12.2], ry: -Math.PI / 2, down: 2.2, up: 8.7, text: 'SHELLS ONLY.\nNO SANDWICHES.' };
export const STAND = { at: [10.9, SHAFT.y, 14.9], ry: -Math.PI / 2 };
/** Lockers at the end of the gallery. The green one is Six's. */
export const BAY = { at: [4.8, 0, 16.36], ry: Math.PI, n: 3, green: 1 };
/** A ledge under the gallery, where nobody has dusted since the last person looked. */
export const LEDGE = [4.02, SHAFT.y + 1.02, 15.3];

/** Beside the door to the gun, so that whoever gets down from the seat can see the kettle from there. */
export const STOVE = [1.62, 0, 8.95];
export const TABLE = { at: [-1.75, 0, 10.9], ry: Math.PI / 2 };
/** Merriweather's. Beside the stove, and beside the door to the shaft. */
export const SOFA = { at: [3.36, 0, 11.45], ry: -Math.PI / 2, w: 1.95 };
/** The bell that says the car is in. */
export const BELL = [-1.95, 2.55, 17.3];
/** A slate by the stove, for the day's figures. */
export const SLATE = { at: [MESS.x[1] - 0.02, 1.28, 9.92], w: 0.84, h: 0.52 };

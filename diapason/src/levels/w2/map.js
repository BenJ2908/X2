// Where things are on Swell Deck. Metres. The louvres are at the north end (-z), the lift and the lobby at the south end.
export const HALF = 32; // from the middle to the long walls
export const LONG = 50; // from the middle to the ends
export const H = 28;

export const BAYS = [-19, 0, 19]; // Shutters One, Two and Three
export const BAY = { w: 16, h: 20, blades: 12, z: -50 };
export const CRANKS = [
  [-29.5, -46.8],
  [9.5, -46.8],
  [28.6, -46.8],
];
export const NAMES = ['One', 'Two', 'Three'];

export const UP = 6; // the galleries, the booth, everything one floor up
export const SIDE = 31.2; // outer edge of the side galleries; they are 2.6 m wide
export const RAIL_Y = 15.5; // the rails that cutters hang from
export const WEST = -21;
export const EAST = 21;

export const RUN = { x: -9.5, y: 16.6, z0: 31, z1: -37 }; // the crane: top of its rails
export const WALK = { x: -12.1, y: 16.6, z0: 47.6, z1: -13 }; // the catwalk that goes along beside it
export const BOOTH = [26.6, UP, -2.25]; // the odd quarter puts its door where paths can find it
export const STORES = { x: 24.4, z: -2 };
export const CHEST = [31.4, 0, -24.7]; // half way between two ribs

/** The service way: a passage under the deck with a ramp at each end and gratings over the whole of the rest. Nobody can fall into it. */
export const TRENCH = { x0: 9.4, x1: 10.8, z0: -41, z1: 11, y: -2.05, run: 4 };
export const GRATES = [[TRENCH.z0 + TRENCH.run, TRENCH.z1 - TRENCH.run]];

/** The tender, once it has let itself in. It hangs in the air with its chin on the deck. */
export const WHALE = { x: 0, y: 3.75, z: -40.5 };
export const LIP = -32.4; // where its ramp ends
export const FORT = { x: -9.5, z: -21.5 }; // where they dig in, right under the crane

/** Achterberg's own cutter, on the middle rail, pointing at the way out. */
export const HERS = { x: 0, y: 10.2, z: 27, rail: 14.2 };

export const LIFT = { x: 0, z: 56.05, half: 1.45, top: 33.5 };
export const SHAFT = { x: 1.75, z: [54.35, 57.8], h: 38 };
export const LOBBY = { x: [-7, 7], z: [50.7, 54], h: 3.4 };
/** What goes by outside the grille on the way down: the height of each floor. */
export const FLOORS = { laundry: 29.4, pies: 24.7, pipes: 20, gap: 14.6, never: 9.8, hats: 5.2 };

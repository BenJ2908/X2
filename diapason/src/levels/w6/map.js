// Where everything in Watch Six is. One list of numbers for the building, the guards and the beats.
// x runs west to east, z runs north (the cell) to south (the lobby and the way in), y is up. The canteen is one deck higher.

export const UP = 6.6; // floor of the canteen above the floor of the Echo

/** name: { x: [from, to], z: [from, to], h }. Walls between neighbours are 0.7 thick. */
export const ROOMS = {
  deep: { x: [-5.6, 5.6], z: [-8, 3], h: 5.6 }, // C 11
  cs: { x: [-9.5, 9.5], z: [3.7, 6.9], h: 3.3 }, // ring C is three sides only: the fourth is whatever is behind her wall
  cw: { x: [-9.5, -6.3], z: [-2.4, 3], h: 3.3 },
  ce: { x: [6.3, 9.5], z: [-2.4, 3], h: 3.3 },
  crawl: { x: [-11.6, -10.2], z: [-7.6, 2], h: 1.55 },
  bs: { x: [-15.5, 15.5], z: [7.6, 10.8], h: 3.3 },
  bn: { x: [-15.5, 15.5], z: [-15.6, -12.4], h: 3.3 },
  bw: { x: [-15.5, -12.3], z: [-11.7, 6.9], h: 3.3 },
  be: { x: [12.3, 15.5], z: [-11.7, 6.9], h: 3.3 },
  guard: { x: [16.2, 22.8], z: [-6.6, 1.8], h: 3.1 },
  scullery: { x: [16.2, 22.8], z: [2.5, 6.3], h: 3 },
  records: { x: [-22.8, -16.2], z: [-7, 4], h: 3.6 },
  as: { x: [-26.7, 26.7], z: [11.5, 14.7], h: 3.3 },
  an: { x: [-26.7, 26.7], z: [-19.5, -16.3], h: 3.3 },
  aw: { x: [-26.7, -23.5], z: [-15.6, 10.8], h: 3.3 },
  ae: { x: [23.5, 26.7], z: [-15.6, 10.8], h: 3.3 },
  sill: { x: [-1.7, 1.7], z: [15.4, 18.4], h: 3.1 },
  lobby: { x: [-8, 8], z: [19.1, 31.1], h: 4.3 },
  stairs: { x: [1, 7], z: [31.8, 36], h: 3.4 },
  shaft: { x: [-10.3, -8.7], z: [26.4, 28], h: UP + 3 },
  canteen: { x: [-19.6, -11], z: [22.6, 31.4], h: 2.9, y: UP },
};
/** Little rooms behind the south wall of ring A: x of the middle, number, what is on the card. */
export const CELLS = {
  asleep: { at: -6.6, n: 'A 5', name: 'SANG' },
  empty: { at: -13.8, n: 'A 4', name: 'EMPTY\nWE THINK' },
  hold: { at: 6.6, n: 'A 6', name: 'VISITORS' },
  chat: { at: 20, n: 'A 8', name: 'KNOWS WHY' },
};
export const CELL = { w: 2.6, z: [15.4, 18.1] };

/** Doors made of foam. id: x, z, which way it faces, width. `neck` is how deep the wall is there. */
export const DOORS = {
  spoke: { x: 0, z: 11.15, ry: 0, w: 1.5 }, // ring A to ring B
  east: { x: 10.9, z: 0.3, ry: Math.PI / 2, w: 1.4 }, // ring B to ring C. It squeaks
};
export const C11 = { x: 0, z: 3.35 }; // her door, facing south
export const HATCH = { x: -10.65, z: 27.2, y: UP + 0.75 }; // in the canteen wall
export const SHAFT = { x: -9.5, z: 27.2 };

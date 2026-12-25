// THE SIMULATOR in numbers: how big the hall is, what the padded blocks are like, and which of them stand where in each of the
// rooms it can turn into. Metres. North is -z; the way in is at the south end.
import { makeRng } from '../../core/util.js';

export const HALL = { x: 17, z: 13, h: 8.6 };
export const PLATE = { x: 0, z: 9.7 };
/** Where they keep the enemy. wall: which side of the hall; at: along it. */
export const CUPBOARDS = [
  { id: 'c1', wall: 'w', at: 5 },
  { id: 'c2', wall: 'w', at: -5 },
  { id: 'c3', wall: 'n', at: -11.6 },
  { id: 'c4', wall: 'n', at: 11.6 },
  { id: 'c5', wall: 'e', at: -5 },
  { id: 'c6', wall: 'e', at: 5 },
];
export const HATCH = { x: -9, z: 13 };
/** Twenty bulbs on the north wall, ten on either side of the board. r: how large; the medals are larger. */
export const BULBS = Array.from({ length: 20 }, (_, i) => {
  const side = i < 10 ? -1 : 1;
  const c = i % 5;
  const row = Math.floor((i % 10) / 5);
  const medal = i === 4 || i === 9 || i === 19;
  return { x: (side < 0 ? -9.55 : 5.75) + c * 0.95, y: 4.62 - row * 0.86, z: -HALL.z + 0.2, r: medal ? 1.75 : 1 };
});
export const UP = 2.8; // the upper floor of the ring

/**
 * The blocks. w along, d through, h high; y: how high its foot is when it is in place (0). drop: comes out of the ceiling, not the
 * floor. Every one of them is a cushion with opinions.
 */
export const KIT = {
  low: { w: 3, d: 0.9, h: 1.15 },
  wall: { w: 3, d: 0.9, h: 2.8 },
  deck: { w: 4, d: 4, h: UP },
  step: { w: 2, d: 2, h: UP },
  ramp: { w: 2, d: 5, h: UP },
  slab: { w: 4, d: 4, h: 0.45, y: UP - 0.45, drop: true },
  pad: { w: 1.9, d: 0.7, h: 1.05, y: UP, drop: true },
  bag: { w: 1.1, d: 1.1, h: 3, y: 0.14, drop: true, round: true },
};
const Q = Math.PI / 2;

/** Long lanes: four rows of walls the length of the hall, with holes in them. Somebody at the far end can see you. */
function lanes() {
  const out = [];
  const row = (z, walls, lows) => {
    for (const x of walls) out.push(['wall', x, z, 0]);
    for (const x of lows) out.push(['low', x, z, 0]);
  };
  row(-7.6, [-12.9, -9.8, -1.6, 1.5, 9.8, 12.9], [-5.7, 5.7]);
  row(-2.5, [-8.3, -5.2, 5.2, 8.3], [-12.6, 0, 12.6]);
  row(2.5, [-12.9, -9.8, -1.6, 1.5, 9.8, 12.9], [-5.7, 5.7]);
  row(7.4, [-7.6, 7.6], [-11.6, 11.6, -3.4, 3.4]);
  for (const [x, z] of [[-3.6, -5], [3.6, -5], [-3.8, 0], [3.8, 0], [-8, 5], [8, 5]]) out.push(['bag', x, z, 0]); // prettier-ignore
  return out;
}

/** A ring on two storeys: a court in the middle, a corridor round the outside, four ways through underneath and four ways up. */
function ring() {
  const out = [];
  const under = ['2,6', '-2,-6', '10,2', '-10,-2'];
  const deck = (x, z) => out.push([under.includes(`${x},${z}`) ? 'slab' : 'deck', x, z, 0]);
  for (const x of [-10, -6, -2, 2, 6, 10]) for (const z of [-6, 6]) deck(x, z);
  for (const x of [-10, 10]) for (const z of [-2, 2]) deck(x, z);
  // a ramp climbs toward its own -z
  out.push(['ramp', -10.5, 9, -Q], ['step', -7, 9, 0], ['ramp', 10.5, -9, Q], ['step', 7, -9, 0]);
  out.push(['ramp', 3.5, -3, -Q], ['step', 7, -3, 0], ['ramp', -3.5, 3, Q], ['step', -7, 3, 0]);
  for (const [x, z, a] of [[-6, 7.2, 0], [6, 7.2, 0], [-6, -7.2, 0], [6, -7.2, 0], [-8.7, 6, Q], [8.7, -6, Q], [-10, 2.6, 0], [10, -2.6, 0]]) out.push(['pad', x, z, a]); // prettier-ignore
  out.push(['low', 0, 0, 0], ['low', 14.6, 0, 0], ['low', -14.6, 0, 0], ['low', 0, -10.6, Q]);
  for (const [x, z] of [[-14, -9.4], [14, 9], [4.4, 1.2], [-4.4, -1.2]]) out.push(['bag', x, z, 0]); // prettier-ignore
  return out;
}

/** A maze you can see over, until you duck. One low wall from most of the crossings of a grid, in some direction or other. */
function maze() {
  const out = [];
  const S = 3.4;
  const rng = makeRng('kitchen');
  const taken = new Set();
  const sides = {}; // how many walls each square of the grid has already: never more than two, so there is always a way on
  const squares = (x, z, up) => (up ? [[x - S / 2, z], [x + S / 2, z]] : [[x, z - S / 2], [x, z + S / 2]]).map((q) => q.map((v) => v.toFixed(1)).join()); // prettier-ignore
  const free = (x, z) => {
    if (Math.abs(x) > 15.2 || z < -11.4 || z > 8.2) return false;
    if (Math.hypot(x - PLATE.x, z - PLATE.z) < 2.6) return false;
    return CUPBOARDS.every((c) => {
      const [cx, cz] = c.wall === 'n' ? [c.at, -HALL.z] : [c.wall === 'w' ? -HALL.x : HALL.x, c.at];
      return Math.hypot(cx - x, cz - z) > 3.4;
    });
  };
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 2; j++) {
      const bag = rng() < 0.13;
      const far = rng() < 0.3;
      const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rng() * 4)]; // prettier-ignore
      const x = i * S;
      const z = j * S;
      if (bag && free(x, z)) {
        if (!taken.has(`${x},${z}`)) out.push(['bag', x, z, 0]);
        continue;
      }
      const mx = x + (dx * S) / 2;
      const mz = z + (dz * S) / 2;
      const key = `${mx.toFixed(1)},${mz.toFixed(1)}`;
      const by = squares(mx, mz, !!dz);
      if (far || taken.has(key) || !free(mx, mz) || by.some((q) => sides[q] > 1)) continue;
      for (const q of by) sides[q] = (sides[q] || 0) + 1;
      taken.add(key);
      taken.add(`${x},${z}`);
      taken.add(`${x + dx * S},${z + dz * S}`);
      out.push(['low', mx, mz, dz ? Q : 0]);
    }
  return out;
}

/** For something large: an empty floor, and a few things to be behind. */
function ballroom() {
  const out = [];
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      out.push(['wall', s * 9.4, t * 6.2, 0], ['wall', s * 11.4, t * 4.2, Q], ['bag', s * 4.6, t * 8.4, 0], ['low', s * 14, t * 9.6, Q]);
      out.push(['bag', s * 14.4, t * 1.6, 0]);
    }
  return out;
}

/** tint: the colour of the padding, and of the lines on the floor. */
export const ROOMS = {
  lanes: { name: 'Long lanes', tint: 0xa8452f, line: 'oxide', blocks: lanes() },
  ring: { name: 'The gallery', tint: 0x4b7f6e, line: 'bottle', blocks: ring() },
  maze: { name: "Somebody's kitchen", tint: 0xd09a3a, line: 'mustard', blocks: maze() },
  ballroom: { name: 'The ballroom', tint: 0x5b6a86, line: 'slate', blocks: ballroom() },
};

// The building: a drill hall tiled in grey and padded to the height of a head, six cupboards, a pantry, and somewhere to change.
import { Plan, STYLES, bench, caged, crate, face, floorSign, locker, rail, sign, vent } from '../../gfx/kit.js';
import { departureBoard } from '../../gfx/decks/front/station.js';
import { coatRow, gramophone, shelfOfThings } from '../../gfx/decks/front/crewprops.js';
import { BULBS, CUPBOARDS, HALL, HATCH, KIT, PLATE, ROOMS } from './map.js';

const T = 0.35; // wall
const PAD = 2.36; // the padding goes this high
const GREY = 0xb4b8b0;
const Q = Math.PI / 2;

STYLES.drill = {
  surf: 'tile',
  floor(b, r) {
    const [x0, x1] = r.x;
    const [z0, z1] = r.z;
    b.quad('tile', { p: [[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]], seg: 0.95, tint: 0xa9ada4, gloss: 0.75 }); // prettier-ignore
    b.wall({ at: [0, -0.5, 0], size: [r.w + 0.7, 0.5, r.d + 0.7], surf: 'tile' });
    lines(b);
  },
  wall(b, w) {
    for (const s of w.segs) {
      const lay = (mat, y0, y1, o) => {
        const a = Math.max(s.y0, y0);
        const c = Math.min(s.y1, y1);
        if (c - a > 0.01) face(b, mat, s.x0, s.x1, a, c, { seg: 1, ...o });
      };
      lay('tufted', 0, PAD, { tint: 0xa9b3a8 });
      lay('tile', PAD, 5.3, { tint: GREY, gloss: 0.85 });
      lay('tile', 5.3, 5.75, { tint: 0x7c3a2c, gloss: 0.8 });
      lay('tile', 5.75, w.h, { tint: 0x8f968f, gloss: 0.9 });
    }
    rail(b, 'iron', w, 0, [[0.05, 0], [0.05, 0.13], [0.02, 0.17], [0, 0.17]], { tint: 'ink' }); // prettier-ignore
    rail(b, 'brass', w, PAD - 0.03, [[0, 0], [0.04, 0.014], [0.05, 0.04], [0.04, 0.066], [0, 0.08]], { crease: 1.2 }); // prettier-ignore
    for (const s of w.full) {
      const L = s.x1 - s.x0;
      const n = Math.max(1, Math.round(L / 4.3));
      for (let i = 0; i <= n; i++) {
        const x = Math.min(w.len - 0.16, Math.max(0.16, s.x0 + (L * i) / n));
        b.box('enamel', { at: [x, PAD + 0.06, 0.05], size: [0.26, w.h - PAD - 0.06, 0.1], tint: 0x6c746e, bevel: 0.02, seg: 1.4 });
        b.box('enamel', { at: [x, w.h - 0.5, 0.13], size: [0.34, 0.5, 0.26], tint: 0x6c746e, bevel: 0.03 });
      }
    }
  },
  ceiling(b, r) {
    const [x0, x1] = r.x;
    const [z0, z1] = r.z;
    const y = r.h;
    b.quad('panel', { p: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], seg: 1.7, tint: 0x5e6660 }); // prettier-ignore
    b.wall({ at: [0, y, 0], size: [r.w + 0.7, 0.3, r.d + 0.7], noNav: true });
    // the lids that things come down through
    const seen = new Set();
    for (const R of Object.values(ROOMS))
      for (const [kind, x, z, a] of R.blocks) {
        const K = KIT[kind];
        if (!K.drop || seen.has(`${kind}${x},${z}`)) continue;
        seen.add(`${kind}${x},${z}`);
        const w = K.w + 0.24;
        const d = K.d + 0.24;
        b.at({ x, y, z, ry: a }, () => {
          b.box('iron', { at: [0, -0.012, 0], size: [w, 0.012, d], tint: 'ink', bevel: 0, skip: 'y+' });
          for (const s of [-1, 1]) {
            b.box('brass', { at: [0, -0.03, (s * d) / 2], size: [w + 0.06, 0.03, 0.05], bevel: 0.008, skip: 'y+' });
            b.box('brass', { at: [(s * w) / 2, -0.03, 0], size: [0.05, 0.03, d - 0.05], bevel: 0.008, skip: 'y+' });
          }
        });
      }
    // big enamel shades let into the ceiling: nothing hangs, so nothing is in the way
    for (const x of [-13.4, -4.6, 4.6, 13.4]) for (const z of [-9.8, 0, 9.8]) lamp(b, x, y, z);
    for (const x of [-9, 0, 9]) for (const z of [-3.4, 3.9]) lamp(b, x, y, z, 0.8);
  },
};

function lamp(b, x, y, z, k = 1) {
  b.lathe('enamel', { at: [x, y - 0.16, z], tint: 'cream', seg: 20, crease: 0.6, profile: [[0.36, 0.13], [0.62, 0], [0.66, 0], [0.66, 0.16]] }); // prettier-ignore
  b.glow('lathe', { at: [x, y - 0.05, z], tint: 0xfff0cf, power: 9 * k, seg: 16, profile: [[0, -0.05], [0.24, -0.035], [0.37, 0.01]] }); // prettier-ignore
  b.light({ at: [x, y - 0.45, z], color: 0xffe9c4, power: 30 * k, range: 17, clear: 0.4 });
}

/** Three games painted on one floor, in three colours, as in any gymnasium: here they are where the blocks come up. */
function lines(b) {
  const W = 0.055;
  let n = 0;
  for (const [id, R] of Object.entries(ROOMS)) {
    if (id === 'ballroom') continue;
    const y = 0.003 + n++ * 0.0015;
    for (const [kind, x, z, a] of R.blocks) {
      const K = KIT[kind];
      if (K.y) continue;
      const hw = K.w / 2 + 0.05;
      const hd = K.d / 2 + 0.05;
      const strip = (p, q, r, s) => b.quad('enamel', { p: [[p, y, s], [q, y, s], [q, y, r], [p, y, r]], tint: R.line, gloss: 1.3, seg: 2 }); // prettier-ignore
      b.at({ x, z, ry: a }, () => {
        strip(-hw, hw, -hd, -hd + W);
        strip(-hw, hw, hd - W, hd);
        strip(-hw, -hw + W, -hd + W, hd - W);
        strip(hw - W, hw, -hd + W, hd - W);
      });
    }
  }
}

/** A cupboard is a cupboard: hooks, a shelf of folded things, one bulb. */
STYLES.cupboard = {
  surf: 'wood',
  floor(b, r) {
    const [x0, x1] = r.x;
    const [z0, z1] = r.z;
    b.quad('lino', { p: [[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]], seg: 1.2, tint: 0xb89f7a }); // prettier-ignore
    b.wall({ at: [(x0 + x1) / 2, -0.5, (z0 + z1) / 2], size: [r.w + 0.7, 0.5, r.d + 0.7], surf: 'wood' });
  },
  wall(b, w) {
    for (const s of w.segs) face(b, 'panel', s.x0, s.x1, s.y0, s.y1, { tint: 0xc9a262, seg: 1.2 });
    rail(b, 'walnut', w, 1.72, [[0, 0], [0.03, 0], [0.03, 0.12], [0, 0.12]], {}); // prettier-ignore
  },
  ceiling(b, r) {
    const [x0, x1] = r.x;
    const [z0, z1] = r.z;
    b.quad('panel', { p: [[x0, r.h, z0], [x1, r.h, z0], [x1, r.h, z1], [x0, r.h, z1]], seg: 1.6, tint: 0x9c8252 }); // prettier-ignore
    b.wall({ at: [(x0 + x1) / 2, r.h, (z0 + z1) / 2], size: [r.w + 0.7, 0.2, r.d + 0.7], noNav: true });
    caged(b, { at: [(x0 + x1) / 2, r.h, (z0 + z1) / 2], power: 5 });
  },
};

const WALL = { w: Q, e: -Q, n: 0, s: Math.PI };
const NOTE = ['CUPBOARD 1', 'CUPBOARD 2\nMOPS', 'CUPBOARD 3', 'CUPBOARD 4\nDO NOT LEAN', 'CUPBOARD 5\nLAUNDRY', 'CUPBOARD 6'];

export function build(b, L) {
  const p = new Plan(b, L);
  const { x: X, z: Z, h: H } = HALL;
  const F = (L.simFrames = {});
  p.room('hall', { x: [-X, X], z: [-Z, Z], h: H, style: 'drill', reverb: 'hall', label: 'The Simulator', probe: [0, 3, 4] });
  for (const c of CUPBOARDS) {
    const deep = [T, T + 2.3];
    const span = [c.at - 1.7, c.at + 1.7];
    const box = c.wall === 'n' ? { x: span, z: [-Z - deep[1], -Z - deep[0]] } : c.wall === 'w' ? { x: [-X - deep[1], -X - deep[0]], z: span } : { x: [X + deep[0], X + deep[1]], z: span }; // prettier-ignore
    p.room(c.id, { ...box, h: 2.7, style: 'cupboard', reverb: 'booth', dress: () => stuff(b, c, box) });
    p.link('hall', c.id, { at: c.at, w: 2.6, h: 2.3, id: c.id, door: { type: 'louvre', locked: true, auto: false, tint: 'oxide', speed: 2 } });
  }
  p.room('pantry', { x: [HATCH.x - 2.2, HATCH.x + 2.2], z: [Z + T, Z + 3.4], h: 2.8, style: 'cupboard', reverb: 'room', dress: () => pantry(b) });
  p.link('hall', 'pantry', { at: HATCH.x, w: 2.2, h: 2.3, id: 'hatch', door: { type: 'louvre', locked: true, auto: false, tint: 'mustard' } });
  p.room('way', { x: [-3.6, 3.6], z: [Z + T, Z + 5.8], h: 3, style: 'service', reverb: 'room', label: 'Changing room', dress: () => changing(b) });
  p.link('hall', 'way', { at: 0, w: 2.6, h: 2.4, id: 'in', door: { type: 'louvre', locked: true, tint: 'bottle' } });
  p.window('hall', 'e', { at: 0, y0: 5.95, w: 5, h: 1.6 });
  p.build();
  b.inCell('hall', () => {
    F.board = departureBoard(b, { at: [0, 2.7, -Z + 0.12] });
    booth(b);
    plate(b);
    signs(b);
    sockets(b);
  });
  L.mark('start', 0, 0, Z + 4.7, 0);
  L.mark('plate', PLATE.x, 0, PLATE.z, 0);
  L.mark('door', 0, 0, Z - 1.4, 0);
  L.mark('pell', HATCH.x, 0, Z + 2.5, 0);
  L.mark('counter', HATCH.x, 0, Z - 0.9, 0);
  for (const c of CUPBOARDS) {
    const [x, z] = c.wall === 'n' ? [c.at, -Z - 1.4] : [(c.wall === 'w' ? -1 : 1) * (X + 1.4), c.at];
    L.mark(c.id, x, 0, z, { n: Math.PI, w: -Q, e: Q }[c.wall]);
  }
  return F;
}

function stuff(b, c, box) {
  const x = (box.x[0] + box.x[1]) / 2;
  const z = (box.z[0] + box.z[1]) / 2;
  const back = { n: [x, 0, box.z[0]], w: [box.x[0], 0, z], e: [box.x[1], 0, z] }[c.wall];
  b.at({ x: back[0], y: 0, z: back[2], ry: WALL[c.wall] }, () => {
    if (c.id === 'c2') for (const q of [-0.9, -0.6, 0.7]) mop(b, q);
    else if (c.id === 'c5' || c.id === 'c4') shelfOfThings(b, { at: [0, 0, 0.02], w: 2.4 });
    else coatRow(b, { at: [0, 0, 0.02], y: 1.84, n: 6 });
  });
}
function mop(b, x) {
  b.tube('walnut', { r: 0.018, radial: 6, bend: 0.02, path: [[x, 0.1, 0.34], [x + 0.03, 1.75, 0.07]] }); // prettier-ignore
  b.lathe('cloth', { at: [x, 0, 0.36], tint: 0xb9b3a2, seg: 9, crease: 1, profile: [[0.16, 0], [0.13, 0.1], [0.05, 0.2], [0.02, 0.24]] }); // prettier-ignore
}
function pantry(b) {
  crate(b, { at: [HATCH.x - 1.6, 0, HALL.z + 2.8], label: 'TEA' });
  crate(b, { at: [HATCH.x + 1.65, 0, HALL.z + 2.8], label: 'SUGAR', ry: 0.2 });
}

/** Lockers down one side, the rack down the other. */
function changing(b) {
  const z = HALL.z;
  for (let i = 0; i < 5; i++) locker(b, { at: [-3.32, 0, z + 1.5 + i * 0.62], ry: Q });
  bench(b, { at: [-2.1, 0, z + 2.8], ry: Q });
  // a board with pegs, for the guns
  b.box('walnut', { at: [3.56, 0.72, z + 1.7], size: [0.06, 1.5, 2.1], bevel: 0.012 });
  for (const y of [0.7, 2.2]) b.box('brass', { at: [3.54, y, z + 1.7], size: [0.09, 0.05, 2.16], bevel: 0.012 });
  sign(b, 'ONE EACH', { at: [3.5, 2.32, z + 1.7], ry: -Q, h: 0.24 });
  sign(b, 'CHANGING ROOM\nPLEASE CHANGE', { at: [-3.58, 2.28, z + 2.8], ry: Q, h: 0.42 });
  sign(b, 'NOTHING IN THERE IS REAL\nEXCEPT THE WALLS, THE FLOOR\nAND THE BRUISES', { at: [-2.45, 1.75, z + T + 0.01], h: 0.62, w: 1.9 });
  vent(b, { at: [2.4, 2.3, z + 5.78], ry: Math.PI });
}

/** Where you say that you are ready. */
function plate(b) {
  b.at({ x: PLATE.x, z: PLATE.z }, () => {
    b.lathe('rubber', { seg: 30, crease: 0.4, profile: [[0.82, 0], [0.82, 0.018], [0.8, 0.024], [0, 0.024]] }); // prettier-ignore
    b.lathe('brass', { seg: 30, crease: 0.4, profile: [[0.9, 0], [0.9, 0.014], [0.87, 0.026], [0.83, 0.026]] }); // prettier-ignore
    floorSign(b, 'STAND HERE', { at: [0, 0.024, 0], h: 0.36, w: 1.1 });
  });
}

/** Up behind the glass, whoever is talking: a horn on a box, and a chair with nobody in it. */
function booth(b) {
  const x = HALL.x + T;
  const y = 5.75;
  b.quad('panel', { p: [[x + 2.4, y, 3], [x + 2.4, y, -3], [x + 2.4, y + 2.2, -3], [x + 2.4, y + 2.2, 3]], tint: 0x9c6a3c, seg: 1.4 }); // prettier-ignore
  b.quad('panel', { p: [[x, y, 3], [x + 2.4, y, 3], [x + 2.4, y, -3], [x, y, -3]], tint: 0x4a3a2a, seg: 1.4 }); // prettier-ignore
  b.quad('panel', { p: [[x, y + 2.2, -3], [x + 2.4, y + 2.2, -3], [x + 2.4, y + 2.2, 3], [x, y + 2.2, 3]], tint: 0x6b5a44, seg: 1.4 }); // prettier-ignore
  for (const s of [-1, 1]) {
    const p = [[x, y, s * 3], [x + 2.4, y, s * 3], [x + 2.4, y + 2.2, s * 3], [x, y + 2.2, s * 3]]; // prettier-ignore
    b.quad('panel', { p: s > 0 ? p.reverse() : p, tint: 0x9c6a3c, seg: 1.4 });
  }
  gramophone(b, { at: [x + 0.8, y + 0.1, 0.4], ry: -Q });
  b.light({ at: [x + 1, y + 1.9, -0.6], color: 0xffc27a, power: 9, range: 7, clear: 0.3 });
}

/** What the bulbs sit in (sim/tally.js lights them). */
function sockets(b) {
  const z = -HALL.z;
  for (const s of [-1, 1]) {
    const x = s < 0 ? -7.65 : 7.65;
    b.box('walnut', { at: [x, 3.25, z + 0.07], size: [4.95, 1.95, 0.1], bevel: 0.02 });
    for (const y of [3.22, 5.17]) b.box('brass', { at: [x, y, z + 0.09], size: [5.03, 0.06, 0.16], bevel: 0.014 });
    for (const e of [-1, 1]) b.box('brass', { at: [x + e * 2.48, 3.28, z + 0.09], size: [0.06, 1.9, 0.16], bevel: 0.014 });
  }
  BULBS.forEach((q) => {
    b.at({ x: q.x, y: q.y, z: z + 0.12, rx: Math.PI / 2 }, () => b.lathe('brass', { seg: 16, crease: 0.6, profile: [[0, 0], [0.24 * q.r, 0], [0.22 * q.r, 0.03], [0.17 * q.r, 0.05], [0.12 * q.r, 0.07]].reverse(), flip: true })); // prettier-ignore
  });
  sign(b, 'QUESTIONS ANSWERED', { at: [-7.65, 5.46, z + 0.02], h: 0.3 });
  sign(b, '5, 10 AND 20: MEDALS', { at: [7.65, 5.46, z + 0.02], h: 0.3 });
}

function signs(b) {
  const { x: X, z: Z } = HALL;
  CUPBOARDS.forEach((c, i) => {
    const at = { n: [c.at, 2.62, -Z + 0.02], w: [-X + 0.02, 2.62, c.at], e: [X - 0.02, 2.62, c.at] }[c.wall];
    sign(b, NOTE[i], { at, ry: WALL[c.wall], h: NOTE[i].includes('\n') ? 0.5 : 0.32 });
  });
  sign(b, 'KITCHEN\nNOT PART OF THE EXERCISE', { at: [HATCH.x, 2.62, Z - 0.02], ry: Math.PI, h: 0.5 });
  sign(b, 'WAY OUT\nFOR NOW', { at: [0, 2.72, Z - 0.02], ry: Math.PI, h: 0.5 });
  sign(b, 'THE PADDING IS FOR YOUR COMFORT.\nPLEASE DO NOT BECOME COMFORTABLE.', { at: [9.2, 2.8, Z - 0.02], ry: Math.PI, h: 0.75, w: 4.6 });
  sign(b, 'THE ROOM IS NOT MOVING.\nYOU ARE.', { at: [X - 0.02, 3.5, 0], ry: -Q, h: 0.7, w: 3.4 });
}

// The moving parts of Battery Six and the few things in the sky nobody else builds. All ModelBuilder functions.
// Gun space: metres, muzzles along -z, y up. The cradle's origin is on the trunnions; a barrel's is on its own bore, level
// with them; the ring's is in the middle of the floor.
import * as THREE from 'three';
import { clamp, TAU } from '../../core/util.js';
import { ShipBuilder, ball, both, curve, pipe, ring, rod, rope, skin, turn, turnAft, around } from '../../gfx/ships/kit.js';
import { SHIPS } from '../../gfx/ships.js';

export const DEG = Math.PI / 180;
/** Where everything is. eye is from the trunnions, and tips with the gun by `tip` of its elevation. */
export const GEO = {
  room: 5.6, // inside of the wall
  wall: 2.2, // top of the wall, where the cupola runs
  dome: { y: 2.35, r: 5.35, slot: 0.95, crown: 80 * DEG },
  trunnion: [0, 3.3, -0.9],
  eye: [0, 0.6, 1.4],
  tip: 0.86,
  bore: 0.62, // half the distance between the barrels
  muzzle: 6.0,
  low: -13 * DEG,
  high: 72 * DEG,
  throw: 0.34, // how far a barrel kicks back
};

/** A flat bar bent along frames [{ p, s, n }]: place, unit vector across, unit vector outward. */
export function strap(b, mat, F, w, d, o = {}) {
  const [pos, nor, uv, idx] = [[], [], [], []];
  const face = (a, c, n) => {
    const base = pos.length / 3;
    F.forEach((f, i) => {
      for (const [k, q] of [a, c].entries()) {
        for (let j = 0; j < 3; j++) pos.push(f.p[j] + (f.s[j] * q[0] * w) / 2 + (f.n[j] * q[1] * d) / 2);
        for (let j = 0; j < 3; j++) nor.push(f.s[j] * n[0] + f.n[j] * n[1]);
        uv.push(k * w, i * 0.3);
      }
      if (i) idx.push(base + i * 2 - 2, base + i * 2 - 1, base + i * 2 + 1, base + i * 2 - 2, base + i * 2 + 1, base + i * 2);
    });
  };
  face([-1, 1], [1, 1], [0, 1]);
  face([1, 1], [1, -1], [1, 0]);
  face([1, -1], [-1, -1], [0, -1]);
  face([-1, -1], [-1, 1], [-1, 0]);
  // whichever way the bar runs, its faces have to look outward
  const e = new THREE.Vector3(...F[1].p).sub(new THREE.Vector3(...F[0].p));
  const up = new THREE.Vector3(...F[0].s).cross(e);
  if (up.dot(new THREE.Vector3(...F[0].n)) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  b.mesh(mat, { ...o, pos, nor, uv, idx });
}
const D = GEO.dome;
/** Frames up the dome at azimuth az (0 ahead, positive left), between two elevations from its centre. */
export const meridian = (az, a0, a1, n, r = D.r) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const e = a0 + ((a1 - a0) * i) / n;
    const o = [-Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)];
    return { p: [o[0] * r, D.y + o[1] * r, o[2] * r], s: [Math.cos(az), 0, -Math.sin(az)], n: o };
  });
/** Frames up the edge of the slot, which has straight sides. */
export const slotEdge = (x, a0, a1, n, r = D.r) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const e = a0 + ((a1 - a0) * i) / n;
    const q = Math.sqrt(r * r - x * x);
    return { p: [x, D.y + Math.sin(e) * q, -Math.cos(e) * q], s: [1, 0, 0], n: [0, Math.sin(e), -Math.cos(e)] };
  });
/** Frames round the dome at one elevation, leaving the slot open. */
export const parallel = (e, n, r = D.r) => {
  const a0 = Math.asin(clamp(D.slot / (r * Math.cos(e)), 0, 1));
  return Array.from({ length: n + 1 }, (_, i) => {
    const az = a0 + ((TAU - 2 * a0) * i) / n;
    const o = [-Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)];
    return { p: [o[0] * r, D.y + o[1] * r, o[2] * r], s: [Math.sin(az) * Math.sin(e), Math.cos(e), Math.cos(az) * Math.sin(e)], n: o };
  });
};

// ---- what turns with the ring ----------------------------------------------------------------------------------
export function ringModel(b, o = {}) {
  if (o.dome !== false) domeFrame(b);
  // the turntable, and the bolts that hold it to the works below
  b.lathe('plate', {
    profile: [
      [2.86, 0.02],
      [2.9, 0.05],
      [2.9, 0.13],
      [2.86, 0.16],
      [0, 0.16],
    ],
    seg: 44,
    vseg: 99,
    tint: 'slate',
    gloss: 1.1,
  });
  b.torus('brass', { at: [0, 0.155, 0], R: 2.78, r: 0.025, seg: 44, tubeSeg: 5 });
  around(22, 2.62, (a, x, z) => b.cyl('brass', { at: [x, 0.16, z], r: 0.035, h: 0.022, seg: 6, bevel: 0.006 }));
  // cheeks: two big riveted plates with the trunnions in their tops
  const cheek = [
    [-1.15, 0.16],
    [2.25, 0.16],
    [2.1, 0.62],
    [1.36, 3.24],
    [1.12, 3.56],
    [0.68, 3.56],
    [0.44, 3.24],
    [-0.9, 0.62],
  ];
  both((s) => {
    b.extrude('enamel', {
      at: [s * 1.2, 0, 0],
      ry: Math.PI / 2,
      shape: cheek,
      d: 0.12,
      center: true,
      bevel: 0.02,
      tint: 'oxide',
      gloss: 1.1,
    });
    for (const [u, y, r] of [
      [0.75, 0.98, 0.38],
      [0.86, 1.82, 0.27],
      [0.9, 2.48, 0.19],
    ]) {
      for (const d of [-1, 1])
        b.torus('brass', { at: [s * 1.2 + d * 0.062, y, -u], rot: [0, 0, Math.PI / 2], R: r, r: 0.022, seg: 20, tubeSeg: 5 });
      b.cyl('iron', { at: [s * 1.2 - 0.066, y, -u], rot: [0, 0, -Math.PI / 2], r: r - 0.01, h: 0.132, seg: 20, bevel: 0, tint: 'ink' });
    }
    // rivets up both edges
    for (const [p, q] of [
      [cheek[2], cheek[3]],
      [cheek[7], cheek[6]],
    ])
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.5) / 9;
        const [u, y] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        const k = p === cheek[2] ? -0.08 : 0.08;
        ball(b, 'brass', [s * 1.13, y, -(u + k)], 0.02, { seg: 6, rings: 3 });
      }
    // the bearing, with its cap and its oiler
    b.cyl('brass', {
      at: [s * 1.2 - 0.1, GEO.trunnion[1], GEO.trunnion[2]],
      rot: [0, 0, -Math.PI / 2],
      r: 0.25,
      h: 0.2,
      seg: 24,
      bevel: 0.03,
    });
    b.cyl('brass', { at: [s * 1.2, 3.53, -0.9], r: 0.035, h: 0.1, seg: 8 });
    b.cyl('glass', { at: [s * 1.2, 3.63, -0.9], r: 0.045, h: 0.09, seg: 8, tint: 0xb8862a });
    // shells come up from under the floor in these
    pipe(
      b,
      'brass',
      curve(
        [
          [s * 0.45, 0.16, -0.5],
          [s * 0.5, 1.2, -0.55],
          [s * 0.78, 2.2, -0.7],
          [s * 0.9, 2.95, -0.85],
        ],
        9,
      ),
      0.12,
      { bend: 0, radial: 9, tint: 0x9c7238 },
    );
    for (const t of [0.5, 1.0, 1.55, 2.1])
      b.torus('brass', {
        at: [s * (0.44 + 0.13 * Math.max(0, t - 0.9)), 0.16 + t, -0.52 - 0.06 * t],
        R: 0.128,
        r: 0.018,
        seg: 12,
        tubeSeg: 4,
      });
  });
  for (const [z, y, h] of [
    [-1.95, 0.16, 0.42],
    [0.85, 0.16, 0.36],
  ])
    b.box('enamel', { at: [0, y, z], size: [2.3, h, 0.2], tint: 'oxide', bevel: 0.03 });
  b.cyl('iron', { at: [0, 0.16, -0.5], r: 0.62, r2: 0.5, h: 0.34, seg: 22, tint: 'soot' });
  ladderModel(b);
  // a lamp on a bent arm, for reading the slate by
  pipe(
    b,
    'brass',
    [
      [1.2, 3.55, -1.0],
      [1.24, 4.0, -1.25],
      [1.32, 4.1, -1.7],
    ],
    0.02,
    { bend: 0.12, radial: 6 },
  );
  b.lathe('enamel', {
    at: [1.33, 4.03, -1.74],
    profile: [
      [0.12, 0],
      [0.13, 0.01],
      [0.08, 0.08],
      [0.03, 0.12],
      [0, 0.12],
    ],
    seg: 14,
    tint: 'bottle',
  });
  ball(b, 'glowing', [1.33, 4.03, -1.74], 0.06, { tint: 0xffd9a0, power: 7, seg: 10, rings: 6 });
  // the slate hangs on the left cheek; its face is drawn by Mount
  b.at({ x: -1.5, y: 3.66, z: -1.72, ry: 0.72, rx: -0.12 }, () => {
    b.box('walnut', { at: [0, -0.27, -0.018], size: [0.74, 0.54, 0.03], bevel: 0.01 });
    b.cyl('brass', { at: [0, 0.255, 0], r: 0.018, h: 0.05, seg: 8 });
    b.box('walnut', { at: [0, -0.3, 0.02], size: [0.7, 0.025, 0.06], bevel: 0.006 });
    b.cyl('enamel', { at: [0.2, -0.272, 0.025], rot: [0, 0, Math.PI / 2], r: 0.009, h: 0.07, seg: 6, tint: 'white', bevel: 0.002 });
  });
  pipe(
    b,
    'iron',
    [
      [-1.2, 3.3, -1.1],
      [-1.42, 3.28, -1.5],
      [-1.5, 3.3, -1.74],
    ],
    0.018,
    { bend: 0.1, radial: 5 },
  );
}
function ladderModel(b) {
  both((s) =>
    pipe(
      b,
      'steel',
      [
        [s * 0.26, 0.16, 2.35],
        [s * 0.26, 2.35, 1.72],
        [s * 0.26, 3.25, 1.95],
        [s * 0.26, 3.25, 2.2],
      ],
      0.024,
      { bend: 0.2, radial: 6 },
    ),
  );
  for (let i = 0; i < 7; i++)
    b.cyl('steel', {
      at: [-0.26, 0.46 + i * 0.3, 2.35 - (0.3 + i * 0.3) * 0.288],
      rot: [0, 0, -Math.PI / 2],
      r: 0.018,
      h: 0.52,
      seg: 7,
      bevel: 0,
    });
}
function domeFrame(b) {
  const lo = -2 * DEG;
  both((s) => {
    strap(b, 'enamel', slotEdge(s * (D.slot + 0.05), lo, 90 * DEG, 20), 0.1, 0.17, { tint: 'bone' });
    strap(b, 'brass', slotEdge(s * (D.slot - 0.005), lo, 90 * DEG, 20, D.r - 0.05), 0.03, 0.05);
    for (const az of [27, 50, 76, 104, 134]) strap(b, 'enamel', meridian(s * az * DEG, lo, D.crown, 13), 0.07, 0.12, { tint: 'bone' });
    // the rack that carries the elevating shutter, notched
    for (let i = 0; i < 30; i++) {
      const [f] = slotEdge(s * (D.slot + 0.05), (4 + i * 2.7) * DEG, 1, 0, D.r - 0.1);
      b.at({ x: f.p[0], y: f.p[1], z: f.p[2], rx: (4 + i * 2.7) * DEG }, () =>
        b.box('brass', { at: [0, -0.02, 0], size: [0.05, 0.04, 0.035], bevel: 0 }),
      );
    }
  });
  strap(b, 'enamel', meridian(Math.PI, lo, D.crown, 13), 0.07, 0.12, { tint: 'bone' });
  for (const [e, w] of [
    [34, 0.06],
    [60, 0.05],
  ]) {
    const F = parallel(e * DEG, 40);
    strap(b, 'enamel', F, w, 0.1, { tint: 'bone' });
  }
  // the ring it all stands on: brass over oxide, on rollers
  b.lathe('enamel', {
    profile: [
      [5.2, 2.2],
      [5.5, 2.2],
      [5.5, 2.33],
      [5.43, 2.4],
      [5.24, 2.4],
      [5.2, 2.36],
      [5.2, 2.2],
    ],
    seg: 72,
    vseg: 99,
    tint: 'oxide',
  });
  b.torus('brass', { at: [0, 2.4, 0], R: 5.33, r: 0.035, seg: 72, tubeSeg: 5 });
  around(36, 5.19, (a, x, z) => ball(b, 'brass', [x, 2.28, z], 0.022, { seg: 6, rings: 3 }));
  // the crown: an enamel cap with a ventilator in it
  const y = D.y + D.r * Math.sin(D.crown);
  b.lathe('enamel', {
    at: [0, y, 0],
    profile: [
      [0, 0.2],
      [0.5, 0.17],
      [0.98, 0.02],
      [1.02, 0.02],
      [1.02, 0.1],
      [0.5, 0.26],
      [0, 0.29],
    ].reverse(),
    seg: 28,
    vseg: 99,
    tint: 'bone',
  });
  b.lathe('enamel', {
    at: [0, y, 0],
    profile: [
      [0, 0.16],
      [0.5, 0.13],
      [0.98, -0.02],
    ].reverse(),
    seg: 28,
    vseg: 99,
    tint: 'bottle',
    crease: 1.2,
  });
  b.torus('brass', { at: [0, y - 0.01, 0], R: 0.97, r: 0.04, seg: 28, tubeSeg: 6 });
  b.cyl('brass', { at: [0, y - 0.1, 0], r: 0.12, h: 0.24, seg: 14 });
}

// ---- what tips with the guns -------------------------------------------------------------------------------------
export function cradleModel(b) {
  b.cyl('brass', { at: [-1.16, 0, 0], rot: [0, 0, -Math.PI / 2], r: 0.12, h: 2.32, seg: 18, bevel: 0 });
  b.box('enamel', { at: [0, -0.36, -0.45], size: [0.42, 0.18, 2.3], tint: 'oxide', bevel: 0.03 });
  both((s) => {
    const x = s * GEO.bore;
    // the trough each breech slides in
    b.box('enamel', { at: [x, -0.34, -0.42], size: [0.4, 0.12, 1.9], tint: 'oxide', bevel: 0.02 });
    b.box('steel', { at: [x, -0.222, -0.42], size: [0.26, 0.03, 1.86], bevel: 0.006 });
    for (const d of [-1, 1]) {
      b.box('enamel', { at: [x + d * 0.215, -0.33, -0.55], size: [0.035, 0.3, 1.5], tint: 'oxide', bevel: 0.01 });
      b.box('brass', { at: [x + d * 0.215, -0.035, -0.55], size: [0.05, 0.03, 1.52], bevel: 0.008 });
    }
    b.torus('brass', { at: [x, 0, -1.42], rot: [Math.PI / 2, 0, 0], R: 0.225, r: 0.04, seg: 22, tubeSeg: 7 });
    b.box('enamel', { at: [x, -0.34, -1.42], size: [0.2, 0.16, 0.12], tint: 'oxide', bevel: 0.02 });
    // springs beside it, in their tubes
    b.cyl('brass', { at: [x - s * 0.02, -0.2, 0.3], rot: [-Math.PI / 2, 0, 0], r: 0.045, h: 1.5, seg: 9 });
    // feed box on the outside
    b.box('enamel', { at: [s * 0.95, -0.24, -0.5], size: [0.17, 0.3, 0.62], tint: 'bottle', bevel: 0.025 });
    b.box('brass', { at: [s * 0.95, 0.06, -0.5], size: [0.19, 0.025, 0.64], bevel: 0.008 });
    for (const z of [-0.72, -0.28]) b.cyl('brass', { at: [s * 0.95, 0.085, z], r: 0.022, h: 0.02, seg: 6 });
    // handles
    pipe(
      b,
      'steel',
      [
        [s * 0.05, -0.16, 0.12],
        [s * 0.19, -0.1, 0.2],
        [s * 0.19, 0.05, 0.3],
      ],
      0.02,
      { bend: 0.06, radial: 6 },
    );
    b.cyl('walnut', { at: [s * 0.19, 0.05, 0.3], r: 0.021, h: 0.15, seg: 10, bevel: 0.006 });
    pipe(
      b,
      'steel',
      [
        [s * 0.19, 0.2, 0.3],
        [s * 0.19, 0.225, 0.27],
        [s * 0.1, 0.1, 0.02],
      ],
      0.014,
      { bend: 0.04, radial: 5 },
    );
    b.box('brass', { at: [s * 0.19, 0.19, 0.265], size: [0.022, 0.012, 0.06], bevel: 0.004 });
  });
  // the binnacle: a brass drum with two faces, drawn by Mount
  b.at({ x: 0, y: 0.215, z: -0.02, rx: -0.3 }, () => {
    b.box('brass', { at: [0, -0.1, -0.05], size: [0.36, 0.2, 0.09], bevel: 0.03 });
    both((s) => b.torus('brass', { at: [s * 0.083, 0, 0], rot: [Math.PI / 2, 0, 0], R: 0.073, r: 0.01, seg: 20, tubeSeg: 6 }));
  });
  b.box('brass', { at: [0, 0.06, -0.05], size: [0.16, 0.1, 0.07], bevel: 0.02 });
  b.box('walnut', { at: [0, -0.18, -0.12], size: [0.3, 0.1, 0.34], bevel: 0.02 });
  seatModel(b);
}
function seatModel(b) {
  const L = { tint: 'oxblood', gloss: 1.1 };
  pipe(
    b,
    'iron',
    [
      [0, -0.3, 0.6],
      [0, -0.42, 1.0],
      [0, -0.42, 1.55],
    ],
    0.05,
    { bend: 0.15, radial: 8 },
  );
  b.box('leather', { at: [0, -0.36, 1.28], size: [0.52, 0.11, 0.48], bevel: 0.045, ...L });
  b.at({ x: 0, y: -0.24, z: 1.56, rx: -0.12 }, () => {
    b.box('leather', { size: [0.48, 0.66, 0.11], at: [0, 0, 0], bevel: 0.045, ...L });
    b.box('leather', { size: [0.3, 0.16, 0.1], at: [0, 0.72, 0], bevel: 0.04, ...L });
    b.box('brass', { size: [0.5, 0.02, 0.03], at: [0, 0.68, 0.06], bevel: 0.006 });
    for (const x of [-0.14, 0, 0.14]) for (const y of [0.18, 0.34, 0.5]) ball(b, 'brass', [x, y, -0.055], 0.011, { seg: 6, rings: 3 });
  });
  both((s) => {
    pipe(
      b,
      'steel',
      [
        [0, -0.4, 0.95],
        [s * 0.26, -0.75, 0.7],
        [s * 0.26, -1.02, 0.45],
      ],
      0.02,
      { bend: 0.1, radial: 6 },
    );
    b.box('rubber', { at: [s * 0.26, -1.06, 0.42], size: [0.13, 0.03, 0.26], bevel: 0.01 });
  });
}

/** One barrel and its breech, along -z. The jacket's shutters are separate. */
export function barrelModel(b) {
  const seg = 18;
  b.box('brass', { at: [0, -0.17, -0.2], size: [0.3, 0.33, 0.78], bevel: 0.045 });
  b.box('steel', { at: [0, 0.155, -0.22], size: [0.15, 0.035, 0.52], bevel: 0.01 });
  b.box('iron', { at: [0.02, 0.17, -0.3], size: [0.09, 0.03, 0.2], bevel: 0, tint: 'ink' });
  b.cyl('steel', { at: [0, 0, 0.27], rot: [-Math.PI / 2, 0, 0], r: 0.105, h: 0.1, seg: 16 });
  b.cyl('brass', { at: [0, 0, 0.33], rot: [-Math.PI / 2, 0, 0], r: 0.05, h: 0.08, seg: 12 });
  both((s) => b.cyl('steel', { at: [s * 0.15, 0.02, 0.05], rot: [0, 0, (-s * Math.PI) / 2], r: 0.028, h: 0.05, seg: 8 }));
  b.sphere('walnut', { at: [0.2, -0.015, 0.05], r: 0.035, seg: 10, rings: 7 });
  // the jacket: a bronze drum with room for the shutters
  const f = (z, r) => [r, -z];
  turn(
    b,
    'brass',
    [0, 0, 0],
    [
      f(-0.58, 0),
      f(-0.58, 0.19),
      f(-0.64, 0.205),
      f(-0.72, 0.205),
      f(-0.76, 0.165),
      f(-2.46, 0.155),
      f(-2.5, 0.185),
      f(-2.6, 0.185),
      f(-2.64, 0.12),
      f(-2.7, 0.1),
    ],
    { seg, tint: 0x8a5f34, gloss: 1.25 },
  );
  for (const z of [-1.18, -1.62, -2.04]) ring(b, 'brass', [0, 0, z], 0.163, 0.013, { seg, tubeSeg: 5 });
  // the barrel proper: iron, and it is the iron that glows
  turn(b, 'iron', [0, 0, 0], [f(-2.64, 0.1), f(-3.0, 0.094), f(-5.2, 0.078)], { seg, tint: 0x4a4540, gloss: 0.8 });
  for (const z of [-3.45, -4.3])
    turn(
      b,
      'brass',
      [0, 0, z],
      [
        [0.09, -0.05],
        [0.112, -0.04],
        [0.112, 0.04],
        [0.09, 0.05],
      ],
      { seg },
    );
  // the mouth is an organ pipe's
  turn(
    b,
    'brass',
    [0, 0, 0],
    [
      f(-5.14, 0.08),
      f(-5.18, 0.1),
      f(-5.24, 0.1),
      f(-5.3, 0.084),
      f(-5.62, 0.1),
      f(-5.86, 0.145),
      f(-5.97, 0.19),
      f(-6.0, 0.186),
      f(-5.96, 0.17),
      f(-5.82, 0.115),
      f(-5.5, 0.07),
    ],
    { seg: 22 },
  );
  turn(
    b,
    'iron',
    [0, 0, -5.5],
    [
      [0.07, 0],
      [0, 0.0],
    ],
    { seg, tint: 'ink', gloss: 2 },
  );
}
export const flapModel = (b) => b.box('brass', { at: [0, 0, -0.075], size: [0.074, 0.008, 0.15], bevel: 0.002, tint: 0xb98a4c });
export const starModel = (b) => {
  const s = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const r = i & 1 ? 0.075 : 0.14;
    s.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  b.extrude('brass', { ry: Math.PI / 2, shape: s, d: 0.05, center: true, bevel: 0.008 });
  b.cyl('steel', { at: [-0.05, 0, 0], rot: [0, 0, -Math.PI / 2], r: 0.03, h: 0.1, seg: 8 });
};
export const caseModel = (b) =>
  b.lathe('brass', {
    at: [0, -0.13, 0],
    profile: [
      [0, 0],
      [0.036, 0],
      [0.036, 0.012],
      [0.032, 0.018],
      [0.031, 0.2],
      [0.024, 0.235],
      [0.024, 0.27],
      [0.02, 0.27],
      [0.02, 0.1],
    ],
    seg: 9,
    vseg: 99,
    crease: 0.5,
  });
export const sightModel = (b) => {
  b.torus('brass', { rot: [Math.PI / 2, 0, 0], R: 0.088, r: 0.0055, seg: 30, tubeSeg: 5 });
  b.torus('brass', { rot: [Math.PI / 2, 0, 0], R: 0.03, r: 0.003, seg: 18, tubeSeg: 4 });
  for (const a of [Math.PI / 2, Math.PI * 1.25, Math.PI * 1.75])
    rod(b, 'brass', [Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0], [Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0], 0.0025, { seg: 4 });
  rod(b, 'brass', [0, -0.088, 0], [0, -0.36, 0.02], 0.009, { seg: 7 });
};
export const needleModel = (b) => {
  b.extrude('iron', {
    shape: [
      [-0.004, -0.014],
      [0.004, -0.014],
      [0.0015, 0.052],
      [-0.0015, 0.052],
    ],
    d: 0.003,
    bevel: 0,
    tint: 'ink',
  });
  b.cyl('brass', { rot: [Math.PI / 2, 0, 0], at: [0, 0, 0], r: 0.008, h: 0.007, seg: 8, bevel: 0.002 });
};

const kept = new Map();
/** Geometry is made once and kept: a restart builds a new gun out of the same castings. */
export function casting(key, build, B = ShipBuilder) {
  let g = kept.get(key);
  if (!g) {
    if (build.length) {
      const b = new B({ fine: false });
      build(b);
      g = b.geometry();
    } else g = build();
    kept.set(key, g);
  }
  return g;
}
/** The same shape with room for attributes of its own. */
export function copyOf(g) {
  const c = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) c.setAttribute(name, a);
  c.setIndex(g.index);
  return c;
}

// ---- the sky ----------------------------------------------------------------------------------------------------
const make = (fn) => {
  const b = new ShipBuilder({ fine: false });
  fn(b);
  return b.geometry();
};
/** Several pieces as one, with aPart saying which way each one swings: -1 left wing, 1 right wing, 0 body. */
function join(list) {
  const g = new THREE.BufferGeometry();
  const n = list.reduce((s, q) => s + q.g.attributes.position.count, 0);
  for (const name of ['position', 'normal', 'uv', 'color', 'aMat']) {
    const a = list[0].g.attributes[name];
    const out = new a.array.constructor(n * a.itemSize);
    let at = 0;
    for (const q of list) {
      out.set(q.g.attributes[name].array, at);
      at += q.g.attributes[name].array.length;
    }
    g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize, a.normalized));
  }
  const part = new Float32Array(n);
  const idx = [];
  let base = 0;
  for (const q of list) {
    const c = q.g.attributes.position.count;
    part.fill(q.part, base, base + c);
    for (const i of q.g.index.array) idx.push(i + base);
    base += c;
    q.g.dispose();
  }
  g.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
  g.setIndex(idx);
  return g;
}
const mothShape = () => {
  const P = SHIPS.moth.parts;
  const wing = (p) => (b) => b.at({ x: p.at[0], y: p.at[1], z: p.at[2] }, () => p.fn(b, {}));
  return join([
    { g: make((b) => P.body.fn(b, {})), part: 0 },
    { g: make(wing(P.wingL)), part: -1 },
    { g: make(wing(P.wingR)), part: 1 },
  ]);
};

/** A felt ball with a light in it. The light always faces the gun, down -z. */
function mineModel(b) {
  const n = 9;
  for (let i = 0; i < n; i++) {
    // skeins, wound every which way
    const t = (i / n) * Math.PI;
    b.at({ rx: 0.5 + t, ry: i * 1.3, rz: i * 0.7 }, () =>
      b.torus('felt', { R: 0.62, r: 0.36, seg: 16, tubeSeg: 7, tint: i % 3 ? (i % 2 ? 0x4d4c7e : 0x5a5990) : 0x6a4a72 }),
    );
  }
  turn(
    b,
    'leather',
    [0, 0, -0.72],
    [
      [0.36, 0],
      [0.46, 0.08],
      [0.45, 0.24],
      [0.34, 0.3],
      [0.27, 0.22],
    ],
    { tint: 0xb98a58, seg: 16 },
  );
  ball(b, 'glowing', [0, 0, -0.86], 0.25, { tint: 0x7fe8d4, power: 9, seg: 14, rings: 9 });
  around(7, 1.0, (a, x, y) =>
    rope(
      b,
      [
        [x * 0.95, y * 0.95, 0.1],
        [x * 1.22, y * 1.2, 0.35],
        [x * 1.3, y * 1.32, 0.75],
      ],
      0.03,
    ),
  );
}
/** The little yellow tug that drags the drogues about. Somebody has painted a face on it. */
function tugModel(b) {
  skin(
    b,
    'enamel',
    [
      [-3.6, 0, 0.5, 0.5, 0.5, 2],
      [-2.9, 0, 1.15, 1.15, 1.1, 2.4],
      [0.5, 0, 1.35, 1.3, 1.2, 2.6],
      [3, 0, 1.0, 1.0, 0.95, 2.2],
      [3.7, 0, 0.6, 0.6, 0.6, 2],
    ],
    { tint: 0xd39a33, ends: [0, 1] },
  );
  skin(
    b,
    'enamel',
    [
      [-1.7, 1.2, 0.7, 0.9, 0.2, 3],
      [0.6, 1.2, 0.8, 1.0, 0.2, 3],
    ],
    { tint: 0xeadfc2, ends: [0, 1], straight: true },
  );
  b.box('glowing', { at: [0, 1.4, -1.74], size: [1.1, 0.45, 0.06], tint: 0xffcf8a, power: 3 });
  ring(b, 'iron', [0, 0, 4.3], 1.3, 0.16, { tint: 0x93402c });
  around(4, 1.2, (a, x, y) => rod(b, 'iron', [0, 0, 3.6], [x, y, 4.3], 0.08, { tint: 0x93402c, seg: 5 }));
  turnAft(
    b,
    'glowing',
    [0, 0, 3.7],
    [
      [0.5, 0],
      [0, 0.3],
    ],
    { tint: 0xffa040, power: 7, seg: 10 },
  );
  ball(b, 'glowing', [0, 2.7, -0.4], 0.24, { tint: 0xff5030, power: 9, seg: 8, rings: 6 });
}

/** What the gun's sky draws: [geometry, how many at most, options for Fleet]. Pass each through casting() and copyOf(). */
export const FLEETS = {
  moth: [() => mothShape(), 26, { hinge: 0.5, span: 5.9, grain: 0.09, side: THREE.DoubleSide }],
  mine: [() => make(mineModel), 26, { grain: 0.3 }],
  drogue: [() => make((b) => SHIPS.drogue.build(b, { fine: false })), 2, { grain: 0.09 }],
  tug: [() => make(tugModel), 2, { grain: 0.08 }],
  bomber: [() => make((b) => SHIPS.bomber.build(b, { fine: false })), 6, { grain: 0.06 }],
  mute: [() => make((b) => SHIPS.bomber.parts.mute0.fn(b, { fine: false })), 10, { grain: 0.3 }],
  tender: [() => make((b) => SHIPS.tender.build(b, { fine: false })), 4, { grain: 0.05 }],
};

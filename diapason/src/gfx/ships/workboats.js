// Boats that carry things: the tram, the string barge, and the thing the gunners are allowed to shoot at.
import { C, TAU, around, ball, block, both, curve, fender, headlamp, pipe, ring, rod, rope, segs, skin, turn, turnAft } from './kit.js';
import { stick } from './decals.js';

// ---- tram: a drawing room slung inside two iron hoops -----------------------------------------------------
const CAR = [
  [-6.1, 0, 0.7, 1.0, 1.0, 3],
  [-5.8, 0, 1.15, 1.32, 1.22, 3.4],
  [-4.9, 0, 1.45, 1.5, 1.34, 4],
  [4.9, 0, 1.45, 1.5, 1.34, 4],
  [5.8, 0, 1.15, 1.32, 1.22, 3.4],
  [6.1, 0, 0.7, 1.0, 1.0, 3],
];
export function tram(b, o = {}) {
  const w = { wear: o.wreck ? 0.95 : 0.35, straight: true };
  skin(b, 'enamel', CAR, { ...w, arc: [-0.245, 0.245], sub: 1, tint: C.bottle, ends: [0, 1], n: segs(b, 26, 16) });
  skin(b, 'enamel', CAR, { ...w, arc: [0.245, 0.755], sub: 1, tint: C.cream, ends: [0, 1], n: segs(b, 26, 16) });
  both((s) => {
    pipe(b, 'brass', [[s * 1.47, 0, -5], [s * 1.47, 0, 5]], 0.035, { bend: 0, tint: C.brass });
    pipe(b, 'enamel', [[s * 1.44, -0.95, -4.9], [s * 1.44, -0.95, 4.9]], 0.03, { bend: 0, tint: C.mustard });
    // seven windows a side, each with its own blind at its own height
    for (let i = 0; i < 7; i++) {
      const z = -3.9 + i * 1.3;
      const lit = !o.wreck && i !== 4;
      const blind = 0.12 + ((i * 37) % 10) * 0.035;
      block(b, 'brass', [s * 1.45, 0.62, z], [0.07, 0.92, 1.02], { bevel: 0.02, tint: C.brass, wear: 0.3 });
      if (lit) block(b, 'glowing', [s * 1.482, 0.6 - blind / 2, z], [0.03, 0.78 - blind, 0.88], { bevel: 0, tint: 0xffcf8a, power: 2.6 });
      else block(b, 'glass', [s * 1.482, 0.6, z], [0.03, 0.78, 0.88], { bevel: 0, tint: 0x16201f });
      if (lit) block(b, 'cloth', [s * 1.484, 0.99 - blind / 2, z], [0.03, blind, 0.88], { bevel: 0, tint: 0xb58a4a });
      if (lit && i % 2) ball(b, 'cloth', [s * 1.49, 0.36, z - 0.1], 0.16, { sy: 1.3, tint: 0x2a1d18, seg: 7, rings: 5 }); // somebody going home
    }
    fender(b, s * 1.58, -0.5, -4.6, 1.1);
    fender(b, s * 1.58, -0.5, 4.6, 1.1);
  });
  // a lantern roof with a row of ventilators
  skin(b, 'enamel', [[-4.2, 1.38, 0.6, 0.36, 0, 3], [4.2, 1.38, 0.6, 0.36, 0, 3]],
    { ...w, arc: [0.25, 0.75], sub: 1, tint: C.oxide, n: 10, ends: [0, 1] });
  for (let i = 0; i < 6; i++) b.lathe('brass', { at: [0, 1.7, -3.2 + i * 1.28],
    profile: [[0.09, 0], [0.09, 0.12], [0.17, 0.16], [0.13, 0.24], [0, 0.28]], seg: segs(b, 10, 7), vseg: 99, tint: C.brass });
  // the hoops, and the sheaves that run on the wires
  for (const [i, z] of [-3.25, 3.25].entries()) {
    const snapped = o.wreck && i === 0;
    const [R, r] = [2.62, 0.11];
    b.torus('iron', { at: [0, 0.1, z], rot: [Math.PI / 2, 0, 0], R, r, seg: segs(b, 34, 20), tubeSeg: 6, tint: C.oxide, wear: 0.7,
      arc: snapped ? [0.9, 5.2] : undefined });
    if (!snapped) around(12, R, (a, x, y) => ball(b, 'brass', [x, y + 0.1, z + 0.1], 0.05, { tint: C.brass, seg: 6, rings: 4 }));
    for (const a of [0.25, 0.75, 1.25, 1.75].map((t) => t * Math.PI)) {
      const [x, y] = [Math.sin(a), Math.cos(a)];
      if (snapped && x > 0 && y < 0) continue;
      rod(b, 'steel', [x * 1.5, y * 1.35, z], [x * 2.56, y * 2.56 + 0.1, z], 0.055);
      b.torus('steel', { at: [x * 1.9, y * 1.8, z], rot: [0, 0, -a], R: 0.1, r: 0.03, seg: 8, tubeSeg: 4, tint: C.steel });
    }
    if (!snapped)
      both((s) => {
        b.lathe('brass', { at: [s * 0.42 - 0.07, 2.92, z], rot: [0, 0, -Math.PI / 2],
          profile: [[0, 0], [0.24, 0], [0.24, 0.03], [0.18, 0.06], [0.24, 0.11], [0.24, 0.14], [0, 0.14]], seg: segs(b, 16, 9), vseg: 99,
          tint: C.brass });
        rod(b, 'iron', [s * 0.42, 2.92, z], [s * 0.36, 2.62, z], 0.06);
      });
  }
  headlamp(b, [0, -0.35, -6.1], 0.22, { power: o.wreck ? 0 : 7 });
  turnAft(b, 'glowing', [0, -0.35, 6.05], [[0.1, 0], [0.07, 0.06], [0, 0.07]], { tint: 0xff4028, power: o.wreck ? 0 : 6, seg: 10 });
  for (const s of [-1, 1]) block(b, 'glass', [0, 0.52, s * 6.02], [1.1, 0.62, 0.08], { tint: 0x22312f, bevel: 0.02 });
}
export function tramPaint(b) {
  both((s) => stick(b, 'tram', (u, v) => [s * 1.43, -0.86 + v * 0.72, (s > 0 ? -1 : 1) * (u - 0.5) * 0.72], { grid: [1, 1], lift: 0.02 }));
  both((s) => stick(b, 'dept', (u, v) => [s * 1.43, -0.62 + v * 0.3, (s > 0 ? -1 : 1) * (u * 2.4 + 0.7)], { grid: [2, 1], lift: 0.02 }));
}

// ---- barge: takes strings out to where they are stretched ------------------------------------------------
const BARGE = [
  [-15.5, 1.1, 1.4, 0.5, 1.3, 2.4],
  [-14.2, 0.7, 2.9, 0.7, 1.9, 2.8],
  [-11, 0.35, 3.9, 0.75, 2.2, 3.6],
  [9, 0.3, 4.0, 0.75, 2.2, 4],
  [13.4, 0.6, 3.2, 0.75, 1.9, 3.2],
  [15, 1.0, 1.9, 0.6, 1.4, 2.6],
];
export function barge(b) {
  skin(b, 'hull', BARGE, { arc: [-0.27, 0.27], tint: 0x5b3a2c, wear: 0.85, sub: 2, ends: [0, 1] });
  skin(b, 'enamel', BARGE, { arc: [0.27, 0.36], n: 5, tint: C.mustard, wear: 0.9, sub: 2 });
  skin(b, 'enamel', BARGE, { arc: [0.64, 0.73], n: 5, tint: C.mustard, wear: 0.9, sub: 2 });
  b.box('walnut', { at: [0, 0.55, -0.6], size: [6.9, 0.25, 26], tint: 0x5d3d2a, bevel: 0.05 });
  // strings, wound on drums like cotton reels for giants
  const coils = [[-9.6, 1.9, C.copper], [-5.2, 2.15, C.brass], [-0.6, 2.0, C.steel], [3.6, 1.7, C.copper]];
  for (const [z, r, tint] of coils) {
    b.lathe('walnut', { at: [-2.6, 0.8 + r, z], rot: [0, 0, -Math.PI / 2],
      profile: [[0, 0], [r, 0], [r, 0.22], [r * 0.45, 0.26], [r * 0.45, 4.94], [r, 4.98], [r, 5.2], [0, 5.2]], seg: segs(b, 26, 14), vseg: 99,
      tint: 0x7a5236 });
    const n = b.fine ? 11 : 6;
    for (let i = 0; i < n; i++) b.torus('brass', { at: [-2.1 + (4.2 * i) / (n - 1), 0.8 + r, z], rot: [0, 0, Math.PI / 2],
      R: r * 0.76 + (i % 2) * 0.05, r: 2.3 / n, seg: segs(b, 22, 12), tubeSeg: 6, tint, wear: 0.5 });
    both((s) => block(b, 'walnut', [s * 1.7, 0.95, z + r * 0.75], [0.5, 0.5, 0.7], { rx: 0.4, tint: 0x5d3d2a }));
    rope(b, curve([[-3.3, 0.8, z - 0.4], [-1.5, 0.8 + r * 1.9, z - 0.2], [0, 1 + r * 2.02, z], [1.5, 0.8 + r * 1.9, z + 0.2],
      [3.3, 0.8, z + 0.4]], 10), 0.05);
  }
  // tarpaulined heap, crates
  skin(b, 'cloth', [[6.0, 0.8, 1.6, 0.7, 0, 3], [6.6, 0.8, 2.4, 1.7, 0, 2.6], [8.0, 0.8, 2.5, 1.9, 0, 2.6], [9.0, 0.8, 1.9, 0.9, 0, 3]],
    { arc: [0.25, 0.75], tint: 0x8f7f55, ends: [0, 1], warp: (p, i, t) => [p[0], p[1] + 0.06 * Math.sin(t * 60 + i * 9), p[2]] });
  // wheelhouse with a stovepipe and a window box
  block(b, 'enamel', [0, 2.0, 11.4], [3.4, 2.5, 2.7], { tint: C.cream, wear: 0.7, bevel: 0.12 });
  block(b, 'enamel', [0, 3.4, 11.4], [3.9, 0.22, 3.2], { tint: C.oxide, wear: 0.6, bevel: 0.08 });
  for (const x of [-1, 0, 1]) block(b, 'glowing', [x, 2.35, 10.03], [0.72, 0.8, 0.05], { tint: 0xffc67a, power: 3, bevel: 0 });
  both((s) => block(b, 'glowing', [s * 1.71, 2.35, 11.4], [0.05, 0.8, 1.3], { tint: 0xffc67a, power: 3, bevel: 0 }));
  both((s) => {
    block(b, 'walnut', [s * 1.86, 1.72, 11.4], [0.26, 0.24, 1.4], { tint: 0x7a5236 });
    for (let i = 0; i < 5; i++) ball(b, 'cloth', [s * 1.88, 1.92, 10.85 + i * 0.28], 0.13, { tint: i % 2 ? 0xc8553a : 0x4f7a45, seg: 6, rings: 4 });
  });
  b.lathe('iron', { at: [1.2, 3.5, 12.2], profile: [[0.13, 0], [0.13, 1.1], [0.22, 1.12], [0.05, 1.4]], seg: 9, vseg: 99, tint: C.iron });
  // painted eyes, so that it can see where it is going
  both((s) => {
    ball(b, 'enamel', [s * 2.35, 1.0, -14.25], 0.42, { tint: C.bone, wear: 0.4 });
    ball(b, 'enamel', [s * 2.52, 1.02, -14.52], 0.2, { tint: C.black, wear: 0 });
    for (const z of [-9, -3, 3, 9]) fender(b, s * 4.15, 0.5, z, 2.4);
    turnAft(b, 'brass', [s * 2.1, 0.1, 13.6], [[0.5, 0], [0.62, 0.3], [0.62, 1.1], [0.4, 1.7], [0.42, 2.2], [0.8, 2.8], [0.72, 2.8], [0.3, 2.2],
      [0, 2.1]], { tint: C.brass, wear: 0.7, seg: segs(b, 18, 10) });
  });
  headlamp(b, [0, 2.0, -14.9], 0.4);
  rod(b, 'walnut', [0, 0.9, -12.6], [0, 6.4, -12.2], 0.13, { r2: 0.07, tint: 0x7a5236 });
  rope(b, [[0, 6.3, -12.2], [0, 4.4, -1], [0, 3.7, 10.2]], 0.03);
  b.cyl('glowing', { at: [0, 6.4, -12.2], r: 0.12, h: 0.26, seg: 8, tint: 0xffb060, power: 7 });
}

// ---- drogue: a windsock with ideas -------------------------------------------------------------------------
export function drogue(b) {
  const n = 6;
  const R = (t) => 1.45 - 0.95 * t;
  for (let i = 0; i < n; i++) {
    const [a, c] = [i / n, (i + 1) / n];
    const z = (t) => -2.2 + 5.6 * t;
    const fold = (p, u, t) => [p[0] * (1 + 0.035 * Math.sin(t * TAU * 9 + i)), p[1] * (1 + 0.035 * Math.sin(t * TAU * 9 + i)), p[2]];
    const s = [[z(a), 0, R(a), R(a), R(a), 2], [z(c) + 0.01, 0, R(c), R(c), R(c), 2]];
    skin(b, 'cloth', s, { tint: i & 1 ? C.cream : C.red, sub: 1, warp: fold, n: segs(b, 36, 18) });
    skin(b, 'cloth', s, { tint: i & 1 ? 0x9a8c70 : 0x6a1c12, sub: 1, warp: fold, inside: true, n: segs(b, 36, 18) });
    ring(b, 'cloth', [0, 0, z(c)], R(c), 0.03, { tint: C.rope, tubeSeg: 5 });
  }
  ring(b, 'brass', [0, 0, -2.2], 1.47, 0.07, { tint: C.brass, wear: 0.6 });
  // bridle
  around(6, 1.45, (a, x, y) => rope(b, [[x, y, -2.2], [x * 0.55, y * 0.55, -3.5], [0, 0, -4.4]], 0.022));
  b.torus('brass', { at: [0, 0, -4.5], rot: [0, 0, Math.PI / 2], R: 0.13, r: 0.04, seg: 12, tubeSeg: 6, tint: C.brass });
  // a lamp in the throat, so they can see what they missed
  turn(b, 'brass', [0, 0, -1.2], [[0, -0.3], [0.2, -0.25], [0.24, 0], [0.2, 0.05]], { tint: C.brass });
  ball(b, 'glowing', [0, 0, -1.35], 0.2, { tint: 0xffb060, power: 9 });
  around(3, 1, (a, x, y) => rod(b, 'steel', [x * 0.2, y * 0.2, -1.3], [x * 1.3, y * 1.3, -1.6], 0.02, { seg: 4 }));
  // tail
  for (let i = 0; i < 5; i++) {
    const z = 3.6 + i * 0.75;
    rope(b, [[0, 0, z - 0.5], [0.08 * (i % 2 ? 1 : -1), 0.05, z], [0, 0, z + 0.4]], 0.02);
    b.at({ x: 0, y: 0, z, rz: i * 0.9 }, () => both((s) => b.extrude('cloth',
      { at: [0, 0, 0], shape: s > 0 ? [[0, 0], [0.34, -0.15], [0.34, 0.15]] : [[0, 0], [-0.34, 0.15], [-0.34, -0.15]], d: 0.02, bevel: 0.004,
      tint: i & 1 ? C.red : C.cream })));
  }
}

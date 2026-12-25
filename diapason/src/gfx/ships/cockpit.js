// The back seat of a cutter, from the inside. The eye is at the origin and looks along -z; hang the root in
// engine.vmScene (or anything that follows the camera). Achterberg has the front seat, the charts and the food.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { C, ShipBuilder, TAU, around, ball, block, both, curve, headlamp, pipe, ring, rod, rope, shipMaterial, turn, turnAft } from './kit.js';
import { decalMaterial, stick } from './decals.js';
import { skyEnv } from '../backdrop/sky.js';

// the glasshouse: z, height of the sill, half width, height above the sill
const GLASS = [
  [-2.7, -0.6, 0.62, 0.08],
  [-2.05, -0.53, 0.92, 0.95],
  [-1.0, -0.46, 0.99, 1.17],
  [0.1, -0.44, 1.02, 1.24],
  [1.0, -0.44, 1.0, 1.2],
];
const pane = (z, a) => {
  let i = 0;
  while (i < GLASS.length - 2 && GLASS[i + 1][0] < z) i++;
  const t = clamp((z - GLASS[i][0]) / (GLASS[i + 1][0] - GLASS[i][0]));
  const [, y, w, h] = GLASS[i].map((v, k) => v + (GLASS[i + 1][k] - v) * t);
  const e = 0.86;
  return [Math.sign(a) * Math.pow(Math.abs(Math.sin(a)), e) * w, y + Math.pow(Math.max(0, Math.cos(a)), e) * h, z];
};
const DASH = { x: 0, y: -0.425, z: -0.725, rx: -0.5 };
const DIALS = { revs: [-0.55, 0], steam: [-0.42, 1], hum: [-0.29, 2], heat: [0.27, 5], trim: [0.4, 4] };
const NAMES = Object.keys(DIALS);
const LAMPS = {
  badge: [-0.655, 0.06, 0x8affa8],
  left: [-0.185, 0.03, 0xff4a2a],
  right: [0.185, 0.03, 0xff4a2a],
  low: [-0.185, -0.02, 0xffb040],
  fire: [0.185, -0.02, 0xffb040],
  note: [0.0, 0.098, 0xffe2a8],
};
const FRONT = [-0.24, -0.45, -1.5]; // where her neck is
const PAINT = 0x9fc2ae; // celadon, from the same tin as the hull
const PAD = 0x2f5a49;

function room(b) {
  const bar = { tint: PAINT, bend: 0, radial: 6, wear: 0.5 };
  const arch = (z, r) => pipe(b, 'enamel', Array.from({ length: 21 }, (_, i) => pane(z, -Math.PI / 2 + (Math.PI * i) / 20)), r, bar);
  arch(-2.05, 0.024);
  arch(-1.0, 0.028);
  arch(0.1, 0.03);
  for (const a of [-1.02, -0.44, 0.44, 1.02]) pipe(b, 'enamel', [-2.7, -2.38, -2.05, -1.5, -1.0, -0.4, 0.1].map((z) => pane(z, a)),
    Math.abs(a) < 0.6 ? 0.02 : 0.016, bar);
  // where bars cross somebody has put a bolt, and where that went missing, wire
  for (const z of [-2.05, -1.0]) for (const a of [-1.02, -0.44, 0.44, 1.02]) ball(b, 'brass', pane(z, a), z < -2 ? 0.034 : 0.038,
    { tint: C.gilt, seg: 7, rings: 5, wear: 0.3 });
  both((s) => {
    const sill = [-2.7, -2.05, -1.0, 0.1].map((z) => pane(z, (s * Math.PI) / 2));
    pipe(b, 'leather', curve(sill, 9), 0.062, { bend: 0, tint: PAD, radial: 8 });
    // walls and a shelf
    const [x, w] = [s * 0.97, s * 0.72];
    const f = (p) => (s > 0 ? p : p.reverse());
    b.quad('plate', { p: f([[x, -1.1, 0.4], [x, -0.47, 0.4], [x * 0.93, -0.55, -2.1], [x * 0.93, -1.1, -2.1]]), tint: 0x55614f, wear: 0.6 });
    b.quad('walnut', { p: f([[x, -0.6, 0.2], [w, -0.62, 0.2], [w, -0.64, -1.3], [x, -0.62, -1.3]]), tint: 0x5a4030 });
  });
  // the front rail, padded, and what she has to look at
  // prettier-ignore
  pipe(b, 'leather', curve([-1.5, -1.1, -0.5, 0, 0.5, 1.1, 1.5].map((a) => { const p = pane(-2.66, a); return [p[0], p[1] - 0.03, p[2]]; }), 12),
    0.05, { bend: 0, tint: PAD, radial: 7 });
  block(b, 'walnut', [0, -0.78, -2.4], [1.24, 0.34, 0.1], { rx: -0.3, bevel: 0.03 });
  for (const x of [-0.5, 0.02, 0.2, 0.38]) {
    b.at({ x, y: -0.7, z: -2.34, rx: -0.3 }, () => {
      turnAft(b, 'brass', [0, 0, 0], [[0.075, 0], [0.08, 0.02], [0.066, 0.024]], { tint: C.brass, seg: 14 });
      turnAft(b, 'glowing', [0, 0, 0], [[0.066, 0.006], [0, 0.008]], { tint: 0xffdca0, power: 0.9, seg: 12 });
    });
  }
  // her seat: buttoned, split, mended with a different colour
  block(b, 'leather', [FRONT[0], -0.86, -1.3], [0.62, 0.62, 0.15], { rx: 0.1, tint: C.oxblood, bevel: 0.05 });
  for (const x of [-0.16, 0, 0.16]) for (const y of [-0.66, -0.8]) ball(b, 'brass', [FRONT[0] + x, y, -1.22], 0.014, { seg: 6, rings: 4 });
  block(b, 'leather', [FRONT[0] + 0.17, -0.74, -1.217], [0.14, 0.12, 0.012], { rz: 0.2, tint: C.mustard });
  both((s) => rod(b, 'brass', [FRONT[0] + s * 0.33, -1.2, -1.24], [FRONT[0] + s * 0.32, -0.52, -1.36], 0.02));
  // her shoulders, a coat with somebody else's name in it, and the scarf
  const y = FRONT[1];
  b.sphere('leather', { at: [FRONT[0], y - 0.36, -1.5], r: 0.27, sy: 0.72, seg: 18, rings: 10, tint: 0x6b4630 });
  both((s) => ball(b, 'leather', [FRONT[0] + s * 0.215, y - 0.13, -1.5], 0.12, { tint: 0x6b4630, seg: 14, rings: 9 }));
  pipe(b, 'leather', curve([[FRONT[0] - 0.09, y + 0.0, -1.44], [FRONT[0], y - 0.02, -1.39], [FRONT[0] + 0.09, y + 0.0, -1.44]], 6), 0.03,
    { bend: 0, tint: 0x4f3323, radial: 6 });
  b.torus('cloth', { at: [FRONT[0], y + 0.022, -1.505], rot: [0.12, 0, 0.06], R: 0.078, r: 0.043, seg: 18, tubeSeg: 8, tint: C.mustard });
  pipe(b, 'cloth', curve([[FRONT[0] + 0.05, y + 0.02, -1.42], [FRONT[0] + 0.1, y - 0.04, -1.37], [FRONT[0] + 0.12, y - 0.22, -1.35]], 6), 0.032,
    { bend: 0, tint: C.mustard, radial: 6 });

  // ---- your side: the dash
  b.at(DASH, () => {
    block(b, 'walnut', [0, 0, 0], [1.56, 0.21, 0.06], { bevel: 0.012 });
    for (const n of NAMES) {
      const [x] = DIALS[n];
      turnAft(b, 'brass', [x, 0, 0.026], [[0.06, 0], [0.064, 0.012], [0.058, 0.018], [0.054, 0.01]], { tint: C.brass, seg: 24, wear: 0.4 });
      around(3, 0.063, (a, px, py) => ball(b, 'steel', [x + px, py, 0.034], 0.005, { seg: 5, rings: 3 }), 0.4);
    }
    // the long scale, in a frame that was a picture frame
    for (const [x, y, w, h] of [[0, 0.092, 0.33, 0.012], [0, 0.022, 0.33, 0.012], [-0.16, 0.057, 0.012, 0.08],
      [0.16, 0.057, 0.012, 0.08]]) block(b, 'brass', [x, y, 0.036], [w, h, 0.014], { tint: C.gilt, wear: 0.4 });
    for (const [x, y] of Object.values(LAMPS)) turnAft(b, 'brass', [x, y, 0.028], [[0.014, 0], [0.015, 0.008], [0.01, 0.01]],
      { tint: C.brass, seg: 10 });
    // how far this boat has been, in something
    block(b, 'brass', [0.535, -0.0015, 0.03], [0.118, 0.063, 0.008], { tint: C.brass, wear: 0.5 });
    // the slot that did not care for her badge
    block(b, 'brass', [-0.665, -0.012, 0.034], [0.125, 0.09, 0.012], { tint: C.brass, wear: 0.6 });
    block(b, 'iron', [-0.665, 0.005, 0.041], [0.092, 0.01, 0.004], { tint: C.black, wear: 0 });
    // a row of switches, labelled by nobody
    for (let i = 0; i < 4; i++) rod(b, 'steel', [-0.06 + i * 0.04, -0.045, 0.03], [-0.06 + i * 0.04, -0.045 + (i % 3 ? 0.012 : -0.012), 0.058],
      0.004, { r2: 0.0065, seg: 6, caps: true });
    // string, holding on the end that came off in the spring
    rope(b, [[0.63, 0.12, 0.0], [0.64, 0.03, 0.036], [0.625, -0.06, 0.036], [0.63, -0.12, 0.0]], 0.006);
    rope(b, [[0.66, 0.12, 0.0], [0.645, 0.03, 0.038], [0.655, -0.06, 0.036], [0.65, -0.12, 0.0]], 0.006);
  });
  pipe(b, 'leather', [[-0.8, -0.325, -0.77], [0, -0.318, -0.78], [0.8, -0.325, -0.77]], 0.028, { bend: 0.2, tint: PAD, radial: 8 });
  block(b, 'walnut', [0, -0.352, -0.9], [1.6, 0.04, 0.26], { tint: 0x5a3a26 });
  // throttle, on the left where your hand falls
  block(b, 'brass', [-0.74, -0.57, -0.5], [0.07, 0.07, 0.3], { tint: C.brass, wear: 0.6 });

  // the green one. On her side, for a reason
  b.at({ x: 0.43, y: -0.47, z: -1.86, rx: -0.25, ry: -0.2 }, () => {
    block(b, 'enamel', [0, 0, 0], [0.2, 0.15, 0.06], { tint: 0x2f8a52, wear: 0.4 });
    ring(b, 'brass', [0, -0.018, 0.03], 0.03, 0.008, { tint: C.brass, seg: 14 });
  });
  rod(b, 'iron', [0.43, -0.54, -1.88], [0.5, -0.86, -2.0], 0.02);

  // the front edge of the bell, with the lamps that sit on it
  // prettier-ignore
  turn(b, 'brass', [0, -1.42, -2.95], [[0.86, 0.0], [0.93, -0.02], [1.01, -0.05], [1.05, 0], [1.03, 0.06], [0.93, 0.16], [0.81, 0.32],
    [0.72, 0.52], [0.68, 0.72], [0.71, 0.76], [0.71, 0.82], [0.67, 0.86], [0.6, 1.3], [0.4, 1.66], [0, 1.78]],
    { tint: C.bronze, wear: 0.62, seg: 40, crease: 0.45 });
  around(16, 0.97, (a, x, y) => ball(b, 'brass', [x, y - 1.42, -2.92], 0.022, { tint: C.gilt, seg: 6, rings: 4 }), 0.1);
  headlamp(b, [0.46, -0.42, -3.1], 0.1, { power: 4 });
  headlamp(b, [-0.5, -0.45, -3.1], 0.07, { power: 2.5 });
  junk(b);
}

/** What collects on a shelf over the years. */
function junk(b) {
  // the pie. Half of it is hers
  b.at({ x: 0.53, y: -0.232, z: -0.75, rx: 0.95, ry: -0.35 }, () => {
    const eaten = [-0.7, 3.55];
    b.lathe('skin', { at: [0, 0, 0], arc: eaten, profile: [[0, 0], [0.05, 0], [0.062, 0.028], [0.071, 0.031], [0.069, 0.038], [0.055, 0.041],
      [0, 0.05]], seg: 26, vseg: 99, crease: 0.9, tint: 0xc98a45, gloss: 1.2 });
    for (let i = 0; i < 17; i++) {
      const a = eaten[0] + 0.08 + (i / 16) * (eaten[1] - eaten[0] - 0.16);
      ball(b, 'skin', [Math.sin(a) * 0.066, 0.036, Math.cos(a) * 0.066], 0.0095, { tint: 0xd79a52, seg: 6, rings: 4, gloss: 1.1 });
    }
    // the inside, and the marks of teeth
    for (const a of eaten) for (let i = 0; i < 4; i++) ball(b, 'enamel',
      [Math.sin(a) * (0.008 + i * 0.015), 0.021, Math.cos(a) * (0.008 + i * 0.015)], 0.0135,
      { sy: 1.15, tint: i % 2 ? 0x7a2a1c : 0x9a4a22, wear: 0, seg: 7, rings: 5, gloss: 0.7 });
    block(b, 'brass', [0.052, 0.018, 0.052], [0.05, 0.075, 0.014], { ry: 0.78, tint: C.brass, wear: 0.5 });
  });
  pipe(b, 'steel', curve([[0.56, -0.35, -0.8], [0.575, -0.29, -0.76], [0.565, -0.262, -0.72]], 6), 0.007, { bend: 0, radial: 5 });
  // a flask, a tin and a pencil on a string
  b.cyl('steel', { at: [-0.62, -0.33, -0.92], r: 0.036, h: 0.17, seg: 14, tint: 0x8f9a8a });
  b.cyl('walnut', { at: [-0.62, -0.16, -0.92], r: 0.026, h: 0.03, seg: 12 });
  block(b, 'enamel', [0.31, -0.312, -0.92], [0.15, 0.045, 0.1], { ry: 0.3, tint: 0x3d6d76, wear: 0.9, bevel: 0.008 });
  rod(b, 'walnut', [0.09, -0.327, -0.86], [0.2, -0.325, -0.9], 0.005, { tint: C.mustard, seg: 6 });
}

/** Paper and paint. */
function papers(b) {
  b.at(DASH, () => {
    for (const n of NAMES) {
      const [x, i] = DIALS[n];
      stick(b, `d${i}`, (u, v) => [x + (u - 0.5) * 0.118, (v - 0.5) * 0.118, 0.032], { grid: [1, 1], lift: 0 });
    }
    stick(b, 'tally', (u, v) => [0.485 + u * 0.1, -0.024 + v * 0.045, 0.034], { grid: [1, 1], lift: 0 });
    stick(b, 'balance', (u, v) => [(u - 0.5) * 0.31, 0.027 + v * 0.06, 0.034], { grid: [1, 1], lift: 0 });
  });
  const card = (name, x, y, z, w, h, o = {}) => b.at({ x, y, z, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0 },
    () => stick(b, name, (u, v) => [(u - 0.5) * w, v * h, 0], { grid: [1, 1], lift: 0, tint: 0xcfc4ae }));
  card('photo', -0.45, -0.322, -0.83, 0.105, 0.105, { rx: -0.2, ry: 0.35, rz: 0.06 });
  card('postcard', -0.3, -0.325, -0.9, 0.17, 0.127, { rx: -0.16, ry: 0.12, rz: -0.05 });
  card('chart', 0.32, -0.328, -0.8, 0.34, 0.2, { rx: -1.5, ry: -0.3 });
  card('form', 0.79, -0.6, -0.72, 0.16, 0.21, { rx: -1.45, ry: -0.5 });
  b.at({ x: 0.43, y: -0.47, z: -1.86, rx: -0.25, ry: -0.2 },
    () => stick(b, 'heater', (u, v) => [(u - 0.5) * 0.16, 0.022 + v * 0.045, 0.032], { grid: [1, 1], lift: 0 }));
}

const HEAD = (b) => {
  // seen from behind: ginger, pinned up with a pencil, goggles pushed back, no two pins the same
  const hair = [0xa4552a, 0xae5e2e, 0x994c25];
  ball(b, 'skin', [0, 0.125, -0.02], 0.085, { sy: 1.25, seg: 14, rings: 9 });
  b.cyl('skin', { at: [0, 0.0, 0.0], r: 0.046, r2: 0.044, h: 0.09, seg: 12, bevel: 0 });
  ball(b, 'skin', [0, 0.16, 0.004], 0.098, { sy: 1.02, tint: hair[0], seg: 16, rings: 10, gloss: 0.8 });
  // locks gathered up from the nape to the knot
  for (let i = 0; i < 17; i++) {
    const a = -1.6 + (i / 16) * 3.2;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    pipe(b, 'skin', curve([[x * 0.066, 0.055 + 0.03 * Math.abs(a), z * 0.062 + 0.005], [x * 0.099, 0.12, z * 0.092 + 0.004],
      [x * 0.09, 0.19, z * 0.09 + 0.006], [x * 0.036, 0.246, z * 0.045 + 0.02]], 7), 0.0095 + 0.003 * (i % 3),
      { bend: 0, tint: hair[i % 3], radial: 6, gloss: 0.8 });
  }
  ball(b, 'skin', [0.012, 0.268, 0.03], 0.046, { sy: 0.9, tint: hair[1], seg: 12, rings: 8, gloss: 0.8 });
  for (const [a, r] of [[0, 0.046], [1.1, 0.044], [2.2, 0.045]]) b.torus('skin',
    { at: [0.012, 0.268, 0.03], rot: [a, a * 0.7, 0.3], R: r * 0.82, r: 0.015, seg: 14, tubeSeg: 6, tint: hair[2 - Math.round(a / 1.1)],
    gloss: 0.8 });
  // the ones that got away
  for (const [x, y, z, d] of [[-0.05, 0.05, 0.066, -0.03], [0.045, 0.045, 0.07, 0.022], [0.09, 0.08, 0.02, 0.03],
    [-0.092, 0.09, 0.01, -0.02]]) pipe(b, 'skin',
    curve([[x * 0.9, y + 0.03, z], [x * 1.08, y - 0.01, z + 0.012], [x + d, y - 0.045, z + 0.008]], 5), 0.0055,
    { bend: 0, tint: hair[1], radial: 4 });
  rod(b, 'walnut', [-0.065, 0.236, 0.052], [0.098, 0.306, 0.026], 0.0052, { tint: C.mustard, seg: 6, caps: true });
  b.torus('leather', { at: [0, 0.172, 0.0], rot: [0.2, 0, 0], R: 0.108, r: 0.0085, seg: 26, tubeSeg: 5, tint: 0x33241c });
  block(b, 'brass', [0.0, 0.151, 0.107], [0.026, 0.02, 0.008], { rx: 0.2, tint: C.brass });
  both((s) => {
    ball(b, 'skin', [s * 0.09, 0.118, -0.016], 0.021, { sy: 1.45, seg: 8, rings: 6 });
    turn(b, 'brass', [s * 0.045, 0.2, -0.09], [[0.036, 0], [0.036, 0.025], [0.03, 0.03]], { seg: 14 });
  });
};
const STICK = (b) => {
  rod(b, 'steel', [0, 0, 0], [0, 0.42, 0], 0.013, { seg: 8 });
  b.lathe('rubber', { at: [0, 0.3, 0], profile: [[0.014, 0.1], [0.03, 0.06], [0.026, 0.03], [0.03, 0.0], [0.014, -0.03]].reverse(), seg: 12,
    vseg: 99 });
  b.lathe('leather', { at: [0, 0.41, 0], profile: [[0.012, 0], [0.024, 0.012], [0.021, 0.04], [0.025, 0.07], [0.022, 0.1], [0.029, 0.122],
    [0.025, 0.138], [0, 0.14]], seg: 14, vseg: 99, tint: 0x3a2a22 });
  b.lathe('brass', { at: [0, 0.548, 0], profile: [[0.02, 0], [0.021, 0.006], [0.015, 0.009]], seg: 14, vseg: 99 });
  // the red one
  b.lathe('enamel', { at: [0, 0.55, 0], profile: [[0.014, 0], [0.014, 0.008], [0.009, 0.014], [0, 0.015]], seg: 14, vseg: 99, crease: 1,
    tint: 0xd02414, wear: 0, gloss: 0.6 });
};
const LEVER = (b) => {
  rod(b, 'steel', [0, 0, 0], [0, 0.2, 0], 0.009, { seg: 7 });
  ball(b, 'walnut', [0, 0.215, 0], 0.026, { seg: 12, rings: 8 });
};
const BELL = (b) => {
  rod(b, 'cloth', [0, 0, 0], [0, -0.06, 0], 0.003, { tint: C.rope, seg: 4 });
  b.lathe('brass', { at: [0, -0.12, 0], profile: [[0.024, 0.004], [0.034, 0], [0.035, 0.004], [0.024, 0.026], [0.02, 0.044], [0.012, 0.056],
    [0, 0.06]], seg: 16, vseg: 99, crease: 0.8, tint: C.gilt, wear: 0.2 });
  ball(b, 'iron', [0, -0.118, 0], 0.008, { seg: 7, rings: 5 });
  rope(b, [[0, -0.12, 0], [0.004, -0.15, 0.002], [-0.002, -0.175, 0]], 0.004, { tint: C.red });
};
const SWITCH = (b) => {
  rod(b, 'steel', [0, 0, 0], [0, 0.055, 0.02], 0.009, { r2: 0.014, seg: 8, caps: true });
};

let made = null;
const geometry = () => {
  if (made) return made;
  const of = (fn) => {
    const b = new ShipBuilder({ tileOf: () => 0.11 }); // everything here is a foot from your nose: finer cloth
    fn(b);
    return b.geometry();
  };
  made = Object.fromEntries(Object.entries({ room, papers, head: HEAD, stick: STICK, lever: LEVER, bell: BELL,
    toggle: SWITCH }).map(([k, f]) => [k, of(f)]));
  // the badge, the needles and a chart for holding up
  made.card = of((b) => block(b, 'enamel', [0, 0, 0], [0.085, 0.13, 0.004], { tint: C.bone, wear: 0.2 }));
  made.needle = of((b) => {
    block(b, 'enamel', [0, 0.017, 0], [0.0042, 0.05, 0.002], { tint: C.red, wear: 0 });
    b.cyl('brass', { at: [0, 0, 0], rot: [Math.PI / 2, 0, 0], r: 0.007, h: 0.006, seg: 9, bevel: 0.002, tint: C.brass });
  });
  made.chart = of((b) => {
    for (const s of [0, 1]) b.at({ x: (s - 0.5) * 0.21, y: 0, z: s ? 0.012 : 0, ry: s ? -0.16 : 0.12 },
      () => stick(b, 'chart', (u, v) => [(u - 0.5) * 0.22, (v - 0.5) * 0.3, 0], { grid: [1, 1], lift: 0, tint: 0xd8cdb8 }));
  });
  return made;
};

/**
 * makeCockpit(G, { crew: false for an empty front seat, env })
 * See the list of handles below; everything eases by itself in update(dt).
 */
export function makeCockpit(G, o = {}) {
  const g = geometry();
  const u = G.engine.mats.actorUniforms();
  const mat = shipMaterial(G, u, { env: o.env || skyEnv(G), plate: [2.4, 1.3], scale: 1 });
  const paint = decalMaterial(G, u, o.env || skyEnv(G));
  const root = new THREE.Group();
  root.name = 'cockpit';
  const add = (geo, m = mat, p = [0, 0, 0], parent = root) => {
    const q = new THREE.Mesh(geo, m);
    q.position.set(...p);
    q.frustumCulled = false;
    parent.add(q);
    return q;
  };
  add(g.room);
  add(g.papers, paint).renderOrder = 1;
  const joy = add(g.stick, mat, [0.0, -0.79, -0.43]);
  const lever = add(g.lever, mat, [-0.74, -0.55, -0.5]);
  const bell = add(g.bell, mat, [0.4, 0.6, -1.0]);
  const toggle = add(g.toggle, mat, [0.436, -0.49, -1.825]);
  const dash = new THREE.Group();
  dash.position.set(DASH.x, DASH.y, DASH.z);
  dash.rotation.x = DASH.rx;
  root.add(dash);
  const card = add(g.card, mat, [-0.665, 0.075, 0.041], dash);
  const head = o.crew === false ? null : add(g.head, mat, FRONT);
  const chart = head && add(g.chart, paint, [0.02, -0.62, -1.72]);
  if (chart) chart.renderOrder = 1;

  // needles and lamps: one call each
  const needles = new THREE.InstancedMesh(g.needle, mat, NAMES.length + 1);
  const bulb = new THREE.SphereGeometry(0.0095, 8, 5);
  const lamps = new THREE.InstancedMesh(bulb, new THREE.MeshBasicMaterial({ color: 0xffffff }), Object.keys(LAMPS).length);
  lamps.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(lamps.count * 3), 3);
  for (const m of [needles, lamps]) {
    m.frustumCulled = false;
    dash.add(m);
  }
  const [M, E, P, Q, S, col] = [new THREE.Matrix4(), new THREE.Euler(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1),
    new THREE.Color()];
  const now = { x: 0, y: 0, fire: 0, power: 0.3, yaw: 0, pitch: 0, chart: 0, card: 0, heat: 0, bal: 0, sx: 0, sz: 0, vx: 0, vz: 0 };
  const to = { ...now };
  const dial = Object.fromEntries(NAMES.map((n) => [n, [0.2, 0.2]]));
  const lamp = Object.fromEntries(Object.keys(LAMPS).map((n) => [n, [0, 0]]));
  const hard = {};
  for (const [n, p] of Object.entries({ muzzleL: [-1, -1.7, -4.9], muzzleR: [1, -1.7, -4.9], achterberg: FRONT, heater: [0.43, -0.44, -1.82],
    badge: [-0.665, -0.35, -0.72], pie: [0.53, -0.21, -0.74], stick: [0, -0.3, -0.42], bell: [0.4, 0.5, -1] })) {
    hard[n] = new THREE.Object3D();
    hard[n].position.set(...p);
    root.add(hard[n]);
  }
  let t = 0;
  const c = {
    root,
    u,
    hard,
    /** Needles: 'revs' 'steam' 'hum' 'heat' 'trim', 0..1. */
    dial(name, v) {
      dial[name][1] = clamp(v);
    },
    /** The long scale over the stick: -1 left .. 1 right. */
    balance(v) {
      to.bal = clamp(v, -1, 1);
    },
    /** Lamps: 'badge' 'left' 'right' 'low' 'fire' 'note', 0..1. */
    lamp(name, k) {
      lamp[name][1] = +k;
    },
    /** x, y: -1..1 as steered (y up is nose up). fire: true while the red one is held. */
    stick(x, y, fire) {
      to.x = clamp(x, -1, 1);
      to.y = clamp(y, -1, 1);
      to.fire = fire ? 1 : 0;
    },
    throttle(k) {
      to.power = clamp(k);
    },
    /** Your badge in the slot: 0 out, 1 taken. The lamp is yours to light. */
    badge(k) {
      to.card = clamp(k);
    },
    /** The green one. */
    heater(on) {
      to.heat = +on;
    },
    /** Where Achterberg looks (radians, left and up positive), and how far she holds up the chart. */
    look(yaw, pitch = 0) {
      to.yaw = clamp(yaw, -1.5, 1.5);
      to.pitch = clamp(pitch, -0.7, 0.7);
    },
    chart(k) {
      to.chart = clamp(k);
    },
    /** Swing the little bell: sideways and fore-and-aft push, about 1 for a hard turn. */
    push(x, z = 0) {
      now.vx += x;
      now.vz += z;
    },
    /** Every frame: which way the sun is, in the axes of whatever scene this hangs in. lit: 1 sun, 0 shade. */
    light(sun, lit = 1, k = 1, cool = 0) {
      openAir(u, sun, lit, k, cool);
      u.uRim.value.multiplyScalar(0.35);
    },
    update(dt) {
      t += dt;
      for (const n of ['x', 'y', 'power', 'bal']) now[n] = damp(now[n], to[n], 12, dt);
      for (const n of ['yaw', 'pitch', 'chart', 'card', 'heat']) now[n] = damp(now[n], to[n], 6, dt);
      now.fire = damp(now.fire, to.fire, 40, dt);
      // the bell is a pendulum with opinions
      const lean = -now.x * 0.5;
      now.vx += ((lean - now.sx) * 46 - now.vx * 1.6) * dt;
      now.vz += ((now.y * 0.25 - now.sz) * 46 - now.vz * 1.6) * dt;
      now.sx = clamp(now.sx + now.vx * dt, -1.2, 1.2);
      now.sz = clamp(now.sz + now.vz * dt, -1.2, 1.2);
      bell.rotation.set(now.sz, 0, now.sx);
      joy.rotation.set(now.y * 0.2, 0, -now.x * 0.26);
      joy.position.y = -0.79 - now.fire * 0.003;
      lever.rotation.x = 0.75 - now.power * 1.5;
      toggle.rotation.x = -0.5 + now.heat * 1.1;
      card.position.y = 0.075 - now.card * 0.06;
      if (head) {
        head.rotation.set(now.pitch + 0.02 * Math.sin(t * 1.3), now.yaw + 0.03 * Math.sin(t * 0.7), -now.x * 0.13);
        chart.visible = now.chart > 0.01;
        chart.position.set(-0.02 + 0.06 * (1 - now.chart), -0.86 + 0.5 * now.chart, -1.72);
        chart.rotation.set(-0.25 * now.chart, 0.12 + 0.03 * Math.sin(t * 3.1), 0.07 + 0.02 * Math.sin(t * 2.3));
      }
      NAMES.forEach((n, i) => {
        const d = dial[n];
        d[0] = damp(d[0], d[1], 7, dt);
        const a = 2.36 - 4.71 * clamp(d[0] + 0.006 * Math.sin(t * (17 + i * 3)) * (0.3 + d[0]));
        needles.setMatrixAt(i, M.compose(P.set(DIALS[n][0], 0, 0.036), Q.setFromEuler(E.set(0, 0, a)), S.set(1, 1, 1)));
      });
      needles.setMatrixAt(NAMES.length, M.compose(P.set(now.bal * 0.135, 0.042, 0.037), Q.identity(), S.set(1.3, 0.75, 1)));
      needles.instanceMatrix.needsUpdate = true;
      Object.keys(LAMPS).forEach((n, i) => {
        const l = lamp[n];
        l[0] = damp(l[0], l[1], 25, dt);
        const [x, y, hex] = LAMPS[n];
        lamps.setMatrixAt(i, M.makeTranslation(x, y, 0.034));
        lamps.setColorAt(i, col.set(hex).multiplyScalar(0.12 + l[0] * 7));
      });
      lamps.instanceMatrix.needsUpdate = lamps.instanceColor.needsUpdate = true;
    },
    dispose() {
      root.removeFromParent();
      needles.dispose();
      lamps.dispose();
      bulb.dispose();
      lamps.material.dispose();
      mat.dispose();
      paint.dispose();
    },
  };
  c.light(o.sun || new THREE.Vector3(0.44, 0.6, -0.6).normalize());
  c.update(0.001);
  return c;
}

/**
 * Light for something out in the open: a warm sky all round and one low sun.
 * sun: direction toward the sun in the scene's axes (bd.sun). lit: 1 in sunlight, 0 in the shade of something.
 * cool: how much blue-green comes back from the city on the other side, on whatever is turned from the sun.
 */
export function openAir(u, sun, lit = 1, k = 1, cool = 0) {
  const c = u.uSH.value;
  const E = [1.75 * lit * k, 1.44 * lit * k, 1.07 * lit * k];
  c[0].set(0.27 * k + E[0] * 0.25, 0.19 * k + E[1] * 0.25, 0.155 * k + E[2] * 0.25);
  c[1].set(E[0], E[1], E[2]).multiplyScalar(sun.x * 0.6);
  c[2].set(E[0], E[1], E[2]).multiplyScalar(sun.y * 0.6);
  c[3].set(E[0], E[1], E[2]).multiplyScalar(sun.z * 0.6);
  // the cloud above is a little brighter than the cloud below
  c[2].x += 0.1 * k;
  c[2].y += 0.075 * k;
  c[2].z += 0.055 * k;
  u.uRim.value.setRGB(0.22 * k, 0.145 * k, 0.1 * k);
  if (cool) {
    [0.03, 0.115, 0.13].forEach((e, i) => {
      const a = e * cool * k;
      const ch = 'xyz'[i];
      c[0][ch] += a * 0.62;
      c[1][ch] -= a * 0.45 * sun.x;
      c[2][ch] -= a * 0.45 * sun.y;
      c[3][ch] -= a * 0.45 * sun.z;
    });
  }
  return u;
}

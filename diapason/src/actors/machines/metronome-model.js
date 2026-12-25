// The metronome: a walnut pyramid on three brass legs, doors over a brass scale, and the arm in front of it.
// Joints: root > base > case > (doorR doorL gear key drum arm > weight);   root > th0..2 sh0..2 ft0..2
import * as THREE from 'three';
import { TAU } from '../../core/util.js';
import { TINT } from './rig.js';
import { coil, facing, rivet } from './parts.js';
import { curve } from './fipple-model.js';

export const BASE = 0.93; // height of the underside of the case
export const THIGH = 0.43;
export const SHIN = 0.54;
export const HIPS = [
  [0.225, -0.05, -0.175],
  [-0.225, -0.05, -0.175],
  [0, -0.05, 0.21],
];
export const FEET = [
  [0.43, -0.34],
  [-0.43, -0.34],
  [0, 0.52],
];
const H = 1.14; // of the case
export const PIVOT = [0, 0.235, -0.335];
export const REACH = 0.86; // pivot to weight
const wide = (y) => 0.285 - (0.185 * y) / H;
const deep = (y) => 0.255 - (0.165 * y) / H;
const CARMINE = [0.3, 0.068, 0.038];

/** Where a door hangs: +y runs up the slanted edge, -z looks out of the front. */
function hinge(k) {
  const y0 = 0.09;
  const y1 = H - 0.05;
  const a = [k * (wide(y0) - 0.012), y0, -deep(y0) - 0.004];
  const c = [k * (wide(y1) - 0.012), y1, -deep(y1) - 0.004];
  const rot = facing([c[0] - a[0], c[1] - a[1], c[2] - a[2]], [0, 0, 1]);
  const inv = new THREE.Matrix4()
    .compose(new THREE.Vector3(...a), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), new THREE.Vector3(1, 1, 1))
    .invert();
  const to = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(inv);
  const lo = to(k * 0.002, y0, -deep(y0) - 0.004);
  const hi = to(k * 0.002, y1, -deep(y1) - 0.004);
  const top = to(...c);
  return {
    at: a,
    rot,
    shape: [
      [0, 0],
      [0, top.y],
      [hi.x, hi.y],
      [lo.x, lo.y],
    ],
  };
}
const DOOR = { R: hinge(1), L: hinge(-1) };

export function buildMetronome(rb) {
  rb.joint('base', 'root', [0, BASE, 0]);
  rb.joint('case', 'base');
  rb.joint('doorR', 'case', DOOR.R.at, DOOR.R.rot);
  rb.joint('doorL', 'case', DOOR.L.at, DOOR.L.rot);
  rb.joint('gear', 'case', [0, 0.27, -0.13]);
  rb.joint('drum', 'case', [0, 0.27, 0.29]);
  rb.joint('key', 'case', [0, 0.27, 0.4]);
  rb.joint('arm', 'case', PIVOT);
  rb.joint('weight', 'arm', [0, REACH, 0]);
  for (let i = 0; i < 3; i++) {
    const h = HIPS[i];
    rb.joint(`th${i}`, 'root', [h[0], BASE + h[1], h[2]]);
    rb.joint(`sh${i}`, 'root', [h[0], BASE + h[1] - THIGH, h[2]]);
    rb.joint(`ft${i}`, 'root', [h[0], 0, h[2]]);
  }
  rb.on('case', cabinet);
  rb.on('case', works);
  rb.on('case', crest);
  rb.on('doorR', (b) => door(b, DOOR.R.shape, 1));
  rb.on('doorL', (b) => door(b, DOOR.L.shape, -1));
  rb.on('gear', wheel);
  rb.on('drum', drum);
  rb.on('key', key);
  rb.on('arm', arm);
  rb.on('weight', weight);
  for (let i = 0; i < 3; i++) {
    rb.on(`th${i}`, thigh);
    rb.on(`sh${i}`, shin);
    rb.on(`ft${i}`, foot);
  }
  return { ao: { res: 58, reach: 8, floor: 0, power: 0.8 } };
}

// ---- case ------------------------------------------------------------------------------------
/** One slanted face between two heights. side: 0 front, 1 right, 2 back, 3 left; a, c run across it from -1 to 1. */
function face(b, mat, side, y0, y1, a, c, o = {}) {
  const inset = o.inset || 0;
  const at = (y, t) => {
    const w = wide(y) - inset;
    const d = deep(y) - inset;
    return side === 0 ? [-t * w, y, -d] : side === 1 ? [w, y, -t * d] : side === 2 ? [t * w, y, d] : [-w, y, t * d];
  };
  const p = [at(y0, a), at(y0, c), at(y1, c), at(y1, a)];
  b.quad(mat, { p: o.flip ? p.reverse() : p, seg: 0.6, tint: o.tint, gloss: o.gloss });
}
function cabinet(b) {
  const wood = { tint: TINT.walnut, gloss: 0.8 };
  for (const s of [1, 2, 3]) face(b, 'walnut', s, 0.05, H, -1, 1, wood);
  // front: a frame of stiles and rails, deep in red lacquer behind
  face(b, 'walnut', 0, 0.05, H, -1, -0.93, wood);
  face(b, 'walnut', 0, 0.05, H, 0.93, 1, wood);
  face(b, 'walnut', 0, 0.05, 0.1, -0.93, 0.93, wood);
  face(b, 'walnut', 0, H - 0.05, H, -0.93, 0.93, wood);
  const red = { tint: CARMINE, gloss: 0.7, flip: true };
  for (const [s, i] of [
    [1, 0.022],
    [3, 0.022],
  ])
    face(b, 'enamel', s, 0.05, H, -1, 1, { ...red, inset: i });
  b.box('enamel', { at: [0, 0.095, -0.02], size: [0.5, 0.006, 0.42], bevel: 0, tint: CARMINE });
  // inlay: a line of brass round every face, and an oval of paler wood with a tuning fork in it
  for (const [ry, w, d] of [
    [Math.PI / 2, deep, wide],
    [Math.PI, wide, deep],
    [-Math.PI / 2, deep, wide],
  ])
    b.at({ ry }, () => inlay(b, w, d));
  // corner beads
  for (const [x, z] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ])
    b.tube('brass', {
      path: [
        [x * wide(0.04), 0.04, z * deep(0.04)],
        [x * wide(H), H, z * deep(H)],
      ],
      r: 0.0105,
      bend: 0,
      radial: 7,
      seg: 9,
      tint: TINT.brass,
    });
  plinth(b);
}
/** w and d: half width and half depth of the face that looks toward -z in this frame. */
function inlay(b, w, d) {
  const line = (pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      const A = [p[0], p[1], -d(p[1]) - 0.0015];
      const B = [q[0], q[1], -d(q[1]) - 0.0015];
      const v = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const len = Math.hypot(...v);
      b.box('brass', {
        at: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2],
        rot: facing(v, [0, 0, 1]),
        size: [0.006, len, 0.004],
        center: true,
        bevel: 0,
        skip: 'z+ y+ y-',
        tint: TINT.brass,
      });
    }
  };
  const m = 0.045;
  const y0 = 0.14;
  const y1 = H - 0.07;
  line([
    [-(w(y0) - m), y0],
    [w(y0) - m, y0],
    [w(y1) - m, y1],
    [-(w(y1) - m), y1],
    [-(w(y0) - m), y0],
  ]);
  const cy = 0.47;
  const tilt = Math.atan(0.165 / H);
  b.at({ y: cy, z: -d(cy) - 0.001, rx: tilt }, () => {
    const oval = [];
    for (let i = 0; i < 20; i++) oval.push([Math.cos((TAU * i) / 20) * 0.072, Math.sin((TAU * i) / 20) * 0.105]);
    b.extrude('walnut', { ry: Math.PI, shape: oval, d: 0.004, back: false, bevel: 0.001, tint: [0.36, 0.22, 0.11] });
    b.at({ z: -0.005 }, () => {
      for (const k of [-1, 1]) b.box('brass', { at: [k * 0.02, -0.018, 0], size: [0.0075, 0.082, 0.003], bevel: 0, tint: TINT.brass });
      b.box('brass', { at: [0, -0.026, 0], size: [0.0475, 0.0085, 0.003], bevel: 0, tint: TINT.brass });
      b.box('brass', { at: [0, -0.072, 0], size: [0.0085, 0.047, 0.003], bevel: 0, tint: TINT.brass });
    });
  });
}
function plinth(b) {
  const tier = (y, h, out, tint, mat = 'walnut') =>
    b.box(mat, { at: [0, y, 0], size: [(wide(0) + out) * 2, h, (deep(0) + out) * 2], bevel: 0.009, tint, grain: 'x', gloss: 0.8 });
  tier(-0.055, 0.03, 0.03, TINT.brass, 'brass');
  tier(-0.028, 0.055, 0.045, TINT.walnutDark);
  tier(0.025, 0.022, 0.02, TINT.walnut);
  tier(0.045, 0.011, 0.008, TINT.brass, 'brass');
  for (const h of HIPS)
    b.lathe('brass', {
      at: [h[0], h[1] - 0.02, h[2]],
      seg: 14,
      crease: 0.7,
      tint: TINT.brass,
      profile: [
        [0.03, -0.012],
        [0.05, -0.01],
        [0.062, 0.006],
        [0.062, 0.02],
      ],
    });
  // cap: a small stepped roof
  const cap = (y, h, w, tint, mat = 'walnut') =>
    b.box(mat, { at: [0, y, 0], size: [w * 2, h, w * 1.84], bevel: 0.007, tint, grain: 'x', gloss: 0.8 });
  cap(H - 0.012, 0.016, wide(H) + 0.016, TINT.brass, 'brass');
  cap(H + 0.004, 0.034, wide(H) + 0.03, TINT.walnutDark);
  cap(H + 0.038, 0.022, wide(H) - 0.005, TINT.walnut);
}
/** Behind the doors: the brass scale the arm is read against, and a lamp for it. */
function works(b) {
  const z = (y) => -deep(y) + 0.1;
  const y0 = 0.4;
  const y1 = H - 0.05;
  const w = (y) => wide(y) - 0.075;
  const plate = (e, y, dz, o) =>
    b.quad('enamel', {
      ...o,
      p: [
        [e(y), y, z(y) + dz],
        [-e(y), y, z(y) + dz],
        [-e(y1), y1, z(y1) + dz],
        [e(y1), y1, z(y1) + dz],
      ],
    });
  plate((y) => w(y) + 0.008, y0 - 0.014, 0.004, { tint: [0.5, 0.33, 0.12], gloss: 0.6 });
  plate(w, y0, 0, { tint: [0.74, 0.65, 0.45], gloss: 0.6 });
  plate((y) => wide(y) - 0.012, 0.09, 0.02, { tint: CARMINE, gloss: 0.7 });
  if (b.lod < 1) return;
  const tilt = Math.atan(0.165 / H);
  for (let i = 0; i < 15; i++) {
    const y = y0 + 0.035 + ((y1 - y0 - 0.07) * i) / 14;
    const L = i % 4 === 0 ? w(y) * 1.5 : w(y) * 0.8;
    for (const k of [-1, 1])
      b.box('iron', {
        at: [k * (0.022 + L / 4), y, z(y) - 0.0015],
        rot: [tilt, 0, 0],
        size: [L / 2, 0.0055, 0.002],
        bevel: 0,
        skip: 'z+',
        tint: [0.05, 0.03, 0.02],
      });
  }
  b.box('iron', {
    at: [0, y0 + 0.02, z(y0 + 0.3) - 0.004],
    rot: [tilt, 0, 0],
    size: [0.016, y1 - y0 - 0.05, 0.002],
    bevel: 0,
    tint: [0.03, 0.02, 0.015],
  });
  // two small lamps low down, that wake when it does
  for (const k of [-1, 1]) {
    b.cyl('brass', { at: [k * 0.165, 0.1, -0.16], r: 0.03, h: 0.028, seg: 12, bevel: 0.005, tint: TINT.brass });
    b.sphere('glowing', { at: [k * 0.165, 0.12, -0.16], r: 0.024, seg: 12, rings: 5, tint: [1, 0.42, 0.12], power: 2.2 });
  }
}
/** The Vergers' mark: three small pipes. */
function crest(b) {
  for (const [x, h] of [
    [0, 0.21],
    [-0.055, 0.15],
    [0.055, 0.15],
  ]) {
    const r = 0.021;
    b.lathe('brass', {
      at: [x, H + 0.058, 0.02],
      seg: 12,
      crease: 0.6,
      gloss: 0.8,
      tint: TINT.brass,
      profile: [
        [r * 0.4, 0],
        [r, 0.035],
        [r, h],
        [r * 0.82, h],
        [r * 0.8, h - 0.02],
      ],
    });
    b.box('iron', { at: [x, H + 0.1, -0.0005], size: [0.021, 0.012, 0.006], bevel: 0, tint: [0.012, 0.011, 0.01] });
    b.extrude('brass', {
      at: [x, H + 0.112, -0.0008],
      ry: Math.PI,
      d: 0.004,
      bevel: 0.001,
      tint: TINT.brass,
      shape: [
        [-0.013, 0],
        [0.013, 0],
        [0.009, 0.016],
        [0, 0.021],
        [-0.009, 0.016],
      ],
    });
  }
}
/** k: 1 right door, -1 left. Walnut outside, red lacquer inside, brass all round. */
function door(b, shape, k) {
  const poly = k > 0 ? shape : [...shape].reverse();
  const shrink = (s) => {
    const cx = (shape[2][0] + shape[3][0]) / 4;
    const cy = shape[1][1] / 2;
    return poly.map(([x, y]) => [cx + (x - cx) * (1 - s / Math.abs(cx || 1) / 2), cy + (y - cy) * (1 - s / cy)]);
  };
  const ccw = (p) => {
    let a = 0;
    for (let i = 0; i < p.length; i++) {
      const [q, r] = [p[i], p[(i + 1) % p.length]];
      a += q[0] * r[1] - r[0] * q[1];
    }
    return a > 0 ? p : [...p].reverse();
  };
  b.extrude('walnut', { at: [0, 0, -0.012], shape: ccw(poly), d: 0.02, bevel: 0.004, tint: TINT.walnut, gloss: 0.8 });
  b.extrude('enamel', { at: [0, 0, 0.0075], shape: ccw(shrink(0.012)), d: 0.003, bevel: 0.001, back: false, tint: CARMINE, gloss: 0.7 });
  b.extrude('walnut', { at: [0, 0, -0.019], shape: ccw(shrink(0.05)), d: 0.009, bevel: 0.006, tint: TINT.walnutDark, gloss: 0.7 });
  const e = shrink(0.03);
  for (let i = 0; i < 4; i++) {
    const [p, q] = [e[i], e[(i + 1) % 4]];
    const v = [q[0] - p[0], q[1] - p[1], 0];
    b.box('brass', {
      at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -0.0125],
      rot: facing(v, [0, 0, 1]),
      size: [0.005, Math.hypot(...v), 0.003],
      center: true,
      bevel: 0,
      skip: 'z+',
      tint: TINT.brass,
    });
  }
  const mid = [shape[2][0] * 0.36 + shape[3][0] * 0.56, shape[1][1] * 0.36];
  b.sphere('brass', { at: [mid[0], mid[1], -0.033], r: 0.013, seg: 10, rings: 6, tint: TINT.brass });
  for (const y of [0.16, 0.5, 0.84])
    b.cyl('brass', { at: [0, shape[1][1] * y - 0.03, -0.004], r: 0.0095, h: 0.06, seg: 8, bevel: 0.002, tint: TINT.brass });
}

/** The escape wheel, which is what the ticking is. */
function wheel(b) {
  const teeth = 18;
  const s = [];
  for (let i = 0; i < teeth; i++) {
    const a = (TAU * i) / teeth;
    const q = TAU / teeth;
    s.push(
      [Math.cos(a) * 0.082, Math.sin(a) * 0.082],
      [Math.cos(a + q * 0.15) * 0.104, Math.sin(a + q * 0.15) * 0.104],
      [Math.cos(a + q * 0.62) * 0.082, Math.sin(a + q * 0.62) * 0.082],
    );
  }
  b.extrude('brass', { shape: s, d: 0.012, center: true, bevel: 0.002, tint: TINT.brass });
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5;
    b.cyl('iron', {
      at: [Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.0075],
      rot: [-Math.PI / 2, 0, 0],
      r: 0.018,
      h: 0.002,
      seg: 10,
      bevel: 0,
      tint: [0.03, 0.02, 0.016],
    });
  }
  b.cyl('steel', { at: [0, 0, 0.02], rot: [-Math.PI / 2, 0, 0], r: 0.014, h: 0.045, seg: 10, bevel: 0.003, tint: TINT.steel });
}

/** The spring barrel on its back: the part worth shooting. */
function drum(b) {
  b.lathe('brass', {
    rot: [Math.PI / 2, 0, 0],
    at: [0, 0, -0.07],
    seg: 30,
    crease: 0.5,
    tint: TINT.brass,
    profile: [
      [0.175, 0],
      [0.19, 0.008],
      [0.19, 0.02],
      [0.178, 0.026],
      [0.178, 0.092],
      [0.19, 0.098],
      [0.19, 0.112],
      [0.17, 0.12],
      [0.05, 0.12],
      [0.045, 0.135],
      [0, 0.135],
    ],
  });
  // slots that show the wound ribbon, with the heat of it inside
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8;
    b.at({ x: Math.sin(a) * 0.11, y: Math.cos(a) * 0.11, z: 0.0505, rz: -a }, () => {
      b.box('iron', { size: [0.034, 0.075, 0.002], center: true, bevel: 0, tint: [0.02, 0.014, 0.012] });
      b.box('glowing', { at: [0, 0, 0.0012], size: [0.018, 0.058, 0.0015], center: true, bevel: 0, tint: [1, 0.36, 0.08], power: 1.1 });
    });
  }
  for (let i = 0; i < 12; i++) {
    const a = (TAU * (i + 0.5)) / 12;
    rivet(b, [Math.sin(a) * 0.179, Math.cos(a) * 0.179, 0.044], 0.0065, [Math.PI / 2, 0, 0]);
  }
  for (const k of [-1, 1]) b.box('steel', { at: [k * 0.13, -0.225, -0.05], size: [0.03, 0.1, 0.06], bevel: 0.006, tint: TINT.gun });
}
function key(b) {
  b.lathe('steel', {
    rot: [Math.PI / 2, 0, 0],
    at: [0, 0, -0.05],
    seg: 12,
    crease: 0.6,
    tint: TINT.steel,
    profile: [
      [0.021, 0],
      [0.021, 0.075],
      [0.03, 0.08],
      [0.03, 0.1],
      [0.018, 0.108],
      [0, 0.108],
    ],
  });
  // two round wings, like the key of a tin toy
  for (const k of [-1, 1])
    b.torus('brass', { at: [k * 0.092, 0, 0.066], rot: [Math.PI / 2, 0, 0], R: 0.062, r: 0.0145, seg: 22, tubeSeg: 7, tint: TINT.brass });
  b.box('brass', { at: [0, 0, 0.066], size: [0.075, 0.05, 0.022], center: true, bevel: 0.008, tint: TINT.brass });
}

// ---- arm -------------------------------------------------------------------------------------
function arm(b) {
  b.box('steel', { at: [0, -0.03, 0], size: [0.026, REACH + 0.33, 0.009], bevel: 0.002, seg: 9, gloss: 0.7, tint: [0.68, 0.68, 0.66] });
  b.lathe('brass', {
    rot: [-Math.PI / 2, 0, 0],
    at: [0, 0, 0.035],
    seg: 18,
    crease: 0.7,
    tint: TINT.brass,
    profile: [
      [0.042, 0],
      [0.046, 0.01],
      [0.046, 0.036],
      [0.036, 0.046],
      [0.016, 0.05],
      [0.016, 0.062],
      [0, 0.064],
    ],
  });
  b.cyl('steel', { at: [0, 0, 0.17], rot: [-Math.PI / 2, 0, 0], r: 0.018, h: 0.15, seg: 9, bevel: 0, caps: 'none', tint: TINT.gun });
  // below the pivot, a lead bob
  b.lathe('iron', {
    at: [0, -0.155, 0],
    seg: 14,
    crease: 0.9,
    tint: TINT.gun,
    profile: [
      [0, 0],
      [0.03, 0.008],
      [0.046, 0.04],
      [0.044, 0.068],
      [0.022, 0.1],
      [0.014, 0.13],
    ],
  });
  if (b.lod >= 1)
    for (let i = 0; i < 16; i++)
      b.box('iron', {
        at: [0, 0.2 + i * 0.056, -0.0052],
        size: [i % 4 ? 0.012 : 0.02, 0.0035, 0.001],
        bevel: 0,
        skip: 'z+',
        tint: [0.03, 0.03, 0.03],
      });
  b.lathe('brass', {
    at: [0, REACH + 0.295, 0],
    seg: 12,
    crease: 0.8,
    tint: TINT.brass,
    profile: [
      [0, 0],
      [0.019, 0.004],
      [0.021, 0.014],
      [0.01, 0.022],
      [0.018, 0.034],
      [0.02, 0.046],
      [0.008, 0.066],
      [0, 0.072],
    ],
  });
}
/** The weight slides on the arm, and carries the gun: a short trumpet with a red lens in it. */
function weight(b) {
  b.extrude('brass', {
    at: [0, -0.105, -0.002],
    d: 0.1,
    center: true,
    bevel: 0.01,
    tint: TINT.brass,
    shape: [
      [-0.085, 0],
      [0.085, 0],
      [0.122, 0.21],
      [-0.122, 0.21],
    ],
  });
  b.extrude('enamel', {
    at: [0, -0.088, -0.054],
    ry: Math.PI,
    d: 0.003,
    back: false,
    bevel: 0.001,
    tint: CARMINE,
    gloss: 0.7,
    shape: [
      [-0.075, 0],
      [0.075, 0],
      [0.106, 0.176],
      [-0.106, 0.176],
    ],
  });
  b.lathe('brass', {
    rot: [-Math.PI / 2, 0, 0],
    at: [0, 0, -0.04],
    seg: 24,
    crease: 0.8,
    gloss: 0.8,
    tint: TINT.brass,
    profile: [
      [0.066, 0],
      [0.066, 0.02],
      [0.055, 0.03],
      ...curve(
        [
          [0.05, 0.045],
          [0.054, 0.08],
          [0.068, 0.108],
          [0.088, 0.122],
        ],
        3,
      ),
      [0.089, 0.128],
      [0.08, 0.126],
      [0.058, 0.108],
      [0.046, 0.08],
      [0.044, 0.05],
    ],
  });
  const lens = (r0, r1, z0, z1, tint, power) =>
    b.lathe('glowing', {
      rot: [-Math.PI / 2, 0, 0],
      at: [0, 0, -0.04],
      seg: 20,
      crease: 1.4,
      gloss: 0.2,
      tint,
      power,
      profile: [
        [r0, z0],
        [(r0 + r1) / 2, (z0 + z1) / 2 + 0.002],
        [r1, z1],
      ],
    });
  lens(0.046, 0.026, 0.06, 0.072, [0.5, 0.05, 0.015], 1);
  lens(0.026, 0, 0.072, 0.077, [1, 0.32, 0.07], 2.4);
  for (const k of [-1, 1])
    b.cyl('steel', { at: [k * 0.113, 0.03, -0.002], rot: [0, 0, (k * -Math.PI) / 2], r: 0.021, h: 0.03, seg: 10, bevel: 0.005, tint: TINT.steel });
}

// ---- legs ------------------------------------------------------------------------------------
function thigh(b) {
  const L = THIGH;
  b.sphere('brass', { at: [0, -0.052, 0], r: 0.052, seg: 14, rings: 8, tint: TINT.brass });
  b.lathe('walnut', {
    seg: 12,
    crease: 0.8,
    tint: TINT.walnut,
    gloss: 0.8,
    profile: [
      [0.026, -L + 0.055],
      [0.034, -L + 0.07],
      [0.046, -L * 0.68],
      [0.053, -L * 0.5],
      [0.048, -L * 0.34],
      [0.034, -L * 0.24],
      [0.03, -0.06],
    ],
  });
  for (const [y, r] of [
    [-L + 0.05, 0.036],
    [-L * 0.27, 0.042],
    [-0.078, 0.04],
  ])
    b.cyl('brass', { at: [0, y, 0], r, h: 0.026, seg: 14, bevel: 0.007, tint: TINT.brass });
  b.cyl('steel', { at: [-0.046, -L, 0], rot: [0, 0, -Math.PI / 2], r: 0.04, h: 0.092, seg: 16, bevel: 0.006, tint: TINT.gun });
  for (const k of [-1, 1])
    b.cyl('brass', { at: [k * 0.044, -L, 0], rot: [0, 0, (k * -Math.PI) / 2], r: 0.029, h: 0.012, seg: 14, bevel: 0.004, tint: TINT.brass });
}
function shin(b) {
  const L = SHIN;
  b.lathe('brass', {
    seg: 12,
    crease: 0.8,
    gloss: 0.9,
    tint: TINT.brass,
    profile: [
      [0.013, -L - 0.01],
      [0.015, -L + 0.06],
      [0.018, -L + 0.18],
      [0.028, -0.2],
      [0.036, -0.11],
      [0.03, -0.05],
      [0.022, -0.02],
    ],
  });
  b.cyl('steel', { at: [0, -0.27, 0], r: 0.034, h: 0.02, seg: 12, bevel: 0.005, tint: TINT.gun });
  coil(b, { y0: -0.4, y1: -0.27, r: 0.028, r2: 0.032, wire: 0.0055, turns: 4, per: 8, radial: 4, tint: TINT.steel });
  b.cyl('steel', { at: [0, -0.42, 0], r: 0.03, h: 0.02, seg: 12, bevel: 0.005, tint: TINT.gun });
}
/** A ball foot off a piece of furniture, on a rubber sole. Origin on the floor. */
function foot(b) {
  b.lathe('rubber', {
    seg: 14,
    tint: [0.02, 0.018, 0.017],
    profile: [
      [0, 0],
      [0.045, 0],
      [0.05, 0.006],
      [0.046, 0.016],
    ],
  });
  b.lathe('brass', {
    seg: 14,
    crease: 0.9,
    tint: TINT.brass,
    profile: [
      [0.044, 0.014],
      [0.058, 0.032],
      [0.06, 0.05],
      [0.048, 0.076],
      [0.026, 0.09],
      [0.03, 0.1],
      [0.026, 0.112],
      [0.014, 0.12],
    ],
  });
}

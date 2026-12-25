// First-person arms: two gloved hands and forearms in a tuner's sleeves, one skinned mesh.
//
// Hand space (right hand): the wrist is the origin, fingers point along -z, the back of the hand is +y, the thumb is on -x.
// The left hand is the mirror image. Each arm has 17 bones: forearm, hand, then three per finger (index, middle, ring,
// little, thumb). Fingers bend about their own x axis; bending is written in degrees and is positive toward the palm.
import * as THREE from 'three';
import { toColor } from './builder.js';
import { clamp, lerp, smooth } from '../core/util.js';

const RAD = Math.PI / 180;
export const BONES = 17;
const FOREARM = 0;
const HAND = 1;
const THUMB = 4;

/** Glove, sleeve and trim. */
const DYE = {
  glove: 0xe6d9ba,
  palm: 0xb3a184,
  tip: 0xc2ad88,
  strap: 0x7a4a2c,
  sleeve: 0x44604f,
  cuff: 0x36503f,
  piping: 0xe9dcbb,
  brass: 0xe0ab56,
};

/** joint: where it leaves the hand. yaw: resting spread. len: three bones. r: glove radius at the root, middle and tip. */
const FINGERS = [
  { joint: [-0.0305, 0.0035, -0.084], yaw: 6, len: [0.043, 0.027, 0.0245], r: [0.0112, 0.0101, 0.0086] },
  { joint: [-0.0095, 0.0055, -0.088], yaw: 1, len: [0.047, 0.031, 0.0255], r: [0.0114, 0.0104, 0.0088] },
  { joint: [0.0115, 0.0035, -0.084], yaw: -5, len: [0.043, 0.0285, 0.025], r: [0.0108, 0.0098, 0.0084] },
  { joint: [0.0305, -0.0005, -0.0755], yaw: -12, len: [0.034, 0.022, 0.022], r: [0.0098, 0.0088, 0.0076] },
  { joint: [-0.0225, -0.0105, -0.02], len: [0.043, 0.034, 0.03], r: [0.0165, 0.0128, 0.0105] },
];
const THUMB_DIR = [-0.56, -0.47, -0.68];
const THUMB_NAIL = [-0.72, 0.6, 0.16];

/** Resting frames of every bone in hand space. */
const REST = (() => {
  const out = [];
  for (let f = 0; f < 5; f++) {
    const F = FINGERS[f];
    const q = new THREE.Quaternion();
    if (f === THUMB) {
      const z = new THREE.Vector3(...THUMB_DIR).normalize().negate();
      const y = new THREE.Vector3(...THUMB_NAIL);
      y.addScaledVector(z, -y.dot(z)).normalize();
      const x = new THREE.Vector3().crossVectors(y, z);
      q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    } else q.setFromEuler(new THREE.Euler(0, F.yaw * RAD, 0));
    out.push({ q, joint: new THREE.Vector3(...F.joint) });
  }
  return out;
})();

/** For tools that close the fingers on something. */
export { FINGERS as FINGERS_, REST as REST_ };

// ---- the skin ------------------------------------------------------------------------------------
/** Collects shared vertices with paint and bone weights. */
class Skin {
  constructor() {
    this.p = [];
    this.uv = [];
    this.c = [];
    this.m = [];
    this.w = [];
    this.f = [];
  }
  v(p, uv, tint, mat, w) {
    this.p.push(p);
    this.uv.push(uv);
    this.c.push(tint);
    this.m.push(mat);
    this.w.push(w);
    return this.p.length - 1;
  }
  quad(a, b, c, d) {
    this.f.push([a, b, c], [a, c, d]);
  }
  /** Join two rings of the same length. */
  bridge(A, B, closed = true) {
    const n = A.length;
    for (let k = 0; k < (closed ? n : n - 1); k++) this.quad(A[k], B[k], B[(k + 1) % n], A[(k + 1) % n]);
  }
  fan(A, tip) {
    for (let k = 0; k < A.length; k++) this.f.push([A[k], tip, A[(k + 1) % A.length]]);
  }
}
const GLOVE = [0.56, 0, 0, -7];
const CLOTH = [0.94, 0, 0, 1];
const PIPING = [0.6, 0, 0, 0];
const METAL = [0.24, 1, 0, -3];
const STRAP = [0.5, 0, 0, -5];

const one = (i) => [i, 1, 0, 0, 0, 0, 0, 0];
const two = (i, a, j) => [i, a, j, 1 - a, 0, 0, 0, 0];
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

// Columns across the palm: finger edges, with two points between them.
const EDGES = [-0.0412, -0.02, 0.001, 0.0212, 0.0402];
const COLS = [];
for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) COLS.push(lerp(EDGES[i], EDGES[i + 1], k / 3));
COLS.push(EDGES[4]);

/** Cross-sections of the palm: z, half width as a fraction, centre x, top y, bottom y, ball of the thumb, grip of the knuckles. */
const PALM = [
  [0.03, 0.74, 0.001, 0.0195, -0.0195, 0, 0],
  [0.004, 0.73, 0.0005, 0.0195, -0.0195, 0, 0],
  [-0.012, 0.78, -0.0005, 0.0188, -0.021, 0.35, 0],
  [-0.031, 0.89, -0.001, 0.0182, -0.0222, 0.9, 0],
  [-0.053, 0.965, -0.0006, 0.0184, -0.0198, 0.5, 0.02],
  [-0.074, 1.02, -0.0002, 0.0192, -0.017, 0.1, 0.16],
  [-0.086, 1.03, 0, 0.0186, -0.0158, 0, 0.5],
];
/** Which finger a column of the palm belongs to, and the neighbour it shares an edge with. */
const OWNER = COLS.map((_, c) => (c % 3 === 0 && c > 0 && c < 12 ? [c / 3 - 1, c / 3] : [clamp(Math.floor(c / 3), 0, 3), -1]));
/** Skin weights for a column that follows its finger by the fraction k. */
function pull(c, k) {
  const [a, b] = OWNER[c];
  if (k <= 0) return one(HAND);
  return b < 0 ? two(2 + a * 3, k, HAND) : [2 + a * 3, k / 2, 2 + b * 3, k / 2, HAND, 1 - k, 0, 0];
}

function palm(S, tint) {
  const rings = [];
  const dark = toColor(DYE.palm);
  PALM.forEach(([z, w, cx, top, bot, ball, grip], j) => {
    const ring = [];
    const wt = (c, k = 1) => (j === 0 ? one(FOREARM) : j === 1 ? two(FOREARM, 0.55, HAND) : pull(c, grip * k));
    const v = along(z);
    const at = (c, y, side) => {
      const u = COLS[c] / 0.0412;
      const knuckle = j >= 5 ? 0.0018 * Math.cos((c / 3) * Math.PI * 2 - Math.PI) * (side > 0 ? 1 : 0.2) : 0;
      const round = 1 - Math.pow(Math.abs(u), 3.2) * 0.42;
      const thenar = side < 0 ? ball * 0.0085 * Math.exp(-Math.pow((u + 0.62) / 0.42, 2)) : 0;
      const heel = side < 0 && j > 1 && j < 5 ? 0.0035 * Math.exp(-Math.pow((u - 0.7) / 0.4, 2)) : 0;
      const arch = side > 0 ? 0.0022 * (1 - u * u) : 0;
      return [cx + COLS[c] * w, y * round + side * (thenar + heel + knuckle + arch), z - (j === 6 ? 0.004 * (1 - u * u) : 0)];
    };
    const edge = (c) => (c === 0 || c === 12 ? 0.62 : 1);
    for (let c = 0; c <= 12; c++) ring.push(S.v(at(c, top, 1), [edge(c), v], tint, GLOVE, wt(c)));
    ring.push(S.v([cx + 0.0436 * w, (top + bot) * 0.5, z], [0, v], tint, GLOVE, wt(12)));
    for (let c = 12; c >= 0; c--) ring.push(S.v(at(c, bot, -1), [-edge(c), v], mix(tint, dark, j > 1 ? 0.8 : 0.3), GLOVE, wt(c, 0.8)));
    ring.push(S.v([cx - 0.0446 * w, (top + bot) * 0.5, z], [0, v], tint, GLOVE, wt(0)));
    rings.push(ring);
  });
  for (let j = 0; j < rings.length - 1; j++)
    for (let k = 0; k < 28; k++) {
      const hole = (j === 2 || j === 3) && k >= 25; // the thumb grows out of here
      if (!hole) S.quad(rings[j][k], rings[j + 1][k], rings[j + 1][(k + 1) % 28], rings[j][(k + 1) % 28]);
    }
  return rings;
}
/** Paint runs along the hand: 0 at the knuckles, 1 at every fingertip, about -0.9 at the wrist. Metres times ten. */
const along = (z) => (-z - 0.09) * 10;

/** How far each point of the thumb's root is drawn forward to make the web. */
const WEB = [0, 0.001, 0.003, 0.004, 0.003, 0.001, 0, 0, 0, 0];
const _v = new THREE.Vector3();
/** One finger from its root ring to its tip. `root` is a ring of ten vertices that already exist. */
function finger(S, f, root, tint) {
  const F = FINGERS[f];
  const R = REST[f];
  const [l1, l2, l3] = F.len;
  const [r0, r1, r2] = F.r;
  const total = l1 + l2 + l3;
  const thumb = f === THUMB;
  const b0 = 2 + f * 3;
  const palmC = toColor(DYE.palm);
  const tipC = toColor(DYE.tip);
  const radius = (s) => (s < l1 ? lerp(r0, r1, smooth(s / l1)) : lerp(r1, r2, smooth((s - l1) / (l2 + l3 * 0.6))));
  // [distance, radius scale, weights]
  const j1 = l1;
  const j2 = l1 + l2;
  const st = [
    [thumb ? l1 * 0.6 : l1 * 0.74, 1, one(b0)],
    [j1 - r1 * 0.85, 1.0, two(b0, 0.84, b0 + 1)],
    [j1, 1.07, two(b0, 0.5, b0 + 1)],
    [j1 + r1 * 0.85, 1.0, two(b0 + 1, 0.84, b0)],
    [j2 - r1 * 0.8, 0.99, two(b0 + 1, 0.84, b0 + 2)],
    [j2, 1.05, two(b0 + 1, 0.5, b0 + 2)],
    [j2 + r2 * 0.85, 1.02, two(b0 + 2, 0.84, b0 + 1)],
    [total - r2 * 1.15, 1.0, one(b0 + 2)],
    [total - r2 * 0.42, 0.8, one(b0 + 2)],
    [total - r2 * 0.08, 0.42, one(b0 + 2)],
  ];
  const rings = st.map(([s, k, w], i) => {
    const r = radius(s) * k;
    const joint = i === 2 || i === 5;
    return Array.from({ length: 10 }, (_, q) => {
      const a = (144 - q * 36) * RAD;
      const c = Math.cos(a);
      const h = Math.sin(a);
      const x = Math.sign(c) * Math.pow(Math.abs(c), 0.86) * r * (thumb ? 1.08 : 0.98);
      let y = Math.sign(h) * Math.pow(Math.abs(h), 0.9) * r;
      if (h > 0.5) y += joint ? r * 0.06 : i >= 7 ? -r * 0.14 : 0;
      if (h < -0.5 && !joint) y -= r * (i >= 6 ? 0.1 : 0.06);
      _v.set(x, y, -s).applyQuaternion(R.q).add(R.joint);
      const t = mix(mix(tint, palmC, h < -0.3 ? 0.75 : 0), tipC, clamp((s - total + 0.02) / 0.02) * 0.65);
      const crease = joint && h < -0.3 ? 0.72 : 1;
      // the thumb wears its leather on the side that faces the fingers
      const paint = thumb ? Math.sin(a - 40 * RAD) : h;
      return S.v(
        _v.toArray(),
        [paint, 1 - (total - s) * 10],
        t.map((x) => x * crease),
        GLOVE,
        w,
      );
    });
  });
  if (thumb) {
    // the ball of the thumb: two rings on a curve that leaves the palm sideways and ends up running along the bone
    const T = new THREE.Vector3(0, 0, -1).applyQuaternion(R.q);
    const webs = [0.36, 0.7].map((t) =>
      root.map((r, q) => {
        const a = S.p[r];
        const b = S.p[rings[0][q]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const h1 = t * t * (3 - 2 * t);
        const g0 = t * (1 - t) * (1 - t);
        const g1 = t * t * (t - 1);
        const m = [T.x, T.y, T.z];
        const p = a.map((v, k) => v + (b[k] - v) * h1 + (b[k] - v) * g0 + m[k] * l * g1);
        // skin stretched toward the first finger
        const pullFwd = WEB[q] * 4 * t * (1 - t);
        p[2] -= pullFwd;
        p[1] += pullFwd * 0.35;
        return S.v(p, [S.uv[rings[0][q]][0], lerp(-0.2, 0.2, t)], S.c[r], GLOVE, two(b0, lerp(0.35, 0.9, t), HAND));
      }),
    );
    S.bridge(root, webs[0]);
    S.bridge(webs[0], webs[1]);
    S.bridge(webs[1], rings[0]);
  } else S.bridge(root, rings[0]);
  for (let i = 0; i < rings.length - 1; i++) S.bridge(rings[i], rings[i + 1]);
  _v.set(0, -r2 * 0.05, -total)
    .applyQuaternion(R.q)
    .add(R.joint);
  S.fan(rings[rings.length - 1], S.v(_v.toArray(), [0.5, 1], tipC, GLOVE, one(b0 + 2)));
}

/** Ten-point ring at the root of a finger, shared with its neighbours through the webs. */
function roots(S, last, tint) {
  const palmC = toColor(DYE.palm);
  const top = [];
  const bot = [];
  const web = [];
  const V = 0.24;
  const at = (i, k) => FINGERS[i].joint[2] - FINGERS[i].len[0] * k;
  for (let c = 0; c <= 12; c++) {
    const edge = c % 3 === 0;
    const [i, n] = OWNER[c];
    const F = FINGERS[i];
    const x = COLS[c] * 1.03;
    const z = n < 0 ? at(i, 0.46) : (at(i, 0.56) + at(n, 0.56)) / 2;
    top.push(S.v([x, F.joint[1] + (edge ? 0.0046 : 0.0116), z], [edge ? 0.6 : 1, V], tint, GLOVE, pull(c, 0.88)));
    bot.push(S.v([x, F.joint[1] - (edge ? 0.0088 : 0.0128), z - 0.0015], [edge ? -0.6 : -1, V], mix(tint, palmC, 0.8), GLOVE, pull(c, 0.88)));
  }
  for (let i = 1; i < 4; i++) {
    const z = (at(i, 0.62) + at(i - 1, 0.62)) / 2;
    web.push(S.v([COLS[i * 3] * 1.03, FINGERS[i].joint[1] - 0.0015, z], [-0.13, V], mix(tint, palmC, 0.7), GLOVE, pull(i * 3, 0.88)));
  }
  const side = (i, c, x) => S.v([x, FINGERS[i].joint[1] - 0.0015, at(i, 0.5)], [0, V], tint, GLOVE, pull(c, 0.88));
  const left = side(0, 0, -0.0432);
  const right = side(3, 12, 0.0422);
  // close the palm onto this row
  const ring = [...top, right, ...[...bot].reverse(), left];
  for (let k = 0; k < 28; k++) S.quad(last[k], ring[k], ring[(k + 1) % 28], last[(k + 1) % 28]);
  return [0, 1, 2, 3].map((i) => {
    const c = i * 3;
    return [
      top[c],
      top[c + 1],
      top[c + 2],
      top[c + 3],
      i === 3 ? right : web[i],
      bot[c + 3],
      bot[c + 2],
      bot[c + 1],
      bot[c],
      i === 0 ? left : web[i - 1],
    ];
  });
}

/** Sleeve with a turned-back cuff. Built down +z from the wrist. */
function sleeve(S) {
  const cloth = toColor(DYE.sleeve);
  const cuff = toColor(DYE.cuff);
  const pipe = toColor(DYE.piping);
  const n = 16;
  const ring = (z, rx, ry, fold, tint, mat) =>
    Array.from({ length: n }, (_, k) => {
      const a = (k / n) * Math.PI * 2;
      const crease = fold * (Math.sin(a * 3 + z * 61) * 0.6 + Math.sin(a * 5 - z * 97) * 0.4);
      const x = Math.cos(a) * (rx + crease);
      const y = Math.sin(a) * (ry + crease);
      return S.v(
        [x, y, z],
        [(k / n) * 1.1, z * 3.4],
        mix(tint, [0.02, 0.03, 0.03], clamp(-crease * 90)),
        mat,
        z < 0.03 ? two(FOREARM, 0.8, HAND) : one(FOREARM),
      );
    });
  const rows = [
    ring(0.034, 0.03, 0.026, 0, mix(cuff, [0, 0, 0], 0.7), CLOTH),
    ring(0.013, 0.0325, 0.0285, 0, mix(cuff, [0, 0, 0], 0.5), CLOTH),
    ring(0.0095, 0.0358, 0.0318, 0, pipe, PIPING),
    ring(0.0115, 0.0385, 0.0345, 0, pipe, PIPING),
  ];
  const band = [
    ring(0.0115, 0.0382, 0.0342, 0, cuff, CLOTH),
    ring(0.032, 0.0402, 0.0362, 0.0004, cuff, CLOTH),
    ring(0.058, 0.0418, 0.0378, 0.0004, cuff, CLOTH),
    ring(0.0605, 0.0402, 0.0362, 0, mix(cuff, [0, 0, 0], 0.4), CLOTH),
  ];
  const arm = [
    ring(0.0585, 0.0392, 0.0352, 0, mix(cloth, [0, 0, 0], 0.45), CLOTH),
    ring(0.074, 0.0412, 0.0372, 0.0016, cloth, CLOTH),
    ring(0.1, 0.0405, 0.0368, 0.0026, cloth, CLOTH),
    ring(0.13, 0.0436, 0.0396, 0.0028, cloth, CLOTH),
    ring(0.17, 0.0442, 0.0405, 0.0022, cloth, CLOTH),
    ring(0.24, 0.0486, 0.0446, 0.0026, cloth, CLOTH),
    ring(0.33, 0.052, 0.049, 0.002, cloth, CLOTH),
    ring(0.46, 0.056, 0.054, 0, cloth, CLOTH),
  ];
  for (const part of [rows, band, arm]) for (let i = 0; i < part.length - 1; i++) S.bridge(part[i + 1], part[i]);
}

/** Small turned button lying on the cuff. n: outward normal in the cross-section. */
function button(S, z, a, r, rx, ry) {
  const c = [Math.cos(a) * rx, Math.sin(a) * ry, z];
  const N = new THREE.Vector3(Math.cos(a) / rx, Math.sin(a) / ry, 0).normalize();
  const T = new THREE.Vector3(0, 0, 1);
  const B = new THREE.Vector3().crossVectors(N, T);
  const brass = toColor(DYE.brass);
  const ring = (k, h) =>
    Array.from({ length: 8 }, (_, i) => {
      const q = (i / 8) * Math.PI * 2;
      const p = new THREE.Vector3(...c)
        .addScaledVector(T, Math.cos(q) * r * k)
        .addScaledVector(B, Math.sin(q) * r * k)
        .addScaledVector(N, h);
      return S.v(p.toArray(), [0, 0], brass, METAL, one(FOREARM));
    });
  const A = ring(1, -0.001).reverse();
  const D = ring(0.95, r * 0.4).reverse();
  S.bridge(A, D);
  S.fan(D, S.v(new THREE.Vector3(...c).addScaledVector(N, r * 0.55).toArray(), [0, 0], brass, METAL, one(FOREARM)));
}

/** Leather strap round the glove's wrist, and on the left arm the brass plate a tuner strikes the key against. */
function strap(S, bracer) {
  const tint = toColor(bracer ? DYE.brass : DYE.strap);
  const mat = bracer ? METAL : STRAP;
  const n = 14;
  const ring = (z, k) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const sq = 0.86;
      const c = Math.cos(a);
      const s = Math.sin(a);
      return S.v(
        [Math.sign(c) * Math.pow(Math.abs(c), sq) * (0.0315 + k), Math.sign(s) * Math.pow(Math.abs(s), sq) * (0.0205 + k), z],
        [0.2, z],
        tint,
        mat,
        two(HAND, 0.55, FOREARM),
      );
    });
  const rows = bracer
    ? [ring(0.0075, -0.002), ring(0.0085, 0.0016), ring(-0.0005, 0.0024), ring(-0.0095, 0.0016), ring(-0.0105, -0.002)]
    : [ring(0.006, -0.002), ring(0.0055, 0.0013), ring(-0.0055, 0.0013), ring(-0.006, -0.002)];
  for (let i = 0; i < rows.length - 1; i++) S.bridge(rows[i], rows[i + 1]);
}

function buildArm(left) {
  const S = new Skin();
  const tint = toColor(DYE.glove);
  const rings = palm(S, tint);
  const base = roots(S, rings[rings.length - 1], tint);
  for (let f = 0; f < 4; f++) finger(S, f, base[f], tint);
  // thumb root: the edge of the hole left in the palm, walked in the same order as a finger ring
  const [r1, r2, r3] = [rings[2], rings[3], rings[4]];
  finger(S, THUMB, [r1[0], r2[0], r3[0], r3[27], r3[26], r3[25], r2[25], r1[25], r1[26], r1[27]], tint);
  relax(S, 4);
  strap(S, left);
  sleeve(S);
  button(S, 0.026, 1.05, 0.0062, 0.0398, 0.0358);
  button(S, 0.045, 1.05, 0.0062, 0.0408, 0.0368);
  return S;
}

/**
 * Even out the joins without shrinking the fingers: only the palm, the webs and the roots move. Bone weights are
 * spread the same way, so skin near a joint gives a little instead of folding.
 */
function relax(S, times) {
  const near = S.p.map(() => new Set());
  for (const [a, b, c] of S.f) {
    near[a].add(b).add(c);
    near[b].add(a).add(c);
    near[c].add(a).add(b);
  }
  const free = S.uv.map((t) => t[1] > -0.95 && t[1] < 0.25);
  let W = S.w.map((w) => {
    const d = new Float32Array(BONES);
    for (let k = 0; k < 8; k += 2) d[w[k]] += w[k + 1];
    return d;
  });
  const average = (list, i, n) => {
    const m = new Array(n).fill(0);
    for (const j of near[i]) for (let k = 0; k < n; k++) m[k] += list[j][k] / near[i].size;
    return m;
  };
  for (let t = 0; t < times; t++) {
    const P = S.p;
    const Q = W;
    S.p = P.map((p, i) => (free[i] ? mix(p, average(P, i, 3), 0.3) : p));
    W = Q.map((w, i) => (free[i] ? Float32Array.from(mix([...w], average(Q, i, BONES), 0.5)) : w));
  }
  S.w = W.map((d) => {
    const top = [...d.keys()].sort((x, y) => d[y] - d[x]).slice(0, 4);
    const sum = top.reduce((n, k) => n + d[k], 0);
    return top.flatMap((k) => [k, d[k] / sum]);
  });
}

/** Both arms as one geometry. Bones 0..16 are the right arm, 17..33 the left. */
export function armsGeometry() {
  const pos = [];
  const nor = [];
  const uv = [];
  const col = [];
  const mat = [];
  const si = [];
  const sw = [];
  const idx = [];
  for (const side of [0, 1]) {
    const S = buildArm(side === 1);
    const base = pos.length / 3;
    const flip = side ? -1 : 1;
    const N = S.p.map(() => [0, 0, 0]);
    for (const f of S.f) {
      const [a, b, c] = f.map((i) => S.p[i]);
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      for (const i of f) for (let k = 0; k < 3; k++) N[i][k] += n[k];
    }
    S.p.forEach((p, i) => {
      const n = N[i];
      const l = Math.hypot(...n) || 1;
      pos.push(p[0] * flip, p[1], p[2]);
      nor.push((n[0] / l) * flip, n[1] / l, n[2] / l);
      uv.push(...S.uv[i]);
      col.push(...S.c[i].map((v) => Math.sqrt(clamp(v))), 0.5);
      mat.push(...S.m[i]);
      const w = S.w[i];
      si.push(w[0] + side * BONES, w[2] + side * BONES, w[4] + side * BONES, w[6] + side * BONES);
      sw.push(w[1], w[3], w[5], w[7]);
    });
    for (const [a, b, c] of S.f) flip > 0 ? idx.push(base + a, base + b, base + c) : idx.push(base + a, base + c, base + b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 4));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

// ---- the bones ---------------------------------------------------------------------------------------
/** One posable arm. `hand` and `fore` are set from outside; fingers take a pose. */
class Arm {
  constructor(left) {
    this.left = left;
    this.fore = new THREE.Bone();
    this.hand = new THREE.Bone();
    this.bones = [this.fore, this.hand];
    this.rest = [];
    const mirror = left ? -1 : 1;
    for (let f = 0; f < 5; f++) {
      const q = REST[f].q.clone();
      const j = REST[f].joint.clone();
      if (left) {
        j.x *= -1;
        q.y *= -1;
        q.z *= -1;
      }
      this.rest.push(q);
      let parent = this.hand;
      for (let k = 0; k < 3; k++) {
        const b = new THREE.Bone();
        if (k === 0) {
          b.position.copy(j);
          b.quaternion.copy(q);
        } else b.position.set(0, 0, -FINGERS[f].len[k - 1]);
        parent.add(b);
        this.bones.push(b);
        parent = b;
      }
    }
    this.mirror = mirror;
    this.pose = new Float32Array(20);
  }
  /** pose: twenty numbers, five fingers of [spread, first, second, third] in degrees. */
  setFingers(pose) {
    const m = this.mirror;
    for (let f = 0; f < 5; f++) {
      const i = f * 4;
      const b = this.bones[2 + f * 3];
      _e.set(-pose[i + 1] * RAD, pose[i] * RAD * m, 0, 'YXZ');
      b.quaternion.copy(this.rest[f]).multiply(_q.setFromEuler(_e));
      this.bones[3 + f * 3].rotation.x = -pose[i + 2] * RAD;
      this.bones[4 + f * 3].rotation.x = -pose[i + 3] * RAD;
    }
  }
}
const _e = new THREE.Euler();
const _q = new THREE.Quaternion();

/** Both arms: { mesh, right, left }. Add `mesh` to the view; hand and forearm transforms are relative to it. */
export function makeArms(material) {
  const mesh = new THREE.SkinnedMesh(armsGeometry(), material);
  const right = new Arm(false);
  const left = new Arm(true);
  for (const a of [right, left]) mesh.add(a.fore, a.hand);
  mesh.updateMatrixWorld(true);
  const bones = [...right.bones, ...left.bones];
  mesh.bind(
    new THREE.Skeleton(
      bones,
      bones.map((b) => b.matrixWorld.clone().invert()),
    ),
    new THREE.Matrix4(),
  );
  mesh.frustumCulled = false;
  return { mesh, right, left };
}

// ---- poses ---------------------------------------------------------------------------------------------
const P = (...rows) => Float32Array.from(rows.flat());
/** Hand-written poses: index, middle, ring, little, thumb; [spread, first joint, second, third]. */
export const POSES = {
  open: P([3, 4, 8, 5], [0, 4, 8, 5], [-2, 5, 9, 5], [-5, 7, 11, 6], [16, -14, 2, 4]),
  rest: P([1, 18, 26, 14], [0, 24, 32, 16], [0, 29, 36, 18], [0, 33, 38, 20], [-6, 0, 14, 18]),
  fist: P([0, 74, 98, 52], [0, 80, 100, 56], [0, 84, 98, 56], [0, 86, 92, 54], [-20, 18, 30, 50]),
  point: P([0, 6, 10, 6], [0, 78, 98, 54], [0, 84, 98, 56], [0, 86, 92, 54], [-20, 18, 30, 44]),
  slap: P([5, -8, 4, 3], [0, -8, 4, 3], [-4, -7, 5, 3], [-9, -5, 6, 4], [20, -16, 2, 2]),
  pinch: P([2, 34, 40, 18], [0, 37, 42, 20], [-2, 44, 50, 24], [-4, 50, 56, 28], [-8, 18, 14, 12]),
  cup: P([7, 20, 28, 16], [1, 20, 28, 16], [-5, 22, 28, 16], [-11, 26, 30, 16], [8, 2, 12, 12]),
};
export const lerpPose = (out, a, b, t) => {
  for (let i = 0; i < 20; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
};

// Heads: a carved face pulled over a distance field, eyes with real lids, a mouth that opens, brows that move.
// Faces are sculpted in centimetres round the middle of the skull: +z looks out of the face, y = 0 is the eye line.
import * as THREE from 'three';
import { TAU, clamp, lerp } from '../../core/util.js';
import { I } from '../body/rig.js';
import { ball, curve, ease, egg, hump, lastHit, slope, smax, smin, stick } from './shape.js';

export const TILE = 50; // cloth weave repeat, in the head's centimetres
const RAD = Math.PI / 180;

/** An ordinary face. Looks change what they need. */
export const FACE = {
  skull: [7.6, 8.4, 9.4], // half width, half height, half depth of the brain case
  skullY: 2.9,
  skullZ: -1.3,
  width: 1, // everything below the eyes
  jaw: 1, // width at the corner of the jaw
  square: 2.4, // squareness of the jaw seen from above
  long: 0, // extra length below the nose
  chin: { w: 2.1, h: 1.5, out: 0, y: -11.4 },
  cheek: { x: 5.0, y: -3.0, z: 5.2, r: 1.7 }, // cheekbone
  fat: 0, // soft lower cheeks
  hollow: 0, // sunken lower cheeks
  brow: { y: 2.4, r: 1.0, out: 0, x: 4.8, drop: 0.5 },
  eye: { x: 3.35, y: 0, z: 6.35, r: 1.72, up: 25, low: -29, tilt: 0, iris: 0.94 },
  nose: { tip: -4.7, out: 2.9, w: 1.5, bridge: 0.72, root: 0.6, hump: 0, ball: 1.05, up: 0 },
  mouth: { y: -7.9, w: 2.7, up: 0.42, low: 0.52, smile: 0.1, out: 0 },
  neck: { r: 4.6, z: -2.4 },
  age: 0, // folds, bags, jowls
  ear: { s: 1.08, out: 0.62, y: -1.0, z: -0.7 },
};
export function face(o = {}) {
  const g = { ...FACE, ...o };
  for (const k of ['chin', 'cheek', 'brow', 'eye', 'nose', 'mouth', 'neck', 'ear']) g[k] = { ...FACE[k], ...o[k] };
  return g;
}

// Planes cut into every face: direction (on the left), how deep below the high point, softness of the edge.
const CUTS = [
  [0.0, 0.34, 0.94, 0.35, 1.6], // forehead
  [0.62, 0.42, 0.66, 0.75, 1.2], // corner of the forehead
  [0.95, 0.22, 0.24, 0.35, 1.2], // temple
  [0.66, -0.2, 0.72, 0.75, 1.0], // front of the cheek
  [0.93, -0.3, 0.2, 0.55, 1.0], // side of the jaw
  [0.6, -0.66, 0.46, 0.7, 1.0], // corner of the chin
  [0.0, -0.45, 0.9, 0.25, 0.8], // front of the chin
];
/** A scatter of points on a shape, to find how far it reaches in a given direction. */
function probes(f) {
  if (f.pts) return f.pts;
  f.pts = [];
  for (let i = 0; i <= 8; i++)
    for (let j = 0; j <= 6; j++) {
      const a = (i / 8) * 1.75;
      const y = lerp(-12.4, 11, j / 6);
      const o = [0, y, 1.5];
      const d = [Math.sin(a), 0, Math.cos(a)];
      const t = lastHit(f, o, d, 16);
      if (t) f.pts.push([d[0] * t, y, 1.5 + d[2] * t]);
    }
  return f.pts;
}

/** Turn a face description into distance functions. */
export function faceField(g) {
  const { skull, eye, brow, nose, mouth, chin, cheek, neck, age } = g;
  const L = g.long;
  // cross-sections of the face block by height: half width, front, back, squareness
  const sec = curve([
    [-13.4 - L, 2.4 * g.jaw, 7.2, 4.4, 2],
    [-12.2 - L, 3.4 * g.jaw, 7.8, 3.2, 2.2],
    [-10.4 - L, 4.9 * g.jaw, 8.1, 1.6, g.square],
    [-7.9 - L * 0.5, 6.0 * g.jaw, 8.3, -0.4, g.square],
    [-5.2, 6.65 * g.width, 8.2, -1.6, 2.3],
    [-2.4, 7.1 * g.width, 8.2, -2.0, 2.2],
    [0.2, 7.15 * g.width, 8.25, -2.0, 2.15],
    [2.6, 7.2, 8.6, -2, 2.15],
    [6, 7.0, 8.0, -2, 2.1],
  ]);
  const y0 = -13.2 - L;
  const y1 = 5.4;
  const N = 200;
  const tab = [0, 1, 2, 3].map((k) => Float32Array.from({ length: N + 1 }, (_, i) => sec(y0 + ((y1 - y0) * i) / N, k)));
  const at = (T, y) => {
    const q = clamp((y - y0) / (y1 - y0)) * N;
    const i = Math.min(N - 1, Math.floor(q));
    return T[i] + (T[i + 1] - T[i]) * (q - i);
  };
  const block = (ax, y, z) => {
    const w = at(tab[0], y);
    const f = at(tab[1], y);
    const k = at(tab[2], y);
    const n = at(tab[3], y);
    const c = (f + k) / 2;
    const h = (f - k) / 2;
    const q = Math.pow(Math.pow(ax / w, n) + Math.pow(Math.abs(z - c) / h, n), 1 / n);
    return smax((q - 1) * Math.min(w, h), Math.max(y - y1, y0 - y), 1.3);
  };
  const bare = (x, y, z) => {
    const ax = Math.abs(x);
    return smin(egg(ax, y, z, 0, g.skullY, g.skullZ, ...skull), block(ax, y, z), 2.4);
  };
  const my = mouth.y - L * 0.5;
  const cy = chin.y - L;
  const base = (x, y, z) => {
    const ax = Math.abs(x);
    let d = bare(x, y, z);
    // muzzle: the round the lips sit on
    d = smin(d, egg(ax, y, z, 0, my + 0.5, 5.9 + mouth.out, 3.5, 3.1, 3.05), 1.5);
    // chin
    d = smin(d, egg(ax, y, z, 0, cy, 6.6 + chin.out, chin.w, chin.h, 1.9), 1.5);
    // cheekbones run back toward the ears
    d = smin(d, stick(ax, y, z, cheek.x * 0.72, cheek.y, cheek.z + 1.0, cheek.x + 1.6, cheek.y + 1.3, 1.6, cheek.r, cheek.r * 0.7), 1.4);
    if (g.fat) d = smin(d, egg(ax, y, z, 4.1, -6.6, 4.6, 2.5 + g.fat, 2.9 + g.fat, 2.6 + g.fat * 0.8), 2);
    if (g.hollow) d = smax(d, -egg(ax, y, z, 6.4, -7.0, 6.6, 2.0, 3.0, 2.4) * 0.9 - (1 - g.hollow) * 1.2, 1.6);
    if (age > 0.4) d = smin(d, egg(ax, y, z, 4.7, -9.3, 4.2, 1.7 * age, 1.7 * age, 2.0 * age), 1.4); // jowls
    return d;
  };
  // flat cuts of the chisel, each a little inside the round it takes off
  const cuts = CUTS.map(([nx, ny, nz, deep, k]) => {
    const l = Math.hypot(nx, ny, nz);
    const n = [nx / l, ny / l, nz / l];
    let far = 0;
    for (const p of probes(base)) far = Math.max(far, n[0] * p[0] + n[1] * p[1] + n[2] * p[2]);
    return [...n, far - deep * (g.cut ?? 1), k];
  });
  const carved = (x, y, z) => {
    let d = base(x, y, z);
    const ax = Math.abs(x);
    for (const c of cuts) d = smax(d, ax * c[0] + y * c[1] + z * c[2] - c[3], c[4]);
    return d;
  };
  const front = (f, x, y) => lastHit(f, [x, y, 0], [0, 0, 1], 15);
  // features that need to know where the face is before they can sit on it
  const zb = front(carved, 0, brow.y);
  const zt = front(carved, 0, nose.tip) + nose.out;
  const m0 = front(carved, 0, my);
  const m1 = front(carved, mouth.w * 0.55, my);
  const m2 = front(carved, mouth.w, my);
  const smile = mouth.smile;
  const lipY = (ax) => my + smile * (ax / mouth.w) ** 2;
  const field = (x, y, z) => {
    const ax = Math.abs(x);
    let d = carved(x, y, z);
    // brow ridge
    if (y > -4 && z > 2) {
      d = smin(
        d,
        stick(ax, y, z, 0.5, brow.y - 0.3, zb - 0.75 + brow.out, brow.x, brow.y - brow.drop, zb - 2.3 + brow.out * 0.6, brow.r, brow.r * 0.8),
        0.9,
      );
      // sockets
      d = smax(d, -egg(ax, y, z, eye.x + 0.1, eye.y - 0.05, eye.z + 2.4, 2.65, 1.85, 2.3), 0.75);
    }
    // nose: a wedge with a ball on the end and two wings
    if (z > 5 && y < 4 && ax < 5) {
      const ny = nose.root;
      let q = stick(ax, y, z, 0, ny, zb - 0.95, 0, nose.tip + 0.35, zt - nose.ball, nose.bridge, nose.ball * 0.86);
      if (nose.hump)
        q = smin(q, egg(ax, y, z, 0, lerp(ny, nose.tip, 0.42), lerp(zb - 0.9, zt - nose.ball, 0.42) + 0.3, 0.62, 1.5, 0.62 + nose.hump), 0.7);
      q = smin(q, stick(ax, y, z, 0, nose.tip + 1.0, zt - 2.6, 0, nose.tip - 0.2, zt - 1.9, nose.w * 0.55, nose.w * 0.72), 0.9);
      q = smin(q, ball(ax, y, z, 0, nose.tip + 0.15 + nose.up, zt - nose.ball, nose.ball), 0.55);
      q = smin(q, egg(ax, y, z, nose.w * 0.86, nose.tip - 0.05, zt - 2.35, 0.78, 0.82, 1.15), 0.4);
      d = smin(d, q, 0.75);
    }
    // lips
    if (z > 4 && y < -3) {
      const up = my + mouth.up * 0.95;
      const lo = my - mouth.low * 0.98;
      const c = lipY(mouth.w);
      let q = Math.min(
        stick(ax, y, z, 0, up, m0 - 0.12, mouth.w * 0.55, up - 0.05 + (c - my) * 0.3, m1 - 0.1, mouth.up, mouth.up * 0.85),
        stick(ax, y, z, mouth.w * 0.55, up - 0.05 + (c - my) * 0.3, m1 - 0.1, mouth.w, c + 0.02, m2 - 0.2, mouth.up * 0.85, 0.14),
      );
      const w = Math.min(
        stick(ax, y, z, 0, lo, m0 - 0.1, mouth.w * 0.5, lo + 0.08 + (c - my) * 0.3, m1 - 0.12, mouth.low, mouth.low * 0.85),
        stick(ax, y, z, mouth.w * 0.5, lo + 0.08 + (c - my) * 0.3, m1 - 0.12, mouth.w * 0.96, c - 0.04, m2 - 0.25, mouth.low * 0.85, 0.12),
      );
      q = smin(q, w, 0.12);
      d = smin(d, q, 0.42);
      // the dent under the lower lip
      d = smax(d, -stick(ax, y, z, 0, lo - mouth.low - 0.75, m0 + 0.5, 1.3, lo - mouth.low - 0.6, m0 + 0.2, 0.5), 0.8);
    }
    // folds that come with the years
    if (age > 0.05 && z > 2 && y < 1) {
      const k = 0.16 + age * 0.3;
      d = smax(d, -stick(ax, y, z, nose.w + 0.9, nose.tip + 0.6, m0 - 0.1, mouth.w + 1.25, my - 0.9, m2 - 0.15, k), 0.55 + age * 0.3);
      d = smin(d, stick(ax, y, z, eye.x - 1.3, eye.y - 2.2, eye.z + 1.35, eye.x + 1.3, eye.y - 2.05, eye.z + 0.7, 0.3 + 0.35 * age), 0.5); // bags
    }
    // neck
    if (y < -2) d = smin(d, stick(ax, y, z, 0, -5, neck.z + 1.2, 0, -21, neck.z - 0.7, neck.r * 0.86, neck.r * 1.08), 2.6);
    return d;
  };
  return {
    g,
    field,
    base,
    bare,
    my,
    cy,
    zt,
    zb,
    m0,
    lipY,
    front: (x, y) => front(field, x, y),
    reach: (d) => lastHit(bare, [0, 3, -1.2], d, 26), // how far out the skull goes, seen from where hair and hats are drawn from
  };
}

const COLS = [0, 4, 8.5, 12.5, -1, 23, 30, 38, 48, 61, 78, 104, 140, 180];
const COLS_LOW = [0, 6.5, 12, -1, 26, 37, 56, 90, 132, 180];

/** Rows of rays for the skin: height and tilt in front, height behind. `lo` rows survive on small machines. */
function rows(F) {
  const { g, my, cy } = F;
  const { eye, nose, mouth, brow, cheek } = g;
  const tip = nose.tip;
  return [
    { y: 4, e: 89.5, b: 4, eb: 89.5, lo: 1 },
    { y: 4, e: 66, b: 4, eb: 68 },
    { y: 4, e: 44, b: 4, eb: 46, lo: 1 },
    { y: 4, e: 24, b: 4, eb: 26, lo: 1 },
    { y: 4.4, e: 6, b: 4, eb: 8 },
    { y: brow.y + 1.35, b: 3.2, lo: 1 },
    { y: brow.y + 0.35, b: 2.4 },
    { y: brow.y - 0.75, b: 1.6, lo: 1 },
    { y: eye.y + 0.55, b: 0.8, lo: 1 },
    { y: eye.y - 1.0, b: 0, lo: 1 },
    { y: eye.y - 2.05, b: -0.8, lo: 1 },
    { y: lerp(cheek.y, tip, 0.35), b: -1.6 },
    { y: tip + 0.75, b: -2.4, lo: 1 },
    { y: tip - 0.25, b: -3.2, lo: 1 },
    { y: tip - 1.12, b: -3.9 },
    { y: tip - 1.45, b: -4.4, lo: 1 },
    { y: my + mouth.up * 2.3, b: -5.0, lo: 1 },
    { y: my + mouth.up * 1.1, b: -5.6, lo: 1 },
    { y: my, b: -6.2, lip: 1, lo: 1 },
    { y: my - mouth.low * 1.05, b: -6.9, lo: 1 },
    { y: my - mouth.low * 2.2, b: -7.6, lo: 1 },
    { y: lerp(my - mouth.low * 2.2, cy, 0.45), b: -8.4 },
    { y: cy + 0.25, b: -9.3, lo: 1 },
    { y: cy - 1.0, b: -10.2, z: 1.5 },
    { y: cy + 1.7, e: -62, b: -11.2, z: 4.0, lo: 1 },
    { y: cy + 1.5, e: -80, b: -12.4, z: 1.8 },
    { y: cy - 2.4, b: -14.2, z: -2, lo: 1 },
    { y: -16.5 - g.long * 0.4, b: -16.5, z: -2 },
    { y: -19.5 - g.long * 0.4, b: -19.5, z: -2, lo: 1 },
  ];
}

/** Weights for skin at a point of the face (centimetres). */
function skinWeights(F) {
  const { g, my } = F;
  const w = g.mouth.w;
  return (x, y, z, out) => {
    const ax = Math.abs(x);
    const line = lerp(-2.6, my, clamp(z / 8.4));
    const d = line - y;
    const soft = ease(-1.6, 1.8, d);
    const hard = F.side ? (F.side > 0 ? 1 : 0) : d > 0 ? 1 : 0;
    // the two lips part company in the middle and stay together at the corners, where the cheek goes half way
    const j = lerp(hard, soft, ease(w * 0.4, w * 0.97, ax)) * ease(-0.6, 4.2, z);
    const s = y + Math.max(0, z) * 0.9;
    const n = ease(-8.8, -14.2, s);
    const c = ease(-14.6, -19, y);
    out[0] = I.jaw;
    out[1] = j * (1 - n);
    out[2] = I.head;
    out[3] = (1 - j) * (1 - n);
    out[4] = I.neck;
    out[5] = n * (1 - c);
    out[6] = I.chest;
    out[7] = n * c;
  };
}

/**
 * Build a head. style: { hair(K, F, ctx), hides(x,y,z) -> true where skin is covered, beard, brows, lash, ears, extras(K, F, ctx) }
 * Returns what the animation needs to know about it.
 */
export function buildHead(K, rig, g, style = {}) {
  const F = faceField(g);
  const O = rig.J.face;
  const c = rig.c;
  const M = new THREE.Matrix4().makeScale(c, c, c).setPosition(...O);
  const toCm = (fn) => (X, Y, Z, out) => fn((X - O[0]) / c, (Y - O[1]) / c, (Z - O[2]) / c, out);
  const skin = toCm(skinWeights(F));
  const ctx = { rig, F, M, c, toCm, skin, style };
  K.group(0.008, () =>
    K.frameAt(M, () => {
      K.hangOn(skin, () => skinOver(K, F, style));
      if (style.mouth !== false) {
        lips(K, F, ctx, style);
        mouthInside(K, F, ctx, style);
      }
      if (style.eyes !== false) K.both((k, s) => eye(K, F, style, s));
      if (style.brows !== false) K.both(() => brow(K, F, style.brows || {}));
      if (style.ears !== false) K.hangOn(I.head, () => K.both(() => ear(K, F, g.ear)));
      style.hair?.(K, F, ctx);
      style.beard?.(K, F, ctx);
      style.extras?.(K, F, ctx);
    }),
  );
  return { F, lidUp: g.eye.up * RAD, lidLow: g.eye.low * RAD, M };
}

function skinOver(K, F, style) {
  const { g, field } = F;
  const corner = Math.atan2(g.mouth.w, F.front(g.mouth.w, F.my)) / RAD;
  const half = (K.fine ? COLS : COLS_LOW).map((a) => (a === -1 ? corner : a));
  const cols = [
    ...half
      .slice(1)
      .reverse()
      .map((a) => -a),
    ...half,
  ];
  const list = rows(F).filter((r) => K.fine || r.lo);
  const P = list.map((r) =>
    cols.map((deg) => {
      const a = Math.abs(deg);
      const t = ease(26, 104, a);
      const y = r.y === undefined ? r.b : lerp(r.y, r.b, t);
      const e = lerp(r.e || 0, r.eb || 0, t) * RAD;
      const z = lerp(r.z || 0, r.y < -10 ? -2 : 0, t);
      const d = [Math.sin(deg * RAD) * Math.cos(e), Math.sin(e), Math.cos(deg * RAD) * Math.cos(e)];
      // follow the smile with the lips
      const yy = r.lip ? F.lipY(Math.min(g.mouth.w, Math.tan(a * RAD) * F.m0)) * (1 - t) + r.b * t : y;
      const o = [0, yy, z];
      const h = lastHit(field, o, d, 24);
      return [d[0] * h, yy + d[1] * h, z + d[2] * h];
    }),
  );
  const { my } = F;
  const n = g.nose;
  const hide = style.hides;
  const paint = (r, i, p) => {
    const ax = Math.abs(p[0]);
    const [, y, z] = p;
    {
      const stub = (style.stubble || 0) * ease(-4.6, -7.2, y + (ax > 4 ? -0.8 : 0)) * ease(-13.5, -11.5, y) * ease(-1, 2, z);
      if (stub > 0.02) K.mix('@stubble', stub);
      else {
        const rosy =
          Math.max(hump(ax, 4.6, 2.8) * hump(y, -3.4, 2.8) * ease(2, 6, z), hump(ax, 0, 2.2) * hump(y, n.tip, 1.8) * ease(8, 10.5, z)) *
          (style.blush ?? 0.5);
        const tired = hump(ax, g.eye.x, 2.2) * hump(y, g.eye.y - 1.7, 1.5) * (0.25 + (style.tired || 0));
        if (rosy > tired) K.mix('@blush', rosy);
        else if (tired > 0.02) K.mix('@shadow', tired);
      }
    }
    return 1;
  };
  const covered = (p) => hide?.(...p);
  const lipRow = list.findIndex((r) => r.lip);
  const o = { wrap: true, normal: (r, i, p) => slope(field, p, 0.3), pole: [0, 1, 0], flip: true };
  const mk = (a, b, side) => {
    F.side = side;
    const Q = P.slice(a, b);
    K.grid('skin', Q, {
      ...o,
      tint: '@skin',
      paint: (r, i, p) => paint(r + a, i, p),
      skip: hide && ((r, i) => covered(Q[r][i]) && covered(Q[r + 1][i]) && covered(Q[r][i + 1]) && covered(Q[r + 1][i + 1])),
    });
    F.side = 0;
  };
  // the mouth is a slit: both lips own a copy of the line between them
  F.slit = P[lipRow].filter((p, i) => Math.abs(cols[i]) <= corner + 0.01);
  mk(0, lipRow + 1, -1);
  mk(lipRow, P.length, 1);
}

/** Hang something on the face as skin of one lip: -1 above the slit, 1 below. */
function onSide(K, F, ctx, side, make) {
  F.side = side;
  K.hangOn(ctx.skin, make);
  F.side = 0;
}
/** Lips are two carved strips let into the face; the lower one goes with the jaw. */
function lips(K, F, ctx, style) {
  const { g, field, my, lipY } = F;
  const { w, up, low } = g.mouth;
  const nc = K.n(8, 6);
  const strip = (rows_, tint, side) => {
    const P = rows_.map(([dy, off, shy]) =>
      Array.from({ length: nc + 1 }, (_, i) => {
        const u = (i / nc) * 2 - 1;
        const x = Math.sin((u * Math.PI) / 2) * w;
        const t = 1 - Math.abs(x / w) ** 2.4; // thins out toward the corners
        const y = lipY(x) + dy(x / w) * t;
        const z = lastHit(field, [x * 0.6, y, 0], [x * 0.0, 0, 1], 15);
        const q = lastHit(field, [x, y, 0], [0, 0, 1], 15) || z;
        return [x, y, q + off * (0.35 + 0.65 * t) - (shy || 0)];
      }),
    );
    const paint = (r) => (side < 0 && r === rows_.length - 1 ? 0.75 : 1);
    onSide(K, F, ctx, side, () => K.grid('skin', P, { tint, flip: true, gloss: style.lipGloss ?? 0.75, paint }));
  };
  const bow = (u) => 1 - 0.16 * hump(Math.abs(u), 0, 0.22) + 0.08 * hump(Math.abs(u), 0.26, 0.2);
  strip(
    [
      [(u) => up * 2.05 * bow(u), -0.06],
      [(u) => up * 1.75 * bow(u), 0.1],
      [() => up * 0.8, 0.2],
      [() => 0.02, 0.06],
      [() => 0.1, 0, 0.5],
    ],
    '@lip',
    -1,
  );
  strip(
    [
      [() => -0.08, 0, 0.5],
      [() => 0, 0.08],
      [() => -low * 0.85, 0.24],
      [() => -low * 1.7, 0.1],
      [() => -low * 2.05, -0.08],
    ],
    '@lipLow',
    1,
  );
}

/** The dark behind the lips, a row of teeth and a tongue. */
function mouthInside(K, F, ctx, style) {
  const line = F.slit;
  const { my } = F;
  const w = F.g.mouth.w;
  const back = (dy, dz, k) => line.map((p) => [p[0] * k, my + dy, p[2] - dz - 0.4 * (1 - (p[0] / w) ** 2)]);
  const rows_ = [line, back(0.9, 1.3, 0.96), back(0.4, 4.2, 0.7), back(-1.0, 4.0, 0.7), back(-1.3, 1.5, 0.94), line];
  onSide(K, F, ctx, -1, () => K.grid('skin', rows_.slice(0, 3), { tint: '@mouth' }));
  onSide(K, F, ctx, 1, () => K.grid('skin', rows_.slice(2), { tint: '@mouth' }));
  if (!K.fine) return;
  // teeth: a curved strip that hides behind the lower lip until the jaw drops
  const n = line.length;
  const row = (y, dz) => line.map((p, i) => [p[0] * 0.86, my + y, p[2] - dz - 0.25 * Math.abs((i / (n - 1)) * 2 - 1)]);
  K.hangOn(I.head, () => {
    K.grid('enamel', [row(0.75, 0.75), row(-0.5, 0.78), row(-0.55, 1.05)], {
      tint: '@teeth',
      flip: true,
      gloss: 0.8,
      paint: (r, i) => {
        if (style.goldTooth && i === Math.floor(n * 0.68)) K.use('brass');
        else K.use('enamel', '@teeth', { gloss: 0.8 });
        return r === 2 ? 0.6 : 1;
      },
    });
  });
  K.hangOn(I.jaw, () => K.sphere('skin', { at: [0, my - 1.75, F.m0 - 3.1], r: 1.35, sy: 0.55, rings: 3, seg: 6, tint: '@tongue', from: 0 }));
}

/** Eyeball with painted iris, and two lids that follow its curve. Built for the left, mirrored for the right. */
function eye(K, F, style, side) {
  const e = F.g.eye;
  const R = e.r;
  const seg = K.n(12, 9);
  const at = [e.x, e.y, e.z];
  const ir = e.iris / R; // half angle of the iris, near enough
  const rings = [
    [0, '@pupil', 1],
    [ir * 0.44, '@pupil', 1],
    [ir * 0.46, '@iris', 1.25],
    [ir * 0.98, '@iris', 0.45],
    [ir * 1.04, '@white', 0.86],
    [ir * 1.7, '@white', 1],
    [1.75, '@white', 0.8],
  ].filter((r, i) => K.fine || i !== 5);
  const pt = (polar, a, r) => [at[0] + Math.sin(polar) * Math.sin(a) * r, at[1] + Math.sin(polar) * Math.cos(a) * r, at[2] + Math.cos(polar) * r];
  const P = rings.map((r) => Array.from({ length: seg + 1 }, (_, i) => pt(r[0], (-TAU * i) / seg, R)));
  K.hangOn(I.eyeL, () => {
    K.grid('glass', P, {
      wrap: true,
      flip: true,
      normal: (r, i, p) => [(p[0] - at[0]) / R, (p[1] - at[1]) / R, (p[2] - at[2]) / R],
      paint: (r) => {
        K.use('enamel', rings[r][1], { gloss: 0.32 });
        return rings[r][2];
      },
    });
  });
  // a painted glint, always up and to the same side whichever eye it is
  if (K.fine || style.glint !== false) {
    const g = 0.42;
    const a0 = side > 0 ? -0.75 : 0.75;
    K.hangOn(I.head, () => {
      const m = 6;
      const ring = Array.from({ length: m + 1 }, (_, i) => {
        const a = (-TAU * i) / m;
        return pt(g + Math.cos(a) * 0.085, a0 + (Math.sin(a) * 0.085) / Math.sin(g), R + 0.03);
      });
      K.cap('glowing', ring, [0, 0, 1], { tint: '@glint', power: 0.9, end: 1 });
    });
  }
  // lids are bands of a slightly larger ball, hinged on the line through both eyes
  const tilt = e.tilt * RAD;
  const lid = (from, to, rr, tint, bone, lash) => {
    const nu = K.n(9, 6);
    const vs = K.fine && bone === I.lids ? [0, 0, 0.13, 0.5, 1] : [0, 0, 0.15, 1];
    const G = vs.map((v, k) => {
      const f = lerp(from, to, v) * RAD;
      const r = k === 0 ? R + 0.03 : rr;
      return Array.from({ length: nu + 1 }, (_, i) => {
        const u = Math.PI * (0.04 + (0.92 * i) / nu);
        const x = -Math.cos(u) * r;
        const y = Math.sin(u) * Math.sin(f) * r;
        const z = Math.sin(u) * Math.cos(f) * r;
        return [at[0] + x * Math.cos(tilt) - y * Math.sin(tilt), at[1] + x * Math.sin(tilt) + y * Math.cos(tilt), at[2] + z];
      });
    });
    K.hangOn(bone, () =>
      K.grid('skin', G, {
        tint,
        flip: to < from,
        paint: (r) => {
          if (r < 2) K.use('skin', lash);
          else K.use('skin', tint);
          return 1;
        },
      }),
    );
  };
  lid(e.up, e.up + 105, R + (e.lid ?? 0.2), '@lid', I.lids, style.lash || '@lash');
  lid(e.low, e.low - 80, R + 0.14, '@lid', I.head, '@lidEdge');
}

/** One eyebrow: a carved strip that sits on the brow ridge. o: { w thickness, in, out, rise, drop, tint } */
function brow(K, F, o) {
  const { g } = F;
  const h = o.w ?? 0.42;
  const x0 = o.in ?? 1.1;
  const x1 = o.out ?? 5.5;
  const y = g.brow.y + (o.y ?? 0.15);
  const keys = [0, 0.3, 0.68, 1].map((t) => {
    const x = lerp(x0, x1, t);
    const yy = y + (o.rise ?? 0.35) * Math.sin(t * 2.3) - (o.drop ?? 0.5) * t * t;
    return {
      at: [x, yy, F.front(x, yy) - 0.12],
      w: h * [0.72, 1.05, 0.85, 0.22][Math.round(t * 3)],
      f: (o.thick ?? 0.42) * [0.8, 1, 0.8, 0.4][Math.round(t * 3)],
      n: 2.4,
      sub: K.fine ? 2 : 1,
    };
  });
  K.hangOn(I.browL, () =>
    K.loft(o.mat || 'skin', keys, { cols: K.n(6, 4), arc: [-Math.PI / 2, Math.PI / 2], tint: o.tint || '@brow', caps: [true, true] }),
  );
}

/** An ear: a dished disc with a rolled rim and a lobe, set on the slope of the head and flaring out behind. */
function ear(K, F, o) {
  const s = o.s;
  const seg = K.n(11, 7);
  const x1 = sideOf(F, o.y, o.z + 1.6);
  const x2 = sideOf(F, o.y, o.z - 1.6);
  const lean = (x1 - x2) / 3.2; // the head narrows toward the back
  // [fraction of the outline, height off the head]
  const prof = [
    [0.86, -1.2, 1],
    [1.0, 0.15, 1],
    [0.99, 0.62, 1.08],
    [0.86, 0.66, 1.05],
    [0.76, 0.3, 0.8],
    [0.56, 0.42, 0.95],
    [0.4, 0.02, 0.62],
    [0.02, -0.25, 0.45],
  ].filter((_, i) => i !== 1 && (K.fine || i !== 5));
  const G = prof.map(([k, h]) =>
    Array.from({ length: seg + 1 }, (_, i) => {
      const a = (TAU * i) / seg;
      const up = Math.cos(a);
      const back = -Math.sin(a);
      // taller than wide, fullest at the top, narrowing to a lobe that joins the jaw
      const ry = (up > 0 ? 2.7 : 3.0) * s;
      const rz = (1.85 + 0.42 * up - 0.25 * up * up) * s;
      let y = up * ry * k;
      let z = -back * rz * k * -1 + (up < -0.2 ? 0.5 * -up : 0) * s;
      const lift = h * s * (up < -0.6 ? 0.7 : 1) + Math.max(0, -z + 0.9) * o.out;
      const t = -0.2; // lean back
      [y, z] = [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
      return [(x1 + x2) / 2 + lean * z + lift, o.y + y, o.z + z];
    }),
  );
  K.grid('skin', G, {
    wrap: true,
    tint: '@skin',
    flip: true,
    paint: (r) => {
      if (r > 0) K.mix('@blush', 0.2);
      return prof[r][2];
    },
  });
}
/** How far out the side of the head is at height y, depth z. */
export const sideOf = (F, y, z) => lastHit(F.field, [0, y, z], [1, 0, 0], 16);

/** Colours a face needs that follow from the two that were chosen. */
export function skinPaints(skin, hair, o = {}) {
  const s = new THREE.Color(skin);
  const h = new THREE.Color(hair);
  const by = (r, g, b) => [s.r * r, s.g * g, s.b * b];
  const mix = (a, b, k) => [lerp(a.r, b.r, k), lerp(a.g, b.g, k), lerp(a.b, b.b, k)];
  const dark = s.r + s.g + s.b < 0.75; // deep skin blushes less and warms more
  return {
    '@skin': skin,
    '@hair': hair,
    '@brow': o.brow ?? mix(h, s, 0.12).map((v) => v * 0.8),
    '@lip': o.lip ?? (dark ? by(0.95, 0.66, 0.68) : by(0.86, 0.5, 0.48)),
    '@lipLow': o.lipLow ?? (dark ? by(1.05, 0.7, 0.7) : by(0.93, 0.58, 0.54)),
    '@blush': o.blush ?? (dark ? by(1.12, 0.8, 0.74) : by(1.04, 0.66, 0.58)),
    '@shadow': o.shadow ?? by(0.66, 0.52, 0.54),
    '@lid': o.lid ?? by(0.9, 0.78, 0.74),
    '@lidEdge': by(0.86, 0.7, 0.64),
    '@lash': o.lash ?? [h.r * 0.12 + 0.012, h.g * 0.1 + 0.009, h.b * 0.1 + 0.008],
    '@stubble': mix(s, h, 0.5).map((v, i) => v * [0.8, 0.85, 0.95][i]),
    '@mouth': [0.075, 0.018, 0.014],
    '@tongue': [0.42, 0.13, 0.1],
    '@teeth': 0xeadfc4,
    '@white': 0xefe6d6,
    '@iris': o.iris ?? 0x5b6f63,
    '@pupil': [0.004, 0.004, 0.004],
    '@glint': 0xfff6e6,
  };
}

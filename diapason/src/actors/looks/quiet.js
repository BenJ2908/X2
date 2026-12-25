// The Quiet's empties: suits with nobody in them, sent up from the moon and worked from a harness down there.
// Padded felt, cork, wax and tacking thread. Everything is cut a little too big, and there is a dark gap where a neck should be.
import * as THREE from 'three';
import { I } from '../body/rig.js';
import { TAU } from '../../core/util.js';
import { blob, egg, smin, tress } from './hair.js';
import { ease } from './shape.js';
import { cape, facing, hang, neckRoll, turned } from './gear.js';
import { belt, boots, button, fit, folds, hands, legs, patch, skirt, sleeves, strap, trunk } from './parts.js';

const CORK = 0xb98a58;
const WAX = 0xa8322a;
const TEAL = 0x63e6cf;
const VOID = 0x0b0908;
const PAINTS = { '@felt': 0x4d4e7d, '@dark': 0x2d2d4b, '@thread': 0xd2c6a4, '@mitt': 0x3a3b62, '@pale': 0x6d6f9c };

/** Work in the head's centimetres when there is no face to hang things on. */
function inHead(K, rig, fn) {
  const c = rig.c;
  K.group(0.008, () => K.frameAt(new THREE.Matrix4().makeScale(c, c, c).setPosition(...rig.J.face), fn));
}
/** A lens in a cork ring. */
function lens(K, at, n, r) {
  K.hangOn(I.head, () =>
    K.frameAt(facing(at, n), () => {
      const seg = K.n(16, 9);
      turned(
        K,
        'rubber',
        [
          [r * 1.1, -1.6],
          [r * 1.46, -0.5],
          [r * 1.46, 0.45],
          [r * 1.16, 0.75],
          [r * 1.0, 0.3],
        ],
        { tint: CORK, seg, cap: false, gloss: 1.2 },
      );
      turned(
        K,
        'glowing',
        [
          [r * 1.04, 0.05],
          [r * 0.86, 0.42],
          [r * 0.52, 0.68],
        ],
        { tint: TEAL, seg, dome: 0.1, power: 2.2, paint: (i) => [0.35, 0.8, 1][i] ?? 1 },
      );
    }),
  );
}
/** Cord sewn along a path in the head: points in centimetres. */
const piping = (K, pts, r = 0.34, tint = '@dark') =>
  tress(
    K,
    pts.map((p) => [...p, r]),
    { bone: I.head, mat: 'cloth', tint, weave: 1, gloss: 1, cols: K.n(5, 4), caps: [false, false] },
  );
/** Tacking stitches along a path on a loft: thread, felt, thread, felt. */
const tacking = (K, W, L, path, o = {}) =>
  strap(K, W, L, path, 0.008, 'cloth', '@thread', {
    sub: K.fine ? 9 : 4,
    off: 0.003,
    thick: 0.003,
    ...o,
    paint: (r) => (r % 4 < 2 ? (K.mix('@felt', 1), 1) : 1),
  });
/** The point where a ray from `at` leaves a distance field. */
function reach(f, at, d, far = 20) {
  let t = far;
  for (let i = 0; i < 60; i++) {
    const v = f(at[0] + d[0] * t, at[1] + d[1] * t, at[2] + d[2] * t);
    if (v < 0.01) break;
    t -= Math.max(0.02, v * 0.7);
  }
  return at.map((v, k) => v + d[k] * t);
}
/** Blob of wax with two ribbon ends. */
function seal(K, W, L, a, q, r) {
  hang(K, W, L, a, q, 0.012, () => {
    for (const s of [-1, 1])
      tress(
        K,
        [
          [0, 0, -0.002, r * 0.42, 0.004],
          [s * r * 0.45, -r * 1.5, 0.004, r * 0.4, 0.004],
          [s * r * 0.8, -r * 2.8, 0.0, r * 0.46, 0.004],
        ],
        { tint: '@thread', weave: 1, gloss: 1, front: [0, 0, 1], cols: 4 },
      );
    const n = K.n(13, 8);
    const ring = (k, z) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const b = (-TAU * i) / n;
        const w = r * k * (1 + 0.09 * Math.sin(b * 3 + 1) + 0.05 * Math.sin(b * 5));
        return [Math.sin(b) * w, Math.cos(b) * w, z];
      });
    K.grid('rubber', [ring(1.0, -0.002), ring(1.02, 0.006), ring(0.8, 0.0115), ring(0.62, 0.008)], { wrap: true, tint: WAX, gloss: 0.42 });
    K.cap('rubber', ring(0.62, 0.008), [0, 0, 1], { tint: WAX, end: 1, gloss: 0.42, shade: 0.8 });
    turned(
      K,
      'rubber',
      [
        [r * 0.32, 0.007],
        [r * 0.3, 0.0105],
        [r * 0.2, 0.0115],
      ],
      { tint: WAX, gloss: 0.4, seg: K.n(8, 6) },
    );
  });
}
/** The stopper in the crown: what lets the air out when it goes. */
function stopperCork(K, at, n, r = 2.2) {
  K.hangOn(I.hat, () =>
    K.frameAt(facing(at, n, [0, 0, -1]), () => {
      turned(
        K,
        'rubber',
        [
          [r * 0.8, -2.2],
          [r, 0.4],
          [r * 1.12, 2.4],
          [r * 1.0, 2.9],
        ],
        { tint: CORK, seg: K.n(12, 8), gloss: 1.2, back: true },
      );
      turned(
        K,
        'rubber',
        [
          [r * 0.55, 2.8],
          [r * 0.6, 3.35],
          [r * 0.4, 3.6],
        ],
        { tint: WAX, seg: K.n(9, 6), gloss: 0.45 },
      );
    }),
  );
}
/** Nothing where the neck should be. */
const hollow = (K, rig, W, r = 0.052) => {
  const { J, t } = rig;
  const at = (y, k) => ({ at: [0, y, -0.018], w: r * t * k, f: r * t * k, sub: 1 });
  K.hangOn(W.trunk, () =>
    K.loft('felt', [at(J.neck[1] - 0.05 * t, 1.2), at(J.head[1] + 0.05 * t, 0.9)], { flat: true, tint: VOID, cols: K.n(9, 6), gloss: 1.3, weave: 0 }),
  );
};
/** The lower half of a hood: hangs from the head and lies on the shoulders. */
function cowl(K, rig) {
  const { J, t } = rig;
  const top = J.head[1] + 0.075 * t;
  const low = J.neck[1] + 0.005 * t;
  const weigh = (x, y, z, out) => {
    const k = ease(low - 0.02 * t, top - 0.02 * t, y);
    const h = k > 0.5;
    out[0] = h ? I.head : I.chest;
    out[1] = h ? (k - 0.5) * 2 : 1 - k * 2;
    out[2] = I.neck;
    out[3] = 1 - out[1];
  };
  const at = (y, w, f, z) => ({ at: [0, y, z], w: w * t, f: f * t, k: f * 1.05 * t, sub: 2 });
  const keys = [
    at(top, 0.066, 0.066, -0.008),
    at((top + low) / 2, 0.07, 0.068, -0.018),
    at(low, 0.098, 0.088, -0.022),
    at(low - 0.07 * t, 0.168, 0.128, -0.022),
  ];
  const fold = (a, q) => (0.002 + 0.0065 * ease(0.6, 3, q)) * t * (Math.sin(a * 6 + q) + 0.6 * Math.sin(a * 9 - q * 2));
  K.hangOn(weigh, () =>
    K.loft('felt', keys, {
      flat: true,
      tint: '@felt',
      cols: K.n(22, 13),
      push: fold,
      lip: [0.008, 0],
      paint: (a, q) => 0.86 + (fold(a, q) / t) * 16,
    }),
  );
}
/** Rings of padding with tight stitching between them. */
const quilt = (n, deep, seed = 0) => ({
  push: (a, q) => deep * (Math.abs(Math.sin(q * n + 0.5)) ** 0.55 - 0.55) + folds(a, 5, seed) * deep * 0.45,
  paint: (a, q) => 0.6 + 0.44 * Math.abs(Math.sin(q * n + 0.5)) ** 0.45,
});

// ---- hush: the ordinary kind ----------------------------------------------------------------------------------------------
export function hush() {
  return {
    empty: true,
    rig: { tall: 1.04, leg: 0.95, arm: 1.1, shoulder: 1.1, hip: 1.14, hand: 1.36, head: 1.2, neck: 0.8 },
    paints: PAINTS,
    bulk: 1.15,
    limbs: 1.2,
    step: 'step_felt',
    manner: {
      stoop: 0.08,
      sway: 1.3,
      width: 1.1,
      toes: -0.1,
      elbows: 0.3,
      bounce: 0.55,
      tempo: 0.92,
      arms: 0.55,
      shrug: 0.16,
      chin: 0.1,
      tilt: 0.09,
      still: 0.5,
    },
    thrift: 0,
    build(K, rig, W) {
      const t = rig.t;
      const Q = quilt(3.1, 0.013, 2);
      const B = trunk(K, rig, W, { mat: 'felt', tint: '@felt', ease: 0.045, belly: 0.035, waist: 1.06, hips: 1.02, sub: 2, cols: K.n(22, 12), ...Q });
      const P = quilt(20, 0.007);
      legs(K, rig, W, {
        mat: 'felt',
        tint: '@felt',
        ease: 0.04,
        bag: 0.75,
        wrinkle: 2.6,
        paint: (a, q) => 0.75 + 0.25 * Math.abs(Math.sin(q * 3.1)) ** 0.5,
      });
      boots(K, rig, W, { mat: 'felt', tint: '@dark', sole: CORK, size: 1.12, fat: 1.28, heel: 0.012 });
      sleeves(K, rig, W, {
        mat: 'felt',
        tint: '@felt',
        ease: 0.034,
        puff: 0.35,
        wrinkle: 2.2,
        push: (a, s) => P.push(a, s * 1.35),
        paint: (a, q) => 0.72 + 0.28 * Math.abs(Math.sin(q * 2.9)) ** 0.5,
        cuff: { mat: 'felt', tint: '@dark', h: 0.045, off: 0.004, flare: 1.05 },
      });
      hands(K, rig, W, { mat: 'felt', tint: '@mitt', mitt: true, fat: 1.45 });
      hollow(K, rig, W);
      neckRoll(K, rig, W, { mat: 'felt', tint: '@dark', r: 0.096, fat: 0.043, sag: 0.03, lump: 0.1, y: -0.012, cols: K.n(18, 11) });
      // front seam, corks to hold it, and the seal nobody is meant to break
      strap(
        K,
        W.trunk,
        B,
        [
          [0.05, 0.4],
          [0.02, 2.2],
          [-0.03, 4.4],
          [0, 7.2],
        ],
        0.02,
        'felt',
        '@dark',
        { off: 0.001, thick: 0.006, sub: 4 },
      );
      for (const s of [-1, 1])
        tacking(K, W.trunk, B, [
          [0.05 + s * 0.13, 0.6],
          [0.02 + s * 0.12, 2.2],
          [-0.03 + s * 0.12, 4.4],
          [s * 0.14, 6.6],
        ]);
      for (const [a, q] of [
        [0.07, 1.4],
        [-0.02, 2.9],
        [0.05, 4.3],
      ])
        button(K, W.trunk, B, a, q, 0.026, 'rubber', CORK, { off: 0.008, h: 0.014, gloss: 1.2 });
      seal(K, W.trunk, B, 0.52, 5.0, 0.034);
      belt(K, W.trunk, B, 2.05, 0.03, 'cloth', '@dark', { off: 0.004 });
      patch(K, W.trunk, B, -0.75, 1.5, 0.12, 0.11, 0.014, 'felt', '@pale', { off: 0.003, spin: 0.08 });
      inHead(K, rig, () => hushHead(K));
    },
  };
}
function hushHead(K) {
  const at = [0, 0, -0.6];
  // an egg with a flattened front, a little heavier on one side
  const f = (x, y, z) => {
    const e = egg(x, y, z, 0.25, -0.2, -0.7, 9.0, 12.0, 9.6);
    const seam = 0.45 * Math.exp(-((x * 1.1) ** 2)) + 0.3 * Math.exp(-(((y - 3.4) * 0.9) ** 2)) + 0.3 * Math.exp(-(((y + 5.6) * 0.9) ** 2));
    return Math.max(e, z - 7.7 + y * 0.03) + seam;
  };
  blob(K, {
    at,
    f,
    far: 16,
    mat: 'felt',
    tint: '@felt',
    weave: 1,
    gloss: 1,
    cols: K.n(28, 16),
    rows: K.n(16, 9),
    shade: ([x, y]) => 1 - 0.35 * Math.exp(-((x * 1.0) ** 2)) - 0.28 * Math.exp(-((y - 3.4) ** 2)) - 0.28 * Math.exp(-((y + 5.6) ** 2)),
  });
  // stitched up the middle, front to back
  const mid = [];
  const n = K.n(15, 9);
  for (let i = 0; i <= n; i++) {
    const a = -0.95 + (4.4 * i) / n;
    mid.push(reach(f, at, [0, Math.sin(a), Math.cos(a)]));
  }
  piping(K, mid, 0.42);
  if (K.fine) {
    K.hangOn(I.head, () => {
      for (let i = 1; i < 9; i++) {
        const y = -9.4 + i * 2.05;
        const p = [-1.15, 1.15].map((x) => {
          const q = reach(f, [0, y, -0.6], [x / 9, 0, Math.sqrt(1 - (x / 9) ** 2)]);
          return [...q.map((v, k) => v + (k === 2 ? 0.12 : 0)), 0.2];
        });
        tress(K, [p[0], [0, p[0][1] + 0.2, p[0][2] + 0.42, 0.2], p[1]], { tint: '@thread', weave: 1, gloss: 1, cols: 3 });
      }
    });
  }
  // the eye is not where you would put one
  const e = reach(f, [2.7, 0.9, -0.6], [0, 0, 1]);
  lens(K, [e[0], e[1], e[2] - 0.1], [0.16, 0.02, 1], 2.15);
  // and a patch where the other one was tried first
  const q = reach(f, [-3.6, -0.6, -0.6], [0, 0, 1]);
  K.hangOn(I.head, () =>
    K.frameAt(facing([q[0], q[1], q[2] + 0.05], [-0.3, 0, 1]), () => {
      turned(
        K,
        'felt',
        [
          [2.0, -0.4],
          [2.0, 0.18],
          [1.75, 0.32],
        ],
        { tint: '@pale', seg: K.n(9, 6), rx: 0.9 },
      );
      const c = K.n(8, 0);
      for (let i = 0; i < c; i++) {
        const a = (TAU * i) / c;
        tress(
          K,
          [
            [Math.sin(a) * 1.6 * 0.9, Math.cos(a) * 1.6, 0.36, 0.13],
            [Math.sin(a) * 2.45 * 0.9, Math.cos(a) * 2.45, 0.02, 0.13],
          ],
          { tint: '@thread', weave: 1, cols: 3 },
        );
      }
    }),
  );
  stopperCork(K, reach(f, at, [0, 1, 0]), [0.12, 1, -0.05]);
  // folded shut under the chin
  piping(K, Array.from({ length: K.n(17, 10) + 1 }, (_, i, m = K.n(17, 10)) => {
    const a = (TAU * i) / m;
    return reach(f, [0, -8.6, -0.8], [Math.sin(a), -0.05, Math.cos(a)]);
  }), 0.62); // prettier-ignore
}

// ---- stopper: tall, thin, one long lens ----------------------------------------------------------------------------------------
export function stopper() {
  return {
    empty: true,
    rig: { tall: 1.16, leg: 1.2, arm: 1.2, shoulder: 0.86, hip: 0.84, hand: 1.22, head: 1.08, neck: 1.35, chest: 1.04 },
    paints: { ...PAINTS, '@felt': 0x3f4270, '@dark': 0x252640, '@mitt': 0x4d4e7d },
    bulk: 0.95,
    limbs: 0.9,
    step: 'step_felt',
    cloth: { stiff: 0.8 },
    manner: {
      stoop: 0.2,
      sway: 0.35,
      width: 0.6,
      toes: 0.02,
      elbows: 0.16,
      bounce: 0.4,
      tempo: 0.8,
      stride: 1.12,
      lift: 2.3,
      arms: 0.3,
      shrug: 0.12,
      chin: 0.02,
      still: 0.3,
    },
    build(K, rig, W) {
      const t = rig.t;
      const B = trunk(K, rig, W, { mat: 'felt', tint: '@felt', ease: 0.028, from: 'belly', waist: 0.96, sub: 2, ...quilt(2.2, 0.007, 1) });
      const y = rig.J.spine[1];
      // a coat like a closed umbrella
      skirt(K, rig, W, {
        ...fit(B, y, 0.004),
        hem: 0.36 * t,
        wHem: 0.19 * t,
        fHem: 0.17 * t,
        kHem: 0.2 * t,
        mat: 'felt',
        tint: '@felt',
        lining: '@dark',
        gap: 0.05,
        fold: 0.026,
        n: 7,
        bell: 0.55,
      });
      legs(K, rig, W, { mat: 'felt', tint: '@dark', ease: 0.012, r: 0.84, wrinkle: 2 });
      boots(K, rig, W, { mat: 'felt', tint: '@dark', sole: CORK, size: 1.12, fat: 0.95, heel: 0.01 });
      sleeves(K, rig, W, {
        mat: 'felt',
        tint: '@felt',
        ease: 0.018,
        r: 0.86,
        wrinkle: 2.4,
        cuff: { mat: 'felt', tint: '@dark', h: 0.12, off: 0.004, flare: 1.18 },
      });
      hands(K, rig, W, { mat: 'felt', tint: '@mitt', fat: 1.15 });
      cowl(K, rig);
      neckRoll(K, rig, W, { mat: 'felt', tint: '@pale', r: 0.112, fat: 0.028, sag: 0.045, lump: 0.22, y: -0.03, seed: 1 });
      belt(K, W.trunk, B, B.tAt(y) + 0.1, 0.03, 'cloth', '@thread', { off: 0.008 });
      // corks on a cord across the chest, spare ones
      const cord = strap(
        K,
        W.trunk,
        B,
        [
          [-0.95, 5.2],
          [-0.5, 4.2],
          [0.05, 3.1],
          [0.7, 2.0],
          [1.3, 1.4],
        ],
        0.02,
        'cloth',
        '@dark',
        { off: 0.008 },
      );
      cord
        .filter((_, i) => i % (K.fine ? 3 : 2) === 1)
        .forEach(({ p, m }) =>
          K.pin(W.trunk, p, () =>
            K.frameAt(m, () =>
              tress(
                K,
                [
                  [0, -0.03, 0.018, 0.012],
                  [0, 0.03, 0.018, 0.014],
                ],
                { mat: 'rubber', tint: CORK, gloss: 1.2, cols: K.n(7, 5) },
              ),
            ),
          ),
        );
      seal(K, W.trunk, B, 0.42, 4.7, 0.03);
      for (const q of [2.2, 3.2, 4.1]) button(K, W.trunk, B, 0, q, 0.017, 'rubber', CORK, { off: 0.004, h: 0.01, gloss: 1.2 });
      inHead(K, rig, () => stopperHead(K));
    },
  };
}
function stopperHead(K) {
  const at = [0, 0.6, -0.8];
  // a hood with a tail, and dark inside
  const f = (x, y, z) => {
    let d = egg(x, y, z, 0, 0.8, -1.0, 7.9, 10.6, 9.0);
    d = smin(d, egg(x, y - (z + 9) * -0.45, z, 0, 5.4, -10.5, 2.6, 2.8, 7.2), 4);
    return Math.max(d, z - 6.0 + Math.abs(y) * 0.05) + 0.3 * Math.exp(-((x * 1.3) ** 2));
  };
  blob(K, {
    at,
    f,
    far: 24,
    mat: 'felt',
    tint: '@felt',
    weave: 1,
    gloss: 1,
    cols: K.n(24, 14),
    rows: K.n(14, 9),
    shade: ([x]) => 1 - 0.35 * Math.exp(-((x * 1.2) ** 2)),
  });
  const g = (x, y, z) => egg(x, y, z, 0, 0.2, 0.6, 5.7, 7.6, 6.0);
  blob(K, { at: [0, 0.2, 0.6], f: g, far: 12, mat: 'felt', tint: VOID, weave: 0, gloss: 1.3, cols: K.n(16, 10), rows: K.n(8, 6) });
  const n = K.n(20, 12);
  piping(K, Array.from({ length: n + 1 }, (_, i) => {
    const a = (TAU * i) / n;
    return [Math.sin(a) * 6.0, 0.2 + Math.cos(a) * 8.0, 5.9 - 0.5 * Math.cos(a) ** 2];
  }), 0.95); // prettier-ignore
  // the lens: a telescope of cork and card looking slightly down its nose
  K.hangOn(I.head, () =>
    K.frameAt(facing([1.0, 0.8, 5.6], [0.03, -0.03, 1]), () => {
      const seg = K.n(14, 8);
      turned(
        K,
        'rubber',
        [
          [3.0, -1.5],
          [3.1, 0.8],
          [2.7, 1.2],
        ],
        { tint: CORK, seg, cap: false, gloss: 1.2 },
      );
      turned(
        K,
        'felt',
        [
          [2.5, 0.6],
          [2.4, 6.2],
        ],
        { tint: '@dark', seg, cap: false },
      );
      turned(
        K,
        'rubber',
        [
          [2.45, 5.6],
          [2.75, 5.8],
          [2.75, 7.4],
          [2.4, 7.6],
        ],
        { tint: CORK, seg, cap: false, gloss: 1.2 },
      );
      turned(
        K,
        'felt',
        [
          [2.1, 7.2],
          [2.0, 12.0],
        ],
        { tint: '@pale', seg, cap: false },
      );
      turned(
        K,
        'rubber',
        [
          [2.0, 11.4],
          [2.5, 11.7],
          [2.6, 13.4],
          [2.25, 13.7],
          [1.95, 13.2],
        ],
        { tint: CORK, seg, cap: false, gloss: 1.2 },
      );
      turned(
        K,
        'glowing',
        [
          [2.0, 12.9],
          [1.7, 13.3],
          [1.0, 13.7],
        ],
        { tint: TEAL, seg, dome: 0.12, power: 2.6, paint: (i) => [0.35, 0.8, 1][i] ?? 1 },
      );
    }),
  );
  stopperCork(K, reach(f, at, [0, 0.98, -0.2]), [0, 1, -0.3], 1.8);
}

// ---- muffler: every blanket on the moon -------------------------------------------------------------------------------------------------
export function muffler() {
  return {
    empty: true,
    solid: true,
    rig: { tall: 1.17, leg: 0.88, arm: 1.02, shoulder: 1.46, hip: 1.44, hand: 1.6, head: 1.06, neck: 0.55, chest: 1.06 },
    paints: { ...PAINTS, '@felt': 0x47487a, '@quilt': 0x5b4a66, '@quilt2': 0x3d5a63 },
    bulk: 1.6,
    limbs: 1.5,
    step: ['step_felt', 1.7, 0.74],
    shield: true,
    cloth: { stiff: 1.3 },
    manner: {
      stoop: 0.14,
      sway: 2.1,
      width: 1.7,
      toes: 0.12,
      elbows: 0.5,
      bounce: 1.1,
      tempo: 0.72,
      stride: 0.9,
      arms: 0.5,
      shrug: 0.1,
      still: 0.5,
      heavy: 1.7,
    },
    build(K, rig, W) {
      const t = rig.t;
      const B = trunk(K, rig, W, {
        mat: 'felt',
        tint: '@felt',
        ease: 0.075,
        belly: 0.07,
        chest: 0.03,
        wide: 1.12,
        deep: 1.2,
        sub: 2,
        cols: K.n(20, 12),
        ...quilt(2.4, 0.02, 3),
      });
      const y = rig.J.spine[1] + 0.02 * t;
      // three quilts, longest underneath
      const tier = (top, hem, w, tint, seed) =>
        skirt(K, rig, W, {
          ...fit(B, top, 0.012),
          hem: hem * t,
          wHem: w * t,
          fHem: w * 0.86 * t,
          kHem: w * 0.95 * t,
          mat: 'felt',
          tint,
          lining: '@dark',
          fold: 0.03,
          n: 6 + seed,
          bell: 0.45,
          cols: K.n(18, 11),
        });
      tier(y - 0.03 * t, 0.2, 0.37, '@quilt2', 0);
      tier(y + 0.03 * t, 0.46, 0.355, '@felt', 1);
      cape(K, rig, W, {
        mat: 'felt',
        arc: [-Math.PI, Math.PI],
        hem: rig.J.spine[1] + 0.1 * t,
        over: 0.27,
        tint: '@quilt',
        lining: '@dark',
        cols: K.n(24, 14),
        n: 7,
        fold: 0.024,
        weights: W.shawl,
        y: 0.01,
        flare: 0.07,
      });
      legs(K, rig, W, { mat: 'felt', tint: '@dark', ease: 0.05, r: 1.3, wrinkle: 2 });
      boots(K, rig, W, { mat: 'felt', tint: '@dark', sole: CORK, size: 1.32, fat: 1.5, heel: 0.014 });
      sleeves(K, rig, W, {
        mat: 'felt',
        tint: '@felt',
        ease: 0.05,
        r: 1.35,
        wrinkle: 3,
        push: (a, s) => quilt(26, 0.012).push(a, s),
        cuff: { mat: 'felt', tint: '@quilt2', h: 0.09, off: 0.008, flare: 1.1 },
      });
      hands(K, rig, W, { mat: 'felt', tint: '@mitt', mitt: true, fat: 1.5 });
      neckRoll(K, rig, W, {
        mat: 'felt',
        tint: '@quilt2',
        r: 0.185,
        fat: 0.085,
        sag: 0.03,
        lump: 0.12,
        y: 0.012,
        tall: 1.05,
        cols: K.n(20, 12),
        tube: K.n(9, 6),
        seed: 2,
      });
      // rope round the middle, wax over the knot
      for (const d of [0, 0.16]) belt(K, W.trunk, B, B.tAt(y) + d, 0.03, 'cloth', '@thread', { off: 0.03 });
      seal(K, W.trunk, B, 0.06, B.tAt(y) + 0.1, 0.045);
      // a roll of wool across the shoulders
      K.hangOn(I.chest, () => {
        const z = -0.27 * t;
        const h = rig.J.neck[1] - 0.05 * t;
        const x = 0.36 * t;
        tress(
          K,
          [
            [-x, h, z, 0.105 * t],
            [-x * 0.33, h, z, 0.112 * t],
            [x * 0.33, h, z, 0.112 * t],
            [x, h, z, 0.105 * t],
          ],
          { mat: 'felt', tint: '@quilt', weave: 1, gloss: 1, cols: K.n(14, 8), front: [0, 1, 0], push: (a, q) => 0.004 * Math.sin(a * 5 + q * 3) },
        );
        for (const s of [-1, 1]) {
          tress(
            K,
            [
              [s * 0.2 * t - 0.02, h, z, 0.118 * t],
              [s * 0.2 * t + 0.02, h, z, 0.118 * t],
            ],
            { mat: 'cloth', tint: '@thread', weave: 1, gloss: 1, cols: K.n(14, 8), front: [0, 1, 0], caps: [true, true] },
          );
          K.frameAt(facing([s * x, h, z], [s, 0, 0]), () =>
            turned(
              K,
              'felt',
              [
                [0.09 * t, 0.0],
                [0.06 * t, 0.012],
                [0.035 * t, 0.004],
              ],
              { tint: '@pale', seg: K.n(12, 8) },
            ),
          );
        }
      });
      inHead(K, rig, () => mufflerHead(K));
    },
  };
}
function mufflerHead(K) {
  const at = [0, 0, -0.6];
  // a domed cork cap pulled down over wool
  const f = (x, y, z) => egg(x, y, z, 0, -1.5, -0.6, 10.4, 11.5, 10.6) + 0.25 * Math.abs(Math.sin(y * 0.9)) ** 0.5;
  blob(K, { at, f, far: 16, mat: 'felt', tint: '@felt', weave: 1, gloss: 1, cols: K.n(22, 13), rows: K.n(12, 8) });
  K.hangOn(I.hat, () => {
    K.frameAt(facing([0, 3.4, -0.7], [0, 1, 0.03], [0, 0, -1]), () => {
      const seg = K.n(22, 13);
      turned(
        K,
        'rubber',
        [
          [11.6, -1.6],
          [12.0, -0.6],
          [11.9, 0.6],
          [11.0, 2.6],
          [8.8, 5.0],
          [5.4, 6.8],
          [2.6, 7.4],
        ],
        { tint: CORK, seg, gloss: 1.25, paint: (r, i) => 0.88 + 0.12 * Math.sin(i * 2.3 + r) },
      );
      turned(
        K,
        'cloth',
        [
          [11.9, 0.2],
          [12.35, 0.6],
          [12.35, 1.5],
          [11.75, 1.9],
        ],
        { tint: '@dark', seg, cap: false },
      );
      turned(
        K,
        'rubber',
        [
          [2.4, 7.2],
          [2.6, 9.0],
          [2.2, 9.6],
        ],
        { tint: WAX, seg: K.n(10, 7), gloss: 0.45 },
      );
    });
  });
  lens(K, [-2.6, -0.4, 9.7], [-0.2, 0.0, 1], 1.8);
}
/** Its shield: a cork door with quilting nailed on and a slot to look through. For ModelBuilder; middle at the origin, front toward -z. */
export const SHIELD = {
  size: [0.96, 1.5, 0.11],
  build(b) {
    const [w, h, d] = SHIELD.size;
    b.box('rubber', { at: [0, -h / 2, 0.02], size: [w, h, d * 0.55], tint: CORK, gloss: 1.25, bevel: 0.03 });
    // four quilted pads with the cork showing between
    for (const [x, y, pw, ph, tint] of [
      [-0.235, -0.36, 0.41, 0.66, 0x47487a],
      [0.235, -0.36, 0.41, 0.66, 0x3d5a63],
      [-0.235, 0.265, 0.41, 0.4, 0x5b4a66],
      [0.235, 0.265, 0.41, 0.4, 0x47487a],
    ]) {
      b.box('felt', { at: [x, y - ph / 2, -0.03], size: [pw, ph, 0.06], tint, bevel: 0.028 });
      for (const [i, j] of [
        [-0.25, -0.28],
        [0.25, -0.28],
        [0, 0],
        [-0.25, 0.28],
        [0.25, 0.28],
      ])
        b.cyl('rubber', {
          at: [x + i * pw, y + j * ph, -0.055],
          rot: [-Math.PI / 2, 0, 0],
          r: 0.019,
          r2: 0.014,
          h: 0.012,
          tint: CORK,
          gloss: 1.2,
          seg: 9,
        });
    }
    // the slot
    b.box('rubber', { at: [0, 0.51, -0.035], size: [0.46, 0.13, 0.05], tint: 0x8a5f38, gloss: 1.2, bevel: 0.012 });
    b.box('felt', { at: [0, 0.548, -0.063], size: [0.36, 0.05, 0.01], tint: VOID });
    // bound with rope
    const e = [w / 2 - 0.005, h / 2 - 0.005];
    b.tube('cloth', {
      tint: 0xd2c6a4,
      r: 0.02,
      radial: 6,
      bend: 0.08,
      seg: 1,
      path: [
        [-e[0], -e[1], 0.02],
        [e[0], -e[1], 0.02],
        [e[0], e[1], 0.02],
        [-e[0], e[1], 0.02],
        [-e[0], -e[1] - 0.001, 0.02],
      ],
    });
    for (const [x, y] of [
      [-0.41, -0.68],
      [0.41, 0.68],
      [0.4, -0.67],
    ])
      b.cyl('rubber', { at: [x, y, -0.012], rot: [-Math.PI / 2, 0, 0], r: 0.042, r2: 0.036, h: 0.02, tint: WAX, gloss: 0.42, seg: 12 });
    // handle behind
    b.tube('cloth', {
      tint: 0xd2c6a4,
      r: 0.014,
      radial: 6,
      bend: 0.03,
      seg: 1,
      path: [
        [0, -0.12, 0.05],
        [0, -0.1, 0.12],
        [0, 0.1, 0.12],
        [0, 0.12, 0.05],
      ],
    });
  },
};

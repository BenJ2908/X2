// The crew: seven jobs, each worn by several of the twelve faces in faces.js. seed picks who, and the colours they were issued.
import { I } from '../body/rig.js';
import { TAU } from '../../core/util.js';
import { ease, hump } from './shape.js';
import { blob, edge, egg, shell, tress } from './hair.js';
import { person } from './faces.js';
import { apron, collar, defenders, facing, goggles, hang, neckRoll, necklace, panel, ring, turned } from './gear.js';
import { belt, boots, button, fit, folds, hands, legs, onArm, patch, skirt, sleeves, strap, trunk } from './parts.js';

const LEATHER = 0x5e3d29;
const DARK = 0x2a2420;
const pick = (list, seed) => list[seed % list.length];
const SKIRTS = [2, 6]; // Lin and Mags do not hold with trousers in an office
const wrinkled = (a, q) => folds(a, 5, 1) * 0.0035 * hump(q, 2.2, 2.4);
const SIDES = [Math.PI / 2, -Math.PI / 2];

/** Somebody in a job: face, their own shape, and the paints of the clothes. */
function hire(who, o) {
  const p = person(who, { hat: o.hat });
  const own = p.style.extras;
  return {
    ...p,
    style: { ...p.style, extras: (K, F) => (own?.(K, F), o.extras?.(K, F)) },
    paints: { ...p.paints, ...o.paints },
    manner: { ...p.manner, ...o.manner },
    step: ['step_boot', 0.55, 1.14],
    build: (K, rig, W, F) => o.build(K, rig, W, F, p),
  };
}
/** A ring round both sleeves, s metres from the shoulder. */
const armBand = (K, rig, W, s, h, r, mat, tint, side) =>
  K.both((k, x) => {
    if (side && x !== side) return;
    k.hangOn(W.arm, () =>
      k.loft(
        mat,
        [s - h / 2, s + h / 2].map((q) => ({ at: onArm(rig, q), w: r, f: r * 1.07, sub: 1 })),
        { tint, cols: K.n(10, 7), lip: [0.006, 0.006] },
      ),
    );
  });
/** Sleeves pushed up to the elbow over bare arms. */
function rolled(K, rig, W, tint, turn, r = 1) {
  sleeves(K, rig, W, { tint, ease: 0.017, r, to: -0.05, roll: true, rollTint: turn });
  sleeves(K, rig, W, { mat: 'skin', tint: '@skin', r: r * 1.1, from: rig.L1 - 0.12, wrinkle: 0, lip: 0.001 });
}
const loop = (F, n, high, out, w, t) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = -Math.PI + (TAU * i) / n;
    const e = (high(a) * Math.PI) / 180;
    const d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
    const r = F.reach(d) + out;
    return [d[0] * r, 3 + d[1] * r, -1.2 + d[2] * r, w, t];
  });

// ---- tuner ---------------------------------------------------------------------------------------------------------
const TUNERS = [
  [0x8fae9c, 0xb9a06a, 0x4a4b46, 0xd9694b],
  [0xd8c8a4, 0x4d6b5c, 0x55483c, 0xd9a441],
  [0x35574a, 0xc9a45c, 0x3f3b37, 0xe9dcbf],
  [0xb5653f, 0x5b6a63, 0x3b4143, 0x9b3f2c],
];
export function tuner(seed = 0) {
  const c = pick(TUNERS, seed);
  const on = seed % 2 === 0; // defenders on the ears, or round the neck
  return hire(pick([11, 1, 0, 3], seed), {
    hat: on,
    extras: (K, F) => on && defenders(K, F, { over: 1.1 }),
    paints: { '@shirt': c[0], '@apron': c[1], '@trousers': c[2], '@cups': c[3], '@roll': 0xe4d8bc },
    build(K, rig, W, F, p) {
      const t = rig.t;
      const B = trunk(K, rig, W, { tint: '@shirt', ease: 0.017, seams: SIDES, push: wrinkled, ...p.cut });
      legs(K, rig, W, { tint: '@trousers', ease: 0.018, bag: 0.6 });
      boots(K, rig, W, { tint: 0x4a3426, toe: 0x34261e, size: 1.04, fat: 1.08 });
      rolled(K, rig, W, '@shirt', '@roll', 1.06);
      hands(K, rig, W, { fat: 1.05 });
      const y = rig.J.spine[1] + 0.05 * t;
      panel(K, W.trunk, B, { a: (v) => [-0.82 + v * 0.22, 0.82 - v * 0.22], t: [B.tAt(y) - 0.15, 5.0], tint: '@apron', off: 0.011 });
      const A = apron(K, rig, W, {
        ...fit(B, y, 0.012),
        hem: 0.4 * t,
        wHem: 0.215 * t,
        fHem: 0.2 * t,
        kHem: 0.19 * t,
        tint: '@apron',
        wide: 1.4,
        fold: 0.012,
        n: 5,
      });
      for (const s of [-1, 1])
        strap(
          K,
          W.trunk,
          B,
          [
            [s * 0.52, 4.9],
            [s * 0.62, 5.9],
            [s * 1.25, 7.1],
            [s * 2.3, 6.7],
            [-s * 2.9, 4.2],
            [-s * 2.1, 2.6],
          ],
          0.03,
          'cloth',
          '@apron',
          { off: 0.005 },
        );
      belt(K, W.trunk, B, B.tAt(y), 0.03, 'leather', LEATHER, { off: 0.016 });
      patch(K, W.skirt, A, 0, 1.3, 0.24, 0.12, 0.012, 'cloth', '@apron');
      patch(K, W.trunk, B, -0.2, 4.1, 0.1, 0.07, 0.01, 'cloth', '@apron', { off: 0.012 });
      // forks in the bib pocket
      for (const [a, l] of [
        [-0.3, 0.07],
        [-0.16, 0.09],
      ])
        hang(K, W.trunk, B, a, 4.35, 0.02, () => {
          tress(
            K,
            [
              [0, -0.03, 0, 0.0036],
              [0, l * 0.4, 0, 0.0036],
            ],
            { mat: 'steel', tint: null, cols: 4 },
          );
          for (const s of [-1, 1])
            tress(
              K,
              [
                [0, l * 0.4, 0, 0.0036],
                [s * 0.009, l * 0.55, 0, 0.004],
                [s * 0.009, l, 0, 0.0036],
              ],
              { mat: 'steel', tint: null, cols: 4 },
            );
        });
      collar(K, rig, W, { tint: '@shirt', h: 0.034, r: 0.07, flare: 1.18, front: 0.35, lean: 0.2 });
      if (!on) necklace(K, rig, W, { z: 0.088 });
    },
  });
}

// ---- gunner --------------------------------------------------------------------------------------------------------------
const GUNNERS = [
  [0xe9dfc8, 0x6d6242, 0x9b3f2c, 0xe0b23a],
  [0xcfc3a6, 0x4a4f52, 0xd9a441, 0xd9694b],
  [0x9a9384, 0x5b4636, 0x35574a, 0xe0b23a],
  [0xefe6d2, 0x46543f, 0xb5653f, 0xe9dcbf],
];
export function gunner(seed = 0) {
  const c = pick(GUNNERS, seed);
  return hire(pick([5, 0, 10, 9], seed), {
    hat: true,
    extras: (K, F) => defenders(K, F, { over: 1.0, s: 1.12 }),
    paints: { '@vest': c[0], '@trousers': c[1], '@braces': c[2], '@cups': c[3], '@hide': 0x7c5234 },
    manner: { fold: true, elbows: 0.3 },
    build(K, rig, W, F, p) {
      const t = rig.t;
      const B = trunk(K, rig, W, { tint: '@vest', ease: 0.007, push: wrinkled, ...p.cut });
      // scooped neck
      panel(K, W.trunk, B, {
        a: (v) => [-0.18 - v * 0.75, 0.18 + v * 0.75],
        t: [6.0, 7.75],
        mat: 'skin',
        tint: '@skin',
        off: 0.0035,
        rows: K.n(4, 2),
      });
      sleeves(K, rig, W, { tint: '@vest', ease: 0.012, r: 1.12, to: -0.15, lip: 0.004 });
      sleeves(K, rig, W, { mat: 'skin', tint: '@skin', r: 1.24, from: 0.06, wrinkle: 0, lip: 0.001 });
      // trousers up to the ribs, held there by braces
      const T = trunk(K, rig, W, {
        tint: '@trousers',
        ease: 0.021,
        to: 'waist',
        lip: [0, 0.007],
        cols: K.n(16, 10),
        push: (a, q) => folds(a, 7, 2) * 0.004,
        ...p.cut,
      });
      belt(K, W.trunk, T, 2.8, 0.035, 'cloth', '@trousers', { off: 0.006, paint: () => 0.8 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.026, r: 1.05, tuck: 0.15 });
      boots(K, rig, W, { tint: 0x3a2c24, toe: 0x6d675c, size: 1.1, fat: 1.14, shaft: 0.15, r: 1.12 });
      for (const s of [-1, 1]) {
        strap(
          K,
          W.trunk,
          B,
          [
            [s * 0.42, 2.9],
            [s * 0.5, 4.4],
            [s * 0.72, 5.9],
            [s * 1.3, 7.0],
            [s * 2.3, 6.6],
            [s * 3.0, 4.6],
            [s * 2.8, 3.0],
          ],
          0.036,
          'cloth',
          '@braces',
          { off: 0.004 },
        );
        patch(K, W.trunk, T, s * 0.42, 2.85, 0.04, 0.05, 0.01, 'leather', '@hide', { off: 0.004 });
        button(K, W.trunk, T, s * 0.42, 2.8, 0.008, 'brass', null, { off: 0.013 });
      }
      // gauntlets
      hands(K, rig, W, { mat: 'leather', tint: '@hide', fat: 1.25, gloss: 1.1 });
      K.both(() =>
        K.hangOn(W.arm, () =>
          K.loft(
            'leather',
            [0.56, 0.72, 0.98].map((u, i) => ({
              at: onArm(rig, rig.L1 + rig.L2 * u),
              w: [0.066, 0.056, 0.041][i] * t,
              f: [0.071, 0.06, 0.044][i] * t,
              sub: 1,
            })),
            { tint: '@hide', lip: [0.009, 0.004], cols: K.n(11, 7), gloss: 1.1 },
          ),
        ),
      );
      neckRoll(K, rig, W, { tint: '@braces', r: 0.07, fat: 0.02, sag: 0.05, y: -0.004, lump: 0.2, cols: K.n(14, 9) });
      hang(K, W.trunk, T, 2.5, 1.2, 0.02, () =>
        tress(
          K,
          [
            [0, 0.03, 0, 0.03, 0.008],
            [0.01, -0.07, 0.012, 0.045, 0.007],
            [-0.012, -0.17, 0.014, 0.035, 0.006],
          ],
          { tint: 0xcabf9f, weave: 1, gloss: 1, front: [0, 0, 1] },
        ),
      );
    },
  });
}

// ---- clerk ------------------------------------------------------------------------------------------------------------------
const CLERKS = [
  [0x3f5a50, 0x3a3734, 0xd9a441],
  [0x6b2f28, 0x474a4c, 0xe0b36a],
  [0x4b4a63, 0x3b3633, 0xd9694b],
  [0x6f6a4a, 0x40474a, 0x9b3f2c],
];
/** Celluloid eyeshade. */
function eyeshade(K, F) {
  K.hangOn(I.head, () => {
    tress(
      K,
      loop(F, K.n(22, 13), (a) => 12 + 12 * Math.cos(a), 0.55, 0.85, 0.24),
      { mat: 'cloth', tint: DARK, weave: 1, gloss: 1, cols: 4, caps: [false, false], front: [0, 1, 0] },
    );
    const n = K.n(12, 7);
    const row = (u, drop) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = -1.05 + (2.1 * i) / n;
        const d = [Math.sin(a) * 0.92, 0.39, Math.cos(a) * 0.92];
        const r = F.reach(d) + 0.7;
        const k = u * Math.cos(a * 1.35) ** 0.6;
        return [d[0] * r + Math.sin(a) * k * 0.55, 3 + d[1] * r - k * 0.34 - drop, -1.2 + d[2] * r + k];
      });
    K.grid('enamel', [row(0, 0), row(2.6, 0), row(5.0, 0), row(5.2, 0.12), row(5.0, 0.24), row(0, 0.24)], {
      tint: 0x2f7a5a,
      gloss: 0.7,
      flip: false,
    });
  });
}
export function clerk(seed = 0) {
  const c = pick(CLERKS, seed);
  const who = pick([7, 6, 4, 10], seed);
  const shade = seed % 2 === 0;
  return hire(who, {
    extras: (K, F) => shade && eyeshade(K, F),
    paints: { '@shirt': 0xeee4cc, '@waistcoat': c[0], '@trousers': c[1], '@tie2': c[2] },
    build(K, rig, W, F, p) {
      const t = rig.t;
      const B = trunk(K, rig, W, { tint: '@shirt', ease: 0.004, from: 'belly', ...p.cut });
      const V = trunk(K, rig, W, {
        tint: '@waistcoat',
        ease: 0.014,
        from: 'hips',
        to: 'yoke',
        lip: [0.008, 0.006],
        seams: [0, ...SIDES],
        push: wrinkled,
        ...p.cut,
      });
      panel(K, W.trunk, V, { a: (v) => [-0.03 - v * 0.42, 0.03 + v * 0.42], t: [3.2, 6], tint: '@shirt', off: 0.003, cols: 4 });
      strap(
        K,
        W.trunk,
        V,
        [
          [0, 6],
          [0.01, 5.2],
          [0, 4.3],
          [0.01, 3.4],
        ],
        0.034,
        'cloth',
        '@tie2',
        { off: 0.007, thick: 0.004 },
      );
      hang(K, W.trunk, B, 0, 6.2, 0.014, () => K.box('cloth', { at: [0, -0.012, 0], size: [0.034, 0.03, 0.022], r: 0.008, tint: '@tie2' }));
      for (const q of [0.9, 1.7, 2.5, 3.2]) button(K, W.trunk, V, 0.05, q, 0.008, 'brass', null, { off: 0.004 });
      strap(
        K,
        W.trunk,
        V,
        [
          [0.06, 2.4],
          [0.35, 1.8],
          [0.62, 2.2],
        ],
        0.006,
        'brass',
        null,
        { off: 0.008, thick: 0.004, sub: 4, paint: (r) => (r % 2 ? 0.5 : 1) },
      );
      patch(K, W.trunk, V, 0.68, 2.1, 0.07, 0.04, 0.006, 'cloth', '@waistcoat', { off: 0.004 });
      trunk(K, rig, W, { tint: '@trousers', ease: 0.004, to: 'belly', cols: K.n(14, 9), sub: 1 });
      if (SKIRTS.includes(who)) {
        const y = rig.J.hips[1] + 0.02 * t;
        skirt(K, rig, W, {
          ...fit(V, y, -0.004),
          hem: 0.3 * t,
          wHem: 0.22 * t,
          fHem: 0.18 * t,
          kHem: 0.2 * t,
          tint: '@trousers',
          lining: '@trousers',
          fold: 0.012,
          n: 6,
          bell: 0.7,
        });
        legs(K, rig, W, { tint: 0x3c3532, ease: 0.003 });
      } else legs(K, rig, W, { tint: '@trousers', ease: 0.012 });
      boots(K, rig, W, { tint: 0x33241d, gloss: 0.55, size: 0.98 });
      sleeves(K, rig, W, { tint: '@shirt', ease: 0.014, puff: 0.6, cuff: { tint: '@shirt', h: 0.045, off: -0.002, flare: 1 } });
      armBand(K, rig, W, rig.L1 * 0.62, 0.022, 0.0715 * t, 'cloth', '@tie2');
      hands(K, rig, W, { fat: 0.95 });
      collar(K, rig, W, { tint: '@shirt', h: 0.036, r: 0.064, flare: 1.08, front: 0.18, lean: 0.14 });
    },
  });
}

// ---- rigger --------------------------------------------------------------------------------------------------------------------
const RIGGERS = [
  [0xb9793a, 0x4b4a46, 0xe4d8bc, 0x35574a],
  [0x5b6f68, 0x54452f, 0xd9a441, 0xb5502f],
  [0x8a4232, 0x3f4548, 0xd8c8a4, 0xd9a441],
  [0x6a6a52, 0x3b3633, 0xc9653f, 0x8fae9c],
];
/** Knitted cap with a turned-up edge. */
function beanie(K, F) {
  const rim = edge([
    [0, 23],
    [40, 20],
    [70, 8],
    [100, 0],
    [180, -10],
  ]);
  shell(K, F, {
    rim,
    mat: 'cloth',
    tint: '@cap',
    weave: 1,
    gloss: 1,
    tuck: -0.4,
    thick: (a, t) => 1.0 + 0.5 * (1 - t),
    locks: K.n(16, 9),
    lock: 0.16,
    jag: 0,
    dark: 0.4,
    rows: K.n(6, 4),
  });
  K.hangOn(I.head, () =>
    tress(
      K,
      loop(F, K.n(24, 14), (a) => rim(a) + 6, 1.35, 1.35, 0.62),
      { mat: 'cloth', tint: '@cap', weave: 1, gloss: 1, cols: 5, caps: [false, false], front: [0, 1, 0], paint: (a, i) => (i % 2 ? 0.7 : 0.95) },
    ),
  );
}
export function rigger(seed = 0) {
  const c = pick(RIGGERS, seed);
  return hire(pick([9, 8, 11, 3], seed), {
    hat: true,
    extras: beanie,
    paints: { '@jacket': c[0], '@trousers': c[1], '@web': c[2], '@cap': c[3], '@rope': 0xd6c08a },
    manner: { elbows: 0.26, bounce: 1.15 },
    build(K, rig, W, F, p) {
      const t = rig.t;
      const B = trunk(K, rig, W, { tint: '@jacket', ease: 0.026, from: 'hips', lip: [0.012, 0], seams: [0, ...SIDES], push: wrinkled, ...p.cut });
      trunk(K, rig, W, { tint: '@trousers', ease: 0.012, to: 'belly', cols: K.n(14, 9), sub: 1 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.022, tuck: 0.19 });
      boots(K, rig, W, { tint: 0x4a3426, shaft: 0.19, size: 1.05, fat: 1.08, r: 1.05, toe: 0x34261e });
      sleeves(K, rig, W, { tint: '@jacket', ease: 0.022, r: 1.04, cuff: { tint: DARK, h: 0.035, off: -0.004, flare: 1.1 } });
      hands(K, rig, W, { mat: 'leather', tint: 0x9a6b3c, fat: 1.14 });
      collar(K, rig, W, { tint: '@jacket', h: 0.055, r: 0.082, flare: 1.35, front: 0.35, lean: 0.25, lip: 0.009 });
      // harness: over the shoulders, round the middle, and a loop for each leg
      const o = { off: 0.008, thick: 0.006 };
      for (const s of [-1, 1])
        strap(
          K,
          W.trunk,
          B,
          [
            [s * 0.5, 0.2],
            [s * 0.42, 2.2],
            [s * 0.2, 4.1],
            [s * 0.62, 5.7],
            [s * 1.35, 6.9],
            [s * 2.4, 6.5],
            [Math.PI * s * 0.97, 4.2],
            [s * 2.6, 1.8],
          ],
          0.034,
          'cloth',
          '@web',
          o,
        );
      belt(K, W.trunk, B, 1.7, 0.05, 'cloth', '@web', { off: 0.012 });
      patch(K, W.trunk, B, 0, 1.7, 0.06, 0.055, 0.012, 'steel', null, { off: 0.012 });
      hang(K, W.trunk, B, 0, 4.1, 0.02, () => ring(K, 'steel', 0.024, 0.005, { seg: K.n(12, 8), tube: 4 }));
      K.both(() => {
        const y = rig.J.thighL[1] - 0.09 * t;
        const x = rig.J.thighL[0] + 0.004;
        K.hangOn(W.leg, () =>
          K.loft(
            'cloth',
            [0.02, -0.02].map((d, i) => ({ at: [x, y + d, -0.003], w: 0.106 * t, f: 0.114 * t, k: 0.121 * t, sub: 1, tip: i ? 0.05 : 0.05 })),
            { flat: true, tint: '@web', cols: K.n(12, 8), lip: [0.006, 0.006] },
          ),
        );
      });
      // clips on the belt
      for (const a of [1.15, 1.45, -1.2])
        hang(K, W.trunk, B, a, 1.25, 0.024, () => ring(K, a > 0 ? 'brass' : 'steel', 0.02, 0.0042, { rx: 0.65, seg: K.n(10, 7), tube: 4 }));
      patch(K, W.trunk, B, -1.5, 0.9, 0.09, 0.12, 0.04, 'leather', LEATHER, { off: 0.02 });
      // a coil of rope from the left shoulder to the right hip
      const n = K.n(22, 13);
      const coil = (d, k, r) => {
        const path = Array.from({ length: n + 1 }, (_, i) => {
          const a = -Math.PI + (TAU * i) / n;
          const q = B.point(a, 3.7 + 2.75 * Math.sin(a) + d, 0.022 + r + 0.05 * Math.max(0, Math.sin(a)) ** 3 + k);
          return [...q, r];
        });
        const paint = (a, i) => (i % 2 ? 0.75 : 1.02);
        tress(K, path, { weights: W.trunk, mat: 'cloth', tint: '@rope', weave: 1, gloss: 1, cols: K.n(5, 4), caps: [false, false], paint });
      };
      if (K.fine)
        for (const [d, k] of [
          [0.16, 0],
          [-0.16, 0.002],
          [0.0, 0.017],
        ])
          coil(d, k, 0.0125);
      else coil(0, 0, 0.022);
    },
  });
}

// ---- cook ------------------------------------------------------------------------------------------------------------------------
const COOKS = [
  [0xf0e8d4, 0x5a6b74, 0xc4573c],
  [0xe6dcc2, 0x4a4238, 0xd9a441],
  [0xf0e8d4, 0x6b3a34, 0x35574a],
];
/** A cap that rose in the oven. */
function toque(K, F) {
  const rim = edge([
    [0, 26],
    [50, 21],
    [90, 12],
    [180, 0],
  ]);
  const y = F.g.skullY + F.g.skull[1];
  shell(K, F, { rim, tint: '@hat', weave: 1, gloss: 1, tuck: -0.3, thick: () => 0.75, locks: K.n(14, 9), lock: 0, jag: 0, dark: 0, rows: K.n(4, 3) });
  K.hangOn(I.head, () =>
    tress(
      K,
      loop(F, K.n(22, 13), (a) => rim(a) + 7, 1.0, 1.7, 0.3),
      { tint: '@hat', weave: 1, gloss: 1, cols: 5, caps: [false, false], front: [0, 1, 0] },
    ),
  );
  const at = [0.8, y + 2.6, -2.2];
  const f = (x, yy, z) =>
    egg(x, yy, z, ...at, 10.4, 5.0, 10.6) - 0.55 * Math.abs(Math.sin(Math.atan2(x - at[0], z - at[2]) * 5.5)) * ease(at[1] + 5, at[1] - 3, yy);
  blob(K, {
    at,
    f,
    far: 14,
    tint: '@hat',
    weave: 1,
    gloss: 1,
    cols: K.n(24, 14),
    rows: K.n(9, 6),
    shade: (p) => 0.78 + 0.26 * Math.abs(Math.sin(Math.atan2(p[0] - at[0], p[2] - at[2]) * 5.5)),
  });
}
export function cook(seed = 0) {
  const c = pick(COOKS, seed);
  return hire(pick([3, 0, 8], seed), {
    hat: true,
    extras: toque,
    paints: { '@jacket': c[0], '@trousers': c[1], '@scarf': c[2], '@hat': 0xf4eddc, '@apron': 0xe2d6ba },
    build(K, rig, W, F, p) {
      const t = rig.t;
      const B = trunk(K, rig, W, { tint: '@jacket', ease: 0.018, from: 'hips', lip: [0.01, 0], push: wrinkled, ...p.cut });
      trunk(K, rig, W, { tint: '@trousers', ease: 0.006, to: 'belly', cols: K.n(14, 9), sub: 1 });
      panel(K, W.trunk, B, { a: () => [-0.5, 0.42], t: [2.6, 6.0], tint: '@jacket', off: 0.007 });
      for (const a of [-0.38, 0.3]) for (const q of [3.2, 4.1, 5.0]) button(K, W.trunk, B, a, q, 0.0105, 'cloth', '@scarf', { off: 0.009 });
      const y = rig.J.spine[1] + 0.04 * t;
      apron(K, rig, W, {
        ...fit(B, y, 0.012),
        hem: 0.3 * t,
        wHem: 0.235 * t,
        fHem: 0.21 * t,
        kHem: 0.2 * t,
        tint: '@apron',
        wide: 1.5,
        fold: 0.014,
        n: 6,
      });
      belt(K, W.trunk, B, B.tAt(y), 0.035, 'cloth', '@apron', { off: 0.016 });
      strap(
        K,
        W.trunk,
        B,
        [
          [-0.9, 1.9],
          [-0.92, 1.2],
          [-0.9, 0.3],
        ],
        0.1,
        'cloth',
        '@scarf',
        { off: 0.03, thick: 0.006, paint: (r) => (r % 3 === 1 ? 0.7 : 1) },
      );
      legs(K, rig, W, { tint: '@trousers', ease: 0.017, bag: 0.3 });
      boots(K, rig, W, { tint: 0x2f2622, sole: 0xb98a58, fat: 1.12, heel: 0.022 });
      rolled(K, rig, W, '@jacket', '@jacket', 1.08);
      hands(K, rig, W, { fat: 1.12 });
      neckRoll(K, rig, W, { tint: '@scarf', r: 0.07, fat: 0.02, sag: 0.035, lump: 0.15, cols: K.n(14, 9) });
      hang(K, W.trunk, B, 0.05, 6.3, 0.02, () =>
        [-1, 1].forEach((s) =>
          tress(
            K,
            [
              [0, 0, 0, 0.012],
              [s * 0.02, -0.03, 0.006, 0.016, 0.008],
              [s * 0.032, -0.07, 0.002, 0.012, 0.005],
            ],
            { tint: '@scarf', weave: 1, gloss: 1 },
          ),
        ),
      );
      // the ladle
      hang(K, W.trunk, B, 1.25, 1.7, 0.03, () => {
        tress(
          K,
          [
            [0, 0.06, 0, 0.005],
            [0, -0.2, 0.01, 0.005],
          ],
          { mat: 'brass', tint: null, cols: 5 },
        );
        K.sphere('brass', { at: [0, -0.235, 0.012], r: 0.034, sy: 0.75, seg: K.n(10, 7), rings: 5 });
      });
    },
  });
}

// ---- pilot ---------------------------------------------------------------------------------------------------------------------------
const PILOTS = [
  [0x6f8d7f, 0xe9dcbf, 0x5b3b28],
  [0x9a4a38, 0xd9c08a, 0x3f2d24],
  [0x56636e, 0xd9694b, 0x6b4228],
  [0xb58a3e, 0xe9dcbf, 0x4a3426],
];
function flyingHelmet(K, F) {
  const rim = edge([
    [0, 21],
    [28, 18],
    [44, 4],
    [58, -24],
    [76, -45],
    [110, -54],
    [180, -56],
  ]);
  shell(K, F, {
    rim,
    mat: 'leather',
    tint: '@hide',
    weave: 0,
    gloss: 0.9,
    tuck: -0.2,
    thick: () => 0.65,
    locks: K.n(12, 8),
    lock: 0.05,
    jag: 0,
    dark: 0.35,
    rows: K.n(8, 5),
  });
  const e = F.g.ear;
  K.hangOn(I.head, () => {
    K.both(() => {
      const d = [1, (e.y - 3) / 8, (e.z + 1.2) / 8];
      const l = Math.hypot(...d);
      const r = F.reach(d.map((v) => v / l)) + 0.9;
      K.frameAt(facing([(d[0] / l) * r, 3 + (d[1] / l) * r, -1.2 + (d[2] / l) * r], [1, 0.02, 0]), () => {
        turned(
          K,
          'leather',
          [
            [3.0, -0.6],
            [3.1, 0.3],
            [2.6, 0.9],
          ],
          { tint: '@hide', gloss: 0.9 },
        );
        turned(
          K,
          'brass',
          [
            [1.2, 0.8],
            [1.2, 1.15],
            [0.8, 1.3],
          ],
          { seg: K.n(8, 6) },
        );
      });
    });
    // seam over the crown
    tress(K, Array.from({ length: K.n(9, 6) }, (_, i, n = K.n(9, 6)) => {
      const a = 0.42 + (2.7 * i) / (n - 1);
      const d = [0, Math.sin(a), Math.cos(a)];
      const r = F.reach(d) + 0.68;
      return [0, 3 + d[1] * r, -1.2 + d[2] * r, 0.42, 0.16];
    }), { mat: 'leather', tint: '@hide', gloss: 0.8, cols: 4, front: [0, 1, 0.01] }); // prettier-ignore
  });
  goggles(K, F, { y: 7.8, z: F.front(2, 7.4) + 1.9, tilt: 0.42, reach: 1.5 });
}
export function pilot(seed = 0) {
  const c = pick(PILOTS, seed);
  return hire(pick([4, 7, 8, 2], seed), {
    hat: true,
    extras: flyingHelmet,
    paints: { '@suit': c[0], '@scarf': c[1], '@hide': c[2] },
    manner: { hip: 0.4 },
    build(K, rig, W, F, p) {
      const t = rig.t;
      const B = trunk(K, rig, W, { tint: '@suit', ease: 0.022, seams: [0, 1.2, -1.2], push: wrinkled, ...p.cut });
      legs(K, rig, W, { tint: '@suit', ease: 0.024, tuck: 0.2 });
      boots(K, rig, W, { tint: '@hide', shaft: 0.2, r: 1.08, fat: 1.05, turn: 0xe6dac0, turnMat: 'felt' });
      sleeves(K, rig, W, { tint: '@suit', ease: 0.019 });
      hands(K, rig, W, { mat: 'leather', tint: '@hide', fat: 1.1 });
      K.both(() =>
        K.hangOn(W.arm, () =>
          K.loft(
            'leather',
            [0.68, 0.98].map((u, i) => ({ at: onArm(rig, rig.L1 + rig.L2 * u), w: [0.062, 0.042][i] * t, f: [0.066, 0.045][i] * t, sub: 1 })),
            { tint: '@hide', lip: [0.008, 0.003], cols: K.n(10, 7) },
          ),
        ),
      );
      belt(K, W.trunk, B, 3, 0.045, 'leather', LEATHER, { off: 0.008 });
      patch(K, W.trunk, B, 0, 3, 0.055, 0.05, 0.01, 'brass', null, { off: 0.008 });
      patch(K, W.trunk, B, 0.6, 4.8, 0.095, 0.1, 0.012, 'cloth', '@suit');
      patch(K, W.trunk, B, -0.6, 4.9, 0.08, 0.05, 0.006, 'cloth', '@scarf');
      neckRoll(K, rig, W, { tint: '@scarf', r: 0.08, fat: 0.032, sag: 0.03, lump: 0.2, y: 0.012 });
      hang(K, W.trunk, B, 0.62, 6.5, 0.04, () =>
        tress(
          K,
          [
            [0, 0.02, 0, 0.03, 0.014],
            [0.01, -0.09, 0.0, 0.046, 0.009],
            [-0.004, -0.2, -0.004, 0.05, 0.008],
            [0.01, -0.24, 0, 0.044, 0.007],
          ],
          { tint: '@scarf', weave: 1, gloss: 1, front: [0, 0, 1] },
        ),
      );
      K.both(() =>
        K.pin(W.leg, [rig.J.thighL[0] + 0.08 * t, rig.J.thighL[1] - 0.2 * t, 0.05], () =>
          K.frameAt(facing([rig.J.thighL[0] + 0.05 * t, rig.J.thighL[1] - 0.17 * t, 0.092 * t], [0.45, 0, 0.9]), () =>
            K.box('cloth', { at: [0, -0.07, 0.002], size: [0.12, 0.14, 0.02], r: 0.006, tint: '@suit', shade: 0.9 }),
          ),
        ),
      );
    },
  });
}

// ---- medic ------------------------------------------------------------------------------------------------------------------------------
const MEDICS = [
  [0xe9e2d0, 0xd9a441, 0x5a6b66],
  [0xdfe3d2, 0xd9694b, 0x4a4b52],
  [0xe9e2d0, 0x35574a, 0x6b5a48],
  [0xe6d8bd, 0x8a3a2b, 0x474a4c],
];
function pillbox(K, F) {
  const y = F.g.skullY + F.g.skull[1];
  const m = facing([0.7, y - 1.4, -2.6], [0.1, 1, -0.16], [0, 0, -1]);
  K.hangOn(I.head, () =>
    K.frameAt(m, () => {
      const s = K.n(20, 12);
      turned(
        K,
        'cloth',
        [
          [7.0, -1.2],
          [7.2, 0.2],
          [7.1, 1.4],
        ],
        { seg: s, tint: '@trim', cap: false },
      );
      turned(
        K,
        'cloth',
        [
          [7.05, 1.35],
          [7.0, 3.3],
          [6.7, 3.8],
        ],
        { seg: s, tint: '@tunic', dome: 0.3 },
      );
    }),
  );
}
export function medic(seed = 0) {
  const c = pick(MEDICS, seed);
  return hire(pick([4, 10, 1, 6], seed), {
    extras: pillbox,
    paints: { '@tunic': c[0], '@trim': c[1], '@trousers': c[2], '@hide': 0x8a5a36 },
    build(K, rig, W, F, p) {
      const t = rig.t;
      const B = trunk(K, rig, W, { tint: '@tunic', ease: 0.016, from: 'belly', seams: SIDES, ...p.cut });
      trunk(K, rig, W, { tint: '@trousers', ease: 0, to: 'hips', cols: K.n(12, 8), sub: 1 });
      const y = rig.J.spine[1] + 0.045 * t;
      skirt(K, rig, W, {
        ...fit(B, y, 0.005),
        hem: 0.55 * t,
        wHem: 0.245 * t,
        fHem: 0.215 * t,
        kHem: 0.22 * t,
        tint: '@tunic',
        lining: '@tunic',
        gap: 0.05,
        fold: 0.012,
        n: 6,
        bell: 0.6,
      });
      belt(K, W.trunk, B, B.tAt(y), 0.045, 'cloth', '@trim', { off: 0.012 });
      // buttoned down one side
      panel(K, W.trunk, B, { a: () => [-0.62, 0.35], t: [B.tAt(y), 6.2], tint: '@tunic', off: 0.007, rows: K.n(5, 3) });
      for (const q of [2.4, 3.3, 4.2, 5.1, 5.9]) button(K, W.trunk, B, -0.52, q, 0.0095, 'brass', null, { off: 0.009 });
      collar(K, rig, W, { tint: '@trim', h: 0.036, r: 0.068, flare: 1.05, lean: 0.12 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.012 });
      boots(K, rig, W, { tint: 0xd9ccb0, sole: 0x6b4a34, gloss: 1.2 });
      sleeves(K, rig, W, { tint: '@tunic', ease: 0.014, cuff: { tint: '@trim', h: 0.04, off: 0.005 } });
      armBand(K, rig, W, rig.L1 * 0.6, 0.075, 0.071 * t, 'cloth', '@trim', 1);
      hands(K, rig, W, { fat: 0.96 });
      // listening tubes: the one instrument on board nobody has to tune
      const tube = (pts) =>
        tress(
          K,
          pts.map(([a, q]) => [...B.point(a, q, 0.016), 0.005]),
          { weights: W.trunk, mat: 'rubber', tint: DARK, gloss: 0.6, cols: K.n(5, 4), sub: K.fine ? 2 : 1, front: [0, 0, 1] },
        );
      tube([
        [-1.0, 6.9],
        [-0.55, 5.9],
        [-0.25, 4.7],
        [0.12, 4.3],
      ]);
      tube([
        [1.0, 6.9],
        [0.6, 5.9],
        [0.3, 4.8],
        [0.12, 4.3],
        [0.2, 3.6],
        [0.35, 3.1],
      ]);
      hang(K, W.trunk, B, 0.36, 3.0, 0.012, () =>
        turned(
          K,
          'brass',
          [
            [0.012, 0],
            [0.026, 0.006],
            [0.026, 0.014],
            [0.018, 0.018],
          ],
          { capMat: 'enamel', capTint: 0xeee4cc },
        ),
      );
      // satchel
      strap(
        K,
        W.trunk,
        B,
        [
          [0.95, 6.3],
          [0.5, 5.2],
          [0, 3.9],
          [-0.6, 2.6],
          [-1.3, 1.6],
        ],
        0.032,
        'leather',
        '@hide',
        { off: 0.014 },
      );
      strap(
        K,
        W.trunk,
        B,
        [
          [0.95, 6.3],
          [1.6, 6.6],
          [2.4, 5.4],
          [3.0, 3.8],
          [-2.6, 2.4],
          [-1.9, 1.7],
          [-1.3, 1.6],
        ],
        0.032,
        'leather',
        '@hide',
        { off: 0.012 },
      );
      hang(K, W.trunk, B, -1.45, 0.75, 0.05, () => {
        K.box('leather', { at: [0, -0.13, 0], size: [0.19, 0.17, 0.075], r: 0.014, tint: '@hide' });
        K.box('leather', { at: [0, -0.03, 0.008], size: [0.196, 0.085, 0.078], r: 0.014, tint: '@hide', shade: 0.85 });
        turned(
          K,
          'enamel',
          [
            [0.026, 0.046],
            [0.026, 0.051],
            [0.022, 0.053],
          ],
          { tint: 0xf0e8d4 },
        );
        K.box('enamel', { at: [0, -0.012, 0.052], size: [0.007, 0.028, 0.004], r: 0.001, tint: '@trim' });
        K.box('brass', { at: [0, -0.052, 0.047], size: [0.02, 0.022, 0.006], r: 0.002 });
      });
    },
  });
}

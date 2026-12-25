// The Vergers. Lacquered helmets with a crest of organ pipes, oxide greatcoats, and underneath somebody whose shift ends at six.
import { I } from '../body/rig.js';
import { TAU } from '../../core/util.js';
import { ease, hump } from './shape.js';
import { sideOf } from './head.js';
import { edge, shell, tress } from './hair.js';
import { person } from './faces.js';
import { cape, collar, defenders, facing, hang, panel, turned } from './gear.js';
import { belt, boots, button, fit, folds, hands, legs, onArm, patch, skirt, sleeves, strap, trunk } from './parts.js';

const LEATHER = 0x2b221d;
const HIDE = 0x5e3d29;
const COAT = 0x9a4433;

// ---- the helmet (centimetres, on the hat bone so that it can come off) ------------------------------------------------------
/** An organ pipe: foot, mouth and body, standing on the frame's origin along y. */
function pipe(K, x, y, z, r, h, lean = 0) {
  const n = K.n(9, 6);
  const at = (q) => [x + lean * q * 0.09, y + q, z - q * 0.05];
  const keys = [
    [0, 0.45],
    [1.7, 0.95],
    [2.0, 1],
    [2.3, 0.86],
    [3.1, 0.86],
    [3.35, 1],
    [h, 1],
    [h + 0.02, 1.13],
    [h + 0.5, 1.13],
  ].map(([q, k]) => [...at(q), r * k]);
  tress(K, K.fine ? keys : keys.filter((_, i) => i !== 1 && i !== 3 && i !== 6), {
    mat: 'brass',
    tint: null,
    gloss: 1,
    cols: n,
    front: [0, 0, 1],
    caps: [false, false],
    paint: (a, t) => (K.fine && t > 2.6 && t < 4.4 && Math.abs(a) < 1 ? 0.12 : 1), // the mouth
  });
  // dark inside
  const top = at(h + 0.3);
  K.cap(
    'iron',
    Array.from({ length: n + 1 }, (_, i) => [top[0] + Math.sin((-TAU * i) / n) * r, top[1], top[2] + Math.cos((-TAU * i) / n) * r]),
    [0, 1, 0],
    { tint: 0x0b0908, end: 1 },
  );
}
/** o: { pipes: [[x, radius, height], …], tint, band, plume } */
function helmet(K, F, o = {}) {
  const rim = edge([
    [0, 17],
    [30, 15],
    [48, 3],
    [62, -10],
    [100, -12],
    [128, -30],
    [180, -40],
  ]);
  const flare = (a, t) => ease(0.72, 1, t) * (1.5 * hump(Math.abs(a), 0, 1.0) + 2.4 * ease(1.7, 2.9, Math.abs(a)));
  const comb = (p) => 0.95 * hump(p[0], 0, 1.25) * ease(-0.5, 3, p[1] - 4);
  K.hangOn(I.hat, () => {
    const go = {
      bone: I.hat,
      rim,
      locks: K.n(20, 12),
      lock: 0,
      jag: 0,
      dark: 0,
      rows: K.n(9, 6),
      mat: 'enamel',
      tint: '@helmet',
      gloss: 0.55,
      weave: 0,
      tuck: -0.75,
    };
    shell(K, F, {
      ...go,
      thick: (a, t) => 1.35 + flare(a, t),
      shape: (p) => {
        p[1] += comb(p) + 0.6 * hump(Math.hypot(p[0], p[2] + 1), 0, 6);
        return p;
      },
    });
    // brass edge
    const n = K.n(26, 15);
    const e = Array.from({ length: n + 1 }, (_, i) => {
      const a = -Math.PI + (TAU * i) / n;
      const el = (rim(a) * Math.PI) / 180;
      return { a, el };
    });
    const pts = e.map(({ a, el }) => {
      const d = [Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)];
      const r = F.reach(d) + 1.42 + flare(a, 1);
      return [d[0] * r, 3 + d[1] * r, -1.2 + d[2] * r, 0.42, 0.26];
    });
    tress(K, pts, { mat: 'brass', tint: null, gloss: 1, cols: 5, caps: [false, false], front: [0, 1, 0] });
    // the crest: a little front of organ pipes on a block
    const y = F.g.skullY + F.g.skull[1] + 1.2;
    K.box('brass', { at: [0, y + 0.1, 3.4], size: [Math.max(...o.pipes.map((p) => Math.abs(p[0]) + p[1])) * 2 + 0.6, 1.4, 2.6], r: 0.4 });
    for (const [x, r, h] of o.pipes) pipe(K, x, y + 0.3, 3.4 - Math.abs(x) * 0.12, r, h, x);
  });
  defenders(K, F, { bone: I.hat, out: 1.15, s: 1.28, tint: '@cups', band: false });
  // chin strap
  K.hangOn(I.hat, () =>
    K.both(() => {
      const x = sideOf(F, -4, 1.5);
      tress(
        K,
        [
          [x + 0.7, -2.6, 0.6, 0.12, 0.6],
          [sideOf(F, -8, 2.6) + 0.35, -8, 2.6, 0.12, 0.6],
          [2.9, F.cy - 1.7, 4.6, 0.55, 0.12],
          [0, F.cy - 2.4, 5.0, 0.55, 0.12],
        ],
        { mat: 'leather', tint: LEATHER, cols: 4, sub: K.fine ? 2 : 1, front: [0, 0, 1], caps: [false, false] },
      );
    }),
  );
}

// ---- the coat --------------------------------------------------------------------------------------------------------------
function greatcoat(K, rig, W, o = {}) {
  const t = rig.t;
  const B = trunk(K, rig, W, {
    tint: '@coat',
    ease: 0.02,
    chest: 0.02,
    from: 'belly',
    wide: 1.06,
    seams: [1.35, -1.35, Math.PI],
    seamW: 0.045,
    push: (a, q) => folds(a, 5, 1) * 0.003 * hump(q, 1, 2),
    ...o.trunk,
  });
  trunk(K, rig, W, { tint: '@trousers', ease: 0, to: 'hips', sub: 1, cols: K.n(12, 8) });
  const y = rig.J.spine[1] + 0.045 * t;
  skirt(K, rig, W, {
    ...fit(B, y, 0.007),
    hem: (o.hem ?? 0.27) * t,
    wHem: 0.285 * t,
    fHem: 0.235 * t,
    kHem: 0.265 * t,
    tint: '@coat',
    lining: '@lining',
    gap: 0.1,
    fold: 0.022,
    n: 7,
    bell: 0.7,
    ...o.skirt,
  });
  // lapped front with two rows of buttons
  panel(K, W.trunk, B, { a: () => [-0.46, 0.5], t: [B.tAt(y), 5.5], tint: '@coat', off: 0.008, rows: K.n(5, 3) });
  for (const a of [-0.34, 0.38])
    for (const q of K.fine ? [2.3, 3.2, 4.1, 5.0] : [2.6, 3.7, 4.8])
      button(K, W.trunk, B, a * (1 + (q - 3) * 0.05), q, 0.0135, 'brass', null, { off: 0.009, dome: 0.004 });
  belt(K, W.trunk, B, B.tAt(y) + 0.05, 0.058, 'leather', LEATHER, { off: 0.014, gloss: 0.7 });
  patch(K, W.trunk, B, 0.02, B.tAt(y) + 0.05, 0.075, 0.062, 0.012, 'brass', null, { off: 0.014, r: 0.004 });
  return { B, y };
}
/** Brass crescent on the chest with a wide standing collar behind it. */
function gorget(K, rig, W, h = 0.075) {
  const { J, t } = rig;
  collar(K, rig, W, { tint: '@coat', h, r: 0.086, flare: 1.24, front: 0.42, lean: 0.12, lip: 0.006 });
  const nc = K.n(12, 7);
  const P = [];
  for (const [v, off] of [
    [0, 0.002],
    [0.14, 0.014],
    [0.5, 0.017],
    [0.88, 0.014],
    [1, 0.0],
  ])
    P.push(
      Array.from({ length: nc + 1 }, (_, i) => {
        const u = (i / nc) * 2 - 1;
        const a = u * 1.15;
        const drop = 0.008 + v * (0.086 * (1 - Math.abs(u) ** 2.4) + 0.006);
        const r = 0.098 + v * 0.032 * (1 - u * u);
        return [Math.sin(a) * r * t * 1.08, J.neck[1] - (drop + 0.006) * t, -0.018 + Math.cos(a) * r * t + off];
      }),
    );
  K.hangOn(W.trunk, () => K.grid('brass', P, { flip: true, paint: (r) => (r === 2 ? 0.9 : 1) }));
}
/** Little brass roofs over the shoulders. */
const boards = (K, rig, W, k = 1) =>
  K.both(() =>
    K.hangOn(W.arm, () => {
      const n = K.n(9, 6);
      const row = (s, w, up) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = -1.15 + (2.3 * i) / n;
          const p = onArm(rig, s * k, (0.062 + up) * k * Math.cos(a * 0.9));
          p[2] += Math.sin(a) * w * k;
          return p;
        });
      K.grid(
        'brass',
        [row(-0.045, 0.045, -0.012), row(-0.045, 0.047, 0.006), row(0.015, 0.066, 0.013), row(0.062, 0.071, 0.012), row(0.066, 0.071, -0.004)],
        { paint: (r, i) => (i % 2 ? 0.8 : 1) },
      );
    }),
  );
const paints = (p, more) => ({
  ...p.paints,
  '@coat': COAT,
  '@lining': 0x2f3b45,
  '@trousers': 0x2d2a29,
  '@helmet': 0x1b1613,
  '@cups': 0x7a2a1f,
  ...more,
});

/** Three small pipes, middle one tallest. */
const CREST = [
  [-2.1, 0.92, 6.2],
  [0, 1.0, 8.4],
  [2.1, 0.92, 6.2],
];
const TALL = [
  [-4.0, 0.8, 6.0],
  [-2.1, 0.92, 9.6],
  [0, 1.02, 13.2],
  [2.1, 0.92, 9.6],
  [4.0, 0.8, 6.0],
];

const RANKS = [7, 0, 5, 9, 10, 3]; // which of the twelve took the job
export function verger(seed = 0) {
  const p = person(RANKS[seed % RANKS.length], { hat: true });
  return {
    ...p,
    rig: { ...p.rig, tall: Math.max(0.98, p.rig.tall), shoulder: Math.max(1.06, p.rig.shoulder), head: 1.17, neck: 0.8 },
    style: { ...p.style, tired: 0.7, extras: (K, F) => helmet(K, F, { pipes: CREST }) },
    paints: paints(p),
    bulk: 1.12,
    step: 'step_boot',
    manner: { ...p.manner, stoop: 0.05, sway: 1.0, width: 1.0, elbows: 0.24, bounce: 0.8, heavy: 1, hip: undefined, clasp: undefined, tilt: 0.03 },
    thrift: 0.6, // they come by the dozen
    build(K, rig, W) {
      const { B } = greatcoat(K, rig, W);
      // cross belt and a pouch
      strap(
        K,
        W.trunk,
        B,
        [
          [-0.95, 5.9],
          [-0.55, 4.9],
          [-0.05, 3.7],
          [0.55, 2.4],
          [1.2, 1.5],
        ],
        0.034,
        'leather',
        LEATHER,
        { off: 0.018 },
      );
      strap(
        K,
        W.trunk,
        B,
        [
          [-0.95, 5.9],
          [-1.5, 6.4],
          [-2.2, 5.6],
          [-2.8, 4.0],
          [2.9, 2.6],
          [2.1, 1.7],
          [1.2, 1.5],
        ],
        0.034,
        'leather',
        LEATHER,
        { off: 0.016 },
      );
      patch(K, W.trunk, B, 1.3, 1.05, 0.1, 0.085, 0.05, 'leather', HIDE, { off: 0.02 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.01 });
      boots(K, rig, W, { tint: 0x1d1917, shaft: 0.26, gloss: 0.5, fat: 1.1, size: 1.05, heel: 0.022, r: 1.06 });
      sleeves(K, rig, W, { tint: '@coat', ease: 0.018, r: 1.06, cuff: { tint: '@lining', h: 0.095, off: 0.009, flare: 1.14 } });
      hands(K, rig, W, { mat: 'leather', tint: 0x2a2421, fat: 1.12, gloss: 0.9 });
      boards(K, rig, W);
      gorget(K, rig, W);
    },
  };
}

const SERGEANTS = [3, 4, 11];
export function officer(seed = 0) {
  const p = person(SERGEANTS[seed % SERGEANTS.length], { hat: true });
  return {
    ...p,
    rig: { ...p.rig, tall: Math.max(1.02, p.rig.tall), shoulder: 1.08, head: 1.15, neck: 0.95 },
    style: { ...p.style, extras: (K, F) => helmet(K, F, { pipes: TALL }) },
    paints: paints(p, { '@coat': 0x6d2a22, '@lining': 0xb98a3c, '@cape': 0x26313b, '@capeLining': 0xb98a3c }),
    bulk: 1.1,
    step: 'step_boot',
    manner: { ...p.manner, stoop: -0.02, sway: 0.7, elbows: 0.2, bounce: 0.7, behind: true, hip: undefined, fold: undefined, clasp: undefined },
    tail: { drag: 3 },
    thrift: 0.6,
    build(K, rig, W) {
      const t = rig.t;
      const { B } = greatcoat(K, rig, W, { hem: 0.3 });
      // sash across the chest, end hanging at the hip
      strap(
        K,
        W.trunk,
        B,
        [
          [1.0, 6.0],
          [0.6, 5.0],
          [0.1, 3.9],
          [-0.5, 2.5],
          [-1.15, 1.5],
        ],
        0.062,
        'cloth',
        0xd2a046,
        { off: 0.018, thick: 0.004 },
      );
      hang(K, W.trunk, B, -1.2, 1.4, 0.03, () =>
        tress(
          K,
          [
            [0, 0.02, 0, 0.032, 0.012],
            [0.004, -0.1, 0.012, 0.036, 0.008],
            [-0.01, -0.21, 0.02, 0.044, 0.007],
            [-0.01, -0.235, 0.02, 0.05, 0.012],
          ],
          { mat: 'cloth', tint: 0xd2a046, weave: 1, gloss: 1, front: [0, 0, 1] },
        ),
      );
      legs(K, rig, W, { tint: '@trousers', ease: 0.008 });
      boots(K, rig, W, { tint: 0x1d1917, shaft: 0.3, gloss: 0.42, heel: 0.026, size: 1.02 });
      sleeves(K, rig, W, { tint: '@coat', ease: 0.014, cuff: { tint: '@lining', h: 0.1, off: 0.008, flare: 1.16 } });
      hands(K, rig, W, { mat: 'leather', tint: 0xe6dac0, fat: 1.06, gloss: 1 });
      boards(K, rig, W, 1.1);
      gorget(K, rig, W, 0.085);
      cape(K, rig, W, {
        arc: [0.5, 3.05],
        hem: rig.J.hips[1] - 0.12 * t,
        over: 0.205,
        tint: '@cape',
        lining: '@capeLining',
        fold: 0.03,
        n: 6,
        flare: 0.06,
      });
      for (const [a, q] of [
        [0.72, 6.1],
        [-0.72, 6.1],
      ])
        button(K, W.trunk, B, a, q, 0.018, 'brass', null, { off: 0.022 });
      strap(
        K,
        W.trunk,
        B,
        [
          [0.72, 6.1],
          [0.1, 5.5],
          [-0.72, 6.1],
        ],
        0.013,
        'brass',
        null,
        { off: 0.026, thick: 0.007, sub: 4, paint: (r) => (r % 2 ? 0.5 : 1) },
      );
    },
  };
}

// ---- the timpanist: two kettle drums and the back to carry them ------------------------------------------------------------
/** Middle of a drum in sculpting space (left one), its axis, its radius. */
const drum = (rig) => {
  const { J, t } = rig;
  return { at: [0.3 * t, J.neck[1] + 0.05 * t, -0.3 * t], n: [0.3, 0.92, -0.05], r: 0.222 * t };
};
export function timpanist(seed = 0) {
  const p = person([5, 3][seed % 2], { hat: true });
  const rigO = { ...p.rig, tall: 1.12, leg: 0.95, arm: 1.06, shoulder: 1.42, hip: 1.22, chest: 1.04, hand: 1.5, head: 1.16, neck: 0.4 };
  return {
    ...p,
    rig: rigO,
    style: { ...p.style, extras: (K, F) => helmet(K, F, { pipes: CREST }) },
    paints: paints(p, { '@coat': 0x7d3427, '@apron': 0x4a3123 }),
    bulk: 1.45,
    limbs: 1.35,
    step: ['step_boot', 1.5, 0.78],
    solid: true,
    cloth: { stiff: 1.4 },
    manner: { stoop: 0.2, sway: 1.9, width: 1.5, toes: 0.3, elbows: 0.5, bounce: 1.2, heavy: 1.6, tempo: 0.8 },
    spots: drumSpots,
    thrift: 0.6,
    build(K, rig, W, F) {
      const t = rig.t;
      const { B } = greatcoat(K, rig, W, {
        hem: 0.36,
        trunk: { chest: 0.075, belly: 0.05, deep: 1.32, wide: 1.2, waist: 1.04 },
        skirt: { gap: 0.32 },
      });
      legs(K, rig, W, { tint: '@trousers', ease: 0.02, r: 1.32 });
      boots(K, rig, W, { tint: 0x1d1917, shaft: 0.22, gloss: 0.6, fat: 1.25, size: 1.22, heel: 0.03, r: 1.4, toe: 0x3a3029 });
      sleeves(K, rig, W, { tint: '@coat', ease: 0.02, r: 1.5, to: -0.02, roll: true, rollTint: '@lining' });
      sleeves(K, rig, W, { mat: 'skin', tint: '@skin', r: 1.55, from: rig.L1 - 0.1, wrinkle: 0, lip: 0.001 });
      // leather bracers
      K.both(() =>
        K.hangOn(W.arm, () =>
          K.loft(
            'leather',
            [0.42, 0.62, 0.9].map((u, i) => ({
              at: onArm(rig, rig.L1 + rig.L2 * u),
              w: [0.073, 0.069, 0.058][i] * t,
              f: [0.077, 0.072, 0.061][i] * t,
              sub: 1,
            })),
            { tint: HIDE, lip: [0.007, 0.007], cols: K.n(10, 7) },
          ),
        ),
      );
      hands(K, rig, W, { fat: 1.25 });
      gorget(K, rig, W, 0.05);
      // harness: two broad straps and the frame behind
      for (const s of [-1, 1])
        strap(
          K,
          W.trunk,
          B,
          [
            [s * 0.5, 1.4],
            [s * 0.55, 3.2],
            [s * 0.72, 5.2],
            [s * 1.35, 6.75],
            [s * 2.3, 6.4],
            [s * 2.6, 4.6],
          ],
          0.066,
          'leather',
          HIDE,
          { off: 0.016, thick: 0.01 },
        );
      strap(
        K,
        W.trunk,
        B,
        [
          [-0.62, 4.2],
          [0, 4.0],
          [0.62, 4.2],
        ],
        0.045,
        'leather',
        HIDE,
        { off: 0.026, thick: 0.008 },
      );
      patch(K, W.trunk, B, 0, 4.0, 0.07, 0.07, 0.014, 'brass', null, { off: 0.03, r: 0.02 });
      K.hangOn(I.chest, () => drums(K, rig));
    },
  };
}
function drums(K, rig) {
  const { J, t } = rig;
  const { at, n, r } = drum(rig);
  // cradle
  K.both(() => {
    tress(
      K,
      [
        [0.09 * t, J.chest[1] - 0.05 * t, -0.17 * t, 0.017],
        [0.12 * t, J.chest[1] + 0.16 * t, -0.215 * t, 0.017],
        [at[0] * 0.72, at[1] - r * 0.95, at[2], 0.019],
      ],
      { mat: 'iron', tint: 0x26221f, cols: K.n(7, 5), sub: 2 },
    );
    tress(
      K,
      [
        [0.0, J.chest[1] + 0.12 * t, -0.21 * t, 0.014],
        [0.16 * t, J.chest[1] + 0.1 * t, -0.23 * t, 0.014],
        [at[0] * 1.0, at[1] - r * 0.9, at[2] - 0.02, 0.016],
      ],
      { mat: 'iron', tint: 0x26221f, cols: K.n(6, 4), sub: 2 },
    );
  });
  K.box('leather', { at: [0, J.chest[1] + 0.06 * t, -0.185 * t], size: [0.24 * t, 0.24 * t, 0.05 * t], r: 0.018, tint: 0x5e3d29 });
  K.both(() =>
    K.frameAt(facing(at, n), () => {
      const seg = K.n(20, 12);
      const bowl = [
        [0.16, -0.86],
        [0.42, -0.78],
        [0.7, -0.57],
        [0.9, -0.28],
        [0.985, 0.02],
        [1.0, 0.16],
      ].map(([k, z]) => [k * r, z * r]);
      turned(K, 'steel', bowl, { seg, tint: 0xc97a4c, gloss: 1.05, cap: false, back: true });
      // counter hoop, skin, and a dark striker's ring
      turned(
        K,
        'iron',
        [
          [r * 1.0, r * 0.12],
          [r * 1.075, r * 0.13],
          [r * 1.085, r * 0.24],
          [r * 1.0, r * 0.255],
        ],
        { seg, tint: 0x2a2521, cap: false },
      );
      turned(
        K,
        'enamel',
        [
          [r * 1.0, r * 0.225],
          [r * 0.55, r * 0.235],
          [r * 0.2, r * 0.24],
        ],
        { seg, tint: 0xe9dcbf, gloss: 1.3, dome: 0.004, capTint: 0xb9a57f },
      );
      const m = K.n(6, 4);
      for (let i = 0; i < m; i++) {
        const a = (TAU * i) / m;
        const x = Math.sin(a) * r * 1.1;
        const y = Math.cos(a) * r * 1.1;
        tress(
          K,
          [
            [x, y, r * 0.34, 0.013],
            [x, y, r * 0.05, 0.011],
            [x * 0.93, y * 0.93, -r * 0.22, 0.009],
          ],
          { mat: 'brass', tint: null, cols: K.n(6, 4) },
        );
      }
    }),
  );
}
/** Where a timpanist's shells come out, in the finished model's space, and the box round the drums. */
export function drumSpots(rig) {
  const { at, r } = drum(rig);
  const top = at[1] + r * 0.32;
  return {
    barrels: [1, -1].map((s) => ({ bone: I.chest, at: [s * at[0], top, -at[2]] })), // right one first
    box: { bone: I.chest, at: [0, at[1] - r * 0.2, -at[2]], h: [at[0] + r * 1.05, r * 0.72, r * 1.05] },
  };
}

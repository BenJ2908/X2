// The people of the Choir and those who leave it: Captain Stroud, Precentor Ambry, Cantor Obuya and Caesura.
import { I } from '../body/rig.js';
import { hump, ease } from './shape.js';
import { face, sideOf, skinPaints } from './head.js';
import { edge, shell, tress, under } from './hair.js';
import { cape, collar, hang, headset, neckRoll, panel, specs, turned } from './gear.js';
import { belt, boots, button, fit, hands, legs, patch, skirt, sleeves, strap, trunk } from './parts.js';

const LEATHER = 0x5e3d29;
const DARK = 0x2a2420;

// ---- Captain Stroud: a ruler in an oxide coat -----------------------------------------------------------------------------------------
export function stroud() {
  const rim = edge([
    [0, 27],
    [20, 27],
    [38, 23],
    [52, 17],
    [64, -1],
    [76, -8],
    [88, 0],
    [104, 1],
    [125, -22],
    [180, -31],
  ]);
  return {
    rig: { tall: 1.03, leg: 1.04, shoulder: 1.05, hip: 0.95, hand: 1.08, head: 1.13, neck: 1.15 },
    face: face({
      jaw: 0.98,
      width: 0.96,
      square: 2.7,
      hollow: 0.55,
      age: 0.35,
      brow: { r: 0.9, out: 0.05, y: 2.3, drop: 0.15 },
      nose: { tip: -4.9, out: 3.0, w: 1.3, ball: 0.85, bridge: 0.72, hump: 0.12 },
      chin: { w: 2.0, h: 1.6, y: -11.6, out: 0.25 },
      mouth: { w: 2.6, y: -8.1, smile: -0.12, up: 0.3, low: 0.4 },
      eye: { r: 1.64, up: 21, low: -24, tilt: 3 },
      cheek: { r: 1.95, x: 5.3 },
      ear: { s: 0.98, out: 0.42 },
      neck: { r: 4.4 },
    }),
    style: {
      brows: { w: 0.42, in: 1.2, out: 5.7, rise: 0.15, drop: 0.35, tint: '@hair' },
      blush: 0.25,
      hides: under(rim, 9),
      hair(K, F) {
        shell(K, F, {
          rim,
          thick: (a, t) => 0.55 + 1.5 * hump(t, 0.55, 0.6) * Math.max(0, 0.35 + 0.65 * Math.cos(a)),
          locks: K.n(13, 8),
          lock: 0.75,
          sweep: 0.9,
          jag: 5,
          fade: (a) => 0.45 * (1 - hump(Math.abs(a), 0, 1.2)),
          rows: K.n(6, 5),
        });
      },
    },
    paints: {
      ...skinPaints(0xc99778, 0x8f9093, { iris: 0x5f7886, lip: [0.44, 0.2, 0.17] }),
      '@coat': 0x9a4433,
      '@lining': 0x2f3b45,
      '@cape': 0x2c3742,
      '@capeLining': 0xa88748,
      '@trousers': 0x35322f,
      '@glove': 0x2a2521,
    },
    manner: { stoop: -0.035, sway: 0.55, width: 0.75, toes: 0.12, bounce: 0.6, elbows: 0.08, tempo: 1.04, stride: 1.04, still: 0.4, behind: true },
    tail: { drag: 3.4 },
    build(K, rig, W) {
      const t = rig.t;
      const B = trunk(K, rig, W, {
        tint: '@coat',
        ease: 0.014,
        chest: 0.018,
        waist: 0.92,
        from: 'belly',
        seams: [1.35, -1.35, 2.5, -2.5],
        seamW: 0.04,
      });
      const y = rig.J.spine[1] + 0.04 * t;
      skirt(K, rig, W, {
        ...fit(B, y, 0.006),
        hem: 0.33 * t,
        wHem: 0.25 * t,
        fHem: 0.2 * t,
        kHem: 0.235 * t,
        tint: '@coat',
        lining: '@lining',
        gap: 0.07,
        fold: 0.016,
        n: 6,
        bell: 0.75,
      });
      belt(K, W.trunk, B, B.tAt(y) + 0.06, 0.05, 'leather', DARK, { off: 0.012, gloss: 0.7 });
      hang(K, W.trunk, B, 0, B.tAt(y) + 0.06, 0.016, () =>
        turned(
          K,
          'brass',
          [
            [0.03, -0.004],
            [0.031, 0.006],
            [0.022, 0.011],
          ],
          { seg: K.n(12, 8) },
        ),
      );
      // two columns of buttons on a lapped front
      panel(K, W.trunk, B, { a: () => [-0.5, 0.42], t: [B.tAt(y), 5.6], tint: '@coat', off: 0.006, rows: K.n(5, 3) });
      for (const a of [-0.38, 0.3])
        for (const q of [2.35, 3.25, 4.15, 5.1])
          button(K, W.trunk, B, a * (1 + (q - 3) * 0.05), q, 0.0115, 'brass', null, { off: 0.008, dome: 0.004 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.008 });
      boots(K, rig, W, { tint: 0x241d1a, shaft: 0.27, gloss: 0.5, heel: 0.024 });
      sleeves(K, rig, W, { tint: '@coat', ease: 0.012, cuff: { tint: '@lining', h: 0.085, off: 0.007, flare: 1.1 } });
      hands(K, rig, W, { mat: 'leather', tint: '@glove', fat: 1.08, gloss: 0.8 });
      // the tall brass gorget, and the cape that hangs from it on one side
      collar(K, rig, W, { mat: 'brass', h: 0.082, r: 0.077, flare: 1.17, lean: 0.17, lip: 0.005, cols: K.n(20, 12) });
      K.hangOn(W.trunk, () => shieldPlate(K, rig));
      cape(K, rig, W, {
        arc: [0.42, 3.0],
        hem: rig.J.hips[1] - 0.1 * t,
        over: 0.195,
        tint: '@cape',
        lining: '@capeLining',
        fold: 0.03,
        n: 6,
        flare: 0.05,
      });
      strap(
        K,
        W.trunk,
        B,
        [
          [0.62, 6.1],
          [0.1, 5.75],
          [-0.55, 6.1],
        ],
        0.012,
        'brass',
        null,
        { off: 0.016, thick: 0.007, sub: 4, paint: (r) => (r % 2 ? 0.55 : 1) },
      );
      button(K, W.trunk, B, 0.66, 6.15, 0.017, 'brass', null, { off: 0.018 });
      button(K, W.trunk, B, -0.58, 6.15, 0.012, 'brass', null, { off: 0.01 });
      // the notebook
      hang(K, W.trunk, B, -0.62, 4.9, 0.006, () => {
        K.box('leather', { at: [0, -0.02, 0], size: [0.062, 0.075, 0.014], r: 0.003, tint: 0x1f2b33 });
        K.cyl('brass', { at: [0.02, 0.0, 0.01], r: 0.0035, h: 0.07, seg: 5 });
      });
    },
  };
}
/** The breast plate of a gorget: a brass crescent lying on the chest. */
function shieldPlate(K, rig) {
  const { J, t } = rig;
  const nc = K.n(12, 8);
  const P = [];
  for (const [v, off] of [
    [0, 0.004],
    [0.12, 0.012],
    [0.5, 0.014],
    [0.9, 0.012],
    [1, 0.002],
  ])
    P.push(
      Array.from({ length: nc + 1 }, (_, i) => {
        const u = (i / nc) * 2 - 1;
        const a = u * 1.25;
        const drop = 0.012 + v * (0.062 * (1 - Math.abs(u) ** 2.2) + 0.004);
        const r = 0.084 + v * 0.03 * (1 - Math.abs(u) ** 2);
        return [Math.sin(a) * r * t * 1.1, J.neck[1] - drop * t - 0.004, -0.018 + Math.cos(a) * r * t + off];
      }),
    );
  K.grid('brass', P, { flip: true });
}

// ---- Precentor Ambry: an ivory needle -------------------------------------------------------------------------------------------------------
export function ambry() {
  const rim = edge([
    [0, 31],
    [16, 36],
    [32, 33],
    [48, 20],
    [62, 2],
    [74, -8],
    [88, 0],
    [104, -2],
    [126, -30],
    [180, -40],
  ]);
  return {
    rig: { tall: 1.1, leg: 1.1, arm: 1.07, shoulder: 0.93, hip: 0.86, hand: 1.16, head: 1.16, neck: 1.15 },
    face: face({
      jaw: 0.86,
      width: 0.92,
      long: 1.3,
      square: 2.4,
      hollow: 0.8,
      age: 0.55,
      brow: { r: 1.0, out: 0.35, y: 2.45, drop: 0.35 },
      nose: { tip: -5.6, out: 3.7, w: 1.3, ball: 0.85, bridge: 0.75, hump: 0.75, root: 0.9 },
      chin: { w: 1.7, h: 1.6, y: -11.5, out: 0.6 },
      mouth: { w: 2.5, y: -8.3, smile: 0.3, up: 0.28, low: 0.38 },
      eye: { r: 1.62, up: 21, low: -25, tilt: 5, x: 3.2 },
      cheek: { r: 1.75, x: 5.0, y: -2.6 },
      ear: { s: 1.18, out: 0.5 },
      neck: { r: 3.9 },
    }),
    style: {
      brows: { w: 0.55, thick: 0.7, in: 1.0, out: 5.9, rise: 0.85, drop: -0.35, mat: 'cloth', tint: '@hair' },
      blush: 0.35,
      hides: under(rim, 9),
      hair(K, F) {
        // swept straight back and a little too long at the collar
        shell(K, F, {
          rim,
          crown: [-0.35, 0],
          thick: (a, t) => 0.75 + 1.25 * hump(t, 0.78, 0.8) * (0.35 + 0.65 * Math.abs(Math.cos(a / 2))) + 1.5 * hump(Math.abs(a), Math.PI, 1.0) * t,
          locks: K.n(12, 8),
          lock: 0.85,
          jag: 4,
          shape: (p, a, t) => {
            const back = Math.max(0, -Math.cos(a));
            p[2] -= back * t * 1.4;
            return p;
          },
          rows: K.n(7, 5),
        });
      },
    },
    paints: {
      ...skinPaints(0xe3b595, 0xeeeae0, { iris: 0x6d8fa3, brow: 0xe5e0d6 }),
      '@coat': 0xeee3c9,
      '@lining': 0x7a2a26,
      '@waistcoat': 0x7a2a26,
      '@trousers': 0x47403c,
      '@cravat': 0xf6efe0,
    },
    manner: { stoop: 0.045, sway: 0.7, width: 0.7, toes: 0.2, bounce: 0.6, elbows: 0.16, tempo: 0.86, stride: 1.05, fingers: 1, chin: -0.08 },
    build(K, rig, W) {
      const t = rig.t;
      // waistcoat and shirt front first, then the coat cut away over them
      trunk(K, rig, W, { tint: '@waistcoat', ease: 0.004, from: 'belly', to: 'slope', arc: [-1.0, 1.0], cols: K.n(8, 5), sub: 1 });
      const B = trunk(K, rig, W, { tint: '@coat', ease: 0.014, waist: 0.9, from: 'belly', seams: null, cols: K.n(20, 12) });
      trunk(K, rig, W, { tint: '@trousers', ease: 0.002, to: 'belly', sub: 1, cols: K.n(12, 8) });
      const y = rig.J.spine[1] + 0.035 * t;
      skirt(K, rig, W, {
        ...fit(B, y, 0.004),
        hem: 0.3 * t,
        wHem: 0.235 * t,
        fHem: 0.2 * t,
        kHem: 0.26 * t,
        tint: '@coat',
        lining: '@lining',
        gap: 0.32,
        fold: 0.018,
        n: 5,
        bell: 0.7,
      });
      // lapels of the lining colour rolled back over the chest
      for (const s of [-1, 1])
        panel(K, W.trunk, B, {
          a: (v) => (s > 0 ? [0.1 + v * 0.1, 0.24 + v * 0.62] : [-0.24 - v * 0.62, -0.1 - v * 0.1]),
          t: [1.2, 5.7],
          tint: '@lining',
          off: 0.009,
          cols: 3,
          rows: K.n(5, 3),
        });
      panel(K, W.trunk, B, { a: (v) => [-0.1 - v * 0.14, 0.1 + v * 0.14], t: [1.0, 6.2], tint: '@waistcoat', off: 0.004, cols: 4, rows: K.n(5, 3) });
      for (const q of [1.5, 2.3, 3.1, 3.9]) button(K, W.trunk, B, 0, q, 0.008, 'brass', null, { off: 0.005 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.008, r: 0.9 });
      boots(K, rig, W, { tint: 0x2a1f1b, gloss: 0.42, size: 1.02, fat: 0.92 });
      sleeves(K, rig, W, { tint: '@cravat', ease: 0.004, r: 0.92, from: rig.L1 + 0.12, puff: 0.6, lip: 0.004 });
      sleeves(K, rig, W, { tint: '@coat', ease: 0.01, r: 0.96, to: rig.L2 - 0.035, cuff: { tint: '@lining', h: 0.07, off: 0.006, flare: 1.12 } });
      hands(K, rig, W, { fat: 0.9 });
      // high collar, cravat, tuning fork pin
      collar(K, rig, W, { tint: '@coat', h: 0.06, r: 0.074, flare: 1.18, front: 0.5, lean: 0.12 });
      neckRoll(K, rig, W, { tint: '@cravat', r: 0.052, fat: 0.024, sag: 0.02, tall: 1.6, y: 0.012, lump: 0.1, cols: K.n(12, 8) });
      hang(K, W.trunk, B, 0, 6.25, 0.012, () => {
        K.sphere('cloth', { at: [0, 0.01, 0.004], r: 0.026, sy: 0.9, sz: 0.8, seg: K.n(8, 6), rings: 5, tint: '@cravat' });
        tress(
          K,
          [
            [0, 0, 0.012, 0.024, 0.014],
            [0.006, -0.04, 0.014, 0.034, 0.013],
            [-0.004, -0.085, 0.006, 0.03, 0.008],
          ],
          { tint: '@cravat', weave: 1, gloss: 1 },
        );
        tress(
          K,
          [
            [0, -0.062, 0.028, 0.0024],
            [0, -0.035, 0.03, 0.0024],
          ],
          { mat: 'brass', tint: null, cols: 4 },
        );
        for (const s of [-1, 1])
          tress(
            K,
            [
              [0, -0.035, 0.03, 0.0024],
              [s * 0.007, -0.028, 0.03, 0.0026],
              [s * 0.007, -0.006, 0.03, 0.0024],
            ],
            { mat: 'brass', tint: null, cols: 4 },
          );
      });
    },
  };
}

// ---- Cantor Obuya: a flat-top full of numbers ---------------------------------------------------------------------------------------------------
export function obuya() {
  const rim = edge([
    [0, 24],
    [22, 24],
    [40, 20],
    [52, 14],
    [64, -1],
    [74, -6],
    [88, 1],
    [104, 0],
    [130, -22],
    [180, -27],
  ]);
  return {
    rig: { tall: 0.985, leg: 1.0, shoulder: 0.95, hip: 0.88, hand: 1.12, head: 1.17, neck: 1.05 },
    face: face({
      jaw: 0.93,
      width: 0.97,
      square: 2.2,
      brow: { r: 0.85, out: -0.1, y: 2.4 },
      nose: { tip: -4.4, out: 2.5, w: 1.75, ball: 1.15, bridge: 0.7 },
      chin: { w: 1.9, h: 1.5, y: -11.1 },
      mouth: { w: 2.7, y: -7.8, up: 0.55, low: 0.68, smile: 0.08, out: 0.35 },
      eye: { r: 1.86, up: 29, low: -28, tilt: 1, x: 3.4 },
      ear: { s: 1.02, out: 0.6 },
      neck: { r: 4.0 },
    }),
    style: {
      brows: { w: 0.42, in: 1.4, out: 5.5, rise: 0.65, drop: 0.5, y: 0.45 },
      tired: 0.75,
      blush: 0.3,
      hides: under(rim, 9),
      hair(K, F) {
        // cut with a spirit level
        shell(K, F, {
          rim,
          mat: 'felt',
          weave: 1,
          gloss: 1,
          thick: (a, t) => 0.08 + 0.62 * ease(1, 0.55, t),
          bump: (a, t) => 0.12 * Math.sin(a * 23 + t * 40) * Math.sin(t * 31 - a * 9) * (1 - t),
          fade: (a) => 0.2 + 0.55 * ease(0.5, 1.1, Math.abs(a)),
          jag: 1,
          lock: 0,
          dark: 0.18,
          shape(p, a, t) {
            const k = ease(0.95, 0.25, t);
            p[1] += (13.6 + p[2] * 0.09 - p[1]) * k;
            const w = 1 + 0.17 * hump(t, 0.38, 0.32);
            p[0] *= w;
            p[2] = -1.2 + (p[2] + 1.2) * w;
            return p;
          },
          locks: K.n(10, 8),
          rows: K.n(8, 6),
        });
        headset(K, F, { over: 3.1 });
      },
      extras(K, F) {
        specs(K, F, { r: 2.5, mat: 'brass' });
        // pencil, always the same side
        const x = -sideOf(F, F.g.ear.y + 2.4, F.g.ear.z + 2) - 0.6;
        K.hangOn(I.head, () => {
          tress(
            K,
            [
              [x, F.g.ear.y + 3.4, 6.2, 0.07],
              [x, F.g.ear.y + 3.2, 5.0, 0.34],
              [x - 0.4, F.g.ear.y + 2.6, -5.0, 0.34],
            ],
            { mat: 'enamel', tint: 0xd9a441, cols: 6, gloss: 1 },
          );
        });
      },
    },
    paints: {
      ...skinPaints(0x6f432c, 0x17120f, { iris: 0x3a2013, shadow: [0.09, 0.035, 0.03] }),
      '@coat': 0x5a4a5c,
      '@shirt': 0xe7dcc4,
      '@tie': 0xd9a441,
      '@trousers': 0x3b4143,
      '@cups': 0xd9694b,
    },
    manner: { stoop: 0.07, sway: 0.75, width: 0.8, toes: 0.1, bounce: 1.1, elbows: 0.2, tempo: 1.2, stride: 0.9, jitter: 1 },
    build(K, rig, W) {
      const t = rig.t;
      const B = trunk(K, rig, W, { tint: '@coat', ease: 0.012, waist: 0.95, hips: 0.95, seams: [1.4, -1.4], from: 'hips', lip: [0.009, 0] });
      trunk(K, rig, W, { tint: '@trousers', ease: 0.004, to: 'belly', sub: 1, cols: K.n(14, 9) });
      panel(K, W.trunk, B, { a: (v) => [-0.05 - v * 0.38, 0.05 + v * 0.38], t: [3.0, 6.4], tint: '@shirt', off: 0.004, cols: 4 });
      for (const s of [-1, 1])
        panel(K, W.trunk, B, {
          a: (v) => (s > 0 ? [0.03 + v * 0.36, 0.14 + v * 0.66] : [-0.14 - v * 0.66, -0.03 - v * 0.36]),
          t: [2.8, 6.2],
          tint: '@coat',
          off: 0.012,
          cols: 3,
          paint: () => 0.85,
        });
      strap(
        K,
        W.trunk,
        B,
        [
          [0, 6.5],
          [0.02, 5.6],
          [0, 4.4],
          [0.01, 3.4],
        ],
        0.036,
        'cloth',
        '@tie',
        { off: 0.009, thick: 0.004 },
      );
      for (const q of [1.0, 1.9, 2.7]) button(K, W.trunk, B, 0.06, q, 0.009, 'enamel', 0x2a2522, { off: 0.003 });
      collar(K, rig, W, { tint: '@shirt', h: 0.032, r: 0.064, flare: 1.12, front: 0.22, lean: 0.15 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.012, r: 0.92 });
      boots(K, rig, W, { tint: 0x5a3626, size: 0.98, gloss: 0.7 });
      sleeves(K, rig, W, { tint: '@coat', ease: 0.01, r: 0.95, cuff: { tint: '@shirt', h: 0.02, off: -0.003, past: 0.014, flare: 1 } });
      hands(K, rig, W, { fat: 0.92 });
      // chart tube slung across the back
      strap(
        K,
        W.trunk,
        B,
        [
          [-1.9, 6.0],
          [-0.95, 5.6],
          [-0.3, 4.4],
          [0.45, 2.9],
          [1.2, 1.6],
          [2.2, 1.0],
        ],
        0.02,
        'leather',
        LEATHER,
        { off: 0.014 },
      );
      hang(K, W.trunk, B, Math.PI, 3.6, 0.045, () => {
        const tube = [
          [-0.17, -0.2],
          [0.2, 0.24],
        ];
        tress(
          K,
          [
            [...tube[0], 0, 0.036],
            [...tube[1], 0, 0.036],
          ],
          { mat: 'leather', tint: 0x8a5a36, cols: K.n(10, 7), front: [0, 0, 1] },
        );
        for (const [k, r] of [
          [0.02, 0.0395],
          [0.93, 0.0395],
        ])
          tress(
            K,
            [0, 0.055].map((d) => [tube[0][0] + 0.37 * (k + d), tube[0][1] + 0.44 * (k + d), 0, r]),
            { mat: 'brass', tint: null, cols: K.n(10, 7), front: [0, 0, 1] },
          );
      });
      // pencils and a slide rule in the breast pocket
      patch(K, W.trunk, B, 0.72, 4.6, 0.07, 0.07, 0.006, 'cloth', '@coat');
      hang(K, W.trunk, B, 0.72, 4.75, 0.004, () => {
        K.box('enamel', { at: [-0.012, 0, 0], size: [0.018, 0.07, 0.006], tint: 0xeee3c9 });
        K.cyl('enamel', { at: [0.012, 0, 0], r: 0.004, h: 0.062, seg: 5, tint: 0xd9694b });
      });
    },
  };
}

// ---- Caesura: very small, very still -------------------------------------------------------------------------------------
export function caesura() {
  const rim = edge([
    [0, 32],
    [12, 28],
    [34, 20],
    [56, 6],
    [74, -4],
    [96, -16],
    [130, -30],
    [180, -36],
  ]);
  const T = [
    [0, 1.17, -0.125],
    [0, 0.93, -0.165],
    [0, 0.69, -0.16],
  ];
  return {
    rig: { tall: 0.86, leg: 0.95, arm: 0.95, shoulder: 0.92, hip: 1.02, hand: 1.1, head: 1.2, neck: 0.95, tail: T },
    face: face({
      jaw: 0.88,
      width: 0.97,
      square: 2.1,
      hollow: 0.35,
      age: 0.5,
      brow: { r: 0.7, out: -0.35, y: 2.7 },
      nose: { tip: -4.2, out: 2.2, w: 1.4, ball: 0.95, bridge: 0.5 },
      chin: { w: 1.7, h: 1.3, y: -10.8 },
      mouth: { w: 2.3, y: -7.6, smile: 0.12, up: 0.34, low: 0.45 },
      eye: { r: 1.8, up: 19, low: -22, tilt: 5, x: 3.45 },
      cheek: { r: 1.8, y: -2.9 },
      ear: { s: 1.02, out: 0.45 },
      neck: { r: 3.9 },
    }),
    style: {
      brows: { w: 0.28, in: 1.5, out: 5.4, rise: 0.55, drop: 0.75 },
      blush: 0.4,
      hides: under(rim, 9),
      hair(K, F) {
        shell(K, F, {
          rim,
          crown: [-0.2, 0],
          thick: (a, t) => 0.55 + 0.5 * hump(t, 0.5, 0.7) + 0.9 * hump(Math.abs(a), Math.PI, 1.2) * t,
          locks: K.n(13, 8),
          lock: 0.6,
          jag: 3,
          rows: K.n(6, 4),
        });
      },
    },
    paints: {
      ...skinPaints(0xdcab84, 0xeceae4, { iris: 0x3d2a1e, brow: 0xc9c4ba }),
      '@smock': 0x9a9b98,
      '@shawl': 0x4d6a78,
      '@fringe': 0xd8c9a4,
      '@trousers': 0x6b6a66,
      '@slippers': 0x7a5a4a,
    },
    manner: {
      stoop: 0.1,
      sway: 0.5,
      width: 0.75,
      toes: 0.08,
      bounce: 0.35,
      elbows: 0.1,
      tempo: 0.8,
      stride: 0.72,
      still: 0.2,
      clasp: true,
      soft: true,
    },
    tail: { drag: 2.6 },
    build(K, rig, W, F) {
      const t = rig.t;
      const quilt = (a, q) => 0.007 * Math.abs(Math.sin(q * 3.1)) ** 0.6 - 0.004;
      const B = trunk(K, rig, W, {
        tint: '@smock',
        ease: 0.02,
        from: 'hips',
        push: quilt,
        sub: 3,
        paint: (a, q) => 0.62 + 0.38 * Math.abs(Math.sin(q * 3.1)) ** 0.5,
      });
      const y = rig.J.spine[1];
      skirt(K, rig, W, {
        ...fit(B, y, 0.004),
        hem: 0.5 * t,
        wHem: 0.225 * t,
        fHem: 0.2 * t,
        kHem: 0.215 * t,
        tint: '@smock',
        lining: '@smock',
        fold: 0.012,
        n: 6,
      });
      legs(K, rig, W, { tint: '@trousers', ease: 0.018, bag: 0.4 });
      boots(K, rig, W, { mat: 'felt', tint: '@slippers', fat: 1.05, heel: 0.008, sole: 0x3a3230, size: 0.98 });
      sleeves(K, rig, W, { tint: '@smock', ease: 0.018, cuff: { tint: '@smock', h: 0.03, off: 0.004 } });
      hands(K, rig, W, { fat: 0.9 });
      // shawl: a cape all the way round, crossed in front, with a fringe
      cape(K, rig, W, {
        arc: [-Math.PI, Math.PI],
        hem: rig.J.spine[1] + 0.05 * t,
        over: 0.19,
        tint: '@shawl',
        cols: K.n(24, 14),
        n: 6,
        fold: 0.012,
        weights: W.shawl,
        y: 0.02,
      });
      neckRoll(K, rig, W, { tint: '@shawl', r: 0.078, fat: 0.024, sag: 0.05, lump: 0.16, y: 0.0 });
      hang(K, W.trunk, B, 0.12, 5.6, 0.052, () =>
        turned(
          K,
          'brass',
          [
            [0.017, -0.004],
            [0.018, 0.004],
            [0.012, 0.008],
          ],
          { seg: K.n(10, 7) },
        ),
      );
      braid(K, rig, W, T, F);
    },
  };
}
/** A plait as long as six years, on the tail bones. */
function braid(K, rig, W, T) {
  const O = rig.J.face;
  const c = rig.c;
  const nape = [O[0], O[1] - 5.2 * c, O[2] - 9.6 * c];
  const line = [nape, [0, T[0][1] + 0.03, T[0][2] - 0.035], T[1].slice(), [0, T[2][1], T[2][2]], [0, 0.56, -0.15]];
  const n = K.n(17, 9);
  const at = (u) => {
    const q = u * (line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(q));
    const f = q - i;
    return [0, 1, 2].map((k) => line[i][k] + (line[i + 1][k] - line[i][k]) * f);
  };
  K.hangOn(
    (x, y, z, out) => {
      W.tail(x, y, z, out);
      if (y > nape[1] - 0.05) {
        // the top is still hair on a head
        const k = ease(nape[1] - 0.05, nape[1] + 0.005, y);
        out[0] = I.head;
        out[1] = k;
        out[2] = I.tail1;
        out[3] = 1 - k;
      }
    },
    () => {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const p = at(u);
        const bead = i % 2 ? 1.12 : 0.84;
        const r = (0.024 - 0.012 * u) * bead;
        pts.push([p[0] + (i % 4 < 2 ? 1 : -1) * 0.0035, p[1], p[2], r * 1.15, r * 0.9]);
      }
      tress(K, pts, { cols: K.n(8, 5), paint: (a, q) => (Math.round(q) % 2 ? 1.05 : 0.6) });
      const e = at(1);
      tress(
        K,
        [
          [e[0], e[1] + 0.006, e[2], 0.012],
          [e[0], e[1] - 0.012, e[2], 0.012],
        ],
        { tint: '@shawl', cols: 6 },
      );
      tress(
        K,
        [
          [e[0], e[1] - 0.012, e[2], 0.009],
          [e[0], e[1] - 0.05, e[2], 0.013],
          [e[0], e[1] - 0.09, e[2], 0.002],
        ],
        { cols: 6 },
      );
    },
  );
}

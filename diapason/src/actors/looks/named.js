// The people of the Stringworks and the hangar who have names: Dunnock, Mother Pell and Achterberg.
import { I } from '../body/rig.js';
import { hump, ease } from './shape.js';
import { face, skinPaints } from './head.js';
import { blob, curls, edge, egg, shell, smin, tress, tuft, under } from './hair.js';
import { apron, collar, facing, goggles, hang, hoops, neckRoll, necklace, panel } from './gear.js';
import { belt, boots, button, fit, folds, hands, legs, patch, skirt, sleeves, strap, trunk } from './parts.js';

const LEATHER = 0x5e3d29;
const DARK = 0x2a2420;

// ---- Dunnock: a barrel of a man in a leather apron --------------------------------------------------------------------
export function dunnock() {
  const rim = edge([
    [60, 2],
    [84, 1],
    [104, 0],
    [128, -26],
    [180, -34],
  ]);
  const top = edge([
    [60, 9],
    [84, 19],
    [110, 28],
    [150, 26],
    [180, 24],
  ]);
  return {
    rig: { tall: 0.99, leg: 0.9, arm: 1.07, shoulder: 1.2, hip: 1.12, hand: 1.42, head: 1.24, neck: 0.55 },
    face: face({
      jaw: 1.17,
      width: 1.05,
      square: 2.9,
      fat: 0.3,
      age: 0.7,
      brow: { r: 1.2, out: 0.3, y: 2.25, drop: 0.7 },
      nose: { tip: -4.9, out: 3.2, w: 2.0, ball: 1.6, bridge: 0.95, hump: 0.25 },
      chin: { w: 2.6, h: 1.7, y: -11.1 },
      mouth: { w: 2.9, y: -8.4, smile: 0.25 },
      eye: { r: 1.64, up: 22, low: -26, tilt: -4 },
      ear: { s: 1.32, out: 0.8 },
      neck: { r: 6 },
    }),
    style: {
      brows: { w: 0.85, thick: 0.85, in: 1.0, out: 5.9, drop: 1.1, rise: 0.5, mat: 'cloth', tint: '@hair' },
      stubble: 0.25,
      blush: 0.9,
      hair(K, F) {
        shell(K, F, {
          arc: [60, 300],
          rim,
          top,
          thick: (a, t) => 0.35 + 1.5 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)),
          locks: K.n(10, 6),
          lock: 0.7,
          rows: K.n(4, 3),
        });
      },
      beard(K, F) {
        tuft(
          K,
          F,
          [
            [0.15, -6.75, 0.55, 0.5],
            [1.5, -7.0, 1.0, 0.75],
            [3.0, -8.0, 1.08, 0.6],
            [4.2, -9.7, 0.8, 0.5],
            [4.6, -11.3, 0.25, 0.3],
          ],
          { deep: 0.95 },
        );
      },
    },
    paints: {
      ...skinPaints(0xdc9f80, 0xb9b2a4, { iris: 0x5d7488, blush: [0.72, 0.27, 0.17] }),
      '@jacket': 0x35574a,
      '@apron': 0x7b4d30,
      '@trousers': 0x4a4238,
      '@shirt': 0xd9cbb0,
      '@scarf': 0xc98d2f,
      '@cups': 0x9b3f2c,
      '@flask': 0x9db8a6,
    },
    manner: { stoop: 0.24, sway: 1.9, width: 1.25, toes: 0.28, bounce: 1.1, elbows: 0.32, heavy: 1.2, tempo: 0.92 },
    build(K, rig, W) {
      const t = rig.t;
      const B = trunk(K, rig, W, {
        tint: '@jacket',
        ease: 0.02,
        belly: 0.055,
        wide: 1.1,
        deep: 1.1,
        hips: 1.08,
        seams: [Math.PI / 2, -Math.PI / 2, Math.PI],
        lip: [0.008, 0],
        push: (a, q) => folds(a, 4, 1) * 0.003 * ease(5, 2, q),
      });
      legs(K, rig, W, { tint: '@trousers', ease: 0.022, bag: 0.8, r: 1.1 });
      boots(K, rig, W, { tint: 0x4a3426, size: 1.12, fat: 1.14, toe: 0x34261e, gloss: 0.9 });
      sleeves(K, rig, W, { tint: '@jacket', ease: 0.02, r: 1.12, to: -0.055, roll: true, rollTint: '@shirt' });
      sleeves(K, rig, W, { mat: 'skin', tint: '@skin', r: 1.28, from: rig.L1 - 0.12, wrinkle: 0, lip: 0.001 });
      hands(K, rig, W, { fat: 1.12 });
      // apron: bib on a neck strap, long skirt split for walking
      const y = rig.J.spine[1] + 0.05 * t;
      panel(K, W.trunk, B, {
        a: (v) => [-1.0 + v * 0.42, 1.0 - v * 0.42],
        t: [B.tAt(y) - 0.2, 5.6],
        mat: 'leather',
        tint: '@apron',
        off: 0.012,
        gloss: 1.1,
        rows: K.n(6, 3),
      });
      const ap = {
        ...fit(B, y, 0.014),
        hem: 0.44 * t,
        wHem: 0.235 * t,
        fHem: 0.225 * t,
        kHem: 0.2 * t,
        mat: 'leather',
        tint: '@apron',
        gloss: 1.1,
        wide: 1.45,
        fold: 0.012,
        n: 4,
      };
      const A = apron(K, rig, W, ap);
      strap(
        K,
        W.trunk,
        B,
        [
          [0.52, 5.5],
          [0.75, 6.4],
          [1.3, 7.3],
          [2.4, 7.7],
        ],
        0.026,
        'leather',
        LEATHER,
      );
      strap(
        K,
        W.trunk,
        B,
        [
          [-0.52, 5.5],
          [-0.75, 6.4],
          [-1.3, 7.3],
          [-2.4, 7.7],
        ],
        0.026,
        'leather',
        LEATHER,
      );
      belt(K, W.trunk, B, B.tAt(y), 0.032, 'leather', LEATHER, { off: 0.017 });
      patch(K, W.skirt, A, 0.05, 1.5, 0.2, 0.11, 0.012, 'leather', '@apron', { gloss: 0.9 });
      // pitch keys stand up out of the pocket like spanners
      for (const [a, l, tilt] of [
        [-0.24, 0.12, 0.1],
        [0.0, 0.15, -0.06],
        [0.2, 0.11, 0.12],
      ])
        hang(K, W.skirt, A, a, 1.18, 0.016, () => {
          tress(
            K,
            [
              [0, 0.02, 0, 0.005],
              [tilt * -l, -l * 0.62, 0, 0.005],
            ],
            { mat: 'brass', tint: null, cols: 5 },
          );
          for (const s of [-1, 1])
            tress(
              K,
              [
                [tilt * -l, -l * 0.62, 0, 0.005],
                [tilt * -l + s * 0.016, -l * 0.72, 0, 0.0055],
                [tilt * -l + s * 0.017, -l * 1.12, 0, 0.005],
              ],
              { mat: 'brass', tint: null, cols: 5 },
            );
        });
      neckRoll(K, rig, W, { tint: '@scarf', r: 0.092, fat: 0.034, sag: 0.045, y: -0.012, lump: 0.2 });
      necklace(K, rig, W, { z: 0.1 });
      // the flask that is never empty
      strap(
        K,
        W.trunk,
        B,
        [
          [-1.75, 6.3],
          [-0.9, 5.3],
          [-0.2, 4],
          [0.7, 2.6],
          [1.35, 1.6],
        ],
        0.022,
        'leather',
        DARK,
        { off: 0.018 },
      );
      hang(K, W.trunk, B, 1.5, 0.9, 0.055, () => {
        K.sphere('enamel', { at: [0, -0.02, 0], r: 0.074, sy: 1.0, sz: 0.62, seg: K.n(12, 8), rings: K.n(7, 5), tint: '@flask', gloss: 0.8 });
        K.cyl('enamel', { at: [0, 0.045, 0], r: 0.026, h: 0.03, seg: K.n(9, 6), tint: '@flask' });
        K.cyl('brass', { at: [0, 0.072, 0], r: 0.029, h: 0.026, seg: K.n(9, 6) });
      });
    },
  };
}

// ---- Mother Pell: a pear in a headscarf -----------------------------------------------------------------------------------
export function pell() {
  const rim = edge([
    [0, 27],
    [30, 24],
    [58, 10],
    [80, 2],
    [100, -5],
    [130, -30],
    [180, -38],
  ]);
  return {
    rig: { tall: 0.92, leg: 0.88, arm: 0.98, shoulder: 1.04, hip: 1.32, hand: 1.24, head: 1.26, neck: 0.55 },
    face: face({
      jaw: 1.08,
      width: 1.06,
      square: 2.1,
      fat: 0.75,
      age: 0.35,
      brow: { r: 0.75, out: -0.15, y: 2.7 },
      nose: { tip: -4.1, out: 2.3, w: 1.75, ball: 1.25, bridge: 0.6 },
      chin: { w: 2.0, h: 1.4, y: -10.6 },
      mouth: { w: 3.2, y: -7.4, smile: 0.75, up: 0.46, low: 0.6 },
      eye: { r: 1.7, up: 25, low: -21, tilt: 3 },
      ear: { s: 1.0, out: 0.5 },
      neck: { r: 5.4 },
    }),
    style: {
      goldTooth: true,
      brows: { w: 0.42, in: 1.5, out: 5.6, rise: 0.8, drop: 0.7 },
      blush: 0.8,
      hides: under(rim, 8),
      hair(K, F) {
        shell(K, F, {
          mat: 'cloth',
          tint: '@headscarf',
          weave: 1,
          gloss: 1,
          rim,
          thick: (a, t) => 0.95 + 0.4 * hump(t, 1, 0.3),
          locks: K.n(9, 7),
          lock: 0.3,
          dark: 0.5,
          jag: 0,
          rows: K.n(6, 4),
        });
        // a few curls that got out
        const curl = (x, y, r) => [x, y, F.front(x, y) + 0.35, r, r * 0.8];
        tress(
          K,
          [
            curl(-6.0, 3.4, 0.35),
            curl(-4.4, 5.4, 0.95),
            curl(-2.2, 6.3, 1.15),
            curl(0.4, 6.6, 1.2),
            curl(2.9, 6.1, 1.1),
            curl(5.0, 4.8, 0.85),
            curl(6.2, 3.2, 0.3),
          ],
          {
            bone: I.head,
            sub: K.fine ? 2 : 1,
            front: [0, 0, 1],
            push: (a, q) => Math.sin(q * 6.2 + a) * 0.12,
            paint: (a, q) => 0.75 + 0.35 * Math.sin(q * 6.2 + a),
          },
        );
        // the knot on top
        const f = (x, y, z) => {
          const ax = Math.abs(x);
          let d = egg(x, y, z, 0, 12.8, 3.4, 2.0, 1.8, 1.8);
          d = smin(d, egg(ax, y, z, 3.4, 14.5, 3.2, 3.0, 1.5, 1.0), 0.9);
          return d;
        };
        blob(K, { at: [0, 13.0, 3.3], f, far: 9, tint: '@headscarf', weave: 1, gloss: 1, cols: K.n(18, 10), rows: K.n(8, 5) });
        hoops(K, F, 1.7);
      },
    },
    paints: {
      ...skinPaints(0xa7735a, 0x5a524c, { iris: 0x4a2f1c, lip: [0.42, 0.13, 0.1], lipLow: [0.5, 0.17, 0.13] }),
      '@headscarf': 0xd4583c,
      '@dress': 0x7c2f2a,
      '@apron': 0xeee2c6,
      '@collar': 0xe9dcc0,
      '@stockings': 0x3c3532,
    },
    manner: { stoop: 0.06, sway: 1.5, width: 1.05, toes: 0.3, bounce: 0.8, elbows: 0.42, tempo: 1.02, lean: -0.05 },
    build(K, rig, W) {
      const t = rig.t;
      const B = trunk(K, rig, W, {
        tint: '@dress',
        ease: 0.012,
        belly: 0.05,
        chest: 0.055,
        wide: 1.1,
        deep: 1.12,
        hips: 1.02,
        waist: 1.02,
        from: 'hips',
        push: (a, q) => folds(a, 6, 2) * 0.003 * hump(q, 2, 1.6),
      });
      const y = rig.J.spine[1] + 0.05 * t;
      const dress = skirt(K, rig, W, {
        ...fit(B, y, 0.004),
        hem: 0.3 * t,
        wHem: 0.34 * t,
        fHem: 0.3 * t,
        kHem: 0.33 * t,
        tint: '@dress',
        bell: 0.55,
        fold: 0.022,
        n: 8,
        lining: '@dress',
      });
      apron(K, rig, W, {
        ...fit(B, y, 0.013),
        ...{ over: dress, clear: 0.014 },
        hem: 0.4 * t,
        wHem: 0.335 * t,
        fHem: 0.302 * t,
        kHem: 0.33 * t,
        tint: '@apron',
        bell: 0.55,
        fold: 0.022, // the same folds as the dress under it
        n: 8,
        wide: 1.25,
      });
      panel(K, W.trunk, B, { a: (v) => [-0.78 + v * 0.1, 0.78 - v * 0.1], t: [B.tAt(y) - 0.15, 4.75], tint: '@apron', off: 0.012 });
      belt(K, W.trunk, B, B.tAt(y), 0.045, 'cloth', '@apron', { off: 0.02 });
      strap(
        K,
        W.trunk,
        B,
        [
          [0.5, 4.7],
          [0.62, 5.8],
          [1.2, 7.0],
          [2.2, 7.3],
          [2.9, 6.0],
        ],
        0.045,
        'cloth',
        '@apron',
        { off: 0.006 },
      );
      strap(
        K,
        W.trunk,
        B,
        [
          [-0.5, 4.7],
          [-0.62, 5.8],
          [-1.2, 7.0],
          [-2.2, 7.3],
          [-2.9, 6.0],
        ],
        0.045,
        'cloth',
        '@apron',
        { off: 0.006 },
      );
      // a bow behind
      for (const s of [-1, 1])
        hang(K, W.trunk, B, Math.PI, B.tAt(y), 0.03, () =>
          tress(
            K,
            [
              [0, 0, 0, 0.014, 0.012],
              [s * 0.05, 0.03, 0.012, 0.03, 0.012],
              [s * 0.1, 0.012, 0.006, 0.012, 0.01],
            ],
            { tint: '@apron', weave: 1, gloss: 1 },
          ),
        );
      collar(K, rig, W, { tint: '@collar', h: 0.03, r: 0.08, flare: 1.32, front: 0.25, lean: 0.25 });
      sleeves(K, rig, W, { tint: '@dress', ease: 0.022, r: 1.16, to: -0.03, roll: true, cap: 1.12 });
      sleeves(K, rig, W, { mat: 'skin', tint: '@skin', r: 1.36, from: rig.L1 - 0.1, wrinkle: 0, lip: 0.001 });
      hands(K, rig, W, { fat: 1.22 });
      legs(K, rig, W, { tint: '@stockings', ease: 0.004, r: 1.15 });
      boots(K, rig, W, { tint: 0x33241d, fat: 1.12, shaft: 0.05, size: 0.98 });
      // a tea towel over the shoulder
      strap(
        K,
        W.trunk,
        B,
        [
          [0.55, 4.6],
          [0.62, 5.6],
          [1.05, 7.0],
          [2.0, 7.05],
          [2.7, 5.6],
          [2.75, 4.4],
        ],
        0.09,
        'cloth',
        '@apron',
        { off: 0.014, thick: 0.007, paint: (r, c) => ((r + (c > 3 ? 1 : 0)) % 5 === 1 ? 0.55 : 1) },
      );
    },
  };
}

// ---- Achterberg: a long slouch in a flight suit ------------------------------------------------------------------------------
export function achterberg() {
  const rim = edge([
    [0, 28],
    [25, 27],
    [50, 16],
    [70, 2],
    [95, -16],
    [130, -36],
    [180, -42],
  ]);
  const middle = [0, 4.6, -2.4];
  const curl = curls(middle, 32, 0.45, 2.1);
  const cloud = (x, y, z) => egg(x, y, z, 0, 5.2, -2.4, 10.2, 9.0, 10.0) - curl(x, y, z);
  return {
    rig: { tall: 1.045, leg: 1.08, arm: 1.08, shoulder: 0.96, hip: 0.94, hand: 1.14, head: 1.16, neck: 1.05 },
    face: face({
      jaw: 0.9,
      width: 0.96,
      square: 2.2,
      brow: { r: 0.8, out: -0.2, y: 2.5 },
      nose: { tip: -4.5, out: 2.8, w: 1.35, ball: 0.95, bridge: 0.58, up: 0.25 },
      chin: { w: 1.9, h: 1.5, y: -11.0, out: 0.3 },
      mouth: { w: 2.9, y: -7.7, smile: 0.35, up: 0.42, low: 0.55 },
      eye: { r: 1.8, up: 21, low: -28, tilt: 2, x: 3.4 },
      cheek: { r: 1.75 },
      neck: { r: 4.1 },
      ear: { s: 1.05 },
    }),
    style: {
      brows: { w: 0.4, in: 1.3, out: 5.6, rise: 0.6, drop: 0.35 },
      blush: 0.9,
      freckles: 1,
      hides: under(rim, 12),
      hair(K, F) {
        // a cloud with the face cut out of it
        const f = (x, y, z) => Math.max(cloud(x, y, z), z * 0.78 - y * 0.6 - 1.3 - curl(x, y, z) * 0.5);
        blob(K, { at: middle, f, far: 17, cols: K.n(30, 16), rows: K.n(15, 9), gloss: 0.8, shade: (p) => 0.4 + 0.36 * curl(...p) });
        goggles(K, F, { y: 9.6, z: 9.6, reach: 3.9, drop: 0.4, tilt: 0.55 });
      },
      extras(K, F) {
        // freckles are dabs of paint standing a hair off the skin
        K.hangOn(I.head, () => {
          const at = [
            [2.0, -2.9],
            [3.0, -3.5],
            [4.1, -2.8],
            [3.7, -4.2],
            [5.0, -3.6],
            [1.0, -2.1],
            [2.5, -4.6],
            [-0.3, -1.6],
            [-1.7, -2.8],
            [-2.8, -3.4],
            [-3.9, -2.7],
            [-3.4, -4.4],
            [-4.8, -3.5],
            [-2.2, -4.5],
            [0.5, -3.1],
          ];
          for (const [x, y] of at) {
            const z = F.front(x, y);
            K.frameAt(facing([x, y, z + 0.05], [x * 0.12, 0.02, 1]), () => {
              const r = 0.2 + 0.07 * Math.sin(x * 7);
              K.cap(
                'skin',
                Array.from({ length: 6 }, (_, i) => [Math.sin((-i / 5) * 6.283) * r, Math.cos((-i / 5) * 6.283) * r, 0]),
                [0, 0, 1],
                { tint: '@freckle', end: 1 },
              );
            });
          }
        });
      },
    },
    paints: {
      ...skinPaints(0xe8b391, 0xc4581c, { iris: 0x4f7a58, brow: 0xa04a1c }),
      '@freckle': [0.5, 0.2, 0.09],
      '@suit': 0xd39a34,
      '@fleece': 0xeadfc6,
      '@hide': 0x6b4228,
      '@patch': 0x35574a,
    },
    manner: { stoop: 0.17, sway: 1.15, width: 0.95, toes: 0.22, bounce: 1.25, elbows: 0.12, tempo: 0.95, chin: 0.12, hip: 0.4 },
    build(K, rig, W) {
      const t = rig.t;
      const front = (a, q) => (Math.abs(a) < 0.05 && q < 7 ? 0.45 : 1);
      const B = trunk(K, rig, W, {
        tint: '@suit',
        ease: 0.022,
        chest: 0.018,
        waist: 0.98,
        hips: 0.98,
        seams: [0, 1.2, -1.2],
        push: (a, q) => folds(a, 5, 1) * 0.004 * hump(q, 2.4, 2.4),
        paint: front,
        lip: [0.006, 0],
      });
      legs(K, rig, W, { tint: '@suit', ease: 0.024, tuck: 0.17 });
      boots(K, rig, W, { tint: 0x5b3b28, shaft: 0.17, r: 1.12, fat: 1.08, turn: '@fleece', turnMat: 'felt' });
      sleeves(K, rig, W, { tint: '@suit', ease: 0.018, cuff: { tint: '@hide', mat: 'leather', h: 0.045 } });
      hands(K, rig, W);
      belt(K, W.trunk, B, 3, 0.04, 'leather', LEATHER, { off: 0.007 });
      hang(K, W.trunk, B, 0, 3, 0.012, () => K.box('brass', { at: [0, -0.022, 0], size: [0.05, 0.044, 0.01], r: 0.004 }));
      // sheepskin collar, big enough to hide in
      neckRoll(K, rig, W, {
        mat: 'felt',
        tint: '@fleece',
        r: 0.112,
        fat: 0.05,
        sag: 0.075,
        jut: 0.2,
        lump: 0.22,
        y: 0.012,
        tall: 1.05,
        cols: K.n(20, 12),
        tube: K.n(9, 6),
        seed: 3,
      });
      patch(K, W.trunk, B, 0.62, 5.0, 0.085, 0.075, 0.008, 'cloth', '@patch');
      patch(K, W.trunk, B, -0.62, 4.7, 0.09, 0.1, 0.012, 'cloth', '@suit');
      button(K, W.trunk, B, -0.62, 5.0, 0.008, 'brass', null, { off: 0.012 });
      legsPockets(K, rig, W, '@suit');
    },
  };
}
/** Map pockets on both thighs. */
function legsPockets(K, rig, W, tint) {
  const { J, t } = rig;
  const y = (J.thighL[1] + J.shinL[1]) / 2;
  K.both(() =>
    K.pin(W.leg, [J.thighL[0] + 0.09 * t, y, 0.03], () =>
      K.frameAt(facing([J.thighL[0] + 0.092 * t, y, 0.045 * t], [0.8, 0, 0.5]), () => {
        K.box('cloth', { at: [0, -0.07, 0.002], size: [0.1, 0.13, 0.022], r: 0.006, tint });
        K.box('cloth', { at: [0, 0.04, 0.006], size: [0.106, 0.03, 0.022], r: 0.006, tint, shade: 0.8 });
      }),
    ),
  );
}

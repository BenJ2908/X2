// The people with names. Each returns { rig, face, style, paints, manner, build(K, rig, W, F) }.
// Bodies are cut in metres (parts.js, gear.js), heads in centimetres (head.js, hair.js).
import { I } from '../body/rig.js';
import { hump, ease } from './shape.js';
import { face, sideOf, skinPaints } from './head.js';
import { blob, curls, edge, egg, shell, smin, tress, tuft, under } from './hair.js';
import { apron, cape, collar, defenders, facing, goggles, hang, headset, hoops, neckRoll, necklace, panel, ring, specs, turned } from './gear.js';
import { belt, boots, button, fit, folds, hands, legs, patch, skirt, sleeves, strap, trunk } from './parts.js';

const LEATHER = 0x5e3d29;
const DARK = 0x2a2420;

// ---- Dunnock: a barrel of a man in a leather apron --------------------------------------------------------------------
export function dunnock() {
  const rim = edge([[60, 2], [84, 1], [104, 0], [128, -26], [180, -34]]);
  const top = edge([[60, 9], [84, 19], [110, 28], [150, 26], [180, 24]]);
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
        shell(K, F, { arc: [60, 300], rim, top, thick: (a, t) => 0.35 + 1.5 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)), locks: K.n(10, 6), lock: 0.7, rows: K.n(4, 3) });
      },
      beard(K, F) {
        tuft(K, F, [[0.15, -6.75, 0.55, 0.5], [1.5, -7.0, 1.0, 0.75], [3.0, -8.0, 1.08, 0.6], [4.2, -9.7, 0.8, 0.5], [4.6, -11.3, 0.25, 0.3]], { deep: 0.95 });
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
      const B = trunk(K, rig, W, { tint: '@jacket', ease: 0.02, belly: 0.055, wide: 1.1, deep: 1.1, hips: 1.08, seams: [Math.PI / 2, -Math.PI / 2, Math.PI], lip: [0.008, 0], push: (a, q) => folds(a, 4, 1) * 0.003 * ease(5, 2, q) });
      legs(K, rig, W, { tint: '@trousers', ease: 0.022, bag: 0.8, r: 1.1 });
      boots(K, rig, W, { tint: 0x4a3426, size: 1.12, fat: 1.14, toe: 0x34261e, gloss: 0.9 });
      sleeves(K, rig, W, { tint: '@jacket', ease: 0.02, r: 1.12, to: -0.055, roll: true, rollTint: '@shirt' });
      sleeves(K, rig, W, { mat: 'skin', tint: '@skin', r: 1.28, from: rig.L1 - 0.12, wrinkle: 0, lip: 0.001 });
      hands(K, rig, W, { fat: 1.12 });
      // apron: bib on a neck strap, long skirt split for walking
      const y = rig.J.spine[1] + 0.05 * t;
      panel(K, W.trunk, B, { a: (v) => [-1.0 + v * 0.42, 1.0 - v * 0.42], t: [B.tAt(y) - 0.2, 5.6], mat: 'leather', tint: '@apron', off: 0.012, gloss: 1.1, rows: K.n(6, 3) });
      const ap = { ...fit(B, y, 0.014), hem: 0.44 * t, wHem: 0.235 * t, fHem: 0.225 * t, kHem: 0.2 * t, mat: 'leather', tint: '@apron', gloss: 1.1, wide: 1.45, fold: 0.012, n: 4 };
      const A = apron(K, rig, W, ap);
      strap(K, W.trunk, B, [[0.52, 5.5], [0.75, 6.4], [1.3, 7.3], [2.4, 7.7]], 0.026, 'leather', LEATHER);
      strap(K, W.trunk, B, [[-0.52, 5.5], [-0.75, 6.4], [-1.3, 7.3], [-2.4, 7.7]], 0.026, 'leather', LEATHER);
      belt(K, W.trunk, B, B.tAt(y), 0.032, 'leather', LEATHER, { off: 0.017 });
      patch(K, W.skirt, A, 0.05, 1.5, 0.2, 0.11, 0.012, 'leather', '@apron', { gloss: 0.9 });
      // pitch keys stand up out of the pocket like spanners
      for (const [a, l, tilt] of [[-0.24, 0.12, 0.1], [0.0, 0.15, -0.06], [0.2, 0.11, 0.12]])
        hang(K, W.skirt, A, a, 1.18, 0.016, () => {
          tress(K, [[0, 0.02, 0, 0.005], [tilt * -l, -l * 0.62, 0, 0.005]], { mat: 'brass', tint: null, cols: 5 });
          for (const s of [-1, 1]) tress(K, [[tilt * -l, -l * 0.62, 0, 0.005], [tilt * -l + s * 0.016, -l * 0.72, 0, 0.0055], [tilt * -l + s * 0.017, -l * 1.12, 0, 0.005]], { mat: 'brass', tint: null, cols: 5 });
        });
      neckRoll(K, rig, W, { tint: '@scarf', r: 0.092, fat: 0.034, sag: 0.045, y: -0.012, lump: 0.2 });
      necklace(K, rig, W, { z: 0.1 });
      // the flask that is never empty
      strap(K, W.trunk, B, [[-1.75, 6.3], [-0.9, 5.3], [-0.2, 4], [0.7, 2.6], [1.35, 1.6]], 0.022, 'leather', DARK, { off: 0.018 });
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
  const rim = edge([[0, 27], [30, 24], [58, 10], [80, 2], [100, -5], [130, -30], [180, -38]]);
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
        shell(K, F, { mat: 'cloth', tint: '@headscarf', weave: 1, gloss: 1, rim, thick: (a, t) => 0.95 + 0.4 * hump(t, 1, 0.3), locks: K.n(9, 7), lock: 0.3, dark: 0.5, jag: 0, rows: K.n(6, 4) });
        // a few curls that got out
        const curl = (x, y, r) => [x, y, F.front(x, y) + 0.35, r, r * 0.8];
        tress(K, [curl(-6.0, 3.4, 0.35), curl(-4.4, 5.4, 0.95), curl(-2.2, 6.3, 1.15), curl(0.4, 6.6, 1.2), curl(2.9, 6.1, 1.1), curl(5.0, 4.8, 0.85), curl(6.2, 3.2, 0.3)], {
          bone: I.head,
          sub: K.fine ? 2 : 1,
          front: [0, 0, 1],
          push: (a, q) => Math.sin(q * 6.2 + a) * 0.12,
          paint: (a, q) => 0.75 + 0.35 * Math.sin(q * 6.2 + a),
        });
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
      const B = trunk(K, rig, W, { tint: '@dress', ease: 0.012, belly: 0.05, chest: 0.055, wide: 1.1, deep: 1.12, hips: 1.02, waist: 1.02, from: 'hips', push: (a, q) => folds(a, 6, 2) * 0.003 * hump(q, 2, 1.6) });
      const y = rig.J.spine[1] + 0.05 * t;
      const S = fit(B, y, 0.004);
      skirt(K, rig, W, { ...S, hem: 0.3 * t, wHem: 0.34 * t, fHem: 0.3 * t, kHem: 0.33 * t, tint: '@dress', bell: 0.55, fold: 0.022, n: 8, lining: '@dress' });
      apron(K, rig, W, { ...fit(B, y, 0.013), hem: 0.4 * t, wHem: 0.335 * t, fHem: 0.302 * t, kHem: 0.33 * t, tint: '@apron', bell: 0.55, fold: 0.018, n: 8, wide: 1.25 });
      panel(K, W.trunk, B, { a: (v) => [-0.78 + v * 0.1, 0.78 - v * 0.1], t: [B.tAt(y) - 0.15, 4.75], tint: '@apron', off: 0.012 });
      belt(K, W.trunk, B, B.tAt(y), 0.045, 'cloth', '@apron', { off: 0.02 });
      strap(K, W.trunk, B, [[0.5, 4.7], [0.62, 5.8], [1.2, 7.0], [2.2, 7.3], [2.9, 6.0]], 0.045, 'cloth', '@apron', { off: 0.006 });
      strap(K, W.trunk, B, [[-0.5, 4.7], [-0.62, 5.8], [-1.2, 7.0], [-2.2, 7.3], [-2.9, 6.0]], 0.045, 'cloth', '@apron', { off: 0.006 });
      // a bow behind
      for (const s of [-1, 1]) hang(K, W.trunk, B, Math.PI, B.tAt(y), 0.03, () => tress(K, [[0, 0, 0, 0.014, 0.012], [s * 0.05, 0.03, 0.012, 0.03, 0.012], [s * 0.1, 0.012, 0.006, 0.012, 0.01]], { tint: '@apron', weave: 1, gloss: 1 }));
      collar(K, rig, W, { tint: '@collar', h: 0.03, r: 0.08, flare: 1.32, front: 0.25, lean: 0.25 });
      sleeves(K, rig, W, { tint: '@dress', ease: 0.022, r: 1.16, to: -0.03, roll: true, cap: 1.12 });
      sleeves(K, rig, W, { mat: 'skin', tint: '@skin', r: 1.36, from: rig.L1 - 0.1, wrinkle: 0, lip: 0.001 });
      hands(K, rig, W, { fat: 1.22 });
      legs(K, rig, W, { tint: '@stockings', ease: 0.004, r: 1.15 });
      boots(K, rig, W, { tint: 0x33241d, fat: 1.12, shaft: 0.05, size: 0.98 });
      // a tea towel over the shoulder
      strap(K, W.trunk, B, [[0.55, 4.6], [0.62, 5.6], [1.05, 7.0], [2.0, 7.05], [2.7, 5.6], [2.75, 4.4]], 0.09, 'cloth', '@apron', { off: 0.014, thick: 0.007, paint: (r, c) => ((r + (c > 3 ? 1 : 0)) % 5 === 1 ? 0.55 : 1) });
    },
  };
}

// ---- Achterberg: a long slouch in a flight suit ------------------------------------------------------------------------------
export function achterberg() {
  const rim = edge([[0, 28], [25, 27], [50, 16], [70, 2], [95, -16], [130, -36], [180, -42]]);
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
          const at = [[2.0, -2.9], [3.0, -3.5], [4.1, -2.8], [3.7, -4.2], [5.0, -3.6], [1.0, -2.1], [2.5, -4.6], [-0.3, -1.6], [-1.7, -2.8], [-2.8, -3.4], [-3.9, -2.7], [-3.4, -4.4], [-4.8, -3.5], [-2.2, -4.5], [0.5, -3.1]];
          for (const [x, y] of at) {
            const z = F.front(x, y);
            K.frameAt(facing([x, y, z + 0.05], [x * 0.12, 0.02, 1]), () => {
              const r = 0.2 + 0.07 * Math.sin(x * 7);
              K.cap('skin', Array.from({ length: 6 }, (_, i) => [Math.sin((-i / 5) * 6.283) * r, Math.cos((-i / 5) * 6.283) * r, 0]), [0, 0, 1], { tint: '@freckle', end: 1 });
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
      const B = trunk(K, rig, W, { tint: '@suit', ease: 0.022, chest: 0.018, waist: 0.98, hips: 0.98, seams: [0, 1.2, -1.2], push: (a, q) => folds(a, 5, 1) * 0.004 * hump(q, 2.4, 2.4), paint: front, lip: [0.006, 0] });
      legs(K, rig, W, { tint: '@suit', ease: 0.024, tuck: 0.17 });
      boots(K, rig, W, { tint: 0x5b3b28, shaft: 0.17, r: 1.12, fat: 1.08, turn: '@fleece', turnMat: 'felt' });
      sleeves(K, rig, W, { tint: '@suit', ease: 0.018, cuff: { tint: '@hide', mat: 'leather', h: 0.045 } });
      hands(K, rig, W);
      belt(K, W.trunk, B, 3, 0.04, 'leather', LEATHER, { off: 0.007 });
      hang(K, W.trunk, B, 0, 3, 0.012, () => K.box('brass', { at: [0, -0.022, 0], size: [0.05, 0.044, 0.01], r: 0.004 }));
      // sheepskin collar, big enough to hide in
      neckRoll(K, rig, W, { mat: 'felt', tint: '@fleece', r: 0.112, fat: 0.05, sag: 0.075, jut: 0.2, lump: 0.22, y: 0.012, tall: 1.05, cols: K.n(20, 12), tube: K.n(9, 6), seed: 3 });
      patch(K, W.trunk, B, 0.62, 5.0, 0.085, 0.075, 0.008, 'cloth', '@patch');
      patch(K, W.trunk, B, -0.62, 4.7, 0.09, 0.1, 0.012, 'cloth', '@suit');
      button(K, W.trunk, B, -0.62, 5.0, 0.008, 'brass', null, { off: 0.012 });
      const LG = legsPockets(K, rig, W, '@suit');
      void LG;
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

// ---- Captain Stroud: a ruler in an oxide coat -----------------------------------------------------------------------------------------
export function stroud() {
  const rim = edge([[0, 27], [20, 27], [38, 23], [52, 17], [64, -1], [76, -8], [88, 0], [104, 1], [125, -22], [180, -31]]);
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
        shell(K, F, { rim, thick: (a, t) => 0.55 + 1.5 * hump(t, 0.55, 0.6) * Math.max(0, 0.35 + 0.65 * Math.cos(a)), locks: K.n(13, 8), lock: 0.75, sweep: 0.9, jag: 5, fade: (a) => 0.45 * (1 - hump(Math.abs(a), 0, 1.2)), rows: K.n(6, 5) });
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
      const B = trunk(K, rig, W, { tint: '@coat', ease: 0.014, chest: 0.018, waist: 0.92, from: 'belly', seams: [1.35, -1.35, 2.5, -2.5], seamW: 0.04 });
      const y = rig.J.spine[1] + 0.04 * t;
      skirt(K, rig, W, { ...fit(B, y, 0.006), hem: 0.33 * t, wHem: 0.25 * t, fHem: 0.2 * t, kHem: 0.235 * t, tint: '@coat', lining: '@lining', gap: 0.07, fold: 0.016, n: 6, bell: 0.75 });
      belt(K, W.trunk, B, B.tAt(y) + 0.06, 0.05, 'leather', DARK, { off: 0.012, gloss: 0.7 });
      hang(K, W.trunk, B, 0, B.tAt(y) + 0.06, 0.016, () => turned(K, 'brass', [[0.03, -0.004], [0.031, 0.006], [0.022, 0.011]], { seg: K.n(12, 8) }));
      // two columns of buttons on a lapped front
      panel(K, W.trunk, B, { a: () => [-0.5, 0.42], t: [B.tAt(y), 5.6], tint: '@coat', off: 0.006, rows: K.n(5, 3) });
      for (const a of [-0.38, 0.3]) for (const q of [2.35, 3.25, 4.15, 5.1]) button(K, W.trunk, B, a * (1 + (q - 3) * 0.05), q, 0.0115, 'brass', null, { off: 0.008, dome: 0.004 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.008 });
      boots(K, rig, W, { tint: 0x241d1a, shaft: 0.27, gloss: 0.5, heel: 0.024 });
      sleeves(K, rig, W, { tint: '@coat', ease: 0.012, cuff: { tint: '@lining', h: 0.085, off: 0.007, flare: 1.1 } });
      hands(K, rig, W, { mat: 'leather', tint: '@glove', fat: 1.08, gloss: 0.8 });
      // the tall brass gorget, and the cape that hangs from it on one side
      collar(K, rig, W, { mat: 'brass', h: 0.082, r: 0.077, flare: 1.17, lean: 0.17, lip: 0.005, cols: K.n(20, 12) });
      K.hangOn(W.trunk, () => shieldPlate(K, rig));
      cape(K, rig, W, { arc: [0.42, 3.0], hem: rig.J.hips[1] - 0.1 * t, over: 0.195, tint: '@cape', lining: '@capeLining', fold: 0.03, n: 6, flare: 0.05 });
      strap(K, W.trunk, B, [[0.62, 6.1], [0.1, 5.75], [-0.55, 6.1]], 0.012, 'brass', null, { off: 0.016, thick: 0.007, sub: 4, paint: (r) => (r % 2 ? 0.55 : 1) });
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
  for (const [v, off] of [[0, 0.004], [0.12, 0.012], [0.5, 0.014], [0.9, 0.012], [1, 0.002]])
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
  const rim = edge([[0, 31], [16, 36], [32, 33], [48, 20], [62, 2], [74, -8], [88, 0], [104, -2], [126, -30], [180, -40]]);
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
      skirt(K, rig, W, { ...fit(B, y, 0.004), hem: 0.3 * t, wHem: 0.235 * t, fHem: 0.2 * t, kHem: 0.26 * t, tint: '@coat', lining: '@lining', gap: 0.32, fold: 0.018, n: 5, bell: 0.7 });
      // lapels of the lining colour rolled back over the chest
      for (const s of [-1, 1]) panel(K, W.trunk, B, { a: (v) => (s > 0 ? [0.1 + v * 0.1, 0.24 + v * 0.62] : [-0.24 - v * 0.62, -0.1 - v * 0.1]), t: [1.2, 5.7], tint: '@lining', off: 0.009, cols: 3, rows: K.n(5, 3) });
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
        tress(K, [[0, 0, 0.012, 0.024, 0.014], [0.006, -0.04, 0.014, 0.034, 0.013], [-0.004, -0.085, 0.006, 0.03, 0.008]], { tint: '@cravat', weave: 1, gloss: 1 });
        tress(K, [[0, -0.062, 0.028, 0.0024], [0, -0.035, 0.03, 0.0024]], { mat: 'brass', tint: null, cols: 4 });
        for (const s of [-1, 1]) tress(K, [[0, -0.035, 0.03, 0.0024], [s * 0.007, -0.028, 0.03, 0.0026], [s * 0.007, -0.006, 0.03, 0.0024]], { mat: 'brass', tint: null, cols: 4 });
      });
    },
  };
}

// ---- Cantor Obuya: a flat-top full of numbers ---------------------------------------------------------------------------------------------------
export function obuya() {
  const rim = edge([[0, 24], [22, 24], [40, 20], [52, 14], [64, -1], [74, -6], [88, 1], [104, 0], [130, -22], [180, -27]]);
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
          tress(K, [[x, F.g.ear.y + 3.4, 6.2, 0.07], [x, F.g.ear.y + 3.2, 5.0, 0.34], [x - 0.4, F.g.ear.y + 2.6, -5.0, 0.34]], { mat: 'enamel', tint: 0xd9a441, cols: 6, gloss: 1 });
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
      for (const s of [-1, 1]) panel(K, W.trunk, B, { a: (v) => (s > 0 ? [0.03 + v * 0.36, 0.14 + v * 0.66] : [-0.14 - v * 0.66, -0.03 - v * 0.36]), t: [2.8, 6.2], tint: '@coat', off: 0.012, cols: 3, paint: () => 0.85 });
      strap(K, W.trunk, B, [[0, 6.5], [0.02, 5.6], [0, 4.4], [0.01, 3.4]], 0.036, 'cloth', '@tie', { off: 0.009, thick: 0.004 });
      for (const q of [1.0, 1.9, 2.7]) button(K, W.trunk, B, 0.06, q, 0.009, 'enamel', 0x2a2522, { off: 0.003 });
      collar(K, rig, W, { tint: '@shirt', h: 0.032, r: 0.064, flare: 1.12, front: 0.22, lean: 0.15 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.012, r: 0.92 });
      boots(K, rig, W, { tint: 0x5a3626, size: 0.98, gloss: 0.7 });
      sleeves(K, rig, W, { tint: '@coat', ease: 0.01, r: 0.95, cuff: { tint: '@shirt', h: 0.02, off: -0.003, past: 0.014, flare: 1 } });
      hands(K, rig, W, { fat: 0.92 });
      // chart tube slung across the back
      strap(K, W.trunk, B, [[-1.9, 6.0], [-0.95, 5.6], [-0.3, 4.4], [0.45, 2.9], [1.2, 1.6], [2.2, 1.0]], 0.02, 'leather', LEATHER, { off: 0.014 });
      hang(K, W.trunk, B, Math.PI, 3.6, 0.045, () => {
        const tube = [[-0.17, -0.2], [0.2, 0.24]];
        tress(K, [[...tube[0], 0, 0.036], [...tube[1], 0, 0.036]], { mat: 'leather', tint: 0x8a5a36, cols: K.n(10, 7), front: [0, 0, 1] });
        for (const [k, r] of [[0.02, 0.0395], [0.93, 0.0395]]) tress(K, [0, 0.055].map((d) => [tube[0][0] + 0.37 * (k + d), tube[0][1] + 0.44 * (k + d), 0, r]), { mat: 'brass', tint: null, cols: K.n(10, 7), front: [0, 0, 1] });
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

// ---- Caesura: very small, very still ----------------------------------------------------------------------------------------------------------------
export function caesura() {
  const rim = edge([[0, 32], [12, 28], [34, 20], [56, 6], [74, -4], [96, -16], [130, -30], [180, -36]]);
  const T = [[0, 1.17, -0.125], [0, 0.93, -0.165], [0, 0.69, -0.16]];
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
        shell(K, F, { rim, crown: [-0.2, 0], thick: (a, t) => 0.55 + 0.5 * hump(t, 0.5, 0.7) + 0.9 * hump(Math.abs(a), Math.PI, 1.2) * t, locks: K.n(13, 8), lock: 0.6, jag: 3, rows: K.n(6, 4) });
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
    manner: { stoop: 0.1, sway: 0.5, width: 0.75, toes: 0.08, bounce: 0.35, elbows: 0.1, tempo: 0.8, stride: 0.72, still: 0.2, clasp: true, soft: true },
    tail: { drag: 2.6 },
    build(K, rig, W, F) {
      const t = rig.t;
      const quilt = (a, q) => 0.007 * Math.abs(Math.sin(q * 3.1)) ** 0.6 - 0.004;
      const B = trunk(K, rig, W, { tint: '@smock', ease: 0.02, from: 'hips', push: quilt, sub: 3, paint: (a, q) => 0.62 + 0.38 * Math.abs(Math.sin(q * 3.1)) ** 0.5 });
      const y = rig.J.spine[1];
      skirt(K, rig, W, { ...fit(B, y, 0.004), hem: 0.5 * t, wHem: 0.225 * t, fHem: 0.2 * t, kHem: 0.215 * t, tint: '@smock', lining: '@smock', fold: 0.012, n: 6 });
      legs(K, rig, W, { tint: '@trousers', ease: 0.018, bag: 0.4 });
      boots(K, rig, W, { mat: 'felt', tint: '@slippers', fat: 1.05, heel: 0.008, sole: 0x3a3230, size: 0.98 });
      sleeves(K, rig, W, { tint: '@smock', ease: 0.018, cuff: { tint: '@smock', h: 0.03, off: 0.004 } });
      hands(K, rig, W, { fat: 0.9 });
      // shawl: a cape all the way round, crossed in front, with a fringe
      cape(K, rig, W, { arc: [-Math.PI, Math.PI], hem: rig.J.spine[1] + 0.05 * t, over: 0.19, tint: '@shawl', cols: K.n(24, 14), n: 6, fold: 0.012, weights: W.shawl, y: 0.02 });
      neckRoll(K, rig, W, { tint: '@shawl', r: 0.078, fat: 0.024, sag: 0.05, lump: 0.16, y: 0.0 });
      hang(K, W.trunk, B, 0.12, 5.6, 0.052, () => turned(K, 'brass', [[0.017, -0.004], [0.018, 0.004], [0.012, 0.008]], { seg: K.n(10, 7) }));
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
      tress(K, [[e[0], e[1] + 0.006, e[2], 0.012], [e[0], e[1] - 0.012, e[2], 0.012]], { tint: '@shawl', cols: 6 });
      tress(K, [[e[0], e[1] - 0.012, e[2], 0.009], [e[0], e[1] - 0.05, e[2], 0.013], [e[0], e[1] - 0.09, e[2], 0.002]], { cols: 6 });
    },
  );
}
export { defenders, ring };

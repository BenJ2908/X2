// Twelve ordinary people who work on the station. Every job and every Verger is one of them in different clothes, so a crowd is a
// crowd and not a row of the same man. person(i, { hat }) returns { rig, face, style, paints, manner, cut }.
import { I } from '../body/rig.js';
import { hump, ease } from './shape.js';
import { face, sideOf, skinPaints } from './head.js';
import { blob, curls, edge, egg, shell, tress, tuft, under } from './hair.js';
import { hoops, specs } from './gear.js';

// ---- hair -------------------------------------------------------------------------------------------------------
const SHORT = edge([
  [0, 28],
  [22, 28],
  [40, 22],
  [54, 14],
  [66, -1],
  [76, -8],
  [88, 0],
  [104, 1],
  [126, -24],
  [180, -33],
]);
const BACK = edge([
  [0, 31],
  [30, 27],
  [54, 13],
  [72, -3],
  [88, 1],
  [106, -8],
  [136, -30],
  [180, -38],
]);

/** o: shell options on top of an ordinary short cut. */
const crop = (o = {}) => ({
  hides: under(o.rim || SHORT, 8),
  hair: (K, F) =>
    shell(K, F, {
      rim: SHORT,
      thick: (a, t) => 0.42 + 0.7 * hump(t, 0.6, 0.6) * Math.max(0.2, Math.cos(a)),
      locks: K.n(12, 8),
      lock: 0.5,
      jag: 4,
      sweep: 0.5,
      rows: K.n(6, 4),
      ...o,
    }),
});
/** Cut with clippers: colour more than shape. */
const shaved = (o = {}) => ({
  hides: under(SHORT, 11),
  hair: (K, F) =>
    shell(K, F, {
      rim: SHORT,
      mat: 'felt',
      weave: 1,
      gloss: 1,
      thick: () => 0.14,
      locks: K.n(10, 7),
      lock: 0,
      jag: 1,
      dark: 0.1,
      fade: () => 0.6,
      rows: K.n(5, 4),
      ...o,
    }),
});
/** Short and springy, flat at the sides. */
const springy = (high = 1.5) =>
  shaved({
    fade: (a) => 0.15 + 0.5 * ease(0.6, 1.2, Math.abs(a)),
    thick: (a, t) => 0.16 + high * ease(0.72, 0.4, t),
    bump: (a, t) => 0.2 * Math.sin(a * 13 + t * 22) * Math.sin(t * 27 - a * 5) * ease(0.85, 0.4, t),
    rows: 8,
  });
const parted = (o = {}) =>
  crop({
    crown: [-0.1, 0.42],
    sweep: 1.1,
    thick: (a, t) => 0.55 + 1.15 * hump(t, 0.62, 0.5) * Math.max(0.15, Math.cos(a + 0.5)),
    lock: 0.65,
    ...o,
  });
const slick = (o = {}) => {
  const rim = edge([
    [0, 30],
    [16, 33],
    [32, 29],
    [48, 17],
    [62, 1],
    [74, -8],
    [88, 0],
    [104, -2],
    [126, -29],
    [180, -37],
  ]);
  return crop({ rim, crown: [-0.4, 0], sweep: 0, lock: 0.4, thick: (a, t) => 0.6 + 0.7 * hump(t, 0.75, 0.8) * Math.abs(Math.cos(a / 2)), ...o });
};
/** A straight bob with a fringe. */
const bob = (o = {}) => {
  const rim = edge([
    [0, 14],
    [26, 13],
    [42, 3],
    [54, -26],
    [74, -45],
    [110, -52],
    [180, -54],
  ]);
  return {
    hides: under(rim, 14),
    hair: (K, F) =>
      shell(K, F, {
        rim,
        thick: (a, t) => 0.75 + 0.95 * ease(0.35, 0.95, t) * ease(0.5, 1.2, Math.abs(a)),
        shape: (p, a, t) => {
          // hangs straight down past the ear instead of following the jaw
          const k = ease(0.62, 1, t) * ease(0.7, 1.1, Math.abs(a));
          p[0] += Math.sign(p[0]) * Math.max(0, 7.9 - Math.abs(p[0])) * k * Math.abs(Math.sin(a));
          p[2] -= Math.max(0, p[2] + 9.2) * k * Math.max(0, -Math.cos(a));
          return p;
        },
        locks: K.n(12, 8),
        lock: 0.35,
        jag: 1.5,
        rows: K.n(8, 5),
        ...o,
      }),
  };
};
const pulledBack = (K, F, o) =>
  shell(K, F, {
    rim: BACK,
    crown: [-0.75, 0],
    thick: (a, t) => 0.5 + 0.35 * hump(t, 0.6, 0.6),
    locks: K.n(12, 8),
    lock: 0.35,
    jag: 2,
    rows: K.n(6, 4),
    ...o,
  });
const bun = (at = [0, 5.2, -12.2], r = 3.4) => ({
  hides: under(BACK, 8),
  hair(K, F) {
    pulledBack(K, F);
    const f = (x, y, z) => egg(x, y, z, ...at, r, r * 0.86, r) - 0.22 * Math.sin(Math.atan2(y - at[1], x) * 2 + Math.hypot(x, y - at[1]) * 3.2);
    blob(K, {
      at,
      f,
      far: 7,
      cols: K.n(13, 8),
      rows: K.n(7, 5),
      shade: (p) => 0.8 + 0.25 * Math.sin(Math.atan2(p[1] - at[1], p[0]) * 2 + Math.hypot(p[0], p[1] - at[1]) * 3.2),
    });
  },
});
const tail = () => ({
  hides: under(BACK, 8),
  hair(K, F) {
    pulledBack(K, F);
    tress(
      K,
      [
        [0, 5.8, -9.6, 1.1],
        [0, 6.2, -12.2, 1.5],
        [0.4, 2.6, -14.6, 2.1],
        [0.2, -3.2, -14.4, 1.9],
        [-0.6, -8.4, -13.2, 1.2],
        [-1.0, -11.2, -12.6, 0.2],
      ],
      {
        bone: I.head,
        cols: K.n(8, 5),
        sub: K.fine ? 2 : 1,
        push: (a, t) => 0.13 * Math.sin(a * 4 + t * 2.2),
        paint: (a, t) => 0.8 + 0.25 * Math.sin(a * 4 + t * 2.2),
      },
    );
    tress(
      K,
      [
        [0, 6.1, -10.6, 1.5],
        [0, 6.3, -11.6, 1.5],
      ],
      { bone: I.head, mat: 'cloth', tint: '@tie', weave: 1, gloss: 1, cols: K.n(8, 5) },
    );
  },
});
/** Plaits pinned over the top like a hairband. */
const crowned = () => ({
  hides: under(BACK, 8),
  hair(K, F) {
    pulledBack(K, F, { crown: [-0.2, 0] });
    const n = K.n(15, 9);
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const a = -1.75 + (3.5 * i) / n;
      return [
        Math.sin(a) * 8.6,
        2.6 + Math.cos(a) * 9.6,
        -1.4 - 0.9 * Math.cos(a) + (i % 2 ? 0.25 : -0.25),
        (i % 2 ? 1.5 : 1.12) * (0.65 + 0.35 * Math.cos(a * 0.8)),
        1.15,
      ];
    });
    tress(K, pts, { bone: I.head, cols: K.n(7, 5), front: [0, 0, 1], paint: (a, t) => (Math.round(t) % 2 ? 1.08 : 0.62) });
  },
});
const curly = (o = {}) => {
  const rim = edge([
    [0, 28],
    [28, 25],
    [52, 12],
    [70, -2],
    [95, -14],
    [130, -34],
    [180, -40],
  ]);
  const at = [0, 4.4, -2.0];
  const c = curls(at, 34, 0.42, o.high ?? 1.35);
  return {
    hides: under(rim, 11),
    hair: (K) => {
      const f = (x, y, z) => Math.max(egg(x, y, z, 0, 4.7, -2.2, 8.9, 7.7, 9.0) - c(x, y, z), z * 0.78 - y * 0.6 - 1.4 - c(x, y, z) * 0.5);
      blob(K, { at, f, far: 15, cols: K.n(26, 15), rows: K.n(13, 8), gloss: 0.8, shade: (p) => 0.45 + 0.42 * c(...p) });
    },
  };
};
const bald = () => {
  const rim = edge([
    [60, 0],
    [84, 1],
    [104, 0],
    [128, -26],
    [180, -34],
  ]);
  const top = edge([
    [60, 8],
    [84, 16],
    [110, 22],
    [150, 18],
    [180, 14],
  ]);
  return {
    hair: (K, F) =>
      shell(K, F, {
        arc: [60, 300],
        rim,
        top,
        thick: (a, t) => 0.25 + 0.7 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)),
        locks: K.n(9, 6),
        lock: 0.45,
        rows: K.n(3, 2),
      }),
  };
};

// ---- beards --------------------------------------------------------------------------------------------------------
const walrus =
  (k = 1) =>
  (K, F) =>
    tuft(
      K,
      F,
      [
        [0.15, F.my + 1.5, 0.5 * k, 0.5],
        [1.5, F.my + 1.25, 0.9 * k, 0.6],
        [3.0, F.my + 0.3, 0.9 * k, 0.5],
        [4.1, F.my - 1.3, 0.35, 0.3],
      ],
      { deep: 0.9 },
    );
const pencil = (K, F) =>
  tuft(
    K,
    F,
    [
      [0.35, F.my + 1.5, 0.2, 0.12],
      [1.6, F.my + 1.45, 0.34, 0.15],
      [3.1, F.my + 0.75, 0.12, 0.1],
    ],
    { deep: 0.6 },
  );
function goatee(K, F) {
  walrus(0.62)(K, F);
  tuft(
    K,
    F,
    [
      [3.6, F.my - 0.4, 0.3, 0.2],
      [3.4, F.my - 2.2, 0.55, 0.2],
      [2.1, F.cy + 0.2, 0.9, 0.3],
      [0.2, F.cy - 0.9, 1.2, 0.4],
    ],
    { deep: 0.7 },
  );
}
function full(K, F) {
  walrus(0.85)(K, F);
  const s = (y, z, out) => [sideOf(F, y, z) + out, y, z];
  K.hangOn(I.jaw, () =>
    K.both(() => {
      const wave = {
        cols: K.n(9, 6),
        sub: K.fine ? 2 : 1,
        push: (a, t) => 0.16 * Math.sin(a * 4 + t * 3),
        paint: (a, t) => 0.82 + 0.24 * Math.sin(a * 4 + t * 3),
      };
      tress(
        K,
        [
          [...s(-0.6, 0.6, -0.25), 0.3, 0.9],
          [...s(-4, 1.2, -0.1), 0.75, 1.7],
          [...s(-8, 2.4, 0), 1.15, 2.2],
          [4.4, F.cy - 0.2, 5.4, 1.7, 2.1],
          [2.2, F.cy - 1.4, 7.6, 1.8, 2.0],
          [0.1, F.cy - 1.9, 8.4, 1.9, 1.9],
        ],
        wave,
      );
      tress(
        K,
        [
          [4.1, F.my - 0.6, F.front(4.1, F.my - 0.6) - 0.1, 0.5],
          [3.5, F.my - 2.3, F.front(3.5, F.my - 2.3) + 0.2, 1.1],
          [1.6, F.cy + 0.6, F.front(1.6, F.cy + 0.6) + 0.3, 1.2],
          [0, F.cy + 0.5, F.front(0, F.cy + 0.5) + 0.4, 1.0],
        ],
        wave,
      );
    }),
  );
}

// ---- the twelve -------------------------------------------------------------------------------------------------------
const FOLK = [
  // Bea: square, amused, going grey
  () => ({
    rig: { tall: 0.965, shoulder: 1.04, hip: 1.12, hand: 1.16, head: 1.19, neck: 0.8 },
    face: {
      jaw: 1.02,
      width: 1.03,
      square: 2.4,
      fat: 0.45,
      age: 0.35,
      brow: { r: 0.85, y: 2.5 },
      nose: { tip: -4.3, out: 2.4, w: 2.0, ball: 1.4, bridge: 0.8 },
      mouth: { w: 3.0, y: -7.7, smile: 0.4, up: 0.6, low: 0.75 },
      chin: { w: 2.2, y: -10.9 },
      neck: { r: 5 },
    },
    style: { ...springy(0.9), brows: { w: 0.5, rise: 0.5, drop: 0.5 }, blush: 0.3 },
    paint: [0x6f4632, 0x5a5552, { iris: 0x2f1c11, brow: 0x2b2320 }],
    cut: { belly: 0.03, chest: 0.045 },
    manner: { sway: 1.2, stoop: 0.05, fold: true },
  }),
  // Tam: all ears and good intentions
  () => ({
    rig: { tall: 1.03, leg: 1.04, shoulder: 0.93, hip: 0.9, hand: 1.18, head: 1.15, neck: 1.2 },
    face: {
      jaw: 0.88,
      width: 0.95,
      square: 2.1,
      brow: { r: 0.7, out: -0.2, y: 2.6 },
      nose: { tip: -4.5, out: 2.9, w: 1.5, ball: 1.2, bridge: 0.6, up: 0.4 },
      mouth: { w: 2.9, y: -7.6, smile: 0.45 },
      chin: { w: 1.7, h: 1.2, y: -10.7, out: -0.3 },
      eye: { r: 1.8, up: 26, low: -26 },
      ear: { s: 1.32, out: 1.05 },
      neck: { r: 3.8 },
    },
    style: { ...parted(), brows: { w: 0.45, rise: 0.7, drop: 0.5 }, blush: 1 },
    paint: [0xe9bb9c, 0xb08648, { iris: 0x5d7c92 }],
    cut: {},
    manner: { bounce: 1.3, sway: 0.9, toes: 0.05, tempo: 1.08 },
  }),
  // Lin: exact fringe, exact opinions
  () => ({
    rig: { tall: 0.945, shoulder: 0.92, hip: 0.95, hand: 1.08, head: 1.18, neck: 0.95 },
    face: {
      jaw: 0.94,
      width: 1.0,
      square: 2.1,
      brow: { r: 0.6, out: -0.4, y: 2.8 },
      nose: { tip: -4.0, out: 2.0, w: 1.45, ball: 0.95, bridge: 0.45 },
      mouth: { w: 2.4, y: -7.4, smile: 0.05 },
      chin: { w: 1.8, y: -10.6 },
      eye: { r: 1.76, up: 20, low: -24, tilt: 6, x: 3.4 },
      ear: { s: 0.95 },
      neck: { r: 3.9 },
    },
    style: { ...bob(), brows: { w: 0.42, in: 1.5, out: 5.4, rise: 0.4, drop: 0.35 }, blush: 0.5 },
    paint: [0xe3b48c, 0x1c1817, { iris: 0x2a1a12 }],
    cut: { chest: 0.022, waist: 0.95 },
    manner: { bounce: 0.7, sway: 0.7, stoop: 0, tempo: 1.1, fold: true },
  }),
  // Osk: a beard with a man behind it
  () => ({
    rig: { tall: 1.02, shoulder: 1.12, hip: 1.05, hand: 1.24, head: 1.21, neck: 0.65 },
    face: {
      jaw: 1.08,
      width: 1.03,
      square: 2.6,
      age: 0.6,
      brow: { r: 1.15, out: 0.25, y: 2.25, drop: 0.6 },
      nose: { tip: -4.8, out: 3.1, w: 1.85, ball: 1.5, bridge: 0.9, hump: 0.2 },
      mouth: { w: 2.6, y: -8.1, smile: 0.1 },
      eye: { r: 1.6, up: 21, low: -25, tilt: -2 },
      ear: { s: 1.15 },
      neck: { r: 5.6 },
    },
    style: {
      ...crop({ lock: 0.6 }),
      beard: full,
      brows: { w: 0.75, thick: 0.75, in: 1.1, out: 5.8, rise: 0.4, drop: 0.7, mat: 'cloth', tint: '@hair' },
      blush: 0.7,
    },
    paint: [0xdba487, 0x6f6660, { iris: 0x5a6f70 }],
    cut: { belly: 0.06, chest: 0.02, wide: 1.05, deep: 1.05 },
    manner: { sway: 1.5, stoop: 0.12, width: 1.15, elbows: 0.28, fold: true },
  }),
  // Priya: runs the shift whoever's name is on the door
  () => ({
    rig: { tall: 0.985, shoulder: 0.95, hip: 1.02, hand: 1.1, head: 1.16, neck: 1.0 },
    face: {
      jaw: 0.95,
      width: 0.98,
      square: 2.2,
      age: 0.15,
      brow: { r: 0.8, out: 0, y: 2.5 },
      nose: { tip: -4.7, out: 3.1, w: 1.45, ball: 1.0, bridge: 0.75, hump: 0.35 },
      mouth: { w: 2.7, y: -7.9, smile: 0.2, low: 0.62 },
      chin: { w: 1.9, y: -11 },
      eye: { r: 1.8, up: 24, low: -26, tilt: 3 },
      neck: { r: 4 },
    },
    style: { ...bun(), brows: { w: 0.52, in: 1.1, out: 5.7, rise: 0.55, drop: 0.55 }, blush: 0.4 },
    paint: [0xa9755a, 0x1d1613, { iris: 0x33200f }],
    cut: { chest: 0.036, waist: 0.95 },
    manner: { stoop: -0.01, sway: 1, tempo: 1.08, hip: 0.4 },
  }),
  // Juno: built like the thing he guards
  () => ({
    rig: { tall: 1.045, shoulder: 1.18, hip: 1.0, hand: 1.24, head: 1.16, neck: 0.75 },
    face: {
      jaw: 1.1,
      width: 1.02,
      square: 2.9,
      brow: { r: 1.1, out: 0.2, y: 2.3, drop: 0.5 },
      nose: { tip: -4.5, out: 2.6, w: 2.0, ball: 1.35, bridge: 0.85 },
      mouth: { w: 2.9, y: -7.9, smile: 0, up: 0.55, low: 0.72 },
      chin: { w: 2.5, h: 1.7, y: -11.4, out: 0.2 },
      eye: { r: 1.66, up: 20, low: -24 },
      ear: { s: 1.0, out: 0.4 },
      neck: { r: 5.8 },
    },
    style: { ...shaved(), beard: goatee, brows: { w: 0.6, in: 1.1, out: 5.6, rise: 0.2, drop: 0.3 }, blush: 0.2 },
    paint: [0x56372a, 0x191311, { iris: 0x24140c }],
    cut: { chest: 0.04, wide: 1.05 },
    manner: { sway: 1.1, stoop: 0.03, width: 1.12, elbows: 0.3, tempo: 0.94 },
  }),
  // Mags: retired twice
  () => ({
    rig: { tall: 0.92, leg: 0.96, shoulder: 0.95, hip: 1.12, hand: 1.14, head: 1.22, neck: 0.75 },
    face: {
      jaw: 1.0,
      width: 1.03,
      square: 2.0,
      fat: 0.55,
      age: 0.65,
      brow: { r: 0.65, out: -0.3, y: 2.7 },
      nose: { tip: -4.3, out: 2.6, w: 1.6, ball: 1.25, bridge: 0.55 },
      mouth: { w: 2.6, y: -7.8, smile: 0.35, up: 0.3, low: 0.4 },
      chin: { w: 1.8, y: -10.6 },
      eye: { r: 1.7, up: 22, low: -22, tilt: -3 },
      neck: { r: 4.6 },
    },
    style: {
      ...curly({ high: 1.1 }),
      extras: (K, F) => specs(K, F, { mat: 'enamel', tint: '@specs', r: 2.45 }),
      brows: { w: 0.3, rise: 0.75, drop: 0.7, in: 1.6, out: 5.3 },
      blush: 1,
    },
    paint: [0xe8bda4, 0xe5e0d4, { iris: 0x62839b, brow: 0xb9b0a2 }],
    cut: { belly: 0.045, chest: 0.05 },
    manner: { stoop: 0.17, sway: 1.1, tempo: 1.12, stride: 0.86, clasp: true },
  }),
  // Rafe: thinks there is a mirror
  () => ({
    rig: { tall: 1.01, shoulder: 1.0, hip: 0.9, hand: 1.12, head: 1.13, neck: 1.05 },
    face: {
      jaw: 0.96,
      width: 0.97,
      square: 2.5,
      hollow: 0.3,
      brow: { r: 1.0, out: 0.1, y: 2.35 },
      nose: { tip: -5.0, out: 3.3, w: 1.45, ball: 0.95, bridge: 0.8, hump: 0.45 },
      mouth: { w: 2.6, y: -8.1, smile: 0.3 },
      chin: { w: 2.2, h: 1.6, y: -11.4, out: 0.3 },
      eye: { r: 1.68, up: 19, low: -26, tilt: 2 },
      neck: { r: 4.3 },
    },
    style: { ...slick(), beard: pencil, brows: { w: 0.55, in: 0.9, out: 5.8, rise: 0.35, drop: 0.55 }, blush: 0.4, stubble: 0.35 },
    paint: [0xcb9168, 0x1b1614, { iris: 0x4b3a1e }],
    cut: { waist: 0.96 },
    manner: { sway: 1.2, stoop: -0.03, elbows: 0.2, bounce: 0.9, hip: 0.4 },
  }),
  // Kofi: first job
  () => ({
    rig: { tall: 0.99, leg: 1.03, shoulder: 0.97, hip: 0.9, hand: 1.14, head: 1.17, neck: 1.02 },
    face: {
      jaw: 0.93,
      width: 0.99,
      square: 2.1,
      fat: 0.12,
      brow: { r: 0.75, out: -0.1, y: 2.6 },
      nose: { tip: -4.2, out: 2.3, w: 1.9, ball: 1.3, bridge: 0.65 },
      mouth: { w: 3.2, y: -7.6, smile: 0.55, up: 0.55, low: 0.7 },
      chin: { w: 1.9, y: -10.7 },
      eye: { r: 1.82, up: 26, low: -26 },
      ear: { s: 1.1, out: 0.75 },
      neck: { r: 4.1 },
    },
    style: { ...springy(2.4), brows: { w: 0.45, rise: 0.75, drop: 0.45 }, blush: 0.3 },
    paint: [0x85573f, 0x1a1412, { iris: 0x32190c }],
    cut: {},
    manner: { bounce: 1.4, sway: 1.0, tempo: 1.1 },
  }),
  // Inge: has seen worse, in better weather
  () => ({
    rig: { tall: 1.03, leg: 1.03, shoulder: 1.03, hip: 1.0, hand: 1.14, head: 1.14, neck: 1.0 },
    face: {
      jaw: 0.97,
      width: 0.96,
      square: 2.5,
      long: 0.5,
      brow: { r: 0.85, out: 0.05, y: 2.4 },
      nose: { tip: -5.0, out: 2.9, w: 1.35, ball: 0.9, bridge: 0.65 },
      mouth: { w: 2.6, y: -7.9, smile: 0.1 },
      chin: { w: 2.1, h: 1.6, y: -11.2 },
      eye: { r: 1.7, up: 20, low: -26, tilt: 1 },
      cheek: { r: 1.95 },
      neck: { r: 4.2 },
    },
    style: { ...crowned(), brows: { w: 0.4, rise: 0.3, drop: 0.45 }, blush: 0.9 },
    paint: [0xecc2a6, 0xd2a75c, { iris: 0x5f8aa0, brow: 0xa9854c }],
    cut: { chest: 0.032 },
    manner: { sway: 0.9, stoop: 0, tempo: 1.0, fold: true },
  }),
  // Wen: quiet, sideways, usually right
  () => ({
    rig: { tall: 0.96, shoulder: 0.94, hip: 0.92, hand: 1.1, head: 1.17, neck: 0.95 },
    face: {
      jaw: 0.94,
      width: 1.0,
      square: 2.2,
      hollow: 0.45,
      age: 0.5,
      brow: { r: 0.8, out: -0.1, y: 2.5 },
      nose: { tip: -4.5, out: 2.4, w: 1.7, ball: 1.1, bridge: 0.6 },
      mouth: { w: 2.7, y: -8.0, smile: 0.12, up: 0.3 },
      chin: { w: 1.8, y: -11 },
      eye: { r: 1.66, up: 18, low: -23, tilt: 3 },
      neck: { r: 4.1 },
    },
    style: { ...crop({ sweep: 0.9, lock: 0.45 }), beard: null, brows: { w: 0.42, rise: 0.4, drop: 0.65 }, blush: 0.3, stubble: 0.2 },
    paint: [0xdcaa80, 0x6a6866, { iris: 0x2b1b12, brow: 0x3c3734 }],
    cut: {},
    manner: { stoop: 0.12, sway: 0.7, bounce: 0.7, behind: true },
  }),
  // Dara: cut it herself
  () => ({
    rig: { tall: 0.98, leg: 1.02, shoulder: 0.98, hip: 0.97, hand: 1.1, head: 1.15, neck: 1.08 },
    face: {
      jaw: 0.96,
      width: 0.96,
      square: 2.6,
      brow: { r: 0.85, out: 0, y: 2.4 },
      nose: { tip: -4.4, out: 2.6, w: 1.6, ball: 1.05, bridge: 0.65 },
      mouth: { w: 2.7, y: -7.7, smile: 0.2, up: 0.5, low: 0.62 },
      chin: { w: 2.0, y: -11, out: 0.2 },
      eye: { r: 1.76, up: 22, low: -25, tilt: 5 },
      cheek: { r: 1.85 },
      neck: { r: 4 },
    },
    style: { ...springy(1.7), extras: (K, F) => hoops(K, F, 1.15), brows: { w: 0.5, in: 1.1, out: 5.7, rise: 0.5, drop: 0.35 }, blush: 0.4 },
    paint: [0xb98062, 0x7d3a22, { iris: 0x4c3518, brow: 0x2f1d16 }],
    cut: { chest: 0.03, waist: 0.95 },
    manner: { sway: 1.2, bounce: 1.1, hip: 0.4 },
  }),
];
export const FOLKS = FOLK.length;

/** Something short to go under a hat. */
const UNDER_HAT = (style) => ({ ...style, ...crop({ thick: () => 0.3, lock: 0.25, rows: 4 }), extras: style.extras });

/**
 * One of the twelve. o: { hat: hair flat enough for headgear, tie: colour of a hair band, specs, rig, manner }
 */
export function person(i, o = {}) {
  const p = FOLK[((i % FOLKS) + FOLKS) % FOLKS]();
  const [skin, hair, more] = p.paint;
  return {
    rig: { ...p.rig, ...o.rig },
    face: face(p.face),
    style: { beard: undefined, ...(o.hat ? UNDER_HAT(p.style) : p.style), ...o.style },
    paints: { ...skinPaints(skin, hair, more), '@tie': 0x9b3f2c, '@specs': 0x7a2a26 },
    manner: { ...p.manner, ...o.manner },
    cut: p.cut,
  };
}

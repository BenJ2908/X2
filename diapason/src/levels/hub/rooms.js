// The four small rooms off the hall: your bunk, Pell's dry store, the practice room and the range beside the workbench.
// Each fills in its own frames on F, for whoever hangs the moving things.
import { sign } from '../../gfx/kit.js';
import {
  bentChair, bookRow, bunk, coneLamp, corkBoard, counter, cup, frameOf, glove, jar, jewel, kettle, parcel, pie, plates, posterFrame,
  practiceOrgan, ragRug, readingLamp, shelfOfThings, suitcase,
} from '../../gfx/decks/front.js'; // prettier-ignore
import { DUTY } from '../../story/notices.js';
import { PINNED } from './words.js';

const HALF = Math.PI / 2;

// ---- your bunk --------------------------------------------------------------------------------------------------------
/** A bed, a hook, a shelf. Whatever you have carried home stays: one thing for each Watch. */
export function bunkRoom(p, F, T) {
  const { n, path } = T;
  p.room('bunk', {
    x: [10.5, 14],
    z: [-37.2, -33.4],
    h: 2.7,
    style: 'crew',
    scheme: 'rose',
    bay: 4,
    lampPower: 4.6,
    label: 'Your bunk',
    reverb: 'cabin',
    dress(b) {
      F.bunk = { bed: bunk(b, { at: [12.9, 0, -37.2], tiers: 1, made: false }), things: {} };
      ragRug(b, { at: [12.2, 0, -35.3], w: 1.7, d: 1.1 });
      suitcase(b, { at: [11.45, 0, -33.72], ry: Math.PI });
      F.bunk.board = corkBoard(b, { at: [12.35, 1.12, -33.4], ry: Math.PI, w: 1.9, h: 1.0, items: PINNED(n, path), lamp: false });
      readingLamp(b, { at: [13.62, 1.02, -35.9], ry: -HALF, w: 0.2, h: 0.3, power: 1.6 });
      nightstand(b);
      pigeonhole(b, F, n);
      shelf(b, F.bunk.things, n, path);
      b.wall({ at: [13.6, 0, -35.9], size: [0.44, 1.0, 0.44], surf: 'wood' });
    },
  });
  p.link('hall', 'bunk', { at: -35.4, w: 1.1, h: 2.2, id: 'bunk', door: { type: 'louvre' } });
}
function nightstand(b) {
  b.box('walnut', { at: [13.76, 0, -35.9], size: [0.44, 0.98, 0.42], bevel: 0.012, skip: 'y-', seg: 1 });
  b.box('walnut', { at: [13.75, 0.98, -35.9], size: [0.5, 0.035, 0.48], bevel: 0.01 });
  for (const y of [0.24, 0.6]) b.box('brass', { at: [13.53, y, -35.9], size: [0.02, 0.02, 0.12], bevel: 0.005 });
  bookRow(b, { at: [13.8, 1.015, -35.76], ry: -HALF, w: 0.14, d: 0.14, seed: 4 });
}
/** Where the letters come. Three holes, two of them for people who are not here yet. */
function pigeonhole(b, F, n) {
  b.at({ x: 10.5, y: 1.2, z: -36.45, ry: HALF }, () => {
    const W = 0.62;
    const H = 0.3;
    for (const y of [0, H]) b.box('walnut', { at: [0, y - 0.01, 0.09], size: [W, 0.02, 0.18], bevel: 0.004, skip: 'z-' });
    for (let i = 0; i <= 3; i++) b.box('walnut', { at: [-W / 2 + (i * W) / 3, 0, 0.09], size: [0.018, H, 0.17], bevel: 0.004, skip: 'z- y-' });
    b.quad('walnut', {
      p: [
        [-W / 2, 0, 0.004],
        [W / 2, 0, 0.004],
        [W / 2, H, 0.004],
        [-W / 2, H, 0.004],
      ],
      seg: 1,
    });
    ['40-116', '40-117', '40-118'].forEach((t, i) =>
      sign(b, t, { style: 'plate', at: [(i - 1) * (W / 3), H + 0.02, 0.17], w: 0.17, h: 0.06, px: 300 }),
    );
    // yesterday's, slit open; today's is the level's to hang, because it is going to be taken out
    if (n > 1) b.box('cloth', { at: [0.04, 0.02, 0.09], rot: [0, 0, 0.24], size: [0.012, 0.18, 0.13], bevel: 0, tint: 'ivory' });
    F.bunk.letter = frameOf(b, [-0.02, 0.02, 0.1]);
  });
}
/** What came home from each Watch, left to right. */
function shelf(b, K, n, path) {
  b.at({ x: 14, y: 1.55, z: -34.35, ry: -HALF }, () => {
    b.box('walnut', { at: [0, -0.035, 0.13], size: [1.5, 0.035, 0.26], bevel: 0.008, skip: 'z-', seg: 1 });
    for (const s of [-1, 1]) b.box('brass', { at: [s * 0.62, -0.16, 0.02], size: [0.02, 0.13, 0.03], bevel: 0.004, skip: 'z-' });
    const put = (k, x, fn) => {
      fn([x, 0, 0.13]);
      K[k] = frameOf(b, [x, 0.07, 0.15]);
    };
    if (n >= 2) put('tin', -0.52, (at) => tin(b, at));
    if (n >= 3) put('badge', -0.26, (at) => badge(b, at));
    if (n >= 4) put('glove', -0.02, (at) => glove(b, { at, ry: 0.35, tint: 0xb9b2a2 }));
    if (n >= 5)
      put('card', 0.22, (at) =>
        sign(b, 'THE CONSOLE|Please have clean feet.', { style: 'notice', at: [at[0], 0.0, 0.08], rot: [-0.2, 0, 0], w: 0.2, h: 0.15, px: 500 }),
      );
    if (n >= 6) put('napkin', 0.44, (at) => (path === 'loyal' ? medal(b, at) : napkin(b, at)));
    if (n >= 7) put('ring', 0.63, (at) => b.torus('brass', { at: [at[0], 0.075, 0.12], R: 0.065, r: 0.009, seg: 18, tubeSeg: 6, rot: [0.25, 0, 0] }));
  });
}
function tin(b, at) {
  b.lathe('steel', {
    at,
    rot: [-HALF * 0.86, 0, 0],
    profile: [
      [0, 0.004],
      [0.085, 0.004],
      [0.108, 0.034],
      [0.114, 0.034],
      [0.09, 0],
      [0, 0],
    ],
    seg: 18,
    gloss: 0.9,
  });
}
function badge(b, at) {
  b.box('cloth', { at: [at[0], 0, 0.12], size: [0.12, 0.1, 0.05], tint: 'oxblood', bevel: 0.008 });
  b.lathe('brass', {
    at: [at[0], 0.06, 0.146],
    rot: [HALF, 0, 0],
    profile: [
      [0.042, 0],
      [0.04, 0.006],
      [0.028, 0.008],
      [0.026, 0.004],
      [0, 0.005],
    ],
    seg: 16,
  });
}
function medal(b, at) {
  badge(b, at);
  jewel(b, { at: [at[0], 0.06, 0.156], r: 0.014, on: false, tint: 0xc4573c });
}
function napkin(b, at) {
  b.box('cloth', { at: [at[0], 0, 0.13], ry: 0.3, size: [0.16, 0.01, 0.16], tint: 'ivory', bevel: 0.003 });
  sign(b, 'C 11', { style: 'notice', at: [at[0], 0.0115, 0.18], rot: [-HALF, 0, 0], w: 0.12, h: 0.1, px: 400 });
}

// ---- Pell's dry store ---------------------------------------------------------------------------------------------------
/** Sacks, jars, and a place to sit where nobody looks. */
export function dryStore(p, F, T) {
  p.room('dry', {
    x: [-14.5, -10.5],
    z: [-73.5, -71],
    h: 2.7,
    style: 'crew',
    scheme: 'cream',
    bay: 5,
    lampPower: 3,
    label: 'Dry store',
    reverb: 'cabin',
    dress(b) {
      const things = ['jar', 'jar', 'jar', 'plates', 'jar', 'jar', 'pot', 'jar'];
      shelfOfThings(b, { at: [-12.7, 0, -73.5], w: 3.2, ys: [1.2, 1.62, 2.04], things });
      for (const [x, z, r, tint] of [
        [-14.05, -71.5, 0.3, 0xa58c62],
        [-14.05, -72.2, 0.32, 0x9c8156],
        [-13.5, -71.42, 0.27, 0xb39a70],
      ])
        sack(b, x, z, r, tint);
      b.box('walnut', { at: [-13.2, 0, -73.2], size: [0.9, 0.44, 0.5], bevel: 0.015, seg: 1 });
      b.wall({ at: [-13.2, 0, -73.2], size: [0.9, 0.44, 0.5], surf: 'wood' });
      sign(b, 'BUNS|NOT BUNS', { style: 'notice', at: [-13.2, 0.1, -72.945], w: 0.5, h: 0.24, px: 200 });
      parcel(b, { at: [-12.4, 0, -73.2], size: [0.5, 0.36, 0.4], ry: 0.1 });
      parcel(b, { at: [-12.36, 0.36, -73.22], size: [0.36, 0.24, 0.3], ry: -0.2 });
      if (T.hidden) cup(b, { at: [-12.95, 0.44, -73.12], ry: 1 });
      F.dry = { seat: { x: -13.35, y: 0, z: -73.1, yaw: Math.PI } };
    },
  });
  p.link('hall', 'dry', { at: -72.4, w: 1.1, h: 2.2, id: 'dry', door: { type: 'louvre', tint: 'mustard' } });
}
function sack(b, x, z, r, tint) {
  b.lathe('cloth', {
    at: [x, 0, z],
    tint,
    seg: 11,
    profile: [
      [r * 0.8, 0],
      [r, r * 0.4],
      [r * 1.02, r * 1.1],
      [r * 0.8, r * 1.9],
      [r * 0.3, r * 2.25],
      [r * 0.42, r * 2.5],
      [0, r * 2.45],
    ],
  });
  b._solidCyl(x, 0, z, r, r * 2.3, { surf: 'cloth' });
}

// ---- the practice room ----------------------------------------------------------------------------------------------------
export function practiceRoom(p, F) {
  p.room('practice', {
    x: [-15, -10.5],
    z: [-78, -74],
    h: 2.9,
    style: 'crew',
    scheme: 'blue',
    label: 'Practice room',
    reverb: 'room',
    dress(b) {
      F.organ = practiceOrgan(b, { at: [-15, 0, -76], ry: HALF, live: true });
      ragRug(b, { at: [-13.2, 0, -76], w: 1.5, d: 2.1 });
      bentChair(b, { at: [-11.2, 0, -74.6], ry: Math.PI * 0.8 });
      bentChair(b, { at: [-11.1, 0, -77.45], ry: 0.4 });
      posterFrame(b, { at: [-12.3, 1.15, -78], w: 0.8, h: 1.1, text: 'ARE YOU FLAT?|See somebody. It need not take long.', art: 'ear', lamp: false });
      shelfOfThings(b, { at: [-12.6, 0, -74], ry: Math.PI, w: 1.5, ys: [1.6], things: ['book', 'book', 'cup', 'book', 'jar'] });
    },
  });
  p.link('hall', 'practice', { at: -76, w: 1.1, h: 2.2, id: 'practice', door: { type: 'louvre' } });
}

// ---- the range --------------------------------------------------------------------------------------------------------------
export const RANGE = { x: [10.5, 26], z: [-23.2, -17.8], line: 13.4, back: 25.6 };
/** Long, low and padded at the far end. The targets hang in range.js. */
export function rangeRoom(p, F) {
  const { x, z, line } = RANGE;
  const mid = (z[0] + z[1]) / 2;
  p.room('range', {
    x,
    z,
    h: 3,
    style: 'crew',
    scheme: 'green',
    lamp: 'none',
    bay: 3.1,
    label: 'The range',
    reverb: 'room',
    dress(b) {
      b.at({ x: line, z: mid, ry: -HALF }, () => {
        const w = z[1] - z[0];
        counter(b, { x0: -w / 2, x1: w / 2, z: 0.25, d: 0.5, h: 0.98, mat: 'walnut', top: 'cloth', topTint: 'bottle' });
      });
      // the far end is sacking and felt, and has had a good deal said to it
      for (let i = 0; i < 5; i++)
        b.box('foam', { at: [x[1] - 0.22, 0.05, z[0] + 0.56 + i * 1.07], size: [0.42, 2.7, 1.02], bevel: 0.05, tint: i % 2 ? 'soot' : 'ink' });
      b.wall({ at: [x[1] - 0.25, 0, mid], size: [0.5, 3, z[1] - z[0]], surf: 'cloth' });
      for (const [lx, k] of [
        [line - 1.4, 5],
        [17.6, 9],
        [22.4, 12],
      ]) {
        coneLamp(b, { at: [lx, 3, mid], drop: 0.5, tint: 'bottle', power: 0 });
        b.light({ at: [lx, 2.35, mid], color: 0xffe2b4, power: k, range: 8, size: 0.2, clear: 0.2 });
      }
      sign(b, 'PLEASE APOLOGISE TO THE TARGETS|They have done nothing.', { style: 'notice', at: [11.6, 1.35, z[0] + 0.02], w: 0.7, h: 0.5, px: 230 });
      sign(b, DUTY.strings.line, { style: 'chalk', at: [12.6, 1.2, z[0] + 0.02], w: 1.1, h: 0.3, px: 160 });
      jar(b, { at: [line - 0.02, 0.98, z[1] - 0.3], r: 0.06, h: 0.16, tint: 'cream' });
      for (const [i, q] of [
        [0, z[0] + 0.4],
        [1, z[0] + 0.62],
      ])
        (i ? cup : pie)(b, { at: [line, 0.98, q], r: 0.08 });
      plates(b, { at: [line - 0.02, 0.98, z[0] + 0.98], n: 6, r: 0.1 });
      kettle(b, { at: [line, 0.98, z[1] - 0.62], ry: 2 });
      tinShelf(b, 21.16, -21.98);
    },
  });
  p.link('hall', 'range', { at: -20.5, w: 1.4, h: 2.3, id: 'range', door: { type: 'louvre' } });
}
/** Where the pie tins stand to be shot at (the tins are range.js's: they fall off). */
function tinShelf(b, x, z) {
  b.box('walnut', { at: [x, 1.02, z], size: [0.24, 0.035, 1.24], bevel: 0.008 });
  for (const s of [-1, 1]) b.box('iron', { at: [x + 0.02, 0, z + s * 0.52], size: [0.05, 1.02, 0.05], bevel: 0.006, tint: 'soot', skip: 'y-' });
  sign(b, 'TINS|Put back by somebody', { style: 'plate', at: [x - 0.1225, 0.9, z], ry: -HALF, w: 0.4, h: 0.1, px: 300 });
  b.box('walnut', { at: [x - 0.1, 0.89, z], size: [0.035, 0.12, 0.44], bevel: 0.006 });
}

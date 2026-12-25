// The Grand is the bridge organ, standing up. The Rest is a mattress the size of a truck.
import { pipe, clack, clunk, puff, whoosh, rustle, debris } from './parts.js';

const RANKS = [[520, 1, 0.09], [780, 0.8, 0.08], [1180, 0.6, 0.06], [1760, 0.4, 0.04]]; // prettier-ignore
const BOSS = { pr: 9, ref: 11, range: 160, max: 3 };

export default {
  /** Oak and iron coming down, and the pedal pipe that was standing on it. */
  grand_step: {
    ...BOSS,
    loud: -12,
    dur: 1.5,
    n: 4,
    take: 'cycle',
    make(p, i) {
      const f = [55, 82.41, 61.74, 73.42][i];
      const bus = p.drive(1.8);
      clunk(p, { f: 82.4, g: 1, d: 0.3, bright: 1, to: bus });
      p.thump(42, { d: 0.42, g: 0.6, from: 3 });
      p.hit(247, 'wood', { d: 0.34, soft: 0.0004, g: 1.6, to: bus });
      p.noise({ color: 'pink', a: 0.001, d: 0.16, bp: [1300, 420], q: 0.8, g: 1.8, to: bus });
      pipe(p, f, { at: 0.03, type: 'reed', a: 0.03, hold: 0.1, d: 0.9, g: 0.4, chiff: 0.6, to: bus });
      pipe(p, f * 4, { at: 0.03, type: 'reed', a: 0.03, hold: 0.1, d: 0.7, g: 0.2, to: bus });
      const loose = Array.from({ length: 9 }, () => [p.rand(0.02, 0.4), p.rand(0.15, 0.8)]);
      p.rattle(loose, RANKS, { g: 0.12, wander: 0.8 });
    },
  },
  /** Leather lungs filling. The next thing it does will be loud. */
  grand_breath: {
    ...BOSS,
    loud: -17,
    dur: 2.1,
    n: 2,
    make(p) {
      const s = p.shape([[0, 0], [0.4, 0.45], [1.5, 1], [1.75, 0.9], [1.84, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 1.9, d: 0.05, bp: [240, 1150], glide: 1.8, q: 1.3, g: 2.2, to: s });
      p.noise({ color: 'pink', a: 0.01, hold: 1.9, d: 0.05, bp: [900, 2600], glide: 1.8, q: 2, g: 0.5, to: s });
      p.tone([55, 110], { type: 'reed', a: 0.01, hold: 1.9, d: 0.05, glide: 1.8, g: 0.2, to: s });
      p.squeak({
        at: 0.15,
        dur: 1.35,
        rate: [19, 34],
        modes: [
          [310, 1, 0.03],
          [540, 0.8, 0.02],
          [1240, 0.4, 0.012],
        ],
        g: 0.3,
        rough: 0.5,
      });
      clack(p, { at: 1.84, f: 480, d: 0.1, g: 0.9, low: 110 });
    },
  },
  /** One pipe, very large, pointed at you. */
  grand_note: {
    ...BOSS,
    loud: -11,
    dur: 2.2,
    n: 5,
    take: 'cycle',
    vary: 0,
    make(p, i) {
      const f = [110, 164.81, 146.83, 220, 123.47][i];
      const bus = p.drive(2.2);
      for (const det of [-4, 5]) pipe(p, f, { type: 'reed', det, a: 0.018, hold: 0.42, d: 0.95, g: 0.42, chiff: 0.9, to: bus });
      pipe(p, f / 2, { type: 'flue', a: 0.03, hold: 0.42, d: 0.9, g: 0.5, chiff: 0.3, to: bus });
      pipe(p, f * 2, { type: 'flue', a: 0.014, hold: 0.4, d: 0.8, g: 0.26, chiff: 0.8, to: bus });
      pipe(p, f * 3, { type: 'flue', a: 0.014, hold: 0.36, d: 0.6, g: 0.1, to: bus });
      p.thump(f / 2, { d: 0.4, g: 0.8 });
      p.noise({ color: 'pink', a: 0.004, hold: 0.4, d: 0.5, bp: 1800, q: 0.7, g: 0.6, to: bus });
    },
  },
  /** Both forearms on the keys. */
  grand_chord: {
    ...BOSS,
    loud: -8.5,
    dur: 3.8,
    ch: 2,
    n: 2,
    pr: 10,
    vary: 0,
    duck: 0.6,
    make(p, i) {
      const low = p.drive(2, p.gain(0.8));
      const sides = [p.drive(1.8, p.pan(-0.55), 0.8), p.drive(1.8, p.pan(0.55), 0.8)];
      const notes = i ? [55, 82.41, 116.54, 164.81, 220, 349.23, 466.16, 659.26] : [55, 82.41, 110, 174.61, 220, 329.63, 440, 698.46];
      notes.forEach((f, k) => {
        const to = f < 120 ? low : sides[k % 2];
        pipe(p, f, { type: 'reed', det: p.rand(-5, 5), at: k * 0.003, a: 0.014, hold: 0.8, d: 1.7, g: 0.2, chiff: 0.8, to });
        pipe(p, f * 2, { type: 'flue', det: p.rand(-5, 5), at: k * 0.003, a: 0.014, hold: 0.8, d: 1.5, g: 0.12, chiff: 0.4, to: sides[(k + 1) % 2] });
      });
      p.thump(41, { d: 0.8, g: 1.1, from: 3 });
      for (const s of sides) p.noise({ a: 0.001, d: 0.5, lp: [9000, 700], g: 0.45, to: s });
    },
  },
  /** Something enormous being put down gently, and failing. */
  rest_step: {
    ...BOSS,
    loud: -13,
    dur: 1.2,
    n: 3,
    make(p) {
      p.thump(36, { d: 0.55, g: 1.2, from: 2.4 });
      p.tone([190, 84], { a: 0.004, d: 0.26, glide: 0.06, g: 0.9 });
      p.noise({ color: 'pink', a: 0.006, d: 0.36, lp: [900, 240], g: 2.4 });
      p.noise({ color: 'cloth', a: 0.01, d: 0.4, bp: 520, q: 0.6, g: 2.2 });
      p.squeak({
        at: 0.12,
        dur: 0.5,
        rate: [26, 18],
        modes: [
          [240, 1, 0.03],
          [430, 0.7, 0.02],
          [820, 0.3, 0.014],
        ],
        g: 0.28,
        rough: 0.5,
      });
    },
  },
  rest_slam: {
    ...BOSS,
    loud: -8,
    dur: 2.8,
    n: 2,
    pr: 10,
    duck: 0.7,
    make(p) {
      const bus = p.drive(2.4);
      p.thump(33, { d: 1.1, g: 1.6, from: 4, drop: 0.09 });
      p.tone([240, 70], { a: 0.002, d: 0.4, glide: 0.08, g: 1.2, to: bus });
      p.noise({ color: 'brown', a: 0.002, d: 1.1, lp: [2400, 180], glide: 0.6, g: 3, to: bus });
      p.noise({ color: 'cloth', a: 0.004, d: 0.5, lp: 1700, g: 2.4 });
      whoosh(p, { at: 0.05, dur: 0.9, low: 190, high: 620, q: 1, g: 1.6 });
      debris(p, { at: 0.18, dur: 1.5, n: 60, f: [300, 2600], g: 0.4, heavy: 0.3 });
      rustle(p, { at: 0.4, dur: 1.2, bp: 700, g: 1 });
    },
  },
  /** "Shhh." The room gets smaller until there is nothing in it. */
  rest_hush: {
    ...BOSS,
    loud: -14,
    dur: 3.2,
    ch: 2,
    n: 1,
    pr: 10,
    vary: 0,
    duck: 0.9,
    make(p) {
      // a soft enormous blow, and then every bright thing in the room being pushed out through the door
      p.thump(52, { d: 0.9, g: 1.1, from: 4 });
      p.tone([311.13, 77.8], { type: 'stopped', a: 0.004, d: 0.6, glide: 0.12, g: 0.9 });
      p.noise({ color: 'cloth', a: 0.003, d: 0.6, lp: 1500, g: 2 });
      for (const side of [-1, 1]) {
        const s = p.shape([[0, 0], [0.05, 1], [0.7, 0.8], [1.7, 0.35], [2.5, 0]], p.pan(side * 0.7)); // prettier-ignore
        p.noise({ a: 0.01, hold: 2.5, d: 0.05, bp: [5600, 2200, 260], glide: 2.3, q: 0.9, g: 0.9, to: s });
        p.noise({ color: 'pink', a: 0.01, hold: 2.5, d: 0.05, bp: [1500, 620, 180], glide: 2.3, q: 1.3, g: 1.6, to: s });
        p.tone([415.3, 207.65, 51.91], { type: 'stopped', det: side * 7, a: 0.02, hold: 2.2, d: 0.2, glide: 2.4, g: 0.34, to: s });
      }
    },
  },
  /** The organ gets to its feet: every joint in it, one after another. */
  grand_rise: {
    ...BOSS,
    loud: -12,
    dur: 6,
    ch: 2,
    n: 1,
    pr: 10,
    duck: 0.6,
    make(p) {
      p.noise({ color: 'brown', a: 1.2, hold: 2.4, d: 1.6, lp: 220, g: 0.55 });
      p.noise({ color: 'pink', a: 1.4, hold: 2, d: 1.8, bp: [300, 1100], glide: 3.6, q: 1, g: 0.6 });
      for (let i = 0; i < 9; i++)
        clunk(p, { at: 0.2 + i * 0.42 + p.rand(-0.08, 0.08), f: p.rand(52, 110), g: 0.5 + i * 0.06, d: 0.3, to: p.pan(p.rand(-0.8, 0.8)) });
      p.squeak({
        at: 0.4,
        dur: 3.2,
        rate: [14, 30],
        modes: [
          [260, 1, 0.04],
          [470, 0.8, 0.03],
          [990, 0.4, 0.015],
        ],
        g: 0.4,
        rough: 0.6,
      });
      [55, 110, 164.81, 220, 293.66, 440, 587.33].forEach((f, i) =>
        pipe(p, f, {
          type: i % 2 ? 'flue' : 'reed',
          at: 0.9 + i * 0.42,
          a: 0.12,
          hold: 3.7 - i * 0.42,
          d: 0.9,
          g: 0.26,
          chiff: 0.8,
          vib: [5, 14, 1],
          to: p.pan(((i % 3) - 1) * 0.6),
        }),
      );
      clunk(p, { at: 4.3, f: 48, g: 1.4, d: 0.6 });
    },
  },
  /** A shot off the front pipes. Pretty, and no use at all. */
  grand_tink: {
    ...BOSS,
    loud: -21,
    dur: 0.8,
    n: 5,
    take: 'cycle',
    pr: 5,
    max: 3,
    gap: 0.05,
    make(p, i) {
      const f = [880, 1174.66, 987.77, 1318.5, 739.99][i];
      p.hit(f, 'bar', { d: 0.6, soft: 0.0002, g: 0.6 });
      p.hit(f / 2, 'glass', { d: 0.4, soft: 0.0003, g: 0.3 });
      clack(p, { f: 1700, d: 0.02, g: 0.4 });
    },
  },
  /** One lung gone: oak, leather, and all the wind that was behind it. */
  grand_burst: {
    ...BOSS,
    loud: -8,
    dur: 3.4,
    n: 1,
    pr: 10,
    duck: 0.8,
    make(p) {
      const bus = p.drive(2.2);
      p.noise({ a: 0.0004, d: 0.09, hp: 500, g: 0.9 });
      p.hit(196, 'wood', { d: 0.3, soft: 0.0002, g: 1.4, to: bus });
      p.thump(50, { d: 0.7, g: 1.2, from: 4 });
      const wind = p.shape([[0, 0], [0.04, 1], [0.5, 0.7], [2.2, 0.1], [2.9, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.002, hold: 2.8, d: 0.1, bp: [2600, 1200, 380], glide: 2.6, q: 0.8, g: 2.4, to: wind });
      [440, 329.63, 246.94, 164.81, 110].forEach((f, i) =>
        p.tone([f, f, f * 0.52], {
          type: 'reed',
          det: p.rand(-14, 14),
          at: 0.01 + i * 0.012,
          a: 0.01,
          hold: 0.3,
          d: 2,
          glide: 2.2,
          g: 0.2,
          trem: [9 + i, 0.4],
          to: bus,
        }),
      );
      debris(p, { at: 0.1, dur: 2, n: 80, f: [300, 4200], g: 0.6, heavy: 0.6 });
      for (const f of [220, 329.63]) p.string(f, { at: 0.06, d: 1.6, bright: 0.8, pick: 0.06, stiff: 0.4, g: 0.24 });
    },
  },
  // Two warnings that have to be told apart by ear alone: one sings above your head, the other growls at your shins.
  grand_beam_high: {
    ...BOSS,
    loud: -14,
    dur: 1.25,
    n: 1,
    vary: 0,
    make(p) {
      const s = p.shape([[0, 0], [0.2, 0.3], [1.05, 1], [1.16, 0.9], [1.19, 0]]); // prettier-ignore
      for (const [f, g] of [
        [1318.5, 0.3],
        [1760, 0.24],
        [1975.5, 0.2],
        [2637, 0.12],
      ])
        p.tone([f * 0.75, f], { type: 'flue', det: p.rand(-6, 6), a: 0.004, hold: 1.18, d: 0.02, glide: 1.1, g, trem: [15, 0.5], to: s });
      p.noise({ a: 0.004, hold: 1.18, d: 0.02, bp: [3000, 7000], glide: 1.1, q: 2, g: 0.3, to: s });
    },
  },
  grand_beam_low: {
    ...BOSS,
    loud: -13,
    dur: 1.25,
    n: 1,
    vary: 0,
    make(p) {
      const s = p.shape([[0, 0], [0.2, 0.35], [1.05, 1], [1.16, 0.9], [1.19, 0]], p.drive(2.2)); // prettier-ignore
      for (const [f, g] of [
        [82.41, 0.5],
        [110, 0.4],
        [164.81, 0.3],
        [246.94, 0.16],
      ])
        p.tone([f * 0.75, f], { type: 'reed', det: p.rand(-7, 7), a: 0.004, hold: 1.18, d: 0.02, glide: 1.1, g, trem: [11, 0.6], to: s });
      p.noise({ color: 'pink', a: 0.004, hold: 1.18, d: 0.02, bp: [180, 520], glide: 1.1, q: 1.6, g: 1.2, to: s });
    },
  },
  /** Several hundredweight of shoe leaving the floor. It comes back at 0.95 s. */
  grand_lift: {
    ...BOSS,
    loud: -16,
    dur: 1,
    n: 2,
    make(p) {
      const s = p.shape([[0, 0], [0.15, 0.6], [0.8, 1], [0.93, 0]]); // prettier-ignore
      p.squeak({
        dur: 0.85,
        rate: [17, 33],
        modes: [
          [230, 1, 0.045],
          [430, 0.8, 0.03],
          [960, 0.4, 0.015],
        ],
        g: 0.9,
        rough: 0.5,
        swell: 0.5,
      });
      p.noise({ color: 'pink', a: 0.004, hold: 0.9, d: 0.02, bp: [240, 900], glide: 0.9, q: 1.2, g: 1.4, to: s });
      p.tone([82.41, 123.47], { type: 'reed', a: 0.02, hold: 0.86, d: 0.04, glide: 0.86, g: 0.34, to: s });
      clunk(p, { f: 104, g: 0.9, d: 0.2, bright: 0.9 });
    },
  },
  /** Three lids. */
  grand_shut: {
    ...BOSS,
    loud: -13,
    dur: 1,
    n: 1,
    make(p) {
      puff(p, { a: 0.03, d: 0.2, bp: [500, 1500], g: 1.2 });
      [
        [0.06, 110],
        [0.15, 98],
        [0.27, 82.4],
      ].forEach(([at, f], i) => {
        // prettier-ignore
        clunk(p, { at, f, g: 1 + i * 0.12, d: 0.3, bright: 0.7 });
        p.hit(f * 2, 'wood', { at, d: 0.22, soft: 0.0005, g: 0.9 });
      });
      p.rattle([[0.36, 0.8], [0.4, 1]], [[880, 1, 0.05], [1620, 0.7, 0.03]], { g: 0.4 }); // prettier-ignore
    },
  },
  /** Every pipe it has, going out of tune together, and then the floor. */
  grand_fall: {
    ...BOSS,
    loud: -8,
    dur: 8,
    ch: 2,
    n: 1,
    pr: 10,
    vary: 0,
    duck: 1,
    make(p) {
      const all = p.shape([[0, 0], [0.05, 1], [2.6, 0.8], [4.4, 0.25], [6.4, 0]]); // prettier-ignore
      [55, 82.41, 110, 146.83, 164.81, 220, 246.94, 329.63, 440, 587.33, 880].forEach((f, i) => {
        const to = p.pan(((i % 5) - 2) * 0.4, all);
        p.tone([f, f * p.rand(0.92, 1.06), f * p.rand(0.3, 0.55)], {
          type: i % 2 ? 'reed' : 'flue',
          at: i * 0.02,
          a: 0.02,
          hold: 1.4 + p.rand(0, 1.4),
          d: 2.6,
          glide: 4.4,
          g: 0.36 * Math.pow(110 / Math.max(110, f), 0.25),
          trem: [p.rand(3, 9), 0.5],
          to,
        });
      });
      const wind = p.shape([[0, 0], [0.4, 0.8], [3.2, 0.5], [6.6, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.02, hold: 6.4, d: 0.2, bp: [1700, 900, 240], glide: 6, q: 0.8, g: 1.1, to: wind });
      p.squeak({
        at: 0.6,
        dur: 2.2,
        rate: [13, 38],
        modes: [
          [210, 1, 0.05],
          [390, 0.8, 0.03],
          [880, 0.4, 0.015],
        ],
        g: 0.6,
        rough: 0.6,
        swell: 0.7,
      });
      const bus = p.drive(2.2);
      for (const [at, k] of [
        [2.95, 1.2],
        [3.3, 0.7],
        [3.9, 0.45],
      ]) {
        // prettier-ignore
        p.thump(46, { at, d: 0.8, g: 0.7 * k, from: 4 });
        clunk(p, { at, f: 104, g: 1.2 * k, d: 0.45, bright: 1, to: bus });
        p.hit(294, 'plate', { at, d: 1.3, soft: 0.0005, g: 0.9 * k, to: bus });
        p.noise({ color: 'pink', at, a: 0.001, d: 0.7, lp: [5200, 400], g: 1.5 * k, to: bus });
      }
      for (const side of [-0.7, 0.7]) debris(p, { at: 3, dur: 2.8, n: 90, f: [260, 4600], g: 0.55, heavy: 0.6, to: p.pan(side) });
      for (let i = 0; i < 7; i++)
        p.hit([440, 659.26, 880, 587.33, 987.77, 329.63, 739.99][i], 'bar', {
          at: 3.2 + i * 0.29 + p.rand(0, 0.12),
          d: 0.9,
          g: 0.12,
          to: p.pan(p.rand(-0.8, 0.8)),
        });
    },
  },

  // ---- the Rest ------------------------------------------------------------------------------------------------------------------
  /** Every spring in it, at once, going the wrong way. */
  rest_raise: {
    ...BOSS,
    loud: -15,
    dur: 1.25,
    n: 2,
    make(p) {
      const s = p.shape([[0, 0], [0.25, 0.4], [1.05, 1], [1.14, 0]]); // prettier-ignore
      for (const [at, f] of [
        [0, 230],
        [0.14, 311],
        [0.3, 415],
      ])
        p.squeak({
          at,
          dur: 1.05 - at,
          rate: [13, 44],
          modes: [
            [f, 1, 0.05],
            [f * 1.9, 0.7, 0.03],
            [f * 3.4, 0.3, 0.015],
          ],
          g: 0.4,
          rough: 0.5,
          swell: 0.7,
        });
      p.noise({ color: 'pink', a: 0.01, hold: 1.12, d: 0.03, bp: [170, 780], glide: 1.05, q: 1.1, g: 1.8, to: s });
      p.tone([51.91, 103.83], { type: 'reed', a: 0.02, hold: 1.1, d: 0.03, glide: 1.05, g: 0.4, to: p.filter('lowpass', 700, 0.7, s) });
      rustle(p, { dur: 0.9, bp: 800, g: 1.4 });
    },
  },
  /** An arm the length of a tram, coming round. */
  rest_sweep: {
    ...BOSS,
    loud: -14,
    dur: 1.5,
    n: 2,
    make(p) {
      rustle(p, { dur: 0.7, bp: 700, g: 1.4 });
      p.squeak({ dur: 0.55, rate: [18, 30], modes: [[250, 1, 0.04], [480, 0.7, 0.025]], g: 0.4, rough: 0.5 }); // prettier-ignore
      whoosh(p, { at: 0.45, dur: 0.95, low: 150, high: 700, q: 1, g: 2.6 });
      p.noise({ color: 'cloth', at: 0.6, a: 0.2, d: 0.6, bp: 600, q: 0.6, g: 1.8 });
    },
  },
  /** It has plenty more where that came from. */
  rest_tear: {
    ...BOSS,
    loud: -16,
    dur: 0.85,
    n: 2,
    make(p) {
      p.grains({ dur: 0.7, n: 320, f: [420, 4200], d: [0.002, 0.012], g: 0.9, dirt: 0.8, size: (u) => 0.35 + 0.65 * u });
      p.squeak({
        dur: 0.7,
        rate: [55, 150],
        modes: [
          [430, 1, 0.012],
          [920, 0.8, 0.008],
          [1900, 0.5, 0.005],
        ],
        g: 0.5,
        rough: 0.6,
        swell: 0.7,
      });
      p.noise({ color: 'cloth', a: 0.02, hold: 0.55, d: 0.12, bp: 1100, q: 0.5, g: 1.8 });
    },
  },
  rest_throw: {
    ...BOSS,
    loud: -14,
    dur: 0.9,
    n: 2,
    make(p) {
      p.tone([98, 207.65, 130], { type: 'stopped', a: 0.01, d: 0.4, glide: 0.24, g: 0.7 });
      whoosh(p, { dur: 0.7, low: 200, high: 900, q: 1, g: 2 });
      rustle(p, { dur: 0.4, bp: 900, g: 1.4 });
      p.squeak({ at: 0.02, dur: 0.2, rate: [40, 90], modes: [[380, 1, 0.02], [760, 0.6, 0.012]], g: 0.3 }); // prettier-ignore
    },
  },
  /** It breathes in, and the room goes with it. Find a wall. */
  rest_draw: {
    ...BOSS,
    loud: -13,
    dur: 2.6,
    ch: 2,
    n: 1,
    pr: 10,
    vary: 0,
    duck: 0.5,
    make(p) {
      for (const side of [-1, 1]) {
        const s = p.shape([[0, 0], [0.6, 0.25], [1.7, 0.7], [2.42, 1], [2.48, 0]], p.pan(side * 0.7)); // prettier-ignore
        p.noise({ color: 'pink', a: 0.01, hold: 2.46, d: 0.02, bp: [220, 600, 2600], glide: 2.4, q: 1.5, g: 1.7, to: s });
        p.noise({ a: 0.01, hold: 2.46, d: 0.02, bp: [900, 2200, 6400], glide: 2.4, q: 1.6, g: 0.5, to: s });
        for (const f of [103.83, 155.56, 311.13])
          p.tone([f, f, f * 2], { type: 'stopped', det: side * 7, a: 0.01, hold: 2.46, d: 0.02, glide: 2.4, g: 0.22, to: s });
      }
      const rings = [];
      for (let t = 0.1, gap = 0.42; t < 2.4; t += gap, gap *= 0.86) rings.push([t, 0.3 + 0.3 * t]);
      p.rattle(rings, [[208, 1, 0.09], [415, 0.6, 0.05]], { g: 0.6, wander: 0.1 }); // prettier-ignore
    },
  },
  rest_kneel: {
    ...BOSS,
    loud: -12,
    dur: 2.4,
    n: 1,
    make(p) {
      const out = p.shape([[0, 0], [0.08, 1], [0.7, 0.6], [2, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 1.9, d: 0.1, bp: [1100, 320], glide: 1.7, q: 1.1, g: 2, to: out });
      p.squeak({ dur: 0.6, rate: [36, 15], modes: [[260, 1, 0.05], [500, 0.8, 0.03], [1050, 0.4, 0.015]], g: 0.7, rough: 0.5 }); // prettier-ignore
      p.thump(40, { at: 0.5, d: 0.6, g: 1.2 });
      p.tone([210, 84], { at: 0.5, a: 0.003, d: 0.3, glide: 0.06, g: 1 });
      p.noise({ color: 'cloth', at: 0.5, a: 0.004, d: 0.5, bp: 560, q: 0.6, g: 2.4 });
      p.squeak({ at: 0.62, dur: 1, rate: [28, 9], modes: [[240, 1, 0.05], [450, 0.6, 0.03]], g: 0.4, rough: 0.6 }); // prettier-ignore
    },
  },
  /** Wax, and then a note that has been shut up in there a long time. */
  seal_break: {
    ...BOSS,
    loud: -11,
    dur: 2.4,
    n: 2,
    pr: 10,
    duck: 0.4,
    make(p, i) {
      p.hit(640, 'wood', { d: 0.05, soft: 0.0001, g: 1.2 });
      p.noise({ a: 0.0004, d: 0.035, hp: 1200, g: 0.9 });
      p.grains({ at: 0.01, dur: 0.5, n: 60, f: [900, 5200], d: [0.004, 0.02], g: 0.6, dirt: 0.5, when: (u) => u * u });
      p.tone([240, 90], { a: 0.001, d: 0.16, glide: 0.04, g: 0.8 });
      const f = i ? 493.88 : 440;
      p.hit(f, 'bell', { at: 0.05, d: 1.6, soft: 0.0006, g: 0.5 });
      pipe(p, f, { at: 0.05, a: 0.03, hold: 0.3, d: 1.3, g: 0.2, vib: [5, 12, 0.6] });
      puff(p, { at: 0.03, a: 0.01, hold: 0.1, d: 0.7, bp: [2600, 700], g: 1.2 });
    },
  },
  /** The longest sigh on the station. */
  rest_fall: {
    ...BOSS,
    loud: -9,
    dur: 7,
    ch: 2,
    n: 1,
    pr: 10,
    vary: 0,
    duck: 1,
    make(p) {
      for (const side of [-1, 1]) {
        const s = p.shape([[0, 0], [0.12, 0.9], [1.4, 1], [2.5, 0.6], [4.6, 0.3], [6.4, 0]], p.pan(side * 0.65)); // prettier-ignore
        for (const [f, q, g] of [
          [420, 5, 1],
          [840, 7, 0.6],
          [1900, 4, 0.2],
        ])
          p.noise({ color: 'pink', a: 0.01, hold: 6.2, d: 0.2, bp: [f * 1.5, f, f * 0.4], glide: 6, q, g: g * 4, to: s });
        p.tone([207.65, 155.56, 51.91], {
          type: 'vox',
          det: side * 8,
          a: 0.1,
          hold: 1.8,
          d: 4,
          glide: 5.6,
          g: 0.5,
          trem: [7, 0.4],
          to: p.filter('lowpass', 1000, 0.7, s),
        });
      }
      p.squeak({
        at: 0.2,
        dur: 2.1,
        rate: [40, 11],
        modes: [
          [230, 1, 0.05],
          [440, 0.8, 0.03],
          [980, 0.4, 0.015],
        ],
        g: 0.6,
        rough: 0.6,
      });
      p.thump(34, { at: 2.4, d: 1.3, g: 1.7, from: 3.4, drop: 0.09 });
      p.tone([230, 72], { at: 2.4, a: 0.003, d: 0.45, glide: 0.08, g: 1.2 });
      p.noise({ color: 'pink', at: 2.4, a: 0.003, d: 1, lp: [1700, 200], glide: 0.8, g: 3 });
      p.noise({ color: 'cloth', at: 2.4, a: 0.004, d: 0.9, lp: 1700, g: 2.4 });
      for (const side of [-0.7, 0.7]) debris(p, { at: 2.6, dur: 2.4, n: 60, f: [240, 1900], g: 0.4, heavy: 0.3, to: p.pan(side) });
      p.squeak({ at: 3, dur: 2.4, rate: [22, 5], modes: [[250, 1, 0.05], [470, 0.6, 0.03]], g: 0.34, rough: 0.7 }); // prettier-ignore
    },
  },
};

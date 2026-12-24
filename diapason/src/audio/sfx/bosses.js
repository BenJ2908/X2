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
      clunk(p, { f: 66, g: 1.2, d: 0.34, bright: 0.7, to: bus });
      p.thump(42, { d: 0.42, g: 0.8, from: 3 });
      p.hit(220, 'wood', { d: 0.3, soft: 0.0005, g: 1.1, to: bus });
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
      p.squeak({ at: 0.15, dur: 1.35, rate: [19, 34], modes: [[310, 1, 0.03], [540, 0.8, 0.02], [1240, 0.4, 0.012]], g: 0.3, rough: 0.5 }); // prettier-ignore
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
      p.squeak({ at: 0.12, dur: 0.5, rate: [26, 18], modes: [[240, 1, 0.03], [430, 0.7, 0.02], [820, 0.3, 0.014]], g: 0.28, rough: 0.5 }); // prettier-ignore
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
      for (const side of [-1, 1]) {
        const s = p.shape([[0, 0], [0.35, 0.5], [1.7, 1], [2.3, 0.85], [2.46, 0]], p.pan(side * 0.7)); // prettier-ignore
        p.noise({ a: 0.01, hold: 2.5, d: 0.05, bp: [5200, 3300, 380], glide: 2.4, q: 0.9, g: 1.1, to: s });
        p.noise({ color: 'pink', a: 0.01, hold: 2.5, d: 0.05, bp: [1500, 260], glide: 2.4, q: 1.4, g: 1.6, to: s });
        p.tone([440, 110, 55], { type: 'stopped', det: side * 7, a: 0.2, hold: 2.2, d: 0.08, glide: 2.4, g: 0.3, to: s });
      }
      puff(p, { at: 2.44, a: 0.002, d: 0.16, bp: [420, 160], g: 1.4 });
      p.tone([120, 58], { at: 2.44, a: 0.002, d: 0.3, glide: 0.05, g: 0.8 });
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
      for (let i = 0; i < 9; i++) clunk(p, { at: 0.2 + i * 0.42 + p.rand(-0.08, 0.08), f: p.rand(52, 110), g: 0.5 + i * 0.06, d: 0.3, to: p.pan(p.rand(-0.8, 0.8)) });
      p.squeak({ at: 0.4, dur: 3.2, rate: [14, 30], modes: [[260, 1, 0.04], [470, 0.8, 0.03], [990, 0.4, 0.015]], g: 0.4, rough: 0.6 }); // prettier-ignore
      [55, 110, 164.81, 220, 293.66, 440, 587.33].forEach((f, i) =>
        pipe(p, f, { type: i % 2 ? 'flue' : 'reed', at: 0.9 + i * 0.42, a: 0.12, hold: 3.7 - i * 0.42, d: 0.9, g: 0.26, chiff: 0.8, vib: [5, 14, 1], to: p.pan(((i % 3) - 1) * 0.6) }),
      );
      clunk(p, { at: 4.3, f: 48, g: 1.4, d: 0.6 });
    },
  },
};

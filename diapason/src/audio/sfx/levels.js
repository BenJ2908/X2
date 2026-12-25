// Sounds that one level, one mode or one toy asked for. If you are building a level, yours go here: copy the nearest of these,
// change it, and look at it with tools/listen.mjs. How it works is written at the top of ../sfx.js.
import { clack, clunk, puff, pipe } from './parts.js';

const FIX = { pr: 6, ref: 5, range: 60, max: 3 };

export default {
  /** A small bronze bell on a bracket: shift change, last orders, somebody at the door. */
  bell: {
    ...FIX,
    loud: -15,
    dur: 2.6,
    n: 2,
    vary: 0,
    make(p) {
      p.hit(440, 'bell', { d: 2, soft: 0.0004, g: 0.6 });
      p.hit(880, 'bell', { d: 1.1, soft: 0.0002, g: 0.3 });
      clack(p, { f: 1500, d: 0.03, g: 0.4 });
    },
  },
  /** The tender coming alongside, or the last tram: two reeds a fifth apart, and the wind to work them. */
  horn: {
    ...FIX,
    loud: -12,
    dur: 3.2,
    n: 1,
    pr: 8,
    ref: 14,
    range: 200,
    duck: 0.4,
    make(p) {
      const open = p.filter('lowpass', [500, 2400, 1500], 0.8, p.drive(1.8));
      for (const [f, g] of [
        [110, 0.5],
        [164.81, 0.4],
        [220, 0.36],
        [329.63, 0.24],
      ])
        p.tone([f * 0.96, f, f, f * 0.97], { type: 'reed', det: p.rand(-5, 5), a: 0.09, hold: 1.5, d: 0.7, glide: 2.2, g, to: open });
      puff(p, { a: 0.06, hold: 1.5, d: 0.6, bp: [900, 1600], g: 0.8 });
    },
  },
  /** Two pats on a small tin kettle who pretends not to like it. */
  pat: {
    ...FIX,
    loud: -22,
    dur: 0.7,
    n: 4,
    pr: 4,
    range: 14,
    make(p) {
      const tin = [[740, 1, 0.07], [1319, 0.7, 0.09], [2217, 0.35, 0.05], [370, 0.5, 0.05]]; // prettier-ignore
      p.rattle(
        [
          [0, 1],
          [p.rand(0.15, 0.19), 0.8],
        ],
        tin,
        { g: 0.6, wander: 0.05 },
      );
      p.noise({ color: 'cloth', a: 0.004, d: 0.05, bp: 900, q: 0.5, g: 0.8 });
      const f = p.rand(1480, 1760);
      p.tone([f * 0.9, f * 1.12], { type: 'whistle', at: 0.3, a: 0.02, hold: 0.04, d: 0.12, glide: 0.1, g: 0.12 });
      puff(p, { at: 0.29, a: 0.02, d: 0.14, bp: [3000, 4200], q: 1.2, g: 0.2 });
    },
  },
  /** The lift has come: one struck bell, and the same bell again, thinking better of it. */
  lift_bell: {
    ...FIX,
    loud: -19,
    dur: 2.2,
    n: 1,
    vary: 0,
    range: 40,
    make(p) {
      p.hit(880, 'bell', { d: 1.5, soft: 0.0006, g: 0.6 });
      p.hit(1318.5, 'bell', { d: 0.9, soft: 0.0008, g: 0.16 });
      clack(p, { f: 2300, d: 0.02, g: 0.25 });
      p.hit(880, 'bell', { at: 0.34, d: 1.1, soft: 0.003, g: 0.14 });
    },
  },
  /** Two brass leaves on a well-kept rail: a latch, a long roll, and felt where they meet. */
  lift_doors: {
    ...FIX,
    loud: -22,
    dur: 1.15,
    n: 2,
    range: 30,
    make(p) {
      clunk(p, { f: 170, g: 0.5, d: 0.07, bright: 0.8 });
      p.noise({ color: 'pink', at: 0.05, a: 0.14, hold: 0.42, d: 0.26, bp: [240, 420], q: 0.8, g: 1.1 });
      p.noise({ color: 'cloth', at: 0.05, a: 0.1, hold: 0.46, d: 0.2, bp: [1500, 2100], q: 1.6, g: 0.2 });
      for (let i = 0; i < 6; i++) clack(p, { at: 0.12 + i * 0.115 + p.rand(0, 0.012), f: 1150 + p.rand(-90, 90), d: 0.03, g: 0.1, tick: 0.15 });
      clunk(p, { at: 0.86, f: 105, g: 0.7, d: 0.12, bright: 0.25 });
    },
  },
  /** A cat that has been asked. */
  purr: {
    ...FIX,
    loud: -28,
    dur: 1.95,
    n: 2,
    range: 9,
    make(p) {
      for (let i = 0; i < 44; i++) {
        const at = i * 0.0415 + p.rand(0, 0.003);
        const breath = 0.6 + 0.4 * Math.cos((at / 1.82) * Math.PI * 4);
        p.noise({ color: 'brown', at, a: 0.006, d: 0.028, bp: [170, 130], q: 0.9, g: breath });
      }
    },
  },
  /** A gas mantle: a tick, a soft catch, and it is evening. */
  lamp_on: {
    ...FIX,
    loud: -23,
    dur: 0.9,
    n: 3,
    pr: 3,
    range: 24,
    make(p) {
      clack(p, { f: 1900, d: 0.03, g: 0.7 });
      puff(p, { at: 0.07, a: 0.03, d: 0.26, bp: [420, 900], g: 1.4 });
      pipe(p, 880, { at: 0.12, type: 'stopped', a: 0.08, hold: 0.1, d: 0.45, g: 0.12, chiff: 0 });
    },
  },
};

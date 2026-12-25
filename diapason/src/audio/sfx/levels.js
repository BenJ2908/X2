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
        p.noise({ color: 'brown', at, a: 0.006, d: 0.028, bp: [230, 170], q: 0.9, g: breath });
        p.noise({ color: 'pink', at, a: 0.004, d: 0.018, bp: [620, 480], q: 0.8, g: breath * 0.22 }); // what a small speaker has of it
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

  // ---- Watch 5, the Console -------------------------------------------------------------------------------------------
  /** Sixty kilometres taking up a new position: old timber, and something a long way behind the timber that is not timber. */
  hull_lean: {
    ...FIX,
    loud: -21,
    dur: 3.4,
    n: 4,
    pr: 3,
    ref: 12,
    range: 90,
    make(p) {
      const s = p.shape([[0, 0], [0.5, 0.8], [1.3, 1], [2.4, 0.5], [3.3, 0]]); // prettier-ignore
      p.noise({ color: 'brown', a: 0.4, hold: 1.8, d: 1, bp: [70, 120, 60], glide: 2.4, q: 1.4, g: 2, to: s });
      const f = p.rand(58, 78);
      p.tone([f, f * 1.12, f * 0.94], { type: 'reed', a: 0.5, hold: 1.4, d: 1.1, glide: 2.6, g: 0.2, to: s });
      // timber, in three places, taking it in turns
      let at = 0.3;
      for (let i = 0; i < 7; i++) {
        const c = p.rand(150, 330);
        p.noise({ color: 'pink', at, a: 0.02, hold: p.rand(0.05, 0.2), d: 0.18, bp: [c, c * p.rand(0.8, 1.3)], q: 7, g: p.rand(0.5, 1.2) });
        clack(p, { at: at + 0.05, f: c * 3.2, d: 0.03, g: 0.18, tick: 0.2 });
        at += p.rand(0.18, 0.55);
      }
    },
  },
  /** The great lung under the bridge, half a breath of it: more felt than heard. */
  lung_far: {
    ...FIX,
    loud: -25,
    dur: 4.6,
    n: 2,
    pr: 2,
    ref: 12,
    range: 100,
    vary: 0.02,
    make(p) {
      const s = p.shape([[0, 0], [1.6, 1], [3, 0.7], [4.5, 0]]); // prettier-ignore
      p.noise({ color: 'brown', a: 1.2, hold: 1.4, d: 1.8, bp: [90, 210, 90], glide: 3.6, q: 0.7, g: 2.2, to: s });
      p.noise({ color: 'pink', a: 1.4, hold: 1, d: 1.9, bp: [300, 620, 260], glide: 3.6, q: 0.9, g: 0.35, to: s });
      p.tone([41.2, 43.65, 41.2], { type: 'stopped', a: 1.2, hold: 1.2, d: 2, glide: 3.6, g: 0.35, to: s });
      clunk(p, { at: 0.05, f: 62, g: 0.35, d: 0.25, bright: 0.2 });
    },
  },

  // ---- Watch 6, the Echo ---------------------------------------------------------------------------------------------
  /** Forty's A, hummed with the mouth shut, for as long as they like. */
  hum_a: {
    loud: -24,
    dur: 4,
    loop: true,
    lap: 0.2,
    pr: 8,
    ref: 3,
    range: 30,
    make(p) {
      const n = p.len;
      const nose = p.filter('lowpass', 900, 0.7);
      p.tone(220, { type: 'vox', a: 0.001, hold: n, d: 0.1, g: 0.5, vib: [4.4, 7, 0.1], to: nose });
      p.tone(220, { type: 'reed', det: 3, a: 0.001, hold: n, d: 0.1, g: 0.12, to: nose });
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 700, q: 1.2, g: 0.05, to: nose });
    },
  },
  /** A third above it, very softly. The first two notes anybody aboard has heard at once on purpose. */
  sing_third: {
    loud: -27,
    dur: 4,
    loop: true,
    lap: 0.2,
    pr: 8,
    ref: 4,
    range: 30,
    make(p) {
      const n = p.len;
      p.tone(277.18, { type: 'vox', a: 0.001, hold: n, d: 0.1, g: 0.4, vib: [5.1, 11, 0.1] });
      p.tone(554.37, { a: 0.001, hold: n, d: 0.1, g: 0.1, vib: [5.1, 9, 0.1] });
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 2400, q: 0.8, g: 0.03 });
    },
  },
  /** One small note, and whatever is tuned to it lets go. */
  sing_note: {
    loud: -20,
    dur: 2.2,
    n: 1,
    pr: 8,
    ref: 6,
    range: 60,
    make(p) {
      p.tone([548, 554.37, 554.37], { type: 'vox', a: 0.09, hold: 0.8, d: 0.9, glide: 0.16, g: 0.5, vib: [5.2, 12, 0.35] });
      p.tone(1108.7, { a: 0.2, hold: 0.6, d: 0.9, g: 0.12 });
      p.hit(554.37, 'bell', { at: 0.5, d: 1.4, soft: 0.02, g: 0.16 });
    },
  },
  /** Foam against foam: a door that would rather not say anything. */
  door_foam: {
    loud: -27,
    dur: 0.9,
    n: 2,
    ref: 4,
    range: 22,
    make(p) {
      p.noise({ color: 'pink', a: 0.12, hold: 0.14, d: 0.4, bp: [420, 900, 300], glide: 0.6, q: 0.8, g: 0.8 });
      p.thump(58, { at: 0.42, d: 0.22, g: 0.35, from: 1.6 });
    },
  },
  /** The other kind. */
  door_squeak: {
    loud: -15,
    dur: 1.5,
    n: 2,
    pr: 7,
    ref: 7,
    range: 50,
    make(p) {
      p.squeak({ dur: 1.1, rate: [70, 210], modes: [[980, 1, 0.012], [2140, 0.7, 0.008], [3320, 0.4, 0.005]], g: 0.4 }); // prettier-ignore
      p.squeak({ at: 0.75, dur: 0.6, rate: [240, 90], modes: [[1240, 1, 0.012], [2610, 0.6, 0.007]], g: 0.3 }); // prettier-ignore
      p.noise({ color: 'pink', a: 0.1, hold: 0.5, d: 0.4, bp: 500, q: 0.8, g: 0.2 });
    },
  },
  /** The kettle has something to say, and goes on saying it until somebody comes. */
  kettle_whistle: {
    loud: -14,
    dur: 3,
    loop: true,
    lap: 0.1,
    pr: 7,
    ref: 6,
    range: 60,
    make(p) {
      const n = p.len;
      p.tone([1870, 1890, 1880], { type: 'whistle', a: 0.001, hold: n, d: 0.1, glide: n, g: 0.3, vib: [6.3, 16, 0.1] });
      p.tone(2510, { type: 'whistle', a: 0.001, hold: n, d: 0.1, g: 0.14, vib: [5.1, 20, 0.1] });
      p.noise({ color: 'white', a: 0.001, hold: n, d: 0.1, bp: 5200, q: 0.9, g: 0.14 });
    },
  },
};

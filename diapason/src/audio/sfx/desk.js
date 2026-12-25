// Small human things: tea, paper, coins, telephones. The station is a workplace before it is anything else.
import { pipe, clack, clunk, puff, whoosh, rustle, bounces, clicks } from './parts.js';

const NEAR = { pr: 4, ref: 2.2, range: 22, max: 4 };
const ENAMEL = [[1, 1, 0.16], [1.72, 0.8, 0.13], [2.61, 0.6, 0.09], [3.9, 0.4, 0.05]]; // prettier-ignore

export default {
  /** It sings an A when it is ready. Somebody lifts it off. */
  kettle: {
    ...NEAR,
    loud: -21,
    dur: 4.6,
    n: 1,
    range: 30,
    make(p) {
      const boil = p.shape([[0, 0.2], [1.6, 0.7], [3.2, 1], [3.5, 0.3], [4.5, 0]]); // prettier-ignore
      p.grains({ dur: 4, n: 240, f: [240, 1100], d: [0.012, 0.05], g: 0.5, dirt: 0.1, to: boil });
      p.noise({ color: 'pink', a: 0.4, hold: 2.8, d: 0.9, bp: [420, 900], q: 0.8, g: 0.8, to: boil });
      const sing = p.shape([[0.5, 0], [1.9, 0.4], [2.5, 1], [3.3, 0.9], [3.55, 0]]); // prettier-ignore
      p.tone([620, 760, 872, 880, 880, 700], { type: 'whistle', at: 0.5, a: 0.05, hold: 3, d: 0.1, glide: 3.05, g: 0.34, vib: [7, 14, 1], to: sing });
      p.noise({ at: 0.5, a: 0.05, hold: 3, d: 0.1, bp: [1500, 1760], q: 9, g: 0.7, to: sing });
      p.hit(610, 'tin', { at: 3.62, d: 0.3, soft: 0.0004, g: 0.3 });
    },
  },
  cup: {
    ...NEAR,
    loud: -25,
    dur: 0.5,
    n: 4,
    make(p) {
      p.hit(p.rand(900, 1080), ENAMEL, { d: 1.2, soft: 0.0002, g: 0.5 });
      p.hit(215, 'wood', { d: 0.07, soft: 0.0006, g: 0.8 });
      p.rattle([[0.05, 0.5], [0.075, 0.3]], [[1010, 1, 0.08], [1750, 0.6, 0.05]], { g: 0.25 }); // prettier-ignore
    },
  },
  pour: {
    ...NEAR,
    loud: -28,
    dur: 2.4,
    n: 2,
    make(p) {
      const s = p.shape([[0, 0], [0.1, 1], [1.9, 0.9], [2.1, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.02, hold: 2, d: 0.1, bp: [520, 720, 1250], glide: 2, q: 7, g: 2.4, to: s });
      p.grains({ dur: 2, n: 200, f: [900, 4200], d: [0.006, 0.02], g: 0.4, dirt: 0.2, to: s });
      p.grains({ at: 2.02, dur: 0.26, n: 5, f: [1100, 2100], d: [0.02, 0.04], g: 0.8, dirt: 0 });
    },
  },
  paper: {
    ...NEAR,
    loud: -28,
    dur: 0.7,
    n: 4,
    make(p) {
      rustle(p, { dur: 0.42, bp: 3400, g: 1.6 });
      p.noise({ color: 'crackle', at: 0.04, a: 0.05, hold: 0.12, d: 0.3, bp: 2600, q: 0.5, g: 2.2 });
      p.grains({ dur: 0.5, n: 60, f: [1800, 9000], d: [0.002, 0.007], g: 0.5, dirt: 0.8 });
    },
  },
  page: {
    ...NEAR,
    loud: -29,
    dur: 0.5,
    n: 4,
    send: 0,
    make(p) {
      whoosh(p, { dur: 0.26, low: 1300, high: 3600, q: 0.7, g: 1 });
      p.grains({ dur: 0.24, n: 26, f: [1600, 7000], d: [0.002, 0.006], g: 0.4, dirt: 0.8 });
      p.tone([260, 170], { at: 0.24, a: 0.001, d: 0.05, g: 0.4 });
      p.noise({ color: 'pink', at: 0.24, a: 0.001, d: 0.03, lp: 2600, g: 0.5 });
    },
  },
  /** Pad. Paper. Approved. */
  stamp: {
    ...NEAR,
    loud: -17,
    dur: 0.62,
    n: 4,
    pr: 6,
    make(p) {
      p.hit(330, 'wood', { d: 0.05, soft: 0.0008, g: 0.5 });
      p.noise({ color: 'cloth', a: 0.002, d: 0.05, bp: 900, g: 1 });
      p.tone([240, 92], { at: 0.2, a: 0.001, d: 0.12, glide: 0.03, g: 1 });
      p.hit(175, 'wood', { at: 0.2, d: 0.16, soft: 0.0004, g: 1 });
      p.noise({ at: 0.2, a: 0.0005, d: 0.02, bp: 1900, q: 0.6, g: 0.8 });
      p.hit(1250, 'tin', { at: 0.205, d: 0.07, g: 0.14 });
      p.noise({ color: 'pink', at: 0.29, a: 0.004, d: 0.03, bp: 1500, g: 0.3 });
    },
  },
  coin: {
    ...NEAR,
    loud: -25,
    dur: 1.1,
    n: 4,
    pr: 5,
    make(p) {
      const f = p.rand(2500, 2900);
      p.rattle(
        [...bounces(5, 0.13, 0.66), ...bounces(9, 0.045, 0.93, 0.4).map(([t, v]) => [t, v * 0.22])],
        [
          [f, 1, 0.24],
          [f * 1.51, 0.7, 0.17],
          [f * 2.32, 0.5, 0.1],
        ],
        { g: 0.35, wander: 0.25 },
      );
      p.hit(300, 'wood', { d: 0.04, g: 0.5 });
    },
  },
  coins: {
    ...NEAR,
    loud: -22,
    dur: 1.2,
    n: 2,
    pr: 5,
    make(p) {
      const t = Array.from({ length: 16 }, (_, i) => [0.02 + 0.6 * Math.pow(i / 16, 0.8) + p.rand(0, 0.03), p.rand(0.4, 1)]);
      p.rattle(t, [[2600, 1, 0.14], [3950, 0.7, 0.1], [6100, 0.4, 0.05]], { g: 0.3, wander: 0.7 }); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 0.5, d: 0.2, bp: 700, q: 0.8, g: 0.4 });
    },
  },
  footlocker: {
    ...NEAR,
    loud: -19,
    dur: 1.3,
    n: 2,
    pr: 6,
    make(p) {
      clack(p, { f: 980, d: 0.07, g: 0.8, low: 190 });
      clack(p, { at: 0.13, f: 1060, d: 0.07, g: 0.9, low: 200 });
      p.squeak({
        at: 0.26,
        dur: 0.46,
        rate: [46, 96],
        modes: [
          [520, 1, 0.02],
          [930, 0.8, 0.014],
          [1720, 0.4, 0.008],
        ],
        g: 0.4,
        rough: 0.4,
      });
      p.hit(140, 'wood', { at: 0.76, d: 0.2, soft: 0.0008, g: 1 });
      p.hit(410, 'tin', { at: 0.765, d: 0.16, g: 0.24 });
      rustle(p, { at: 0.8, dur: 0.3, bp: 1100, g: 0.6 });
    },
  },
  /** Somebody who learned on a church organ. */
  typewriter: {
    ...NEAR,
    loud: -23,
    dur: 1.3,
    n: 5,
    make(p, i) {
      const n = 6 + (i % 3);
      let t = 0;
      for (let k = 0; k < n; k++, t += p.rand(0.085, 0.17)) {
        const v = p.rand(0.6, 1);
        p.hit(p.rand(1500, 1900), 'tin', { at: t, d: 0.045, g: 0.4 * v, soft: 0.0001 });
        p.hit(p.rand(260, 320), 'wood', { at: t + 0.004, d: 0.05, g: 0.7 * v, soft: 0.0006 });
        p.noise({ at: t, a: 0.0004, d: 0.012, hp: 1800, g: 0.5 * v });
      }
      if (i === 4) p.hit(2093, 'bell', { at: 0.95, d: 0.3, g: 0.2 });
    },
  },
  typewriter_return: {
    ...NEAR,
    loud: -21,
    dur: 1.1,
    n: 1,
    make(p) {
      p.hit(1975.5, 'bell', { d: 0.6, soft: 0.0001, g: 0.3 });
      p.rattle(clicks(18, 0.017, 0.24), [[1250, 1, 0.02], [2380, 0.6, 0.012]], { g: 0.36 }); // prettier-ignore
      clunk(p, { at: 0.57, f: 160, g: 0.9, d: 0.12, bright: 0.8 });
    },
  },
  /** Two rings and a wait: loop it and it keeps proper time. */
  telephone: {
    ...NEAR,
    loud: -19,
    dur: 3,
    n: 1,
    pr: 6,
    range: 40,
    keep: true,
    make(p) {
      const t = [];
      for (const from of [0, 0.62]) for (let k = 0; k < 9; k++) t.push([from + k * 0.045, 0.7 + 0.3 * p.rng()]);
      p.rattle(t, [[1318.5, 1, 0.42], [1329, 0.7, 0.4], [3520, 0.4, 0.2], [5270, 0.2, 0.1]], { g: 0.16, wander: 0.15 }); // prettier-ignore
      p.rattle(t.map(([a, v]) => [a + 0.022, v]), [[1108.7 * 1.0595, 1, 0.42], [3100, 0.4, 0.2]], { g: 0.16, wander: 0.15 }); // prettier-ignore
      p.rattle(t, [[420, 1, 0.03], [900, 0.6, 0.02]], { g: 0.2 }); // prettier-ignore
    },
  },
  telephone_up: {
    ...NEAR,
    loud: -25,
    dur: 0.5,
    n: 2,
    make(p) {
      clack(p, { f: 760, set: 'wood', d: 0.06, g: 0.9, low: 180 });
      p.hit(1318.5, 'bell', { at: 0.01, d: 0.3, g: 0.08 });
      clack(p, { at: 0.12, f: 1300, d: 0.03, g: 0.3 });
    },
  },
  /** Good morning. This is your station speaking. */
  tannoy_chime: {
    loud: -22,
    dur: 3.4,
    n: 1,
    pr: 7,
    max: 1,
    vary: 0,
    ref: 9,
    range: 120,
    make(p) {
      const horn = p.chain([['highpass', 380, 0.8], ['peaking', 1500, 1, 7], ['lowpass', 3300, 0.8]], p.drive(1.8)); // prettier-ignore
      clack(p, { f: 900, d: 0.03, g: 0.5, to: horn });
      p.noise({ color: 'pink', a: 0.02, hold: 2.6, d: 0.3, bp: 1200, g: 0.05, to: horn });
      [
        [0.12, 440],
        [0.5, 659.26],
        [0.88, 880],
        [1.3, 739.99],
      ].forEach(([t, f], i) => {
        // prettier-ignore
        pipe(p, f, { at: t, a: 0.012, hold: i === 3 ? 0.5 : 0.2, d: i === 3 ? 1.2 : 0.6, g: 0.4, chiff: 0.5, air: 0.03, to: horn });
        p.hit(f * 2, 'bell', { at: t, d: 0.7, g: 0.1, to: horn });
      });
    },
  },
  radio_on: {
    bus: 'ui',
    loud: -29,
    dur: 0.32,
    n: 3,
    pr: 6,
    vary: 0,
    send: 0,
    make(p) {
      clack(p, { f: 1700, d: 0.018, g: 0.6 });
      p.noise({ at: 0.006, a: 0.002, hold: 0.05, d: 0.14, bp: 1700, q: 0.6, g: 0.5 });
      p.tone(880, { type: 'hollow', at: 0.012, a: 0.002, hold: 0.02, d: 0.05, g: 0.12 });
    },
  },
  radio_off: {
    bus: 'ui',
    loud: -30,
    dur: 0.3,
    n: 3,
    pr: 6,
    vary: 0,
    send: 0,
    make(p) {
      p.noise({ a: 0.002, hold: 0.07, d: 0.03, bp: 1900, q: 0.6, g: 0.5 });
      clack(p, { at: 0.09, f: 1450, d: 0.02, g: 0.7 });
    },
  },
  /** Two drops and a squeak that thinks better of it. */
  oil: {
    ...NEAR,
    loud: -25,
    dur: 1.5,
    n: 1,
    pr: 6,
    make(p) {
      for (const t of [0, 0.22, 0.4]) {
        p.tone([420, 1150], { at: t, a: 0.002, d: 0.05, glide: 0.04, g: 0.5 });
        clack(p, { at: t, f: 1500, d: 0.02, g: 0.25 });
      }
      p.squeak({ at: 0.62, dur: 0.5, rate: [180, 60], modes: [[1580, 1, 0.012], [2740, 0.6, 0.008]], g: 0.3, rough: 0.3 }); // prettier-ignore
      p.tone([700, 880], { type: 'whistle', at: 1.06, a: 0.04, d: 0.3, g: 0.12 });
    },
  },
  key_turn: {
    ...NEAR,
    loud: -23,
    dur: 0.6,
    n: 2,
    pr: 5,
    make(p) {
      p.rattle(clicks(3, 0.05), [[2100, 1, 0.02], [3700, 0.6, 0.012]], { g: 0.4 }); // prettier-ignore
      clunk(p, { at: 0.26, f: 150, g: 1, d: 0.12, bright: 1 });
      clack(p, { at: 0.31, f: 1100, d: 0.05, g: 0.4 });
    },
  },
  pen: {
    ...NEAR,
    loud: -33,
    dur: 0.9,
    n: 3,
    make(p) {
      const t = Array.from({ length: 7 }, (_, i) => i * 0.11 + p.rand(0, 0.03));
      for (const x of t) p.noise({ color: 'cloth', at: x, a: 0.012, hold: 0.02, d: 0.05, bp: p.rand(2600, 4200), q: 1.1, g: p.rand(0.6, 1.2) });
    },
  },
  /** An organ stop: a long rod in a wooden jamb with a felt at the end. */
  stop: {
    ...NEAR,
    loud: -19,
    dur: 0.8,
    n: 3,
    pr: 6,
    make(p) {
      p.noise({ color: 'cloth', a: 0.02, hold: 0.08, d: 0.06, bp: [500, 900], q: 0.8, g: 1.4 });
      p.hit(240, 'wood', { at: 0.13, d: 0.18, soft: 0.0007, g: 1 });
      p.tone([190, 96], { at: 0.13, a: 0.001, d: 0.1, glide: 0.03, g: 0.7 });
      puff(p, { at: 0.17, a: 0.03, hold: 0.05, d: 0.36, bp: [420, 900], q: 1.4, g: 0.8 });
      pipe(p, 220, { at: 0.18, type: 'stopped', a: 0.05, hold: 0.06, d: 0.34, g: 0.12, chiff: 0.6 });
    },
  },
  stop_push: {
    ...NEAR,
    loud: -22,
    dur: 0.5,
    n: 3,
    pr: 7,
    send: 0,
    make(p) {
      p.hit(262, 'wood', { d: 0.14, soft: 0.0006, g: 1 });
      p.tone([230, 110], { a: 0.001, d: 0.09, glide: 0.03, g: 0.7 });
      p.hit(880, 'bar', { at: 0.004, d: 0.24, g: 0.1 });
    },
  },
  /** Split-flap board: a whole word turning over. */
  flap: {
    ...NEAR,
    loud: -26,
    dur: 0.6,
    n: 3,
    make(p) {
      const t = Array.from({ length: 13 }, (_, i) => [0.02 + 0.42 * (i / 13) + p.rand(0, 0.02), p.rand(0.4, 1)]);
      p.rattle(t, [[620, 1, 0.012], [1350, 0.8, 0.008], [2700, 0.5, 0.005]], { g: 0.6, wander: 0.8 }); // prettier-ignore
      for (const [x] of t) p.noise({ at: x, a: 0.0006, d: 0.012, bp: 2400, q: 0.7, g: 0.3 });
    },
  },
  snore: {
    ...NEAR,
    loud: -25,
    dur: 2.6,
    n: 3,
    ref: 3,
    make(p) {
      const s = p.shape([[0, 0], [0.5, 0.8], [0.95, 1], [1.1, 0]]); // prettier-ignore
      p.squeak({
        dur: 1.1,
        rate: [27, 38],
        modes: [
          [230, 1, 0.03],
          [470, 0.8, 0.02],
          [890, 0.4, 0.01],
        ],
        g: 1,
        rough: 0.5,
        swell: 0.6,
        to: s,
      });
      p.noise({ color: 'pink', a: 0.2, hold: 0.7, d: 0.15, bp: [420, 700], q: 1, g: 0.5, to: s });
      const o = p.shape([[1.35, 0], [1.6, 1], [2.5, 0]]); // prettier-ignore
      p.noise({ color: 'pink', at: 1.35, a: 0.05, hold: 0.4, d: 0.7, bp: [900, 420], q: 1.2, g: 0.6, to: o });
      p.tone([330, 262], { type: 'whistle', at: 1.4, a: 0.1, hold: 0.2, d: 0.7, g: 0.07, to: o });
    },
  },
  wake: {
    ...NEAR,
    loud: -19,
    dur: 0.8,
    n: 2,
    pr: 6,
    make(p) {
      p.squeak({ dur: 0.16, rate: [40, 90], modes: [[320, 1, 0.02], [640, 0.8, 0.014], [1300, 0.4, 0.008]], g: 1, rough: 0.6 }); // prettier-ignore
      p.noise({ color: 'pink', at: 0.12, a: 0.03, d: 0.18, bp: [600, 1600], q: 1.2, g: 0.8 });
      rustle(p, { at: 0.2, dur: 0.4, bp: 1300, g: 1.4 });
      p.rattle([[0.3, 0.8], [0.36, 0.5], [0.46, 0.4]], [[1150, 1, 0.04], [2100, 0.7, 0.03]], { g: 0.3 }); // prettier-ignore
    },
  },
  scissors: {
    ...NEAR,
    loud: -30,
    dur: 0.7,
    n: 3,
    make(p) {
      for (const t of [0, 0.19, 0.38]) {
        p.noise({ at: t, a: 0.03, d: 0.03, bp: [5200, 7600], q: 1.6, g: 0.5 });
        p.hit(3100, 'bar', { at: t + 0.05, d: 0.08, g: 0.16 });
      }
    },
  },
  /** A note to try a pipe with. `rate` tunes it: 1 is A3. */
  organ_note: {
    loud: -21,
    dur: 2.2,
    n: 1,
    pr: 6,
    vary: 0,
    ref: 6,
    range: 80,
    make(p) {
      pipe(p, 220, { a: 0.05, hold: 1, d: 0.9, g: 0.5, chiff: 0.7 });
      pipe(p, 440, { at: 0.01, a: 0.05, hold: 1, d: 0.8, g: 0.24 });
      pipe(p, 110, { a: 0.09, hold: 1, d: 1, type: 'stopped', g: 0.36 });
    },
  },
  glass_note: {
    loud: -26,
    dur: 2.4,
    n: 1,
    pr: 6,
    vary: 0,
    ref: 4,
    range: 40,
    make(p) {
      p.hit(880, 'glass', { d: 2.1, soft: 0.0005, g: 0.5, jitter: 0.1 });
      p.tone(880, { a: 0.12, d: 1.8, g: 0.18, vib: [4.5, 6, 0.6] });
    },
  },
  applause: {
    loud: -20,
    dur: 4.5,
    n: 1,
    ch: 2,
    pr: 6,
    make(p) {
      for (const side of [-0.7, 0.1, 0.7])
        p.grains({
          dur: 4,
          n: 420,
          f: [700, 2600],
          d: [0.006, 0.02],
          g: 0.6,
          dirt: 0.75,
          when: (u) => u,
          size: (u) => Math.min(1, u * 6) * (1 - u) ** 0.6,
          to: p.pan(side),
        });
    },
  },
};

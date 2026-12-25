// The building itself. Doors breathe out, lifts hum in tune, and most things end in a well-made clunk.
import { pipe, clack, clunk, puff, whoosh, rustle, bounces, clicks } from './parts.js';

const SLAT = [[720, 1, 0.045], [1290, 0.8, 0.035], [2240, 0.5, 0.022]]; // prettier-ignore
const FIX = { pr: 5, ref: 3.5, range: 45, max: 4 };

export default {
  /** Louvres rolling up on a sigh of organ wind. Play at rate 0.92 for closing. */
  door: {
    ...FIX,
    loud: -23,
    dur: 1.0,
    n: 4,
    make(p) {
      const s = p.shape([[0, 0], [0.09, 1], [0.3, 0.75], [0.85, 0]]); // prettier-ignore
      for (const f of [220, 329.63]) pipe(p, f, { a: 0.03, hold: 0.45, d: 0.35, g: 0.24, chiff: 0.5, air: 0.12, to: s });
      p.noise({ color: 'pink', a: 0.03, hold: 0.4, d: 0.4, bp: [500, 1500, 480], glide: 0.8, q: 0.8, g: 1, to: s });
      clack(p, { f: 760, d: 0.06, g: 0.55, low: 150 });
      const roll = Array.from({ length: 10 }, (_, i) => [0.035 + i * 0.034 + p.rand(-0.005, 0.005), 0.5 + 0.5 * p.rng()]);
      p.rattle(roll, SLAT, { g: 0.3, wander: 0.5 });
      clunk(p, { at: 0.4, f: 150, g: 0.5, d: 0.1, bright: 0.4 });
    },
  },
  door_heavy: {
    ...FIX,
    loud: -17,
    dur: 2.0,
    n: 3,
    ref: 5,
    range: 70,
    make(p) {
      clunk(p, { f: 98, g: 1, d: 0.2, bright: 0.8 });
      clunk(p, { at: 0.13, f: 116, g: 0.8, d: 0.18, bright: 0.8 });
      const s = p.shape([[0.12, 0], [0.24, 1], [1.02, 0.9], [1.12, 0]]); // prettier-ignore
      p.noise({ color: 'brown', at: 0.12, a: 0.01, hold: 0.95, d: 0.05, lp: 900, g: 0.8, to: s });
      p.noise({ color: 'pink', at: 0.12, a: 0.01, hold: 0.95, d: 0.05, bp: [380, 760], q: 1.6, g: 1.6, to: s });
      for (const f of [110, 164.81]) p.tone([f * 0.94, f], { type: 'reed', at: 0.16, a: 0.08, hold: 0.75, d: 0.5, glide: 0.2, g: 0.2 });
      p.rattle(clicks(13, 0.064, 0.2), [[640, 1, 0.05], [1130, 0.7, 0.04], [2060, 0.4, 0.02]], { g: 0.5, wander: 0.5 }); // prettier-ignore
      clunk(p, { at: 1.08, f: 72, g: 1.5, d: 0.36, bright: 0.7 });
      puff(p, { at: 1.1, a: 0.01, d: 0.5, bp: [1300, 420], g: 0.9 });
    },
  },
  /** Forty metres of louvre coming down. */
  shutter_big: {
    ...FIX,
    loud: -12,
    dur: 5.2,
    n: 1,
    pr: 8,
    ref: 14,
    range: 180,
    make(p) {
      const room = p.tail({ t: 1.6, lp: 2600, hp: 60, g: 0.4 });
      const bus = p.gain(1);
      bus.connect(room);
      clunk(p, { f: 82, g: 1, d: 0.3, bright: 1, to: bus });
      const slats = [];
      for (let t = 0.3, i = 0; t < 3.3; i++, t += 0.082 * Math.pow(0.986, i)) slats.push([t, 0.4 + 0.6 * (t / 3.3)]);
      p.rattle(slats, [[410, 1, 0.09], [735, 0.9, 0.07], [1290, 0.7, 0.05], [2350, 0.4, 0.03]], { g: 0.8, wander: 0.6, to: bus }); // prettier-ignore
      const s = p.shape([[0.2, 0], [0.8, 0.6], [3.2, 1], [3.42, 0]], bus); // prettier-ignore
      p.noise({ color: 'brown', at: 0.2, a: 0.01, hold: 3.2, d: 0.05, lp: 420, g: 0.8, to: s });
      p.squeak({
        at: 0.5,
        dur: 2.6,
        rate: [24, 41],
        modes: [
          [330, 1, 0.03],
          [590, 0.7, 0.02],
          [1180, 0.4, 0.012],
        ],
        g: 0.24,
        rough: 0.5,
        to: bus,
      });
      p.tone([82.4, 110], { type: 'bowed', at: 0.3, a: 0.4, hold: 2.5, d: 0.3, glide: 2.8, g: 0.2, to: bus });
      p.thump(39, { at: 3.42, d: 1.1, g: 1.6, from: 3.4, to: bus });
      clunk(p, { at: 3.42, f: 64, g: 1.5, d: 0.6, bright: 1, to: bus });
      p.hit(233, 'plate', { at: 3.42, d: 1.3, soft: 0.0004, g: 0.4, to: bus });
      p.noise({ color: 'pink', at: 3.43, a: 0.002, d: 0.9, lp: [3000, 300], g: 1.2, to: bus });
    },
  },
  shutter_small: {
    ...FIX,
    loud: -17,
    dur: 1.6,
    n: 2,
    make(p) {
      clack(p, { f: 520, d: 0.1, g: 0.8, low: 140 });
      const slats = Array.from({ length: 24 }, (_, i) => [0.06 + i * 0.035 + p.rand(-0.006, 0.006), 0.5 + 0.5 * p.rng()]);
      p.rattle(slats, SLAT, { g: 0.45, wander: 0.5 });
      p.noise({ color: 'pink', at: 0.05, a: 0.05, hold: 0.7, d: 0.2, bp: 520, q: 0.8, g: 0.8 });
      clunk(p, { at: 0.94, f: 105, g: 1, d: 0.22, bright: 0.8 });
    },
  },
  lift_start: {
    ...FIX,
    loud: -20,
    dur: 2.2,
    n: 1,
    make(p) {
      clack(p, { f: 980, d: 0.05, g: 0.8, low: 190 });
      clunk(p, { at: 0.2, f: 84, g: 1, d: 0.26, bright: 0.6 });
      const lid = p.filter('lowpass', [500, 1500], 0.7);
      for (const det of [-6, 6])
        p.tone([41.2, 82.4, 110], { type: 'bowed', det, at: 0.28, a: 0.25, hold: 0.9, d: 0.7, glide: 1.2, g: 0.32, to: lid });
      p.tone([164.8, 440], { type: 'flue', at: 0.28, a: 0.3, hold: 0.8, d: 0.6, glide: 1.2, g: 0.1 });
      p.squeak({ at: 0.32, dur: 0.6, rate: [22, 44], modes: [[430, 1, 0.02], [760, 0.6, 0.015]], g: 0.16, rough: 0.5 }); // prettier-ignore
    },
  },
  lift_run: {
    ...FIX,
    loud: -28,
    dur: 4,
    loop: true,
    make(p) {
      const n = p.len;
      const lid = p.filter('lowpass', 1300, 0.7);
      for (const [f, g] of [
        [110, 0.5],
        [220, 0.28],
        [329.75, 0.16],
        [440, 0.12],
      ])
        p.tone(f, { type: 'bowed', a: 0.001, hold: n, d: 0.1, g, trem: [6, 0.18], to: lid });
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 640, q: 0.7, g: 0.55 });
      p.rattle(
        [
          [0.6, 1],
          [0.68, 0.6],
          [2.6, 0.9],
          [2.68, 0.5],
        ],
        [
          [250, 1, 0.07],
          [520, 0.7, 0.05],
          [1130, 0.3, 0.03],
        ],
        { g: 0.22 },
      );
    },
  },
  lift_stop: {
    ...FIX,
    loud: -20,
    dur: 2.6,
    n: 1,
    make(p) {
      const lid = p.filter('lowpass', [1500, 400], 0.7);
      for (const det of [-6, 6]) p.tone([110, 82.4, 55], { type: 'bowed', det, a: 0.06, hold: 0.4, d: 0.8, glide: 0.95, g: 0.4, to: lid });
      p.tone([440, 164.8], { type: 'flue', a: 0.06, hold: 0.35, d: 0.6, glide: 0.95, g: 0.1 });
      clunk(p, { at: 0.86, f: 78, g: 1, d: 0.3, bright: 0.6 });
      clack(p, { at: 1.02, f: 820, d: 0.06, g: 0.5 });
      p.hit(1318.5, 'bell', { at: 1.16, d: 1.0, soft: 0.0002, g: 0.3 });
    },
  },
  /** Rails singing under a tram: two bogies' worth of joints in every bar. */
  tram_run: {
    ...FIX,
    loud: -25,
    dur: 4.8,
    ch: 2,
    loop: true,
    ref: 6,
    range: 80,
    make(p) {
      const n = p.len;
      p.noise({ color: 'brown', a: 0.001, hold: n, d: 0.1, lp: 240, g: 0.16 });
      for (const side of [-1, 1]) {
        const to = p.pan(side * 0.6);
        p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: side < 0 ? 560 : 720, q: 0.9, g: 0.3, to });
        for (const [f, r] of [
          [440, 0.21],
          [659.25, 0.35],
          [880, 0.16],
          [1318.5, 0.42],
        ]) {
          // prettier-ignore
          const swell = p.gain(0.5, to);
          p.lfo(swell.gain, r * (side < 0 ? 1 : 1.27), 0.45);
          p.tone(f, { type: 'flue', det: side * 5, a: 0.001, hold: n, d: 0.1, g: 40 / f, to: swell });
        }
      }
      for (const [t, v] of [
        [0.3, 1],
        [0.43, 0.8],
        [2.7, 0.95],
        [2.83, 0.75],
      ])
        clunk(p, { at: t, f: 110, g: 0.8 * v, d: 0.14, bright: 1.4, to: p.pan(t > 2 ? 0.3 : -0.2) });
    },
  },
  tram_stop: {
    ...FIX,
    loud: -17,
    dur: 3.4,
    n: 1,
    ref: 6,
    range: 80,
    make(p) {
      const s = p.shape([[0, 0], [0.4, 0.7], [1.5, 1], [1.9, 0]]); // prettier-ignore
      p.tone([1174.7, 1046, 880], { type: 'bowed', a: 0.05, hold: 1.8, d: 0.1, glide: 1.8, g: 0.16, vib: [31, 26], to: s });
      p.tone([2349, 2093, 1760], { a: 0.05, hold: 1.8, d: 0.1, glide: 1.8, g: 0.08, to: s });
      p.noise({ color: 'pink', a: 0.05, hold: 1.7, d: 0.2, bp: [900, 420], q: 0.8, g: 0.9, to: s });
      clunk(p, { at: 1.92, f: 70, g: 1.1, d: 0.3, bright: 0.6 });
      p.noise({ at: 2.05, a: 0.02, hold: 0.15, d: 0.8, hp: 1300, lp: [9000, 2600], g: 0.5 });
      clunk(p, { at: 2.12, f: 92, g: 0.6, d: 0.2 });
    },
  },
  tram_bell: {
    ...FIX,
    loud: -19,
    dur: 1.7,
    n: 1,
    ref: 7,
    range: 90,
    make(p) {
      for (const [t, v] of [
        [0, 1],
        [0.24, 0.85],
      ]) {
        // prettier-ignore
        p.hit(587.33, 'bell', { at: t, d: 1.1, g: 0.5 * v, soft: 0.0002 });
        p.noise({ at: t, a: 0.0004, d: 0.01, hp: 2500, g: 0.3 * v });
      }
    },
  },
  /** Card in. KA-CHUNK. Ding. You are on the clock. */
  punch_clock: {
    ...FIX,
    loud: -16,
    dur: 1.5,
    n: 2,
    pr: 7,
    vary: 0.01,
    make(p) {
      p.noise({ a: 0.02, hold: 0.05, d: 0.03, bp: [2600, 4200], q: 1.2, g: 0.2 });
      p.squeak({ at: 0.13, dur: 0.07, rate: [260, 520], modes: [[1500, 1, 0.01], [2700, 0.6, 0.008]], g: 0.25 }); // prettier-ignore
      clunk(p, { at: 0.21, f: 118, g: 1.3, d: 0.2, bright: 1 });
      p.rattle([[0.212, 1], [0.236, 0.6]], [[690, 1, 0.06], [1420, 0.7, 0.05], [2850, 0.5, 0.03]], { g: 0.4 }); // prettier-ignore
      clack(p, { at: 0.31, f: 900, d: 0.05, g: 0.5 });
      p.hit(1760, 'bell', { at: 0.335, d: 0.9, soft: 0.0001, g: 0.26 });
    },
  },
  /** The plate by the shutters, there to be rung. */
  bell_plate: {
    ...FIX,
    loud: -14,
    dur: 3.6,
    n: 2,
    pr: 8,
    ref: 7,
    range: 90,
    vary: 0,
    make(p) {
      const m = [
        [1, 1, 2.6, 0.8],
        [2.41, 0.62, 1.5, 1.7],
        [2.99, 0.5, 1.3, 1.1],
        [4.02, 0.36, 0.8],
        [5.98, 0.3, 0.5],
        [8.1, 0.2, 0.3],
      ];
      p.hit(220, m, { soft: 0.0004, g: 0.42 });
      p.hit(440, m, { soft: 0.0002, g: 0.34, d: 0.8 });
      p.tone([200, 105], { a: 0.001, d: 0.09, g: 0.6 });
      p.noise({ color: 'pink', a: 0.0006, d: 0.03, bp: 1500, g: 1 });
    },
  },
  valve: {
    ...FIX,
    loud: -22,
    dur: 1.1,
    n: 4,
    make(p) {
      p.squeak({
        dur: 0.42,
        rate: [38, 66],
        modes: [
          [610, 1, 0.022],
          [1080, 0.8, 0.016],
          [1890, 0.4, 0.01],
        ],
        g: 0.5,
        rough: 0.4,
        swell: 0.4,
      });
      const s = p.shape([[0.05, 0], [0.4, 0.8], [0.62, 0.7], [1.05, 0]]); // prettier-ignore
      p.noise({ color: 'pink', at: 0.05, a: 0.01, hold: 0.95, d: 0.05, bp: [420, 980], glide: 0.5, q: 2.2, g: 1.2, to: s });
      p.tone([146.8, 220], { type: 'stopped', at: 0.1, a: 0.2, hold: 0.3, d: 0.4, glide: 0.5, g: 0.16 });
      clack(p, { at: 0.44, f: 700, d: 0.06, g: 0.4, low: 170 });
    },
  },
  lever: {
    ...FIX,
    loud: -18,
    dur: 0.62,
    n: 3,
    make(p) {
      p.rattle(clicks(4, 0.034, 0, 0.6), [[1050, 1, 0.026], [1960, 0.7, 0.02], [3300, 0.4, 0.01]], { g: 0.45 }); // prettier-ignore
      clunk(p, { at: 0.15, f: 122, g: 1.2, d: 0.2, bright: 0.9 });
      p.hit(392 / 1.19, 'bar', { at: 0.152, d: 0.28, g: 0.14 });
      clack(p, { at: 0.2, f: 640, d: 0.05, g: 0.3 });
    },
  },
  switch: {
    ...FIX,
    loud: -22,
    dur: 0.32,
    n: 3,
    make(p) {
      clack(p, { f: 1180, d: 0.045, g: 0.9, low: 240 });
      clack(p, { at: 0.028, f: 820, d: 0.05, g: 0.6 });
      p.noise({ color: 'crackle', at: 0.03, a: 0.001, d: 0.12, hp: 2200, g: 0.5 });
      p.tone(110, { type: 'reed', at: 0.03, a: 0.01, d: 0.2, g: 0.06 });
    },
  },
  /** One notch of a hand crank: the pawl rides up, drops, and the shaft takes the load. Asked for many times a turn. */
  crank: {
    ...FIX,
    loud: -21,
    dur: 0.24,
    n: 5,
    max: 3,
    make(p) {
      p.noise({ color: 'pink', a: 0.012, hold: 0.03, d: 0.05, bp: [380, 760], glide: 0.06, q: 1.6, g: 0.5 });
      p.rattle(
        [
          [0.012, 0.35],
          [0.05, 1],
          [0.074, 0.3],
        ],
        [
          [560, 1, 0.06],
          [1020, 0.9, 0.045],
          [1870, 0.6, 0.026],
          [3300, 0.3, 0.012],
        ],
        { g: 0.6, wander: 0.5 },
      );
      p.tone([220, 123.5], { at: 0.05, a: 0.001, d: 0.1, glide: 0.03, g: 0.7 });
      p.hit(p.rand(690, 760), 'bar', { at: 0.051, d: 0.12, g: 0.1 });
    },
  },
  /** One turn of a big ratchet, turning by itself. Loops cleanly. */
  crank_run: {
    ...FIX,
    loud: -22,
    dur: 1.2,
    lap: 0.08,
    loop: true,
    make(p) {
      p.rattle(
        clicks(8, 0.15, 0.06),
        [
          [560, 1, 0.05],
          [1020, 0.9, 0.04],
          [1870, 0.6, 0.025],
          [3300, 0.3, 0.012],
        ],
        { g: 0.6, wander: 0.35 },
      );
      for (let i = 0; i < 8; i++) p.tone([170, 104], { at: 0.06 + i * 0.15, a: 0.001, d: 0.06, g: 0.45 });
      const s = p.gain(0.6);
      p.lfo(s.gain, 1 / 1.2, 0.3);
      p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.05, bp: 420, q: 1.2, g: 0.8, to: s });
      p.squeak({ at: 0.1, dur: 0.5, rate: [33, 47], modes: [[710, 1, 0.02], [1240, 0.6, 0.012]], g: 0.14, rough: 0.4 }); // prettier-ignore
    },
  },
  crane_run: {
    ...FIX,
    loud: -22,
    dur: 3,
    loop: true,
    ref: 9,
    range: 90,
    make(p) {
      const n = p.len;
      const lid = p.filter('lowpass', 1700, 0.8);
      for (const [f, g] of [
        [82.333, 0.5],
        [164.667, 0.35],
        [247, 0.22],
        [329.667, 0.16],
      ])
        p.tone(f, { type: 'reed', a: 0.001, hold: n, d: 0.1, g, trem: [11, 0.25], to: lid });
      p.rattle(clicks(18, 1 / 6, 0.04), [[480, 1, 0.045], [910, 0.7, 0.03], [1750, 0.4, 0.02]], { g: 0.32, wander: 0.5 }); // prettier-ignore
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 820, q: 0.8, g: 0.5 });
    },
  },
  /** Let go of a six-ton cutter and wait. */
  crane_drop: {
    ...FIX,
    loud: -8.5,
    dur: 4.2,
    n: 1,
    pr: 10,
    ref: 14,
    range: 200,
    duck: 0.7,
    make(p) {
      clunk(p, { f: 110, g: 0.7, d: 0.2, bright: 1 });
      const fall = p.shape([[0.05, 0], [0.3, 0.3], [0.9, 0.8], [0.96, 0]]); // prettier-ignore
      p.noise({ color: 'pink', at: 0.05, a: 0.01, hold: 0.9, d: 0.02, bp: [1500, 420], glide: 0.9, q: 1.2, g: 1.4, to: fall });
      p.rattle(
        Array.from({ length: 34 }, (_, i) => [0.08 + 0.86 * Math.pow(i / 34, 0.62), 0.5]),
        [
          [1350, 1, 0.02],
          [2400, 0.6, 0.015],
        ],
        { g: 0.16 },
      );
      const bus = p.drive(2.6);
      const room = p.tail({ t: 1.5, lp: 3000, hp: 60, g: 0.42 });
      bus.connect(room);
      p.thump(35, { at: 0.95, d: 1.2, g: 1.7, from: 4, drop: 0.09 });
      clunk(p, { at: 0.95, f: 62, g: 1.6, d: 0.6, bright: 1, to: bus });
      p.noise({ at: 0.95, a: 0.0006, d: 0.7, lp: [11000, 500], g: 1.1, to: bus });
      p.hit(207, 'plate', { at: 0.952, d: 1.6, soft: 0.0001, g: 0.55, to: bus });
      p.hit(349, 'tin', { at: 0.97, d: 1.1, soft: 0.0001, g: 0.4, to: bus });
      p.rattle(
        bounces(9, 0.24, 0.76, 1.12),
        [
          [390, 1, 0.24],
          [690, 0.8, 0.18],
          [1290, 0.6, 0.1],
          [2480, 0.4, 0.05],
        ],
        { g: 0.4, wander: 0.8, to: bus },
      );
      p.grains({ at: 1.0, dur: 2.2, n: 160, f: [900, 8000], d: [0.006, 0.06], g: 0.5, when: (u) => u * u, size: (u) => 1 - 0.8 * u });
    },
  },
  steam: {
    ...FIX,
    loud: -29,
    dur: 3,
    loop: true,
    ref: 2,
    range: 18,
    make(p) {
      const n = p.len;
      const s = p.gain(0.8);
      p.lfo(s.gain, 1.667, 0.12);
      p.lfo(s.gain, 5.333, 0.08);
      p.noise({ a: 0.001, hold: n, d: 0.1, bp: 4300, q: 0.7, g: 0.8, to: s });
      p.noise({ a: 0.001, hold: n, d: 0.1, bp: 1500, q: 1.4, g: 0.25, to: s });
      p.tone(1760, { type: 'whistle', a: 0.001, hold: n, d: 0.1, g: 0.012, vib: [6, 30], to: s });
    },
  },
  /** The skin of air across the hangar mouth. It shimmers, and it is very nearly a chord. */
  wind_curtain: {
    ...FIX,
    loud: -29,
    dur: 8,
    ch: 2,
    loop: true,
    lap: 1.5,
    ref: 12,
    range: 90,
    make(p) {
      const n = p.len;
      for (const side of [-1, 1]) {
        const to = p.pan(side * 0.75);
        p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 480, q: 0.5, g: 0.55, to });
        [440, 493.88, 659.25, 880, 1318.5].forEach((f, i) => {
          const s = p.gain(0.5, to);
          p.lfo(s.gain, (i + 1) * 0.125 + (side > 0 ? 0.125 : 0), 0.48);
          p.noise({ a: 0.001, hold: n, d: 0.1, bp: f * (1 + side * 0.002), q: 42, g: 2.3 - i * 0.24, to: s });
        });
      }
    },
  },
  airlock: {
    ...FIX,
    loud: -17,
    dur: 5,
    n: 1,
    pr: 8,
    make(p) {
      clunk(p, { f: 88, g: 1.1, d: 0.26, bright: 0.8 });
      clunk(p, { at: 0.34, f: 104, g: 0.8, d: 0.22, bright: 0.7 });
      // the air going, and the sound going with it
      const lid = p.filter('lowpass', [9000, 5200, 1100, 220], 0.8, p.out, { at: 0.5, sec: 3.5 });
      const s = p.shape([[0.45, 0], [0.62, 1], [2.4, 0.7], [4.1, 0]], lid); // prettier-ignore
      p.noise({ at: 0.45, a: 0.01, hold: 3.6, d: 0.1, bp: 2600, q: 0.5, g: 0.9, to: s });
      p.noise({ color: 'pink', at: 0.45, a: 0.01, hold: 3.6, d: 0.1, bp: [900, 260], glide: 3, q: 1.2, g: 1.1, to: s });
      p.tone([220, 164.8, 110], { type: 'stopped', at: 0.5, a: 0.3, hold: 2.2, d: 1, glide: 3.2, g: 0.26, to: s });
      p.tone([130, 55], { at: 4.1, a: 0.002, d: 0.3, glide: 0.05, g: 0.8 });
      p.hit(196, 'plate', { at: 4.1, d: 0.4, soft: 0.0016, g: 0.3 });
    },
  },
  hatch: {
    ...FIX,
    loud: -20,
    dur: 0.9,
    n: 2,
    make(p) {
      p.squeak({ dur: 0.26, rate: [52, 30], modes: [[480, 1, 0.02], [870, 0.7, 0.016], [1600, 0.4, 0.01]], g: 0.5, rough: 0.5 }); // prettier-ignore
      clunk(p, { at: 0.36, f: 112, g: 1.1, d: 0.24, bright: 0.8 });
      clack(p, { at: 0.43, f: 760, d: 0.06, g: 0.4 });
    },
  },
  locker: {
    ...FIX,
    loud: -20,
    dur: 0.8,
    n: 3,
    make(p) {
      clack(p, { f: 1150, d: 0.05, g: 0.7 });
      p.hit(270, 'tin', { at: 0.06, d: 0.34, soft: 0.0004, g: 0.6 });
      p.squeak({ at: 0.08, dur: 0.24, rate: [70, 110], modes: [[1240, 1, 0.012], [2150, 0.5, 0.009]], g: 0.16 }); // prettier-ignore
      p.rattle([[0.09, 0.5], [0.13, 0.35], [0.18, 0.2]], [[560, 1, 0.08], [1230, 0.7, 0.05]], { g: 0.3 }); // prettier-ignore
    },
  },
  ladder: {
    ...FIX,
    loud: -26,
    dur: 0.34,
    n: 4,
    pr: 3,
    make(p) {
      p.hit(p.rand(520, 640), 'bar', { d: 0.24, soft: 0.0006, g: 0.5 });
      clack(p, { f: 340, d: 0.06, g: 0.5, tick: 0.3, low: 150 });
    },
  },
  /** A district losing its lights. */
  power_down: {
    ...FIX,
    loud: -17,
    dur: 2.6,
    n: 1,
    pr: 8,
    make(p) {
      clunk(p, { f: 84, g: 1.2, d: 0.3, bright: 0.8 });
      const lid = p.filter('lowpass', [2400, 700, 140], 0.8, p.out, { at: 0, sec: 2.2 });
      for (const [f, g] of [
        [110, 0.5],
        [220, 0.36],
        [329.6, 0.24],
        [440, 0.2],
      ])
        p.tone([f, f * 0.82, f * 0.3], { type: 'reed', a: 0.004, hold: 0.3, d: 1.9, glide: 2.1, g, to: lid });
      p.rattle([[0.05, 0.6], [0.31, 0.5], [0.66, 0.4]], [[830, 1, 0.05], [1560, 0.6, 0.03]], { g: 0.3 }); // prettier-ignore
    },
  },
  power_up: {
    ...FIX,
    loud: -18,
    dur: 2.2,
    n: 1,
    pr: 8,
    make(p) {
      clunk(p, { f: 98, g: 1, d: 0.24, bright: 0.8 });
      const lid = p.filter('lowpass', [160, 900, 3200], 0.8, p.out, { at: 0.05, sec: 1.1 });
      for (const [f, g] of [
        [110, 0.42],
        [220, 0.32],
        [329.6, 0.24],
        [440, 0.22],
        [987.8, 0.08],
      ])
        p.tone([f * 0.4, f * 0.9, f], { type: 'reed', at: 0.05, a: 0.4, hold: 0.7, d: 0.9, glide: 0.95, g, to: lid });
      for (const [t, f] of [[0.5, 1480], [0.72, 1760], [0.92, 1975.5]]) clack(p, { at: t, f, d: 0.03, g: 0.25 }); // prettier-ignore
    },
  },
};

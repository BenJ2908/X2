// Cutters, turrets and the business end of the hull.
import { pipe, clack, clunk, puff, whoosh, debris, clicks } from './parts.js';

const RIDE = { pr: 8, ref: 9, range: 160 };

export default {
  /** A cutter is a reed organ that wants to be somewhere else. rate 0.6 idles, 1 cruises, 1.5 is flat out. */
  engine_cutter: {
    ...RIDE,
    loud: -20,
    dur: 4,
    ch: 2,
    loop: true,
    ref: 7,
    doppler: 1,
    make(p) {
      const n = p.len;
      for (const side of [-1, 1]) {
        const to = p.drive(1.5, p.pan(side * 0.55), 0.8);
        const lid = p.filter('lowpass', 1900, 0.9, to);
        const flutter = p.gain(0.75, lid);
        p.lfo(flutter.gain, 27.5, 0.2);
        for (const [f, g] of [
          [55, 0.6],
          [110, 0.6],
          [164.75, 0.36],
          [220, 0.34],
          [329.5, 0.18],
          [440, 0.14],
        ])
          p.tone(f, { type: 'reed', det: side * 6, a: 0.001, hold: n, d: 0.1, g, to: flutter });
        p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 900, q: 0.8, g: 0.75, to });
        p.noise({ a: 0.001, hold: n, d: 0.1, bp: 3400, q: 0.9, g: 0.12, to });
      }
    },
  },
  engine_start: {
    ...RIDE,
    loud: -14,
    dur: 3,
    n: 1,
    make(p) {
      p.rattle(clicks(7, 0.09, 0, 0.5), [[720, 1, 0.03], [1310, 0.6, 0.02]], { g: 0.4 }); // prettier-ignore
      const lid = p.filter('lowpass', [300, 2600, 1700], 0.8, p.out, { at: 0.6, sec: 1.4 });
      for (const [f, g] of [
        [55, 0.6],
        [110, 0.6],
        [164.8, 0.36],
        [220, 0.3],
      ])
        p.tone([f * 0.35, f * 1.18, f], { type: 'reed', at: 0.6, a: 0.12, hold: 1.1, d: 1.1, glide: 1.3, g, trem: [27.5, 0.3], to: lid });
      p.noise({ at: 0.66, a: 0.01, d: 1.3, lp: [7000, 700], g: 0.7 });
      p.thump(48, { at: 0.64, d: 0.6, g: 1 });
    },
  },
  engine_stop: {
    ...RIDE,
    loud: -17,
    dur: 2.4,
    n: 1,
    make(p) {
      const lid = p.filter('lowpass', [1900, 600, 150], 0.8, p.out, { at: 0, sec: 2 });
      for (const [f, g] of [
        [55, 0.6],
        [110, 0.6],
        [164.8, 0.36],
        [220, 0.3],
      ])
        p.tone([f, f * 0.7, f * 0.25], { type: 'reed', a: 0.01, hold: 0.2, d: 1.9, glide: 1.9, g, trem: [19, 0.4], to: lid });
      puff(p, { at: 1.2, a: 0.02, d: 0.8, bp: [2200, 600], g: 0.8 });
      clunk(p, { at: 1.75, f: 92, g: 0.6, d: 0.2 });
    },
  },
  boost: {
    ...RIDE,
    loud: -11,
    dur: 2.2,
    n: 2,
    max: 2,
    make(p) {
      const bus = p.drive(2.2);
      p.noise({ color: 'pink', a: 0.05, d: 0.06, bp: [600, 2600], glide: 0.09, q: 1.3, g: 1 });
      p.thump(46, { at: 0.07, d: 0.7, g: 1.2, from: 3.4 });
      p.noise({ at: 0.07, a: 0.01, hold: 0.35, d: 1.3, lp: [9000, 4500, 500], glide: 1.6, g: 0.75, to: bus });
      for (const f of [110, 164.81, 220, 329.63])
        p.tone([f * 0.7, f * 1.5, f * 1.33], { type: 'reed', at: 0.07, a: 0.03, hold: 0.5, d: 0.95, glide: 0.8, g: 0.24, trem: [33, 0.3], to: bus });
    },
  },
  cutter_fire: {
    ...RIDE,
    loud: -12.5,
    dur: 0.6,
    n: 4,
    take: 'cycle',
    max: 4,
    make(p, i) {
      const f = [220, 329.63, 246.94, 293.66][i];
      const bus = p.drive(2);
      p.tone([560, 130], { a: 0.0008, d: 0.12, glide: 0.03, g: 1, to: bus });
      p.noise({ a: 0.0005, d: 0.09, lp: [9000, 900], g: 0.8, to: bus });
      p.tone([f * 2.02, f * 2], { type: 'reed', a: 0.002, hold: 0.02, d: 0.26, g: 0.42, to: bus });
      p.hit(f * 4, 'bar', { d: 0.2, g: 0.12 });
    },
  },
  near_miss: {
    ...RIDE,
    loud: -14,
    dur: 1.1,
    n: 3,
    max: 3,
    gap: 0.12,
    make(p) {
      const s = p.shape([[0, 0], [0.3, 1], [0.42, 0.7], [1, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 0.95, d: 0.05, bp: [1500, 1200, 420, 330], glide: 0.8, q: 1.1, g: 2, to: s });
      p.tone([164.8, 155, 104, 98], { type: 'reed', a: 0.01, hold: 0.95, d: 0.05, glide: 0.8, g: 0.45, trem: [23, 0.4], to: s });
    },
  },
  /** Twin nine-pounders, one a fifth above the other, answering each other all night. */
  turret_fire: {
    ...RIDE,
    loud: -10,
    dur: 1.0,
    n: 6,
    take: 'cycle',
    max: 6,
    vary: 0.006,
    make(p, i) {
      const f = i % 2 ? 329.63 : 220;
      const bus = p.drive(2.6);
      p.tone([620, 118], { a: 0.0006, d: 0.15, glide: 0.028, g: 1.2, to: bus });
      p.thump(i % 2 ? 52 : 44, { d: 0.3, g: 1, from: 3.6 });
      p.noise({ a: 0.0004, d: 0.19, lp: [11000, 600], g: 1, to: bus });
      p.hit(f, 'bar', { d: 0.62, soft: 0.0001, g: 0.42 });
      p.hit(f * 2, 'plate', { d: 0.3, soft: 0.0001, g: 0.16 });
      p.tone([f * 1.03, f], { type: 'reed', a: 0.003, hold: 0.03, d: 0.34, g: 0.3, to: bus });
      clack(p, { at: p.rand(0.1, 0.13), f: 700, d: 0.06, g: 0.4, low: 160 });
    },
  },
  turret_overheat: {
    ...RIDE,
    loud: -16,
    dur: 2,
    n: 1,
    make(p) {
      clunk(p, { f: 110, g: 1, d: 0.24, bright: 1 });
      p.noise({ at: 0.03, a: 0.02, hold: 0.3, d: 1.3, hp: 900, lp: [11000, 1900], g: 0.7 });
      p.tone([987.8, 740, 440], { type: 'whistle', at: 0.05, a: 0.03, hold: 0.2, d: 1.2, glide: 1.4, g: 0.2, vib: [13, 70] });
      for (const t of [0.12, 0.36]) p.tone([220, 207], { type: 'reed', at: t, a: 0.006, hold: 0.1, d: 0.08, g: 0.3 });
    },
  },
  turret_turn: {
    ...RIDE,
    loud: -29,
    dur: 2,
    loop: true,
    pr: 5,
    make(p) {
      const n = p.len;
      p.rattle(clicks(44, 1 / 22, 0.01), [[610, 1, 0.02], [1180, 0.7, 0.014]], { g: 0.3, wander: 0.4 }); // prettier-ignore
      for (const [f, g] of [
        [110, 0.4],
        [220, 0.35],
        [330, 0.2],
      ])
        p.tone(f, { type: 'bowed', a: 0.001, hold: n, d: 0.1, g, trem: [22, 0.3] });
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 700, q: 1, g: 0.5 });
    },
  },
  lock_on: {
    loud: -21,
    dur: 0.42,
    n: 1,
    pr: 8,
    vary: 0,
    send: 0,
    make(p) {
      for (const [t, f] of [
        [0, 880],
        [0.075, 880],
        [0.15, 1318.5],
      ]) {
        // prettier-ignore
        p.tone(f, { type: 'hollow', at: t, a: 0.002, hold: t > 0.1 ? 0.09 : 0.03, d: 0.05, g: 0.4 });
        clack(p, { at: t, f: 2400, d: 0.012, g: 0.2 });
      }
    },
  },
  lock_warn: {
    loud: -21,
    dur: 0.5,
    n: 1,
    pr: 8,
    vary: 0,
    send: 0,
    make(p) {
      for (const t of [0, 0.12, 0.24])
        p.tone([740, 660], { type: 'reed', at: t, a: 0.003, hold: 0.05, d: 0.04, g: 0.4, to: p.filter('bandpass', 1500, 0.8) });
    },
  },
  /** Something has hit the ship you are sitting in. */
  hull_hit: {
    ...RIDE,
    loud: -11.5,
    dur: 1.8,
    n: 4,
    max: 3,
    gap: 0.06,
    make(p) {
      const bus = p.drive(2);
      p.thump(58, { d: 0.42, g: 0.7, from: 3 });
      p.hit(p.rand(118, 140), 'plate', { d: 1, soft: 0.0003, g: 0.6, to: bus });
      p.hit(p.rand(420, 520), 'tin', { d: 0.5, soft: 0.0002, g: 0.9, to: bus });
      p.noise({ a: 0.0005, d: 0.12, lp: [8000, 900], g: 1.3, to: bus });
      p.rattle(
        Array.from({ length: 9 }, () => [p.rand(0.04, 0.5), p.rand(0.1, 0.6)]),
        [
          [1150, 1, 0.04],
          [2100, 0.7, 0.03],
          [3600, 0.4, 0.015],
        ],
        { g: 0.18, wander: 0.8 },
      );
    },
  },
  coupler_break: {
    ...RIDE,
    loud: -8,
    dur: 4,
    n: 1,
    pr: 10,
    range: 400,
    ref: 30,
    duck: 0.6,
    make(p) {
      const bus = p.drive(2.6);
      p.thump(36, { d: 1.3, g: 1.6, from: 4 });
      p.noise({ a: 0.0005, d: 1.3, lp: [12000, 1200, 200], glide: 1.1, g: 1, to: bus });
      p.hit(146.8, 'plate', { d: 2.2, soft: 0.0001, g: 0.6, to: bus });
      p.tone([220, 110, 55], { type: 'reed', at: 0.05, a: 0.02, hold: 0.4, d: 2.2, glide: 2, g: 0.4, trem: [9, 0.4], to: bus });
      debris(p, { at: 0.1, dur: 2.8, n: 120, f: [500, 6000], g: 0.45, heavy: 0.5 });
    },
  },
  /** The hammers that strike the tines, being tested. Sixty kilometres of steel takes a while to say so. */
  hammer_slam: {
    ...RIDE,
    loud: -8,
    dur: 5,
    n: 1,
    ch: 2,
    pr: 10,
    range: 600,
    ref: 40,
    duck: 0.7,
    make(p) {
      const bus = p.drive(2.2);
      clunk(p, { f: 41, g: 1.6, d: 1.1, bright: 1, to: bus });
      p.thump(27.5, { d: 1.8, g: 1.2, from: 5, drop: 0.12 });
      p.hit(220, 'plate', { d: 1.4, soft: 0.0003, g: 0.9, to: bus });
      p.noise({ color: 'pink', a: 0.002, d: 1.4, bp: [1500, 420], q: 0.4, g: 2.6, to: bus });
      for (const side of [-1, 1]) {
        p.hit(110 + side * 0.35, 'fork', { d: 5.6, soft: 0.0002, g: 0.6, to: p.pan(side * 0.8) });
        p.hit(220 + side * 0.5, 'fork', { at: 0.02, d: 5, soft: 0.0002, g: 0.6, to: p.pan(side * 0.8) });
        p.hit(329.63 + side * 0.6, 'fork', { at: 0.03, d: 4, soft: 0.0002, g: 0.34, to: p.pan(side * 0.5) });
        p.hit(440 + side * 0.7, 'fork', { at: 0.03, d: 4.4, soft: 0.0002, g: 0.26, to: p.pan(side * -0.4) });
      }
    },
  },
  hoist: {
    ...RIDE,
    loud: -22,
    dur: 2,
    loop: true,
    pr: 5,
    make(p) {
      p.rattle(clicks(16, 0.125, 0.03), [[390, 1, 0.06], [760, 0.8, 0.04], [1530, 0.5, 0.02]], { g: 0.45, wander: 0.5 }); // prettier-ignore
      for (const [f, g] of [
        [82.5, 0.5],
        [165, 0.35],
        [330, 0.15],
      ])
        p.tone(f, { type: 'reed', a: 0.001, hold: p.len, d: 0.1, g, trem: [8, 0.3], to: p.filter('lowpass', 1200) });
    },
  },
  /** Something with hooks taking hold of the outside of your tine. */
  latch: {
    ...RIDE,
    loud: -14,
    dur: 1.6,
    n: 2,
    make(p) {
      clunk(p, { f: 88, g: 0.8, d: 0.3, bright: 1 });
      p.rattle(
        [
          [0.0, 0.8],
          [0.05, 0.7],
          [0.11, 0.8],
          [0.17, 1],
        ],
        [
          [340, 1, 0.16],
          [610, 0.9, 0.12],
          [1180, 0.6, 0.06],
        ],
        { g: 1.1 },
      );
      p.squeak({
        at: 0.24,
        dur: 0.8,
        rate: [24, 38],
        modes: [
          [280, 1, 0.03],
          [520, 0.8, 0.02],
          [1100, 0.4, 0.012],
        ],
        g: 0.4,
        rough: 0.5,
      });
    },
  },
  clamp_release: {
    ...RIDE,
    loud: -15,
    dur: 1.0,
    n: 2,
    make(p) {
      p.squeak({ dur: 0.1, rate: [90, 200], modes: [[640, 1, 0.02], [1190, 0.7, 0.014]], g: 0.4, rough: 0.5 }); // prettier-ignore
      clunk(p, { at: 0.12, f: 104, g: 1.3, d: 0.3, bright: 1 });
      p.hit(294, 'bar', { at: 0.122, d: 0.6, soft: 0.0002, g: 0.3 });
      whoosh(p, { at: 0.16, dur: 0.4, low: 260, high: 700, g: 0.7 });
    },
  },
};

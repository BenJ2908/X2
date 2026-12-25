// What the player carries. Every gun is a tuned instrument fed by station wind: a knock, a push of air, and a note.
// `loud` is LUFS over an eighth of a second; quieter things have lower numbers.
import { step } from '../synth.js';
import { pipe, clack, clunk, puff, whoosh, rustle, clicks } from './parts.js';

const A3 = 220;
const HAND = { loud: -27, n: 2, pr: 6, send: 0.5 };

export default {
  /** Tight and corky, with a plucked pipe note that climbs the station's scale as a burst goes on. */
  shot_carbine: {
    loud: -13.5,
    dur: 0.62,
    n: 10,
    take: 'climb',
    pr: 8,
    max: 5,
    vary: 0,
    make(p, i) {
      const bus = p.drive(1.7);
      const f = step(15 + i);
      p.noise({ a: 0.0003, d: 0.014, hp: 2400, g: 0.75 });
      p.tone([430, 168], { a: 0.0006, d: 0.1, glide: 0.022, g: 1.2, to: bus });
      p.tone([170, 62], { a: 0.001, d: 0.14, glide: 0.045, g: 0.75, to: bus });
      p.hit(505, 'wood', { d: 0.075, soft: 0.0003, g: 0.62, to: bus });
      puff(p, { a: 0.001, d: 0.13, bp: [2100, 430], q: 0.8, g: 1.1, to: bus });
      p.hit(f, [[1, 1, 0.46], [2, 0.42, 0.28], [3.01, 0.2, 0.15], [5.1, 0.1, 0.06]], { at: 0.004, g: 0.44, jitter: 0.1 }); // prettier-ignore
      pipe(p, f, { at: 0.006, type: 'stopped', a: 0.008, hold: 0.02, d: 0.26, g: 0.13, chiff: 0.6 });
    },
  },
  /** A whole wall of louvres slapped open at once, over an open fifth. */
  shot_shutter: {
    loud: -9.5,
    dur: 0.95,
    n: 4,
    pr: 9,
    max: 3,
    make(p) {
      const bus = p.drive(2.6);
      const slats = [[0, 1], [0.006, 0.9], [0.014, 0.8], [0.025, 0.65], [0.04, 0.5]]; // prettier-ignore
      p.rattle(slats, [[690, 1, 0.07], [1240, 0.8, 0.05], [2180, 0.6, 0.035], [3650, 0.4, 0.02]], { g: 0.5, wander: 0.4 }); // prettier-ignore
      p.noise({ a: 0.0006, d: 0.34, lp: [8500, 320], g: 1, to: bus });
      puff(p, { a: 0.001, d: 0.3, bp: [1100, 240], q: 0.7, g: 1.6, to: bus });
      p.thump(48, { d: 0.42, g: 1.1, from: 3.4, drop: 0.07 });
      for (const [f, g] of [
        [110, 0.5],
        [165, 0.42],
        [220, 0.3],
      ])
        p.tone([f * 1.09, f], { type: 'reed', a: 0.004, hold: 0.03, d: 0.4, glide: 0.09, g, to: bus });
      const loose = Array.from({ length: 7 }, () => [p.rand(0.09, 0.42), p.rand(0.1, 0.5)]);
      p.rattle(loose, [[940, 1, 0.05], [1730, 0.7, 0.04], [2900, 0.5, 0.03]], { g: 0.13, wander: 0.8 }); // prettier-ignore
    },
  },
  /** A bell thrown out of a mortar. Each take is a different note. */
  shot_bell: {
    loud: -12,
    dur: 1.25,
    n: 5,
    pr: 9,
    max: 4,
    take: 'cycle',
    vary: 0.004,
    make(p, i) {
      const f = [440, 659.26, 587.33, 493.88, 880][i];
      const bend = [[0, 1.012], [0.5, 0.985], [1.2, 0.97]]; // prettier-ignore
      p.tone([310, 88], { a: 0.001, d: 0.17, glide: 0.05, g: 0.9 });
      p.thump(52, { d: 0.22, g: 0.55 });
      puff(p, { a: 0.002, d: 0.2, bp: [1300, 320], g: 1.7 });
      p.noise({ a: 0.0004, d: 0.018, hp: 2000, g: 0.7 });
      p.hit(f, 'bell', { d: 1.25, soft: 0.00005, g: 0.5, jitter: 0.12, bend });
      p.hit(f * 2.005, 'bar', { d: 0.6, soft: 0.00002, g: 0.2, bend });
    },
  },
  /** One long double reed blown much too hard. */
  shot_reed: {
    loud: -8.5,
    dur: 1.7,
    n: 3,
    pr: 10,
    max: 2,
    vary: 0.008,
    make(p) {
      const room = p.tail({ t: 1.15, lp: 3400, hp: 180, pre: 0.012, g: 0.42 });
      const bus = p.gain(1);
      bus.connect(room);
      const bite = p.drive(3.2, bus, 0.8);
      p.noise({ a: 0.0003, d: 0.035, hp: 1500, g: 1.1, to: bus });
      p.noise({ a: 0.001, d: 0.24, lp: [9500, 420], g: 0.9, to: bite });
      const honk = p.gain(1);
      honk.disconnect();
      for (const [f, q, g] of [
        [520, 3, 0.7],
        [1150, 5, 1],
        [2450, 6, 0.75],
      ])
        honk.connect(p.filter('bandpass', f, q, p.gain(g, bite)));
      for (const det of [-6, 5])
        p.tone([A3 * 1.7, A3 * 1.02, A3], { type: 'sawtooth', det, a: 0.002, hold: 0.07, d: 0.55, glide: 0.09, g: 0.9, to: honk });
      p.thump(55, { d: 0.34, g: 1.1, from: 3 });
      p.tone([1790, 1760, 1715], { type: 'whistle', at: 0.02, a: 0.05, d: 1.3, g: 0.05, glide: 1.2, trem: [21, 0.5], to: bus });
    },
  },
  /** Held down, it is a choir: a voice joins every third of a second until there are six. */
  shot_chorus: {
    loud: -21,
    dur: 3.4,
    n: 6,
    loop: true,
    stack: 0.34,
    pr: 9,
    vary: 0,
    make(p, i) {
      const f = [220, 329.63, 440, 493.88, 659.26, 880][i];
      const mouth = p.gain(0.35, p.filter('lowpass', 2600));
      for (const [hz, q, g] of [
        [740, 6, 1],
        [1120, 8, 0.7],
        [2550, 9, 0.4],
      ])
        mouth.connect(p.filter('bandpass', hz, q, p.gain(g)));
      for (const det of [-9, 0, 8]) p.tone(f, { type: 'vox', det, a: 0.001, hold: p.len, d: 0.1, g: 0.4, vib: [5.1 + p.rng(), 13], to: mouth });
      p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: f * 3, q: 3, g: 0.3 });
      p.tone(f, { type: 'reed', a: 0.001, hold: p.len, d: 0.1, g: 0.05, trem: [19, 0.7] });
    },
  },
  dry: {
    ...HAND,
    loud: -25,
    dur: 0.16,
    make(p) {
      clack(p, { f: 1050, d: 0.05, g: 0.8, low: 210 });
      puff(p, { at: 0.012, a: 0.004, d: 0.1, bp: [1500, 600], g: 0.35 });
    },
  },
  pump: {
    ...HAND,
    loud: -21,
    dur: 0.42,
    n: 3,
    make(p) {
      p.noise({ a: 0.02, hold: 0.03, d: 0.05, bp: [1500, 2500], q: 1.6, g: 0.35 });
      clack(p, { at: 0.055, f: 640, d: 0.12, g: 1, low: 170 });
      p.noise({ at: 0.14, a: 0.015, hold: 0.03, d: 0.04, bp: [2700, 1500], q: 1.6, g: 0.4 });
      clack(p, { at: 0.2, f: 520, d: 0.15, g: 1.4, low: 130 });
      p.hit(1840, 'tin', { at: 0.204, d: 0.09, g: 0.12 });
    },
  },
  shell_in: {
    ...HAND,
    dur: 0.24,
    n: 4,
    make(p) {
      p.hit(2350 * p.rand(0.94, 1.06), 'bar', { d: 0.17, g: 0.2 });
      p.noise({ at: 0.01, a: 0.02, hold: 0.02, d: 0.04, bp: [3200, 1700], q: 1.4, g: 0.24 });
      clack(p, { at: 0.085, f: 760, d: 0.07, g: 0.9, low: 190 });
    },
  },
  reload_carbine_out: {
    ...HAND,
    loud: -22,
    dur: 0.5,
    make(p) {
      p.rattle(clicks(3, 0.034), [[1700, 1, 0.02], [2900, 0.6, 0.014]], { g: 0.35 }); // prettier-ignore
      p.noise({ at: 0.09, a: 0.004, hold: 0.05, d: 0.24, hp: 1900, lp: [9000, 3600], g: 0.42 });
      p.tone([700, 330], { type: 'whistle', at: 0.095, a: 0.02, d: 0.2, g: 0.06 });
      clack(p, { at: 0.2, f: 560, d: 0.13, g: 0.9, low: 150 });
      rustle(p, { at: 0.22, dur: 0.22, g: 0.5 });
    },
  },
  reload_carbine_in: {
    ...HAND,
    loud: -20.5,
    dur: 0.62,
    make(p) {
      clack(p, { at: 0.01, f: 430, d: 0.14, g: 1.2, low: 118 });
      p.rattle(clicks(4, 0.036, 0.12, 0.6), [[1500, 1, 0.022], [2600, 0.7, 0.015]], { g: 0.4 }); // prettier-ignore
      p.noise({ at: 0.27, a: 0.13, d: 0.05, bp: [420, 2900], glide: 0.15, q: 1.3, g: 0.9 });
      p.hit(A3 * 2, 'wood', { at: 0.42, d: 0.16, g: 0.55 });
      clack(p, { at: 0.42, f: 1350, d: 0.05, g: 0.5 });
    },
  },
  reload_shutter_out: {
    ...HAND,
    loud: -21,
    dur: 0.5,
    make(p) {
      clunk(p, { f: 165, g: 0.8, d: 0.12 });
      p.rattle(
        [
          [0.05, 1],
          [0.078, 0.85],
          [0.103, 0.7],
          [0.125, 0.6],
          [0.146, 0.5],
        ],
        [
          [830, 1, 0.05],
          [1490, 0.8, 0.04],
          [2700, 0.5, 0.03],
        ],
        { g: 0.45 },
      );
      p.hit(330, 'bar', { at: 0.15, d: 0.26, g: 0.12 });
    },
  },
  reload_shutter_in: {
    ...HAND,
    loud: -19,
    dur: 0.42,
    make(p) {
      p.noise({ a: 0.03, hold: 0.02, d: 0.04, bp: [1300, 2300], q: 1.5, g: 0.3 });
      clunk(p, { at: 0.07, f: 122, g: 1.2, d: 0.2, bright: 0.9 });
      clack(p, { at: 0.13, f: 990, d: 0.07, g: 0.7 });
    },
  },
  reload_bell_out: {
    ...HAND,
    loud: -20,
    dur: 0.8,
    make(p) {
      clack(p, { f: 780, d: 0.08, g: 0.7 });
      clunk(p, { at: 0.08, f: 140, g: 1, d: 0.22, bright: 0.3 });
      for (const [t, f] of [
        [0.13, 880],
        [0.19, 1318.5],
        [0.27, 1174.7],
      ])
        p.hit(f, 'bell', { at: t, d: 0.4, g: 0.07, soft: 0.0006 });
      rustle(p, { at: 0.2, dur: 0.3, g: 0.4 });
    },
  },
  reload_bell_in: {
    ...HAND,
    loud: -18.5,
    dur: 0.8,
    make(p) {
      for (const [t, f] of [[0, 1174.7], [0.05, 880]]) p.hit(f, 'bell', { at: t, d: 0.3, g: 0.06, soft: 0.0006 }); // prettier-ignore
      clunk(p, { at: 0.1, f: 108, g: 1.3, d: 0.28, bright: 0.5 });
      p.hit(A3, 'bell', { at: 0.104, d: 0.34, g: 0.2, soft: 0.0012 });
      clack(p, { at: 0.24, f: 920, d: 0.08, g: 0.8, low: 200 });
    },
  },
  reload_reed_out: {
    ...HAND,
    loud: -22,
    dur: 0.62,
    make(p) {
      p.squeak({
        dur: 0.16,
        rate: [240, 330],
        modes: [
          [930, 1, 0.012],
          [1580, 0.7, 0.01],
          [2650, 0.4, 0.008],
        ],
        g: 0.35,
        rough: 0.35,
      });
      clack(p, { at: 0.17, f: 700, set: 'wood', d: 0.09, g: 1, low: 180 });
      p.noise({ at: 0.24, a: 0.03, hold: 0.07, d: 0.07, bp: [2100, 3300], q: 1.8, g: 0.3 });
      clack(p, { at: 0.39, f: 1240, d: 0.06, g: 0.5 });
    },
  },
  reload_reed_in: {
    ...HAND,
    loud: -20,
    dur: 0.72,
    make(p) {
      p.noise({ a: 0.03, hold: 0.06, d: 0.05, bp: [3300, 1900], q: 1.8, g: 0.3 });
      clunk(p, { at: 0.13, f: 150, g: 1.1, d: 0.16, bright: 0.7 });
      clack(p, { at: 0.2, f: 1100, d: 0.06, g: 0.7 });
      const mouth = p.filter('bandpass', 1150, 2.5);
      p.tone([A3 * 0.94, A3], { type: 'sawtooth', at: 0.3, a: 0.04, hold: 0.04, d: 0.24, g: 0.34, to: mouth });
      puff(p, { at: 0.28, a: 0.03, d: 0.24, bp: 1500, g: 0.4 });
    },
  },
  reload_chorus_out: {
    ...HAND,
    loud: -20,
    dur: 0.95,
    make(p) {
      p.rattle([[0, 1], [0.07, 0.9], [0.13, 0.8]], [[420, 1, 0.06], [900, 0.6, 0.04], [1900, 0.3, 0.02]], { g: 0.7, wander: 0.4 }); // prettier-ignore
      for (const f of [220, 329.6, 440]) p.tone([f, f * 0.82], { type: 'flue', at: 0.06, a: 0.03, d: 0.75, glide: 0.7, g: 0.15 });
      puff(p, { at: 0.06, a: 0.03, d: 0.6, bp: [1500, 350], g: 0.45 });
    },
  },
  reload_chorus_in: {
    ...HAND,
    loud: -19,
    dur: 1.0,
    make(p) {
      p.rattle(
        [
          [0, 0.8],
          [0.08, 0.9],
          [0.15, 1],
          [0.21, 1],
        ],
        [
          [460, 1, 0.06],
          [990, 0.6, 0.04],
          [2050, 0.3, 0.02],
        ],
        { g: 0.7, wander: 0.4 },
      );
      [220, 329.6, 440, 659.3].forEach((f, i) => pipe(p, f, { at: 0.24 + i * 0.045, a: 0.05, hold: 0.12, d: 0.4, g: 0.13, chiff: 0.8 }));
      puff(p, { at: 0.18, a: 0.16, d: 0.25, bp: [300, 1700], g: 0.5 });
    },
  },
  swap: {
    ...HAND,
    loud: -28,
    dur: 0.36,
    n: 3,
    make(p) {
      rustle(p, { dur: 0.26, bp: 1300, g: 1 });
      p.rattle([[0.09, 0.6], [0.13, 0.4], [0.21, 1]], [[880, 1, 0.05], [1610, 0.7, 0.04], [2740, 0.5, 0.03]], { g: 0.3 }); // prettier-ignore
    },
  },
  ads: {
    ...HAND,
    loud: -33,
    dur: 0.16,
    make(p) {
      rustle(p, { dur: 0.12, bp: 1100, g: 0.8 });
      clack(p, { at: 0.075, f: 1500, d: 0.03, g: 0.3, tick: 0.3 });
    },
  },
  scope: {
    ...HAND,
    loud: -30,
    dur: 0.5,
    make(p) {
      p.noise({ a: 0.04, hold: 0.06, d: 0.06, bp: [2300, 4300], q: 2, g: 0.35 });
      p.rattle(clicks(4, 0.045, 0.14), [[2950, 1, 0.012], [4700, 0.5, 0.008]], { g: 0.25 }); // prettier-ignore
      p.hit(1760, 'glass', { at: 0.31, d: 0.2, g: 0.12 });
    },
  },
  /** Winding something up: a pipe climbing an octave with the wind behind it, then holding. */
  charge: {
    loud: -22,
    dur: 1.7,
    n: 1,
    pr: 7,
    vary: 0,
    make(p) {
      const lid = p.filter('lowpass', [500, 3200], 1.2);
      p.tone([110, 220], { type: 'reed', a: 0.08, hold: 1.3, d: 0.25, glide: 1.15, g: 0.45, to: lid });
      p.tone([220, 440], { type: 'flue', a: 0.2, hold: 1.18, d: 0.25, glide: 1.15, g: 0.3, det: 5 });
      p.noise({ color: 'pink', a: 0.6, hold: 0.7, d: 0.3, bp: [400, 2400], glide: 1.2, q: 1.6, g: 0.9 });
      p.rattle(clicks(15, 0.082, 0.02, 0.5), [[1250, 1, 0.016], [2300, 0.6, 0.012]], { g: 0.16 }); // prettier-ignore
    },
  },
  /** Too hot: the wind chest blows off through a whistle. */
  vent: {
    loud: -19,
    dur: 1.35,
    pr: 7,
    make(p) {
      clack(p, { f: 620, d: 0.1, g: 0.7, low: 170 });
      p.noise({ at: 0.02, a: 0.01, hold: 0.16, d: 0.95, hp: 1100, lp: [11000, 2600], g: 0.55 });
      p.noise({ at: 0.02, color: 'pink', a: 0.02, hold: 0.1, d: 0.8, bp: [2900, 1100], q: 2.2, g: 0.9 });
      p.tone([1480, 1175, 740], { type: 'whistle', at: 0.04, a: 0.03, hold: 0.1, d: 0.7, glide: 0.8, g: 0.14, vib: [17, 60] });
    },
  },
  melee_swing: {
    loud: -24,
    dur: 0.42,
    n: 4,
    pr: 6,
    vary: 0.06,
    make(p) {
      whoosh(p, { dur: 0.3, low: 320, high: 1250, g: 1.2 });
      p.tone(440, { at: 0.05, a: 0.08, d: 0.25, g: 0.05 });
    },
  },
  /** The pitch key is a tuning fork with a wrench on the end, and it sings when it lands. */
  melee_hit: {
    loud: -14,
    dur: 1.2,
    n: 3,
    pr: 8,
    vary: 0.004,
    make(p) {
      const bus = p.drive(1.6);
      p.tone([260, 78], { a: 0.001, d: 0.16, glide: 0.035, g: 1.1, to: bus });
      p.noise({ color: 'cloth', a: 0.001, d: 0.07, bp: 800, q: 0.6, g: 2, to: bus });
      p.noise({ a: 0.0004, d: 0.02, hp: 1800, g: 0.45 });
      p.hit(440, 'fork', { d: 1.05, g: 0.34 });
      p.hit(441.6, 'fork', { d: 0.8, g: 0.16 });
    },
  },
  clapper_throw: {
    loud: -25,
    dur: 0.5,
    n: 2,
    pr: 6,
    make(p) {
      whoosh(p, { dur: 0.28, low: 280, high: 900, g: 1 });
      clack(p, { f: 1500, d: 0.05, g: 0.5 });
      p.hit(1318.5, 'bell', { at: 0.05, d: 0.34, g: 0.12, soft: 0.0004 });
    },
  },
  /** The warning: a hand bell shaken faster and faster. */
  clapper_ring: {
    loud: -20,
    dur: 1.15,
    n: 2,
    pr: 7,
    range: 40,
    make(p) {
      let t = 0;
      for (let i = 0; i < 11; i++) {
        p.hit(i % 2 ? 1174.66 : 880, 'bell', { at: t, d: 0.42, g: 0.2 + i * 0.012, soft: 0.0002, jitter: 0.5 });
        t += 0.1 * Math.pow(0.93, i);
      }
    },
  },
  /** A clapper going off: a peal of bells struck all at once by a door-sized fist. */
  blast: {
    loud: -7.5,
    dur: 2.3,
    n: 4,
    pr: 10,
    max: 4,
    ref: 9,
    range: 140,
    duck: 0.75,
    make(p, i) {
      const bus = p.drive(2.4);
      p.noise({ a: 0.0005, d: 0.75, lp: [13000, 1500, 220], glide: 0.6, g: 1.1, to: bus });
      p.noise({ color: 'brown', a: 0.002, d: 0.95, lp: 500, g: 2.2, to: bus });
      p.thump(41, { d: 0.95, g: 1.6, from: 4, drop: 0.09 });
      const peal = p.gain(1);
      const notes = [
        [220, 329.63, 440, 987.77],
        [220, 293.66, 493.88, 880],
        [146.83, 220, 440, 739.99],
        [164.81, 246.94, 440, 1174.7],
      ][i];
      notes.forEach((f, k) => p.hit(f, 'bell', { at: k * 0.004, d: 1.5 - k * 0.2, g: 0.22, soft: 0.0002, to: peal }));
      p.grains({ at: 0.05, dur: 0.9, n: 70, f: [1400, 7000], d: [0.004, 0.03], g: 0.32, when: (u) => u * u, size: (u) => 1 - 0.8 * u });
    },
  },
  /** A cathedral bell dropped down a lift shaft. It is struck, it falls away knocking from wall to wall, and it lands. */
  ring: {
    loud: -11,
    dur: 2.7,
    ch: 2,
    n: 2,
    pr: 10,
    max: 2,
    vary: 0,
    send: 1.3,
    duck: 0.5,
    make(p, i) {
      const hall = p.tail({ t: 2.1, lp: 3200, hp: 170, pre: 0.02, g: 0.3, stereo: true });
      const all = p.gain(1);
      all.connect(hall);
      // two walls, slightly different distances away
      const shaft = p.gain(1);
      shaft.disconnect();
      shaft.connect(p.echo(0.057, 0.6, 2300, p.pan(-0.8, all), 0.5));
      shaft.connect(p.echo(0.0715, 0.58, 1900, p.pan(0.8, all), 0.5));
      const src = p.gain(1, all);
      src.connect(shaft);
      const fall = [[0, 1.03], [0.07, 1], [0.45, 0.95], [1.1, 0.85], [2.6, 0.78]]; // prettier-ignore
      p.hit(220, 'bell', { d: 1.9, soft: 0.00008, g: 0.6, jitter: 0.06, bend: fall, to: src });
      p.hit(659.26, 'bell', { d: 0.9, soft: 0.00006, g: 0.26, jitter: 0.1, bend: fall, to: src });
      p.hit(1760, 'glass', { d: 0.6, soft: 0.00002, g: 0.13, bend: fall, to: src });
      p.noise({ a: 0.0003, d: 0.026, hp: 1600, g: 0.6, to: src });
      p.thump(55, { d: 0.5, g: 0.85, from: 3, drop: 0.08, to: all });
      p.noise({ color: 'pink', a: 0.006, d: 0.5, bp: [3000, 260], glide: 0.4, q: 0.9, g: 1.2, to: all });
      // on the way down
      const side = i ? 1 : -1;
      [
        [0.17, 0.98, 2600, 0.4],
        [0.33, 0.94, 1700, 0.34],
        [0.47, 0.9, 1150, 0.28],
      ].forEach(([t, k, lp, g], n) => {
        // prettier-ignore
        const to = p.filter('lowpass', lp, 0.8, p.pan(side * (n % 2 ? -0.7 : 0.7), all));
        p.hit(440 * k, 'bell', { at: t, d: 0.6, soft: 0.0002, g, jitter: 0.3, to });
        p.noise({ color: 'pink', at: t, a: 0.0006, d: 0.03, bp: 1400, q: 0.7, g: g * 1.6, to });
      });
      // the bottom of the shaft
      const deep = p.filter('lowpass', 1300, 0.8, all);
      p.hit(110, 'bell', { at: 0.66, d: 1.5, soft: 0.0007, g: 0.62, jitter: 0.1, to: deep });
      p.hit(329.63, 'bell', { at: 0.66, d: 0.9, soft: 0.0004, g: 0.2, jitter: 0.1, to: deep });
      p.thump(41, { at: 0.655, d: 0.4, g: 0.5, from: 2, to: all });
      p.noise({ color: 'pink', at: 0.655, a: 0.002, d: 0.2, lp: 900, g: 0.8, to: all });
    },
  },
  /** The Ring has its breath back. */
  ring_ready: {
    loud: -27,
    dur: 1.0,
    ch: 2,
    pr: 7,
    vary: 0,
    make(p) {
      p.tone(880, { a: 0.16, d: 0.6, g: 0.16, to: p.pan(-0.4) });
      p.hit(1318.5, 'glass', { at: 0.16, d: 0.6, g: 0.3, to: p.pan(0.4) });
      p.hit(1760, 'glass', { at: 0.24, d: 0.55, g: 0.2, to: p.pan(-0.3) });
      p.noise({ a: 0.15, d: 0.1, bp: [1500, 5200], glide: 0.18, q: 1.5, g: 0.14 });
    },
  },
  /** Asked too soon: a bell with a hand on it. */
  ring_dull: {
    loud: -23,
    dur: 0.34,
    n: 2,
    pr: 7,
    make(p) {
      p.hit(220, 'bell', { d: 0.13, soft: 0.0014, g: 0.9 });
      p.hit(330, 'wood', { d: 0.07, g: 0.5 });
      rustle(p, { at: 0.02, dur: 0.12, bp: 700, g: 0.5 });
    },
  },
};

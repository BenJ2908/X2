// The other side arriving, taking aim and falling over. The Quiet are tuned a semitone under everything else aboard (G sharp),
// which is most of why they are unsettling. The Vergers are in tune, and wear a great many buckles.
import { pipe, clack, clunk, puff, whoosh, rustle, debris, bounces, clicks } from './parts.js';

const BREACH = { pr: 9, ref: 8, range: 110, n: 1, vary: 0.01, max: 3 };
const TELL = { pr: 8, ref: 5, range: 50, max: 4, vary: 0.015 };
const FALL = { pr: 6, ref: 4, range: 50, max: 4 };
const FELT = [[210, 1, 0.05], [340, 0.6, 0.03]]; // prettier-ignore

export default {
  // ---- through the wall -----------------------------------------------------------------------------------
  /** A hot wire going round. It is slicing enamelled steel and enjoying it. */
  breach_cut: {
    ...BREACH,
    loud: -18,
    dur: 2.4,
    loop: true,
    make(p) {
      const n = p.len;
      const bus = p.drive(2.2);
      const bite = p.gain(0.7, bus);
      p.lfo(bite.gain, 27.5, 0.24);
      p.lfo(bite.gain, 1.25, 0.18);
      p.noise({ a: 0.001, hold: n, d: 0.1, bp: 2700, q: 1.6, g: 0.5, to: bite });
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 830, q: 2.4, g: 1.4, to: bite });
      for (const [f, g] of [
        [103.75, 0.4],
        [207.5, 0.36],
        [415, 0.24],
        [831.25, 0.16],
        [1246.25, 0.08],
      ])
        p.tone(f, { type: 'reed', det: 4, a: 0.001, hold: n, d: 0.1, g: g * 0.7, to: bite });
      p.grains({ dur: n, n: 260, f: [2400, 9500], d: [0.003, 0.018], g: 0.5, dirt: 0.5 });
      p.squeak({ at: 0.3, dur: 1.2, rate: [180, 260], modes: [[1660, 1, 0.01], [3140, 0.6, 0.007]], g: 0.16, rough: 0.4 }); // prettier-ignore
    },
  },
  /** Three knocks. They were brought up properly. */
  breach_knock: {
    ...BREACH,
    loud: -14,
    dur: 1.1,
    n: 3,
    make(p) {
      p.hit(155.6, 'plate', { d: 0.8, soft: 0.0012, g: 0.9 });
      p.hit(331, 'plate', { d: 0.4, soft: 0.0008, g: 0.5 });
      p.tone([190, 88], { a: 0.0015, d: 0.14, glide: 0.03, g: 0.7 });
      p.noise({ color: 'pink', a: 0.001, d: 0.04, lp: 1700, g: 0.8 });
      p.grains({ at: 0.05, dur: 0.5, n: 16, f: [1500, 5000], d: [0.004, 0.012], g: 0.18, when: (u) => u * u });
    },
  },
  /** Four tons of door leaning into the room, taking its time about it. */
  breach_fall: {
    ...BREACH,
    loud: -17,
    dur: 1.1,
    make(p) {
      p.squeak({
        dur: 0.75,
        rate: [34, 74],
        modes: [
          [190, 1, 0.05],
          [370, 0.8, 0.03],
          [810, 0.5, 0.015],
        ],
        g: 0.9,
        rough: 0.5,
        swell: 0.2,
      });
      const s = p.shape([[0, 0], [0.3, 0.15], [0.86, 1], [0.93, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 0.9, d: 0.03, bp: [240, 1100], glide: 0.86, q: 0.9, g: 2.2, to: s });
    },
  },
  breach_slam: {
    ...BREACH,
    loud: -8,
    dur: 3.4,
    pr: 10,
    range: 160,
    duck: 0.8,
    make(p) {
      const room = p.tail({ t: 1.3, lp: 3000, hp: 70, g: 0.4 });
      const all = p.gain(1);
      all.connect(room);
      const bus = p.drive(2.6, all);
      p.thump(39, { d: 0.9, g: 1.3, from: 4, to: all });
      p.noise({ a: 0.0005, d: 0.5, lp: [12000, 600], g: 1.1, to: bus });
      p.hit(185, 'plate', { d: 1.7, soft: 0.0001, g: 1, to: bus });
      p.hit(311, 'tin', { at: 0.01, d: 1, soft: 0.0001, g: 0.6, to: bus });
      p.rattle(
        bounces(7, 0.15, 0.72, 0.13),
        [
          [210, 1, 0.3],
          [392, 0.8, 0.2],
          [760, 0.6, 0.12],
          [1580, 0.4, 0.06],
        ],
        { g: 0.5, wander: 0.5, to: bus },
      );
      debris(p, { at: 0.05, dur: 2, n: 110, f: [700, 7000], g: 0.4, heavy: 0.2, to: all });
      puff(p, { at: 0.02, a: 0.02, d: 0.9, bp: [900, 260], g: 1.2, to: all });
    },
  },
  /** The head follows it in, still turning. */
  breach_push: {
    ...BREACH,
    loud: -14,
    dur: 2,
    make(p) {
      const s = p.shape([[0, 0], [0.12, 1], [1.2, 0.8], [1.55, 0]]); // prettier-ignore
      const bus = p.drive(2.4, s);
      p.tone([155.6, 116.5, 103.8], { type: 'reed', a: 0.05, hold: 1.5, d: 0.1, glide: 1.4, g: 0.6, trem: [17, 0.4], to: bus });
      p.tone([311, 233, 207.6], { type: 'reed', a: 0.05, hold: 1.5, d: 0.1, glide: 1.4, g: 0.36, trem: [17, 0.4], to: bus });
      p.noise({ color: 'pink', a: 0.02, hold: 1.5, d: 0.1, bp: [900, 420], q: 1.1, g: 1.8, to: bus });
      p.squeak({
        dur: 1.4,
        rate: [62, 24],
        modes: [
          [290, 1, 0.03],
          [610, 0.8, 0.02],
          [1330, 0.5, 0.01],
        ],
        g: 0.8,
        rough: 0.5,
        swell: 0.1,
      });
      clunk(p, { at: 1.5, f: 82, g: 1.2, d: 0.3, bright: 0.8 });
    },
  },
  /** It opens like a flower, which is the worst thing about it. */
  breach_bloom: {
    ...BREACH,
    loud: -14,
    dur: 2.6,
    make(p) {
      clunk(p, { f: 104, g: 1, d: 0.2, bright: 1 });
      p.noise({ a: 0.02, hold: 0.25, d: 0.9, hp: 700, lp: [9000, 1800], g: 0.5 });
      for (let i = 0; i < 7; i++) {
        const t = 0.1 + i * 0.075;
        p.squeak({
          at: t,
          dur: 0.2,
          rate: [60, 130],
          modes: [
            [420 + i * 60, 1, 0.012],
            [980 + i * 90, 0.6, 0.008],
          ],
          g: 0.18,
          rough: 0.4,
        });
        clack(p, { at: 0.62 + i * 0.055, f: 520 + i * 70, d: 0.09, g: 0.6, low: 130 });
      }
      [
        [0.1, 207.65],
        [0.24, 311.13],
        [0.38, 415.3],
        [0.52, 466.16],
      ].forEach(([t, f]) => p.tone([f * 0.97, f], { type: 'vox', at: t, a: 0.3, hold: 0.5, d: 1.1, glide: 0.4, g: 0.17, vib: [4.4, 8] }));
    },
  },
  breach_drag: {
    ...BREACH,
    loud: -9,
    dur: 4,
    pr: 10,
    range: 160,
    duck: 0.6,
    make(p) {
      const bus = p.drive(2.8);
      for (const t of [0, 0.24]) {
        clunk(p, { at: t, f: 78, g: 1.1, d: 0.25, bright: 1, to: bus });
        p.hit(196, 'plate', { at: t, d: 0.5, soft: 0.0002, g: 0.7, to: bus });
        p.squeak({
          at: t,
          dur: 0.2,
          rate: [90, 50],
          modes: [
            [310, 1, 0.03],
            [720, 0.9, 0.02],
            [1610, 0.6, 0.01],
          ],
          g: 0.8,
          rough: 0.6,
          swell: 0.1,
          to: bus,
        });
      }
      const run = p.shape([[0.46, 0], [0.7, 0.7], [1.3, 1], [1.85, 0.3], [2.4, 0]]); // prettier-ignore
      const far = p.filter('lowpass', [9000, 5000, 700], 0.7, run, { at: 0.5, sec: 1.8 });
      p.squeak({
        at: 0.48,
        dur: 1.6,
        rate: [44, 210],
        modes: [
          [270, 1, 0.03],
          [590, 1, 0.02],
          [1240, 0.7, 0.012],
          [2650, 0.5, 0.007],
        ],
        g: 1.3,
        rough: 0.5,
        swell: 0.3,
        to: far,
      });
      p.noise({ color: 'pink', at: 0.48, a: 0.05, hold: 1.5, d: 0.3, bp: [420, 1700], glide: 1.4, q: 0.8, g: 1.6, to: far });
      p.tone([207.6, 311, 415], { type: 'reed', at: 0.48, a: 0.1, hold: 1.2, d: 0.5, glide: 1.5, g: 0.34, trem: [23, 0.5], to: far });
      p.thump(41, { at: 1.75, d: 1.1, g: 0.9, from: 3 });
      p.noise({ color: 'pink', at: 1.75, a: 0.01, d: 1.6, lp: [1500, 240], g: 1 });
    },
  },
  /** The blast shutter arriving at the floor. */
  breach_shutter: {
    ...BREACH,
    loud: -9,
    dur: 2.4,
    pr: 10,
    range: 160,
    duck: 0.7,
    make(p) {
      const room = p.tail({ t: 1.2, lp: 3000, hp: 70, g: 0.36 });
      const all = p.gain(1);
      all.connect(room);
      const bus = p.drive(2.6, all);
      p.thump(46, { d: 0.7, g: 1.3, from: 4, to: all });
      clunk(p, { f: 82, g: 1.3, d: 0.4, bright: 1, to: bus });
      p.hit(220, 'plate', { d: 1.6, soft: 0.0001, g: 0.9, to: bus });
      p.noise({ a: 0.0005, d: 0.25, lp: [12000, 900], g: 1, to: bus });
      for (const t of [0.24, 0.34]) clack(p, { at: t, f: 620, d: 0.1, g: 0.7, low: 110, to: all });
    },
  },

  // ---- a polite cough before the trigger ----------------------------------------------------------------------
  /** Felt on brass: the Quiet always let you know. */
  quiet_chime: {
    ...TELL,
    loud: -21,
    dur: 1.2,
    n: 1,
    make(p) {
      for (const [t, f] of [
        [0, 830.6],
        [0.13, 622.25],
      ]) {
        // prettier-ignore
        p.hit(f, 'bar', { at: t, d: 0.7, soft: 0.0005, g: 0.5, jitter: 0.1 });
        p.tone(f, { at: t, a: 0.004, d: 0.5, g: 0.2 });
      }
    },
  },
  /** Two pips on a pea whistle. That is an offence. */
  verger_whistle: {
    ...TELL,
    loud: -17,
    dur: 0.8,
    n: 3,
    make(p) {
      for (const [t, h] of [
        [0, 0.03],
        [0.12, 0.16],
      ]) {
        // prettier-ignore
        p.tone([1890, 1975], { type: 'whistle', at: t, a: 0.008, hold: h, d: 0.06, glide: 0.03, g: 0.4, trem: [38, 0.7], vib: [38, 60] });
        p.noise({ at: t, a: 0.006, hold: h, d: 0.05, bp: 2300, q: 2.5, g: 0.5 });
      }
    },
  },
  /** An intake of breath through felt. */
  ready_hush: {
    ...TELL,
    loud: -22,
    dur: 0.62,
    n: 3,
    make(p) {
      p.rattle([[0, 1]], FELT, { g: 0.7 });
      const s = p.shape([[0, 0], [0.4, 1], [0.5, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 0.45, d: 0.04, bp: [380, 1500], glide: 0.45, q: 2.6, g: 1.6, to: s });
      p.tone([207.65, 415.3], { type: 'stopped', a: 0.05, hold: 0.36, d: 0.08, glide: 0.42, g: 0.34, to: s });
      clack(p, { at: 0.48, f: 860, d: 0.05, g: 0.45 });
    },
  },
  /** Bolt back, bolt home. */
  ready_verger: {
    ...TELL,
    loud: -20,
    dur: 0.5,
    n: 3,
    make(p) {
      clack(p, { f: 1120, d: 0.06, g: 0.8, low: 210 });
      p.noise({ a: 0.01, hold: 0.05, d: 0.04, at: 0.03, bp: [2400, 3600], q: 1.2, g: 0.3 });
      clack(p, { at: 0.16, f: 880, d: 0.08, g: 1, low: 180 });
      p.hit(440, 'bar', { at: 0.165, d: 0.26, g: 0.16 });
      rustle(p, { at: 0.02, dur: 0.2, bp: 1200, g: 0.6 });
    },
  },
  ready_officer: {
    ...TELL,
    loud: -20,
    dur: 0.42,
    n: 2,
    make(p) {
      p.rattle([[0, 0.8], [0.055, 1]], [[1380, 1, 0.05], [2460, 0.8, 0.03], [560, 0.6, 0.04]], { g: 0.6 }); // prettier-ignore
      p.hit(659.26, 'bar', { at: 0.06, d: 0.24, g: 0.16 });
      rustle(p, { dur: 0.18, bp: 900, g: 0.7 });
    },
  },
  ready_mortar: {
    ...TELL,
    loud: -17,
    dur: 0.9,
    n: 2,
    range: 80,
    make(p) {
      p.noise({ color: 'pink', a: 0.02, hold: 0.24, d: 0.05, bp: [620, 360], q: 2.6, g: 1.4 });
      p.squeak({ dur: 0.28, rate: [80, 50], modes: [[430, 1, 0.02], [860, 0.6, 0.012]], g: 0.3 }); // prettier-ignore
      clunk(p, { at: 0.34, f: 98, g: 1.2, d: 0.24, bright: 0.8 });
      p.hit(164.8, 'drum', { at: 0.34, d: 0.5, g: 0.4 });
    },
  },
  /** Tick. Tick. Tick, tick, tick. */
  ready_metronome: {
    ...TELL,
    loud: -19,
    dur: 1.1,
    n: 1,
    range: 80,
    make(p) {
      [0, 0.28, 0.5, 0.67, 0.8, 0.9].forEach((t, i) => {
        // prettier-ignore
        p.hit(i % 2 ? 880 : 740, 'wood', { at: t, d: 0.06, soft: 0.0002, g: 0.7 + i * 0.06 });
        clack(p, { at: t, f: 1900, d: 0.02, g: 0.4 });
      });
    },
  },
  /** Something small gathering its legs under it. */
  ready_tick: {
    ...TELL,
    loud: -21,
    dur: 0.7,
    n: 3,
    make(p) {
      const t = Array.from({ length: 11 }, (_, i) => [0.36 * Math.pow(i / 11, 0.7), 0.4 + i * 0.05]);
      p.rattle(t, [[1700, 1, 0.012], [2900, 0.7, 0.008], [760, 0.6, 0.012]], { g: 0.6, wander: 0.5 }); // prettier-ignore
      p.tone([311, 622], { type: 'reed', at: 0.05, a: 0.1, hold: 0.24, d: 0.08, glide: 0.38, g: 0.12, trem: [31, 0.7] });
    },
  },
  ready_grand: {
    ...TELL,
    loud: -14,
    dur: 1.8,
    n: 2,
    ref: 12,
    range: 160,
    make(p) {
      const s = p.shape([[0, 0], [0.9, 1], [1.1, 0.7], [1.7, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.02, hold: 1.4, d: 0.3, bp: [300, 1400], glide: 1, q: 1.3, g: 1.8, to: s });
      for (const f of [103.83, 155.56, 207.65]) p.tone([f * 0.8, f], { type: 'reed', a: 0.1, hold: 0.9, d: 0.7, glide: 0.95, g: 0.3, to: s });
      clunk(p, { f: 82, g: 1, d: 0.24, bright: 0.8 });
    },
  },
  /** A row of rifles coming up as one. */
  verger_present: {
    ...TELL,
    loud: -16,
    dur: 1,
    n: 2,
    range: 70,
    ref: 7,
    make(p) {
      for (let i = 0; i < 4; i++) {
        const t = p.rand(0, 0.035);
        clack(p, { at: t, f: p.rand(780, 1150), d: 0.07, g: 0.6, low: p.rand(150, 210) });
        clack(p, { at: 0.24 + t, f: p.rand(560, 820), d: 0.09, g: 0.7, low: p.rand(120, 160) });
      }
      p.tone([170, 84], { at: 0.245, a: 0.001, d: 0.14, g: 0.8 });
      rustle(p, { at: 0.04, dur: 0.3, bp: 1100, g: 1.4 });
      p.hit(293.66, 'drum', { at: 0.245, d: 0.3, g: 0.4 });
    },
  },

  // ---- arrivals and departures -----------------------------------------------------------------------------------
  land_soft: {
    ...FALL,
    loud: -22,
    dur: 0.6,
    n: 3,
    make(p) {
      p.tone([190, 70], { a: 0.002, d: 0.16, glide: 0.04, g: 1 });
      p.noise({ color: 'cloth', a: 0.002, d: 0.16, bp: 600, q: 0.6, g: 2.2 });
      p.noise({ color: 'pink', a: 0.002, d: 0.07, lp: 1500, g: 0.7 });
      rustle(p, { at: 0.06, dur: 0.3, bp: 1000, g: 1 });
    },
  },
  /** Clockwork with nobody left to wind it. */
  machine_down: {
    ...FALL,
    loud: -14,
    dur: 2.4,
    n: 3,
    ref: 5,
    range: 70,
    make(p) {
      const bus = p.drive(1.8);
      p.tone([415.3, 311, 104, 60], { type: 'reed', a: 0.004, hold: 0.2, d: 1, glide: 1, g: 0.3, trem: [21, 0.6], to: bus });
      clunk(p, { at: 0.12, f: 96, g: 1.1, d: 0.26, bright: 1, to: bus });
      p.hit(p.rand(260, 330), 'tin', { at: 0.12, d: 0.7, soft: 0.0002, g: 0.6, to: bus });
      p.rattle(bounces(7, 0.16, 0.76, 0.2), [[520, 1, 0.1], [1180, 0.8, 0.07], [2300, 0.5, 0.04]], { g: 0.45, wander: 0.8 }); // prettier-ignore
      p.string(207.65, { at: 0.16, d: 0.9, bright: 0.8, pick: 0.05, stiff: 0.4, g: 0.34 });
      puff(p, { at: 0.3, a: 0.05, d: 0.9, bp: [1500, 420], g: 0.7 });
    },
  },
  /** Something swung hard at you, or just past you. */
  swing: {
    ...FALL,
    loud: -20,
    dur: 0.36,
    n: 3,
    make(p) {
      whoosh(p, { dur: 0.28, low: 280, high: 1100, g: 1.2 });
    },
  },
};

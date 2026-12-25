// The Quiet are cork, felt and held breath: soft fronts, no ring, nothing above the middle of the piano.
// The Vergers are a brass band that has stopped enjoying it. Both have to be told apart with your back turned.
import { pipe, clack, clunk, puff, whoosh, rustle, bounces, clicks } from './parts.js';

const FELT = [[190, 1, 0.06], [330, 0.7, 0.045], [560, 0.35, 0.03]]; // prettier-ignore
const HELMET = [[415, 1, 0.1], [905, 0.75, 0.08], [1630, 0.5, 0.05], [2790, 0.3, 0.03]]; // prettier-ignore

/** A stab of muted brass. */
function brass(p, f, { at = 0, hold = 0.03, d = 0.16, g = 1, open = 3600, to } = {}) {
  const bus = p.drive(2, to);
  const lip = p.filter('lowpass', [600, open, 800], 1.4, bus, { at: at, sec: 0.03 + hold + d });
  for (const det of [-5, 4]) p.tone([f * 0.88, f], { type: 'brass', det, at, a: 0.006, hold, d, glide: 0.022, g: 0.6 * g, to: lip });
  p.noise({ at, a: 0.0004, d: 0.02, hp: 1700, g: 0.55 * g, to });
  p.noise({ color: 'pink', at, a: 0.001, d: 0.09, bp: [1600, 500], g: 0.8 * g, to });
}

export default {
  /** A cork leaving a bottle that has been wrapped in a blanket. */
  shot_hush: {
    loud: -17,
    dur: 0.36,
    n: 5,
    pr: 6,
    max: 5,
    ref: 4,
    range: 60,
    make(p) {
      const lid = p.filter('lowpass', 1500, 0.8);
      p.tone([610, 165], { a: 0.0012, d: 0.085, glide: 0.03, g: 1, to: lid });
      p.tone([230, 92], { a: 0.002, d: 0.12, glide: 0.04, g: 0.8, to: lid });
      p.noise({ color: 'cloth', a: 0.001, d: 0.12, lp: 1900, g: 1.6 });
      puff(p, { a: 0.002, d: 0.13, bp: [820, 280], q: 1.3, g: 1.2 });
      p.tone([1240, 880], { type: 'whistle', at: 0.012, a: 0.012, d: 0.16, g: 0.075 });
    },
  },
  /** The big cork. Arrives with a thud and takes the air away with it. */
  shot_stopper: {
    loud: -11,
    dur: 1.1,
    n: 3,
    pr: 8,
    max: 3,
    ref: 7,
    range: 110,
    make(p) {
      const room = p.tail({ t: 0.8, lp: 1500, hp: 90, g: 0.4 });
      const bus = p.gain(1);
      bus.connect(room);
      const hot = p.drive(2.2, bus);
      p.tone([980, 205], { a: 0.0008, d: 0.13, glide: 0.032, g: 1.1, to: hot });
      p.thump(56, { d: 0.42, g: 1.2, from: 3.2, to: bus });
      p.noise({ a: 0.001, d: 0.26, lp: [4200, 260], g: 1, to: hot });
      p.hit(196, 'wood', { d: 0.2, soft: 0.0008, g: 0.6, to: bus });
      const suck = p.shape([[0.07, 0], [0.34, 0.5], [0.38, 0]]); // prettier-ignore
      p.noise({ color: 'pink', at: 0.06, a: 0.01, hold: 0.34, d: 0.05, bp: [420, 1900], glide: 0.33, q: 2.4, to: suck });
    },
  },
  /** Somebody drawing in a long breath a long way off, and a cork being twisted. When it stops, move. */
  stopper_aim: {
    loud: -20,
    dur: 1.8,
    n: 2,
    pr: 8,
    max: 3,
    ref: 12,
    range: 120,
    // 1.7 s of climbing, then nothing: the brain plays it at 1.7 / (seconds it aims for), so the gap is where it stops following
    make(p) {
      const s = p.shape([[0, 0], [1.2, 0.65], [1.64, 1], [1.7, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 1.7, d: 0.05, bp: [330, 1650], glide: 1.64, q: 3, g: 1.3, to: s });
      p.tone([220, 329.63], { type: 'bowed', a: 0.01, hold: 1.7, d: 0.05, glide: 1.64, g: 0.16, vib: [6.5, 22, 1], to: s });
      p.tone([440, 659.26], { type: 'sine', a: 0.01, hold: 1.7, d: 0.05, glide: 1.64, g: 0.16, to: s });
      p.squeak({
        at: 0.1,
        dur: 1.52,
        rate: [40, 170],
        modes: [
          [720, 1, 0.012],
          [1130, 0.7, 0.01],
          [1980, 0.4, 0.008],
        ],
        g: 0.16,
        swell: 0.9,
      });
    },
  },
  shot_verger: {
    loud: -13,
    dur: 0.55,
    n: 4,
    take: 'cycle',
    pr: 7,
    max: 5,
    ref: 5,
    range: 80,
    make(p, i) {
      const f = [164.81, 220, 146.83, 246.94][i];
      brass(p, f, { d: 0.24 });
      p.tone([190, 70], { a: 0.001, d: 0.12, glide: 0.03, g: 0.9 });
      p.rattle([[0.03, 1]], HELMET, { g: 0.08 });
    },
  },
  /** Double-tongued, a fifth up, and annoyingly in tune. */
  shot_officer: {
    loud: -12.5,
    dur: 0.6,
    n: 3,
    take: 'cycle',
    pr: 8,
    max: 4,
    ref: 6,
    range: 90,
    make(p, i) {
      const f = [440, 493.88, 587.33][i];
      brass(p, f * 0.75, { hold: 0.008, d: 0.07, g: 0.6, open: 5200 });
      brass(p, f, { at: 0.058, hold: 0.03, d: 0.26, open: 6200 });
      p.tone([240, 84], { at: 0.058, a: 0.001, d: 0.12, glide: 0.03, g: 0.8 });
      p.hit(f * 4, 'bar', { at: 0.06, d: 0.25, g: 0.1 });
    },
  },
  /** A kettledrum with a barrel instead of a stand. */
  shot_mortar: {
    loud: -11,
    dur: 1.5,
    n: 3,
    pr: 8,
    max: 3,
    ref: 8,
    range: 120,
    make(p) {
      const skin = p.drive(2.2);
      p.hit(82.41, 'drum', { d: 1.25, soft: 0.0004, g: 0.8, jitter: 0.2, bend: [[0, 1.05], [0.09, 1]], to: skin }); // prettier-ignore
      p.hit(247.2, 'drum', { d: 0.62, soft: 0.0004, g: 0.62, jitter: 0.3, bend: [[0, 1.06], [0.07, 1]], to: skin }); // prettier-ignore
      p.thump(50, { d: 0.34, g: 0.7 });
      puff(p, { a: 0.003, hold: 0.02, d: 0.3, bp: [980, 330], q: 1.1, g: 2.6 });
      p.noise({ a: 0.0006, d: 0.02, hp: 900, lp: 5000, g: 0.7 });
    },
  },
  /** On its way down: a pipe running out of wind. */
  mortar_fall: {
    loud: -19,
    dur: 1.5,
    n: 2,
    pr: 8,
    max: 3,
    ref: 12,
    range: 90,
    vary: 0.015,
    make(p) {
      const s = p.shape([[0, 0], [0.25, 0.4], [1.2, 1], [1.34, 0.8], [1.4, 0]]); // prettier-ignore
      p.tone([1318.5, 1200, 440], { type: 'whistle', a: 0.05, hold: 1.4, d: 0.05, glide: 1.38, g: 0.45, vib: [9, 34, 1.2], to: s });
      p.tone([1330, 1212, 446], { type: 'whistle', a: 0.05, hold: 1.4, d: 0.05, glide: 1.38, g: 0.25, to: s });
      p.noise({ color: 'pink', a: 0.05, hold: 1.3, d: 0.05, bp: [2600, 800], glide: 1.38, q: 3, g: 1, to: s });
    },
  },
  shot_metronome: {
    loud: -13,
    dur: 0.5,
    n: 2,
    take: 'cycle',
    pr: 7,
    max: 4,
    ref: 6,
    range: 80,
    make(p, i) {
      const f = i ? 739.99 : 987.77;
      p.hit(f, 'wood', { d: 0.12, g: 0.9, soft: 0.0001 });
      p.tone([f * 2, f * 0.25], { type: 'reed', a: 0.001, d: 0.2, glide: 0.08, g: 0.5 });
      p.tone([260, 80], { a: 0.001, d: 0.1, glide: 0.03, g: 0.8 });
      p.noise({ a: 0.0005, d: 0.09, bp: [5200, 1200], q: 1, g: 0.8 });
    },
  },
  /** Tick, tock. Always in time with something. */
  metronome_tick: {
    loud: -23,
    dur: 0.16,
    n: 2,
    take: 'cycle',
    pr: 5,
    max: 4,
    ref: 6,
    range: 50,
    vary: 0,
    make(p, i) {
      p.hit(i ? 739.99 : 987.77, 'wood', { d: 0.075, g: 0.9, soft: 0.0001, jitter: 0.1 });
      p.hit(2100, 'bar', { d: 0.03, g: 0.2 });
      p.tone([300, 180], { a: 0.001, d: 0.04, g: 0.35 });
    },
  },
  /** Eight small feet in felt slippers. */
  tick_scuttle: {
    loud: -26,
    dur: 0.52,
    n: 5,
    pr: 4,
    max: 4,
    ref: 3,
    range: 28,
    make(p) {
      const t = [];
      for (let i = 0; i < 11; i++) t.push([i * 0.039 + p.rand(-0.008, 0.008) + 0.01, p.rand(0.45, 1)]);
      p.rattle(t, [[420, 1, 0.02], [930, 0.6, 0.014], [2300, 0.4, 0.007]], { g: 0.6, wander: 0.7 }); // prettier-ignore
      p.grains({ dur: 0.44, n: 34, f: [2300, 6500], d: [0.002, 0.007], g: 0.3, dirt: 0.6 });
    },
  },
  tick_leap: {
    loud: -18,
    dur: 0.5,
    n: 3,
    pr: 7,
    max: 3,
    ref: 4,
    range: 40,
    make(p) {
      p.tone([170, 760, 620], { type: 'bowed', a: 0.003, d: 0.24, glide: 0.13, g: 0.5, vib: [41, 130] });
      clack(p, { f: 610, set: 'wood', d: 0.05, g: 0.8, low: 160 });
      whoosh(p, { at: 0.02, dur: 0.3, low: 420, high: 1700, g: 0.8 });
    },
  },
  tick_clamp: {
    loud: -16,
    dur: 0.6,
    n: 3,
    pr: 8,
    max: 3,
    ref: 4,
    range: 40,
    make(p) {
      const jaw = p.drive(2);
      p.rattle([[0, 0.7], [0.028, 0.8], [0.054, 0.9], [0.078, 1]], [[1250, 1, 0.022], [2350, 0.6, 0.015]], { g: 0.5 }); // prettier-ignore
      p.rattle([[0.1, 1]], FELT, { g: 1.6, to: jaw });
      p.tone([240, 96], { at: 0.1, a: 0.001, d: 0.14, glide: 0.03, g: 0.9, to: jaw });
      p.squeak({ at: 0.14, dur: 0.24, rate: [120, 260], modes: [[1180, 1, 0.012], [1960, 0.6, 0.01]], g: 0.3 }); // prettier-ignore
    },
  },
  /** Yours or theirs: a drumhead made of glass. */
  shield_hit: {
    loud: -18,
    dur: 0.42,
    n: 4,
    pr: 7,
    max: 4,
    gap: 0.05,
    ref: 4,
    range: 45,
    make(p) {
      p.hit(587.33, 'glass', { d: 0.3, soft: 0.0004, g: 0.5 });
      p.hit(293.66, 'drum', { d: 0.16, soft: 0.0006, g: 0.6 });
      puff(p, { a: 0.001, d: 0.07, bp: [1800, 700], g: 0.9 });
    },
  },
  shield_break: {
    loud: -12,
    dur: 1.25,
    n: 2,
    pr: 9,
    max: 2,
    ref: 6,
    range: 60,
    make(p) {
      p.thump(70, { d: 0.26, g: 0.9 });
      p.noise({ a: 0.0005, d: 0.14, hp: 800, lp: [12000, 2500], g: 0.8 });
      for (const [f, t] of [
        [880, 0],
        [739.99, 0.03],
        [587.33, 0.065],
        [440, 0.11],
      ])
        p.hit(f, 'glass', {
          at: t,
          d: 0.55,
          g: 0.24,
          bend: [
            [0, 1.02],
            [0.5, 0.84],
          ],
        });
      p.grains({ at: 0.03, dur: 0.75, n: 60, f: [1900, 8000], d: [0.01, 0.09], g: 0.4, dirt: 0.15, when: (u) => u * u, size: (u) => 1 - 0.75 * u });
    },
  },
  /** An empty going down. Nobody is in there: it is only the air leaving, and then the cloth. */
  suit_down: {
    loud: -18,
    dur: 2.1,
    n: 4,
    pr: 8,
    max: 4,
    ref: 4,
    range: 45,
    vary: 0.05,
    make(p, i) {
      const s = p.shape([[0, 0], [0.04, 0.8], [0.16, 1], [0.6, 0.45], [1.1, 0.14], [1.5, 0]]); // prettier-ignore
      const v = 1 + (i - 1.5) * 0.09;
      for (const [f, q, g] of [
        [520, 6, 1],
        [1040, 8, 0.62],
        [2350, 5, 0.2],
      ])
        p.noise({ color: 'pink', a: 0.01, hold: 1.4, d: 0.1, bp: [f * 1.5 * v, f * v, f * 0.5 * v], glide: 1.35, q, g: g * 5, to: s });
      p.noise({ a: 0.01, hold: 0.5, d: 0.6, bp: [3800, 1700], q: 0.8, g: 0.12, to: s });
      p.tone([294 * v, 233 * v, 104 * v], {
        type: 'vox',
        a: 0.05,
        hold: 0.3,
        d: 1.05,
        glide: 1.2,
        g: 0.34,
        trem: [15, 0.4],
        to: p.filter('lowpass', 900, 0.7, s),
      });
      p.rattle([[0.02, 0.7]], FELT, { g: 0.9 });
      rustle(p, { at: 0.28, dur: 0.5, bp: 900, g: 0.8 });
      // the knees, then the rest of it
      const drop = p.rand(0.62, 0.78);
      p.tone([128, 66], { at: drop, a: 0.004, d: 0.2, glide: 0.05, g: 0.75 });
      p.noise({ color: 'pink', at: drop, a: 0.003, d: 0.17, lp: 620, g: 1.2 });
      p.rattle([[drop, 1], [drop + 0.13, 0.5]], FELT, { g: 0.9 }); // prettier-ignore
      rustle(p, { at: drop + 0.1, dur: 0.6, bp: 1200, g: 0.7 });
    },
  },
  /** Greatcoat first, then the helmet makes its own way, then the buttons. */
  verger_down: {
    loud: -15,
    dur: 2.4,
    n: 3,
    pr: 8,
    max: 3,
    ref: 4,
    range: 50,
    make(p) {
      p.tone([240, 84], { a: 0.002, d: 0.18, glide: 0.04, g: 0.7 });
      p.hit(290, 'wood', { d: 0.1, soft: 0.0012, g: 0.6 });
      p.noise({ color: 'cloth', a: 0.002, d: 0.26, bp: 800, q: 0.4, g: 2.8 });
      p.noise({ color: 'pink', a: 0.002, d: 0.14, bp: 520, q: 0.5, g: 1.6 });
      const start = p.rand(0.2, 0.3);
      p.rattle(bounces(5, 0.2, 0.62, start), HELMET, { g: 0.8, wander: 0.4 });
      // rolling on its rim: closer and closer together
      const roll = [];
      let t = start + 0.52;
      for (let i = 0; i < 24 && t < 1.95; i++) {
        roll.push([t, 0.36 * (1 - i / 26) * (i % 2 ? 0.7 : 1)]);
        t += 0.088 * Math.pow(0.955, i);
      }
      p.rattle(roll, HELMET, { g: 0.5, wander: 0.3 });
      for (let i = 0; i < 6; i++) {
        const b = bounces(3, p.rand(0.07, 0.12), 0.6, p.rand(0.12, 0.7));
        const f = p.rand(2600, 4600);
        p.rattle(b, [[f, 1, 0.13], [f * 2.76, 0.4, 0.05]], { g: 0.075 }); // prettier-ignore
      }
    },
  },
  /** A machine that eats sound. It hums a shade flat of the station, and the two do not get on. */
  damper_hum: {
    loud: -25,
    dur: 4,
    loop: true,
    pr: 7,
    ref: 5,
    range: 38,
    make(p) {
      const long = p.len;
      const wob = p.gain(0.6);
      p.lfo(wob.gain, 1.5, 0.4);
      for (const [f, g] of [
        [103.75, 0.5],
        [155.75, 0.26],
        [207.5, 0.34],
        [311.25, 0.26],
        [415, 0.16],
      ])
        p.tone(f, { type: 'stopped', a: 0.001, hold: long, d: 0.1, g, to: wob });
      p.tone(51.75, { a: 0.001, hold: long, d: 0.1, g: 0.3, to: wob });
      const gasp = p.gain(0.5);
      p.lfo(gasp.gain, 1.5, -0.45);
      p.noise({ color: 'pink', a: 0.001, hold: long, d: 0.1, bp: 330, q: 1.6, g: 0.9, to: gasp });
      p.noise({ a: 0.001, hold: long, d: 0.1, bp: 2100, q: 5, g: 0.09, to: gasp });
    },
  },
  /** The lid comes off: a gulp, and all the sound it had been holding comes back at once. */
  damper_break: {
    loud: -11,
    dur: 2.4,
    n: 1,
    pr: 9,
    ref: 9,
    range: 90,
    duck: 0.4,
    make(p) {
      p.rattle([[0, 1]], FELT, { g: 1.5 });
      clunk(p, { f: 88, g: 1, d: 0.3 });
      const suck = p.shape([[0, 0.1], [0.3, 1], [0.34, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.001, hold: 0.33, d: 0.02, bp: [180, 5200], glide: 0.33, q: 1.6, g: 1.8, to: suck });
      p.noise({ at: 0.34, a: 0.001, d: 0.7, lp: [15000, 700], g: 0.8 });
      p.thump(55, { at: 0.34, d: 0.7, g: 1.1 });
      [110, 164.81, 220, 329.63, 493.88, 880].forEach((f, i) =>
        pipe(p, f, { at: 0.34 + i * 0.018, a: 0.012, hold: 0.25, d: 1.5, g: 0.17, chiff: 0.7 }),
      );
    },
  },
  /** One that missed. */
  whiz: {
    loud: -21,
    dur: 0.3,
    n: 5,
    pr: 6,
    max: 3,
    gap: 0.04,
    ref: 2,
    range: 14,
    send: 0.3,
    make(p, i) {
      const f = [1174.7, 987.8, 1318.5, 880, 1480][i];
      const s = p.shape([[0, 0], [0.05, 1], [0.1, 0.6], [0.25, 0]]); // prettier-ignore
      p.tone([f * 1.35, f * 1.25, f * 0.78, f * 0.72], { type: 'whistle', a: 0.002, hold: 0.24, d: 0.02, glide: 0.16, g: 0.3, to: s });
      p.noise({ a: 0.002, hold: 0.24, d: 0.02, bp: [f * 3.4, f * 1.5], glide: 0.14, q: 2.6, g: 1.4, to: s });
    },
  },
  /** Somebody has looked up. A plucked low string and a muted "hm?" */
  notice: {
    loud: -19,
    dur: 0.8,
    n: 2,
    pr: 9,
    max: 2,
    gap: 0.2,
    ref: 9,
    range: 60,
    vary: 0,
    make(p) {
      p.string(110, { d: 0.6, bright: 0.45, g: 0.4 });
      const wah = p.filter('bandpass', [380, 420, 1500], 1.8, p.out, { at: 0.03, sec: 0.34 });
      p.tone([164.8, 164.8, 246.9], { type: 'brass', at: 0.02, a: 0.02, hold: 0.24, d: 0.22, glide: 0.24, g: 0.8, to: wah });
      p.hit(1174.7, 'wood', { d: 0.05, g: 0.2 });
    },
  },
  /** General alarm: two horns a fourth apart, taking turns, through a speaker that has seen better days. */
  alarm: {
    loud: -23,
    dur: 2.4,
    loop: true,
    lap: 0.05,
    pr: 6,
    ref: 14,
    range: 120,
    make(p) {
      const horn = p.chain([['highpass', 330, 0.8], ['peaking', 950, 1.4, 7], ['lowpass', 2900, 0.8]], p.drive(2.4)); // prettier-ignore
      [440, 329.63].forEach((f, i) => {
        const s = p.shape([[0, 0], [i * 1.2 + 0.02, 0], [i * 1.2 + 0.09, 1], [i * 1.2 + 0.85, 0.85], [i * 1.2 + 1.12, 0]], horn); // prettier-ignore
        for (const det of [-8, 0, 9])
          p.tone([f * 0.93, f, f], { type: 'reed', det, at: i * 1.2, a: 0.01, hold: 1.1, d: 0.06, glide: 0.16, g: 0.3, to: s });
      });
    },
  },
  shot_grand: {
    loud: -11,
    dur: 1.0,
    n: 3,
    take: 'cycle',
    pr: 8,
    max: 4,
    ref: 8,
    range: 110,
    make(p, i) {
      const f = [110, 146.83, 164.81][i];
      const bus = p.drive(1.8);
      pipe(p, f, { type: 'reed', a: 0.008, hold: 0.1, d: 0.5, g: 0.6, chiff: 1.2, to: bus });
      pipe(p, f * 2, { a: 0.01, hold: 0.08, d: 0.4, g: 0.35, chiff: 1, to: bus });
      p.tone([240, 60], { a: 0.001, d: 0.2, glide: 0.05, g: 0.9, to: bus });
      puff(p, { a: 0.002, d: 0.2, bp: [1600, 420], g: 1.4 });
    },
  },
  /** Kettledrummer winding up. */
  timpanist_roll: {
    loud: -19,
    dur: 1.2,
    n: 2,
    pr: 7,
    ref: 8,
    range: 70,
    make(p) {
      const t = [];
      for (let i = 0, x = 0; x < 0.98; i++, x += 0.062 * Math.pow(0.985, i)) t.push([x, 0.25 + 0.75 * x]);
      const skin = p.drive(2.4);
      p.rattle(
        t,
        [
          [82.4, 0.5, 0.3],
          [123.6, 0.7, 0.24],
          [247, 1, 0.16],
          [371, 0.8, 0.1],
          [520, 0.5, 0.06],
          [980, 0.25, 0.02],
        ],
        { g: 0.5, wander: 0.4, to: skin },
      );
      p.rattle(clicks(4, 0.12, 0.1), [[900, 1, 0.02]], { g: 0.06 });
    },
  },
};

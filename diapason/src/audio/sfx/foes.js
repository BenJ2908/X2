// What they do besides shoot: pulling pins, winding up, hanging on, coming apart. Anything that warns of an attack starts small,
// climbs, and stops dead at the moment to move, so that it can be dodged with your eyes shut.
import { pipe, clack, clunk, puff, whoosh, rustle, debris, bounces, clicks } from './parts.js';

const NEAR = { pr: 6, ref: 3.5, range: 40, max: 4 };
const TELL = { pr: 8, ref: 5, range: 60, max: 4, vary: 0.015 };
const BIG = { pr: 8, ref: 8, range: 100, max: 3 };
const FELT = [[200, 1, 0.055], [335, 0.65, 0.035], [560, 0.3, 0.02]]; // prettier-ignore

export default {
  // ---- people in boots --------------------------------------------------------------------------------------------
  step_boot: {
    loud: -27,
    dur: 0.24,
    n: 6,
    pr: 2,
    max: 5,
    ref: 3,
    range: 22,
    vary: 0.05,
    make(p) {
      p.tone([210, 96], { a: 0.002, d: 0.07, glide: 0.02, g: 0.6 });
      p.noise({ color: 'pink', a: 0.001, d: 0.05, bp: [900, 420], q: 0.6, g: 2 });
      p.hit(290, 'wood', { d: 0.06, soft: 0.0007, g: 0.8 });
      p.rattle([[p.rand(0.012, 0.03), 0.6]], [[3100, 1, 0.022], [4700, 0.5, 0.012]], { g: 0.05 }); // prettier-ignore
      rustle(p, { dur: 0.13, bp: 1400, g: 0.4 });
    },
  },
  /** Somebody who works in an office: heel, then toe. */
  step_shoe: {
    loud: -28,
    dur: 0.26,
    n: 6,
    pr: 2,
    max: 5,
    ref: 3,
    range: 20,
    vary: 0.05,
    make(p) {
      const toe = p.rand(0.05, 0.07);
      p.hit(p.rand(560, 640), 'wood', { d: 0.045, soft: 0.0003, g: 0.9 });
      p.tone([260, 140], { a: 0.001, d: 0.045, glide: 0.012, g: 0.5 });
      p.noise({ color: 'pink', a: 0.0008, d: 0.03, bp: 1500, q: 0.6, g: 1 });
      p.hit(p.rand(380, 430), 'wood', { at: toe, d: 0.04, soft: 0.0008, g: 0.5 });
      p.noise({ color: 'pink', at: toe, a: 0.003, d: 0.05, bp: 1100, q: 0.6, g: 0.9 });
    },
  },
  /** The Quiet wear three pairs. You hear cloth, and the floor giving. */
  step_felt: {
    loud: -29,
    dur: 0.3,
    n: 6,
    pr: 3,
    max: 5,
    ref: 3,
    range: 20,
    vary: 0.05,
    make(p) {
      p.tone([208, 104], { a: 0.004, d: 0.08, glide: 0.03, g: 0.7 });
      p.noise({ color: 'pink', a: 0.004, d: 0.07, bp: 620, q: 0.6, g: 1.8 });
      p.noise({ color: 'cloth', at: 0.03, a: 0.012, d: 0.12, bp: p.rand(1000, 1500), q: 0.5, g: 1.6 });
    },
  },
  /** Twenty stone and a drum, or a mattress with a man in it. */
  step_heavy: {
    loud: -22,
    dur: 0.5,
    n: 5,
    pr: 5,
    max: 4,
    ref: 4.5,
    range: 34,
    vary: 0.04,
    make(p) {
      clunk(p, { f: 118, g: 0.8, d: 0.15, bright: 0.5 });
      p.hit(247, 'wood', { d: 0.12, soft: 0.0008, g: 0.9 });
      p.noise({ color: 'pink', a: 0.002, d: 0.12, bp: [900, 380], q: 0.5, g: 2 });
      p.squeak({ at: 0.1, dur: 0.22, rate: [38, 26], modes: [[420, 1, 0.022], [760, 0.6, 0.014]], g: 0.24 }); // prettier-ignore
      rustle(p, { at: 0.05, dur: 0.24, bp: 1000, g: 0.7 });
    },
  },
  shove_wind: {
    ...NEAR,
    loud: -22,
    dur: 0.45,
    n: 3,
    make(p) {
      rustle(p, { dur: 0.24, bp: 900, g: 1.6 });
      clack(p, { at: 0.04, f: 1300, d: 0.03, g: 0.2 });
      whoosh(p, { at: 0.13, dur: 0.28, low: 240, high: 950, g: 1.1 });
    },
  },
  /** The wrong end of a rifle, through canvas. */
  shove_hit: {
    ...NEAR,
    loud: -15.5,
    dur: 0.4,
    n: 3,
    make(p) {
      const chest = p.filter('highpass', 70, 0.7); // short and heavy leans on the zero line without this
      p.tone([260, 98], { a: 0.001, d: 0.14, glide: 0.03, g: 0.8, to: chest });
      p.hit(300, 'wood', { d: 0.1, soft: 0.0005, g: 0.9 });
      p.noise({ color: 'cloth', a: 0.001, d: 0.2, bp: 700, q: 0.4, g: 3, to: chest });
      p.noise({ color: 'pink', a: 0.0006, d: 0.03, lp: 3200, g: 0.8 });
    },
  },
  baton_out: {
    ...TELL,
    loud: -19,
    dur: 0.6,
    n: 2,
    make(p) {
      p.rattle(clicks(5, 0.03, 0, 1.4), [[980, 1, 0.03], [1770, 0.6, 0.02], [3050, 0.4, 0.01]], { g: 0.5 }); // prettier-ignore
      clack(p, { at: 0.17, f: 760, d: 0.08, g: 1, low: 190 });
      p.hit(440, 'bar', { at: 0.172, d: 0.34, g: 0.16 });
      whoosh(p, { at: 0.22, dur: 0.28, low: 380, high: 1500, g: 0.7 });
    },
  },
  baton_hit: {
    ...NEAR,
    loud: -14.5,
    dur: 0.42,
    n: 3,
    pr: 7,
    make(p) {
      const chest = p.filter('highpass', 70, 0.7);
      p.hit(329.6, 'wood', { d: 0.13, soft: 0.0003, g: 1.1 });
      p.tone([290, 104], { a: 0.001, d: 0.14, glide: 0.028, g: 0.8, to: chest });
      p.noise({ color: 'pink', a: 0.0005, d: 0.05, bp: 1900, q: 0.4, g: 1.3 });
      p.noise({ color: 'cloth', a: 0.002, d: 0.2, bp: 620, q: 0.4, g: 2.4, to: chest });
    },
  },
  /** A pin, and then something that has started and will not stop. */
  charge_pull: {
    ...TELL,
    loud: -20,
    dur: 0.85,
    n: 2,
    make(p) {
      clack(p, { f: 1450, d: 0.05, g: 0.7 });
      p.hit(1760, 'bar', { at: 0.02, d: 0.34, g: 0.18 });
      const s = p.shape([[0.05, 0], [0.12, 0.5], [0.72, 1], [0.8, 0]]); // prettier-ignore
      p.noise({ at: 0.05, a: 0.01, hold: 0.74, d: 0.03, bp: [3000, 5200], glide: 0.7, q: 1.1, g: 0.5, to: s });
      p.noise({ color: 'crackle', at: 0.05, a: 0.01, hold: 0.74, d: 0.03, hp: 1500, g: 0.9, to: s });
      rustle(p, { at: 0.1, dur: 0.4, bp: 1100, g: 0.7 });
    },
  },
  charge_land: {
    ...NEAR,
    loud: -22,
    dur: 0.55,
    n: 3,
    make(p) {
      p.rattle(bounces(4, 0.12, 0.55), [[620, 1, 0.045], [1240, 0.7, 0.03], [2400, 0.4, 0.016]], { g: 0.6 }); // prettier-ignore
      p.tone([210, 110], { a: 0.001, d: 0.07, g: 0.5 });
    },
  },
  charge_beep: {
    ...NEAR,
    loud: -21,
    dur: 0.18,
    n: 1,
    pr: 7,
    vary: 0,
    gap: 0.03,
    make(p) {
      p.hit(1479.98, 'glass', { d: 0.13, g: 0.5 });
      p.tone(739.99, { type: 'hollow', a: 0.002, hold: 0.025, d: 0.09, g: 0.36 });
    },
  },
  /** White, then a high thin line where your hearing used to be. */
  flash_bang: {
    ...BIG,
    loud: -9,
    dur: 2,
    n: 2,
    pr: 9,
    duck: 0.8,
    make(p) {
      p.noise({ a: 0.0004, d: 0.2, hp: 700, g: 1 });
      p.noise({ a: 0.0004, d: 0.6, lp: [14000, 900], g: 0.8 });
      p.thump(84, { d: 0.3, g: 1 });
      for (const [f, g] of [[2349.3, 0.12], [2959.96, 0.16], [3951.1, 0.07]]) p.tone(f, { a: 0.02, hold: 0.25, d: 1.5, g }); // prettier-ignore
    },
  },

  // ---- changing over --------------------------------------------------------------------------------------------------
  // Each about 1.6 s, the length of the pose, and unlike the others: it is worth knowing whose gun is empty.
  /** Cork out, wool in, two pushes, cork back. */
  reload_hush: {
    ...NEAR,
    loud: -21,
    dur: 1.65,
    n: 3,
    make(p) {
      p.tone([240, 622], { at: 0.1, a: 0.001, d: 0.06, glide: 0.03, g: 0.9 });
      puff(p, { at: 0.11, a: 0.003, d: 0.2, bp: [1500, 500], g: 1 });
      rustle(p, { at: 0.28, dur: 0.34, bp: 900, g: 1.5 });
      for (const at of [0.68, 0.98]) {
        p.squeak({ at, dur: 0.16, rate: [70, 130], modes: [[415, 1, 0.02], [830, 0.6, 0.012], [1700, 0.3, 0.006]], g: 0.34 }); // prettier-ignore
        p.rattle([[at + 0.17, 1]], FELT, { g: 1.6 });
        puff(p, { at: at + 0.02, a: 0.05, hold: 0.06, d: 0.06, bp: [500, 1100], g: 0.6 });
      }
      clack(p, { at: 1.42, f: 622.25, set: 'wood', d: 0.07, g: 0.9, low: 156 });
    },
  },
  /** Brass, sprung, oiled every Sunday: down the tube they go. */
  reload_verger: {
    ...NEAR,
    loud: -20,
    dur: 1.6,
    n: 3,
    make(p) {
      clack(p, { at: 0.08, f: 880, d: 0.07, g: 0.9, low: 200 });
      p.noise({ at: 0.12, a: 0.02, hold: 0.1, d: 0.08, bp: [2300, 3400], q: 2, g: 0.24 });
      p.rattle(
        clicks(5, 0.085, 0.46, 1.25),
        [
          [1174.66, 1, 0.05],
          [2349.3, 0.6, 0.03],
          [3290, 0.4, 0.014],
        ],
        { g: 0.5, wander: 0.12 },
      );
      p.squeak({ at: 0.92, dur: 0.18, rate: [90, 190], modes: [[1320, 1, 0.012], [2210, 0.6, 0.008]], g: 0.2 }); // prettier-ignore
      clunk(p, { at: 1.18, f: 164.8, g: 0.9, d: 0.14, bright: 1 });
      p.hit(880, 'bar', { at: 1.185, d: 0.34, g: 0.16 });
    },
  },
  /** Two barrels, two shells, no hurry whatever. */
  reload_officer: {
    ...NEAR,
    loud: -20,
    dur: 1.6,
    n: 2,
    make(p) {
      clunk(p, { at: 0.06, f: 196, g: 0.7, d: 0.1, bright: 1.2 });
      p.rattle([[0.24, 1], [0.31, 0.7], [0.45, 0.4]], [[2093, 1, 0.11], [4310, 0.4, 0.05]], { g: 0.26 }); // prettier-ignore
      for (const [at, f] of [
        [0.62, 440],
        [0.86, 493.88],
      ]) {
        // prettier-ignore
        p.noise({ at, a: 0.02, hold: 0.03, d: 0.02, bp: [1300, 2200], q: 2, g: 0.4 });
        clack(p, { at: at + 0.06, f: f * 2, d: 0.05, g: 0.7, low: 185 });
      }
      clunk(p, { at: 1.24, f: 123.5, g: 1.2, d: 0.18, bright: 1 });
      p.hit(987.77, 'bar', { at: 1.245, d: 0.3, g: 0.14 });
    },
  },

  // ---- the kettledrummer and the pillow ----------------------------------------------------------------------------------
  /** Lid, shell, lid, and six turns of the handle. */
  reload_mortar: {
    ...NEAR,
    loud: -20,
    dur: 2.05,
    n: 2,
    range: 60,
    make(p) {
      p.squeak({ dur: 0.24, rate: [52, 88], modes: [[520, 1, 0.022], [930, 0.7, 0.015]], g: 0.4 }); // prettier-ignore
      clunk(p, { at: 0.27, f: 140, g: 0.9, d: 0.2, bright: 0.8 });
      const s = p.shape([[0.5, 0], [0.62, 0.8], [0.9, 0.6], [0.96, 0]]); // prettier-ignore
      p.noise({ color: 'pink', at: 0.5, a: 0.01, hold: 0.44, d: 0.03, bp: [420, 1150], glide: 0.44, q: 1.8, g: 1.7, to: s });
      clunk(p, { at: 0.95, f: 98, g: 1.3, d: 0.3, bright: 0.5 });
      p.hit(164.8, 'drum', { at: 0.95, d: 0.5, g: 0.4 });
      p.rattle(clicks(7, 0.09, 1.2), [[560, 1, 0.04], [1080, 0.8, 0.03], [2100, 0.5, 0.016]], { g: 0.5, wander: 0.3 }); // prettier-ignore
      clack(p, { at: 1.88, f: 700, d: 0.07, g: 0.9, low: 170 });
    },
  },
  stamp_wind: {
    ...TELL,
    loud: -20,
    dur: 0.85,
    n: 2,
    make(p) {
      const s = p.shape([[0, 0], [0.2, 0.4], [0.74, 1], [0.8, 0]]); // prettier-ignore
      p.squeak({
        dur: 0.76,
        rate: [20, 46],
        modes: [
          [240, 1, 0.045],
          [430, 0.8, 0.03],
          [910, 0.4, 0.015],
        ],
        g: 0.8,
        rough: 0.5,
        swell: 0.7,
      });
      p.tone([146.8, 220], {
        type: 'brass',
        a: 0.01,
        hold: 0.76,
        d: 0.03,
        glide: 0.74,
        g: 0.3,
        trem: [13, 0.5],
        to: p.filter('lowpass', 900, 0.8, s),
      });
      p.noise({ color: 'pink', a: 0.01, hold: 0.76, d: 0.03, bp: [260, 820], glide: 0.74, q: 1.3, g: 1.2, to: s });
    },
  },
  /** One large boot and everything that was resting on the floor. */
  stomp: {
    ...BIG,
    loud: -11,
    dur: 1.2,
    n: 2,
    duck: 0.3,
    make(p) {
      p.thump(48, { d: 0.5, g: 1.2 });
      clunk(p, { f: 88, g: 1.1, d: 0.3, bright: 0.6 });
      p.hit(247.2, 'drum', { d: 0.4, soft: 0.0006, g: 0.7 });
      p.noise({ color: 'pink', a: 0.001, d: 0.4, lp: [2200, 260], g: 2 });
      debris(p, { at: 0.07, dur: 0.8, n: 26, f: [500, 3800], g: 0.35, heavy: 0.25 });
    },
  },
  /** A mattress filling itself. It stops when the arms are full. */
  muffler_wind: {
    ...TELL,
    loud: -18,
    dur: 1,
    n: 2,
    make(p) {
      const s = p.shape([[0, 0], [0.3, 0.35], [0.9, 1], [0.95, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 0.94, d: 0.03, bp: [230, 1100], glide: 0.92, q: 1.5, g: 1.7, to: s });
      p.tone([103.83, 207.65], { type: 'stopped', a: 0.01, hold: 0.94, d: 0.03, glide: 0.92, g: 0.4, to: s });
      p.tone([311.1, 622.3], { type: 'stopped', a: 0.01, hold: 0.94, d: 0.03, glide: 0.92, g: 0.12, to: s });
      p.squeak({
        at: 0.05,
        dur: 0.86,
        rate: [24, 78],
        modes: [
          [360, 1, 0.03],
          [690, 0.7, 0.02],
          [1320, 0.3, 0.01],
        ],
        g: 0.34,
        rough: 0.5,
        swell: 0.8,
      });
    },
  },
  /** Being hit by furniture, at speed, very softly. */
  shot_muffler: {
    ...BIG,
    loud: -10,
    dur: 1.2,
    n: 3,
    duck: 0.3,
    make(p) {
      const bus = p.drive(1.9);
      p.thump(62, { d: 0.42, g: 1 });
      p.tone([415.3, 103.83], { type: 'stopped', a: 0.002, d: 0.34, glide: 0.07, g: 1, to: bus });
      p.noise({ color: 'pink', a: 0.003, d: 0.4, lp: [1900, 260], g: 3, to: bus });
      p.noise({ color: 'cloth', a: 0.002, d: 0.34, lp: 1900, g: 2.6 });
      whoosh(p, { at: 0.03, dur: 0.6, low: 210, high: 760, q: 1, g: 1.3 });
    },
  },

  // ---- the line you do not want to be on -------------------------------------------------------------------------------------
  /** Two glass taps: it has stopped following you and is about to stop waiting. */
  stopper_lock: {
    ...TELL,
    loud: -16,
    dur: 0.42,
    n: 1,
    pr: 9,
    ref: 12,
    range: 120,
    vary: 0,
    make(p) {
      p.hit(1318.5, 'glass', { d: 0.16, g: 0.6 });
      p.hit(1318.5, 'glass', { at: 0.075, d: 0.34, g: 0.8 });
      clack(p, { at: 0.074, f: 900, d: 0.05, g: 0.8, low: 200 });
      p.tone(659.26, { type: 'hollow', at: 0.075, a: 0.002, hold: 0.06, d: 0.16, g: 0.22 });
    },
  },

  // ---- Ticks ---------------------------------------------------------------------------------------------------------------------
  /** A spring being asked for more than it wants to give. */
  tick_coil: {
    ...TELL,
    loud: -19,
    dur: 0.5,
    n: 3,
    ref: 4,
    range: 40,
    make(p) {
      const s = p.shape([[0, 0], [0.12, 0.5], [0.42, 1], [0.455, 0]]); // prettier-ignore
      p.tone([207.65, 622.25], { type: 'bowed', a: 0.004, hold: 0.44, d: 0.02, glide: 0.44, g: 0.4, trem: [33, 0.5], to: s });
      p.squeak({
        dur: 0.43,
        rate: [48, 230],
        modes: [
          [880, 1, 0.012],
          [1490, 0.7, 0.01],
          [2600, 0.4, 0.006],
        ],
        g: 0.5,
        swell: 0.8,
      });
      p.rattle(clicks(6, 0.07, 0.01, 1.6), [[1900, 1, 0.01], [3100, 0.5, 0.007]], { g: 0.2 }); // prettier-ignore
    },
  },
  tick_land: {
    ...NEAR,
    loud: -23,
    dur: 0.32,
    n: 3,
    ref: 3,
    range: 26,
    make(p) {
      p.rattle([[0, 1], [0.028, 0.7], [0.052, 0.8], [0.09, 0.4]], FELT, { g: 1.3, wander: 0.6 }); // prettier-ignore
      p.rattle([[0.005, 1], [0.05, 0.7]], [[930, 1, 0.014], [2300, 0.6, 0.007]], { g: 0.3 }); // prettier-ignore
    },
  },
  /** Drinking. */
  tick_drain: {
    ...NEAR,
    loud: -21,
    dur: 0.42,
    n: 3,
    ref: 3,
    range: 24,
    make(p) {
      const s = p.shape([[0, 0], [0.05, 0.8], [0.24, 1], [0.29, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.004, hold: 0.28, d: 0.02, bp: [420, 1900], glide: 0.27, q: 4, g: 2.2, to: s });
      p.tone([155.56, 311.13], { type: 'reed', a: 0.004, hold: 0.28, d: 0.02, glide: 0.27, g: 0.18, trem: [38, 0.8], to: s });
      p.tone([900, 360], { at: 0.29, a: 0.001, d: 0.05, glide: 0.03, g: 0.4 });
    },
  },
  /** Off, with a pop. */
  tick_free: {
    ...NEAR,
    loud: -17,
    dur: 0.5,
    n: 2,
    make(p) {
      p.tone([300, 1150], { a: 0.001, d: 0.07, glide: 0.035, g: 0.8 });
      clack(p, { at: 0.03, f: 700, set: 'wood', d: 0.05, g: 0.8, low: 190 });
      p.squeak({ at: 0.05, dur: 0.16, rate: [240, 130], modes: [[1180, 1, 0.012], [1960, 0.6, 0.01]], g: 0.24 }); // prettier-ignore
      whoosh(p, { at: 0.05, dur: 0.34, low: 380, high: 1500, g: 0.6 });
    },
  },
  tick_break: {
    ...NEAR,
    loud: -14.5,
    dur: 1.1,
    n: 3,
    make(p) {
      clack(p, { f: 900, d: 0.09, g: 1.1, low: 210 });
      p.tone([830.6, 622.25, 155.56], { type: 'reed', a: 0.002, hold: 0.04, d: 0.4, glide: 0.36, g: 0.3, trem: [27, 0.6] });
      p.string(415.3, { at: 0.03, d: 0.6, bright: 0.8, pick: 0.06, stiff: 0.35, g: 0.4 });
      p.rattle(bounces(5, 0.12, 0.7, 0.1), [[1150, 1, 0.04], [2100, 0.7, 0.03], [3600, 0.4, 0.016]], { g: 0.4, wander: 0.8 }); // prettier-ignore
      puff(p, { at: 0.02, d: 0.22, bp: [1700, 500], g: 1.1 });
    },
  },

  // ---- the Damper ----------------------------------------------------------------------------------------------------------------
  damper_step: {
    ...NEAR,
    loud: -22,
    dur: 0.5,
    n: 4,
    ref: 4,
    range: 26,
    make(p) {
      p.tone([230, 84], { a: 0.003, d: 0.16, glide: 0.04, g: 0.6 });
      p.rattle([[0, 1]], FELT, { g: 2.2 });
      p.noise({ color: 'cloth', a: 0.002, d: 0.14, bp: 620, q: 0.6, g: 1.6 });
      clunk(p, { at: 0.01, f: 118, g: 0.5, d: 0.16, bright: 0.5 });
      p.squeak({ at: 0.09, dur: 0.24, rate: [36, 24], modes: [[340, 1, 0.024], [610, 0.6, 0.015]], g: 0.2 }); // prettier-ignore
    },
  },
  /** Everything in the room, being borrowed. */
  damper_draw: {
    ...BIG,
    loud: -16,
    dur: 0.95,
    n: 2,
    vary: 0.01,
    make(p) {
      const s = p.shape([[0, 0], [0.35, 0.3], [0.8, 1], [0.85, 0]]); // prettier-ignore
      p.noise({ a: 0.005, hold: 0.84, d: 0.02, bp: [380, 4800], glide: 0.82, q: 1.5, g: 1, to: s });
      p.noise({ color: 'pink', a: 0.005, hold: 0.84, d: 0.02, bp: [160, 900], glide: 0.82, q: 1.6, g: 1.8, to: s });
      for (const f of [103.83, 155.56, 311.13])
        p.tone([f * 2, f * 1.5, f], { type: 'stopped', a: 0.005, hold: 0.84, d: 0.02, glide: 0.8, g: 0.26, to: s });
    },
  },
  /** And given back. */
  damper_pulse: {
    ...BIG,
    loud: -10,
    dur: 1.8,
    n: 2,
    duck: 0.6,
    make(p) {
      const bus = p.drive(2);
      p.thump(51.9, { d: 0.9, g: 1.2, from: 4 });
      for (const [f, g] of [
        [207.65, 0.9],
        [311.13, 0.5],
        [415.3, 0.4],
      ])
        p.tone([f, f / 2], { type: 'stopped', a: 0.003, hold: 0.05, d: 1, glide: 0.9, g, to: bus });
      p.noise({ color: 'pink', a: 0.002, d: 0.7, lp: [2600, 200], g: 2.2, to: bus });
      const back = p.shape([[0.12, 0], [0.55, 0.5], [0.62, 0]]); // prettier-ignore
      p.noise({ color: 'pink', at: 0.12, a: 0.01, hold: 0.5, d: 0.02, bp: [300, 2400], glide: 0.5, q: 2, g: 1.2, to: back });
    },
  },
  /** The bell comes down over its own legs, and rocks. */
  damper_drop: {
    ...BIG,
    loud: -11.5,
    dur: 2.8,
    n: 1,
    make(p) {
      p.hit(207.65, 'bell', { d: 1.7, soft: 0.0016, g: 0.8 });
      p.hit(103.83, 'plate', { d: 1.2, soft: 0.002, g: 0.5 });
      clunk(p, { f: 78, g: 1.1, d: 0.34, bright: 0.6 });
      p.thump(52, { d: 0.36, g: 0.7 });
      const rock = [];
      for (let i = 0, t = 0.3; i < 13; t += 0.24 * Math.pow(0.86, i++)) rock.push([t, 0.7 * Math.pow(0.86, i)]);
      p.rattle(rock, [[208, 0.8, 0.24], [430, 1, 0.16], [910, 0.6, 0.09], [1800, 0.3, 0.04]], { g: 0.34, wander: 0.3 }); // prettier-ignore
    },
  },

  // ---- the Metronome -------------------------------------------------------------------------------------------------------------
  /** You hit the part that minds. */
  metronome_ping: {
    ...NEAR,
    loud: -15,
    dur: 0.7,
    n: 2,
    pr: 7,
    ref: 7,
    range: 70,
    vary: 0.01,
    gap: 0.05,
    make(p, i) {
      const f = i ? 1174.66 : 1479.98;
      p.hit(f, 'bar', { d: 0.5, g: 0.8 });
      p.hit(f * 2.01, 'glass', { d: 0.24, g: 0.24 });
      clack(p, { f: 700, d: 0.05, g: 0.5, low: 220 });
    },
  },
  /** Somebody has turned the key. */
  metronome_wind: {
    ...TELL,
    loud: -19,
    dur: 0.95,
    n: 2,
    make(p) {
      const t = Array.from({ length: 16 }, (_, i) => [0.78 * Math.pow(i / 16, 0.8), 0.5 + i * 0.035]);
      p.rattle(t, [[640, 0.7, 0.026], [1250, 1, 0.016], [2400, 0.6, 0.01]], { g: 0.7, wander: 0.3 }); // prettier-ignore
      p.tone([220, 440], { type: 'reed', a: 0.05, hold: 0.7, d: 0.05, glide: 0.75, g: 0.14, trem: [24, 0.5] });
      clack(p, { at: 0.82, f: 987.77, set: 'wood', d: 0.09, g: 1.1, low: 240 });
    },
  },
  metronome_step: {
    ...NEAR,
    loud: -25,
    dur: 0.2,
    n: 4,
    pr: 3,
    ref: 3,
    range: 24,
    make(p) {
      p.hit(p.rand(470, 560), 'wood', { d: 0.07, soft: 0.0004, g: 0.9 });
      p.tone([250, 120], { a: 0.001, d: 0.06, glide: 0.015, g: 0.7 });
      p.hit(1900, 'bar', { d: 0.03, g: 0.12 });
    },
  },
  /** The mainspring lets go, and it counts itself out. */
  metronome_break: {
    ...BIG,
    loud: -12.5,
    dur: 2.5,
    n: 2,
    make(p) {
      clunk(p, { f: 110, g: 1, d: 0.26, bright: 1 });
      p.string(246.94, { d: 1.4, bright: 0.85, pick: 0.05, stiff: 0.5, g: 0.6 });
      p.tone([987.77, 740, 123.47], { type: 'reed', a: 0.002, hold: 0.1, d: 1, glide: 1, g: 0.2, trem: [22, 0.7] });
      p.rattle(bounces(8, 0.17, 0.78, 0.12), [[820, 1, 0.08], [1530, 0.8, 0.05], [2900, 0.5, 0.03]], { g: 0.3, wander: 0.8 }); // prettier-ignore
      [0.42, 0.66, 0.98, 1.42, 2.06].forEach((t, i) => p.hit(i % 2 ? 739.99 : 987.77, 'wood', { at: t, d: 0.08, soft: 0.0002, g: 0.8 - i * 0.13 }));
      pipe(p, 246.94, { at: 0.05, type: 'reed', a: 0.02, hold: 0.1, d: 0.7, g: 0.1 });
    },
  },

  /** One of theirs down, and it was you. Recorded on a D so that a run of them climbs the station's own scale. */
  knockout: {
    bus: 'ui',
    loud: -18,
    dur: 0.8,
    n: 1,
    pr: 8,
    max: 4,
    vary: 0,
    make(p) {
      p.tone([220, 110], { a: 0.002, d: 0.13, glide: 0.03, g: 0.5 });
      p.hit(587.33, 'bell', { at: 0.004, d: 0.55, soft: 0.0004, g: 0.5 });
      p.hit(1174.66, 'glass', { at: 0.004, d: 0.34, g: 0.3 });
      pipe(p, 587.33, { at: 0.006, type: 'stopped', a: 0.008, hold: 0.03, d: 0.4, g: 0.24, chiff: 0.4 });
    },
  },

  // ---- small things that come off other things ------------------------------------------------------------------------------------
  drip: {
    ...NEAR,
    loud: -25,
    dur: 0.4,
    n: 5,
    pr: 1,
    ref: 3,
    range: 20,
    make(p, i) {
      const f = [739.99, 880, 987.77, 1174.66, 1318.5][i];
      p.tone([f * 0.72, f * 1.4], { a: 0.001, d: 0.09, glide: 0.055, g: 0.8 });
      p.tone([f * 1.1, f * 1.9], { at: 0.052, a: 0.001, d: 0.05, glide: 0.03, g: 0.3 });
      p.noise({ a: 0.0004, d: 0.01, hp: 2500, g: 0.25 });
    },
  },
  spark_zap: {
    ...NEAR,
    loud: -22,
    dur: 0.3,
    n: 5,
    pr: 2,
    ref: 3,
    range: 26,
    make(p) {
      const s = p.shape([[0, 1], [0.03, 0.5], [0.06, 1], [0.12, 0.3], [0.24, 0]]); // prettier-ignore
      p.noise({ color: 'crackle', a: 0.0005, hold: 0.2, d: 0.05, hp: 1500, g: 2.4, rate: p.rand(0.8, 1.3), to: s });
      p.tone(110, { type: 'reed', a: 0.0005, hold: 0.06, d: 0.08, g: 0.34, trem: [55, 1], to: s });
      p.grains({ at: 0.05, dur: 0.18, n: 12, f: [2600, 7000], d: [0.004, 0.02], g: 0.3, dirt: 0.2 });
    },
  },
  /** A tunic is one button short. */
  button_ting: {
    ...NEAR,
    loud: -25,
    dur: 0.6,
    n: 4,
    pr: 2,
    range: 22,
    make(p) {
      const f = p.rand(2500, 4100);
      p.rattle(bounces(5, 0.13, 0.62), [[f, 1, 0.14], [f * 2.2, 0.3, 0.05], [f * 0.41, 0.3, 0.03]], { g: 0.5, wander: 0.2 }); // prettier-ignore
    },
  },
  steam_burst: {
    ...NEAR,
    loud: -17,
    dur: 1,
    n: 3,
    ref: 4,
    range: 40,
    make(p) {
      clack(p, { f: 820, d: 0.05, g: 0.5, low: 180 });
      p.noise({ at: 0.01, a: 0.012, hold: 0.16, d: 0.6, bp: [5000, 2300], q: 0.7, g: 0.8 });
      p.noise({ color: 'pink', at: 0.01, a: 0.012, hold: 0.16, d: 0.5, bp: [1700, 700], q: 0.9, g: 1.1 });
      p.tone([1318.5, 1174.7], { type: 'whistle', at: 0.02, a: 0.05, hold: 0.1, d: 0.4, g: 0.12, vib: [9, 40] });
    },
  },
  /** There is one in the wind chest. Nobody has written it up. */
  frog_croak: {
    ...NEAR,
    loud: -17,
    dur: 0.62,
    n: 3,
    range: 26,
    make(p) {
      const throat = [[494, 1, 0.022], [988, 0.8, 0.015], [1480, 0.4, 0.01], [247, 0.4, 0.03]]; // prettier-ignore
      p.squeak({ dur: 0.15, rate: [46, 62], modes: throat, g: 0.8, rough: 0.12, swell: 0.3 });
      p.squeak({ at: 0.2, dur: 0.26, rate: [68, 44], modes: throat, g: 1, rough: 0.12, swell: 0.2 });
      puff(p, { at: 0.2, a: 0.02, d: 0.2, bp: [700, 500], q: 2, g: 0.3 });
    },
  },
};

// What it sounds like when a shot, or a boot, meets each kind of surface. Boots are heel first, then the roll of the toe.
import { clack, clunk, puff, rustle, debris, bounces } from './parts.js';

const HIT = { n: 4, pr: 4, max: 6, gap: 0.03, ref: 3, range: 38, vary: 0.07 };
const STEP = { n: 6, pr: 3, max: 6, ref: 2.4, range: 24, vary: 0.05, send: 0.8 };

/** One footfall. heel and toe are functions that make their part of the noise at a given time and loudness. */
function boot(p, heel, toe, scuff) {
  const gap = p.rand(0.062, 0.098);
  heel(0, p.rand(0.85, 1));
  toe(gap, p.rand(0.34, 0.6));
  if (scuff) scuff(gap * 0.2, gap);
}
const thud =
  (p, f, g, d = 0.07) =>
  (t, v) =>
    p.tone([f * 1.9, f], { at: t, a: 0.0015, d, glide: 0.022, g: g * v });

export default {
  // ---- shots landing ---------------------------------------------------------------------------------------
  impact_metal: {
    ...HIT,
    n: 6,
    loud: -19,
    dur: 0.6,
    make(p) {
      const f = p.rand(620, 1350);
      p.hit(f, 'plate', { d: p.rand(0.22, 0.42), soft: 0.00012, g: 0.5, jitter: 0.6 });
      p.noise({ a: 0.0003, d: 0.022, hp: 1700, g: 0.8 });
      p.tone([420, 210], { a: 0.0008, d: 0.06, glide: 0.02, g: 0.6 });
      p.grains({ at: 0.004, dur: 0.2, n: 12, f: [3000, 9000], d: [0.004, 0.02], g: 0.2, when: (u) => u * u });
    },
  },
  impact_stone: {
    ...HIT,
    n: 5,
    loud: -19,
    dur: 0.5,
    make(p) {
      p.noise({ a: 0.0004, d: 0.045, lp: [7500, 1100], g: 1 });
      p.hit(p.rand(420, 640), 'wood', { d: 0.05, soft: 0.0002, g: 0.6 });
      p.tone([310, 130], { a: 0.0008, d: 0.055, glide: 0.018, g: 0.6 });
      debris(p, { at: 0.02, dur: 0.36, n: 26, f: [1100, 6500], g: 0.4, heavy: 0 });
    },
  },
  impact_tile: {
    ...HIT,
    loud: -19,
    dur: 0.5,
    make(p) {
      p.hit(p.rand(1500, 2300), 'bar', { d: 0.09, soft: 0.00008, g: 0.5 });
      p.noise({ a: 0.0003, d: 0.03, hp: 1500, g: 0.9 });
      p.tone([360, 190], { a: 0.0008, d: 0.045, glide: 0.018, g: 0.5 });
      p.rattle(bounces(5, 0.07, 0.72, 0.05), [[2600, 1, 0.02], [4300, 0.6, 0.012]], { g: 0.18, wander: 0.8 }); // prettier-ignore
    },
  },
  impact_wood: {
    ...HIT,
    loud: -19.5,
    dur: 0.36,
    make(p) {
      p.hit(p.rand(310, 520), 'wood', { d: 0.13, soft: 0.0002, g: 1 });
      p.noise({ a: 0.0004, d: 0.025, bp: 2300, q: 0.7, g: 1.1 });
      p.squeak({ at: 0.012, dur: 0.05, rate: [380, 220], modes: [[1450, 1, 0.006], [2700, 0.6, 0.004]], g: 0.3, rough: 0.7 }); // prettier-ignore
    },
  },
  impact_cloth: {
    ...HIT,
    loud: -22,
    dur: 0.26,
    make(p) {
      p.tone([230, 98], { a: 0.0015, d: 0.09, glide: 0.028, g: 0.9 });
      p.noise({ color: 'cloth', a: 0.0008, d: 0.12, bp: p.rand(700, 1100), q: 0.5, g: 2.4 });
      p.noise({ color: 'pink', a: 0.0008, d: 0.05, lp: 1900, g: 0.8 });
    },
  },
  impact_felt: {
    ...HIT,
    loud: -22.5,
    dur: 0.28,
    make(p) {
      p.tone([270, 108], { a: 0.002, d: 0.1, glide: 0.03, g: 1 });
      p.noise({ color: 'cloth', a: 0.002, d: 0.14, bp: 520, q: 0.7, g: 2.6 });
      puff(p, { at: 0.012, a: 0.006, d: 0.12, bp: [900, 420], g: 0.8 });
    },
  },
  impact_glass: {
    ...HIT,
    loud: -19,
    dur: 0.62,
    make(p) {
      p.hit(p.rand(1250, 2100), 'glass', { d: 0.38, soft: 0.00006, g: 0.5, jitter: 0.6 });
      p.noise({ a: 0.0003, d: 0.02, hp: 2600, g: 0.7 });
      p.tone([500, 330], { a: 0.0008, d: 0.05, glide: 0.02, g: 0.3 });
      p.grains({ at: 0.01, dur: 0.3, n: 20, f: [3000, 10000], d: [0.008, 0.05], g: 0.25, dirt: 0.05, when: (u) => u * u });
    },
  },
  impact_rubber: {
    ...HIT,
    loud: -21.5,
    dur: 0.26,
    make(p) {
      p.tone([330, 150, 175], { type: 'triangle', a: 0.001, d: 0.12, glide: 0.09, g: 1 });
      p.noise({ color: 'pink', a: 0.0008, d: 0.045, lp: 2300, g: 1 });
      p.hit(610, 'drum', { d: 0.05, g: 0.3 });
    },
  },
  impact_foam: {
    ...HIT,
    loud: -29,
    dur: 0.16,
    send: 0,
    make(p) {
      p.noise({ color: 'pink', a: 0.002, d: 0.08, lp: 950, g: 1 });
      p.tone([180, 110], { a: 0.002, d: 0.05, g: 0.5 });
    },
  },
  impact_carpet: {
    ...HIT,
    loud: -24.5,
    dur: 0.2,
    make(p) {
      p.tone([220, 95], { a: 0.0015, d: 0.08, glide: 0.028, g: 1 });
      p.noise({ color: 'pink', a: 0.001, d: 0.07, lp: 1500, g: 1 });
      p.noise({ color: 'crackle', a: 0.001, d: 0.09, bp: 2100, g: 0.5 });
    },
  },
  impact_grate: {
    ...HIT,
    loud: -19,
    dur: 0.6,
    make(p) {
      const m = [[540, 0.8, 0.2], [930, 1, 0.17], [1480, 0.8, 0.13], [2310, 0.6, 0.09], [3700, 0.4, 0.05]]; // prettier-ignore
      p.rattle([[0, 1], [0.018, 0.5], [0.041, 0.4], [0.07, 0.25]], m, { g: 0.5, wander: 0.7 }); // prettier-ignore
      p.noise({ a: 0.0003, d: 0.02, hp: 1500, g: 0.7 });
    },
  },
  impact_hull: {
    ...HIT,
    loud: -18,
    dur: 1.1,
    make(p) {
      p.hit(p.rand(230, 330), 'plate', { d: 0.7, soft: 0.0003, g: 0.7 });
      p.tone([260, 92], { a: 0.001, d: 0.16, glide: 0.03, g: 0.9 });
      p.noise({ a: 0.0004, d: 0.025, bp: 2200, q: 0.6, g: 0.9 });
    },
  },
  impact_leather: {
    ...HIT,
    loud: -21.5,
    dur: 0.24,
    make(p) {
      p.hit(p.rand(260, 340), 'wood', { d: 0.07, soft: 0.0009, g: 1 });
      p.noise({ a: 0.0005, d: 0.035, bp: 1500, q: 0.7, g: 1.1 });
    },
  },

  // ---- boots ------------------------------------------------------------------------------------------------
  step_metal: {
    ...STEP,
    loud: -29,
    dur: 0.42,
    make(p) {
      const f = p.rand(330, 460);
      boot(
        p,
        (t, v) => {
          p.hit(f, 'plate', { at: t, d: 0.18, soft: 0.0007, g: 0.5 * v, jitter: 0.6 });
          p.noise({ at: t, a: 0.0006, d: 0.018, bp: 2100, q: 0.7, g: 0.5 * v });
          thud(p, 112, 0.9)(t, v);
        },
        (t, v) => {
          p.hit(f * 1.6, 'plate', { at: t, d: 0.09, soft: 0.0005, g: 0.35 * v, jitter: 0.6 });
          p.noise({ at: t, a: 0.001, d: 0.022, bp: 2900, q: 0.8, g: 0.5 * v });
        },
      );
    },
  },
  step_grate: {
    ...STEP,
    loud: -27.5,
    dur: 0.46,
    make(p) {
      const m = [[410, 0.7, 0.14], [690, 1, 0.12], [1130, 0.9, 0.1], [1890, 0.6, 0.07], [3150, 0.4, 0.04]]; // prettier-ignore
      boot(
        p,
        (t, v) => {
          p.rattle([[t, v], [t + 0.011, v * 0.4], [t + 0.026, v * 0.3]], m, { g: 0.42, wander: 0.7 }); // prettier-ignore
          thud(p, 128, 0.5)(t, v);
        },
        (t, v) => p.rattle([[t, v], [t + 0.013, v * 0.6]], m, { g: 0.4, wander: 0.8 }), // prettier-ignore
      );
    },
  },
  step_stone: {
    ...STEP,
    loud: -30,
    dur: 0.32,
    make(p) {
      boot(
        p,
        (t, v) => {
          p.noise({ at: t, a: 0.0005, d: 0.024, bp: p.rand(1500, 2100), q: 0.8, g: 0.9 * v });
          p.hit(p.rand(560, 740), 'wood', { at: t, d: 0.04, soft: 0.0004, g: 0.5 * v });
          thud(p, 118, 0.8, 0.06)(t, v);
        },
        (t, v) => p.noise({ at: t, a: 0.0015, d: 0.03, bp: p.rand(2100, 3000), q: 0.8, g: 0.8 * v }),
        (t, d) => p.grains({ at: t, dur: d, n: 14, f: [1800, 6000], d: [0.002, 0.006], g: 0.18, dirt: 0.8 }),
      );
    },
  },
  step_tile: {
    ...STEP,
    loud: -29.5,
    dur: 0.32,
    make(p) {
      boot(
        p,
        (t, v) => {
          p.hit(p.rand(1050, 1350), 'bar', { at: t, d: 0.05, soft: 0.0003, g: 0.4 * v });
          p.noise({ at: t, a: 0.0004, d: 0.016, bp: 2700, q: 0.7, g: 0.8 * v });
          thud(p, 132, 0.7, 0.05)(t, v);
        },
        (t, v) => {
          p.noise({ at: t, a: 0.0008, d: 0.02, bp: 3500, q: 0.8, g: 0.7 * v });
          p.hit(1500, 'bar', { at: t, d: 0.03, soft: 0.0003, g: 0.2 * v });
        },
      );
    },
  },
  step_wood: {
    ...STEP,
    loud: -29,
    dur: 0.36,
    make(p) {
      const f = p.rand(178, 226);
      boot(
        p,
        (t, v) => {
          p.hit(f, 'wood', { at: t, d: 0.13, soft: 0.0008, g: 0.9 * v });
          p.noise({ at: t, a: 0.0006, d: 0.02, bp: 1500, q: 0.8, g: 0.6 * v });
        },
        (t, v) => {
          p.hit(f * 1.5, 'wood', { at: t, d: 0.07, soft: 0.0007, g: 0.7 * v });
          p.noise({ at: t, a: 0.001, d: 0.02, bp: 2200, q: 0.8, g: 0.4 * v });
        },
        p.rng() < 0.35
          ? (t) =>
              p.squeak({
                at: t + 0.02,
                dur: 0.12,
                rate: [60, 90],
                modes: [
                  [620, 1, 0.012],
                  [1040, 0.7, 0.01],
                ],
                g: 0.12,
                rough: 0.6,
              })
          : null,
      );
    },
  },
  step_carpet: {
    ...STEP,
    loud: -34,
    dur: 0.26,
    make(p) {
      boot(
        p,
        (t, v) => {
          thud(p, 118, 0.7, 0.07)(t, v);
          p.noise({ color: 'pink', at: t, a: 0.004, d: 0.06, bp: 680, q: 0.6, g: 2 * v });
        },
        (t, v) => p.noise({ color: 'cloth', at: t, a: 0.008, d: 0.08, bp: 1300, q: 0.5, g: 1.4 * v }),
      );
    },
  },
  step_foam: {
    ...STEP,
    loud: -40,
    dur: 0.24,
    send: 0,
    make(p) {
      boot(
        p,
        (t, v) => p.noise({ color: 'pink', at: t, a: 0.012, d: 0.07, lp: 700, g: 1 * v }),
        (t, v) => p.noise({ color: 'pink', at: t, a: 0.014, d: 0.06, bp: 900, q: 0.7, g: 0.8 * v }),
      );
    },
  },
  step_rubber: {
    ...STEP,
    loud: -31.5,
    dur: 0.34,
    make(p) {
      boot(
        p,
        (t, v) => {
          thud(p, 126, 1, 0.07)(t, v);
          p.noise({ color: 'pink', at: t, a: 0.0015, d: 0.035, lp: 1900, g: 0.9 * v });
        },
        (t, v) => p.noise({ color: 'pink', at: t, a: 0.004, d: 0.035, bp: 1400, q: 0.8, g: 0.9 * v }),
        p.rng() < 0.3 ? (t) => p.tone([1180, 1460, 1290], { type: 'triangle', at: t + 0.04, a: 0.008, d: 0.05, g: 0.05, vib: [60, 40] }) : null,
      );
    },
  },
  /** Magnet boots on the outside of the station. There is no air: this is what comes up your shins. */
  step_hull: {
    ...STEP,
    loud: -26,
    dur: 0.62,
    make(p) {
      const body = p.filter('lowpass', 1100, 0.6);
      clunk(p, { f: 98, g: 0.9, d: 0.16, bright: 0.5, to: body });
      p.hit(p.rand(205, 245), 'plate', { at: 0.004, d: 0.4, soft: 0.0009, g: 0.5, to: body });
      p.hit(820, 'tin', { at: 0.012, d: 0.05, g: 0.2, to: body });
      clack(p, { at: p.rand(0.17, 0.21), f: 560, d: 0.05, g: 0.35, tick: 0.2, low: 140, to: body });
    },
  },
  step_snow: {
    ...STEP,
    loud: -31,
    dur: 0.36,
    make(p) {
      p.grains({ dur: 0.2, n: 70, f: [900, 5200], d: [0.004, 0.012], g: 0.7, dirt: 0.8, when: (u) => u * 0.8 });
      p.noise({ color: 'pink', a: 0.01, d: 0.12, bp: 700, q: 0.7, g: 0.8 });
    },
  },

  // ---- the player's own body ----------------------------------------------------------------------------------
  jump: {
    loud: -29,
    dur: 0.32,
    n: 3,
    pr: 4,
    make(p) {
      rustle(p, { dur: 0.2, bp: 1000, g: 1 });
      p.tone([150, 96], { a: 0.003, d: 0.08, g: 0.6 });
      p.noise({ color: 'pink', a: 0.004, d: 0.05, bp: 1700, g: 0.5 });
    },
  },
  land: {
    loud: -21,
    dur: 0.46,
    n: 3,
    pr: 5,
    make(p) {
      p.tone([250, 92], { a: 0.0015, d: 0.15, glide: 0.035, g: 0.8 });
      p.noise({ color: 'pink', a: 0.0015, d: 0.08, bp: 900, q: 0.4, g: 2 });
      p.hit(280, 'wood', { d: 0.09, soft: 0.0008, g: 0.9 });
      rustle(p, { at: 0.03, dur: 0.24, bp: 1200, g: 0.9 });
      p.rattle([[0.05, 0.7], [0.09, 0.4]], [[1240, 1, 0.03], [2100, 0.6, 0.02]], { g: 0.1 }); // prettier-ignore
    },
  },
  crouch: {
    loud: -35,
    dur: 0.28,
    n: 3,
    pr: 2,
    make(p) {
      rustle(p, { dur: 0.22, bp: 900, g: 1 });
    },
  },
  glass_break: {
    ...HIT,
    loud: -13,
    dur: 1.4,
    pr: 7,
    range: 60,
    make(p) {
      p.noise({ a: 0.0003, d: 0.06, hp: 2000, g: 1 });
      for (let i = 0; i < 6; i++) p.hit(p.rand(1100, 4200), 'glass', { at: p.rand(0, 0.05), d: 0.4, g: 0.24, jitter: 0.6 });
      p.tone([420, 220], { a: 0.001, d: 0.08, g: 0.5 });
      p.grains({ at: 0.02, dur: 1.1, n: 130, f: [2200, 11000], d: [0.01, 0.09], g: 0.55, dirt: 0.08, when: (u) => u * u, size: (u) => 1 - 0.7 * u });
    },
  },
  metal_crash: {
    ...HIT,
    loud: -11,
    dur: 2.2,
    n: 3,
    pr: 8,
    ref: 7,
    range: 110,
    make(p) {
      const bus = p.drive(2);
      clunk(p, { f: 74, g: 1.4, d: 0.4, bright: 1, to: bus });
      p.hit(311, 'plate', { d: 1.3, soft: 0.0001, g: 0.5, to: bus });
      p.hit(523, 'tin', { at: 0.012, d: 0.8, soft: 0.0001, g: 0.4, to: bus });
      p.rattle(
        bounces(8, 0.19, 0.74, 0.14),
        [
          [470, 1, 0.2],
          [830, 0.8, 0.16],
          [1450, 0.6, 0.1],
          [2600, 0.4, 0.05],
        ],
        { g: 0.35, wander: 0.8, to: bus },
      );
      debris(p, { at: 0.06, dur: 1.6, n: 70, f: [900, 6000], g: 0.35, heavy: 0.3 });
    },
  },
};

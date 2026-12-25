// The layers ambience is laid from: long quiet stereo loops, each made the first time a room needs it.
// Loops repeat exactly, so every steady tone in here completes a whole number of turns in the length of its loop.
import { clack, clunk, clicks } from './sfx/parts.js';
import { step } from './synth.js';

const BED = { ch: 2, loop: true, n: 1, rate: 32000 };
/** Nearest pitch to f that fits a loop of n seconds, k whole turns sharper. */
const fit = (f, n, k = 0) => (Math.round(f * n) + k) / n;

export const BEDS = {
  /** The station. Fifty-five times a second, leaning very slowly from side to side. Nobody hears it until it stops. */
  hum: {
    ...BED,
    loud: -36,
    dur: 13,
    lap: 0.8,
    make(p) {
      const T = 13;
      const parts = [
        [55, 0.9, 1],
        [110, 0.6, 2],
        [165, 0.32, 1],
        [220, 0.74, 3],
        [330, 0.44, 2],
        [440, 0.36, 4],
        [660, 0.16, 3],
        [880, 0.09, 5],
      ];
      for (const [f, g, beat] of parts)
        for (const side of [-1, 1]) {
          const to = p.pan(side * 0.7);
          p.tone(fit(f, T, 0), { a: 0.001, hold: p.len, d: 0.1, g, to });
          p.tone(fit(f, T, beat * side), { a: 0.001, hold: p.len, d: 0.1, g: g * 0.55, to });
        }
      p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: 220, q: 3, g: 0.1 });
    },
  },
  /** Somebody has to push the air about. */
  vent: {
    ...BED,
    loud: -41,
    dur: 11,
    lap: 1.5,
    make(p) {
      for (const side of [-1, 1]) {
        const to = p.pan(side * 0.8);
        const s = p.gain(0.7, to);
        p.lfo(s.gain, side > 0 ? 2 / 11 : 3 / 11, 0.18);
        p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: side > 0 ? 520 : 610, q: 0.6, g: 1, to: s });
        p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: side > 0 ? 1318 : 1175, q: 9, g: 0.3, to: s });
        p.noise({ a: 0.001, hold: p.len, d: 0.1, bp: 4200, q: 0.5, g: 0.025, to });
      }
    },
  },
  /** Several decks away, people are hitting things for a living. */
  works: {
    ...BED,
    loud: -40,
    dur: 16,
    lap: 1.5,
    rate: 22050,
    make(p) {
      const far = p.filter('lowpass', 1100, 0.6);
      const wet = p.tail({ t: 2.6, lp: 1500, hp: 90, g: 0.9, to: far, stereo: true });
      const dry = p.gain(0.5, far);
      const both = p.gain(1, dry);
      both.connect(wet);
      for (let i = 0; i < 4; i++) {
        clunk(p, { at: 0.4 + i * 4, f: 78, g: 0.8, d: 0.4, bright: 0.6, to: both });
        clunk(p, { at: 0.95 + i * 4, f: 98, g: 0.5, d: 0.3, bright: 0.6, to: both });
      }
      for (let i = 0; i < 9; i++)
        p.hit(p.rand(330, 900), i % 2 ? 'plate' : 'bar', {
          at: p.rand(0.5, 14.5),
          d: 0.8,
          soft: 0.0006,
          g: p.rand(0.06, 0.22),
          to: p.pan(p.rand(-0.9, 0.9), both),
        });
      for (const f of [82.4375, 164.875, 247.3125]) p.tone(f, { type: 'reed', a: 0.001, hold: p.len, d: 0.1, g: 0.035, trem: [6.5, 0.4], to: far });
      p.noise({ color: 'brown', a: 0.001, hold: p.len, d: 0.1, lp: 200, g: 0.12, to: far });
    },
  },
  /** A concourse full of people. Listen closely and it is an orchestra not listening to itself. */
  murmur: {
    ...BED,
    loud: -33,
    dur: 14,
    lap: 2,
    rate: 22050,
    make(p) {
      const hall = p.tail({ t: 1.9, lp: 2200, hp: 140, g: 0.7, stereo: true });
      const all = p.filter('lowpass', 2600, 0.6);
      const mix = p.gain(1, all);
      mix.connect(hall);
      const band = ['clarinet', 'bassoon', 'oboe', 'free', 'bowed', 'brass', 'vox'];
      for (let k = 0; k < 9; k++) {
        const type = band[k % band.length];
        const home = [7, 3, 12, 9, 5, 8, 10, 6, 11][k];
        const mouth = p.filter('bandpass', p.rand(480, 900), 1.4, p.pan(p.rand(-0.95, 0.95), mix));
        const g = p.rand(0.25, 0.8);
        let t = p.rand(0, 1.6);
        while (t < 15.4) {
          const n = 4 + Math.floor(p.rng() * 8);
          for (let i = 0; i < n && t < 15.6; i++) {
            const f = step(home + Math.round(p.rand(-2, 2) + 2 - (3 * i) / n));
            const d = p.rand(0.08, 0.17);
            p.tone([f, f * p.rand(0.94, 1.03)], { type, at: t, a: 0.02, hold: d, d: 0.06, g: g * p.rand(0.5, 1), to: mouth });
            t += d + 0.05;
          }
          t += p.rand(0.5, 2.6);
        }
      }
      p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: 700, q: 0.5, g: 0.05, to: all });
      for (let i = 0; i < 16; i++)
        clack(p, { at: p.rand(0, 15), f: p.rand(300, 1300), d: 0.05, g: p.rand(0.03, 0.12), to: p.pan(p.rand(-1, 1), mix) });
    },
  },
  /** The Bellows: in for four seconds, out for five. */
  bellows: {
    ...BED,
    loud: -26,
    dur: 9,
    lap: 0.4,
    make(p) {
      const inn = p.shape([[0, 0.05], [0.5, 0.7], [2.8, 1], [3.9, 0.15], [4.1, 0], [9.4, 0]]); // prettier-ignore
      const out = p.shape([[0, 0.05], [0.15, 0], [4.05, 0], [4.7, 0.9], [6.4, 1], [8.4, 0.3], [9, 0.05], [9.4, 0]]); // prettier-ignore
      for (const side of [-1, 1]) {
        const a = p.pan(side * 0.75, inn);
        const b = p.pan(side * 0.75, out);
        p.noise({ color: 'pink', a: 0.001, hold: 9.4, d: 0.05, bp: [260, 420, 900, 420, 260], glide: 9, q: 0.9, g: 1.2, to: a });
        p.noise({ color: 'pink', a: 0.001, hold: 9.4, d: 0.05, bp: [700, 700, 620, 330, 260], glide: 9, q: 0.8, g: 1.5, to: b });
        p.tone([55, 58, 73.4, 73.4], { type: 'stopped', det: side * 6, a: 0.5, hold: 3.2, d: 0.6, glide: 3.8, g: 0.5, to: a });
        p.tone([110, 98, 82.4], { type: 'stopped', det: side * 5, at: 4.1, a: 0.6, hold: 3, d: 1.2, glide: 4.6, g: 0.42, to: b });
      }
      // leather and wood taking the strain, and the valves changing over
      p.squeak({
        at: 2.4,
        dur: 1.4,
        rate: [14, 26],
        modes: [
          [190, 1, 0.05],
          [410, 0.7, 0.03],
          [830, 0.3, 0.015],
        ],
        g: 0.28,
        rough: 0.6,
      });
      p.squeak({ at: 7.2, dur: 1.5, rate: [24, 11], modes: [[170, 1, 0.05], [380, 0.7, 0.03]], g: 0.24, rough: 0.6 }); // prettier-ignore
      for (const t of [3.98, 8.92]) clunk(p, { at: t, f: 74, g: 0.8, d: 0.34, bright: 0.5 });
    },
  },
  /** A door forty metres wide with nothing behind it. */
  wind: {
    ...BED,
    loud: -38,
    dur: 15,
    lap: 2.5,
    make(p) {
      for (const side of [-1, 1]) {
        const to = p.pan(side * 0.85);
        const s = p.gain(0.6, to);
        p.lfo(s.gain, side > 0 ? 1 / 15 : 2 / 15, 0.34);
        p.noise({
          color: 'pink',
          a: 0.001,
          hold: p.len,
          d: 0.1,
          bp: side > 0 ? [240, 380, 250, 330, 240] : [330, 240, 360, 260, 330],
          glide: 15,
          q: 1,
          g: 1.4,
          to: s,
        });
        p.noise({
          color: 'pink',
          a: 0.001,
          hold: p.len,
          d: 0.1,
          bp: side > 0 ? [659, 700, 640, 659] : [494, 470, 520, 494],
          glide: 15,
          q: 16,
          g: 1.2,
          to: s,
        });
      }
      p.noise({ color: 'brown', a: 0.001, hold: p.len, d: 0.1, lp: 160, g: 0.3 });
    },
  },
  /** Under the car, in the rails, in the bones of your feet. */
  rails: {
    ...BED,
    loud: -33,
    dur: 9.6,
    lap: 0.8,
    make(p) {
      const n = p.len;
      for (const side of [-1, 1]) {
        const to = p.pan(side * 0.7);
        for (const [f, r] of [
          [440, 2],
          [659.375, 3],
          [880, 1],
          [1318.75, 4],
          [1760, 5],
        ]) {
          // prettier-ignore
          const s = p.gain(0.5, to);
          p.lfo(s.gain, (r + (side > 0 ? 1 : 0)) / 9.6, 0.46);
          p.tone(fit(f, 9.6, side), { a: 0.001, hold: n, d: 0.1, g: 60 / f, to: s });
        }
        p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: side > 0 ? 330 : 410, q: 0.7, g: 0.5, to });
      }
      for (const t of [0.5, 0.64, 2.9, 3.04, 5.3, 5.44, 7.7, 7.84]) clunk(p, { at: t, f: 82, g: 0.36, d: 0.16, bright: 0.7 });
    },
  },
  /** Water going somewhere, and pipes minding. */
  pipes: {
    ...BED,
    loud: -43,
    dur: 17,
    lap: 1.5,
    rate: 22050,
    make(p) {
      const s = p.gain(0.5);
      p.lfo(s.gain, 2 / 17, 0.3);
      p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: 880, q: 5, g: 0.5, to: s });
      p.grains({ dur: 16, n: 300, f: [420, 1300], d: [0.015, 0.05], g: 0.3, dirt: 0, to: p.pan(-0.4, s) });
      for (const [t, f] of [
        [2.1, 311],
        [2.5, 311],
        [7.9, 370],
        [11.4, 294],
        [11.7, 294],
        [14.8, 415],
      ])
        p.hit(f, 'bar', { at: t, d: 0.5, soft: 0.001, g: 0.22, to: p.pan(p.rand(-0.8, 0.8)) });
    },
  },
  /** Eleven loaded cables in a high room, thinking. */
  strings: {
    ...BED,
    loud: -34,
    dur: 16,
    lap: 2,
    make(p) {
      [55, 82.4375, 110, 123.5, 164.8125, 220, 247, 329.625, 440, 659.25].forEach((f, i) => {
        const s = p.gain(0.4, p.pan(((i % 5) - 2) * 0.42));
        p.lfo(s.gain, (1 + (i % 4)) / 16, i % 2 ? -0.36 : 0.36); // not all up at once
        p.tone(fit(f, 16), { type: 'bowed', a: 0.001, hold: p.len, d: 0.1, g: 0.3 * Math.pow(110 / Math.max(110, f), 0.6), to: s });
        p.tone(fit(f * 2, 16, 1 + (i % 3)), { a: 0.001, hold: p.len, d: 0.1, g: 0.12, to: s });
      });
      for (const [t, f] of [
        [3.2, 110],
        [9.7, 82.4],
        [13.1, 164.8],
      ])
        p.string(f, { at: t, d: 3, bright: 0.12, pick: 0.3, g: 0.12 });
    },
  },
  /** The cold pipes of the Choir, sounding by themselves in the draught. */
  choir: {
    ...BED,
    loud: -33,
    dur: 18,
    lap: 3,
    make(p) {
      [110, 164.8333, 220, 246.9444, 329.6111, 440, 493.8889].forEach((f, i) => {
        for (const side of [-1, 1]) {
          const s = p.gain(0.42, p.pan(side * (0.25 + 0.1 * i)));
          p.lfo(s.gain, (1 + ((i * 2 + (side > 0 ? 1 : 0)) % 5)) / 18, side * (i % 2 ? -0.4 : 0.4));
          p.tone(fit(f, 18, side), { type: 'vox', a: 0.001, hold: p.len, d: 0.1, g: 0.3 * Math.pow(110 / f, 0.5), to: s });
        }
      });
      p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: 880, q: 7, g: 0.4 });
    },
  },
  /** Relays, dials, somebody's pencil. */
  bridge: {
    ...BED,
    loud: -40,
    dur: 12,
    lap: 1,
    make(p) {
      for (const [f, g] of [
        [220, 0.1],
        [440, 0.06],
        [1320, 0.012],
      ])
        p.tone(f, { type: 'hollow', a: 0.001, hold: p.len, d: 0.1, g });
      for (let i = 0; i < 26; i++)
        clack(p, { at: p.rand(0, 12.4), f: p.rand(900, 2600), d: 0.02, g: p.rand(0.06, 0.24), to: p.pan(p.rand(-0.95, 0.95)) });
      p.rattle(clicks(12, 1, 0.3), [[1700, 1, 0.01], [820, 0.6, 0.012]], { g: 0.12, wander: 0.1, to: p.pan(0.6) }); // prettier-ignore
      for (const [t, f] of [
        [1.7, 880],
        [6.2, 659.26],
        [9.4, 987.77],
      ])
        p.hit(f, 'glass', { at: t, d: 1, soft: 0.0006, g: 0.1, to: p.pan(p.rand(-0.7, 0.7)) });
    },
  },
  /** Four kilometres of warm dust, moving. */
  gap: {
    ...BED,
    loud: -37,
    dur: 17,
    lap: 3,
    rate: 22050,
    make(p) {
      for (const side of [-1, 1]) {
        const to = p.pan(side * 0.9);
        const s = p.gain(0.6, to);
        p.lfo(s.gain, side > 0 ? 1 / 17 : 2 / 17, 0.3);
        p.noise({ color: 'brown', a: 0.001, hold: p.len, d: 0.1, bp: [110, 160, 120, 110], glide: 17, q: 0.7, g: 1.2, to: s });
        p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: side > 0 ? 294 : 330, q: 7, g: 1.5, to: s });
        p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: side > 0 ? 880 : 740, q: 5, g: 0.5, to: s });
        p.tone(fit(55, 17, side * 2), { type: 'stopped', a: 0.001, hold: p.len, d: 0.1, g: 0.16, to: s });
      }
      p.grains({ dur: 18, n: 220, f: [900, 3000], d: [0.01, 0.03], g: 0.05, dirt: 0.7 });
    },
  },
  /** Wind in the wires between the tines, each finding its own note and losing it again. What the title screen hears. */
  wires: {
    ...BED,
    loud: -37,
    dur: 19,
    lap: 3,
    rate: 22050,
    make(p) {
      const T = 19;
      const wires = [
        [110, -0.7, 2, 0.5],
        [164.81, 0.6, 3, 0.36],
        [220, -0.3, 1, 0.4],
        [246.94, 0.85, 2, 0.22],
        [329.63, -0.85, 3, 0.28],
        [440, 0.35, 1, 0.2],
        [659.26, -0.5, 2, 0.12],
        [880, 0.7, 3, 0.07],
      ];
      for (const [f, side, turns, g] of wires) {
        const s = p.gain(0.5, p.pan(side));
        p.lfo(s.gain, turns / T, side > 0 ? 0.5 : -0.5);
        for (const k of [-2, 1]) p.tone(fit(f, T, k), { type: 'stopped', a: 0.001, hold: p.len, d: 0.1, g: g * 0.36, to: s });
        p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: f, q: 34, g: g * 2.4, to: s });
      }
      for (const side of [-1, 1]) {
        const gust = p.gain(0.5, p.pan(side * 0.9));
        p.lfo(gust.gain, 2 / T, side * 0.4);
        p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: side > 0 ? 420 : 560, q: 0.6, g: 0.5, to: gust });
      }
    },
  },
  /** Through the soles of your boots: the same station, with the air taken away. */
  contact: {
    ...BED,
    loud: -35,
    dur: 14,
    lap: 1.5,
    rate: 22050,
    make(p) {
      const boot = p.filter('lowpass', 480, 0.9);
      for (const [f, g] of [
        [55, 0.8],
        [110, 0.6],
        [165, 0.4],
        [220, 0.34],
        [330, 0.16],
      ]) {
        // prettier-ignore
        const s = p.gain(0.7, boot);
        p.lfo(s.gain, (1 + (f % 4)) / 14, 0.25);
        p.tone(fit(f, 14), { type: 'stopped', a: 0.001, hold: p.len, d: 0.1, g, to: s });
      }
      for (const [t, f] of [
        [1.8, 118],
        [5.1, 87],
        [8.9, 131],
        [12.2, 98],
      ]) {
        // prettier-ignore
        p.hit(f, 'plate', { at: t, d: 1.5, soft: 0.004, g: 0.5, to: boot });
        p.squeak({
          at: t + 0.05,
          dur: 0.6,
          rate: [13, 20],
          modes: [
            [160, 1, 0.05],
            [290, 0.7, 0.03],
          ],
          g: 0.24,
          rough: 0.6,
          to: boot,
        });
      }
    },
  },
  /** What is left when everything else has been taken away: blood, and nerves. */
  blood: {
    ...BED,
    loud: -44,
    dur: 8,
    lap: 0.4,
    make(p) {
      for (let i = 0; i < 8; i++)
        for (const [o, g] of [
          [0.05, 1],
          [0.33, 0.6],
        ]) {
          // prettier-ignore
          p.tone([190, 98], { at: i + o, a: 0.03, d: 0.2, glide: 0.12, g: 0.6 * g });
          p.noise({ color: 'pink', at: i + o, a: 0.05, d: 0.34, bp: 430, q: 0.9, g: 2 * g });
        }
      p.tone(6272, { a: 0.001, hold: p.len, d: 0.1, g: 0.012, to: p.pan(-0.4) });
      p.tone(6280.5, { a: 0.001, hold: p.len, d: 0.1, g: 0.01, to: p.pan(0.4) });
    },
  },
  /** Your own breath in a brass hat. */
  breath: {
    ...BED,
    ch: 1,
    loud: -34,
    dur: 4.6,
    lap: 0.1,
    make(p) {
      const helmet = p.chain([['peaking', 520, 1.2, 6], ['lowpass', 3600]]); // prettier-ignore
      clack(p, { at: 0.12, f: 1500, d: 0.02, g: 0.12, to: helmet });
      const inn = p.shape([[0.1, 0], [0.5, 0.8], [1.3, 1], [1.72, 0]], helmet); // prettier-ignore
      p.noise({ color: 'pink', at: 0.1, a: 0.01, hold: 1.7, d: 0.05, bp: [1150, 1900, 1500], glide: 1.6, q: 1.5, g: 1.2, to: inn });
      clack(p, { at: 1.95, f: 1100, d: 0.025, g: 0.14, to: helmet });
      const out = p.shape([[1.98, 0], [2.2, 1], [3, 0.55], [4.1, 0]], helmet); // prettier-ignore
      p.noise({ color: 'pink', at: 1.98, a: 0.01, hold: 2.1, d: 0.05, bp: [820, 460], glide: 2, q: 1.3, g: 1.5, to: out });
    },
  },
  /** Inside a small ship: instruments, a loose clip, the wind on the canopy. */
  cabin: {
    ...BED,
    loud: -37,
    dur: 10,
    lap: 1,
    make(p) {
      p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: 440, q: 0.8, g: 0.8 });
      p.noise({ color: 'pink', a: 0.001, hold: p.len, d: 0.1, bp: 2200, q: 1.2, g: 0.14 });
      for (const f of [110, 220]) p.tone(f, { type: 'reed', a: 0.001, hold: p.len, d: 0.1, g: 0.05 });
      p.rattle(
        Array.from({ length: 22 }, () => [p.rand(0, 10.5), p.rand(0.2, 1)]),
        [
          [1900, 1, 0.03],
          [3300, 0.6, 0.02],
        ],
        { g: 0.07, wander: 0.6 },
      );
    },
  },
};

// Out in the Gap: air, two cities humming one in each ear, and what goes past. All of the loops are ridden by modes/flight/sound.js.
import { puff, whoosh } from './parts.js';

const TWO = [-1, 1];

export default {
  /** The air going by a cutter's glass. Mostly weight, a little edge, and two thin places in the canopy that whistle a fifth apart. */
  gap_wind: {
    loud: -22,
    dur: 7,
    ch: 2,
    loop: true,
    lap: 1.4,
    pr: 6,
    walls: 0,
    make(p) {
      const n = p.len;
      for (const s of TWO) {
        const to = p.pan(s * 0.7);
        const gust = p.gain(0.7, to);
        p.lfo(gust.gain, s > 0 ? 2 / 7 : 3 / 7, 0.22);
        p.noise({ color: 'brown', a: 0.001, hold: n, d: 0.1, lp: 420, g: 0.8, to: gust });
        p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: s > 0 ? 620 : 760, q: 0.55, g: 0.95, to: gust });
        const edge = p.gain(0.5, to);
        p.lfo(edge.gain, s > 0 ? 9 / 7 : 11 / 7, 0.3);
        p.noise({ a: 0.001, hold: n, d: 0.1, bp: 2700, q: 0.7, g: 0.2, to: edge });
        // the canopy never did fit
        const w = p.gain(0.4, to);
        p.lfo(w.gain, s > 0 ? 1 / 7 : 2 / 7, 0.4);
        p.noise({ a: 0.001, hold: n, d: 0.1, bp: s > 0 ? 1318.5 : 880, q: 46, g: 1.5, to: w });
      }
    },
  },
  /** One tine: ten thousand kitchens and one enormous string. In the middle of the Gap it is the same in both ears. */
  tine_hum: {
    loud: -24,
    dur: 6,
    loop: true,
    lap: 1.2,
    pr: 7,
    walls: 0,
    make(p) {
      const n = p.len;
      const s = p.gain(0.8);
      p.lfo(s.gain, 0.5, 0.12);
      for (const [f, g, type] of [
        [55, 0.5, 'bowed'],
        [110, 0.62, 'bowed'],
        [164.81, 0.3, 'flue'],
        [220, 0.42, 'bowed'],
        [329.63, 0.24, 'flue'],
        [440, 0.2, 'bowed'],
        [659.25, 0.09, 'flue'],
      ])
        p.tone(f, { type, a: 0.001, hold: n, d: 0.1, g: g * 0.42, to: s });
      // lamps
      const buzz = p.gain(0.5, s);
      p.lfo(buzz.gain, 7 / 6, 0.35);
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 880, q: 9, g: 0.5, to: buzz });
    },
  },
  /** A moth: four felt wings and a purr, a semitone flat of everything. */
  moth_engine: {
    loud: -19,
    dur: 3,
    loop: true,
    lap: 0.6,
    pr: 6,
    ref: 40,
    range: 900,
    walls: 0,
    doppler: 1,
    make(p) {
      const n = p.len;
      const beat = p.gain(0.55);
      p.lfo(beat.gain, 10, 0.42);
      const lid = p.filter('lowpass', 1500, 0.8, beat);
      for (const [f, g] of [
        [103.83, 0.6],
        [155.56, 0.34],
        [207.65, 0.5],
        [311.13, 0.24],
        [415.3, 0.2],
      ])
        p.tone(f, { type: 'reed', det: p.rand(-4, 4), a: 0.001, hold: n, d: 0.1, g: g * 0.6, to: lid });
      p.noise({ color: 'cloth', a: 0.001, hold: n, d: 0.1, bp: 700, q: 0.6, g: 1.2, to: beat });
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 1900, q: 0.8, g: 0.24, to: beat });
    },
  },
  /** Paint coming off along somebody's wall. */
  hull_scrape: {
    loud: -15,
    dur: 2.4,
    loop: true,
    lap: 0.5,
    pr: 7,
    walls: 0,
    make(p) {
      const n = p.len;
      const bite = p.gain(0.6);
      p.lfo(bite.gain, 17.5, 0.3);
      const slow = p.gain(0.8, bite);
      p.lfo(slow.gain, 5 / 2.4, 0.2);
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 1100, q: 0.8, g: 1, to: slow });
      p.noise({ a: 0.001, hold: n, d: 0.1, bp: 3600, q: 1.2, g: 0.34, to: slow });
      for (const [f, g] of [
        [311, 0.3],
        [743, 0.24],
        [1187, 0.2],
        [1931, 0.12],
      ])
        p.tone(f, { type: 'reed', vib: [6.3, 0.02], a: 0.001, hold: n, d: 0.1, g: g * 0.5, to: slow });
      p.grains({ at: 0, dur: n, n: 90, f: [900, 5200], d: [0.004, 0.03], g: 0.5, dirt: 0.6 });
    },
  },
  /** Through a hoop. Turned up a step at a time by whoever plays it. */
  hoop: {
    loud: -17,
    dur: 1.5,
    pr: 7,
    vary: 0,
    walls: 0,
    make(p) {
      p.hit(440, 'bell', { d: 1.1, g: 0.55 });
      p.hit(880, 'bell', { at: 0.055, d: 0.9, g: 0.5 });
      p.hit(1318.5, 'bell', { at: 0.11, d: 0.7, g: 0.26 });
      puff(p, { a: 0.02, d: 0.24, bp: [900, 2600], g: 0.34 });
    },
  },
  /** Something goes by, close, and is gone. */
  gap_pass: {
    loud: -17,
    dur: 0.62,
    n: 4,
    pr: 5,
    max: 4,
    vary: 0.05,
    walls: 0,
    make(p) {
      const f = p.rand(0.85, 1.2);
      whoosh(p, { dur: 0.5, low: 260 * f, high: 1250 * f, q: 1, g: 1.5 });
      p.tone([190 * f, 96 * f], { a: 0.09, d: 0.3, glide: 0.24, g: 0.5 });
      p.noise({ color: 'brown', a: 0.1, d: 0.32, lp: 340, g: 0.7 });
    },
  },
  /** A fan the width of a street, taking its time: eight blades going by in two and a half seconds. */
  fan_chop: {
    loud: -16,
    dur: 2.5,
    loop: true,
    lap: 0.3,
    pr: 6,
    ref: 60,
    range: 1100,
    walls: 0,
    make(p) {
      const n = p.len;
      const T = 2.5 / 8;
      for (let i = 0; i < Math.ceil(n / T); i++) {
        const at = i * T;
        const g = i % 2 ? 0.86 : 1;
        p.noise({ color: 'brown', at, a: 0.05, d: 0.2, lp: 300, g: 1.05 * g });
        p.noise({ color: 'pink', at: at + 0.02, a: 0.05, d: 0.16, bp: [420, 980, 460], glide: 0.2, q: 0.9, g: 1.45 * g });
        p.tone([92, 55], { at, a: 0.03, d: 0.2, glide: 0.12, g: 0.8 * g });
      }
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 260, q: 0.6, g: 0.2 });
    },
  },
};

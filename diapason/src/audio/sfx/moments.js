// The big ones. Each of these happens once or twice in a Watch and gets the room to itself.
import { note } from '../synth.js';
import { pipe, clack, clunk, puff, whoosh, debris, bounces, clicks } from './parts.js';

const BIG = { pr: 10, max: 2, vary: 0 };

/** A wave running down a long steel cable: the high notes outrun the low ones, so every knock arrives as a falling howl. */
function howl(p, { at, sec, high, low, g, to }) {
  const n = 24;
  const curve = Float32Array.from({ length: n }, (_, i) => low + (high - low) / Math.pow(1 + (i / (n - 1)) * 6, 2.1));
  const e = p.env({ at, a: 0.004, hold: sec * 0.25, d: sec, g, to });
  for (const [mul, k] of [
    [1, 1],
    [1.007, 0.8],
    [2.02, 0.3],
  ]) {
    // prettier-ignore
    const o = p.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(high * mul, 0);
    o.frequency.setValueCurveAtTime(
      curve.map((v) => v * mul),
      at,
      sec,
    );
    o.connect(p.gain(k, e));
    o.start(at);
    o.stop(at + sec * 1.3);
  }
}

export default {
  /** A cable as thick as a leg, hit with a tuning fork the size of a wrench. Tune it with `rate`. */
  string_pluck: {
    loud: -14,
    dur: 5,
    n: 2,
    pr: 8,
    ref: 7,
    range: 90,
    vary: 0,
    make(p) {
      const bus = p.drive(1.5);
      p.string(110, { d: 4.2, bright: 0.62, pick: 0.11, g: 0.8, to: bus });
      p.string(55, { d: 5, bright: 0.4, pick: 0.16, g: 0.75, to: bus });
      p.string(110.35, { at: 0.003, d: 3.6, bright: 0.5, pick: 0.07, g: 0.45, to: bus });
      p.hit(660, 'bar', { d: 0.22, soft: 0.0002, g: 0.26 });
      p.tone([240, 110], { a: 0.001, d: 0.14, glide: 0.03, g: 0.7, to: bus });
      p.noise({ a: 0.0005, d: 0.02, bp: 2600, q: 0.6, g: 0.6 });
      for (const [at, sec, g] of [
        [0.02, 0.2, 0.09],
        [0.24, 0.32, 0.05],
        [0.6, 0.46, 0.03],
      ])
        howl(p, { at, sec, high: 2600, low: 180, g });
    },
  },
  /** The same cable singing to itself while you turn the key. */
  string_hum: {
    loud: -26,
    dur: 4,
    loop: true,
    pr: 7,
    ref: 6,
    range: 50,
    make(p) {
      const n = p.len;
      const s = p.gain(0.8);
      p.lfo(s.gain, 0.5, 0.15);
      for (const [f, g] of [
        [55, 0.5],
        [110, 0.6],
        [165, 0.3],
        [220, 0.35],
        [330, 0.2],
        [440, 0.18],
        [660, 0.12],
        [880, 0.1],
      ])
        p.tone(f, { type: 'bowed', a: 0.001, hold: n, d: 0.1, g: g * 0.4, to: s });
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 1300, q: 2, g: 0.1, to: s });
    },
  },
  /** One strand of a fraying cable letting go. */
  string_fray: {
    loud: -15,
    dur: 1.4,
    n: 4,
    pr: 8,
    ref: 7,
    range: 90,
    vary: 0.05,
    make(p) {
      const f = [660, 880, 587.33, 987.77][Math.floor(p.rng() * 4)];
      p.noise({ a: 0.0003, d: 0.02, hp: 1800, g: 0.8 });
      p.string(f, { d: 1.1, bright: 0.85, pick: 0.06, g: 0.6 });
      howl(p, { at: 0.004, sec: 0.34, high: 4200, low: 300, g: 0.16 });
      p.squeak({ at: 0.06, dur: 0.4, rate: [22, 34], modes: [[260, 1, 0.04], [470, 0.7, 0.03]], g: 0.4, rough: 0.6 }); // prettier-ignore
    },
  },
  /**
   * String Nine. 0 s: it parts. 0.4 to 2.4 s: the loose end goes round the hall and finds the gantry three times.
   * Then the eleven that are left ring in sympathy for as long as they like.
   */
  string_snap: {
    ...BIG,
    loud: -7,
    dur: 9,
    ch: 2,
    n: 1,
    duck: 1,
    make(p) {
      const hall = p.tail({ t: 3.6, lp: 2600, hp: 60, pre: 0.03, g: 0.4, stereo: true });
      const all = p.gain(1);
      all.connect(hall);
      const hot = p.drive(3, all);
      // it goes
      p.noise({ a: 0.0002, d: 0.09, hp: 700, g: 1.5, to: hot });
      p.hit(740, 'plate', { d: 0.5, soft: 0.00005, g: 0.7, to: hot });
      p.thump(34, { d: 1.1, g: 1.1, from: 6, drop: 0.12, to: all });
      p.noise({ a: 0.001, d: 0.7, lp: [14000, 1600, 300], glide: 0.6, g: 0.8, to: hot });
      // the wave going up it and coming back
      for (const [at, sec, side, g] of [
        [0.012, 0.5, -0.8, 0.9],
        [0.19, 0.75, 0.7, 0.8],
        [0.62, 1.1, -0.5, 0.62],
        [1.3, 1.5, 0.5, 0.42],
        [2.3, 1.9, -0.3, 0.24],
      ])
        howl(p, { at, sec, high: 3300, low: 62, g, to: p.pan(side, all) });
      // the loose end
      const lash = [[0.36, 0.55, -0.9, 1], [0.98, 0.6, 0.9, 0.9], [1.72, 0.7, -0.6, 0.7]]; // prettier-ignore
      lash.forEach(([at, dur, side, g], i) => {
        const to = p.pan(side, all);
        whoosh(p, { at, dur, low: 210, high: 1500 - i * 300, q: 1.2, g: 2.6 * g, to });
        const land = at + dur * 0.86;
        clunk(p, { at: land, f: 66 - i * 8, g: 1.1 * g, d: 0.4, bright: 1, to: hot });
        p.hit([247, 185, 165][i], 'plate', { at: land, d: 1.9, soft: 0.0001, g: 0.8 * g, to });
        p.rattle(
          bounces(7, 0.17, 0.78, land + 0.05),
          [
            [430, 1, 0.2],
            [790, 0.8, 0.14],
            [1480, 0.6, 0.08],
            [2750, 0.4, 0.04],
          ],
          { g: 0.3 * g, wander: 0.8, to },
        );
        debris(p, { at: land, dur: 1.7, n: 70, f: [700, 6500], g: 0.4 * g, heavy: 0.3, to });
      });
      // its own note, running down
      for (const det of [-9, 0, 11])
        p.tone([110, 82, 41, 27.5], {
          type: 'reed',
          det,
          at: 0.02,
          a: 0.02,
          hold: 0.7,
          d: 3.4,
          glide: 3,
          g: 0.26,
          trem: [13, 0.5],
          to: p.filter('lowpass', [2600, 500, 160], 0.8, all, { sec: 3 }),
        });
      // the others
      const rest = [55, 82.41, 110, 123.47, 164.81, 220, 246.94, 329.63, 440];
      rest.forEach((f, i) => {
        const to = p.pan(((i % 3) - 1) * 0.85, all);
        const s = p.shape([[0, 0], [0.5 + i * 0.16, 0], [2 + i * 0.12, 1], [8.8, 0.75]], to); // prettier-ignore
        p.tone(f, {
          type: 'bowed',
          det: p.rand(-3, 3),
          a: 0.01,
          hold: 3.4,
          d: 9,
          g: 0.3 * Math.pow(110 / Math.max(110, f), 0.3),
          trem: [p.rand(0.3, 0.9), 0.4],
          to: s,
        });
        p.tone(f * 2, { det: p.rand(-4, 4), a: 0.01, hold: 3.4, d: 8, g: 0.16, to: s });
      });
      p.noise({ color: 'brown', a: 0.3, hold: 1.2, d: 4, lp: 160, g: 0.35, to: all });
      p.grains({
        at: 2.4,
        dur: 5,
        n: 90,
        f: [1300, 7500],
        d: [0.004, 0.02],
        g: 0.13,
        dirt: 0.7,
        when: (u) => u * u,
        size: (u) => 1 - 0.8 * u,
        to: all,
      });
    },
  },
  /** A boring head wrapped in felt, coming through a wall it did not ask about. */
  breach_drill: {
    loud: -17,
    dur: 2.4,
    loop: true,
    pr: 8,
    ref: 9,
    range: 110,
    make(p) {
      const n = p.len;
      const bus = p.drive(2.6);
      const bite = p.gain(0.6, bus);
      p.lfo(bite.gain, 27.5, 0.3, { type: 'sawtooth' });
      p.lfo(bite.gain, 2.5, 0.2);
      p.noise({ color: 'brown', a: 0.001, hold: n, d: 0.1, lp: 700, g: 1.3, to: bite });
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 740, q: 1.4, g: 1.1, to: bite });
      for (const [f, g] of [
        [48.75, 0.6],
        [97.5, 0.5],
        [146.25, 0.36],
        [292.5, 0.18],
      ])
        p.tone(f, { type: 'reed', a: 0.001, hold: n, d: 0.1, g, to: p.filter('lowpass', 900, 0.8, bus) });
      p.grains({ dur: n, n: 150, f: [700, 4200], d: [0.004, 0.02], g: 0.5, dirt: 0.7 });
      p.squeak({ at: 0.5, dur: 0.9, rate: [120, 170], modes: [[1180, 1, 0.012], [1990, 0.7, 0.01]], g: 0.12, rough: 0.5 }); // prettier-ignore
    },
  },
  breach_open: {
    ...BIG,
    loud: -8,
    dur: 5,
    ch: 2,
    n: 1,
    ref: 12,
    range: 160,
    duck: 0.8,
    make(p) {
      const hall = p.tail({ t: 1.9, lp: 2400, hp: 60, g: 0.38, stereo: true });
      const all = p.gain(1);
      all.connect(hall);
      const hot = p.drive(2.8, all);
      p.thump(37, { d: 1.3, g: 1.7, from: 5, drop: 0.1, to: all });
      p.noise({ a: 0.0004, d: 1, lp: [12000, 1500, 240], glide: 0.8, g: 1.2, to: hot });
      p.hit(165, 'plate', { d: 1.4, soft: 0.0001, g: 0.6, to: hot });
      p.hit(392, 'tin', { at: 0.02, d: 0.9, soft: 0.0001, g: 0.4, to: p.pan(0.4, all) });
      for (const side of [-0.7, 0, 0.7]) debris(p, { at: 0.08, dur: 2.9, n: 110, f: [350, 5200], g: 0.6, heavy: 0.6, to: p.pan(side, all) });
      p.rattle(
        bounces(6, 0.34, 0.8, 0.5),
        [
          [196, 1, 0.3],
          [370, 0.8, 0.2],
          [820, 0.6, 0.1],
        ],
        { g: 0.5, wander: 0.7, to: p.pan(-0.4, all) },
      );
      // the cold little breath from the other side
      p.noise({ color: 'pink', at: 0.7, a: 0.5, hold: 0.8, d: 2.4, bp: [2100, 520], glide: 3, q: 1.4, g: 0.7, to: p.pan(0.3, all) });
    },
  },
  explosion_far: {
    loud: -18,
    dur: 4.4,
    n: 3,
    pr: 6,
    max: 3,
    ref: 60,
    range: 900,
    vary: 0.1,
    make(p) {
      const lid = p.filter('lowpass', [900, 260], 0.6, p.out, { sec: 1.6 });
      p.tone([150, 44], { a: 0.006, d: 1.3, glide: 0.14, g: 1.2, to: lid });
      p.tone([310, 96], { a: 0.006, d: 0.6, glide: 0.12, g: 0.6, to: lid });
      p.noise({ color: 'brown', a: 0.012, d: 3, lp: 420, g: 2.2, to: lid });
      p.noise({ color: 'pink', a: 0.01, d: 1.8, bp: 420, q: 0.7, g: 2.8, to: lid });
      const again = p.rand(0.22, 0.5);
      p.noise({ color: 'brown', at: again, a: 0.03, d: 2.4, lp: 300, g: 2, to: lid });
      p.tone([98, 41], { at: again, a: 0.01, d: 0.8, glide: 0.12, g: 0.5, to: lid });
    },
  },
  /** The lamps are running. Find a lee. */
  pulse_warn: {
    ...BIG,
    loud: -17,
    dur: 1.3,
    n: 1,
    pr: 9,
    ref: 20,
    range: 300,
    make(p) {
      const horn = p.chain([['highpass', 150], ['peaking', 700, 1, 5], ['lowpass', 2400]], p.drive(2)); // prettier-ignore
      for (const [f, g] of [
        [164.81, 0.5],
        [220, 0.5],
        [440, 0.2],
      ])
        p.tone([f * 0.96, f], { type: 'reed', a: 0.02, hold: 0.42, d: 0.4, glide: 0.05, g, to: horn });
      clack(p, { f: 700, d: 0.06, g: 0.5, low: 120 });
    },
  },
  pulse_tick: {
    loud: -24,
    dur: 0.3,
    n: 2,
    pr: 6,
    max: 5,
    ref: 9,
    range: 120,
    vary: 0,
    make(p, i) {
      p.hit(i ? 659.26 : 440, 'bar', { d: 0.22, soft: 0.0006, g: 0.5 });
      clack(p, { f: 1100, d: 0.03, g: 0.4, low: 140 });
    },
  },
  /** The ten seconds before it: an A coming up through your boots, two octaves of it, until there is no room for any more. */
  pulse_climb: {
    ...BIG,
    loud: -21,
    dur: 10.3,
    n: 1,
    pr: 8,
    ref: 30,
    range: 400,
    vary: 0,
    make(p) {
      const swell = p.shape([[0, 0], [1.2, 0.2], [5, 0.42], [9, 0.9], [9.95, 1], [10.2, 0]], p.out); // prettier-ignore
      const lid = p.filter('lowpass', [240, 1500], 0.8, swell, { sec: 10 });
      for (const [from, to, g] of [
        [27.5, 110, 0.7],
        [55, 220, 0.8],
        [82.4, 329.6, 0.3],
        [110, 440, 0.34],
        [111, 444, 0.2],
      ])
        p.tone([from, to], { type: 'bowed', a: 0.3, hold: 9.6, d: 0.3, glide: 9.8, g, to: lid });
      p.noise({ color: 'brown', a: 3, hold: 6.6, d: 0.4, lp: [80, 420], glide: 9.6, g: 1.1, to: lid });
    },
  },
  /** The proving wave crossing the plates. It is on you at 1.6 s and past you by 3. */
  pulse_wave: {
    ...BIG,
    loud: -9,
    dur: 6.4,
    ch: 2,
    n: 1,
    duck: 0.7,
    make(p) {
      const all = p.gain(1);
      const swell = p.shape([[0, 0], [0.7, 0.16], [1.35, 0.6], [1.6, 1], [2.1, 0.85], [3.2, 0.3], [6.2, 0]], all); // prettier-ignore
      const hot = p.drive(2.2, swell);
      p.noise({ color: 'brown', a: 0.01, hold: 6, d: 0.2, lp: [240, 900, 1500, 300, 160], glide: 5, g: 2, to: hot });
      for (const side of [-1, 1]) {
        const to = p.pan(side * 0.7, swell);
        p.noise({ color: 'pink', a: 0.01, hold: 6, d: 0.2, bp: [260, 1300, 700, 240], glide: 4.6 + side * 0.3, q: 1.1, g: 1.6, to });
        [55, 110, 165, 220, 330, 440].forEach((f, i) =>
          p.tone([f * 1.12, f * 1.1, f * 0.94, f * 0.92], {
            type: 'reed',
            det: side * (4 + i),
            a: 0.01,
            hold: 6,
            d: 0.2,
            glide: 3.4,
            g: 0.2,
            trem: [11, 0.3],
            to,
          }),
        );
      }
      p.thump(34, { at: 1.52, d: 1.3, g: 1.6, from: 4, drop: 0.12, to: all });
      // every slate in the roof lifting and falling back
      const t = Array.from({ length: 64 }, () => {
        const u = p.rng() + p.rng() + p.rng();
        return [0.5 + u * 1.15, 0.3 + 0.7 * p.rng()];
      });
      p.rattle(
        t.slice(0, 32),
        [
          [330, 1, 0.14],
          [610, 0.8, 0.09],
          [1240, 0.6, 0.05],
          [2300, 0.3, 0.03],
        ],
        { g: 0.26, wander: 0.9, to: p.pan(-0.5, all) },
      );
      p.rattle(
        t.slice(32),
        [
          [280, 1, 0.14],
          [540, 0.8, 0.09],
          [1090, 0.6, 0.05],
          [2500, 0.3, 0.03],
        ],
        { g: 0.26, wander: 0.9, to: p.pan(0.5, all) },
      );
    },
  },
  /**
   * Drawing back the hammers. It rises for ever: every voice climbs an octave per turn of the loop and hands over to the one
   * below. Raise `rate` from about 0.8 to 1.3 to tighten it.
   */
  strike_charge: {
    ...BIG,
    loud: -19,
    dur: 8,
    ch: 2,
    loop: true,
    lap: 1,
    make(p) {
      const T = 8;
      const end = p.len;
      const VOICES = 7;
      const bell = (u) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 1.6);
      for (const side of [-1, 1])
        for (let k = 0; k < VOICES; k++) {
          const pts = Array.from({ length: 19 }, (_, i) => [(end * i) / 18, bell((k + (end * i) / 18 / T) / VOICES)]);
          const s = p.shape(pts, p.pan(side * (0.3 + 0.09 * k)));
          const f = 55 * Math.pow(2, k) * (side > 0 ? 1 : 1.0035);
          const to = f * Math.pow(2, end / T);
          p.tone([f, to], { type: k < 4 ? 'reed' : 'flue', a: 0.001, hold: end, d: 0.05, glide: end, g: 0.24, to: s });
          p.tone([f * 1.5, to * 1.5], { type: 'flue', a: 0.001, hold: end, d: 0.05, glide: end, g: 0.1, to: s });
          p.noise({ color: 'pink', a: 0.001, hold: end, d: 0.05, bp: [f * 2, to * 2], glide: end, q: 5, g: 0.5, to: s });
        }
      p.rattle(clicks(16, 0.5, 0.02), [[180, 1, 0.12], [410, 0.6, 0.06], [900, 0.3, 0.03]], { g: 0.16, wander: 0.3 }); // prettier-ignore
    },
  },
  /**
   * The Note. Two hammers, sixty kilometres of steel, one long A. It blooms to its height at about 5.5 s, thins to a single
   * clear tone by 11, and is gone by 19. The fifth harmonic, which would be the third of the chord, has been left out of it.
   */
  strike_note: {
    ...BIG,
    loud: -9.5,
    dur: 20,
    ch: 2,
    n: 1,
    keep: false,
    send: 0.7,
    duck: 1,
    make(p) {
      const all = p.gain(1);
      const warm = p.drive(1.4, all);
      // the hammers, one a breath behind the other
      for (const [at, side] of [
        [0, -0.6],
        [0.055, 0.6],
      ]) {
        // prettier-ignore
        const to = p.pan(side, all);
        clunk(p, { at, f: 46, g: 0.9, d: 0.9, bright: 0.6, to });
        p.hit(110, 'fork', { at, d: 5, soft: 0.0003, g: 0.34, to });
        p.hit(220 + side, 'fork', { at, d: 4, soft: 0.0002, g: 0.22, to });
        p.noise({ color: 'pink', at, a: 0.001, d: 0.5, lp: [5000, 400], g: 0.4, to });
      }
      p.thump(27.5, { d: 2.4, g: 1, from: 4, drop: 0.2, to: all });
      // the tines: nearly the same note, so the whole sky leans slowly from side to side
      const tine = [[0, 0], [0.4, 0.1], [2.6, 0.5], [5.4, 1], [8, 0.8], [11, 0.55], [15, 0.22], [19.6, 0]]; // prettier-ignore
      for (const [f, g] of [
        [55, 0.36],
        [110, 0.42],
        [220, 0.4],
        [440, 0.26],
        [880, 0.09],
      ]) {
        // prettier-ignore
        const L = p.shape(tine, p.pan(-0.75, all));
        const R = p.shape(tine, p.pan(0.75, all));
        p.tone(f - 0.11, { a: 0.05, hold: 19.5, d: 0.2, g: g * 1.1, to: L });
        p.tone(f + 0.11, { a: 0.05, hold: 19.5, d: 0.2, g: g * 0.62, to: R }); // never equal, so it leans but never vanishes
      }
      // the resonators in the Choir coming in rank by rank
      const ranks = [
        [110, 1.2, 0.24],
        [164.81, 1.7, 0.26],
        [220, 2.2, 0.26],
        [246.94, 2.9, 0.12],
        [329.63, 3.2, 0.22],
        [440, 3.6, 0.2],
        [493.88, 4.2, 0.1],
        [659.26, 4.4, 0.13],
        [880, 4.7, 0.1],
        [987.77, 5, 0.05],
        [1318.5, 5.1, 0.05],
        [1760, 5.3, 0.035],
      ];
      ranks.forEach(([f, at, g], i) => {
        for (const side of [-1, 1]) {
          const s = p.shape(
            [
              [0, 0],
              [at, 0],
              [at + 2.2, 0.75],
              [6 + i * 0.06, 1],
              [8.4 - i * 0.12, 0.6],
              [11.5 - i * 0.28, 0],
            ],
            p.pan(side * (0.25 + 0.6 * ((i * 0.37) % 1)), warm),
          );
          p.tone(f, {
            type: i % 3 === 1 ? 'reed' : 'vox',
            det: side * (3 + (i % 4) * 1.7),
            at,
            a: 0.02,
            hold: 11,
            d: 0.4,
            g: g * 0.95,
            vib: [4.4 + 0.2 * (i % 5), 7, 3],
            to: s,
          });
        }
      });
      // nine thousand people, or something very like them, opening their mouths
      const mouths = p.shape([[0, 0], [2.4, 0], [5.6, 1], [7.4, 0.7], [10, 0]], all); // prettier-ignore
      for (const side of [-1, 1]) {
        const v = p.gain(1);
        v.disconnect();
        for (const [f, q, g] of [
          [[340, 760], 6, 1],
          [[760, 1180], 8, 0.7],
          [[2300, 2650], 9, 0.35],
        ])
          v.connect(p.filter('bandpass', f, q, p.gain(g, p.pan(side * 0.5, mouths)), { at: 2.4, sec: 3 }));
        for (const f of [220, 329.63, 440, 659.26])
          for (const det of [-11, 2, 13])
            p.tone(f, { type: 'vox', det: det + side * 3, at: 2.4, a: 0.6, hold: 6.5, d: 1, g: 0.3, vib: [5 + p.rng(), 16], to: v });
      }
      // and at the top of it, everything loose in the room beginning to dance
      p.grains({
        at: 4.4,
        dur: 4.2,
        n: 260,
        f: [1500, 7000],
        d: [0.006, 0.03],
        g: 0.09,
        dirt: 0.2,
        when: (u) => 0.5 + 0.5 * Math.sin((u - 0.5) * Math.PI),
        size: (u) => Math.sin(u * Math.PI),
        to: all,
      });
      p.noise({ color: 'brown', at: 1, a: 4.4, hold: 1, d: 5, lp: 140, g: 0.28, to: all });
      // what is left: one clear tone with its own reflection
      const last = p.shape([[0, 0], [6.5, 0], [10.5, 1], [14, 0.6], [19.7, 0]], all); // prettier-ignore
      p.tone(440 - 0.17, { at: 6.4, a: 0.1, hold: 13, d: 0.2, g: 0.2, to: p.pan(-0.6, last) });
      p.tone(440 + 0.17, { at: 6.4, a: 0.1, hold: 13, d: 0.2, g: 0.11, to: p.pan(0.6, last) });
      p.tone(880, { at: 6.4, a: 0.1, hold: 13, d: 0.2, g: 0.04, to: last });
    },
  },
  /** The cold resonators warming up: rolls down the gallery every so often. Stand in a niche. */
  choir_tone: {
    ...BIG,
    loud: -10,
    dur: 6,
    ch: 2,
    n: 1,
    make(p) {
      const s = p.shape([[0, 0], [1.6, 0.5], [2.4, 1], [3.4, 0.7], [5.9, 0]]); // prettier-ignore
      const warm = p.drive(1.6, s);
      [110, 164.81, 220, 246.94, 329.63, 440, 659.26].forEach((f, i) => {
        const w = p.pan(-0.9 + i * 0.3, warm);
        p.tone([f * 0.97, f, f], { type: i % 2 ? 'vox' : 'reed', at: i * 0.12, a: 0.5, hold: 3, d: 2, glide: 1.4, g: 0.2, vib: [4.6, 9, 1], to: w });
        p.tone(f * 2, { det: 5, at: i * 0.12, a: 0.5, hold: 3, d: 2, g: 0.09, to: w });
      });
      p.noise({ color: 'pink', a: 1.4, hold: 1, d: 3, bp: [500, 1700, 600], glide: 4, q: 0.8, g: 0.8, to: s });
      p.thump(41, { at: 1.9, d: 1.4, g: 0.7, from: 2, to: s });
    },
  },
  breath_suit: {
    loud: -33,
    dur: 4.6,
    loop: true,
    lap: 0.1,
    pr: 6,
    vary: 0,
    send: 0,
    make(p) {
      const helmet = p.chain([['peaking', 520, 1.2, 6], ['lowpass', 3600]]); // prettier-ignore
      clack(p, { at: 0.12, f: 1500, d: 0.02, g: 0.12, to: helmet });
      const inn = p.shape([[0.1, 0], [0.5, 0.8], [1.3, 1], [1.72, 0]], helmet); // prettier-ignore
      p.noise({ color: 'pink', at: 0.1, a: 0.01, hold: 1.7, d: 0.05, bp: [1150, 1900, 1500], glide: 1.6, q: 1.5, g: 1.2, to: inn });
      clack(p, { at: 1.95, f: 1100, d: 0.025, g: 0.14, to: helmet });
      const out = p.shape([[1.98, 0], [2.2, 1], [3, 0.55], [4.1, 0]], helmet); // prettier-ignore
      p.noise({ color: 'pink', at: 1.98, a: 0.01, hold: 2.1, d: 0.05, bp: [820, 460], glide: 2, q: 1.3, g: 1.5, to: out });
      p.noise({ color: 'cloth', at: 1.98, a: 0.01, hold: 2, d: 0.05, bp: 640, q: 1, g: 0.7, to: out });
    },
  },
  oxygen_low: {
    loud: -21,
    dur: 0.8,
    n: 1,
    pr: 9,
    vary: 0,
    send: 0,
    make(p) {
      for (const [t, f] of [
        [0, 739.99],
        [0.17, 587.33],
      ]) {
        // prettier-ignore
        pipe(p, f, { at: t, type: 'reed', a: 0.006, hold: 0.09, d: 0.12, g: 0.34, chiff: 0.3 });
        clack(p, { at: t, f: 2000, d: 0.015, g: 0.12 });
      }
    },
  },
  air_fill: {
    loud: -21,
    dur: 1.5,
    n: 1,
    pr: 7,
    make(p) {
      clack(p, { f: 640, d: 0.08, g: 0.8, low: 150 });
      p.noise({ at: 0.06, a: 0.02, hold: 0.7, d: 0.2, bp: [900, 3000], glide: 0.9, q: 1.2, g: 0.8 });
      p.tone([220, 440], { type: 'stopped', at: 0.06, a: 0.05, hold: 0.7, d: 0.3, glide: 0.8, g: 0.3 });
      p.hit(880, 'bell', { at: 0.96, d: 0.4, g: 0.2 });
    },
  },
  mine_tick: {
    loud: -26,
    dur: 0.22,
    n: 2,
    pr: 6,
    ref: 3,
    range: 26,
    vary: 0,
    make(p, i) {
      p.hit(i ? 370 : 311, 'wood', { d: 0.1, soft: 0.0009, g: 0.8 });
      puff(p, { a: 0.003, d: 0.07, bp: 800, g: 0.4 });
    },
  },
  /** Unscrewed, and off it goes. */
  mine_off: {
    loud: -17,
    dur: 1.2,
    n: 1,
    pr: 8,
    make(p) {
      p.squeak({ dur: 0.36, rate: [44, 90], modes: [[420, 1, 0.024], [790, 0.7, 0.016], [1500, 0.4, 0.01]], g: 0.5, rough: 0.4 }); // prettier-ignore
      clunk(p, { at: 0.42, f: 104, g: 1.2, d: 0.24, bright: 0.4 });
      whoosh(p, { at: 0.5, dur: 0.5, low: 240, high: 720, g: 1 });
      p.tone([220, 146.8], { type: 'stopped', at: 0.48, a: 0.02, d: 0.5, g: 0.2 });
    },
  },
  /** What the two tines do when they are asked to hold still for once and listen. */
  tines_still: {
    ...BIG,
    loud: -16,
    dur: 9,
    ch: 2,
    n: 1,
    make(p) {
      const s = p.shape([[0, 1], [4, 0.5], [8.8, 0]]); // prettier-ignore
      for (const side of [-1, 1])
        for (const [f, g] of [
          [55, 0.26],
          [110, 0.34],
          [220, 0.36],
          [329.63, 0.2],
          [440, 0.14],
        ])
          p.tone([f * (1 + side * 0.01), f], { type: 'stopped', a: 0.02, hold: 6, d: 2.8, glide: 5, g, to: p.pan(side * 0.7, s) });
      // far away, a third above
      const far = p.shape([[0, 0], [4.6, 0], [6.4, 0.5], [8.9, 0]]); // prettier-ignore
      p.tone(note(28), { type: 'sine', at: 4.4, a: 0.4, hold: 3.6, d: 0.8, g: 0.2, vib: [4.2, 9, 1], to: far });
      p.tone(note(40), { type: 'sine', at: 4.4, a: 0.4, hold: 3.6, d: 0.8, g: 0.05, to: far });
    },
  },
};

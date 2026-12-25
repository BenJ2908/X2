// The hands-on jobs: a string brought true, the big gun and what comes at it, and the bridge's plot table.
// The strike desk has a file of its own (strike.js), and so does the Gap (flight.js).
import { clack, clunk, puff, whoosh, rustle, bounces, pipe } from './parts.js';

const HAND = { pr: 8, max: 3 };
const SKY = { pr: 7, ref: 10, range: 90, walls: 0 };
const TABLE = { pr: 6, max: 3, vary: 0.04 };
const SIDES = [-1, 1];
/** The station's scale, from 880 up. */
const HIGH = [880, 987.77, 1174.66, 1318.5, 1480, 1760, 1975.5, 2349.3, 2637, 2960];

/** Felt wings beating faster (or slower): a purr with paper in it, a semitone flat of everything. rate: beats a second [from, to]. */
function wings(p, { at = 0, dur, rate, up = 1, open = [900, 2600], g = 1, to }) {
  const beat = p.gain(0.5, to);
  const l = p.lfo(beat.gain, rate[0], 0.48, { type: 'triangle' });
  l.frequency.setValueAtTime(rate[0], at);
  l.frequency.exponentialRampToValueAtTime(rate[1], at + dur);
  const lid = p.filter('lowpass', open, 0.9, beat, { at, sec: dur });
  for (const [f, k] of [
    [103.83, 0.5],
    [207.65, 0.6],
    [311.13, 0.34],
    [415.3, 0.24],
  ])
    // prettier-ignore
    p.tone([f, f * up], { type: 'reed', det: p.rand(-6, 6), at, a: 0.02, hold: dur - 0.04, d: 0.04, glide: dur, g: g * k * 0.5, to: lid });
  p.noise({ color: 'cloth', at, a: 0.02, hold: dur - 0.04, d: 0.04, bp: [700, 1500], q: 0.6, g: g * 2, to: beat });
  p.noise({ color: 'pink', at, a: 0.02, hold: dur - 0.04, d: 0.04, bp: [1500, 3400], q: 0.8, g: g * 0.4, to: beat });
}
/** Wind being drunk out of a street, a mouthful at a time. o: f (its note), gulps [t…], dur */
function drinking(p, { f, gulps, dur, at = 0 }) {
  const hum = p.shape([[0, 0], [at, 0], [at + 0.5, 1], [dur - 0.9, 0.8], [dur - 0.05, 0]]); // prettier-ignore
  const throat = p.gain(0.7, hum);
  p.lfo(throat.gain, 6.5, 0.16);
  for (const [m, g, type] of [
    [1, 0.5, 'hollow'],
    [2, 0.42, 'hollow'],
    [3, 0.16, 'stopped'],
    [4.5, 0.1, 'stopped'],
  ])
    // prettier-ignore
    p.tone(f * m, { type, at, a: 0.01, hold: dur - at, d: 0.05, g: g * 0.5, vib: [4.4, 14], to: throat });
  p.noise({ color: 'pink', at, a: 0.01, hold: dur - at, d: 0.05, bp: 620, q: 3, g: 0.35, to: throat });
  for (const t of gulps) {
    p.tone([f * 1.7, f * 2.6, f * 1.9], { type: 'hollow', at: t, a: 0.05, hold: 0.05, d: 0.26, glide: 0.24, g: 0.7 });
    p.tone([f * 3.4, f * 5.6], { at: t + 0.05, a: 0.03, d: 0.16, glide: 0.14, g: 0.3 });
    puff(p, { at: t - 0.02, a: 0.07, d: 0.2, bp: [420, 1150, 500], q: 2.2, g: 0.9 });
    p.thump(f, { at: t + 0.16, d: 0.16, g: 0.3 });
  }
}

export default {
  // ---- tuning ----------------------------------------------------------------------------------------------------------------
  /** The pawl lifted off its ratchet, so that the key can go back for another bite. */
  pawl_lift: {
    ...HAND,
    loud: -26,
    dur: 0.34,
    n: 4,
    make(p) {
      p.squeak({ dur: 0.05, rate: [110, 170], modes: [[1250, 1, 0.008], [2600, 0.5, 0.005]], g: 0.14 }); // prettier-ignore
      clack(p, { at: 0.036, f: 1318 * p.rand(0.96, 1.04), set: 'bar', d: 0.08, g: 0.7, tick: 0.5 });
      p.string(659, { at: 0.037, d: 0.2, bright: 0.8, stiff: 0.5, g: 0.2 });
      p.hit(440, 'bar', { at: 0.037, d: 0.05, soft: 0.001, g: 0.25 });
    },
  },
  /** One thin brass leaf of the strobe finding its place. Turned up a little with every leaf. */
  louvre: {
    ...HAND,
    loud: -28,
    dur: 0.2,
    n: 5,
    gap: 0.03,
    make(p) {
      p.hit(1480 * p.rand(0.98, 1.03), [[1, 1, 0.045], [1.71, 0.7, 0.03], [2.93, 0.5, 0.018], [4.3, 0.3, 0.01]], { g: 0.6 }); // prettier-ignore
      p.noise({ a: 0.0003, d: 0.008, hp: 2400, g: 0.34 });
      p.hit(440, 'bar', { d: 0.03, soft: 0.0008, g: 0.24 });
    },
  },
  /** All of them clapping shut, one after another, quicker and quicker up the scale, and the catch. */
  strobe_shut: {
    ...HAND,
    loud: -16,
    dur: 1.5,
    n: 1,
    vary: 0,
    make(p) {
      let at = 0;
      HIGH.forEach((f, i) => {
        p.hit(
          f,
          [
            [1, 1, 0.11],
            [1.71, 0.5, 0.05],
            [2.93, 0.4, 0.025],
            [4.3, 0.2, 0.012],
          ],
          { at, g: 0.34 + 0.02 * i, jitter: 0.1 },
        );
        p.noise({ at, a: 0.0003, d: 0.011, hp: 2000, g: 0.4 });
        p.hit(330, 'bar', { at, d: 0.05, soft: 0.0008, g: 0.24 });
        at += 0.086 - 0.0062 * i;
      });
      at += 0.03;
      clunk(p, { at, f: 165, g: 0.8, d: 0.14, bright: 0.8 });
      clack(p, { at, f: 587, set: 'bar', d: 0.2, g: 0.8, tick: 0.8 });
      p.hit(880, 'bell', { at: at + 0.004, d: 0.7, soft: 0.0005, g: 0.24, jitter: 0.05 });
      p.hit(1318.5, 'bell', { at: at + 0.03, d: 0.5, soft: 0.0005, g: 0.12, jitter: 0.05 });
    },
  },
  /**
   * A cable as thick as a tree, true. The last slow beat straightens out and stops, and then it opens, partial by partial, up the
   * whole height of the hall, and the hall hums it back.
   */
  string_sing: {
    ...HAND,
    loud: -13,
    dur: 6,
    ch: 2,
    n: 1,
    pr: 9,
    max: 1,
    vary: 0,
    walls: 0,
    ref: 8,
    range: 90,
    duck: 0.6,
    make(p) {
      const all = p.gain(1);
      all.connect(p.tail({ t: 3.6, lp: 3800, hp: 120, pre: 0.02, g: 0.4, stereo: true }));
      p.hit(110, 'fork', { d: 5, soft: 0.002, g: 0.34, to: all });
      for (const [f, g] of [
        [440, 0.12],
        [880, 0.09],
        [1318.5, 0.05],
      ])
        p.hit(f, 'bell', { d: 1.8, soft: 0.0004, g, jitter: 0.05, to: all });
      const body = p.filter('lowpass', [260, 700, 2600, 4200, 1500], 0.7, p.drive(1.4, all), { sec: 5.4 });
      const partials = [
        [55, 0, 0.34, 6],
        [110, 0, 0.44, 5.8],
        [220, 0.2, 0.36, 5.4],
        [164.81, 0.5, 0.2, 5],
        [329.63, 0.8, 0.22, 4.8],
        [440, 1.1, 0.2, 4.6],
      ];
      for (const [f, at, g, end] of partials)
        for (const side of SIDES) {
          const s = p.shape([[0, 0], [at, 0], [at + 1.3, g], [3.4, g], [end - 0.1, 0]], p.pan(side * 0.55, body)); // prettier-ignore
          // eight cents apart, then five, then not
          p.tone(side > 0 ? f : [f * 1.0062, f * 1.0016, f], { type: 'bowed', at, a: 0.02, hold: end - at, d: 0.05, glide: 1.5, g: 0.7, to: s });
        }
      // the edge of it: thin and clear, one above another, all the way to the roof
      const edge = [[659.26, 1.2], [880, 1.5], [987.77, 1.8], [1318.5, 2], [1760, 2.3], [2637, 2.6], [3520, 2.9]]; // prettier-ignore
      edge.forEach(([f, at], i) => {
        const s = p.shape(
          [
            [0, 0],
            [at, 0],
            [at + 1, 0.12 / (1 + i * 0.35)],
            [3.7, 0.1 / (1 + i * 0.4)],
            [5.7 - i * 0.12, 0],
          ],
          p.pan((i % 2 ? 1 : -1) * 0.7, all),
        );
        for (const d of [-0.35, 0.35]) p.tone(f + d, { at, a: 0.02, hold: 5.7 - at, d: 0.1, g: 0.6, to: s });
      });
      // the wave of it going up
      p.noise({ color: 'pink', a: 0.2, hold: 0.7, d: 1.4, bp: [240, 900, 3200], glide: 2, q: 1.1, g: 0.26, to: all });
      // and the hall
      for (const [f, side] of [
        [220, -0.8],
        [329.63, 0.8],
        [440, -0.3],
        [493.88, 0.4],
      ])
        // prettier-ignore
        p.tone(f, { type: 'vox', at: 1.7, a: 1.5, hold: 0.8, d: 1.9, g: 0.05, vib: [4.8, 10, 0.5], to: p.pan(side, all) });
    },
  },
  /** A brass tap on the tuning collar of a pipe, and the pipe thinking about it. */
  collar_tap: {
    ...HAND,
    loud: -22,
    dur: 0.5,
    n: 5,
    make(p) {
      const f = p.rand(0.97, 1.04);
      p.hit(1174 * f, 'tin', { d: 0.1, soft: 0.0002, g: 0.6 });
      clack(p, { f: 2349 * f, set: 'bar', d: 0.05, g: 0.4, tick: 0.5 });
      p.tone(220, { type: 'stopped', at: 0.004, a: 0.006, d: 0.3, g: 0.26 });
      p.tone(659, { type: 'stopped', at: 0.004, a: 0.004, d: 0.14, g: 0.08 });
    },
  },

  // ---- the big gun -------------------------------------------------------------------------------------------------------------
  /** Up on one wing, and over: a moth coming down at you, faster and higher, and then not coming. */
  moth_dive: {
    ...SKY,
    loud: -15,
    dur: 2.3,
    n: 3,
    max: 3,
    make(p) {
      const s = p.shape([[0, 0], [0.12, 0.3], [1.1, 0.45], [1.75, 1], [1.95, 0.7], [2.28, 0]]); // prettier-ignore
      wings(p, { dur: 1.8, rate: [10, 36], up: p.rand(1.7, 2.05), open: [800, 3000], to: s });
      wings(p, { at: 1.8, dur: 0.46, rate: [30, 12], up: 0.7, open: [2400, 700], to: s });
      whoosh(p, { at: 0.9, dur: 1.3, low: 300, high: 1500, g: 0.9 });
      p.tone([415.3, 415.3, 880], { type: 'whistle', at: 0.1, a: 0.4, hold: 1, d: 0.4, glide: 1.7, g: 0.05, vib: [23, 40], to: s });
    },
  },
  /** One going by the glass, close enough to see the stitching. */
  moth_past: {
    ...SKY,
    loud: -13,
    dur: 0.85,
    n: 4,
    max: 3,
    make(p) {
      const s = p.shape([[0, 0], [0.3, 1], [0.42, 0.8], [0.8, 0]]); // prettier-ignore
      wings(p, { dur: 0.8, rate: [28, 22], up: 0.62, open: [3400, 700], g: 1.2, to: s });
      whoosh(p, { at: 0.02, dur: 0.72, low: 260, high: 1900, g: 1.5 });
      // the wing tips
      for (let i = 0; i < 5; i++) p.noise({ color: 'cloth', at: 0.18 + i * 0.05, a: 0.002, d: 0.04, bp: 1600 - i * 180, q: 0.8, g: 1.6 - 0.2 * i });
      p.thump(98, { at: 0.31, d: 0.2, g: 0.5 });
    },
  },
  /** A moth against the cupola: felt, weight, and the glass having an opinion. */
  moth_thud: {
    ...SKY,
    loud: -15,
    dur: 1.3,
    n: 4,
    walls: 1,
    make(p) {
      const f = p.rand(0.9, 1.1);
      p.thump(78 * f, { d: 0.24, g: 0.7 });
      p.noise({ color: 'cloth', a: 0.004, d: 0.13, bp: 700, q: 0.5, g: 2.6 });
      p.hit(233 * f, 'drum', { d: 0.24, soft: 0.0014, g: 0.8 });
      for (const [r, t] of [
        [1, 0.5],
        [1.52, 0.4],
        [2.37, 0.24],
      ])
        p.hit(494 * f * r, 'glass', { at: 0.004, d: t, soft: 0.0012, g: 0.5 });
      p.rattle(bounces(9, 0.05, 0.82, 0.03), [[1330 * f, 1, 0.03], [2900 * f, 0.5, 0.014]], { g: 0.2, wander: 0.4 }); // prettier-ignore
      wings(p, {
        at: 0.22,
        dur: 0.7,
        rate: [18, 26],
        up: 1.2,
        open: [700, 1600],
        g: 0.25,
        to: p.shape([
          [0, 0],
          [0.24, 0.6],
          [0.95, 0],
        ]),
      });
      p.squeak({ at: 0.3, dur: 0.4, rate: [60, 24], rough: 0.5, modes: [[620, 1, 0.012], [1500, 0.5, 0.007]], g: 0.08 }); // prettier-ignore
    },
  },
  /** A tender finding the street, closing its mouth on it, and drinking. */
  tender_drink: {
    ...SKY,
    loud: -16,
    dur: 5.4,
    n: 2,
    pr: 8,
    max: 2,
    make(p) {
      p.thump(82, { d: 0.3, g: 0.8 });
      p.noise({ color: 'cloth', a: 0.01, d: 0.2, bp: 560, q: 0.6, g: 1.6 });
      puff(p, { at: 0.06, a: 0.05, d: 0.2, bp: [1300, 400], q: 1.4, g: 0.6 });
      drinking(p, { at: 0.4, f: 103.83, gulps: [0.7, 1.55, 2.4, 3.3, 4.25].map((t) => t + p.rand(-0.05, 0.05)), dur: 5.3 });
    },
  },
  /**
   * The Long Rest turning away: nine hundred metres of timber and felt, one long groan of it, with the breath going out of her
   * first. It takes nine seconds and she does not look back.
   */
  rest_turn: {
    ...SKY,
    loud: -10,
    dur: 9.6,
    n: 1,
    pr: 10,
    max: 1,
    vary: 0,
    ref: 16,
    range: 140,
    rate: 22050,
    duck: 0.6,
    make(p) {
      const all = p.gain(1);
      all.connect(p.tail({ t: 3.4, lp: 1100, hp: 50, pre: 0.05, g: 0.45 }));
      // the breath
      p.noise({ color: 'pink', a: 0.3, hold: 0.6, d: 2.4, bp: [900, 320, 160], q: 0.8, g: 0.9, to: all });
      for (const f of [103.83, 155.56, 207.65]) p.tone([f, f, f * 0.88], { type: 'stopped', a: 0.3, hold: 0.8, d: 2.2, g: 0.2, to: all });
      // the timbers, taking the load one after another
      const wood = [[58, 1, 0.24], [121, 0.9, 0.17], [233, 0.7, 0.1], [410, 0.5, 0.06], [870, 0.3, 0.03]]; // prettier-ignore
      for (const [at, dur, a, b, g] of [
        [1.4, 3.6, 7, 17, 0.5],
        [3.6, 3.4, 18, 9, 0.6],
        [6, 2.8, 12, 5, 0.44],
      ])
        // prettier-ignore
        p.squeak({ at, dur, rate: [a, b], rough: 0.45, swell: 0.4, modes: wood, g, to: all });
      const throat = p.filter('peaking', [420, 190, 330, 150], 3, p.filter('lowpass', [700, 1300, 420], 0.8, all, { at: 1.4, sec: 7 }), {
        db: 11,
        at: 1.4,
        sec: 7,
      });
      const s = p.shape([[0, 0], [1.4, 0], [3.4, 1], [6.2, 0.8], [9.2, 0]], throat); // prettier-ignore
      for (const [f, g] of [
        [51.91, 0.6],
        [77.78, 0.3],
        [103.83, 0.4],
        [207.65, 0.12],
      ])
        // prettier-ignore
        p.tone([f, f * 0.93, f * 1.05, f * 0.86], { type: 'bowed', det: p.rand(-8, 8), at: 1.4, a: 0.3, hold: 7, d: 0.6, glide: 7.4, g: g * 0.6, vib: [2.3, 24], to: s });
      for (const [at, g] of [
        [2.7, 0.5],
        [4.4, 0.8],
        [5.1, 0.4],
        [7.3, 0.6],
      ])
        p.hit(147, 'wood', { at, d: 0.5, soft: 0.0006, g, to: all });
    },
  },
  /** Her bell, which has been wrapped in felt for as long as anybody can remember. G sharp, and sorry. */
  rest_bell: {
    ...SKY,
    loud: -14,
    dur: 6.5,
    n: 1,
    pr: 9,
    max: 1,
    vary: 0,
    ref: 16,
    range: 140,
    rate: 22050,
    make(p) {
      for (const [at, g] of [
        [0, 1],
        [2.9, 0.5],
      ]) {
        // prettier-ignore
        p.thump(69, { at, d: 0.4, g: 0.8 * g });
        p.noise({ color: 'cloth', at, a: 0.006, d: 0.16, bp: 520, q: 0.6, g: 1.4 * g });
        p.hit(103.83, 'bell', { at, d: 3.6, soft: 0.0022, g: 0.6 * g, jitter: 0.1 });
        p.hit(207.65, 'bell', { at: at + 0.004, d: 2.2, soft: 0.0018, g: 0.44 * g, jitter: 0.1 });
      }
    },
  },
  /** Something with a great many small teeth, and all night to do it in. */
  borer_chew: {
    ...SKY,
    loud: -17,
    dur: 3,
    loop: true,
    lap: 0.4,
    make(p) {
      const n = p.len;
      const jaw = p.gain(0.55);
      p.lfo(jaw.gain, 11 / 3, 0.45, { type: 'triangle' });
      p.squeak({
        dur: n,
        rate: [31, 34],
        rough: 0.6,
        swell: 0.001,
        modes: [
          [182, 1, 0.05],
          [430, 0.9, 0.035],
          [1160, 0.6, 0.014],
          [2650, 0.4, 0.006],
        ],
        g: 0.34,
        to: jaw,
      });
      p.grains({ dur: n, n: 460, f: [600, 4400], d: [0.003, 0.02], g: 0.5, dirt: 0.7, to: jaw });
      for (const [f, g] of [
        [103.83, 0.4],
        [207.65, 0.3],
        [311.13, 0.2],
      ])
        p.tone(f, { type: 'reed', a: 0.001, hold: n, d: 0.1, g: g * 0.4, trem: [22, 0.7], to: p.filter('lowpass', 1100) });
    },
  },

  // ---- the plot table ------------------------------------------------------------------------------------------------------------
  /** A brass rider going over one notch of its rail. */
  table_notch: {
    ...TABLE,
    loud: -28,
    dur: 0.16,
    n: 5,
    gap: 0.02,
    make(p) {
      p.hit(1175 * p.rand(0.97, 1.03), 'bar', { d: 0.06, soft: 0.0002, g: 0.6 });
      p.hit(494, 'wood', { d: 0.04, soft: 0.0005, g: 0.6 });
      p.noise({ a: 0.0003, d: 0.006, hp: 2400, g: 0.3 });
    },
  },
  /** A wooden counter pushed a hand's breadth across linen. */
  counter_push: {
    ...TABLE,
    loud: -26,
    dur: 0.5,
    n: 4,
    make(p) {
      const d = p.rand(0.16, 0.24);
      p.noise({ color: 'cloth', a: 0.05, hold: d - 0.05, d: 0.06, bp: [1100, 1700], q: 0.7, g: 1.6 });
      p.noise({ color: 'pink', a: 0.05, hold: d - 0.05, d: 0.06, bp: [380, 560], q: 1.2, g: 0.6 });
      p.hit(660 * p.rand(0.95, 1.05), 'wood', { at: d + 0.05, d: 0.09, soft: 0.0004, g: 0.4 });
      p.hit(294, 'wood', { at: d + 0.05, d: 0.06, soft: 0.0008, g: 0.3 });
    },
  },
  /** One of them going over, and lying there. */
  counter_topple: {
    ...TABLE,
    loud: -21,
    dur: 0.8,
    n: 4,
    make(p) {
      const f = p.rand(0.93, 1.08);
      p.hit(740 * f, 'wood', { d: 0.14, soft: 0.0002, g: 0.8 });
      p.hit(330 * f, 'wood', { d: 0.08, soft: 0.0006, g: 0.5 });
      p.rattle(
        bounces(6, p.rand(0.1, 0.13), 0.62, 0.09),
        [
          [988 * f, 1, 0.035],
          [1600 * f, 0.6, 0.022],
          [2510 * f, 0.4, 0.012],
        ],
        { g: 0.5, wander: 0.3 },
      );
      p.noise({ color: 'cloth', at: 0.34, a: 0.05, d: 0.16, bp: 1300, q: 0.7, g: 0.4 });
    },
  },
  /** The batteries, through the bridge window: a soft dull volley, each on its own note. */
  far_guns: {
    ...TABLE,
    loud: -23,
    dur: 2.2,
    n: 4,
    max: 4,
    gap: 0.4,
    make(p) {
      const wall = p.filter('lowpass', 1500, 0.6);
      wall.connect(p.tail({ t: 1.8, lp: 900, hp: 110, pre: 0.08, g: 0.4 }));
      let at = 0;
      for (let i = 0; i < 3 + Math.floor(p.rng() * 3); i++) {
        const f = [110, 82.41, 123.47, 92.5][Math.floor(p.rng() * 4)];
        const g = p.rand(0.6, 1);
        p.thump(f * 0.75, { at, d: 0.22, g: 0.4 * g, to: wall });
        pipe(p, f * 2, { at, a: 0.012, hold: 0.04, d: 0.42, g: 0.5 * g, chiff: 1, to: wall });
        p.noise({ color: 'pink', at, a: 0.004, d: 0.2, bp: [900, 330], q: 0.7, g: 1.3 * g, to: wall });
        at += p.rand(0.08, 0.2);
      }
    },
  },
  /** The big one with its mouth on a district: a low, hollow, contented hum, and you are the drink. */
  big_feed: {
    ...TABLE,
    loud: -19,
    dur: 6,
    n: 1,
    pr: 8,
    vary: 0,
    make(p) {
      p.thump(52, { d: 0.6, g: 0.9 });
      rustle(p, { dur: 0.5, bp: 480, g: 1.2 });
      drinking(p, { at: 0.5, f: 77.78, gulps: [0.95, 2.2, 3.5, 4.8], dur: 5.9 });
      p.tone([415.3, 392], { type: 'stopped', at: 0.6, a: 0.8, hold: 2.8, d: 1.4, glide: 5, g: 0.06, vib: [3.1, 30] });
    },
  },
};

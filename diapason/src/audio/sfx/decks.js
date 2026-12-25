// The decks' own machinery and furniture: trams, chains, gates, kettles, the great lung, and the ship herself leaning.
import { clack, clunk, puff, whoosh, rustle, bounces, clicks, pipe } from './parts.js';

const NEAR = { pr: 5, ref: 3, range: 30, max: 3 };
const HALL = { pr: 6, ref: 8, range: 90, max: 2 };
const SIDES = [-1, 1];
const LINK = [[690, 1, 0.04], [1590, 0.7, 0.02], [3120, 0.4, 0.01]]; // prettier-ignore
const TIMBER = [[73, 1, 0.2], [149, 0.85, 0.13], [311, 0.6, 0.07], [640, 0.35, 0.035], [1240, 0.16, 0.016]]; // prettier-ignore

/** A kettle that has been boiling for some time, on one note. */
const kettle = (f) => ({
  ...NEAR,
  loud: -18,
  dur: 4,
  loop: true,
  lap: 0.4,
  pr: 6,
  range: 26,
  make(p) {
    const n = p.len;
    p.grains({ dur: n, n: 420, f: [260, 1500], d: [0.01, 0.05], g: 0.34, dirt: 0.25 });
    p.noise({ a: 0.001, hold: n, d: 0.1, bp: 3600, q: 0.7, g: 0.16 });
    const lid = p.gain(0.8);
    p.lfo(lid.gain, 7.25, 0.16);
    p.tone([f * 0.996, f * 1.004, f * 0.999, f * 1.003, f * 0.996], {
      type: 'whistle',
      a: 0.001,
      hold: n,
      d: 0.1,
      glide: n,
      g: 0.24,
      vib: [6.25, 13],
      to: lid,
    });
    p.tone(f * 1.498, { type: 'whistle', a: 0.001, hold: n, d: 0.1, g: 0.06, vib: [5, 18], to: lid });
    p.noise({ a: 0.001, hold: n, d: 0.1, bp: f, q: 24, g: 0.5, to: lid });
    p.rattle(
      Array.from({ length: Math.floor(n * 7.5) }, (_, i) => [i / 7.5 + p.rand(0, 0.03), p.rand(0.3, 1)]),
      [
        [1480, 1, 0.02],
        [2610, 0.6, 0.012],
      ],
      { g: 0.09, wander: 0.5 },
    );
  },
});

/** Leather flaps the size of doors: they let the air into a bellows, and out. */
function flaps(p, at, g, to) {
  for (const t of [0, 0.07, 0.16]) {
    p.thump(74, { at: at + t, d: 0.18, g: 0.6 * g, to });
    p.noise({ color: 'cloth', at: at + t, a: 0.003, d: 0.09, bp: 820, q: 0.5, g: 1.4 * g, to });
  }
}

export default {
  // ---- the tram -----------------------------------------------------------------------------------------------------------------
  /** Under a hoop: four wheels over the joint, two and two, the air slapping back, and every window mentioning it. */
  tram_hoop: {
    ...NEAR,
    loud: -23,
    dur: 0.9,
    n: 5,
    make(p) {
      const v = p.rand(0.92, 1.08);
      for (const [t, g] of [
        [0, 1],
        [0.078, 0.8],
        [0.34, 0.85],
        [0.418, 0.65],
      ]) {
        // prettier-ignore
        clunk(p, { at: t * v, f: 98 * p.rand(0.97, 1.03), g: 0.8 * g, d: 0.09, bright: 0.5 });
        p.hit(494, 'bar', { at: t * v, d: 0.12, soft: 0.0006, g: 0.3 * g });
      }
      whoosh(p, { at: 0.02, dur: 0.5, low: 190, high: 760, g: 0.7 });
      p.rattle(bounces(7, 0.06, 0.86, 0.05), [[1760 * v, 1, 0.022], [3900 * v, 0.5, 0.01]], { g: 0.14, wander: 0.5 }); // prettier-ignore
    },
  },
  /** Two leaves that breathe out, roll, and meet in the middle on rubber. */
  tram_doors: {
    ...NEAR,
    loud: -18,
    dur: 1.5,
    n: 2,
    pr: 6,
    make(p) {
      puff(p, { a: 0.02, hold: 0.06, d: 0.3, bp: [1500, 420], g: 1 });
      pipe(p, 220, { type: 'stopped', a: 0.03, hold: 0.16, d: 0.4, g: 0.3, chiff: 0.7 });
      p.noise({ color: 'pink', at: 0.16, a: 0.12, hold: 0.5, d: 0.2, bp: [280, 520], q: 0.9, g: 1.2 });
      for (let i = 0; i < 7; i++)
        clack(p, { at: 0.2 + i * 0.1 + p.rand(0, 0.012), f: 990 + p.rand(-60, 60), set: 'bar', d: 0.03, g: 0.12, tick: 0.2 });
      p.thump(110, { at: 0.98, d: 0.12, g: 0.7 });
      p.noise({ color: 'cloth', at: 0.98, a: 0.004, d: 0.09, bp: 760, q: 0.6, g: 1.2 });
      clack(p, { at: 1.06, f: 1318, set: 'bar', d: 0.07, g: 0.4 });
      puff(p, { at: 1.1, a: 0.02, d: 0.2, bp: [2400, 1500], g: 0.24 });
    },
  },
  /** Leather straps, all leaning together. */
  strap: {
    ...NEAR,
    loud: -30,
    dur: 0.7,
    n: 5,
    pr: 3,
    range: 16,
    make(p) {
      p.squeak({
        dur: p.rand(0.3, 0.5),
        rate: [p.rand(18, 26), p.rand(30, 42)],
        rough: 0.5,
        modes: [
          [430, 1, 0.018],
          [930, 0.6, 0.01],
          [1720, 0.3, 0.005],
        ],
        g: 0.4,
      });
      p.hit(1318, 'bar', { at: 0.1, d: 0.12, soft: 0.0006, g: 0.05 });
      rustle(p, { at: 0.08, dur: 0.24, bp: 700, g: 0.3 });
    },
  },
  /** Somebody else's tram, a long way off along the tine: it comes, it is two notes over a joint, it goes. */
  tram_far: {
    ...HALL,
    loud: -30,
    dur: 11,
    ch: 2,
    n: 2,
    pr: 3,
    max: 1,
    walls: 0,
    rate: 22050,
    make(p, i) {
      const from = i ? 0.8 : -0.8;
      const lid = p.filter('lowpass', [240, 1100, 280], 0.6, p.out, { sec: 10.6 });
      lid.connect(p.tail({ t: 3, lp: 900, hp: 90, pre: 0.08, g: 0.6, stereo: true }));
      const w = p.shape([[0, 0], [3, 0.3], [5.2, 1], [7.4, 0.34], [10.8, 0]], lid); // prettier-ignore
      const pan = p.pan(from, w);
      pan.pan.setValueAtTime(from, 0);
      pan.pan.linearRampToValueAtTime(-from, 10.6);
      for (const [f, g] of [
        [55, 0.4],
        [110, 0.5],
        [165, 0.3],
        [220, 0.26],
        [440, 0.1],
      ])
        // prettier-ignore
        p.tone([f * 1.012, f * 1.012, f * 0.988, f * 0.988], { type: 'reed', a: 0.01, hold: 10.8, d: 0.1, glide: 10, g: g * 0.5, trem: [5.5, 0.2], to: pan });
      p.noise({ color: 'pink', a: 0.01, hold: 10.8, d: 0.1, bp: [300, 700, 300], glide: 10.6, q: 0.7, g: 0.6, to: pan });
      for (const t of [4.7, 4.78, 5.12, 5.2]) clunk(p, { at: t, f: 104, g: 0.7, d: 0.1, bright: 0.3, to: pan });
      // the rail goes on singing after it
      for (const f of [880, 1318.5]) p.tone(f, { type: 'stopped', at: 2, a: 2.6, hold: 2, d: 3.6, g: 0.03, vib: [5, 6], to: p.pan(-from * 0.5) });
    },
  },

  // ---- things on chains, cables and hinges --------------------------------------------------------------------------------------
  /** The hoist stopping dead, with a ton of shells on it. */
  chain_jam: {
    ...HALL,
    loud: -13,
    dur: 2.4,
    n: 2,
    pr: 8,
    make(p) {
      clunk(p, { f: 73, g: 1.1, d: 0.3, bright: 0.9 });
      clack(p, { at: 0.004, f: 392, set: 'plate', d: 0.4, g: 0.9, tick: 0.8 });
      p.rattle(bounces(18, 0.058, 0.92, 0.03), LINK, { g: 0.5, wander: 0.4 });
      p.rattle(bounces(10, 0.13, 0.86, 0.06), [[196, 1, 0.12], [430, 0.6, 0.07]], { g: 0.34, wander: 0.3 }); // prettier-ignore
      // the motor leaning on it, and giving up
      const s = p.shape([[0, 0.3], [0.3, 1], [1.2, 0.8], [2.3, 0]], p.filter('lowpass', [1400, 500], 0.8, p.out, { sec: 2.2 })); // prettier-ignore
      for (const [f, g] of [
        [110, 0.4],
        [164.81, 0.24],
        [220, 0.2],
      ])
        p.tone([f, f * 0.93, f * 0.6], { type: 'bassoon', a: 0.05, hold: 1.7, d: 0.6, glide: 2.2, trem: [19, 0.6], g, to: s });
      p.squeak({
        at: 0.3,
        dur: 1.3,
        rate: [34, 13],
        rough: 0.5,
        modes: [
          [210, 1, 0.05],
          [540, 0.6, 0.025],
          [1300, 0.3, 0.01],
        ],
        g: 0.2,
      });
    },
  },
  /** And letting go: the slack goes through all at once, the load is taken up, and it is a hoist again. */
  chain_free: {
    ...HALL,
    loud: -13,
    dur: 3.4,
    n: 1,
    pr: 8,
    make(p) {
      clack(p, { f: 587, set: 'bar', d: 0.3, g: 0.9, tick: 0.8 });
      clunk(p, { at: 0.01, f: 110, g: 0.7, d: 0.16, bright: 0.8 });
      const run = Array.from({ length: 30 }, (_, i) => [0.16 + 1.05 * Math.pow(i / 29, 0.62), 0.5 + i / 58]);
      p.rattle(run, LINK, { g: 0.44, wander: 0.4 });
      clunk(p, { at: 1.27, f: 69, g: 1.1, d: 0.34, bright: 0.8 });
      p.hit(196, 'plate', { at: 1.27, d: 0.6, soft: 0.0005, g: 0.4 });
      p.rattle(clicks(7, 0.27, 1.6, 0.8), LINK, { g: 0.4, wander: 0.3 });
      const s = p.shape([[0, 0], [0.5, 0], [1.5, 0.7], [2.3, 0.6], [3.3, 0]], p.filter('lowpass', 1500, 0.7)); // prettier-ignore
      for (const [f, g] of [
        [110, 0.4],
        [220, 0.26],
        [329.63, 0.12],
      ])
        p.tone([f * 0.42, f * 0.9, f, f], { type: 'bassoon', at: 0.5, a: 0.1, hold: 2.3, d: 0.4, glide: 2.4, g, to: s });
    },
  },
  /** A folding iron gate, drawn across. */
  gate_iron: {
    ...NEAR,
    loud: -18,
    dur: 1.3,
    n: 3,
    pr: 6,
    make(p) {
      const times = Array.from({ length: 22 }, (_, i) => [
        0.02 + 0.8 * Math.pow(i / 21, 0.85) + p.rand(0, 0.014),
        0.4 + 0.6 * Math.sin((Math.PI * i) / 21),
      ]);
      p.rattle(times, [[1175, 1, 0.03], [2480, 0.7, 0.016], [587, 0.6, 0.04], [4100, 0.3, 0.008]], { g: 0.4, wander: 0.5 }); // prettier-ignore
      p.squeak({ at: 0.06, dur: 0.66, rate: [70, 130], rough: 0.4, modes: [[880, 1, 0.012], [2100, 0.5, 0.007]], g: 0.1 }); // prettier-ignore
      clunk(p, { at: 0.88, f: 147, g: 0.9, d: 0.14, bright: 0.8 });
      clack(p, { at: 0.884, f: 659, set: 'bar', d: 0.3, g: 0.7, tick: 0.7 });
      p.rattle(bounces(5, 0.06, 0.7, 0.93), [[1175, 1, 0.03], [2480, 0.6, 0.014]], { g: 0.24, wander: 0.4 }); // prettier-ignore
    },
  },
  /** A cable over its rollers, all the way up the outside of the tine. */
  cable_run: {
    ...HALL,
    loud: -23,
    dur: 4,
    loop: true,
    lap: 0.4,
    pr: 5,
    make(p) {
      const n = p.len;
      p.rattle(
        clicks(Math.floor(n * 6), 1 / 6, 0.02),
        [
          [330, 1, 0.05],
          [740, 0.6, 0.025],
          [1710, 0.3, 0.01],
        ],
        { g: 1, wander: 0.45 },
      );
      p.noise({ color: 'pink', a: 0.001, hold: n, d: 0.1, bp: 950, q: 1.1, g: 0.3 });
      p.noise({ color: 'brown', a: 0.001, hold: n, d: 0.1, lp: 240, g: 0.2 });
      for (const [f, g] of [
        [110, 0.4],
        [164.81, 0.22],
        [220, 0.3],
        [440, 0.12],
      ])
        p.tone(f, { type: 'bassoon', a: 0.001, hold: n, d: 0.1, g, trem: [6, 0.3] });
    },
  },
  /** A foot gong under the floor of a car: twice, because once is an accident. */
  gong: {
    ...HALL,
    loud: -15,
    dur: 3.2,
    n: 1,
    vary: 0,
    make(p) {
      for (const [at, g] of [
        [0, 1],
        [0.27, 0.8],
      ]) {
        // prettier-ignore
        p.hit(293.66, 'bell', { at, d: 2.2, soft: 0.0005, g: 0.55 * g, jitter: 0.1 });
        p.hit(587.33, 'plate', { at, d: 0.9, soft: 0.0004, g: 0.2 * g });
        clunk(p, { at, f: 123, g: 0.4 * g, d: 0.07, bright: 0.6 });
      }
    },
  },
  /** Very large, and right over your head. Nobody up here has ever remarked on it. */
  bell_great: {
    ...HALL,
    loud: -10,
    dur: 7,
    n: 1,
    pr: 8,
    max: 2,
    vary: 0,
    ref: 6,
    range: 70,
    duck: 0.4,
    make(p) {
      p.hit(164.81, 'bell', { d: 5.4, soft: 0.0009, g: 0.7, jitter: 0.05 });
      p.hit(329.63, 'bell', { d: 3.2, soft: 0.0006, g: 0.34, jitter: 0.05 });
      p.hit(82.41, [[1, 1, 5.5, 0.6]], { g: 0.4 }); // prettier-ignore
      p.thump(82, { d: 0.4, g: 0.5 });
      p.hit(988, 'plate', { d: 0.3, soft: 0.0002, g: 0.3 });
      p.noise({ color: 'pink', a: 0.0006, d: 0.05, bp: 2100, q: 0.6, g: 0.7 });
    },
  },
  /** The case the chorus lives in: two catches, a long hinge, velvet, and every reed in it stirring in the draught. */
  case_door: {
    ...NEAR,
    loud: -19,
    dur: 2.2,
    n: 1,
    pr: 7,
    make(p) {
      for (const [at, f] of [
        [0, 1318],
        [0.13, 1175],
      ]) {
        // prettier-ignore
        clack(p, { at, f, set: 'bar', d: 0.12, g: 0.9, tick: 0.7 });
        clunk(p, { at, f: 220, g: 0.4, d: 0.06, bright: 0.7 });
      }
      p.squeak({
        at: 0.3,
        dur: 0.9,
        rate: [19, 33],
        rough: 0.4,
        modes: [
          [510, 1, 0.02],
          [1190, 0.6, 0.012],
          [2350, 0.25, 0.006],
        ],
        g: 0.2,
      });
      puff(p, { at: 0.3, a: 0.16, d: 0.6, bp: [700, 300], g: 0.7 });
      for (const [f, at, side] of [
        [220, 0.5, 1],
        [329.63, 0.62, 1],
        [440, 0.7, 1],
        [659.26, 0.8, 0.6],
      ])
        // prettier-ignore
        p.tone([f * 0.98, f, f * 0.985], { type: 'free', at, a: 0.2, hold: 0.24, d: 1, glide: 1.4, g: 0.08 * side });
    },
  },
  /** A cable as thick as a tree going over your head, loose, at the end of everything it has been holding up. */
  cable_whip: {
    ...HALL,
    loud: -12,
    dur: 2.4,
    ch: 2,
    n: 1,
    pr: 10,
    walls: 0,
    duck: 0.5,
    make(p) {
      const pan = p.pan(0.9);
      pan.pan.setValueAtTime(0.9, 0);
      pan.pan.linearRampToValueAtTime(-0.9, 1.7);
      whoosh(p, { dur: 1.7, low: 95, high: 700, q: 0.9, g: 2.4, to: pan });
      whoosh(p, { at: 0.25, dur: 1.2, low: 300, high: 2400, q: 1.2, g: 0.8, to: pan });
      const s = p.shape([[0, 0], [0.7, 1], [0.95, 0.7], [1.9, 0]], pan); // prettier-ignore
      for (const [f, g] of [
        [110, 0.5],
        [220, 0.36],
        [329.63, 0.2],
        [440, 0.14],
      ])
        p.tone([f * 1.6, f * 1.5, f * 0.7, f * 0.5], { type: 'bowed', a: 0.05, hold: 1.7, d: 0.2, glide: 1.8, trem: [17, 0.5], g, to: s });
      // the end of it
      p.noise({ at: 0.86, a: 0.0004, d: 0.05, hp: 700, g: 1, to: pan });
      p.string(196, { at: 0.86, d: 0.9, bright: 0.95, stiff: 0.84, pick: 0.1, g: 0.6, to: pan });
    },
  },
  /** Forty steel slats turning together on one motor. It takes two and a half seconds, and what shuts it is somebody else's noise. */
  louvre_motor: {
    ...HALL,
    loud: -18,
    dur: 2.9,
    n: 2,
    ref: 12,
    range: 130,
    make(p) {
      const s = p.shape([[0, 0], [0.3, 0.8], [2.2, 1], [2.6, 0.5], [2.85, 0]]); // prettier-ignore
      const lid = p.filter('lowpass', [600, 1700, 1100], 0.8, s, { sec: 2.6 });
      for (const [f, g] of [
        [110, 0.42],
        [164.81, 0.2],
        [220, 0.26],
        [440, 0.1],
      ])
        p.tone([f * 0.7, f, f, f * 0.86], { type: 'bassoon', a: 0.05, hold: 2.6, d: 0.2, glide: 2.7, g, trem: [27, 0.24], to: lid });
      p.rattle(clicks(17, 0.146, 0.12, 0.7), [[370, 1, 0.07], [820, 0.7, 0.04], [1900, 0.4, 0.016]], { g: 0.34, wander: 0.4 }); // prettier-ignore
      p.noise({ color: 'pink', a: 0.3, hold: 2, d: 0.5, bp: [400, 1100], q: 0.7, g: 0.5, to: s });
    },
  },

  // ---- wind, and what holds it ----------------------------------------------------------------------------------------------------
  /** The great lung drawing breath: leather flaps, two hundred ribs, and all the air in the room going the same way. */
  lung_in: {
    ...HALL,
    loud: -17,
    dur: 4.6,
    n: 1,
    ref: 10,
    make(p) {
      flaps(p, 0, 0.8);
      const s = p.shape([[0, 0], [0.9, 0.7], [2.8, 1], [4.1, 0.3], [4.55, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 4.5, d: 0.05, bp: [190, 480, 760, 560], q: 0.9, g: 0.9, to: s });
      p.noise({ color: 'brown', a: 0.01, hold: 4.5, d: 0.05, lp: 260, g: 0.36, to: s });
      // a chest that size has a note of its own, and it climbs as the chest fills
      for (const [k, g] of [
        [1, 0.5],
        [2, 0.42],
        [3, 0.2],
        [5, 0.1],
      ])
        p.tone([73.4 * k, 82.4 * k, 98 * k], { type: 'hollow', a: 0.4, hold: 3.4, d: 0.7, glide: 4, g, vib: [3.1, 14], to: s });
      for (const [at, dur, a, b] of [
        [0.6, 0.9, 11, 19],
        [1.7, 0.8, 16, 25],
        [2.6, 1.1, 21, 34],
      ])
        p.squeak({ at, dur, rate: [a, b], rough: 0.5, modes: TIMBER, g: 1.1 });
      p.squeak({
        at: 2.9,
        dur: 1.2,
        rate: [26, 44],
        rough: 0.4,
        modes: [
          [390, 1, 0.02],
          [860, 0.6, 0.012],
          [1500, 0.3, 0.006],
        ],
        g: 0.5,
      });
    },
  },
  /** And letting it go, through every pipe that happens to be open. */
  lung_out: {
    ...HALL,
    loud: -14,
    dur: 4.8,
    n: 1,
    ref: 10,
    make(p) {
      flaps(p, 0, 1);
      const s = p.shape([[0, 0], [0.35, 1], [2, 0.8], [3.8, 0.24], [4.7, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 4.6, d: 0.05, bp: [1100, 620, 260], q: 0.8, g: 1, to: s });
      p.noise({ color: 'brown', a: 0.01, hold: 4.6, d: 0.05, lp: 300, g: 0.4, to: s });
      for (const [f, g] of [
        [55, 0.4],
        [110, 0.6],
        [164.81, 0.4],
        [220, 0.36],
        [440, 0.3],
        [660, 0.12],
      ])
        p.tone([f * 0.97, f, f, f * 0.94], { type: 'stopped', a: 0.5, hold: 2.6, d: 1.4, glide: 4.4, g, to: s });
      const paper = p.gain(0.5, p.shape([[0, 0], [0.5, 0.5], [2.2, 0.3], [3.4, 0]])); // prettier-ignore
      p.lfo(paper.gain, 13, 0.4);
      p.noise({ color: 'cloth', a: 0.01, hold: 3.4, d: 0.05, bp: 2300, q: 0.6, g: 0.9, to: paper });
      p.squeak({ at: 2.4, dur: 1.4, rate: [20, 9], rough: 0.5, modes: TIMBER, g: 1 });
      p.thump(49, { at: 4, d: 0.4, g: 0.6 });
      p.hit(147, 'wood', { at: 4, d: 0.3, soft: 0.0008, g: 0.4 });
    },
  },
  /** The horn at the end of the Choir drawing breath. Four seconds, and it holds it. You have four seconds. */
  horn_draw: {
    ...HALL,
    loud: -15,
    dur: 4.2,
    n: 1,
    pr: 9,
    ref: 14,
    range: 120,
    vary: 0,
    make(p) {
      const s = p.shape([[0, 0], [1.4, 0.3], [3.4, 0.9], [3.94, 1.2], [4.02, 0]]); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 4.1, d: 0.05, bp: [240, 420, 1300], glide: 4, q: 0.7, g: 0.9, to: s });
      // the brass is listening to it
      for (const [f, g] of [
        [110, 2.6],
        [220, 2.6],
        [329.63, 2],
        [440, 1.8],
        [659.26, 1.2],
        [880, 0.9],
      ])
        p.noise({ color: 'pink', a: 0.01, hold: 4.1, d: 0.05, bp: f, q: 46, g: g * 1.8, to: s });
      p.tone([55, 55, 110], { type: 'bowed', a: 0.5, hold: 3.4, d: 0.1, glide: 4, g: 0.24, to: p.filter('lowpass', [160, 900], 0.8, s, { sec: 4 }) });
      p.rattle(
        clicks(26, 0.15, 0.1, 0.2).map(([t, g]) => [t + p.rand(0, 0.05), 1.2 - g]),
        [
          [1480, 1, 0.02],
          [2760, 0.5, 0.01],
        ],
        { g: 0.07, wander: 0.6 },
      );
    },
  },
  /** The same lung from up here on the bridge, through eleven decks. You feel it in the rail before you hear it. */
  lung_far: {
    ...HALL,
    loud: -29,
    dur: 4.7,
    n: 2,
    pr: 4,
    walls: 0,
    rate: 22050,
    make(p) {
      const s = p.shape([[0, 0], [1.7, 1], [2.9, 0.8], [4.6, 0]], p.filter('lowpass', 620, 0.6)); // prettier-ignore
      p.noise({ color: 'pink', a: 0.01, hold: 4.6, d: 0.05, bp: [170, 330, 190], q: 0.9, g: 0.7, to: s });
      p.noise({ color: 'brown', a: 0.01, hold: 4.6, d: 0.05, lp: 200, g: 0.25, to: s });
      for (const [f, g] of [
        [82.41, 0.4],
        [164.81, 0.4],
        [246.94, 0.2],
        [329.63, 0.24],
        [493.88, 0.1],
      ])
        p.tone([f * 0.99, f, f * 0.98], { type: 'stopped', a: 0.8, hold: 2.4, d: 1.3, glide: 4, g, to: s });
      p.squeak({ at: 1.4, dur: 1.6, rate: [9, 14], rough: 0.5, modes: TIMBER, g: 0.5, to: s });
    },
  },
  /** The ship leaning: timber, and what is behind the timber. */
  hull_lean: {
    ...HALL,
    loud: -20,
    dur: 3.4,
    n: 5,
    pr: 5,
    ref: 9,
    walls: 0,
    make(p) {
      const up = p.rng() < 0.5;
      const a = p.rand(9, 13);
      const b = p.rand(17, 26);
      const all = p.gain(1);
      all.connect(p.tail({ t: 1.2, lp: 1200, hp: 70, g: 0.34 }));
      p.squeak({
        dur: p.rand(1.8, 2.6),
        rate: up ? [a, b] : [b, a],
        rough: 0.45,
        swell: 0.35,
        modes: [
          [149, 0.7, 0.13],
          [311, 1, 0.07],
          [640, 0.7, 0.035],
          [1240, 0.35, 0.016],
        ],
        g: 0.9,
        to: all,
      });
      p.squeak({
        at: p.rand(0.5, 1.1),
        dur: p.rand(0.8, 1.6),
        rate: up ? [b * 1.7, a * 2] : [a * 2, b * 1.8],
        rough: 0.5,
        modes: [
          [262, 1, 0.05],
          [560, 0.7, 0.03],
          [1130, 0.4, 0.014],
        ],
        g: 0.9,
        to: all,
      });
      // plates behind it, a long way down
      const s = p.shape([[0, 0], [1.2, 0.5], [2.2, 0.3], [3.2, 0]], p.filter('lowpass', 420, 0.8, all)); // prettier-ignore
      p.tone(up ? [55, 58.3, 57] : [58.3, 55, 51.9], { type: 'bowed', a: 0.1, hold: 2.8, d: 0.4, glide: 3, g: 0.3, vib: [1.7, 20], to: s });
      for (let i = 0; i < 3; i++) p.hit(p.rand(180, 420), 'wood', { at: p.rand(0.3, 2.6), d: 0.12, soft: 0.0004, g: p.rand(0.2, 0.6), to: all });
    },
  },

  // ---- outside --------------------------------------------------------------------------------------------------------------------
  /** One lap of the warning lamps along the hull, passing you. */
  lamp_run: {
    ...HALL,
    loud: -25,
    dur: 2.6,
    ch: 2,
    n: 2,
    max: 1,
    walls: 0,
    make(p) {
      for (let i = 0; i < 15; i++) {
        const x = (i - 7) / 7;
        const at = 0.02 + i * 0.165;
        const g = 1 / (1 + 7 * x * x);
        const to = p.filter('lowpass', 900 + 5200 * g, 0.7, p.pan(x * 0.9));
        clack(p, { at, f: 1175, set: 'bar', d: 0.06, g: 0.8 * g, tick: 0.5, to });
        p.tone(880, { type: 'stopped', at: at + 0.006, a: 0.004, hold: 0.03, d: 0.1, g: 0.3 * g, to });
        p.hit(294, 'drum', { at, d: 0.05, soft: 0.001, g: 0.3 * g, to });
      }
    },
  },
  /** The warm-up tone going over, from inside a lee: the roar is somebody else's, and the niche hums like the neck of a bottle. */
  pulse_lee: {
    ...HALL,
    loud: -13,
    dur: 6.4,
    ch: 2,
    n: 1,
    pr: 10,
    max: 1,
    walls: 0,
    vary: 0,
    rate: 32000,
    duck: 0.4,
    make(p) {
      const swell = p.shape([[0, 0], [0.7, 0.12], [1.35, 0.5], [1.6, 1], [2.1, 0.8], [3.2, 0.26], [6.2, 0]]); // prettier-ignore
      const lid = p.filter('lowpass', [260, 620, 520, 240], 0.7, swell, { sec: 5 });
      for (const side of [-1, 1]) {
        const to = p.pan(side * 0.5, lid);
        p.noise({ color: 'pink', a: 0.01, hold: 6, d: 0.2, bp: [200, 520, 380, 180], glide: 4.6 + side * 0.3, q: 0.9, g: 1.1, to });
        for (const f of [110, 165, 220, 330])
          p.tone([f * 1.12, f * 1.1, f * 0.94, f * 0.92], { type: 'reed', a: 0.01, hold: 6, d: 0.2, glide: 4.4 + side * 0.2, g: 0.16, to });
      }
      // air going past the mouth of the niche, and finding its note
      const neck = p.shape([[0, 0], [1.1, 0.1], [1.7, 1], [2.6, 0.8], [3.9, 0.2], [5.2, 0]]); // prettier-ignore
      p.tone([208, 220, 220, 214], { type: 'hollow', at: 0.6, a: 0.3, hold: 4, d: 0.8, glide: 4.4, g: 0.6, vib: [6.5, 16], to: neck });
      p.tone([655, 662, 658], { type: 'hollow', at: 1.2, a: 0.4, hold: 2.4, d: 1, glide: 3, g: 0.12, vib: [7, 20], to: neck });
      p.noise({ color: 'pink', a: 0.01, hold: 5.4, d: 0.4, bp: 220, q: 14, g: 2.6, to: neck });
      // the plate at your back, and what it shakes down on you
      p.rattle(
        clicks(34, 0.062, 0.2, 1).map(([t, g]) => [t + 1.25, g * Math.exp(-Math.pow((t - 0.8) / 0.8, 2))]),
        [
          [196, 1, 0.05],
          [587, 0.7, 0.03],
          [1480, 0.5, 0.012],
        ],
        { g: 0.5, wander: 0.4 },
      );
      p.grains({ at: 1.6, dur: 2.4, n: 90, f: [1200, 5200], d: [0.003, 0.012], g: 0.2, dirt: 0.7, when: (u) => u * u });
    },
  },
  /** A seventh of a turn on a thread that somebody did up in a hurry. */
  mine_unscrew: {
    ...NEAR,
    loud: -20,
    dur: 0.5,
    n: 7,
    pr: 8,
    make(p, i) {
      const r = 1 + i * 0.05;
      p.squeak({
        dur: 0.24,
        rate: [62 * r, 104 * r],
        rough: 0.3,
        modes: [
          [523, 1, 0.018],
          [1240, 0.8, 0.01],
          [2700, 0.4, 0.005],
        ],
        g: 0.9,
      });
      p.noise({ color: 'pink', a: 0.03, hold: 0.14, d: 0.07, bp: [700, 1200], q: 1.4, g: 0.16 });
      clunk(p, { at: 0.245, f: 196 * r, g: 0.6, d: 0.07, bright: 0.7 });
      clack(p, { at: 0.247, f: 880 * r, set: 'bar', d: 0.1, g: 0.6, tick: 0.6 });
    },
    take: 'cycle',
  },

  // ---- small and warm --------------------------------------------------------------------------------------------------------------
  /** An iron stove minding its own business. */
  stove: {
    ...NEAR,
    loud: -31,
    dur: 2.4,
    n: 4,
    pr: 2,
    range: 14,
    make(p) {
      const draw = p.gain(0.6);
      p.lfo(draw.gain, p.rand(7, 11), 0.36);
      p.noise({ color: 'brown', a: 0.5, hold: 0.7, d: 1.1, bp: [150, 260], q: 0.6, g: 0.8, to: draw });
      for (let i = 0; i < 3; i++) p.hit(p.rand(900, 1900), 'bar', { at: p.rand(0.1, 1.9), d: 0.07, soft: 0.0004, g: p.rand(0.3, 0.8) });
      p.grains({ at: p.rand(0.4, 1.2), dur: 0.5, n: 16, f: [500, 3200], d: [0.004, 0.02], g: 0.4, dirt: 0.6 });
    },
  },
  /** The kettle in the string hall: an A, because everything is. */
  kettle_sing: kettle(1760),
  /** The kettle in Battery Six: an E, slightly sharp. Nobody there can hear it. */
  kettle_e: kettle(1318.5 * Math.pow(2, 22 / 1200)),
  /** A kettle in somebody's kitchen on the other side. It comes up to a C, and is taken off, and a cup is put down. */
  kettle_c: {
    ...NEAR,
    loud: -22,
    dur: 9,
    n: 1,
    pr: 10,
    max: 1,
    vary: 0,
    walls: 0,
    rate: 32000,
    make(p) {
      const room = p.gain(1);
      room.connect(p.tail({ t: 0.5, lp: 3600, hp: 200, g: 0.4 }));
      p.grains({ dur: 6.6, n: 420, f: [260, 1500], d: [0.01, 0.05], g: 0.3, dirt: 0.25, when: (u) => Math.pow(u, 0.7), to: room });
      const s = p.shape([[0, 0], [1.4, 0.02], [3.2, 0.5], [4.2, 1], [6.6, 1], [6.9, 0.3], [7.2, 0]], room); // prettier-ignore
      const c = 1046.5;
      p.tone([c * 0.86, c * 0.94, c * 0.99, c, c, c, c * 0.8], {
        type: 'whistle',
        at: 1.2,
        a: 0.1,
        hold: 5.8,
        d: 0.2,
        glide: 6,
        g: 0.4,
        vib: [6, 12],
        to: s,
      });
      p.tone([c * 1.32, c * 1.42, c * 1.49, c * 1.498, c * 1.498, c * 1.498, c * 1.2], {
        type: 'whistle',
        at: 1.2,
        a: 0.1,
        hold: 5.8,
        d: 0.2,
        glide: 6,
        g: 0.07,
        vib: [5, 16],
        to: s,
      });
      p.noise({ at: 0.4, a: 2, hold: 4, d: 0.8, bp: 3300, q: 0.7, g: 0.1, to: s });
      // off the ring, on to the iron, and a cup
      clunk(p, { at: 7.15, f: 156, g: 0.5, d: 0.1, bright: 0.6, to: room });
      p.hit(523, 'tin', { at: 7.15, d: 0.16, g: 0.2, to: room });
      p.hit(2093, 'glass', { at: 8.05, d: 0.26, soft: 0.0002, g: 0.2, to: room });
      p.hit(1760, 'glass', { at: 8.17, d: 0.2, soft: 0.0003, g: 0.12, to: room });
    },
  },
  /** An armful of cloth, with or without somebody in it. */
  cloth: {
    ...NEAR,
    loud: -25,
    dur: 0.8,
    n: 4,
    range: 14,
    make(p) {
      rustle(p, { dur: p.rand(0.3, 0.42), bp: p.rand(900, 1300), g: 1.2 });
      rustle(p, { at: p.rand(0.2, 0.3), dur: 0.3, bp: 560, g: 1 });
      p.noise({ color: 'pink', at: 0.06, a: 0.08, d: 0.3, bp: [300, 480], q: 0.8, g: 0.5 });
      p.thump(110, { at: 0.36, d: 0.1, g: 0.26 });
    },
  },
  /** Knuckles on a cell door with foam on the other side of it. Three, and polite. */
  knock: {
    ...NEAR,
    loud: -18,
    dur: 0.9,
    n: 3,
    pr: 8,
    range: 24,
    make(p) {
      [0, p.rand(0.17, 0.2), p.rand(0.35, 0.4)].forEach((at, i) => {
        const g = [0.8, 1, 0.9][i];
        p.hit(294, 'wood', { at, d: 0.16, soft: 0.0005, g: 0.7 * g });
        p.hit(147, 'drum', { at, d: 0.13, soft: 0.0012, g: 0.6 * g });
        p.noise({ color: 'pink', at, a: 0.0008, d: 0.014, bp: 1900, q: 0.7, g: 0.8 * g });
        p.hit(880, 'bar', { at, d: 0.08, soft: 0.0008, g: 0.14 * g });
      });
    },
  },
};

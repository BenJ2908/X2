// The strike desk, and what happens when it is used: small close things for two hands, and the largest sounds in the game.
// The long ones are cut to the pictures in modes/strike/show.js. If a second is moved there, move it here too.
import { clack, clunk, puff, whoosh, rustle, bounces } from './parts.js';

const HAND = { pr: 8, ref: 2.5, range: 14, max: 3 };
const BIG = { pr: 10, ch: 2, n: 1, vary: 0, max: 1, walls: 0 };
const SIDES = [-1, 1];

/** Felt on brass: the weight, the cloth giving, and what the metal would have said if it had been allowed to. */
function felt(p, { at = 0, f = 55, g = 1, to }) {
  p.thump(f, { at, d: 1.3, g, from: 3, drop: 0.08, to });
  p.noise({ color: 'pink', at, a: 0.004, d: 0.32, lp: [1900, 280], g: g * 1.1, to });
  p.noise({ color: 'cloth', at, a: 0.005, d: 0.17, bp: 640, q: 0.6, g: g * 1.5, to });
  p.hit(
    f * 4,
    [
      [1, 1, 0.55],
      [1.58, 0.7, 0.36],
      [2.41, 0.6, 0.24],
      [3.16, 0.44, 0.15],
      [5.28, 0.3, 0.08],
    ],
    { at, soft: 0.0011, g: g * 0.42, to },
  );
}
/** Hold a parameter at v, then take it to `end` between two times. */
function rundown(param, v, at, sec, end) {
  param.setValueAtTime(v, 0);
  param.setValueAtTime(v, at);
  param.exponentialRampToValueAtTime(end, at + sec);
}

/**
 * The Note: two felt hammers, sixty kilometres of steel, one long A. The resonators in the Choir join rank by rank from the bottom
 * up, and leave from the top down as the wave goes. The third of the chord has been left out of it.
 * o: power (how hard), join [first, last], high [from, to], gone (when one clear tone is all there is), end. Seconds.
 */
function theNote(p, { power, join, high, gone, end }) {
  const all = p.gain(1);
  all.connect(p.tail({ t: 6, lp: 1700, hp: 70, pre: 0.03, g: 0.4, stereo: true }));
  const warm = p.drive(1.4, all);
  for (const [at, side] of [
    [0, -0.6],
    [0.06, 0.6],
  ]) {
    // prettier-ignore
    const to = p.pan(side, all);
    felt(p, { at, g: 2.6 * power, to });
    p.hit(110, 'fork', { at, d: 8, soft: 0.0012, g: 0.6 * power, to });
    p.hit(220 + side, 'fork', { at, d: 7, soft: 0.0012, g: 0.8 * power, to });
    p.hit(440, 'fork', { at, d: 5, soft: 0.0008, g: 0.36 * power, to });
    // what a small loudspeaker hears of it: the brass, not the sub
    p.hit(330, [[1, 1, 0.5], [1.51, 0.8, 0.34], [2.66, 0.6, 0.2], [4.1, 0.35, 0.1]], { at, soft: 0.0016, g: 0.9 * power, to }); // prettier-ignore
  }
  p.thump(27.5, { d: 3.2, g: 1.3 * power, from: 4, drop: 0.2, to: all });
  // the tines: very nearly the same note, so the whole sky leans slowly from side to side
  const tine = [[0, 0], [0.5, 0.16], [high[0] * 0.5, 0.55], [high[0], 1], [high[1], 0.92], [gone, 0.5], [end - 0.2, 0]]; // prettier-ignore
  for (const [f, g] of [
    [55, 0.3],
    [110, 0.42],
    [220, 0.42],
    [440, 0.27],
    [880, 0.08],
  ])
    // prettier-ignore
    for (const side of SIDES)
      p.tone(f + side * 0.11, { a: 0.05, hold: end - 0.4, d: 0.2, g: g * (side < 0 ? 1.1 : 0.62), to: p.shape(tine, p.pan(side * 0.75, all)) });
  const ranks = [
    [110, 0.24],
    [164.81, 0.26],
    [220, 0.26],
    [246.94, 0.12],
    [329.63, 0.23],
    [440, 0.2],
    [493.88, 0.1],
    [659.26, 0.14],
    [880, 0.11],
    [987.77, 0.06],
    [1318.5, 0.06],
    [1760, 0.04],
  ];
  const step = (join[1] - join[0]) / (ranks.length - 1);
  const leave = (gone - high[1]) / ranks.length;
  ranks.forEach(([f, g], i) => {
    const at = join[0] + step * i;
    const off = gone - leave * i;
    const line = [
      [0, 0],
      [at, 0],
      [at + 2.4, 0.7],
      [Math.max(at + 2.6, high[0]), 1],
      [Math.max(high[1], off - 2.5), 0.8],
      [off, 0],
    ];
    for (const side of SIDES) {
      const s = p.shape(line, p.pan(side * (0.25 + 0.6 * ((i * 0.37) % 1)), warm));
      const type = i % 3 === 1 ? 'reed' : i % 3 === 2 ? 'bowed' : 'vox';
      p.tone(f, { type, det: side * (3 + (i % 4) * 1.7), at, a: 0.02, hold: off - at, d: 0.3, g, vib: [4.4 + 0.2 * (i % 5), 7, 3], to: s });
    }
  });
  // nine thousand people, or something very like them, opening their mouths
  const from = high[0] - 4;
  const mouths = p.shape([[0, 0], [from, 0], [high[0], 0.9], [high[1], 0.7], [high[1] + 3, 0]], all); // prettier-ignore
  for (const side of SIDES) {
    const v = p.gain(1);
    v.disconnect();
    for (const [f, q, g] of [
      [[340, 760], 6, 1],
      [[760, 1180], 8, 0.7],
      [[2300, 2650], 9, 0.35],
    ])
      // prettier-ignore
      v.connect(p.filter('bandpass', f, q, p.gain(g, p.pan(side * 0.5, mouths)), { at: from, sec: 3.4 }));
    for (const f of [220, 329.63, 440, 659.26])
      for (const det of [-11, 2, 13])
        p.tone(f, { type: 'vox', det: det + side * 3, at: from, a: 0.8, hold: high[1] - from + 2, d: 1, g: 0.3, vib: [5 + p.rng(), 16], to: v });
  }
  // the air it pushes in front of it
  const air = p.shape([[0, 0], [high[0] * 0.4, 0.2], [high[1], 1], [high[1] + 3.5, 0]], all); // prettier-ignore
  p.noise({ color: 'pink', a: 0.01, hold: high[1] + 3.4, d: 0.1, bp: [240, 420, 900, 2600], q: 0.7, g: 0.1, to: air });
}

/** A very large thing breaking: the high edge of the crack runs ahead of the low, as it does across a frozen lake. */
function crack(p, { at, g = 1, run = 2.4, low = 41, to }) {
  p.noise({ at, a: 0.0005, d: 0.05, hp: 900, g: g * 0.8, to });
  for (const [f, k, d] of [
    [196, 1, 1.5],
    [123, 0.8, 1.9],
    [311, 0.5, 1.1],
  ])
    p.string(f, { at: at + p.rand(0, 0.03), d, bright: 0.95, stiff: 0.86, pick: 0.08, g: g * 0.6 * k, to });
  p.thump(low, { at: at + 0.1, d: 1.7, g: g * 0.9, from: 3.4, drop: 0.16, to });
  p.squeak({
    at: at + 0.04,
    dur: run,
    rate: [46, 7],
    rough: 0.7,
    swell: 0.02,
    modes: [
      [97, 1, 0.13],
      [214, 0.8, 0.09],
      [447, 0.5, 0.05],
      [1010, 0.34, 0.025],
      [2300, 0.2, 0.01],
    ],
    g: g * 0.36,
    to,
  });
  p.grains({ at, dur: run, n: 240, f: [260, 4600], d: [0.004, 0.05], g: g * 0.7, dirt: 0.5, when: (u) => u * u, size: (u) => 1 - 0.75 * u, to });
}
/** Dust coming down on wires, glass and roofs. */
function dust(p, { at, up, down, g, to }) {
  const s = p.shape([[0, 0], [at, 0], [at + up, g], [at + up + down * 0.4, g * 0.55], [at + up + down, 0]], to); // prettier-ignore
  for (const side of SIDES) {
    const e = p.pan(side * 0.8, s);
    p.noise({ color: 'pink', at, a: 0.01, hold: up + down, d: 0.1, bp: [2900, 1300], q: 0.5, g: 0.8, to: e });
    p.noise({ color: 'crackle', at, a: 0.01, hold: up + down, d: 0.1, hp: 1500, g: 1, rate: side > 0 ? 0.9 : 1.1, to: e });
  }
}

export default {
  // ---- for the hands --------------------------------------------------------------------------------------------------------
  /** A heavy pawl dropping over one tooth of a quadrant. Twelve of them bring the lever home. */
  pawl: {
    ...HAND,
    loud: -20,
    dur: 0.42,
    n: 6,
    make(p) {
      const f = p.rand(0.96, 1.05);
      clunk(p, { f: 148 * f, g: 0.8, d: 0.11, bright: 0.5 });
      clack(p, { at: 0.004, f: 740 * f, set: 'bar', d: 0.12, g: 0.75, tick: 0.6 });
      clack(p, { at: p.rand(0.04, 0.052), f: 1108 * f, set: 'bar', d: 0.07, g: 0.34, tick: 0.3 });
      p.hit(330, 'bell', { at: 0.004, d: 0.24, soft: 0.0012, g: 0.1 });
    },
  },
  /** Over the top: the weight takes it out of your hands, and there is one more tooth than you thought. */
  lever_over: {
    ...HAND,
    loud: -13,
    dur: 1.5,
    n: 1,
    duck: 0.4,
    make(p) {
      p.squeak({ dur: 0.16, rate: [34, 90], modes: [[310, 1, 0.03], [760, 0.6, 0.02], [1720, 0.3, 0.01]], g: 0.4 }); // prettier-ignore
      clunk(p, { at: 0.15, f: 82, g: 1.1, d: 0.34, bright: 0.8 });
      p.thump(55, { at: 0.152, d: 0.5, g: 0.8 });
      clack(p, { at: 0.156, f: 587, set: 'bar', d: 0.4, g: 1, tick: 0.8 });
      clunk(p, { at: 0.27, f: 123, g: 0.6, d: 0.16, bright: 0.5 });
      clack(p, { at: 0.33, f: 880, set: 'bar', d: 0.16, g: 0.5 });
      p.hit(220, 'bell', { at: 0.156, d: 1.1, soft: 0.0016, g: 0.24 });
      p.string(110, { at: 0.16, d: 1, bright: 0.5, stiff: 0.4, g: 0.24 });
    },
  },
  /** Brass coming to rest against leather. */
  lever_rest: {
    ...HAND,
    loud: -20,
    dur: 0.6,
    n: 2,
    make(p) {
      p.thump(92, { d: 0.16, g: 0.8 });
      p.noise({ color: 'cloth', a: 0.004, d: 0.09, bp: 780, q: 0.6, g: 1.4 });
      p.hit(330, 'bar', { d: 0.24, soft: 0.0016, g: 0.3 });
      clack(p, { at: 0.05, f: 1180, set: 'bar', d: 0.05, g: 0.24 });
      p.squeak({ at: 0.03, dur: 0.12, rate: [120, 70], modes: [[540, 1, 0.012], [1210, 0.5, 0.008]], g: 0.16 }); // prettier-ignore
    },
  },
  /** Steel with a load on it, thinking. Under the last half of the lever. */
  strain: {
    ...HAND,
    loud: -14,
    dur: 3,
    loop: true,
    lap: 0.4,
    make(p) {
      const n = p.len;
      p.squeak({
        dur: n,
        rate: [11, 12.5],
        rough: 0.7,
        swell: 0.001,
        modes: [
          [147, 1, 0.09],
          [330, 0.8, 0.05],
          [740, 0.5, 0.025],
          [1480, 0.3, 0.012],
        ],
        g: 0.6,
      });
      p.squeak({
        dur: n,
        rate: [27, 23],
        rough: 0.6,
        swell: 0.001,
        modes: [
          [494, 1, 0.03],
          [1175, 0.6, 0.016],
          [2350, 0.3, 0.008],
        ],
        g: 0.24,
      });
    },
  },
  /** A framed glass lid coming up off its baize: the hinge first, then the pane, noticing. */
  lid_lift: {
    ...HAND,
    loud: -25,
    dur: 1.1,
    n: 2,
    make(p) {
      puff(p, { a: 0.02, d: 0.12, bp: [700, 1500], g: 0.5 });
      p.squeak({
        at: 0.02,
        dur: 0.42,
        rate: [42, 78],
        rough: 0.4,
        modes: [
          [610, 1, 0.016],
          [1490, 0.6, 0.01],
          [2870, 0.3, 0.005],
        ],
        g: 0.24,
      });
      p.rattle(
        [
          [0.05, 0.6],
          [0.11, 0.4],
          [0.19, 0.8],
          [0.25, 0.3],
          [0.38, 0.4],
        ],
        [
          [1175, 1, 0.09],
          [2726, 0.5, 0.05],
          [4990, 0.3, 0.02],
        ],
        { g: 0.2, wander: 0.2 },
      );
      p.hit(587.33, 'glass', { at: 0.05, d: 0.8, soft: 0.0012, g: 0.2 });
    },
  },
  /** And down again: frame on felt, and the pane saying so. */
  lid_down: {
    ...HAND,
    loud: -21,
    dur: 1,
    n: 2,
    make(p) {
      p.thump(132, { d: 0.09, g: 0.6 });
      p.noise({ color: 'cloth', a: 0.003, d: 0.06, bp: 900, q: 0.6, g: 1.1 });
      p.hit(659.26, 'glass', { d: 0.5, soft: 0.0007, g: 0.34 });
      p.rattle(bounces(6, 0.055, 0.7), [[1319, 1, 0.05], [3060, 0.6, 0.03], [5600, 0.3, 0.012]], { g: 0.3, wander: 0.25 }); // prettier-ignore
      clack(p, { at: 0.075, f: 1760, set: 'bar', d: 0.06, g: 0.4 });
    },
  },
  /** A brass catch that nobody has opened in six years. It considers it. */
  catch_old: {
    ...HAND,
    loud: -18,
    dur: 1.1,
    n: 1,
    make(p) {
      p.squeak({
        dur: 0.1,
        rate: [60, 170],
        rough: 0.5,
        modes: [
          [830, 1, 0.014],
          [1960, 0.7, 0.009],
          [3300, 0.35, 0.005],
        ],
        g: 0.3,
      });
      p.noise({ at: 0.1, a: 0.0005, d: 0.02, hp: 1800, g: 0.7 });
      clack(p, { at: 0.102, f: 1480, set: 'bar', d: 0.16, g: 1, tick: 0.9 });
      clunk(p, { at: 0.106, f: 196, g: 0.6, d: 0.1, bright: 0.8 });
      p.string(370, { at: 0.106, d: 0.4, bright: 0.8, stiff: 0.62, g: 0.3 });
      // old lacquer, and air from six years ago
      p.grains({ at: 0.12, dur: 0.36, n: 26, f: [2300, 6500], d: [0.003, 0.014], g: 0.3, dirt: 0.6, when: (u) => u * u });
      puff(p, { at: 0.15, a: 0.05, d: 0.34, bp: [520, 240], q: 0.7, g: 0.5 });
      p.squeak({ at: 0.21, dur: 0.4, rate: [24, 40], rough: 0.5, modes: [[470, 1, 0.02], [1130, 0.5, 0.012]], g: 0.13 }); // prettier-ignore
    },
  },
  /** A cotton glove closing on brass. */
  glove_close: {
    ...HAND,
    loud: -29,
    dur: 0.5,
    n: 4,
    pr: 5,
    make(p) {
      rustle(p, { dur: 0.16, bp: p.rand(900, 1300), g: 1 });
      p.noise({ color: 'cloth', at: 0.1, a: 0.03, d: 0.13, bp: 480, q: 0.8, g: 1.3 });
      p.hit(p.rand(420, 460), 'bar', { at: 0.12, d: 0.12, soft: 0.003, g: 0.16 });
      p.squeak({ at: 0.15, dur: 0.09, rate: [150, 90], modes: [[1250, 1, 0.006], [2600, 0.4, 0.004]], g: 0.05 }); // prettier-ignore
    },
  },
  /** The mouth of a pipe finding the yoke. It is a B flat, and nothing else aboard is. */
  jam_touch: {
    ...HAND,
    loud: -20,
    dur: 0.7,
    n: 2,
    make(p) {
      p.hit(466.16, 'tin', { d: 0.28, soft: 0.0006, g: 0.5 });
      p.tone(466.16, { type: 'hollow', a: 0.004, d: 0.26, g: 0.3 });
      p.tone(233.08, { type: 'hollow', a: 0.004, d: 0.2, g: 0.2 });
      clack(p, { f: 1390, set: 'tin', d: 0.05, g: 0.4 });
      p.hit(880, 'bell', { d: 0.4, soft: 0.0005, g: 0.14 });
    },
  },
  /** And going in, between two pieces of brass that were never meant to have anything between them. */
  jam_in: {
    ...HAND,
    loud: -13,
    dur: 0.9,
    n: 1,
    make(p) {
      clunk(p, { f: 98, g: 1.1, d: 0.3, bright: 0.7 });
      p.hit(466.16, 'tin', { d: 0.4, soft: 0.0004, g: 0.6 });
      p.tone([466, 440, 392], { type: 'hollow', a: 0.003, d: 0.4, glide: 0.4, g: 0.4 });
      // the two horns of the lyre close on it, and cannot ring
      for (const f of [220, 440, 660])
        p.hit(
          f,
          [
            [1, 1, 0.26],
            [2.76, 0.6, 0.12],
            [5.4, 0.3, 0.05],
          ],
          { at: 0.015, soft: 0.0008, g: 0.34 },
        );
      p.squeak({
        at: 0.05,
        dur: 0.26,
        rate: [150, 40],
        rough: 0.4,
        modes: [
          [466, 1, 0.03],
          [1180, 0.8, 0.018],
          [2630, 0.5, 0.008],
        ],
        g: 0.5,
      });
      clunk(p, { at: 0.31, f: 123, g: 0.8, d: 0.12, bright: 0.4 });
      p.rattle(bounces(9, 0.05, 0.8, 0.33), [[311, 1, 0.05], [660, 0.7, 0.03], [1490, 0.4, 0.014]], { g: 0.3, wander: 0.3 }); // prettier-ignore
    },
  },
  /** A pencil on a hard floor. For a moment it is the only thing there is to hear. */
  pencil: {
    ...HAND,
    loud: -23,
    dur: 0.34,
    n: 3,
    vary: 0.04,
    make(p) {
      const f = p.rand(0.94, 1.08);
      p.hit(1245 * f, 'wood', { d: 0.1, soft: 0.0001, g: 0.8 });
      p.hit(2090 * f, 'wood', { at: p.rand(0.005, 0.012), d: 0.07, g: 0.5 });
      p.hit(622 * f, 'wood', { d: 0.06, soft: 0.0004, g: 0.4 });
      p.noise({ a: 0.0003, d: 0.006, hp: 2600, g: 0.5 });
      p.rattle([[0.05, 0.5], [0.078, 0.35], [0.1, 0.2]], [[1680 * f, 1, 0.02], [3100 * f, 0.5, 0.01]], { g: 0.3 }); // prettier-ignore
    },
  },
  /** The same pencil on its way to the edge: six flat sides, quicker and quicker. */
  pencil_roll: {
    ...HAND,
    loud: -30,
    dur: 0.72,
    n: 1,
    vary: 0,
    make(p) {
      const times = Array.from({ length: 30 }, (_, i) => [(Math.sqrt(0.0004 + 1.24 * 0.0042 * i) - 0.02) / 0.62, 0.5 + 0.017 * i]);
      p.rattle(times, [[2350, 1, 0.007], [980, 0.8, 0.014], [3900, 0.4, 0.004]], { g: 0.5, wander: 0.4 }); // prettier-ignore
    },
  },

  // ---- the hammers and the Note -------------------------------------------------------------------------------------------------
  /** Two hammers the size of houses let go of their pawls and come round. They land 1.6 seconds in. */
  hammer_swing: {
    ...BIG,
    loud: -17,
    dur: 1.62,
    rate: 32000,
    make(p) {
      for (const side of SIDES) {
        const at = side < 0 ? 0 : 0.07;
        const to = p.pan(side * 0.7);
        clunk(p, { at, f: 73.4, g: 0.6, d: 0.3, bright: 0.5, to });
        clack(p, { at: at + 0.01, f: 440, set: 'bar', d: 0.3, g: 0.4, to });
        const s = p.shape([[0, 0], [at + 0.1, 0.02], [0.8, 0.22], [1.25, 0.6], [1.57, 1.2], [1.6, 0]], to); // prettier-ignore
        p.noise({ color: 'brown', a: 0.01, hold: 1.6, d: 0.02, bp: [80, 130, 330], glide: 1.6, q: 0.7, g: 2.4, to: s });
        p.noise({ color: 'pink', a: 0.01, hold: 1.6, d: 0.02, bp: [240, 420, 1700], glide: 1.6, q: 0.9, g: 0.7, to: s });
        p.tone([55, 61.7, 110], {
          type: 'bowed',
          det: side * 7,
          a: 0.01,
          hold: 1.58,
          d: 0.02,
          glide: 1.6,
          g: 0.4,
          to: p.filter('lowpass', [200, 900], 0.8, s, { sec: 1.6 }),
        });
      }
    },
  },
  /** Full power. It stands at its height from 11 to 15 seconds, when the wave passes the tips, and has gone by 26. */
  strike_note: {
    ...BIG,
    loud: -9,
    dur: 26,
    rate: 22050,
    send: 0.5,
    duck: 1,
    make: (p) => theNote(p, { power: 1, join: [1, 10], high: [11, 15], gone: 22, end: 25.6 }),
  },
  /** One sixteenth: the same thing with its coat on. Twenty seconds before it is all there, and it leaves you standing. */
  proving_note: {
    ...BIG,
    loud: -13,
    dur: 32.6,
    rate: 22050,
    send: 0.5,
    duck: 0.7,
    make: (p) => theNote(p, { power: 0.42, join: [3, 15], high: [18, 25], gone: 29.5, end: 32.4 }),
  },
  /** Glass and wire answering: every pane and tumbler that has this note in it, one after another, and the wires after the glass. */
  glass_answer: {
    ...BIG,
    loud: -20,
    dur: 13.5,
    rate: 32000,
    send: 0.6,
    make(p) {
      const all = p.gain(1);
      all.connect(p.tail({ t: 3.5, lp: 5000, hp: 400, g: 0.5, stereo: true }));
      const panes = [
        [880, 0, 1],
        [1318.5, 0.9, 0.8],
        [987.77, 1.7, 0.7],
        [1760, 2.4, 0.6],
        [1174.66, 3.1, 0.55],
        [1480, 3.7, 0.5],
        [2349.3, 4.4, 0.34],
        [2637, 5.1, 0.3],
      ];
      panes.forEach(([f, at, g], i) => {
        const off = 12.6 - i * 0.62; // the thin ones let go of it first
        const to = p.pan(
          ((i * 0.618) % 1) * 1.8 - 0.9,
          p.shape(
            [
              [0, 0],
              [at, 0],
              [at + 1.6, g],
              [off - 2.2, g * 0.8],
              [off, 0],
            ],
            all,
          ),
        );
        const beat = p.rand(0.3, 0.8);
        for (const [m, k] of [
          [1, 0.3],
          [2.32, 0.07],
          [4.25, 0.025],
        ])
          // prettier-ignore
          for (const s of SIDES) p.tone(f * m + s * beat, { at, a: 0.05, hold: off - at, d: 0.2, g: k * 0.5, to });
        // a wet finger on the rim
        p.noise({ at, a: 0.4, hold: off - at - 0.6, d: 0.4, bp: f, q: 40, g: 1.1, to });
      });
      // putty is not what it was: some of them chatter in their frames at the rate of the note
      const chatter = (at, n, g, pan, f) =>
        p.rattle(
          Array.from({ length: n }, (_, i) => [at + i / 27.5, Math.sin((Math.PI * (i + 1)) / (n + 1))]),
          [
            [f, 1, 0.012],
            [f * 2.32, 0.6, 0.007],
            [f * 4.2, 0.3, 0.003],
          ],
          { g, wander: 0.3, to: p.pan(pan, all) },
        );
      chatter(1.6, 62, 0.1, -0.6, 1480);
      chatter(4.2, 84, 0.13, 0.5, 1175);
      chatter(6.4, 48, 0.08, -0.2, 1976);
      // the wires: they swell, and then you hear the wave run off along each of them
      for (const [f, at, side] of [
        [110, 1.2, -0.8],
        [164.81, 2.6, 0.8],
        [220, 3.8, -0.5],
        [329.63, 4.8, 0.6],
      ]) {
        // prettier-ignore
        const s = p.shape([[0, 0], [at, 0], [at + 2, 0.5], [10, 0.4], [13, 0]], p.pan(side, all)); // prettier-ignore
        p.tone(f, { type: 'bowed', at, a: 0.1, hold: 13 - at, d: 0.2, g: 0.13, vib: [5.2, 5, 1], trem: [5.5 + p.rng(), 0.4], to: s });
      }
      [6.6, 7.7, 8.9, 10.2, 11.6].forEach((at, i) => {
        const to = p.pan((i % 2 ? 1 : -1) * (0.3 + 0.15 * i), p.filter('lowpass', 5200 - i * 850, 0.7, all));
        p.string(220 - i * 18, { at, d: 1.5, bright: 0.9, stiff: 0.8, pick: 0.1, g: 0.24 - 0.035 * i, to });
      });
    },
  },
  /** The moon, from here. A hum in the wires, one long crack at 2.4 seconds, a hiss of dust, and nothing. */
  moon_break: {
    ...BIG,
    loud: -12,
    dur: 14.5,
    rate: 32000,
    send: 0.5,
    duck: 0.8,
    make(p) {
      const all = p.filter('lowpass', 5200, 0.6);
      all.connect(p.tail({ t: 5, lp: 1300, hp: 60, pre: 0.05, g: 0.5, stereo: true }));
      // it is a semitone flat, as they all are, and there are a great many of them
      const hum = p.shape([[0, 0], [1.6, 0.4], [2.32, 0.66], [2.4, 0.08], [3.4, 0]], all); // prettier-ignore
      for (const [f, g] of [
        [51.91, 0.3],
        [103.83, 0.4],
        [155.56, 0.2],
        [207.65, 0.3],
        [311.13, 0.16],
        [415.3, 0.12],
      ])
        // prettier-ignore
        for (const side of SIDES)
          p.tone([f, f, f * 1.045], { type: 'vox', det: side * 6, a: 0.01, hold: 3.2, d: 0.2, glide: 2.6, g: g * 0.6, vib: [5.5, 9], to: p.pan(side * 0.5, hum) });
      crack(p, { at: 2.4, g: 1, run: 3, to: all });
      crack(p, { at: 3.3, g: 0.34, run: 1.8, low: 49, to: p.pan(0.5, all) });
      crack(p, { at: 4.2, g: 0.16, run: 1.4, low: 55, to: p.pan(-0.6, all) });
      dust(p, { at: 3.9, up: 2, down: 8, g: 0.5, to: all });
    },
  },
  /** The rock they prove it on, four hundred metres off: a split, another, and then it is gravel, and then it is weather. */
  rock_break: {
    ...BIG,
    loud: -19,
    dur: 17.5,
    rate: 22050,
    send: 0.4,
    make(p) {
      const all = p.filter('lowpass', 3000, 0.6);
      all.connect(p.tail({ t: 2.6, lp: 900, hp: 80, pre: 0.09, g: 0.5, stereo: true }));
      const splits = [
        [1.2, 0.3, -0.2, 0.6, 62],
        [3.9, 0.4, 0.3, 1.2, 49],
        [5.2, 0.16, -0.7, 0.5, 78],
        [6.3, 0.55, -0.4, 1.7, 55],
        [7.7, 0.9, 0.2, 2.6, 41],
        [9.3, 0.5, -0.1, 1.2, 58],
        [10.1, 0.2, 0.6, 0.6, 73],
        [11.9, 0.26, -0.5, 0.9, 65],
      ];
      for (const [at, g, side, run, low] of splits) crack(p, { at, g, run, low, to: p.pan(side, all) });
      for (const side of SIDES)
        p.grains({
          at: 2,
          dur: 13,
          n: 760,
          f: [130, 2200],
          d: [0.012, 0.09],
          g: 0.8,
          dirt: 0.55,
          when: (u) => 0.5 + (u - 0.5) * (0.5 + 0.5 * Math.abs(2 * u - 1)),
          size: (u) => Math.sin(Math.PI * Math.min(1, u * 1.1)),
          to: p.pan(side * 0.5, all),
        });
      dust(p, { at: 6, up: 3, down: 8, g: 0.3, to: all });
    },
  },

  // ---- the stopping of it -----------------------------------------------------------------------------------------------------
  /**
   * The largest tuning fork there is, stopped by hand. Both clappers fall, felt on brass, and stay where they are; the steel groans
   * under them for six seconds; and then the building goes quiet around you, one thing after another, down to things you never
   * knew were humming. The last of them stops at 11.5. After that there is nothing, and it is meant.
   */
  fork_stop: {
    ...BIG,
    loud: -9,
    dur: 12.6,
    rate: 32000,
    send: 0.35,
    duck: 1,
    make(p) {
      const all = p.gain(1);
      all.connect(p.tail({ t: 4.6, lp: 1500, hp: 60, pre: 0.02, g: 0.42, stereo: true }));
      for (const side of SIDES) {
        const at = side < 0 ? 0 : 0.09;
        const to = p.pan(side * 0.55, all);
        felt(p, { at, to });
        // the tine is still going, and beats itself against the felt until it cannot
        p.rattle(
          bounces(28, 0.038, 0.96, at + 0.06),
          [
            [220, 1, 0.06],
            [347, 0.8, 0.045],
            [697, 0.6, 0.028],
            [1410, 0.4, 0.013],
          ],
          { g: 0.42, wander: 0.3, to },
        );
      }
      p.thump(27.5, { d: 2.6, g: 0.9, from: 4, drop: 0.2, to: all });
      // the groan: what the steel is still saying, through a hand that is closing on it
      const out = p.shape([[0, 0], [0.05, 0], [0.45, 1], [1.8, 0.86], [3.6, 0.4], [6.3, 0]], all); // prettier-ignore
      const mouth = p.filter('lowpass', [3200, 1900, 760, 300, 150], 0.9, out, { sec: 6.3 });
      const throat = p.filter('peaking', [760, 330], 3, p.filter('peaking', [1500, 620], 4, mouth, { db: 9, sec: 5 }), { db: 10, sec: 5 });
      const grip = p.gain(0.66, throat);
      rundown(p.lfo(grip.gain, 17, 0.34).frequency, 17, 0.1, 5.6, 1.5);
      for (const side of SIDES)
        for (const [f, type, g] of [
          [55, 'bowed', 0.5],
          [110, 'free', 0.42],
          [164.81, 'reed', 0.2],
          [220, 'bowed', 0.26],
          [329.63, 'free', 0.12],
        ])
          // on one side it stays where it was tuned, on the other it gives way
          p.tone(side < 0 ? f : [f, f * 0.985, f * 0.94, f * 0.84], {
            type,
            det: side * 5,
            a: 0.03,
            hold: 4.6,
            d: 1.8,
            glide: 6.2,
            g: g * 0.7,
            to: p.pan(side * 0.6, grip),
          });
      house(p, p.shape([[0, 0], [0.8, 0], [2.6, 1]], all)); // prettier-ignore
    },
  },
  /** Eight districts a side: the breakers going, one after another, from here to the tips. Half a second apart. */
  lamps_fail: {
    ...BIG,
    loud: -17,
    dur: 5.6,
    rate: 32000,
    send: 0.5,
    make(p) {
      const far = p.tail({ t: 2.2, lp: 1600, hp: 140, pre: 0.03, g: 0.14, stereo: true });
      for (let i = 0; i < 8; i++)
        for (const side of SIDES) {
          const z = i / 8;
          const at = z * 4.4 + (side > 0 ? 0.06 : 0) + p.rand(0, 0.03);
          const g = 1 / (1 + i * 0.4);
          const to = p.filter('lowpass', 5200 * Math.pow(0.72, i), 0.7, p.pan(side * 0.75 * (1 - 0.8 * z)));
          to.connect(far);
          clunk(p, { at, f: 110, g: 0.8 * g, d: 0.16, bright: 0.7, to });
          clack(p, { at: at + 0.012, f: 660, set: 'bar', d: 0.09, g: 0.5 * g, to });
          p.tone([440, 392, 207], { type: 'reed', at: at + 0.02, a: 0.004, d: 0.46, glide: 0.4, g: 0.16 * g, to });
          p.noise({ color: 'pink', at: at + 0.02, a: 0.01, d: 0.36, bp: [2600, 500], q: 0.8, g: 0.3 * g, to });
        }
    },
  },
};

/** Everything in a building that hums, each in its own place, and how each of them stops. */
function house(p, to) {
  const put = (side, stop, g, fade = 0.03) => p.shape([[0, g], [stop, g], [stop + fade, 0]], p.pan(side, to)); // prettier-ignore
  const relay = (at, side, g, f = 900) => clack(p, { at, f, set: 'bar', d: 0.06, g, to: p.pan(side, to) });
  // the lamps: a thin buzz that you had stopped hearing in your first week
  const lamps = put(0.4, 2.9, 0.085);
  for (const f of [440, 880, 1318.5]) p.tone(f, { type: 'reed', hold: 3, d: 0.05, g: 0.5, to: lamps });
  p.tone([880, 494], { type: 'reed', at: 2.9, d: 0.34, glide: 0.3, g: 0.05, to: p.pan(0.4, to) });
  relay(2.9, 0.4, 0.16, 1318);
  // the ventilation, winding down
  const fan = p.gain(0.6, p.shape([[0, 0.5], [3.4, 0.5], [5.7, 0]], p.pan(-0.25, to))); // prettier-ignore
  rundown(p.lfo(fan.gain, 11, 0.36).frequency, 11, 3.4, 2.2, 1.3);
  const breath = p.filter('bandpass', 520, 0.7, fan);
  rundown(breath.frequency, 520, 3.4, 2.2, 140);
  p.noise({ color: 'pink', a: 0.01, hold: 5.7, d: 0.05, g: 0.62, to: breath });
  // somebody's lathe, or a lift
  const motor = put(-0.7, 4.4, 0.13);
  for (const f of [164.81, 329.63]) p.tone(f, { type: 'bassoon', hold: 4.5, d: 0.05, g: 0.5, to: motor });
  relay(4.4, -0.7, 0.2, 700);
  p.tone([164.81, 110, 58], { type: 'bassoon', at: 4.4, d: 1.1, glide: 0.9, g: 0.07, to: p.pan(-0.7, to) });
  // the wind in the pipes, which sags
  const pipes = put(0.6, 5.7, 0.13);
  for (const f of [220, 329.63, 440]) {
    p.tone(f, { type: 'stopped', hold: 5.8, d: 0.05, g: 0.4, to: pipes });
    p.tone([f, f * 0.97, f * 0.8], { type: 'stopped', at: 5.7, d: 1.2, glide: 1, g: 0.052, to: p.pan(0.6, to) });
  }
  puff(p, { at: 5.8, a: 0.3, d: 0.9, bp: [600, 220], g: 0.12, to: p.pan(0.6, to) });
  // a pump, a long way down, taking its last few steps
  for (const [at, g] of [
    [3.2, 1],
    [3.8, 1],
    [4.4, 1],
    [5, 1],
    [5.6, 1],
    [6.25, 0.95],
    [7, 0.9],
    [7.95, 0.8],
    [9.3, 0.6],
  ]) {
    // prettier-ignore
    p.thump(73.4, { at, d: 0.2, g: 0.075 * g, to: p.pan(-0.4, to) });
    p.hit(294, 'drum', { at: at + 0.02, d: 0.09, soft: 0.002, g: 0.06 * g, to: p.pan(-0.4, to) });
  }
  // steam, until somebody's valve gives up holding it
  p.noise({ a: 0.01, hold: 7.1, d: 0.2, bp: 3100, q: 0.7, g: 0.03, to: put(0.85, 7.1, 1, 0.2) });
  // the hum itself, which you have been hearing since you came aboard
  const hum = p.shape([[0, 1], [8.4, 1], [10.1, 0]], to); // prettier-ignore
  for (const [f, g] of [
    [55, 0.05],
    [110, 0.055],
    [164.81, 0.018],
    [220, 0.034],
    [440, 0.008],
  ])
    // prettier-ignore
    for (const side of SIDES) p.tone(f + side * 0.13, { hold: 10.2, d: 0.05, g, to: p.pan(side * 0.7, hum) });
  // iron, cooling
  for (const [at, f, side] of [
    [6.6, 2090, 0.3],
    [7.55, 1660, -0.6],
    [8.9, 2350, 0.7],
    [10.45, 1480, -0.2],
  ])
    // prettier-ignore
    p.hit(f, 'tin', { at, d: 0.07, g: 0.05, to: p.pan(side, to) });
  // and one thing more
  const last = put(0.12, 11.5, 1, 0.09);
  for (const [f, g] of [[1318.5, 0.02], [1318.7, 0.02], [2637, 0.007]]) p.tone(f, { hold: 11.7, d: 0.05, g, to: last }); // prettier-ignore
  p.hit(2637, 'bar', { at: 11.58, d: 0.04, soft: 0.0003, g: 0.03, to: p.pan(0.12, to) });
}

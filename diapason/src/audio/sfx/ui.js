// What the game says to the player directly: menus, goals, wounds, pay. Small, warm, and never in the way.
// Most are made of felt, brass and the station's own notes. The two card sounds are the only ones allowed a C sharp.
import { pipe, clack, clunk, puff, whoosh, rustle, clicks } from './parts.js';

const UI = { bus: 'ui', pr: 9, max: 3, vary: 0, send: 0 };
const pip = (p, f, at, d, g, to) => {
  p.hit(f, 'bar', { at, d, soft: 0.0004, g, jitter: 0.1, to });
  p.tone(f, { at, a: 0.003, d: d * 0.7, g: g * 0.5, to });
};

export default {
  tick: {
    ...UI,
    loud: -33,
    dur: 0.09,
    n: 3,
    vary: 0.03,
    gap: 0.03,
    make(p) {
      p.hit(880, 'wood', { d: 0.03, soft: 0.0004, g: 0.8 });
      p.noise({ a: 0.0004, d: 0.006, hp: 2500, g: 0.3 });
    },
  },
  click: {
    ...UI,
    loud: -27,
    dur: 0.14,
    n: 2,
    vary: 0.02,
    make(p) {
      p.hit(1180, 'tin', { d: 0.035, soft: 0.0001, g: 0.5 });
      p.hit(392, 'wood', { at: 0.004, d: 0.05, soft: 0.0006, g: 0.8 });
      p.noise({ a: 0.0003, d: 0.008, hp: 2200, g: 0.5 });
    },
  },
  pick: {
    ...UI,
    loud: -26,
    dur: 0.6,
    n: 1,
    make(p) {
      p.hit(330, 'wood', { d: 0.06, soft: 0.0005, g: 0.8 });
      pip(p, 440, 0, 0.34, 0.4);
      pip(p, 659.26, 0.055, 0.42, 0.36);
    },
  },
  use: {
    ...UI,
    loud: -25,
    dur: 0.3,
    n: 3,
    vary: 0.02,
    make(p) {
      clack(p, { f: 720, d: 0.05, g: 0.8, low: 170 });
      p.hit(440, 'bar', { at: 0.012, d: 0.16, soft: 0.0006, g: 0.2 });
    },
  },
  /** Something new to do. */
  goal: {
    ...UI,
    loud: -23,
    dur: 1.8,
    n: 1,
    make(p) {
      p.hit(440, 'bell', { d: 1.1, soft: 0.0003, g: 0.34, jitter: 0.1 });
      p.hit(659.26, 'bell', { at: 0.16, d: 1.3, soft: 0.0003, g: 0.34, jitter: 0.1 });
      pipe(p, 220, { at: 0.02, a: 0.05, hold: 0.25, d: 0.8, g: 0.14, chiff: 0.4 });
      p.noise({ color: 'cloth', a: 0.02, d: 0.16, bp: 3000, g: 0.5 });
    },
  },
  goal_done: {
    ...UI,
    loud: -22,
    dur: 2,
    n: 1,
    make(p) {
      [
        [0, 659.26],
        [0.11, 880],
        [0.24, 1318.5],
      ].forEach(([t, f]) => p.hit(f, 'bell', { at: t, d: 1.2, soft: 0.0002, g: 0.26, jitter: 0.1 }));
      for (const f of [220, 329.63, 440]) pipe(p, f, { at: 0.02, a: 0.04, hold: 0.45, d: 0.9, g: 0.11, chiff: 0.3 });
    },
  },
  toast: {
    ...UI,
    loud: -27,
    dur: 0.8,
    n: 1,
    make(p) {
      p.hit(987.77, 'glass', { d: 0.6, soft: 0.0004, g: 0.4, jitter: 0.1 });
      p.hit(493.88, 'bar', { d: 0.3, soft: 0.0006, g: 0.3 });
    },
  },
  hint: {
    ...UI,
    loud: -29,
    dur: 0.7,
    n: 1,
    make(p) {
      pip(p, 587.33, 0, 0.3, 0.4);
      pip(p, 739.99, 0.09, 0.42, 0.34);
    },
  },
  timer: {
    ...UI,
    loud: -26,
    dur: 0.2,
    n: 2,
    make(p) {
      p.hit(740, 'wood', { d: 0.06, soft: 0.0003, g: 1 });
      p.hit(1480, 'bar', { d: 0.1, g: 0.14 });
      p.tone([190, 120], { a: 0.001, d: 0.05, g: 0.5 });
    },
  },
  denied: {
    ...UI,
    loud: -23,
    dur: 0.5,
    n: 1,
    make(p) {
      for (const [t, f] of [
        [0, 164.81],
        [0.13, 146.83],
      ]) {
        // prettier-ignore
        pipe(p, f, { at: t, type: 'reed', a: 0.006, hold: 0.04, d: 0.13, g: 0.4, chiff: 0.3, to: p.filter('lowpass', 1500) });
        p.hit(f * 2, 'wood', { at: t, d: 0.07, g: 0.6 });
      }
    },
  },
  /** Knocked: a thud through your own ribs, and your ears going for a moment. */
  hurt: {
    bus: 'own',
    pr: 10,
    max: 2,
    gap: 0.09,
    vary: 0.05,
    send: 0,
    loud: -14,
    dur: 0.62,
    n: 4,
    make(p) {
      const bus = p.drive(2.2);
      p.tone([290, 78], { a: 0.001, d: 0.2, glide: 0.04, g: 1.1, to: bus });
      p.hit(230, 'wood', { d: 0.12, soft: 0.0005, g: 0.9, to: bus });
      p.noise({ color: 'pink', a: 0.001, d: 0.09, lp: [3800, 600], g: 1.5, to: bus });
      p.tone([p.rand(2350, 2700), 2200], { at: 0.02, a: 0.02, d: 0.5, g: 0.035 });
      p.noise({ color: 'pink', at: 0.1, a: 0.05, d: 0.2, bp: [500, 1300], q: 1.8, g: 0.45 });
    },
  },
  /** Your own heart, heard from inside. Lub, dub. */
  heartbeat: {
    bus: 'own',
    pr: 8,
    max: 1,
    vary: 0.01,
    send: 0,
    loud: -21,
    dur: 0.5,
    n: 2,
    make(p) {
      const bus = p.drive(2.4, p.filter('lowpass', 900));
      for (const [t, f, g] of [
        [0, 62, 1],
        [0.24, 74, 0.7],
      ]) {
        // prettier-ignore
        p.tone([f * 2.4, f], { at: t, a: 0.006, d: 0.16, glide: 0.05, g, to: bus });
        p.tone([f * 5, f * 3], { at: t, a: 0.004, d: 0.08, glide: 0.04, g: g * 0.34, to: bus });
        p.hit(f * 5.3, 'wood', { at: t, d: 0.07, soft: 0.0016, g: g * 1.5 }); // the part a laptop can play
      }
    },
  },
  /** The same heart as a loop, with the blood in your ears. */
  low_health: {
    bus: 'own',
    pr: 8,
    max: 1,
    vary: 0,
    send: 0,
    loud: -29,
    dur: 1.74,
    lap: 0.1,
    loop: true,
    make(p) {
      const bus = p.drive(2.4, p.filter('lowpass', 900));
      for (const [t, f, g] of [
        [0.02, 62, 1],
        [0.27, 74, 0.7],
        [0.89, 62, 0.96],
        [1.14, 74, 0.66],
      ]) {
        // prettier-ignore
        p.tone([f * 2.4, f], { at: t, a: 0.006, d: 0.16, glide: 0.05, g, to: bus });
        p.tone([f * 5, f * 3], { at: t, a: 0.004, d: 0.08, glide: 0.04, g: g * 0.34, to: bus });
        p.hit(f * 5.3, 'wood', { at: t, d: 0.07, soft: 0.0016, g: g * 1.4 });
        p.noise({ color: 'pink', at: t, a: 0.05, d: 0.3, bp: 520, q: 1, g: 0.3 * g });
      }
    },
  },
  /** The note coming back into you. */
  heal: {
    ...UI,
    bus: 'own',
    loud: -22,
    dur: 1.6,
    n: 1,
    make(p) {
      [
        [0, 220],
        [0.09, 329.63],
        [0.18, 440],
        [0.27, 659.26],
      ].forEach(([t, f]) => pipe(p, f, { at: t, a: 0.05, hold: 0.3, d: 0.8, g: 0.2, chiff: 0.25, vib: [5, 8, 0.4] }));
      p.noise({ color: 'pink', a: 0.2, d: 0.4, bp: [700, 1900], q: 1.4, g: 0.35 });
    },
  },
  pickup: {
    ...UI,
    loud: -22,
    dur: 0.5,
    n: 3,
    vary: 0.03,
    gap: 0.05,
    make(p) {
      clack(p, { f: 1250, d: 0.06, g: 0.8, low: 230 });
      p.rattle([[0.05, 1], [0.085, 0.7], [0.13, 0.5]], [[1650, 1, 0.05], [2900, 0.7, 0.03]], { g: 0.3 }); // prettier-ignore
      pip(p, 659.26, 0.05, 0.24, 0.2);
    },
  },
  /** Pell fits something. It is better now. */
  upgrade: {
    ...UI,
    loud: -19,
    dur: 2.4,
    n: 1,
    make(p) {
      p.rattle(clicks(5, 0.052), [[1150, 1, 0.03], [2100, 0.7, 0.02]], { g: 0.4 }); // prettier-ignore
      clunk(p, { at: 0.3, f: 146.83, g: 0.9, d: 0.2, bright: 1 });
      [
        [0.32, 220],
        [0.42, 293.66],
        [0.52, 440],
        [0.64, 659.26],
        [0.78, 880],
      ].forEach(([t, f], i) => {
        // prettier-ignore
        pipe(p, f, { at: t, type: i % 2 ? 'flue' : 'reed', a: 0.012, hold: 0.34 - i * 0.04, d: 0.9, g: 0.17, chiff: 0.4 });
        p.hit(f * 2, 'bell', { at: t, d: 0.6, g: 0.07 });
      });
    },
  },
  buy: {
    ...UI,
    loud: -21,
    dur: 0.8,
    n: 1,
    make(p) {
      p.hit(300, 'wood', { d: 0.07, g: 0.8 });
      p.rattle([[0.05, 1], [0.1, 0.7], [0.16, 0.5], [0.2, 0.3]], [[2650, 1, 0.12], [4050, 0.6, 0.07]], { g: 0.3 }); // prettier-ignore
      p.hit(880, 'bell', { at: 0.22, d: 0.5, g: 0.2 });
    },
  },
  /** One line of a pay slip coming out of the printer. */
  slip_print: {
    ...UI,
    loud: -27,
    dur: 0.42,
    n: 4,
    vary: 0.02,
    max: 2,
    make(p) {
      const n = 9 + Math.floor(p.rng() * 5);
      const t = Array.from({ length: n }, (_, i) => [i * 0.021 + p.rand(0, 0.006), p.rand(0.5, 1)]);
      p.rattle(t, [[1450, 1, 0.011], [2650, 0.8, 0.008], [560, 0.6, 0.012]], { g: 0.6, wander: 0.4 }); // prettier-ignore
      p.noise({ at: 0, a: 0.004, hold: n * 0.021, d: 0.02, bp: 3100, q: 0.8, g: 0.12 });
      p.rattle([[n * 0.021 + 0.03, 1], [n * 0.021 + 0.055, 0.8]], [[760, 1, 0.03], [1700, 0.6, 0.02]], { g: 0.5 }); // prettier-ignore
    },
  },
  /** Total. The bar comes down, the bell goes, and it is torn off for you. */
  slip_total: {
    ...UI,
    loud: -19,
    dur: 1.7,
    n: 1,
    make(p) {
      clunk(p, { f: 130, g: 1.1, d: 0.16, bright: 1 });
      p.rattle([[0.004, 1], [0.03, 0.6]], [[740, 1, 0.05], [1620, 0.7, 0.03]], { g: 0.4 }); // prettier-ignore
      p.hit(880, 'bell', { at: 0.09, d: 1.1, soft: 0.0001, g: 0.34 });
      p.hit(1318.5, 'bell', { at: 0.1, d: 0.8, soft: 0.0001, g: 0.16 });
      p.grains({ at: 0.62, dur: 0.24, n: 90, f: [1500, 8000], d: [0.002, 0.006], g: 0.8, dirt: 0.8 });
      whoosh(p, { at: 0.6, dur: 0.3, low: 1500, high: 4200, q: 0.7, g: 0.6 });
    },
  },
  /** You have been promoted. Try to look pleased. */
  promote: {
    ...UI,
    loud: -16,
    dur: 4,
    n: 1,
    ch: 2,
    max: 1,
    make(p) {
      const hall = p.tail({ t: 1.6, lp: 3600, hp: 150, g: 0.3, stereo: true });
      const all = p.gain(1);
      all.connect(hall);
      p.tone([240, 92], { a: 0.001, d: 0.14, glide: 0.03, g: 0.9, to: all });
      p.hit(175, 'wood', { d: 0.18, soft: 0.0004, g: 0.9, to: all });
      const bars = [
        [0.28, [220, 329.63, 440], 0.12],
        [0.5, [220, 329.63, 440], 0.1],
        [0.66, [293.66, 440, 587.33], 0.16],
        [0.94, [220, 329.63, 440, 659.26, 880], 1.1],
      ];
      for (const [t, chord, hold] of bars)
        chord.forEach((f, i) => {
          const to = p.pan(-0.5 + (i / Math.max(1, chord.length - 1)) * 1, all);
          pipe(p, f, {
            at: t,
            type: 'brass',
            a: 0.018,
            hold,
            d: hold > 1 ? 1.3 : 0.16,
            g: 0.22,
            chiff: 0.25,
            vib: hold > 1 ? [5.4, 12, 0.5] : undefined,
            to,
          });
          pipe(p, f / 2, { at: t, type: 'flue', a: 0.02, hold, d: hold > 1 ? 1.3 : 0.16, g: 0.13, chiff: 0.2, to });
        });
      p.hit(880, 'bell', { at: 0.94, d: 1.8, g: 0.24, to: all });
      p.hit(1318.5, 'bell', { at: 1.1, d: 1.6, g: 0.16, to: all });
      p.thump(55, { at: 0.94, d: 0.6, g: 0.5, to: all });
    },
  },
  /** A tone card: a brass comb reading punched holes. A, then the note nobody aboard is allowed to play. */
  tone_card: {
    ...UI,
    loud: -19,
    dur: 4.6,
    n: 1,
    ch: 2,
    max: 1,
    make(p) {
      const air = p.tail({ t: 2.4, lp: 6000, hp: 300, g: 0.4, stereo: true });
      const all = p.gain(1);
      all.connect(air);
      p.rattle(clicks(9, 0.036), [[2300, 1, 0.012], [3900, 0.6, 0.008]], { g: 0.14, to: all }); // prettier-ignore
      [
        [0.34, 440, -0.5],
        [0.52, 659.26, 0.4],
        [0.7, 880, -0.2],
        [1.02, 1108.73, 0.2],
      ].forEach(([t, f, side], i) => {
        // prettier-ignore
        const to = p.pan(side, all);
        const last = i === 3;
        p.hit(f, 'glass', { at: t, d: last ? 2.6 : 1.3, soft: 0.0003, g: last ? 0.5 : 0.34, jitter: 0.1, to });
        p.tone(f, { at: t, a: 0.004, d: last ? 2.8 : 1.3, g: last ? 0.28 : 0.16, to });
        if (last) p.tone(f * 2, { at: t, a: 0.02, d: 1.8, g: 0.07, vib: [4.5, 6, 0.8], to });
      });
      for (const f of [220, 277.18, 329.63]) p.tone(f, { type: 'stopped', at: 1.02, a: 0.35, hold: 0.7, d: 2, g: 0.1, vib: [4.4, 6, 1], to: all });
    },
  },
  /** What a hidden card sounds like through a wall. Something is slightly out of true over there. */
  card_chime: {
    pr: 6,
    max: 2,
    vary: 0,
    loud: -29,
    dur: 1.9,
    n: 2,
    take: 'cycle',
    ref: 2.4,
    range: 12,
    make(p, i) {
      p.hit(2217.46, 'glass', { d: 1.3, soft: 0.0001, g: 0.4, jitter: 0.1 });
      p.hit(i ? 1760 : 1318.5, 'glass', { at: 0.12, d: 1.2, soft: 0.0001, g: 0.26, jitter: 0.1 });
      p.tone(1108.73, { a: 0.05, d: 1.3, g: 0.12 });
    },
  },
  secret: {
    ...UI,
    loud: -23,
    dur: 2.4,
    n: 1,
    make(p) {
      [
        [0, 440],
        [0.1, 493.88],
        [0.2, 659.26],
        [0.34, 987.77],
      ].forEach(([t, f]) => p.hit(f, 'glass', { at: t, d: 1.6, soft: 0.0004, g: 0.34, jitter: 0.1 }));
    },
  },
  /** Written down. You could stop here. */
  save: {
    ...UI,
    loud: -29,
    dur: 1.2,
    n: 1,
    make(p) {
      p.noise({ color: 'cloth', a: 0.02, hold: 0.06, d: 0.1, bp: 3400, g: 0.6 });
      pip(p, 659.26, 0.14, 0.5, 0.3);
      pip(p, 440, 0.26, 0.7, 0.34);
    },
  },
  /** Somebody thinks they heard something. */
  noticed: {
    ...UI,
    loud: -24,
    dur: 0.7,
    n: 1,
    make(p) {
      p.string(246.94, { d: 0.5, bright: 0.5, pick: 0.2, g: 0.6 });
      p.string(261.63, { at: 0.004, d: 0.4, bright: 0.4, pick: 0.13, g: 0.36 });
    },
  },
  /** They are sure now. */
  spotted: {
    ...UI,
    loud: -19,
    dur: 1.1,
    n: 1,
    make(p) {
      for (const f of [293.66, 311.13, 440, 466.16])
        p.tone([f * 0.97, f], { type: 'bowed', a: 0.008, hold: 0.07, d: 0.7, glide: 0.05, g: 0.24, trem: [17, 0.4] });
      p.hit(146.83, 'drum', { d: 0.4, g: 0.6 });
      p.noise({ a: 0.0005, d: 0.03, hp: 1800, g: 0.3 });
    },
  },
  map: {
    ...UI,
    loud: -28,
    dur: 0.6,
    n: 2,
    make(p) {
      rustle(p, { dur: 0.3, bp: 2600, g: 1.2 });
      p.tone([240, 160], { at: 0.2, a: 0.001, d: 0.06, g: 0.4 });
    },
  },
  medal: {
    ...UI,
    loud: -21,
    dur: 1.6,
    n: 1,
    make(p) {
      p.rattle([[0, 1], [0.07, 0.6], [0.12, 0.4]], [[1900, 1, 0.1], [3300, 0.7, 0.06]], { g: 0.3 }); // prettier-ignore
      for (const [t, f] of [[0.12, 440], [0.22, 659.26], [0.32, 880]]) p.hit(f, 'bell', { at: t, d: 1, g: 0.26, jitter: 0.1 }); // prettier-ignore
    },
  },
  /** String tuning: right in the middle. Three of these and it holds. */
  tuned: {
    ...UI,
    loud: -21,
    dur: 1.8,
    n: 1,
    make(p) {
      for (const [f, g] of [[440, 0.4], [880, 0.24], [1318.5, 0.14]]) p.hit(f, 'bell', { d: 1.4, soft: 0.0003, g, jitter: 0.05 }); // prettier-ignore
      pipe(p, 220, { a: 0.04, hold: 0.5, d: 0.9, g: 0.2, chiff: 0.3 });
      puff(p, { a: 0.004, d: 0.1, bp: [2600, 900], g: 0.4 });
    },
  },
};

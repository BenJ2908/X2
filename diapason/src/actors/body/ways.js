// The ways a person can go down, and which one a hit deserves. fall.js does the falling.
/** The loose points of a body: hips, waist, shoulders, head, elbows, hands, knees, feet. Left before right. */
export const N = 14;
export const POINTS = Array.from({ length: N }, (_, i) => i);
const [HL, HR, W, SL, SR, HD, EL, ER, NL, NR, KL, KR, FL, FR] = POINTS;
export const TOP = [W, SL, SR, HD, EL, ER, NL, NR];
export const ALL = POINTS;

export const rnd = (a, b) => a + Math.random() * (b - a);
export const side = () => (Math.random() < 0.5 ? -1 : 1);

/**
 * The ways to go. [strength, holds until, gone by] for legs back neck plank; up: how hard the back is kept over the hips; feet: how well they
 * stick to the floor; heavy: gravity. start(f, x, z, k): first push, along (x, z), k = how hard the hit was (about 1).
 */
export const WAYS = {
  // legs give way at once, a bump, a moment to think about it, and over
  sit: {
    legs: [0.3, 0, 0.28],
    back: [0.9, 1.2, 1.7],
    neck: [0.7, 0.5, 1.0],
    up: [130, 1.2, 1.5],
    feet: [1, 0.3, 0.5],
    start(f, x, z, k) {
      f.kick([HL, HR, W, SL, SR, HD], x * 0.4, -0.5, 1.35 * k);
      f.kick([HL, HR], 0, 0, 0.3);
      f.kick([NL, NR], 0, 2.4, -1.6);
      f.kick([NL, EL], -1.4, 0.6, 0);
      f.kick([NR, ER], 1.4, 0.6, 0);
      f.later(1.3, () => f.kick([SL, SR, HD], rnd(-0.8, 0.8), 0, 0.8));
    },
  },
  // hands to the middle, knees, then the rest
  fold: {
    legs: [0.6, 0.05, 0.45],
    back: [0.35, 0.05, 0.4],
    neck: [0.3, 0, 0.4],
    feet: [1, 0.7, 1.0],
    clutch: [70, 0.45, 0.9],
    start(f, x, z, k) {
      const s = side();
      f.kick([HL, HR], 0, -0.4, 0.9 * k);
      f.kick([SL, SR], x * 0.3, -0.3, -0.9 * k);
      f.kick([HD], 0, -0.3, -1.3 * k);
      f.later(0.65, () => f.kick([HL, HR, W, SL, SR], s * 1.5, 0, -0.2));
    },
  },
  // half a turn on one heel
  spin: {
    legs: [0.8, 0.35, 0.75],
    back: [0.9, 0.45, 1.0],
    neck: [0.7, 0.3, 0.8],
    up: [90, 0.4, 0.7],
    feet: [0.03, 0.35, 0.5],
    start(f, x, z, k, hit) {
      const s = hit?.part === 'arm' ? Math.sign(x * f.away[2] - z * f.away[0]) || side() : side();
      f.whirl(ALL, 0, s * 5.5 * k, 0);
      f.kick(TOP, x * 0.9 * k, 0.2, z * 0.9 * k);
      f.kick([NL, NR, EL, ER], 0, 1.2, 0);
      f.later(0.45, () => f.kick([W, SL, SR, HD], x * 0.8, 0, z * 0.8));
    },
  },
  // timber
  tree: {
    legs: [1, 0.95, 1.2],
    back: [1, 0.95, 1.2],
    neck: [1, 0.85, 1.15],
    plank: [1, 0.95, 1.2],
    feet: [1, 0.85, 1.05],
    start(f, x, z, k) {
      const l = Math.hypot(x, z) || 1;
      const s = 1.25 + 0.35 * k;
      f.lean([HL, HR, W, SL, SR, HD, KL, KR], (x / l) * s, (z / l) * s);
      f.kick([NL, NR], 0, 0.5, 0);
    },
  },
  // off their feet
  thrown: {
    legs: [0.3, 0.35, 0.9],
    back: [0.45, 0.45, 1.0],
    neck: [0.4, 0.2, 0.8],
    start(f, x, z, k) {
      const l = Math.hypot(x, z) || 1;
      const s = 2.7 + 0.8 * k;
      f.kick(ALL, (x / l) * s, 2.7 + 0.5 * k, (z / l) * s);
      f.whirl(ALL, (z / l) * rnd(1.2, 2.6), rnd(-2, 2), (-x / l) * rnd(1.2, 2.6));
      f.kick([NL, NR, FL, FR], rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1));
    },
  },
  // the legs go one way and everything else stays where it was
  trip: {
    legs: [0.5, 0.2, 0.6],
    back: [0.8, 0.35, 0.9],
    neck: [0.7, 0.3, 0.8],
    start(f, x, z, k) {
      f.kick([FL, FR], x * 3.4 * k, 1.3, z * 3.4 * k);
      f.kick([KL, KR], x * 2.0 * k, 0.8, z * 2.0 * k);
      f.kick([SL, SR, HD, W], -x * 0.5, 0.2, -z * 0.5);
      f.kick([NL, NR], -x, 1.6, -z);
    },
  },
  // switched off by somebody considerate
  slump: {
    legs: [0.9, 0.1, 1.05],
    back: [0.85, 0.5, 1.7],
    neck: [0.05, 0, 0.3],
    up: [16, 0.45, 1.3],
    feet: [1, 1.1, 1.7],
    heavy: 0.55,
    start(f) {
      const s = side();
      f.kick([HD], s * 0.3, 0, -0.7);
      f.kick([HL, HR], 0, 0, 0.35);
      f.later(0.7, () => f.kick([W, SL, SR, HD], s * 0.7, 0, 0.3));
    },
  },
  // ---- nobody in there ----
  // straight down, like a coat off a hook
  drop: {
    legs: [0.7, 0.05, 0.32],
    back: [0.7, 0.3, 0.7],
    up: [70, 0.75, 1.15],
    feet: [1, 0.9, 1.2],
    start(f, x, z, k) {
      f.whirl(TOP, 0, side() * rnd(1.2, 2.4), 0);
      f.later(0.85, () => f.kick([SL, SR, HD], rnd(-0.6, 0.6), 0, rnd(-0.7, 0.4)));
      f.kick([SL, SR, HD], x * 0.7 * k, 0, z * 0.7 * k);
    },
  },
  // the middle goes first
  crumple: {
    legs: [0.7, 0.05, 0.4],
    back: [0.2, 0, 0.2],
    feet: [1, 0.5, 0.8],
    start(f, x, z, k) {
      f.kick([HL, HR, W], x * 1.6 * k, 0, z * 1.6 * k);
      f.kick([SL, SR, HD], x * -0.2, 0, z * -0.2);
      f.kick([HD], rnd(-0.6, 0.6), 0, -0.8);
    },
  },
  // a doll let go of at the shoulders
  kneel: {
    legs: [0.5, 0, 0.35],
    back: [0.7, 0.45, 0.95],
    up: [50, 0.6, 1.0],
    feet: [1, 0.9, 1.2],
    start(f, x, z, k) {
      f.kick([KL, KR, HL, HR], 0, 0, -0.9);
      f.kick([SL, SR, HD], x * 0.9 * k, 0, z * 0.9 * k);
      f.later(0.6, () => f.kick([SL, SR, HD], rnd(-0.8, 0.8), 0, rnd(-1.2, 0.4)));
    },
  },
  // washing in a gale
  fling: {
    back: [0.25, 0.1, 0.5],
    start(f, x, z, k) {
      const l = Math.hypot(x, z) || 1;
      const s = 3.3 + 0.9 * k;
      f.kick(TOP, (x / l) * s, 2.3, (z / l) * s);
      f.kick([HL, HR], (x / l) * s * 0.8, 2.0, (z / l) * s * 0.8);
      f.whirl(ALL, (z / l) * rnd(0.5, 2.5), rnd(-4, 4), (-x / l) * rnd(0.5, 2.5));
    },
  },
};
/** What to do with somebody pushed back, forward, or sideways; repeated names are likelier. */
const BACK = ['sit', 'sit', 'sit', 'tree', 'spin', 'fold'];
const FRONT = ['fold', 'fold', 'tree', 'spin'];
const ASIDE = ['spin', 'spin', 'sit', 'trip'];
const SUIT = ['drop', 'drop', 'crumple', 'kneel'];
let last = '';

/** Pick one. z: how much the push came from the front. */
export function choose(b, a, hit, z) {
  if (WAYS[hit?.fall]) return hit.fall;
  const far = hit?.blast || (hit?.push || 0) > 4.5;
  if (b.empty) return far && !b.def.solid ? 'fling' : some(SUIT);
  if (a.softly || hit?.kind === 'key') return 'slump';
  if (far) return b.def.solid ? 'sit' : 'thrown';
  if (hit?.part === 'leg') return 'trip';
  if (hit?.part === 'arm') return 'spin';
  if (hit?.part === 'head') return Math.random() < 0.65 ? 'tree' : 'sit';
  return some(z > 0.35 ? BACK : z < -0.35 ? FRONT : ASIDE);
}
/** Anything but the one before. */
function some(list) {
  let k = list[(Math.random() * list.length) | 0];
  if (k === last) k = list[(Math.random() * list.length) | 0];
  return (last = k);
}

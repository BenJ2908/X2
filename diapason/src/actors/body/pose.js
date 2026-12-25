// A pose is a short list of numbers. Every clip, the walk and the idle all write into one of these; the solver reads it.
//   angles in radians: bow = forward, yaw = to the left, roll = right side down
//   hands: where the wrist is from the shoulder, in the chest's own axes: out (away from the body), up, forward, in arm lengths;
//          bend (toward the palm), tilt (toward the thumb), twist (palm turning to face down), swing (elbow out and up)
//   feet:  ankle in the body's space: across (+ = right), up, forward in metres; bow = heel up, yaw = toes to the left, knee = knee outward
const NAMES = [
  ['hipX', 'hipY', 'hipF', 'hipBow', 'hipYaw', 'hipRoll'],
  ['spBow', 'spYaw', 'spRoll', 'chBow', 'chYaw', 'chRoll'],
  ['nkBow', 'nkYaw', 'nkRoll', 'hdBow', 'hdYaw', 'hdRoll'],
  ['shrugL', 'shrugR', 'pushL', 'pushR'],
  ...['L', 'R'].map((s) => ['out', 'up', 'fwd', 'bend', 'tilt', 'twist', 'swing', 'curl', 'index', 'thumb'].map((n) => n + s)),
  ...['L', 'R'].map((s) => ['footX', 'footY', 'footF', 'footBow', 'footYaw', 'knee'].map((n) => n + s)),
  ['jaw', 'lids', 'eyeYaw', 'eyeBow', 'browL', 'browR', 'worry'],
].flat();
/** Channel numbers by name. */
export const C = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const NC = NAMES.length;
/** First and last+1 of the channels that belong to the feet. */
export const FEET = [C.footXL, C.kneeR + 1];
export const ARM = C.outR - C.outL;
export const LEG = C.footXR - C.footXL;

export const pose = () => new Float32Array(NC);
/** 0..1..0 over a window, with soft shoulders. */
export const bell = (u, a, b, c, d) => soft(a, b, u) * (1 - soft(c, d, u));
export const soft = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a || 1e-9)));
  return t * t * (3 - 2 * t);
};
/** Overshooting arrival: 0 → 1 with a little past the mark. */
export const snap = (u, k = 1.4) => {
  const t = Math.min(1, Math.max(0, u)) - 1;
  return 1 + (k + 1) * t * t * t + k * t * t;
};

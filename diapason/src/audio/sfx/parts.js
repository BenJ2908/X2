// Small physical gestures that many sounds share: a pipe speaking, a latch, a rush of air, things bouncing to rest.
import { clamp } from '../../core/util.js';

/** An organ pipe: a cough of wind at the lip, then the note, with a little breath under it. */
export function pipe(p, f, o = {}) {
  const { at = 0, a = 0.02, hold = 0.1, d = 0.3, g = 1, type = 'flue', chiff = 0.35, air = 0.05, to } = o;
  const e = p.tone([f * 0.984, f], { type, at, a, hold, d, g, glide: a * 1.6, vib: o.vib, trem: o.trem, det: o.det, to });
  if (chiff) p.noise({ at, a: 0.003, d: 0.055, bp: clamp(f * 4.1, 300, 9000), q: 2.4, g: g * chiff, to });
  if (air) p.noise({ color: 'pink', at, a, hold, d, bp: clamp(f * 2, 200, 6000), q: 0.9, g: g * air * 4, to });
  return e;
}
/** Two hard things meeting: a tick of contact and a short ring of whatever they are made of. */
export function clack(p, { at = 0, f = 900, set = 'tin', d = 0.07, g = 1, tick = 0.5, low = 0, soft = 0.0002, to } = {}) {
  if (tick) p.noise({ at, a: 0.0003, d: 0.009, hp: 2200, g: g * tick, to });
  p.hit(f, set, { at, d, g: g * 0.42, soft, jitter: 0.5, to });
  if (low) p.tone([low * 1.8, low], { at, a: 0.001, d: 0.07, glide: 0.02, g: g * 0.8, to });
}
/** A heavy latch or bolt: weight first, metal after. */
export function clunk(p, { at = 0, f = 130, g = 1, d = 0.16, bright = 0.5, to } = {}) {
  p.tone([f * 2.1, f], { at, a: 0.001, d, glide: 0.03, g, to });
  p.tone([f * 4.2, f * 2.02], { at, a: 0.001, d: d * 0.6, glide: 0.024, g: g * 0.4, to });
  p.hit(f * 4.7, 'plate', { at, d: d * 0.9, g: g * 0.3 * bright, soft: 0.0004, jitter: 0.5, to });
  p.noise({ color: 'pink', at, a: 0.0008, d: 0.03, lp: 2600 + 3000 * bright, g: g * 0.7, to });
}
/** Air pushed through a gap. bp is a sweep in Hz. */
export function puff(p, { at = 0, a = 0.004, hold = 0, d = 0.12, bp = [1400, 500], q = 0.9, g = 1, color = 'pink', to } = {}) {
  p.noise({ color, at, a, hold, d, bp, q, g, to });
}
/** Something passing through the air: louder and brighter in the middle. */
export function whoosh(p, { at = 0, dur = 0.3, low = 350, high = 1300, q = 1.4, g = 1, to } = {}) {
  const s = p.shape([[0, 0], [at, 0], [at + dur * 0.45, g], [at + dur * 0.62, g * 0.7], [at + dur, 0]], to); // prettier-ignore
  p.noise({ color: 'pink', at, a: 0.004, hold: dur, d: 0.05, bp: [low, high, low * 1.2], glide: dur, q, g: 1, to: s });
  p.noise({ at, a: 0.004, hold: dur, d: 0.05, bp: [low * 3, high * 3.2, low * 3], glide: dur, q: 0.8, g: 0.16, to: s });
}
/** Times of a thing bouncing to rest: [[t, loudness], …]. */
export function bounces(n, gap, keep = 0.7, from = 0) {
  const out = [];
  let t = from;
  let v = 1;
  for (let i = 0; i < n; i++) {
    out.push([t, v]);
    t += gap * v;
    v *= keep;
  }
  return out;
}
/** Even clicks of a pawl on a ratchet. */
export function clicks(n, gap, from = 0, swell = 1) {
  return Array.from({ length: n }, (_, i) => [from + i * gap, swell + ((1 - swell) * i) / Math.max(1, n - 1)]);
}
/** Cloth moving. */
export function rustle(p, { at = 0, dur = 0.3, bp = 1500, q = 0.5, g = 1, to } = {}) {
  p.noise({ color: 'cloth', at, a: dur * 0.3, hold: dur * 0.3, d: dur * 0.6, bp, q, g, rate: p.rand(0.85, 1.2), to });
}
/** Bits falling and skittering. */
export function debris(p, { at = 0, dur = 1, n = 60, f = [500, 5000], g = 1, heavy = 0.4, to } = {}) {
  p.grains({ at, dur, n, f, d: [0.006, 0.05], g, dirt: 0.45, when: (u) => Math.pow(u, 1.6), size: (u) => 1 - 0.8 * u, to });
  if (heavy)
    for (let i = 0; i < 5; i++) {
      const t = at + dur * Math.pow(p.rng(), 1.3) * 0.8;
      clunk(p, { at: t, f: p.rand(90, 210), g: g * heavy * p.rand(0.3, 0.9) * (1 - (t - at) / dur), d: 0.1, to });
    }
}

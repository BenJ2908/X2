// The list of everything that can sound, and how to make one sample of it.
import { Strip, hz } from './dsp.js';
import { PIPES } from './pipes.js';
import { STRUCK, room } from './struck.js';

export const STOPS = { ...PIPES, ...STRUCK };

/**
 * How the station is tuned: cents away from equal steps, by pitch class from C. The thirds round A are nearly pure, the
 * way an old organ has them, so chords sit still instead of shimmering. C sharp gets the purest third of all.
 */
export const TEMPER = [6, -12, -1, 4, 1, 8, -8, -1, -10, 0, 10, -3];

/** Which zone of a stop plays this note. */
export function zoneFor(stop, m) {
  const z = STOPS[stop].zones;
  if (z.length === 1) return z[0];
  let best = z[0];
  for (const k of z) if (Math.abs(k - m) <= Math.abs(best - m)) best = k;
  return best;
}

/** Make one tone. Returns { ch: [Float32Array, …], rate, loop: [from, to] | null } */
export function render(stop, zone) {
  const d = STOPS[stop];
  const s = new Strip({ rate: d.rate || 32000, attack: d.attack, loop: d.loop, len: d.len, seed: `${stop}/${zone}` });
  d.make(s, zone, hz(zone));
  return s.done(d.loud ?? -20, d);
}
export { room };

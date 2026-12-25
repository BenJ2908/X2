// Tries src/core/pace.js on imaginary machines and says where each ends up.   node tools/pace.mjs [--long]
import { Pace } from '../src/core/pace.js';

/** ms(scale, seconds) -> what one frame takes to draw; hz: what the screen can show; strict: a late frame waits for the next slot */
const MACHINES = {
  'strong desktop, 60 Hz': { ms: () => 6, hz: 60 },
  'strong desktop, 144 Hz': { ms: () => 5, hz: 144 },
  'fair laptop': { ms: (s) => 4 + 19 * s * s, hz: 60 },
  'fair laptop, strict slots': { ms: (s) => 4 + 19 * s * s, hz: 60, strict: true },
  'weak laptop': { ms: (s) => 6 + 40 * s * s, hz: 60 },
  'weak laptop, strict slots': { ms: (s) => 6 + 40 * s * s, hz: 60, strict: true },
  'far too weak': { ms: (s) => 12 + 110 * s * s, hz: 60, strained: true },
  'slow at everything but pixels': { ms: (s) => 44 + 2 * s * s, hz: 60, strained: true },
  'phone saving power (30 a second)': { ms: (s) => 5 + 9 * s * s, hz: 30 },
  'phone saving power for a minute only': { ms: (s) => 5 + 9 * s * s, hz: (t) => (t < 60 ? 30 : 60) },
  'fine, with a storm from 60 to 80 s': { ms: (s, t) => (t > 60 && t < 80 ? 8 + 24 * s * s : 3 + 9 * s * s), hz: 60 },
  'fine, with a hitch every two seconds': { ms: (s, t) => (t % 2 < 0.02 ? 90 : 7), hz: 60 },
};
const LENGTH = process.argv.includes('--long') ? 1200 : 240;
let bad = 0;
for (const [name, m] of Object.entries(MACHINES)) {
  let changes = 0;
  let strained = null;
  let t = 0;
  let slow = 0;
  const road = [];
  const p = new Pace((k) => (changes++, road.push(`${Math.round(t)}s ${k}`)), () => (strained = Math.round(t)));
  while (t < LENGTH) {
    const slot = 1000 / (typeof m.hz === 'function' ? m.hz(t) : m.hz);
    let ms = Math.max(slot, m.ms(p.scale, t));
    if (m.strict) ms = Math.ceil(ms / slot - 1e-6) * slot;
    ms *= 0.97 + 0.06 * Math.abs(Math.sin(t * 91.7)); // no two frames are quite alike
    t += ms / 1000;
    if (ms > 40) slow++;
    p.frame(ms);
  }
  const late = changes - road.filter((r) => parseInt(r) < LENGTH / 2).length;
  const ok = !!m.strained === (strained !== null) && late <= 4;
  bad += !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ends at ${p.scale}, ${p.ms.toFixed(1)} ms a frame, ${changes} changes (${late} in the second half)${strained === null ? '' : `, asks for a plainer finish after ${strained} s`}`);
  if (process.argv.includes('--road')) console.log('       ', road.slice(0, 24).join(', '));
}
process.exit(bad ? 1 : 0);

// Tries src/core/pace.js on imaginary machines and says where each ends up, and src/core/card.js on imaginary graphics cards.
//   node tools/pace.mjs [--long] [--road]
import { readFileSync } from 'node:fs';
import { suit } from '../src/core/card.js';
import { Pace } from '../src/core/pace.js';

/**
 * ms(scale, seconds) -> what one frame takes to draw; hz: what the screen can show; strict: a late frame waits for the next slot.
 * most: how far above 1 the screen lets it go; start: where it begins; end: [from, to], where it should be in the end
 */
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
  'good phone, room to 1.5': { ms: (s) => 3 + 4 * s * s, hz: 60, most: 1.5, end: [1.5, 1.5] },
  'good phone that begins there': { ms: (s) => 3 + 4 * s * s, hz: 60, most: 1.5, start: 1.5, end: [1.5, 1.5], calm: true },
  'phone with a little room': { ms: (s) => 3 + 9.5 * s * s, hz: 60, strict: true, most: 1.5, end: [1.1, 1.2] },
  'phone that gets hot after a minute': { ms: (s, t) => (t < 60 ? 3 + 5 * s * s : 6 + 11 * s * s), hz: 60, strict: true, most: 1.35, start: 1.35, end: [0.8, 1] },
  'phone saving power, with room': { ms: (s) => 4 + 5 * s * s, hz: 30, most: 1.35, end: [1, 1.35] },
  'begun much too soft': { ms: (s) => 4 + 8 * s * s, hz: 60, start: 0.6, end: [1, 1] },
  'begun much too sharp': { ms: (s) => 5 + 20 * s * s, hz: 60, strict: true, most: 1.5, start: 1.5, end: [0.6, 0.8] },
};
/** What the trial should find on known cards (the reckoning is in core/card.js), and which finish that should be. */
const CARDS = {
  'no card at all (SwiftShader)': { card: 5, screen: [1280, 720], want: 'low' },
  'UHD 620, 1920x1080 at 125 %': { card: 110, screen: [1536, 864], own: 1.25, want: 'low' },
  'Iris Xe, 1920x1080 at 125 %': { card: 480, screen: [1536, 864], own: 1.25, want: 'medium' },
  'GTX 1050, 1920x1080': { card: 530, screen: [1920, 1080], want: 'medium' },
  'RTX 3060, 1920x1080': { card: 3000, screen: [1920, 1080], want: 'high' },
  'RTX 3060, 4K at 150 %': { card: 3000, screen: [2560, 1440], own: 1.5, want: 'high' },
  'M1, MacBook Air': { card: 1000, screen: [1440, 900], own: 2, want: 'medium' },
  'M1 half asleep': { card: 550, screen: [1440, 900], own: 2, want: 'medium' },
  'M2, MacBook Air': { card: 1400, screen: [1470, 956], own: 2, want: 'high' },
  'M3, 27 inch 5K': { card: 1700, screen: [2560, 1440], own: 2, want: 'high' },
  'iPad 9 (A13)': { card: 270, screen: [1080, 810], own: 2, touch: true, want: 'low' },
  'iPad Pro (M1)': { card: 1000, screen: [1194, 834], own: 2, touch: true, want: 'medium' },
  'iPhone 8 (A11)': { card: 150, screen: [667, 375], own: 2, touch: true, want: 'low' },
  'iPhone XR (A12)': { card: 210, screen: [896, 414], own: 2, touch: true, want: 'low' },
  'iPhone 11 (A13)': { card: 270, screen: [896, 414], own: 2, touch: true, want: 'medium' },
  'iPhone 12 (A14)': { card: 340, screen: [844, 390], own: 3, touch: true, want: 'medium' },
  'iPhone 14 (A15)': { card: 450, screen: [844, 390], own: 3, touch: true, want: 'medium' },
  'iPhone 15 Pro (A17)': { card: 600, screen: [852, 393], own: 3, touch: true, want: 'medium' },
  'Adreno 610': { card: 50, screen: [851, 393], own: 2.75, touch: true, want: 'low' },
  'Adreno 650': { card: 230, screen: [915, 412], own: 2.6, touch: true },
  'Adreno 740': { card: 470, screen: [780, 360], own: 3, touch: true, want: 'medium' },
  'Mali G78': { card: 220, screen: [914, 411], own: 2.6, touch: true },
  'Adreno 740 with 2 GB': { card: 470, screen: [780, 360], own: 3, touch: true, mem: 2, want: 'low' },
};
const LENGTH = process.argv.includes('--long') ? 1200 : 240;
let bad = 0;

function drive(m) {
  let changes = 0;
  let strained = null;
  let t = 0;
  const road = [];
  const p = new Pace((k) => (changes++, road.push(`${Math.round(t)}s ${k}`)), () => (strained = Math.round(t)), m.start);
  p.most = m.most ?? 1;
  while (t < LENGTH) {
    const slot = 1000 / (typeof m.hz === 'function' ? m.hz(t) : m.hz);
    let ms = Math.max(slot, m.ms(p.scale, t));
    if (m.strict) ms = Math.ceil(ms / slot - 1e-6) * slot;
    ms *= 0.97 + 0.06 * Math.abs(Math.sin(t * 91.7)); // no two frames are quite alike
    t += ms / 1000;
    p.frame(ms);
  }
  return { p, changes, strained, road, late: changes - road.filter((r) => parseInt(r) < LENGTH / 2).length };
}
const verdict = (ok, text, road) => {
  bad += !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`);
  if (process.argv.includes('--road')) console.log('       ', road.slice(0, 24).join(', '));
};
for (const [name, m] of Object.entries(MACHINES)) {
  const { p, changes, strained, road, late } = drive(m);
  const there = !m.end || (p.scale >= m.end[0] - 0.001 && p.scale <= m.end[1] + 0.001);
  const ok = !!m.strained === (strained !== null) && late <= 4 && there && !(m.calm && changes);
  const more = strained === null ? '' : `, asks for a plainer finish after ${strained} s`;
  verdict(ok, `${name}: ends at ${p.scale}, ${p.ms.toFixed(1)} ms a frame, ${changes} changes (${late} in the second half)${more}`, road);
}

// the cards: which finish, how sharp the first picture is, and where the pace takes it if the reckoning is right or 40 % too rosy
const source = readFileSync(new URL('../src/core/engine.js', import.meta.url), 'utf8');
const TIERS = new Function(`return ${/export const TIERS = (\{[\s\S]*?\n\});/.exec(source)[1]}`)();
const WORDS = { low: 'Plain', medium: 'Good', high: 'Best' };
for (const [name, c] of Object.entries(CARDS)) {
  const area = c.screen[0] * c.screen[1];
  const own = c.own || 1;
  const got = suit(c.card, { area, own, touch: !!c.touch, mem: c.mem }, TIERS);
  const room = Math.min(own, Math.sqrt(2.6e6 / area));
  const asked = Math.min(room, TIERS[got.name].dpr);
  const most = Math.max(1, Math.min(TIERS[got.name].most || 1, room / asked));
  const ends = [1, 1.4].map((off) => drive({ ms: (s) => 2 + got.ms * off * s * s, hz: 60, most, start: got.start }));
  const size = (k) => `${Math.round(c.screen[0] * asked * k)}x${Math.round(c.screen[1] * asked * k)}`;
  const ok = (!c.want || c.want === got.name) && (c.card < 20 || ends.every((e) => e.strained === null && e.late <= 4));
  const road = ends.flatMap((e) => ['|', ...e.road]);
  verdict(ok, `${name}: ${c.card} -> ${WORDS[got.name]} at ${got.start}, ${size(got.start)}, ${(got.ms * got.start ** 2).toFixed(1)} ms; the pace leaves it at ${ends[0].p.scale}, or ${ends[1].p.scale} if it is slower than reckoned`, road);
}
process.exit(bad ? 1 : 0);

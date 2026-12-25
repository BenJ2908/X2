// What comes out of the dust, and when. Plain data, shared by Watch Three, the side job and the tests.
//
// A script is a flat list, read from the top:
//   { wave: 'moths', breath: 3, music: 'fight' }     a new wave: waits for an empty sky, lets everybody breathe, and is where
//                                                    the gun goes back to if the battery is lost
//   { gate: 2, breath: 1 }                           wait until no more than 2 are left, then start the clock from 0 again
//   { t: 0, call: 'moths', from: [38, 26, 2600], n: 15 }   a glint in the dust and the event 'call', before anything can be hit
//   { t: 9, say: 'anything' }                        the event 'say' { id: 'anything' }, for the level's own use
//   { t: 4, kind: 'moth', n: 5, from: […], … }       something comes; what each kind understands is below
// t is seconds after the wave began or the last gate opened. Places are bearings from the gun, [azimuth, elevation, metres]:
// degrees, azimuth 0 straight out over the roof and positive to the left, as the numbers on the sill run.
//
//   drogue   from, to, speed, hp                      canvas on a string; comes round again if it is missed
//   moth     n, from, at, pack, every, side           gathers at `at`, then `pack` of them peel off every `every` seconds
//                                                     side: 1 from the left, -1 from the right, 0 either
//   bomber   n, from, to, speed                       a line astern; lets go of its mutes when it is overhead
//   tender   from, to (a street, below), speed, hp    goes for the lamps, not for you
//   mine     n, from, spread [az, el, metres], speed  felt balls; only the light in the middle counts
//   rest     from, at, order, open, hp                the Long Rest: order is the lids, 1 to 6 from the bow
import { makeRng } from '../../core/util.js';

/**
 * The streets that can be seen from the gun, by the names the lines use. `i` is the backdrop's number for the district,
 * `at` where a tender drinks.
 */
export const STREETS = {
  candlewick: { i: 8, name: 'Candlewick', at: [-46, 3, 640] },
  tallow: { i: 10, name: 'Tallow Street', at: [44, 3, 680] },
  reedham: { i: 9, name: 'Reedham', at: [-3, 4, 540] },
};

/** Three practice drogues. Nothing here can hurt anybody. */
export const drill = [
  { wave: 'drill', breath: 0.6, music: 'work' },
  { t: 0, call: 'drogue', from: [40, 12, 620] },
  { t: 0.4, kind: 'drogue', from: [46, 11, 520], to: [-52, 13, 470], speed: 26, hp: 3 },
  { gate: 0, breath: 1.4 },
  { t: 0, call: 'drogue', from: [-58, 20, 900] },
  { t: 0.4, kind: 'drogue', from: [-62, 18, 800], to: [58, 30, 640], speed: 44, hp: 3 },
  { gate: 0, breath: 1.4 },
  { t: 0, call: 'drogue', from: [72, 14, 1700] }, // out of the dust beside Tacet, so that the gun has to look that way
  { t: 0.4, kind: 'drogue', from: [76, 17, 1300], to: [-44, 12, 520], speed: 66, hp: 3 },
];

/** Fifteen, high left. */
export const moths = [
  { wave: 'moths', breath: 1.6, music: 'fight' },
  { t: 0, call: 'moths', from: [40, 27, 2700], n: 15 },
  { t: 2.8, kind: 'moth', n: 4, from: [40, 27, 2500], at: [24, 18, 400], pack: 1, every: 2.6, side: 1 },
  { gate: 1, breath: 1.6 },
  { t: 0, call: 'moths', from: [-30, 24, 2600], n: 5 },
  { t: 2, kind: 'moth', n: 5, from: [-34, 24, 2400], at: [-21, 16, 390], pack: 2, every: 3.1, side: -1 },
  { gate: 1, breath: 2 },
  { t: 0, call: 'moths', from: [12, 40, 2600], n: 6 },
  { t: 2, kind: 'moth', n: 6, from: [16, 42, 2400], at: [4, 27, 420], pack: 3, every: 3.6, side: 0 },
];

/** A line of three that has to be led, and the moths that come with it. */
export const bombers = [
  { wave: 'bombers', breath: 2.4, music: 'fight' },
  { t: 0, call: 'bombers', from: [68, 11, 2600], n: 3 },
  { t: 2.4, kind: 'bomber', n: 3, from: [74, 10, 1700], to: [-82, 13, 2000], speed: 92 },
  { t: 8, kind: 'moth', n: 3, from: [-40, 20, 2400], at: [-26, 18, 410], pack: 1, every: 3.4, side: -1 },
  { gate: 1, breath: 1.4 },
  { t: 0, call: 'bombers', from: [-62, 12, 2600], n: 3 },
  { t: 2, kind: 'bomber', n: 3, from: [-70, 11, 1700], to: [80, 14, 2000], speed: 104 },
  { t: 6, kind: 'moth', n: 4, from: [34, 24, 2400], at: [20, 20, 410], pack: 2, every: 3.8, side: 1 },
];

/** Three blunt ships that are not coming for you. */
export const tenders = [
  { wave: 'tenders', breath: 2.4, music: 'tense' },
  { t: 0, call: 'tenders', from: [-14, 8, 3600], n: 3 },
  { t: 2.6, kind: 'tender', from: [-30, 7, 2700], to: 'candlewick', speed: 60 },
  { t: 13, kind: 'moth', n: 3, from: [30, 26, 2400], at: [16, 20, 410], pack: 1, every: 3.6, side: 1 },
  { t: 19, kind: 'tender', from: [24, 9, 2700], to: 'tallow', speed: 64 },
  { t: 30, kind: 'mine', n: 3, from: [-12, 10, 620], spread: [26, 7, 90], speed: 15 },
  { t: 37, kind: 'tender', from: [-6, 14, 2700], to: 'reedham', speed: 62 },
  { t: 46, kind: 'moth', n: 3, from: [-38, 28, 2400], at: [-22, 20, 410], pack: 1, every: 3.4, side: -1 },
];

/** The Long Rest. */
export const rest = [
  { wave: 'rest', breath: 3, music: 'tense' },
  { t: 0, kind: 'rest', from: [20, 9, 6200], at: [3, 11, 800], order: [2, 5, 1, 4, 6, 3], open: 2.6, hp: 9 },
];

export const SCRIPTS = { drill, moths, bombers, tenders, rest };

/** One list from a name, a list of names, or a list of entries. */
export function scriptOf(waves) {
  const list = [waves].flat();
  return list.flatMap((w) => {
    if (typeof w !== 'string') return [w];
    if (!SCRIPTS[w]) throw new Error(`No turret script "${w}": ${Object.keys(SCRIPTS).join(', ')}`);
    return SCRIPTS[w];
  });
}

const flock = (r, t, n, k, side = r.sign()) => {
  const az = side * r.range(18, 44);
  const el = r.range(17, 34);
  return {
    t,
    kind: 'moth',
    n,
    from: [az * 1.3, el + 5, 2400],
    at: [az * 0.75, el, r.range(380, 470)],
    pack: Math.min(4, 1 + Math.floor(k / 2.5)),
    every: Math.max(2.4, 4 - k * 0.12),
    side: r.chance(0.3) ? 0 : side,
  };
};
const line = (r, t, n, k) => {
  const s = r.sign();
  return {
    t,
    kind: 'bomber',
    n,
    from: [s * r.range(66, 78), r.range(9, 13), 1700],
    to: [-s * r.range(74, 84), r.range(11, 16), 2000],
    speed: 90 + k * 3,
  };
};
const boat = (r, t, to) => ({
  t,
  kind: 'tender',
  from: [STREETS[to].at[0] * 0.6 + r.range(-12, 12), r.range(6, 14), 2700],
  to,
  speed: r.range(60, 72),
});
const balls = (r, t, n) => ({ t, kind: 'mine', n, from: [r.range(-20, 20), r.range(8, 16), 640], spread: [30, 8, 110], speed: 15 });

/**
 * Wave k (from 1) of the endless side job: a new idea about every other wave, everything a little quicker each time, and
 * the Long Rest every tenth.
 */
export function survival(k) {
  const r = makeRng(k * 7919 + 17);
  const w = { wave: `wave ${k}`, n: k, breath: k === 1 ? 1.6 : 4, music: 'fight' };
  if (k % 10 === 0) return [w, { ...rest[1], order: r.shuffle([1, 2, 3, 4, 5, 6]), hp: 8 + Math.floor(k / 10) }];
  const more = Math.floor(k / 2);
  const first = flock(r, 2.4, Math.min(12, 3 + more), k);
  const out = [w, { t: 0, call: 'moths', from: [first.from[0], first.from[1], 2700], n: first.n }, first];
  const street = r.shuffle(Object.keys(STREETS));
  const kind = k % 5;
  if (kind === 2) out.push({ t: 6, call: 'bombers', from: [0, 24, 3000], n: 2 }, line(r, 8, Math.min(5, 2 + Math.floor(k / 5)), k));
  if (kind === 3) out.push(balls(r, 6, Math.min(8, 3 + Math.floor(k / 3))));
  if (kind === 4) out.push({ t: 5, call: 'tenders', from: [0, 9, 3400], n: 1 }, boat(r, 7, street[0]));
  if (kind === 4 && k > 6) out.push(boat(r, 16, street[1]));
  if (kind === 0) out.push(line(r, 9, 3, k), boat(r, 6, street[0]), balls(r, 14, 3));
  if (k > 3) out.push(flock(r, 14, Math.min(10, 2 + Math.floor(k / 3)), k));
  if (k > 7) out.push(flock(r, 24, Math.min(10, Math.floor(k / 3)), k));
  return out.sort((a, b) => (a.t ?? -1) - (b.t ?? -1));
}

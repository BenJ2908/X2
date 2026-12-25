// Numbers for everything the player carries, and the parts Pell sells for it.
// Angles are radians, distances metres, times seconds, damage points out of an ordinary boarder's sixty or so.

/** Order on the belt, whatever order they were found in. */
export const ORDER = ['carbine', 'shutter', 'bell', 'reed', 'chorus'];

/**
 * mag, spare (handed over with a new gun), most (that can be carried), pick (in one box of ammunition)
 * spread { hip, aim, bloom (added by each shot), most, move, back (how fast it settles) }
 * kick   { z, p, y, r (the gun: push, pitch, and random yaw and roll), cam, side (the view), climb (that stays) }
 * aimIn  seconds to bring it up to the eye     zoom   degrees taken off the view when it is there
 */
export const DEFS = {
  key: {
    label: 'Pitch key',
    mag: 0,
    quiet: true,
    dmg: 45,
    reach: 2.35,
    aimIn: 0.2,
    zoom: 0,
    spread: { hip: 0, aim: 0, bloom: 0, most: 0, move: 0, back: 8 },
  },
  carbine: {
    label: 'Pressure carbine',
    mag: 28,
    spare: 112,
    most: 196,
    pick: 28,
    rate: 8.5,
    dmg: 17,
    crit: 1.9,
    range: 95,
    falloff: [20, 55, 0.55],
    push: 0.9,
    aimIn: 0.17,
    zoom: 20,
    reload: 1,
    spread: { hip: 0.017, aim: 0.0022, bloom: 0.0042, most: 0.03, move: 0.014, back: 5.5 },
    kick: { z: 0.95, p: 0.5, y: 0.32, r: 0.8, cam: 0.2, side: 0.09, climb: 0.0021 },
  },
  shutter: {
    label: 'Shutter gun',
    mag: 6,
    spare: 18,
    most: 36,
    pick: 6,
    rate: 1.22,
    dmg: 11,
    pellets: 10,
    crit: 1.5,
    range: 40,
    falloff: [6, 22, 0.22],
    push: 0.75,
    aimIn: 0.2,
    zoom: 16,
    reload: 1,
    cone: [0.062, 0.044], // hip, aimed
    spread: { hip: 0.004, aim: 0.0, bloom: 0, most: 0, move: 0.006, back: 5 },
    kick: { z: 2.9, p: 2.5, y: 0.5, r: 1.6, cam: 0.95, side: 0.22, climb: 0.008 },
  },
  bell: {
    label: 'Bell-caster',
    mag: 4,
    spare: 8,
    most: 16,
    pick: 4,
    rate: 1.35,
    dmg: 95,
    direct: 30,
    radius: 4.2,
    speed: 27,
    gravity: 12,
    push: 9,
    aimIn: 0.24,
    zoom: 16,
    reload: 1,
    spread: { hip: 0.007, aim: 0, bloom: 0, most: 0, move: 0.008, back: 4 },
    kick: { z: 2.6, p: 2.9, y: 0.35, r: 2.2, cam: 0.8, side: 0.15, climb: 0.006 },
  },
  reed: {
    label: 'Long reed',
    mag: 5,
    spare: 15,
    most: 30,
    pick: 5,
    rate: 1.15,
    dmg: 140,
    crit: 2.5,
    charge: 0.7,
    pierce: 1,
    range: 320,
    push: 5,
    scope: true,
    fov: [8, 16],
    sway: 1,
    breath: 3.4,
    aimIn: 0.28,
    zoom: 14,
    reload: 1,
    spread: { hip: 0.012, aim: 0.0002, bloom: 0, most: 0, move: 0.012, back: 4 },
    kick: { z: 3.6, p: 1.9, y: 0.4, r: 1.5, cam: 1.25, side: 0.2, climb: 0.006 },
  },
  chorus: {
    label: 'Chorus',
    mag: 0,
    heat: true,
    dps: [60, 210],
    chord: 2, // seconds to the full chord
    hot: 5.2, // seconds from cold to boiling over
    cool: 0.26, // a second, once it has been left alone for a moment
    range: 38,
    push: 0.35,
    aimIn: 0.26,
    zoom: 14,
    reload: 1,
    spread: { hip: 0.004, aim: 0.0015, bloom: 0, most: 0, move: 0, back: 4 },
    kick: { z: 0.35, p: 0.12, y: 0.3, r: 0.4, cam: 0.035, side: 0.05, climb: 0 },
  },
};
export const CLAPPER = { most: 3, dmg: 120, radius: 5, push: 11, fuse: 2.6, speed: 15.5, gravity: 13, bounce: 2, small: 0 };
export const RING = { every: 12, radius: 9, dmg: 14, push: 5.5, reveal: 27, shows: 5, near: 0 };
export const VEST = { shield: 50, hp: 100, mend: 4.5 };

/**
 * Pell's counter. UPGRADES[id] = { name, tiers: [{ name, line, price, fx }] }, bought in order; save.data.up[id] is how many.
 * fx replaces the numbers above, so nothing has to be done when one is bought except raise the count and save.
 */
export const UPGRADES = {
  carbine: {
    name: 'Pressure carbine',
    tiers: [
      {
        name: 'Long cylinder',
        line: 'Thirty-six to the cylinder instead of twenty-eight.',
        price: 11,
        fx: { mag: 36, spare: 144, most: 252, pick: 36 },
      },
      { name: 'Oiled valves', line: 'A fifth quicker, and a third less kick.', price: 20, fx: { rate: 10.2, steady: 0.66 } },
      { name: 'Octave coupler', line: 'Every fourth shot sounds twice, and counts twice.', price: 34, fx: { octave: 4 } },
    ],
  },
  shutter: {
    name: 'Shutter gun',
    tiers: [
      { name: 'Waxed slide', line: 'Pumps and loads a third faster.', price: 11, fx: { rate: 1.55, reload: 1.34 } },
      {
        name: 'Narrow louvres',
        line: 'Keeps the shot together, and keeps it going.',
        price: 20,
        fx: { cone: [0.045, 0.031], falloff: [9, 28, 0.3] },
      },
      { name: 'Full stop', line: 'Fourteen pellets to the shell instead of ten.', price: 34, fx: { pellets: 14 } },
    ],
  },
  bell: {
    name: 'Bell-caster',
    tiers: [
      { name: 'Deep casting', line: 'The burst reaches most of a metre further.', price: 13, fx: { radius: 5 } },
      { name: 'Quick drum', line: 'Changes drums in two thirds of the time. Room for four more.', price: 22, fx: { reload: 1.5, most: 20 } },
      { name: 'Echo', line: 'Half a second later, it happens again.', price: 36, fx: { echo: 0.55 } },
    ],
  },
  reed: {
    name: 'Long reed',
    tiers: [
      { name: 'Shaved cane', line: 'Winds up in under half a second.', price: 13, fx: { charge: 0.42 } },
      { name: 'Cork cheek', line: 'Sways half as much. Hold your breath twice as long.', price: 22, fx: { sway: 0.5, breath: 7 } },
      { name: 'Overblown', line: 'Goes through four people instead of two.', price: 36, fx: { pierce: 3 } },
    ],
  },
  ring: {
    name: 'The Ring',
    tiers: [
      { name: 'Trued shank', line: 'Settles in nine seconds instead of twelve.', price: 12, fx: { every: 9 } },
      { name: 'Wide shoulder', line: 'Carries twelve metres instead of nine.', price: 22, fx: { radius: 12, reveal: 36 } },
      { name: 'Sympathetic strings', line: 'Shows people for nine seconds, and floors the nearest.', price: 36, fx: { shows: 9, near: 60 } },
    ],
  },
  vest: {
    name: 'Vest',
    tiers: [
      { name: 'Second layer', line: 'Half as much padding again.', price: 12, fx: { shield: 75 } },
      { name: 'Quilted back', line: 'Starts to mend two seconds sooner.', price: 20, fx: { mend: 2.5 } },
      { name: 'Whalebone', line: 'Twice the padding you came with, and steadier legs.', price: 34, fx: { shield: 100, hp: 125 } },
    ],
  },
  clapper: {
    name: 'Clapper pouch',
    tiers: [
      { name: 'Deeper pouch', line: 'Room for five instead of three.', price: 10, fx: { most: 5 } },
      { name: 'Heavy tongue', line: 'Bursts a metre and a half wider.', price: 20, fx: { radius: 6.5 } },
      { name: 'Peal', line: 'Throws out three small ones when it goes.', price: 34, fx: { small: 3 } },
    ],
  },
};

const BASE = { ...DEFS, clapper: CLAPPER, ring: RING, vest: VEST };
/** Numbers for one thing with the first `n` of its upgrades fitted. */
export function fitted(id, n = 0) {
  const tiers = UPGRADES[id]?.tiers || [];
  return Object.assign({}, BASE[id], ...tiers.slice(0, n).map((t) => t.fx));
}
/** A small number that changes whenever anything has been bought. */
export function bought(up) {
  let n = 0;
  for (const id in UPGRADES) n = n * 4 + Math.min(3, up?.[id] | 0);
  return n;
}

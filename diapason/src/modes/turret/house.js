// The gun-house as a room: a drum of bottle-green tile eleven metres across that the cupola stands on. Call it in a level's
// build(); put a Battery at the same place in setup(). It leaves a doorway at the back, behind the seat.
//
//   const h = gunHouse(b, L, { at: [0, 0, 0], yaw: 0, name: 'gunhouse', door: 'blind' })
//     yaw    which way azimuth 0 faces; the doorway is opposite
//     door   'open' leaves a hole 1.5 by 2.1 for the level's own passage; 'blind' fills it with a shut steel door
//     cell   false if the level has already made a cell for it
//   returns { foot: [x, y, z, yaw] } where to stand to climb into the seat, facing it
import { sign, globe } from '../../gfx/kit.js';
import { GEO } from './models.js';

const TAU = Math.PI * 2;
const R = GEO.room;
const TOP = GEO.wall;
const DOOR = Math.asin(0.78 / R);

/** fn(x, z, ry) at an azimuth from the front, positive left; ry turns +z to face the middle. */
const about = (az, r, fn) => fn(-Math.sin(az) * r, -Math.cos(az) * r, az);
const deg = (d) => (d * Math.PI) / 180;

export function gunHouse(b, L, o = {}) {
  const at = o.at || [0, 0, 0];
  const yaw = o.yaw || 0;
  const name = o.name || 'gunhouse';
  if (o.cell !== false) {
    const [x, y, z] = at;
    L.cell(name, {
      box: [x - 8, y - 0.6, z - 8, x + 8, y + 9.5, z + 8],
      sky: true,
      probe: [x, y + 3.4, z + 1],
      reverb: 'hall',
      label: o.label || 'Battery Six',
    });
  }
  const put = (fn) => (o.cell !== false ? b.inCell(name, fn) : fn());
  put(() =>
    b.at({ x: at[0], y: at[1], z: at[2], ry: yaw }, () => {
      deck(b);
      wall(b, o);
      racks(b);
      outside(b, o);
      words(b);
    }),
  );
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { foot: [at[0] + 3.1 * s, at[1], at[2] + 3.1 * c, yaw] };
}

function deck(b) {
  const ring = (r0, r1, y, mat, o) =>
    b.lathe(mat, {
      profile: [
        [r1, y],
        [r0, y],
      ],
      seg: 56,
      ...o,
    });
  ring(4.42, R, 0, 'tile', { tint: 'ivory', vseg: 0.6 });
  ring(4.3, 4.42, 0.006, 'brass', { vseg: 99 });
  ring(2.98, 4.3, 0, 'tread', { tint: 'slate', vseg: 0.7 });
  ring(2.9, 2.98, 0.012, 'brass', { vseg: 99 });
  // the well the ring turns in
  b.cyl('iron', { at: [0, -0.2, 0], r: 2.98, h: 0.21, seg: 40, tint: 'ink', bevel: 0 });
  b.wall({ at: [0, -0.3, 0], size: [R * 2 + 0.5, 0.3, R * 2 + 0.5], shot: false, noBake: true });
  // a person's foot steps up 0.14 at the most
  for (const [w, d] of [[4.1, 4.1], [5.7, 1.9], [1.9, 5.7]]) b.wall({ at: [0, 0, 0], size: [w, 0.13, d], shot: false }); // prettier-ignore
  b.wall({ at: [0, 0.13, -0.05], size: [2.6, 3.23, 3.9] });
}

function wall(b, o) {
  const arc = [DOOR, TAU - DOOR];
  const seg = 58;
  const go = (mat, profile, x) => b.lathe(mat, { arc, seg, profile, ...x });
  go(
    'tile',
    [
      [R, 1.08],
      [R, 0.16],
    ],
    { tint: 'bottle', vseg: 0.5 },
  );
  go(
    'enamel',
    [
      [R - 0.03, 0.16],
      [R - 0.05, 0.14],
      [R - 0.05, 0],
    ],
    { tint: 'ink', vseg: 99 },
  );
  go(
    'brass',
    [
      [R, 1.13],
      [R - 0.045, 1.12],
      [R - 0.05, 1.1],
      [R - 0.045, 1.08],
      [R, 1.07],
    ],
    { vseg: 99 },
  );
  go(
    'enamel',
    [
      [R, 2.02],
      [R, 1.13],
    ],
    { tint: 'bone', vseg: 0.45 },
  );
  // the race: the cupola runs on this
  const full = { seg: 72, vseg: 99 };
  b.lathe('steel', {
    profile: [
      [5.78, 2.19],
      [5.16, 2.19],
      [5.14, 2.17],
      [5.14, 2.06],
      [5.2, 2.02],
      [R + 0.02, 2.02],
    ],
    ...full,
  });
  b.torus('brass', { at: [0, 2.115, 0], R: 5.14, r: 0.022, seg: 72, tubeSeg: 5 });
  for (let i = 0; i < 24; i++) {
    const az = (i / 24) * TAU + deg(7.5);
    if (Math.abs(Math.abs(az - Math.PI) % TAU) < DOOR * 1.4) continue;
    about(az, R - 0.03, (x, z, ry) => {
      b.box('enamel', { at: [x, 1.12, z], ry, size: [0.11, 0.9, 0.07], tint: 'oxide', bevel: 0.015, skip: 'z-' });
      b.sphere('brass', { at: [x * 0.99, 1.2, z * 0.99], r: 0.018, seg: 6, rings: 4 });
      b.sphere('brass', { at: [x * 0.99, 1.88, z * 0.99], r: 0.018, seg: 6, rings: 4 });
    });
  }
  const n = 18;
  for (let i = 0; i < n; i++) {
    const az = ((i + 0.5) / n) * TAU;
    about(az, R + 0.12, (x, z, ry) => {
      if (Math.abs(az - Math.PI) > DOOR + 0.12) b.wall({ at: [x, 0, z], ry, size: [2.05, 6, 0.2] });
    });
  }
  about(Math.PI, R + 0.02, (x, z) => {
    for (const s of [-1, 1]) {
      b.box('enamel', { at: [x + s * 0.83, 0, z], size: [0.16, 2.06, 0.3], tint: 'oxide', bevel: 0.03, solid: true });
      b.box('brass', { at: [x + s * 0.74, 0, z - 0.1], size: [0.02, 2.02, 0.05], bevel: 0.005 });
    }
    b.box('enamel', { at: [x, 1.98, z + 0.02], size: [1.5, 0.05, 0.26], tint: 'oxide', bevel: 0.01 });
    if (o.door === 'open') return;
    b.box('steel', { at: [x, 0, z + 0.02], size: [1.5, 1.98, 0.08], tint: 'celadon', bevel: 0.01, solid: true });
    for (const y of [0.4, 1.0, 1.6]) b.box('steel', { at: [x, y, z - 0.03], size: [1.3, 0.08, 0.04], tint: 'celadon', bevel: 0.012 });
    b.cyl('brass', { at: [x + 0.55, 1.02, z - 0.07], rot: [Math.PI / 2, 0, 0], r: 0.05, h: 0.05, seg: 12 });
  });
}

function racks(b) {
  const shell = [
    [0, 0],
    [0.052, 0],
    [0.056, 0.01],
    [0.05, 0.03],
    [0.05, 0.34],
    [0.036, 0.42],
    [0.036, 0.46],
    [0.03, 0.5],
    [0, 0.56],
  ];
  for (const d of [58, 96, -58, -96]) {
    const az = deg(d);
    about(az, R - 0.2, (x, z, ry) =>
      b.at({ x, y: 0, z, ry }, () => {
        b.box('walnut', { at: [0, 0.34, 0], size: [1.5, 0.05, 0.3], bevel: 0.012 });
        b.box('walnut', { at: [0, 1.02, -0.06], size: [1.5, 0.05, 0.2], bevel: 0.012 });
        b.box('brass', { at: [0, 0.74, 0.13], size: [1.5, 0.03, 0.02], bevel: 0.006 });
        for (const s of [-1, 1]) b.box('enamel', { at: [s * 0.77, 0, 0], size: [0.05, 1.14, 0.34], tint: 'oxide', bevel: 0.012 });
        for (let i = 0; i < 9; i++)
          if ((i * 7 + d) % 5) b.lathe('brass', { at: [-0.62 + i * 0.155, 0.39, 0.02], profile: shell, seg: 10, vseg: 99 });
        b.wall({ at: [0, 0, 0], size: [1.6, 1.15, 0.36] });
      }),
    );
  }
  // the hoist: shells come up here when the chain is in the mood
  about(deg(138), R - 0.36, (x, z, ry) =>
    b.at({ x, y: 0, z, ry }, () => {
      b.box('enamel', { size: [0.95, 1.9, 0.6], tint: 'oxide', bevel: 0.04, solid: true });
      b.box('iron', { at: [0, 0.42, 0.29], size: [0.62, 0.62, 0.04], tint: 'ink', bevel: 0.01 });
      for (let i = 0; i < 3; i++) b.lathe('brass', { at: [-0.18 + i * 0.18, 0.46, 0.3], profile: shell, seg: 10, vseg: 99 });
      b.box('brass', { at: [0, 0.38, 0.33], size: [0.7, 0.04, 0.12], bevel: 0.01 });
      b.torus('brass', { at: [0.32, 1.42, 0.36], rot: [Math.PI / 2, 0, 0], R: 0.14, r: 0.016, seg: 20, tubeSeg: 6 });
      b.cyl('steel', { at: [0.32, 1.42, 0.28], rot: [Math.PI / 2, 0, 0], r: 0.02, h: 0.1, seg: 8 });
      sign(b, 'SHELLS UP.\nNOTHING ELSE UP.', { at: [-0.12, 1.3, 0.305], h: 0.26, w: 0.6 });
    }),
  );
  // a bench with a lid, and somebody's coat over the end of it
  about(deg(-140), R - 0.34, (x, z, ry) =>
    b.at({ x, y: 0, z, ry }, () => {
      b.box('walnut', { size: [1.6, 0.42, 0.46], bevel: 0.02, solid: true });
      b.box('leather', { at: [0, 0.42, 0], size: [1.62, 0.07, 0.48], tint: 'oxblood', bevel: 0.025 });
      b.box('cloth', { at: [0.62, 0.4, 0.05], size: [0.36, 0.11, 0.52], tint: 'mustard', bevel: 0.04 });
    }),
  );
  for (const d of [36, 78, 118, -36, -78, -118, 160, -160])
    about(deg(d), R - 0.34, (x, z) => globe(b, { at: [x, 1.76, z], r: 0.11, stem: 0.1, power: 2.6, range: 6, glow: 3 }));
}

/** The ledge outside, so that the glass does not stand on nothing. */
function outside(b, h) {
  const gap = Math.asin(1.3 / 7.4); // an open doorway has the level's own passage behind it
  const arc = h.door === 'open' ? [gap, TAU - gap] : undefined;
  const o = { seg: 48, vseg: 1, arc };
  b.lathe('hull', {
    profile: [
      [7.35, 0.6],
      [7.45, 1.86],
      [7.4, 1.95],
      [5.72, 2.0],
    ],
    tint: 'oxide',
    ...o,
  });
  b.lathe('brass', { profile: [[7.47, 1.94], [7.42, 1.99], [7.37, 1.94], [7.42, 1.89]], ...o }); // prettier-ignore
  for (const y of [2.42, 2.86]) b.torus('steel', { at: [0, y, 0], R: 7.36, r: 0.02, seg: 48, tubeSeg: 4 });
  for (let i = 0; i < 24; i++)
    about(((i + 0.5) / 24) * TAU, 7.36, (x, z) => b.cyl('steel', { at: [x, 1.93, z], r: 0.022, h: 0.95, seg: 6, bevel: 0 }));
}

function words(b) {
  // bearings, every thirty degrees, where the gunner can see them over the race
  for (let i = 0; i < 12; i++) {
    const text = String((360 - i * 30) % 360).padStart(3, '0');
    about(deg(i * 30), 5.12, (x, z, ry) => sign(b, text, { at: [x, 2.045, z], ry, h: 0.12, w: 0.3 }));
  }
  const say = (d, text, y, o, r = R - 0.012) => about(deg(d), r, (x, z, ry) => sign(b, text, { at: [x, y, z], ry, ...o }));
  say(16, 'BATTERY SIX', 1.42, { h: 0.3 });
  say(-16, 'SPEAK UP', 1.42, { h: 0.3 });
  say(118, 'MIND THE BREECH.\nIT DOES NOT MIND YOU.', 1.3, { h: 0.36 });
  say(-117, 'THE CHAIR TURNS', 1.4, { h: 0.24 });
  say(165.3, 'HAVE YOU GOT\nYOUR EARS?', 1.42, { h: 0.26, w: 0.76 }, R - 0.04); // beside the doorway, not across it
}

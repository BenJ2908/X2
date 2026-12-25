// Things that are only found in the Echo: the soup trolley, the plan of the rings, a noticeboard's worth of paper.
import { sign } from '../../gfx/kit.js';
import { ROOMS } from './map.js';

/** A tea trolley, 0.9 long and 0.5 wide, handle at local +x. Static or in a ModelBuilder. o: { cloth, soup } */
export function trolley(b, o = {}) {
  const L = 0.9;
  const W = 0.5;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      b.cyl('steel', { at: [sx * (L / 2 - 0.04), 0.1, sz * (W / 2 - 0.04)], r: 0.013, h: 0.76, seg: 7 });
      b.cyl('rubber', { at: [sx * (L / 2 - 0.04), 0.05, sz * (W / 2 - 0.04) + 0.014], rot: [Math.PI / 2, 0, 0], r: 0.05, h: 0.028, seg: 10, tint: 'ink' });
    }
  for (const y of [0.24, 0.8]) b.box('enamel', { at: [0, y, 0], size: [L, 0.03, W], tint: 'cream', bevel: 0.01 });
  b.tube('steel', { r: 0.012, bend: 0.06, radial: 7, path: [[L / 2 - 0.04, 0.8, -W / 2 + 0.04], [L / 2 + 0.12, 0.95, -W / 2 + 0.04], [L / 2 + 0.12, 0.95, W / 2 - 0.04], [L / 2 - 0.04, 0.8, W / 2 - 0.04]] }); // prettier-ignore
  if (o.cloth) {
    b.box('cloth', { at: [0, 0.835, 0], size: [L * 0.96, 0.012, W + 0.05], tint: 'cream', bevel: 0.004 });
    for (const s of [-1, 1]) b.box('cloth', { at: [0, 0.3, s * (W / 2 + 0.02)], size: [L * 0.96, 0.54, 0.012], tint: 'cream', bevel: 0.004, seg: 0.4 });
  }
  if (o.soup) {
    b.at({ x: -0.12, y: 0.85, z: 0 }, () => {
      b.lathe('enamel', { tint: 'bone', seg: 16, profile: [[0, 0.004], [0.05, 0], [0.056, 0.012], [0.115, 0.05], [0.13, 0.075], [0.122, 0.075], [0.1, 0.05], [0, 0.02]] }); // prettier-ignore
      b.box('steel', { at: [0.2, 0, 0.03], ry: 0.3, size: [0.03, 0.008, 0.17], bevel: 0.003 });
      b.box('cloth', { at: [0.2, -0.004, 0.03], ry: 0.3, size: [0.13, 0.006, 0.22], tint: 'oxblood', bevel: 0.002 });
    });
  }
}

/** The plan of the place in brass on a board: 1.9 wide, 1.85 high. at = bottom centre on a wall. */
export function ringPlan(b, o) {
  const k = 0.0285; // of a metre on the board to a metre of corridor
  const Y = (z) => 0.12 + (ROOMS.lobby.z[1] - z) * k;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    b.box('walnut', { at: [0, 0, 0.02], size: [1.9, 1.85, 0.04], bevel: 0.012, skip: 'z-' });
    b.box('enamel', { at: [0, 0.06, 0.042], size: [1.78, 1.73, 0.01], tint: 'deepgreen', bevel: 0.004, skip: 'z-' });
    const bar = (n, m, tint) => {
      const { x, z } = ROOMS[n];
      b.box(m, { at: [((x[0] + x[1]) / 2) * k, Y(z[1]), 0.052], size: [(x[1] - x[0]) * k, (z[1] - z[0]) * k, 0.006], tint, bevel: 0.002, skip: 'z-' });
    };
    for (const n of ['as', 'an', 'aw', 'ae', 'bs', 'bn', 'bw', 'be', 'cs', 'cw', 'ce', 'sill', 'lobby']) bar(n, 'brass');
    for (const n of ['guard', 'scullery', 'records']) bar(n, 'enamel', 'cream');
    const say = (text, x, z, h, w) => sign(b, text, { at: [x * k, Y(z) - h / 2, 0.0595], h, w, style: 'small', px: 420 });
    say('A', 14, 13.1, 0.075, 0.075);
    say('B', 9, 9.2, 0.075, 0.075);
    say('C', -6, 5.3, 0.075, 0.075);
    say('GUARDS', 19.5, -2.4, 0.06, 0.17);
    say('RECORDS', -19.5, -1.5, 0.06, 0.17);
    say('KETTLE', 19.5, 4.4, 0.055, 0.15);
    say('YOU ARE HERE\nSHH', 0, 25, 0.1, 0.3);
    sign(b, 'PLEASE FOLD THIS MAP QUIETLY', { at: [0, 1.66, 0.0525], h: 0.1, w: 1.5, style: 'gilt', px: 260 });
  });
}

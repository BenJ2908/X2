// What Battery Six looks like from outside: the roof the gunner sees behind them, with the washing out, and the tower the
// car climbs toward.
import { sign } from '../../gfx/kit.js';
import { washingLine } from '../../gfx/decks/front.js';
import { MESS, SHAFT, STOVE, TOP } from './map.js';

export const CHIMNEY = [STOVE[0], 4.75, STOVE[2]];

export function outsides(b) {
  b.inCell('gunhouse', () => roof(b));
  b.inCell('tine', () => tower(b));
}

/** The number of the battery, as high as three people, so that it can be found from the Gap. */
function six(b, x, y, z) {
  const path = [];
  const put = (px, py) => path.push([px, 0, -py]); // drawn flat on the floor, then stood up against the wall
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * 1.65;
    put(0.95 - Math.sin(a) * 1.85, 2.9 - (1 - Math.cos(a)) * 2.1);
  }
  for (let i = 1; i <= 20; i++) {
    const a = Math.PI + (i / 20) * Math.PI * 2;
    put(0.03 + Math.cos(a) * 0.93, 0.6 + Math.sin(a) * 0.95);
  }
  const flat = [[-0.27, 0], [-0.27, 0.05], [0.27, 0.05], [0.27, 0]]; // prettier-ignore
  b.at({ x, y, z, rx: Math.PI / 2 }, () => b.sweep('enamel', { path, profile: flat, tint: 'cream' }));
}

function roof(b) {
  const plate = (x0, x1, z0, z1, y0, y1, tint = 0x9a8f84) =>
    b.box('hull', { at: [(x0 + x1) / 2, y0, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0], tint, bevel: 0.05 });
  // the mess, the head of the hoist shaft, and the passage in
  plate(MESS.x[0] - 0.4, MESS.x[1] + 0.2, 7.9, TOP.z[1] + 0.4, 1.4, 3.0);
  plate(SHAFT.x[0] - 0.25, SHAFT.x[1] + 0.45, SHAFT.z[0] - 0.2, SHAFT.z[1] + 0.5, 1.2, 3.85, 'oxide');
  plate(-1.25, 1.25, 5.95, 8, 2.12, 2.42);
  // the flue from the only stove
  const [x, y, z] = CHIMNEY;
  b.cyl('iron', { at: [x, 3, z], r: 0.11, h: y - 3, seg: 10, tint: 'soot' });
  b.cyl('iron', { at: [x, y + 0.08, z], r: 0.24, r2: 0.03, h: 0.16, seg: 10, tint: 'soot' });
  // a tank with a lid, and a mast to tie the washing to
  b.cyl('enamel', { at: [-2.1, 3, 11.4], r: 0.85, h: 1.25, seg: 18, tint: 'celadon', bevel: 0.05 });
  sign(b, 'NOT TEA', { at: [-2.1, 3.62, 11.4 - 0.87], ry: Math.PI, h: 0.26, w: 0.8, style: 'stencil' });
  b.cyl('steel', { at: [-1.1, 3, 9.0], r: 0.035, h: 1.9, seg: 6 });
  washingLine(b, { from: [-1.1, 4.8, 9.0], to: [x, 4.6, z], sag: 0.18, items: ['johns', 'shirt', 'johns', 'sock', 'sock', 'towel'] });
}

/** Seen through the open side of the way: a wall of plate with a number on it, and somebody's windows. */
function tower(b) {
  const z = SHAFT.z[1] + 0.6;
  b.box('hull', { at: [8.6, -15, z - 4.5], size: [9.6, 18.8, 9], tint: 'oxide', bevel: 0.05 });
  for (const y of [-11, -7.4, -0.2, 3.4]) b.box('hull', { at: [8.6, y, z - 4.5], size: [9.8, 0.16, 9.2], tint: 'oxide', bevel: 0.03 });
  six(b, 8.4, -3.9, z);
  for (const [x, y] of [[5.6, 1.4], [7.4, 1.4], [9.2, 1.4], [5.6, -6.2], [11.2, -6.2]]) { // prettier-ignore
    b.torus('brass', { at: [x, y, z + 0.03], rot: [Math.PI / 2, 0, 0], R: 0.3, r: 0.045, seg: 18, tubeSeg: 6 });
    b.glow('cyl', { at: [x, y, z + 0.01], rot: [Math.PI / 2, 0, 0], r: 0.28, h: 0.03, seg: 16, tint: 0xffcf8f, power: 2.2 });
  }
}

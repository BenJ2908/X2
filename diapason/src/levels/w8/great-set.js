// A corner of the Great, for the ending in which everybody walks out: the bottom of the big stairs, an urn, a bench, a banner still wet.
// It is seen from a few places only (ends.js), so it is as wide as they need and no wider.
import { grandStair, hallBench, urn } from '../../gfx/decks/front.js';
import { sign } from '../../gfx/kit.js';
import { GREAT, STAIR } from './map.js';

const [X] = STAIR.at;

/** The room round it, through the Plan like any other. */
export function cornerRoom(p) {
  p.room('great', {
    x: GREAT.x, z: GREAT.z, y: 0, h: GREAT.h, style: 'great', bay: 6, reverb: 'hall', label: 'The Great', lamp: 7,
  }); // prettier-ignore
}

export function corner(b, L) {
  b.inCell('great', () => {
    grandStair(b, { at: STAIR.at, w: STAIR.w, rise: STAIR.rise, landing: 2.6 });
    banner(b);
    b.at({ x: X + 6.4, z: 2.6, ry: -0.5 }, () => {
      b.box('walnut', { at: [0, 0.72, 0], size: [2, 0.06, 0.8], bevel: 0.015 });
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box('walnut', { at: [sx * 0.92, 0, sz * 0.32], size: [0.07, 0.72, 0.07], bevel: 0.01 }); // prettier-ignore
      urn(b, { at: [-0.35, 0.78, 0], s: 1.25 });
      for (let i = 0; i < 9; i++)
        b.cyl('enamel', { at: [0.16 + (i % 4) * 0.16, 0.78, -0.2 + Math.floor(i / 4) * 0.19], r: 0.045, h: 0.09, seg: 9, tint: 'ivory' });
    });
    for (const s of [-1, 1]) hallBench(b, { at: [X + s * 6.6, 0, -2.6], ry: (s * Math.PI) / 2, single: true });
    // warm over the stairs, and a colder lamp on whoever is standing in the way
    b.light({ type: 'spot', at: [X - 2, 7, 6], dir: [0.18, -0.62, -0.76], angle: 0.62, soft: 0.8, color: 0xffdcaa, power: 90, range: 22, size: 0.3, clear: 0.3 }); // prettier-ignore
    b.light({ type: 'spot', at: [X + 3, 6.6, -3], dir: [-0.2, -0.62, 0.75], angle: 0.6, soft: 0.8, color: 0xd6e4f2, power: 45, range: 18, size: 0.3, clear: 0.3 }); // prettier-ignore
  });
  const m = (n, x, y, z, yaw = 0) => L.mark(n, X + x, y, z, yaw);
  m('g.step', 0, 0, 2);
  m('g.cobb', -0.75, 0, 3.4);
  m('g.lightowler', 0.75, 0, 3.75, 0.1);
}

/** Two bedsheets, a broom handle, and red paint that has run. */
function banner(b) {
  const words = [['LEAVE THAT MOON ALONE', 6.4, 1.05, 4.35], ['AND A BETTER KETTLE', 4.3, 0.72, 3.5]]; // prettier-ignore
  for (const [text, w, h, y] of words)
    b.at({ x: X, y, z: STAIR.at[2] - 3.2, rz: 0.012 }, () => {
      for (const ry of [0, Math.PI])
        b.at({ ry }, () => sign(b, text, { style: 'plate', at: [0, 0, 0.012], w, h, bg: '#efe5cf', fg: '#a3281f', px: 120 }));
      b.cyl('walnut', { at: [-w / 2 - 0.2, h + 0.02, 0], rot: [0, 0, -Math.PI / 2], r: 0.028, h: w + 0.4, seg: 7 });
      for (let i = 0; i < 9; i++) {
        const x = ((i + 0.5) / 9 - 0.5) * w * 0.86 + Math.sin(i * 7.3) * 0.1;
        const l = 0.1 + 0.16 * Math.abs(Math.sin(i * 3.1));
        b.box('enamel', { at: [x, h * 0.16 - l, 0.018], size: [0.016, l, 0.004], tint: 0xa3281f, bevel: 0 });
      }
    });
  for (const s of [-1, 1]) b.cyl('iron', { at: [X + s * 3.35, 5.4, STAIR.at[2] - 3.2], r: 0.012, h: GREAT.h - 5.4, seg: 4, caps: false });
}

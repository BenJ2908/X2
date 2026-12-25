// The light in the Echo. Foam swallows sound, not light: every turn of every ring has something bright at the end of it, and
// beside every bright place there is a dark one. A strip burns over each cell, lamps in cages stand along the mats, and whatever is
// green leads out. Each ring has a colour of its own, so that people know where they are: slate, sage, rust, and hers, which is bone.
import { sign } from '../../gfx/kit.js';

export const LOOK = {
  lobby: { tint: 0x8fa6bd, lampColor: 0xffe9cc },
  A: { tint: 0x86a0ba, lampColor: 0xffe6c2 },
  B: { tint: 0xc0c6a8, lampColor: 0xffdcab },
  C: { tint: 0xb67d63, lampColor: 0xffd9ac },
  deep: { tint: 0xf2eee6, lampColor: 0xfff1de },
};
const WARM = 0xffcf92;
const GREEN = 0x6fe39a;

/** Lamp in a cage on a short post, where a mat ends. */
export function cage(b, x, z, o = {}) {
  b.at({ x, y: o.y || 0, z }, () => {
    b.cyl('iron', { r: 0.075, h: 0.02, tint: 'soot', seg: 10 });
    b.cyl('iron', { r: 0.022, h: 0.2, tint: 'soot', seg: 6, caps: false });
    b.cyl('brass', { at: [0, 0.2, 0], r: 0.055, h: 0.03, seg: 10 });
    b.glow('sphere', { at: [0, 0.285, 0], r: 0.042, tint: WARM, power: 9, seg: 8, rings: 5 });
    for (const ry of [0, Math.PI / 2]) b.at({ ry }, () => b.tube('iron', { path: HOOP, r: 0.006, bend: 0.04, radial: 4, tint: 'soot' }));
    b.light({ at: [0, 0.34, 0], color: WARM, power: o.power ?? 2.6, range: 5, size: 0.12, clear: 0.3 });
  });
}
const HOOP = [[-0.055, 0.22, 0], [-0.062, 0.33, 0], [0, 0.375, 0], [0.062, 0.33, 0], [0.055, 0.22, 0]]; // prettier-ignore

/** Over the door of a cell: a lit strip under a hood, and the number in white enamel. at = middle of the front, floor level. */
export function over(b, { at, ry, n, power = 5 }) {
  b.at({ x: at[0], z: at[1], ry }, () => {
    b.box('enamel', { at: [0, 2.37, 0.05], size: [1.06, 0.03, 0.12], tint: 'soot', bevel: 0.008 });
    b.glow('box', { at: [0, 2.335, 0.055], size: [0.94, 0.035, 0.05], tint: WARM, power: 6 });
    if (power) b.light({ at: [0, 2.28, 0.22], color: WARM, power, range: 5.5, size: 0.4, clear: 0.35 });
    if (n) sign(b, n, { at: [0.91, 1.86, 0.012], h: 0.3, w: 0.5, style: 'plate', px: 260 });
  });
}

/** Whatever is green leads out. at = [x, y, z] on a wall. */
export function wayOut(b, { at, ry, text = 'WAY OUT', power = 2.2 }) {
  b.at({ x: at[0], y: at[1], z: at[2], ry }, () => {
    b.box('enamel', { at: [0, 0, 0.05], size: [0.74, 0.25, 0.1], tint: 'soot', bevel: 0.012 });
    b.glow('box', { at: [0, 0.03, 0.103], size: [0.66, 0.045, 0.012], tint: GREEN, power: 5 });
    sign(b, text, { at: [0, 0.095, 0.104], h: 0.125, w: 0.66, style: 'small', px: 320 });
    if (power) b.light({ at: [0, 0.02, 0.3], color: GREEN, power, range: 5.5, size: 0.3, clear: 0.35 });
  });
}

/** What the alarm lights. A bell is out of the question here, so it is a lamp, and it goes round very quietly. */
export function warning(b, x, y, z, power = 8) {
  b.at({ x, y, z }, () => {
    b.cyl('iron', { at: [0, 0.06, 0], r: 0.075, h: 0.03, tint: 'ink', seg: 12 });
    b.glow('cyl', { at: [0, -0.04, 0], r: 0.04, r2: 0.05, h: 0.1, tint: 0xff9a2e, power: 8, group: 1, seg: 10 });
    b.light({ at: [0, -0.16, 0], power, range: 12, group: 'alert', clear: 0.35 });
  });
}

/** The lamps along the rings. The mats show where the gaps are. */
export function ringLamps(b) {
  const row = (cell, list) => b.inCell(cell, () => list.forEach(([x, z, power]) => cage(b, x, z, { power })));
  row('as', [[-18.7, 13.45], [-8.5, 13.45], [-1.55, 12], [1.55, 12], [8.6, 13.45], [17.8, 13.45]]); // prettier-ignore
  row('aw', [
    [-24.7, -7.3],
    [-24.7, 1.7],
  ]);
  row('ae', [
    [24.7, -8.2],
    [24.7, -0.2],
  ]);
  row('an', [
    [-14, -17],
    [-6, -16.95],
    [5.8, -17],
    [14.7, -17],
  ]);
  row('bs', [
    [-4.7, 9.65],
    [5.3, 9.65],
  ]);
  row('cs', [
    [-5.6, 6.2],
    [6, 6.2],
  ]);
}

// Things people have left about on the hull, and the suit itself.
import { sign } from '../../gfx/kit.js';
import { loft } from '../../gfx/decks/works/common.js';

const CANVAS = 0xd8c9a2;
const pts = (a) => Array.from({ length: a.length / 3 }, (_, i) => a.slice(i * 3, i * 3 + 3));
/** Model. A hull suit on its hanger, hook at the origin: quilted canvas, brass hat, somebody's initials picked out of the collar. */
export function hullSuit(b) {
  b.tube('steel', { path: pts([0, 0, 0, 0, -0.09, 0.02, 0, -0.16, 0]), r: 0.012, radial: 6 });
  b.at({ y: -0.42 }, () => {
    b.sphere('brass', { at: [0, 0, 0], r: 0.2, seg: 18, rings: 12 });
    b.lathe('brass', { at: [0, -0.2, 0], seg: 18, profile: [[0.24, -0.05], [0.26, -0.02], [0.24, 0.03], [0.17, 0.06]] }); // prettier-ignore
    // prettier-ignore
    b.lathe('brass', { at: [0, 0.0, 0.13], rot: [Math.PI / 2, 0, 0], seg: 18, profile: [[0.145, 0], [0.145, 0.05], [0.12, 0.07],
      [0.11, 0.055]] });
    b.cyl('glass', { at: [0, 0, 0.165], rot: [Math.PI / 2, 0, 0], r: 0.115, h: 0.012, seg: 18, tint: 0x20302c });
    // prettier-ignore
    for (const s of [-1, 1]) b.lathe('brass', { at: [s * 0.19, 0, 0.02], rot: [0, 0, (-s * Math.PI) / 2], seg: 12, profile: [[0.07,
      0], [0.07, 0.03], [0, 0.04]] });
  });
  // prettier-ignore
  loft(b, 'cloth', [[-1.42, 0.17, 0.12], [-1.2, 0.2, 0.15], [-0.95, 0.23, 0.16], [-0.72, 0.25, 0.16], [-0.62, 0.2, 0.14]],
    { tint: CANVAS, seg: 14 });
  for (const s of [-1, 1]) {
    b.tube('cloth', {
      path: pts([s * 0.2, -0.72, 0, s * 0.31, -0.92, 0.02, s * 0.33, -1.2, 0.05, s * 0.32, -1.42, 0.1]),
      r: 0.082,
      radial: 10,
      tint: CANVAS,
    });
    b.sphere('leather', { at: [s * 0.32, -1.52, 0.11], r: 0.082, seg: 10, rings: 7, tint: 0x5a3a26 });
    b.tube('cloth', { path: pts([s * 0.1, -1.34, 0, s * 0.12, -1.6, 0.01, s * 0.12, -1.86, 0]), r: 0.105, radial: 10, tint: CANVAS });
    b.box('leather', { at: [s * 0.12, -2.02, 0.04], size: [0.16, 0.16, 0.32], tint: 0x33261c, bevel: 0.05 });
    for (const y of [-1.0, -1.25]) b.torus('brass', { at: [s * 0.325, y, 0.03], R: 0.084, r: 0.012, seg: 12, tubeSeg: 5 });
  }
  b.box('leather', { at: [0, -1.3, 0], size: [0.46, 0.06, 0.34], tint: 0x5a3a26, bevel: 0.02 });
  b.box('enamel', { at: [0, -1.05, 0.15], size: [0.2, 0.15, 0.06], tint: 'celadon', bevel: 0.02 });
  b.cyl('brass', { at: [0.05, -0.98, 0.185], rot: [Math.PI / 2, 0, 0], r: 0.035, h: 0.01, seg: 12 });
  b.box('enamel', { at: [0, -1.12, -0.22], size: [0.34, 0.44, 0.16], tint: 'celadon', bevel: 0.05 });
}

/** A plate on a stick. o: at, ry, text, w, h, style, up (height of its lower edge) */
export function post(b, o) {
  const w = o.w || 1.1;
  const h = o.h || 0.5;
  const y = o.up ?? 1.05;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    b.lathe('iron', { tint: 'soot', seg: 10, profile: [[0.17, -0.04], [0.17, 0.04], [0.05, 0.08]] }); // prettier-ignore
    b.cyl('steel', { at: [0, 0.04, -0.03], r: 0.028, h: y + h - 0.02, seg: 8, tint: 0xb9b2a2 });
    b.box('enamel', { at: [0, y, 0.012], size: [w, h, 0.03], tint: o.tint || 'cream', bevel: 0.01 });
    sign(b, o.text, { at: [0, y + h / 2, 0.0285], h: h * 0.86, w: w * 0.92, style: o.style || 'plate' });
    b.wall({ at: [0, 0, 0], size: [0.16, y + h, 0.16], noBake: true, noNav: true, see: true });
  });
}

/** Somebody's day off: a deckchair, a mug, a book held open with a spanner. Front toward +z. */
export function deckchair(b, o) {
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    for (const s of [-1, 1]) {
      b.tube('walnut', { path: pts([s * 0.3, 0.02, 0.5, s * 0.3, 0.42, -0.05, s * 0.3, 0.96, -0.62]), r: 0.02, radial: 6 });
      b.tube('walnut', { path: pts([s * 0.27, 0.02, -0.5, s * 0.27, 0.34, 0.42]), r: 0.02, radial: 6 });
    }
    b.tube('walnut', { path: pts([-0.32, 0.96, -0.62, 0.32, 0.96, -0.62]), r: 0.018, radial: 6 });
    b.tube('walnut', { path: pts([-0.3, 0.34, 0.42, 0.3, 0.34, 0.42]), r: 0.018, radial: 6 });
    const seat = [[0.33, 0.41], [0.2, 0.18], [0.24, -0.1], [0.5, -0.36], [0.94, -0.61]]; // prettier-ignore
    for (let i = 0; i + 1 < seat.length; i++)
      for (let k = 0; k < 5; k++) {
        const x = -0.26 + k * 0.104;
        const [p, r] = [seat[i], seat[i + 1]];
        for (const f of [0, 1]) {
          const P = [[x, p[0], p[1]], [x + 0.104, p[0], p[1]], [x + 0.104, r[0], r[1]], [x, r[0], r[1]]]; // prettier-ignore
          b.quad('cloth', {
            nu: 1,
            nv: 1,
            p: f ? [P[1], P[0], P[3], P[2]].map((c) => [c[0], c[1] - 0.012, c[2]]) : P,
            tint: k % 2 ? 'cream' : 'oxide',
          });
        }
      }
    b.wall({ at: [0, 0, -0.05], size: [0.6, 0.6, 0.9], noBake: true, see: true });
  });
}

/** Tea towels on a line, frozen as stiff as boards. pts: from, to. */
export function washing(b, o) {
  const len = o.len || 4.4;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    for (const s of [-1, 1]) {
      b.cyl('steel', { at: [(s * len) / 2, 0, 0], r: 0.025, h: 1.95, seg: 7, tint: 0xb9b2a2 });
      b.lathe('iron', { at: [(s * len) / 2, 0, 0], tint: 'soot', seg: 9, profile: [[0.15, -0.04], [0.15, 0.03], [0.04, 0.07]] }); // prettier-ignore
    }
    b.tube('steel', { path: pts([-len / 2, 1.88, 0, 0, 1.82, 0, len / 2, 1.88, 0]), r: 0.007, radial: 4, tint: 'cream' });
    // prettier-ignore
    const items = [[-1.7, 0.5, 0.7, 'cream', 0.16], [-1.1, 0.42, 0.55, 'oxide', -0.1], [-0.5, 0.5, 0.62, 0xb9cbd0, 0.3], [0.15,
      0.16, 0.42, 'mustard', 0.5], [0.42, 0.16, 0.4, 'mustard', 0.35], [1.1, 0.62, 0.95, 'cream', -0.22]];
    for (const [x, w, h, tint, tilt] of items) {
      b.at({ x, y: 1.83, rx: tilt }, () => {
        b.box('cloth', { at: [0, -h, 0], size: [w, h, 0.018], tint, bevel: 0.005, seg: 0.5 });
        // prettier-ignore
        if (tint === 'cream') for (const e of [0.12, 0.2]) b.box('cloth', { at: [0, -h + e, 0], size: [w + 0.002, 0.02, 0.0195],
          tint: 'oxide', bevel: 0 });
      });
    }
  });
}

/** A bucket, a mop, a wet brush: whoever is repainting the 4 has gone for their tea. */
export function paintPot(b, o) {
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    b.lathe('steel', { seg: 14, crease: 0.6, profile: [[0, 0], [0.13, 0], [0.16, 0.26], [0.17, 0.27], [0.155, 0.25], [0, 0.24]] }); // prettier-ignore
    b.cyl('enamel', { at: [0, 0.22, 0], r: 0.15, h: 0.012, seg: 14, tint: o.tint || 'cream' });
    b.tube('walnut', { path: pts([0.05, 0.2, 0, 0.42, 1.25, 0.1]), r: 0.016, radial: 6 });
    b.box('walnut', { at: [0.62, 0.02, 0.3], size: [0.36, 0.03, 0.1], bevel: 0.008, ry: 0.6 });
    b.box('cloth', { at: [0.8, 0.02, 0.2], size: [0.12, 0.04, 0.11], bevel: 0.01, ry: 0.6, tint: o.tint || 'cream' });
  });
}

// Shopfronts for the Great. Each is a box built against a wall, with a lit room behind the glass that nobody walks into.
// Frame: x along the wall, the wall at z = 0, the front at z = d, y = 0 on the hall floor. They fit under mezzanine().
import { sign } from '../../kit.js';
import { coarse, frameOf, label, lod, polished, prop } from './util.js';
import { stool } from './desks.js';
import {
  basket, bookRow, boots, bottle, counterBell, cup, hat, hungCoat, jar, kettle, parcel, pie, plates, scales, till, urn,
} from './goods.js'; // prettier-ignore
import { setToolBoard } from './signs.js';

const HALF = Math.PI / 2;
const quad = (b, mat, x0, x1, y0, y1, z, o = {}) => b.quad(mat, { p: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], ...o });
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n > 1 ? i / (n - 1) : 0.5));

// ---- pieces ----------------------------------------------------------------------------------------------
/** Striped canvas blind with a scalloped edge. o: at (its top edge), ry, w, out (0.95), fall (0.42), tints [a, b]. About 9 triangles a stripe. */
export function awning(b, o) {
  const w = o.w || 6;
  const out = o.out || 0.95;
  const fall = o.fall || 0.42;
  const [ta, tc] = o.tints || ['cream', 'oxblood'];
  prop(b, o, () => {
    const n = Math.max(4, Math.round(w / 0.3) | 1);
    const s = w / n;
    for (const [t, first] of [[ta, 1], [tc, 0]]) {
      const pos = [];
      const nor = [];
      const uv = [];
      const idx = [];
      const l = Math.hypot(out, fall);
      const face = (P, N) => {
        const k = pos.length / 3;
        for (const p of P) {
          pos.push(...p);
          nor.push(...N);
          uv.push(p[0], p[1] + p[2]);
        }
        for (let i = 2; i < P.length; i++) idx.push(k, k + i - 1, k + i);
      };
      for (let i = first; i < n; i += 2) {
        const x0 = -w / 2 + s * i;
        const x1 = x0 + s;
        const m = (x0 + x1) / 2;
        const N = [0, out / l, fall / l];
        face([[x0, -fall, out], [x1, -fall, out], [x1, 0, 0], [x0, 0, 0]], N);
        face([[x0, -0.012, 0], [x1, -0.012, 0], [x1, -fall - 0.012, out], [x0, -fall - 0.012, out]], N.map((v) => -v));
        const drop = [
          [x1, -fall, out], [x1, -fall - 0.12, out + 0.012], [m, -fall - 0.2, out + 0.016], [x0, -fall - 0.12, out + 0.012], [x0, -fall, out],
        ].reverse();
        face(drop, [0, 0, 1]);
        face([...drop].reverse().map(([x, y, z]) => [x, y, z - 0.006]), [0, 0, -1]);
      }
      b.mesh('cloth', { tint: t, pos, nor, uv, idx });
    }
    b.cyl('brass', { at: [-w / 2, -fall - 0.012, out], rot: [0, 0, -HALF], r: 0.014, h: w, seg: 6 });
    for (const q of [-1, 1]) b.tube('brass', {
      path: [[q * (w / 2 - 0.04), -fall - 0.45, 0], [q * (w / 2 - 0.04), -fall - 0.02, out - 0.02]], r: 0.01, radial: 5,
    });
  });
}
/** Roller shutter with a padlock and something chalked on it. Fills x0..x1, 0..h at z. About 5 triangles a slat per 2 m. */
export function rollShutter(b, o) {
  const { x0, x1, h } = o;
  const n = Math.max(4, Math.round(h / 0.145));
  const s = h / n;
  const P = [];
  for (let i = 0; i < n; i++) P.push([0, i * s], [0.028, (i + 0.3) * s], [0.028, (i + 0.72) * s]);
  P.push([0, h]);
  b.sweep('enamel', { path: [[x0, 0, o.z || 0], [x1, 0, o.z || 0]], profile: P, tint: o.tint || 0x8c9484, gloss: 0.9, crease: 0.4, seg: 2.4 });
  if (o.chalk) sign(b, o.chalk, {
    style: 'chalk', at: [(x0 + x1) / 2, h * 0.52, (o.z || 0) + 0.032], w: Math.min(x1 - x0 - 0.3, 3.4), h: 0.62, px: 80,
  });
}
/** Enamel cone lamp on a flex. at = where it hangs from. o: drop, r, tint, power, group. (130, 190) */
export function coneLamp(b, o) {
  const r = o.r || 0.2;
  const d = o.drop || 0.6;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2] }, () => {
    const n = lod(b, 14, 9);
    b.cyl('iron', { at: [0, -d + r * 0.75, 0], r: 0.007, h: d - r * 0.75, seg: 4, caps: false, tint: 'ink' });
    b.lathe('enamel', {
      at: [0, -d, 0], tint: o.tint || 'bottle', gloss: 0.5,
      profile: [[r, 0], [r * 1.02, 0.012], [r * 0.4, r * 0.55], [r * 0.18, r * 0.62], [r * 0.18, r * 0.95], [0, r]], seg: n, crease: 0.7,
    });
    b.lathe('enamel', {
      at: [0, -d, 0], tint: 'cream', gloss: 0.5, profile: [[r * 0.16, r * 0.55], [r * 0.38, r * 0.52], [r * 0.98, 0.004]], seg: n, crease: 0.7,
    });
    b.glow('sphere', { at: [0, -d + r * 0.08, 0], r: r * 0.24, seg: 7, rings: 5, tint: 0xffe2b4, power: o.glow || 5, group: o.group });
    if (o.light !== false) b.light({
      type: 'spot', at: [0, -d + r * 0.2, 0], dir: [0, -1, 0], angle: 1.15, soft: 0.7, color: 0xffd8a2, power: o.power ?? 9, range: o.range || 7,
      size: o.size || 0.12, clear: 0.14, group: o.group,
    });
  });
}
/** Boards on the back wall, with item(row, column, x, y) called at every place along them. */
function shelving(b, o) {
  const { x0, x1, ys, d = 0.3, z = 0.05, tint } = o;
  for (const y of ys) {
    b.box('walnut', { at: [(x0 + x1) / 2, y - 0.03, z + d / 2], size: [x1 - x0, 0.03, d], bevel: 0.006, skip: 'z-', tint, seg: 1.6 });
    for (let x = x0 + 0.15; x <= x1 - 0.14; x += Math.max(1, (x1 - x0 - 0.3) / Math.max(1, Math.round((x1 - x0) / 1.7))))
      b.box('brass', { at: [x, y - 0.17, z + 0.02], rot: [0.95, 0, 0], size: [0.014, 0.02, d * 0.95], bevel: 0, skip: 'z- z+' });
  }
  if (!o.item) return;
  const n = Math.max(1, Math.floor((x1 - x0) / (o.every || 0.3)));
  ys.forEach((y, r) => each(n, (i) => o.item(r, i, x0 + ((x1 - x0) * (i + 0.5)) / n, y, z + d * 0.52)));
}
/** Counter with a panelled front. Frame of the caller; front face at z. o: x0, x1, z, d, h, top, tint */
export function counter(b, o) {
  const { x0, x1, z = 0, d = 0.6, h = 1.02 } = o;
  const w = x1 - x0;
  const c = (x0 + x1) / 2;
  b.box(o.mat || 'burl', { at: [c, 0.12, z - d / 2], size: [w, h - 0.18, d], bevel: 0.004, skip: 'y- y+', tint: o.tint, seg: 1.2 });
  b.box('iron', { at: [c, 0, z - d / 2 - 0.03], size: [w - 0.02, 0.12, d], tint: 'ink', bevel: 0, skip: 'y- y+ z-' });
  b.box(o.top || 'walnut', { at: [c, h - 0.06, z - d / 2 + 0.03], size: [w + 0.06, 0.06, d + 0.14], bevel: 0.016, tint: o.topTint, seg: 1.4 });
  b.box('brass', { at: [c, h - 0.1, z + 0.008], size: [w, 0.018, 0.018], bevel: 0, skip: 'z- x- x+' });
  const n = Math.max(1, Math.round(w / 0.95));
  for (let i = 0; i < n; i++) {
    const x = x0 + (w * (i + 0.5)) / n;
    const k = w / n - 0.16;
    for (const y of [0.22, h - 0.24]) b.box('brass', { at: [x, y, z + 0.004], size: [k, 0.016, 0.012], bevel: 0, skip: 'z- x- x+' });
    for (const s of [-1, 1]) b.box('brass', {
      at: [x + (s * (k - 0.016)) / 2, 0.236, z + 0.004], size: [0.016, h - 0.476, 0.012], bevel: 0, skip: 'z- y- y+',
    });
  }
  if (o.rail !== false) {
    b.tube('brass', { path: [[x0 + 0.08, 0.17, z + 0.13], [x1 - 0.08, 0.17, z + 0.13]], r: 0.02, radial: 6, seg: 2.4, caps: true });
    const k = Math.max(1, Math.round(w / 1.8));
    for (let i = 0; i <= k; i++) b.cyl('brass', {
      at: [x0 + 0.12 + ((w - 0.24) * i) / k, 0.17, z], rot: [HALF, 0, 0], r: 0.01, h: 0.13, seg: 5, caps: false,
    });
  }
  if (o.solid !== false) b.wall({ at: [c, 0, z - d / 2 + 0.02], size: [w, h, d + 0.06], surf: 'wood' });
}

// ---- what is inside ---------------------------------------------------------------------------------------------
// fn(b, S, F): S = { w, d, h, z (front plane) }, F collects frames
const GOODS = {
  /** Mother Pell's: a range, an urn at each end, and a slate. */
  canteen(b, S, F) {
    const { w } = S;
    // the range
    b.at({ x: -w * 0.16, z: 0.05 }, () => {
      b.box('iron', { at: [0, 0, 0.32], size: [2.5, 0.92, 0.62], tint: 'ink', bevel: 0.014, skip: 'z- y-', seg: 1.3 });
      b.box('steel', { at: [0, 0.92, 0.32], size: [2.56, 0.035, 0.68], bevel: 0.008 });
      for (const x of [-0.8, 0, 0.8]) {
        b.box('iron', { at: [x, 0.2, 0.635], size: [0.7, 0.5, 0.03], tint: 'soot', bevel: 0.01, skip: 'z-' });
        b.box('brass', { at: [x, 0.62, 0.66], size: [0.42, 0.02, 0.03], bevel: 0.004 });
      }
      b.glow('box', { at: [0.8, 0.27, 0.647], size: [0.46, 0.13, 0.006], tint: 0xff7a2a, power: 3.2, flicker: 0.4 });
      // soup, and then the others
      for (const [x, r, h] of [[-0.75, 0.27, 0.42], [-0.05, 0.2, 0.26], [0.5, 0.16, 0.2]]) {
        b.lathe(x < -0.5 ? 'brass' : 'steel', {
          at: [x, 0.955, 0.34], gloss: 0.8,
          profile: [[r * 0.96, 0], [r, 0.02], [r, h], [r * 1.05, h + 0.012], [r * 0.95, h + 0.01], [r * 0.95, h - 0.05]], seg: lod(b, 16, 11),
          crease: 0.8,
        });
        b.lathe('enamel', {
          at: [x, 0.955 + h - 0.05, 0.34], tint: x < -0.5 ? 0xa4521c : 0x6b4a22, gloss: 0.4, profile: [[r * 0.95, 0], [0, 0.002]], seg: 11,
        });
        for (const s of [-1, 1]) b.torus('brass', {
          at: [x + s * r * 1.05, 0.955 + h * 0.72, 0.34], R: 0.04, r: 0.008, seg: 7, tubeSeg: 4, rot: [0, 0, HALF],
        });
      }
      b.tube('steel', { path: [[-0.62, 1.32, 0.36], [-0.5, 1.72, 0.42]], r: 0.009, radial: 5 });
      kettle(b, { at: [1.02, 0.955, 0.36], ry: 0.6 });
      // hood
      b.extrude('enamel', {
        at: [0, 2.25, 0], rot: [0, -HALF, 0], center: true, shape: [[0, 0], [0.72, 0], [0.72, 0.14], [0.3, 0.75], [0, 0.75]], d: 2.7,
        bevel: 0.012, tint: 'bottle',
      });
      b.box('brass', { at: [0, 2.24, 0.72], size: [2.74, 0.03, 0.03], bevel: 0.006 });
      each(5, (i) => b.at({ x: -0.9 + i * 0.42, y: 2.2, z: 0.62 }, () => {
        b.cyl('iron', { at: [0, -0.02, 0], r: 0.004, h: 0.07, seg: 4, caps: false });
        b.lathe('steel', {
          at: [0, -0.24 - (i % 2) * 0.05, 0], rot: [HALF, 0, 0], profile: [[0.09 + (i % 3) * 0.02, 0], [0.08, 0.03], [0, 0.034]], seg: 9,
        });
        b.box('iron', { at: [0, -0.15, 0], size: [0.018, 0.14, 0.008], bevel: 0, tint: 'ink' });
      }));
    });
    sign(b, S.o.menu || "TODAY|Soup .. 1|Pie .. 2|Pie, from yesterday .. 1|Pudding .. 1|Second pudding .. ask", {
      style: 'menu', at: [w * 0.115, 1.42, 0.075], w: 1.5, h: 1.55, px: 200,
    });
    b.box('walnut', { at: [w * 0.115, 1.36, 0.045], size: [1.62, 1.67, 0.05], bevel: 0.012, skip: 'z-' });
    F.menu = frameOf(b, [w * 0.115, 1.42, 0.08], { w: 1.5, h: 1.55 });
    shelving(b, { x0: w * 0.2, x1: w / 2 - 0.2, ys: [1.35, 1.8, 2.25], every: 0.56, item: (r, i, x, y, z) => {
      if (r === 0) plates(b, { at: [x, y, z], n: 3 });
      else if (r === 1) jar(b, { at: [x, y, z], r: 0.06, h: 0.18, tint: ['ochre', 0x8b3f22, 'cream', 'bottle', 0xd9a441][i % 5] });
      else if (i % 2) cup(b, { at: [x, y, z], ry: i, tea: false });
      else bottle(b, { at: [x, y, z], tint: ['deepgreen', 0x5a2d17][i % 2] });
    } });
    shelving(b, {
      x0: -w / 2 + 0.2, x1: -w * 0.16 - 1.5, ys: [1.35, 1.8], every: 0.56,
      item: (r, i, x, y, z) => (r ? jar(b, {
        at: [x, y, z], r: 0.075, h: 0.24, tint: ['cream', 'rust', 'ochre'][i % 3],
      }) : plates(b, { at: [x, y, z], r: 0.13, n: 4 })),
    });
    counter(b, { x0: -w / 2 + 0.14, x1: w / 2 - 0.14, z: S.z, d: 0.62, mat: 'tile', tint: 'cream', top: 'terrazzo', topTint: 'bottle' });
    const y = 1.02;
    const zc = S.z - 0.3;
    for (const s of [-1, 1]) urn(b, { at: [s * w * 0.4, y, zc], s: 1.1 });
    each(6, (i) => cup(b, { at: [w * 0.4 - 0.42 - (i % 3) * 0.12, y, zc - 0.08 + (i > 2 ? 0.14 : 0)], ry: i * 1.3 }));
    till(b, { at: [w * 0.07, y, zc - 0.04], text: '2 SCRIP' });
    counterBell(b, { at: [w * 0.07 + 0.42, y, zc + 0.12] });
    for (const x of [-w * 0.24, -w * 0.13]) {
      b.lathe('brass', {
        at: [x, y, zc], profile: [[0.08, 0], [0.02, 0.02], [0.02, 0.09], [0.17, 0.1], [0.17, 0.112], [0, 0.112]], seg: lod(b, 14, 10),
      });
      each(3, (i) => pie(b, { at: [x + Math.sin(i * 2.1) * 0.075, y + 0.112, zc + Math.cos(i * 2.1) * 0.075], r: 0.066 }));
    }
    label(b, 'YESTERDAY', { at: [-w * 0.13, y, zc + 0.2], w: 0.2, h: 0.06, bg: '#efe6d2' });
    label(b, 'TODAY', { at: [-w * 0.24, y, zc + 0.2], w: 0.16, h: 0.06, bg: '#efe6d2' });
    const n = Math.round(w / 1.7);
    each(n, (i) => {
      const x = -w / 2 + (w * (i + 0.5)) / n;
      if (Math.abs(x - w * 0.07) > 0.6) stool(b, { at: [x, 0, S.z + 0.46], h: 0.72 });
    });
    each(Math.round(w / 3.7), (i, t) => coneLamp(b, { at: [(t - 0.5) * (w - 2.4), S.h, S.z - 0.25], drop: 1.05, tint: 'oxblood', power: 11 }));
    F.counter = frameOf(b, [w * 0.07, 1.02, S.z + 0.1]);
    F.keeper = frameOf(b, [w * 0.07, 0, S.z - 1.05]);
  },

  barber(b, S, F) {
    const { w } = S;
    for (const [i, x] of [-w * 0.21, w * 0.13].entries()) {
      // mirror and shelf, then the chair, which has seen things
      b.box('brass', { at: [x, 1.15, 0.05], size: [1.1, 1.25, 0.03], bevel: 0.01, skip: 'z-' });
      b.box('enamel', { at: [x, 1.2, 0.07], size: [1.0, 1.15, 0.02], bevel: 0, skip: 'z- x- x+ y- y+', tint: 0xb9cdcb, gloss: 0.12 });
      b.box('terrazzo', { at: [x, 0.98, 0.16], size: [1.3, 0.04, 0.26], bevel: 0.01 });
      each(4, (k) => bottle(b, {
        at: [x - 0.42 + k * 0.1, 1.02, 0.14], h: 0.17 + (k % 2) * 0.05, r: 0.03, tint: ['ochre', 'sky', 'coral', 'bottle'][k],
      }));
      barberChair(b, { at: [x, 0, 1.15], ry: i ? 0.35 : -0.1 });
    }
    shelving(b, {
      x0: w * 0.3, x1: w / 2 - 0.2, ys: [1.2, 1.6, 2.0], every: 0.2,
      item: (r, i, x, y, z) => bottle(b, { at: [x, y, z], h: 0.2, tint: ['ochre', 'coral', 'sky', 'cream', 'bottle'][(i + r) % 5] }),
    });
    sign(b, 'STYLES|The Regulation. The Other Regulation. Off.', { style: 'notice', at: [-w * 0.42, 1.4, 0.06], w: 0.72, h: 0.8, px: 150 });
  },

  boots(b, S) {
    const { w } = S;
    shelving(b, {
      x0: -w / 2 + 0.3, x1: w / 2 - 0.3, ys: [0.9, 1.4, 1.9], every: 0.86,
      item: (r, i, x, y, z) => boots(b, {
        at: [x, y, z - 0.03], tidy: (i + r) % 4 !== 1, tint: [0x2a1c14, 0x4a2a16, 0x5a1f18, 0x1b1d1c][(i * 3 + r) % 4],
      }),
    });
    counter(b, { x0: -w * 0.32, x1: w * 0.06, z: 1.55, d: 0.5, h: 0.86, solid: false, rail: false });
    b.at({ x: -w * 0.2, y: 0.86, z: 1.3 }, () => {
      b.box('iron', { size: [0.16, 0.05, 0.16], tint: 'ink', bevel: 0.01 });
      b.cyl('iron', { at: [0, 0.05, 0], r: 0.025, h: 0.2, seg: 7, tint: 'ink' });
      b.at({ y: 0.5, z: 0.02, rx: Math.PI }, () => boots(b, { tidy: true }));
    });
    each(3, (i) => bottle(b, { at: [w * 0.0 - i * 0.12, 0.86, 1.2], h: 0.1, r: 0.045, tint: ['ink', 'rust', 'oxblood'][i] }));
    basket(b, { at: [w * 0.25, 0, 1.4], fill: 0x5a3a20 });
    sign(b, 'BOOTS LEFT|for more than one year are now slippers.', { style: 'notice', at: [w * 0.4, 1.02, S.z - 0.32], w: 0.5, h: 0.42, px: 150 });
  },

  /** Forks and umbrellas. Nobody has asked why both. */
  umbrellas(b, S) {
    const { w, h } = S;
    const T = ['oxblood', 'bottle', 'mustard', 'slate', 'coral', 'celadon', 'ink'];
    const n = lod(b, 10, 8);
    each(Math.round(w / 1.05), (i) => {
      const x = -w / 2 + 0.7 + i * 1.02;
      b.at({ x, y: 1.95 - (i % 3) * 0.17, z: 1.05 + (i % 2) * 0.55, rz: i % 2 ? 0.24 : -0.2, rx: 0.35 }, () => {
        b.cyl('iron', { at: [0, 0.28, 0], r: 0.004, h: h - 2.1 + (i % 3) * 0.17, seg: 4, caps: false });
        const R = 0.48;
        const cap = [[R, 0], [R * 0.8, 0.12], [R * 0.45, 0.24], [0, 0.29]];
        b.lathe('cloth', { profile: cap, seg: n, crease: 0.3, tint: T[i % 7] });
        b.lathe('cloth', { profile: [...cap].reverse().map(([r, y]) => [r, y - 0.006]), seg: n, crease: 0.3, tint: T[i % 7] });
        b.cyl('walnut', { at: [0, -0.32, 0], r: 0.009, h: 0.72, seg: 5 });
      });
    });
    // forks, by size, on green baize: the smallest is for teeth
    b.box('cloth', { at: [-w * 0.05, 1.0, 0.05], size: [2.6, 0.95, 0.03], tint: 'bottle', bevel: 0, skip: 'z-' });
    each(9, (i) => {
      const s = 0.2 + i * 0.062;
      const x = -w * 0.05 - 1.15 + i * 0.28;
      b.tube('brass', {
        path: [[x - s * 0.13, 1.1 + s, 0.1], [x - s * 0.13, 1.1 + s * 0.3, 0.1], [x + s * 0.13, 1.1 + s * 0.3, 0.1], [x + s * 0.13, 1.1 + s, 0.1]],
        r: s * 0.034, radial: 5, bend: s * 0.12, caps: true,
      });
      b.cyl('brass', { at: [x, 1.1, 0.1], r: s * 0.034, h: s * 0.28, seg: 5 });
    });
    for (const x of [-w * 0.36, w * 0.33]) {
      b.lathe('brass', { at: [x, 0, 1.5], profile: [[0.2, 0], [0.2, 0.02], [0.17, 0.03], [0.19, 0.5], [0.2, 0.52]], seg: 12 });
      each(6, (i) => b.at({
        x: x + Math.sin(i) * 0.1, y: 0.06, z: 1.5 + Math.cos(i * 1.7) * 0.1, rx: Math.sin(i * 2) * 0.1, rz: Math.cos(i * 3) * 0.1,
      }, () => {
        b.lathe('cloth', { profile: [[0.006, 0], [0.032, 0.2], [0.036, 0.62], [0.01, 0.68]], seg: 6, tint: T[(i * 2) % 7], crease: 1 });
        b.tube('walnut', { path: [[0, 0.66, 0], [0, 0.88, 0], [0.05, 0.91, 0], [0.07, 0.85, 0]], r: 0.012, radial: 5, bend: 0.03 });
      }));
    }
    sign(b, 'IT MAY RAIN|There is no sky. We are only saying.', { style: 'notice', at: [w * 0.4, 1.35, 0.06], w: 0.7, h: 0.8, px: 150 });
  },

  post(b, S, F) {
    const { w } = S;
    // pigeonholes, half of them full
    const nx = 14;
    const ny = 6;
    const X0 = -w * 0.28;
    const k = 0.26;
    b.box('walnut', { at: [X0 + (nx * k) / 2, 1.0, 0.06], size: [nx * k + 0.08, ny * k + 0.08, 0.05], bevel: 0.008, skip: 'z-' });
    for (let i = 0; i <= nx; i++) b.box('walnut', { at: [X0 + i * k, 1.04, 0.2], size: [0.016, ny * k, 0.24], bevel: 0, skip: 'z- y- y+' });
    for (let j = 0; j <= ny; j++) b.box('walnut', {
      at: [X0 + (nx * k) / 2, 1.033 + j * k, 0.2], size: [nx * k, 0.016, 0.24], bevel: 0, skip: 'z- x- x+', seg: 2,
    });
    for (let i = 0; i < nx * ny; i += 1) {
      if ((i * 29) % 7 > 3) continue;
      const x = X0 + ((i % nx) + 0.5) * k;
      const y = 1.052 + Math.floor(i / nx) * k;
      b.box('cloth', {
        at: [x, y, 0.19], rot: [0, 0, ((i * 13) % 5) * 0.05 - 0.1], size: [0.17, 0.05 + ((i * 7) % 5) * 0.028, 0.2],
        tint: i % 11 ? 'ivory' : 0xc4d3cf, bevel: 0, skip: 'z- y-',
      });
    }
    counter(b, { x0: -w / 2 + 0.14, x1: w / 2 - 0.14, z: S.z, d: 0.6 });
    grille(b, -w / 2 + 0.2, w / 2 - 0.2, 1.02, 2.34, S.z - 0.12, [[-w * 0.16, 0.9], [w * 0.2, 0.9]]);
    scales(b, { at: [w * 0.02, 1.02, S.z - 0.34] });
    each(5, (i) => parcel(b, {
      at: [w * 0.33 + (i % 2) * 0.36, i > 2 ? 0.24 : 0.0, 0.9 + (i % 3) * 0.3], ry: i * 0.4, size: [0.34, 0.24, 0.26],
      tint: [0xa8814e, 0x8d6a3c, 0xb79767][i % 3], solid: false,
    }));
    b.box('cloth', { at: [-w * 0.4, 0, 0.9], size: [0.6, 0.85, 0.5], tint: 0x9b7b4b, bevel: 0.12 });
    sign(b, 'HELD POST|K to N. Do not ask who is holding it.', { style: 'notice', at: [-w * 0.4, 1.5, 0.05], w: 0.72, h: 0.8, px: 150 });
    F.counter = frameOf(b, [-w * 0.16, 1.02, S.z + 0.1]);
    F.keeper = frameOf(b, [-w * 0.16, 0, S.z - 1.0]);
  },

  hats(b, S) {
    const { w } = S;
    const T = ['deepgreen', 'oxide', 'ink', 'slate', 'mustard', 'oxblood', 'cream', 'felt'];
    shelving(b, {
      x0: -w / 2 + 0.3, x1: w / 2 - 0.3, ys: [1.0, 1.55, 2.1], every: 0.62,
      item: (r, i, x, y, z) => hat(b, { at: [x, y, z], ry: (i * r) % 3 - 1, kind: (i + r) % 3 ? 'cap' : 'bowler', tint: T[(i * 3 + r * 5) % 8] }),
    });
    // hats on necks, in the window
    each(5, (i) => {
      const x = -w * 0.3 + i * w * 0.12;
      const h = [1.25, 1.5, 1.1, 1.42, 1.2][i];
      b.lathe('walnut', {
        at: [x, 0, 1.6 + (i % 2) * 0.24],
        profile: [[0.13, 0], [0.12, 0.03], [0.025, 0.06], [0.022, h - 0.16], [0.07, h - 0.08], [0.085, h], [0, h + 0.05]], seg: 8, crease: 1,
      });
      hat(b, { at: [x, h, 1.6 + (i % 2) * 0.24], ry: -0.4 + i * 0.2, kind: i % 2 ? 'bowler' : 'cap', tint: T[i] });
    });
    sign(b, 'ONE SIZE|If it does not fit, it is not the hat.', { style: 'notice', at: [w * 0.42, 1.0, 1.0], ry: -0.5, w: 0.6, h: 0.7, px: 150 });
  },

  buns(b, S, F) {
    const { w } = S;
    const loaf = (x, y, z, i) => {
      const t = [0xb87a35, 0xa3622a, 0xc98f4a][i % 3];
      if (i % 4 === 3) b.box('cloth', { at: [x, y, z], ry: 0.2, size: [0.27, 0.15, 0.16], tint: t, bevel: 0.05, gloss: 0.8 });
      else b.sphere('cloth', { at: [x, y, z], r: 0.098, sy: 0.7, seg: lod(b, 9, 7), rings: 4, tint: t, gloss: 0.8 });
    };
    shelving(b, {
      x0: -w / 2 + 0.3, x1: w * 0.12, ys: [0.95, 1.45, 1.95], every: 0.3,
      item: (r, i, x, y, z) => ((i * 7 + r) % 9 ? loaf(x, y, z, i + r) : null),
    });
    // the oven, which is the only warm place aboard, and everybody knows it
    b.at({ x: w * 0.3, z: 0.05 }, () => {
      b.box('tile', { at: [0, 0, 0.35], size: [1.9, 2.35, 0.7], tint: 'cream', bevel: 0.01, skip: 'z- y-', seg: 1.2 });
      for (const y of [0.55, 1.35]) {
        b.box('iron', { at: [0, y, 0.7], size: [1.3, 0.6, 0.05], tint: 'ink', bevel: 0.012, skip: 'z-' });
        b.glow('box', { at: [0, y + 0.2, 0.727], size: [0.8, 0.2, 0.006], tint: 0xff8a34, power: y < 1 ? 4 : 1.6, flicker: 0.3 });
        b.box('brass', { at: [0, y + 0.48, 0.76], size: [0.9, 0.03, 0.03], bevel: 0.006 });
      }
      b.light({ at: [0, 0.9, 1.1], color: 0xff9a4a, power: 4, range: 4, size: 0.3, clear: 0.3 });
    });
    counter(b, { x0: -w / 2 + 0.14, x1: w / 2 - 0.14, z: S.z, d: 0.6, mat: 'tile', tint: 'celadon', top: 'terrazzo' });
    for (const x of [-w * 0.3, -w * 0.05]) {
      b.box('steel', { at: [x, 1.02, S.z - 0.28], size: [0.9, 0.025, 0.4], bevel: 0.006, skip: 'y-' });
      each(8, (i) => loaf(x - 0.33 + (i % 4) * 0.22, 1.045, S.z - 0.37 + (i > 3 ? 0.18 : 0), i % 3));
    }
    till(b, { at: [w * 0.22, 1.02, S.z - 0.34], text: '1 SCRIP' });
    scales(b, { at: [w * 0.38, 1.02, S.z - 0.32], tilt: -0.05 });
    F.counter = frameOf(b, [w * 0.22, 1.02, S.z + 0.1]);
    F.keeper = frameOf(b, [w * 0.22, 0, S.z - 1.0]);
  },

  tickets(b, S, F) {
    const { w, h } = S;
    // two arched windows in a stone-coloured screen
    const W2 = [-w * 0.22, w * 0.16];
    counter(b, { x0: -w / 2 + 0.14, x1: w / 2 - 0.14, z: S.z, d: 0.5, top: 'terrazzo', topTint: 'cream' });
    grille(b, -w / 2 + 0.2, w / 2 - 0.2, 1.02, 2.34, S.z - 0.12, W2.map((x) => [x, 0.8]));
    W2.forEach((x, i) => label(b, i ? 'FERRIES\nclosed' : 'TRAMS', {
      at: [x, 2.42, S.z - 0.075], w: 0.8, h: 0.26, bg: '#1f4a3f', fg: '#ece2c9', px: 130,
    }));
    sign(
      b,
      'TRAMS|Where,When,How long|North Tine,Every 9 min,41 min|South Tine,Every 4 min,38 min|Candlewick,On the hour,2 h|Tacet,Suspended,6 years',
      { style: 'rota', at: [-w * 0.05, 1.1, 0.07], w: 2.6, h: 1.4, px: 200 }
    );
    b.box('walnut', { at: [-w * 0.05, 1.04, 0.04], size: [2.72, 1.52, 0.05], bevel: 0.01, skip: 'z-' });
    // rack of tickets, by colour, which mean nothing
    b.box('walnut', { at: [w * 0.34, 1.15, 0.12], size: [1.1, 1.0, 0.16], bevel: 0.008, skip: 'z-' });
    each(40, (i) => b.box('cloth', {
      at: [w * 0.34 - 0.45 + (i % 8) * 0.128, 1.22 + Math.floor(i / 8) * 0.18, 0.2], size: [0.09, 0.12, 0.012],
      tint: ['coral', 'celadon', 'mustard', 'cream', 'sky'][Math.floor(i / 8)], bevel: 0, skip: 'z- y-',
    }));
    F.counter = frameOf(b, [W2[0], 1.02, S.z + 0.1]);
    F.keeper = frameOf(b, [W2[0], 0, S.z - 0.95]);
    F.h = h;
  },

  /** Quartermaster's stores: a counter, a cage, and shelves of things you may sign for. */
  stores(b, S, F) {
    const { w } = S;
    shelving(b, { x0: -w / 2 + 0.25, x1: w / 2 - 0.25, ys: [0.45, 1.05, 1.65, 2.2], d: 0.45, every: 0.62, item: (r, i, x, y, z) => {
      const k = (i * 5 + r * 3) % 7;
      if (k < 2) b.box('enamel', {
        at: [x, y, z], size: [0.38, 0.26, 0.32], tint: ['bottle', 'ochre', 'slate'][k + (r % 2)], bevel: 0.014, skip: 'y-',
      });
      else if (k === 2) b.torus('rubber', { at: [x, y + 0.05, z], R: 0.14, r: 0.05, seg: 12, tubeSeg: 6, tint: 'ink' });
      else if (k === 3) parcel(b, { at: [x, y, z], size: [0.34, 0.2, 0.26] });
      else if (k === 4) each(3, (q) => jar(b, { at: [x - 0.13 + q * 0.13, y, z], tint: ['ochre', 'oxblood', 'bottle'][q], h: 0.2 }));
      else if (k === 5) bookRow(b, { at: [x, y, z], w: 0.36, seed: i + r * 9 });
      else b.cyl('brass', { at: [x, y, z], r: 0.09, h: 0.24, seg: 10 });
    } });
    counter(b, { x0: -w / 2 + 0.14, x1: w / 2 - 0.14, z: S.z, d: 0.62, mat: 'enamel', tint: 'slate' });
    grille(b, -w / 2 + 0.2, w / 2 - 0.2, 1.02, 2.34, S.z - 0.12, [[0, 1.7]]);
    label(b, 'SIGN FOR IT.\nThen we will look for it.', { at: [w * 0.33, 1.3, S.z - 0.08], w: 0.6, h: 0.3, bg: '#efe6d2' });
    till(b, { at: [0.5, 1.02, S.z - 0.36], text: 'SIGN' });
    F.counter = frameOf(b, [0, 1.02, S.z + 0.1]);
    F.keeper = frameOf(b, [0, 0, S.z - 1.05]);
  },

  /** An open alcove with the workbench in it. You walk in. */
  workbench(b, S, F) {
    Object.assign(F, workbench(b, { at: [0, 0, 0.06], w: S.w - 1.6 }));
    for (const s of [-1, 1]) coneLamp(b, { at: [s * S.w * 0.2, S.h, 0.75], drop: 1.35, power: 12 });
    hungCoat(b, { at: [S.w / 2 - 0.42, 1.85, 0.06], tint: 'slate' });
    basket(b, { at: [-S.w / 2 + 0.5, 0, 0.5], tint: 'slate', fill: 0x6a6358 });
  },
};

/** Barber's chair: iron base, oxblood leather, a footrest. (420, 600) */
export function barberChair(b, o) {
  prop(b, o, () => {
    const n = lod(b, 14, 10);
    b.lathe('iron', { tint: 'ink', profile: [[0.32, 0], [0.31, 0.03], [0.1, 0.09], [0.075, 0.42], [0.2, 0.47]], seg: n, crease: 0.8 });
    b.box('leather', { at: [0, 0.47, 0], size: [0.56, 0.14, 0.54], tint: 'oxblood', bevel: 0.05 });
    b.box('leather', { at: [0, 0.6, -0.27], rot: [-0.24, 0, 0], size: [0.54, 0.66, 0.12], tint: 'oxblood', bevel: 0.045 });
    b.box('leather', { at: [0, 1.28, -0.44], rot: [-0.24, 0, 0], size: [0.28, 0.17, 0.09], tint: 'oxblood', bevel: 0.035 });
    for (const s of [-1, 1]) {
      b.tube('brass', {
        path: [[s * 0.3, 0.5, -0.2], [s * 0.33, 0.76, -0.22], [s * 0.33, 0.76, 0.2], [s * 0.3, 0.5, 0.24]], r: 0.017, radial: 6, bend: 0.07,
      });
      b.box('leather', { at: [s * 0.33, 0.772, -0.02], size: [0.075, 0.04, 0.34], tint: 'oxblood', bevel: 0.015 });
      b.tube('brass', { path: [[s * 0.2, 0.48, 0.24], [s * 0.2, 0.2, 0.52]], r: 0.013, radial: 5 });
    }
    b.box('brass', { at: [0, 0.17, 0.56], rot: [0.35, 0, 0], size: [0.46, 0.03, 0.17], bevel: 0.01 });
    b.wall({ size: [0.6, 0.7, 0.6], noNav: true });
  });
}
/** Brass bars with arched openings to talk through. holes: [[centre x, width], ...] */
export function grille(b, x0, x1, y0, y1, z, holes = []) {
  const rail = (y, r = 0.02) => b.cyl('brass', { at: [x0, y, z], rot: [0, 0, -HALF], r, h: x1 - x0, seg: 6 });
  rail(y1, 0.024);
  const n = Math.round((x1 - x0) / lod(b, 0.115, 0.145));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const h = holes.find(([c, w]) => Math.abs(x - c) < w / 2);
    const foot = h ? y0 + 0.42 + Math.sqrt(Math.max(0, 1 - Math.pow((x - h[0]) / (h[1] / 2), 2))) * 0.34 : y0;
    b.box('brass', { at: [x, foot, z], size: [0.013, y1 - foot, 0.013], bevel: 0 , skip: 'y- y+' });
  }
  for (const [c, w] of holes) {
    const P = [[c - w / 2, y0, z], [c - w / 2, y0 + 0.42, z]];
    for (let i = 1; i < 8; i++) P.push([c - (Math.cos((i / 8) * Math.PI) * w) / 2, y0 + 0.42 + Math.sin((i / 8) * Math.PI) * 0.34, z]);
    P.push([c + w / 2, y0 + 0.42, z], [c + w / 2, y0, z]);
    b.tube('brass', { path: P, r: 0.019, radial: 6, bend: 0, seg: 9 });
  }
}
/**
 * The workbench: vice, drawers, a board of tools with their outlines painted on, a lamp and a mat to put the gun on.
 * Frame: wall at z = 0. o: w (4.6). Returns { mat (where the thing you are working on lies), stand, vice }. (about 1900)
 */
export function workbench(b, o = {}) {
  const w = o.w || 4.6;
  const F = {};
  prop(b, o, () => {
    const d = 0.78;
    const y = 0.92;
    b.box('walnut', { at: [0, y - 0.07, d / 2], size: [w, 0.07, d], bevel: 0.012, seg: 1.2 });
    b.box('brass', { at: [0, y - 0.062, d + 0.004], size: [w, 0.05, 0.012], bevel: 0.003, skip: 'z-' });
    for (const [x, k] of [[-w / 2 + 0.4, 4], [w / 2 - 0.4, 3]]) {
      b.box('enamel', { at: [x, 0.05, d / 2], size: [0.72, y - 0.12, d - 0.08], tint: 'bottle', bevel: 0.012, skip: 'y- z-' });
      each(k, (i) => {
        const h = (y - 0.2) / k;
        b.box('enamel', { at: [x, 0.09 + i * h, d - 0.032], size: [0.66, h - 0.02, 0.02], tint: 'bottle', bevel: lod(b, 0.006, 0), skip: 'z-' });
        b.box('brass', { at: [x, 0.09 + i * h + h * 0.42, d - 0.01], size: [0.16, 0.02, 0.022], bevel: 0.004, skip: 'z-' });
      });
    }
    b.box('iron', { at: [0, 0.28, d - 0.1], size: [w - 1.6, 0.05, 0.05], tint: 'ink', bevel: 0.01 });
    // tool board
    b.box('enamel', { at: [0, 1.12, 0.02], size: [w, 1.15, 0.04], tint: 0xb9ad8e, bevel: 0.008, skip: 'z-', seg: 1 });
    sign(b, S_TOOLS, { style: 'tools', at: [0, 1.16, 0.041], w: w - 0.1, h: 1.07, px: 110 });
    sign(b, 'WORKBENCH\nPUT IT BACK HOW IT WAS, BUT BETTER', { style: 'plate', at: [0, 2.32, 0.02], w: 2.4, h: 0.34 });
    toolRow(b, w);
    b.box('rubber', { at: [0.1, y, d / 2 + 0.06], size: [1.5, 0.008, 0.52], tint: 'deepgreen', bevel: 0.002, skip: 'y-' });
    // vice
    b.at({ x: -w / 2 + 0.95, y, z: d - 0.14 }, () => {
      b.box('iron', { size: [0.16, 0.05, 0.2], tint: 'oxide', bevel: 0.012 });
      b.box('iron', { at: [0, 0.05, -0.03], size: [0.11, 0.12, 0.1], tint: 'oxide', bevel: 0.016 });
      b.box('iron', { at: [0, 0.05, 0.095], size: [0.13, 0.12, 0.05], tint: 'oxide', bevel: 0.014 });
      b.cyl('steel', { at: [0, 0.075, 0.1], rot: [HALF, 0, 0], r: 0.014, h: 0.13, seg: 7 });
      b.cyl('steel', { at: [-0.1, 0.075, 0.215], rot: [0, 0, -HALF], r: 0.007, h: 0.2, seg: 5 });
    });
    each(5, (i) => jar(b, { at: [w / 2 - 0.3 - i * 0.13, y, 0.12], r: 0.05, h: 0.13, tint: ['ochre', 'slate', 'rust', 'cream', 'ink'][i] }));
    kettle(b, { at: [-w / 2 + 0.3, y, 0.3], ry: 2.2, tint: 'celadon' });
    cup(b, { at: [-w / 2 + 0.58, y, 0.42], ry: 1 });
    b.wall({ at: [0, 0, d / 2], size: [w, y, d], surf: 'wood' });
    F.mat = frameOf(b, [0.1, y + 0.01, d / 2 + 0.06], { w: 1.5, d: 0.52 });
    F.vice = frameOf(b, [-w / 2 + 0.95, y + 0.17, d - 0.05]);
    F.stand = frameOf(b, [0.1, 0, d + 0.55]);
  });
  return F;
}
const S_TOOLS = 'tools';
/** What still hangs on the board. The outlines are painted by the `tools` sign in the same places. */
function toolRow(b, w) {
  for (const [x, y, s, kind] of TOOLS) {
    if (Math.abs(x) > w / 2 - 0.25 || kind === 'gone') continue;
    b.at({ x, y: 1.16 + y, z: 0.05 }, () => {
      if (kind === 'fork') {
        const bar = (X, Y, W, H) => b.box('steel', { at: [X, Y, 0], size: [W, H, 0.018], bevel: lod(b, 0.005, 0), skip: 'z-' });
        for (const q of [-1, 1]) bar(q * 0.035 * s, 0.1 * s, 0.018, 0.25 * s);
        bar(0, 0.09 * s, 0.07 * s + 0.018, 0.02);
        bar(0, 0, 0.018, 0.09 * s);
      } else if (kind === 'spanner') {
        b.box('steel', { size: [0.026, 0.3 * s, 0.012], bevel: 0.004 });
        for (const q of [0, 0.3 * s]) b.lathe('steel', {
          at: [0, q, -0.006], rot: [HALF, 0, 0], profile: [[0.036, 0], [0.036, 0.018], [0.018, 0.02]], seg: 6,
        });
      } else if (kind === 'hammer') {
        b.cyl('walnut', { r: 0.013, h: 0.32 * s, seg: 6 });
        b.box('iron', { at: [0, 0.3 * s, 0], size: [0.15, 0.05, 0.045], bevel: 0.012, tint: 'ink' });
      } else {
        b.cyl('steel', { r: 0.006, h: 0.2 * s, seg: 5 });
        b.cyl('walnut', { at: [0, 0.2 * s, 0], r: 0.017, h: 0.11 * s, seg: 7, tint: 'oxblood' });
      }
    });
  }
}
/** [x, y above the board's foot, size, kind]. One hook is empty: the B flat fork. */
export const TOOLS = [
  ...each(4, (i) => [-1.8 + i * 0.24, 0.1, 0.8 + i * 0.2, 'spanner']),
  ...each(7, (i) => [-0.52 + i * 0.17, 0.1, 1.9 - i * 0.2, i === 3 ? 'gone' : 'fork']),
  ...each(3, (i) => [0.92 + i * 0.26, 0.1, 1 + i * 0.2, 'hammer']),
  ...each(4, (i) => [-0.4 + i * 0.14, 0.76, 0.8, 'driver']),
  ...each(4, (i) => [0.56 + i * 0.15, 0.72, 0.9, 'driver']),
];
setToolBoard(TOOLS);

// ---- the front ------------------------------------------------------------------------------------------------------
/** What each kind looks like unless told otherwise. open: counter with no glass. door: which end the door is. */
export const SHOP = {
  canteen: { sign: "MOTHER PELL'S", sub: 'Soup and others', tint: 'oxblood', awning: ['cream', 'oxblood'], open: true, w: 15.6 },
  barber: { sign: 'HONE', sub: 'Hair. A trim, or a trim', tint: 'bottle', awning: null, pole: true },
  boots: { sign: 'BOOTS', sub: 'Mended, within reason', tint: 'rust', awning: ['cream', 'rust'] },
  umbrellas: { sign: 'FORKS & UMBRELLAS', sub: 'It may rain', tint: 'slate', awning: ['cream', 'slate'] },
  post: { sign: 'POST', sub: 'Letters in', tint: 'oxblood', awning: null, open: true },
  hats: { sign: 'HATS', sub: 'One size', tint: 'felt', awning: ['cream', 'felt'] },
  buns: { sign: 'BUNS', sub: 'Also bread', tint: 'ochre', awning: ['cream', 'mustard'], open: true },
  tickets: { sign: 'TRAMS & FERRIES', sub: 'Trams', tint: 'bottle', awning: null, open: true },
  stores: { sign: 'STORES', sub: 'Within reason', tint: 'slate', awning: null, open: true },
  workbench: { sign: 'WORKBENCH', sub: 'Your own', tint: 'bottle', awning: null, open: true, walkIn: true },
};
/**
 * One shop. o: at, ry, kind (see SHOP), w (7.7), d (2.5), h (3.6), sign, sub, tint, awning [a, b] | null, menu (canteen slate),
 * split (awning in two halves, for a column in the middle), roof (a cornice, when nothing is built over it),
 * closed (shutter down, no room behind it), chalk (what is written on the shutter), power (room light), group.
 * Returns { kind, sign, counter?, keeper?, front, ...own frames }. 1.6k to 7k triangles open, about 700 closed.
 */
export function shopfront(b, o) {
  const K = { ...SHOP[o.kind], ...o };
  const w = o.w || SHOP[o.kind].w || 7.7;
  const d = o.d || 2.5;
  const h = o.h || 3.6;
  const F = { kind: o.kind };
  prop(b, o, () =>
    polished(b, () => {
      const S = { w, d, h, z: d - 0.1, o };
      room(b, S, K);
      face(b, S, K, F);
      if (o.roof) roof(b, S, K);
      if (o.closed) b.wall({ at: [0, 0, d - 0.16], size: [w, h, 0.3] });
      else {
        if (K.walkIn) GOODS[o.kind](b, S, F);
        else coarse(b, () => GOODS[o.kind](b, S, F));
        if (o.kind !== 'canteen') b.light({
          at: [0, h - 0.75, d * 0.48], color: 0xffd9a6, power: o.power ?? 9, range: 7, size: 0.35, clear: 0.3, group: o.group,
        });
        else for (const s of [-1, 1]) b.light({
          at: [s * w * 0.26, h - 0.6, 1.0], color: 0xffd9a6, power: o.power ?? 9, range: 7, size: 0.35, clear: 0.3, group: o.group,
        });
        if (!K.walkIn) b.wall({
          at: [0, K.open ? 1.02 : 0, d - 0.1], size: [w, h - (K.open ? 1.02 : 0), 0.12], see: true, noNav: true, shot: !K.open,
        });
      }
      F.front = frameOf(b, [0, 0, d + 0.9]);
    }),
  );
  return F;
}
const SIDE = [
  'HAVE YOU SUNG TODAY|You will feel the difference. So shall we.', 'LEND AN EAR|We are building one.',
  'WARM HANDS|It is the pipes. You are welcome.',
];
/** Floor, back, sides and ceiling of the little room. */
function room(b, S, K) {
  const { w, h, d } = S;
  const x = w / 2;
  for (const s of [-1, 1]) {
    b.box('enamel', { at: [s * (x - 0.05), 0, d / 2 - 0.05], size: [0.1, h, d - 0.1], tint: 'cream', bevel: 0, skip: 'y- y+ z-', seg: 1.4 });
    b.wall({ at: [s * (x - 0.05), 0, d / 2], size: [0.1, h, d], noNav: true });
  }
  if (S.o.closed) return;
  for (const s of [-1, 1])
    b.at({ x: s * (x - 0.104), z: d / 2 - 0.05, ry: -s * HALF }, () => {
      quad(b, 'tile', -d / 2 + 0.08, d / 2 - 0.1, 0, 0.9, 0, { tint: K.tint, seg: 1.2 });
      b.box('walnut', { at: [0, 0.88, 0], size: [d - 0.18, 0.06, 0.03], bevel: 0.006, skip: 'z- x- x+' });
      if (!K.walkIn) sign(
        b, s > 0 ? K.poster || SIDE[S.o.kind.length % SIDE.length] : SIDE[(K.sign.length * 3) % SIDE.length],
        { style: 'poster', art: s > 0 ? 'cup' : 'ear', at: [0.1, 1.2, 0], w: 0.8, h: 1.12, px: 130 }
      );
    });
  b.box('walnut', { at: [0, 0.88, 0.035], size: [w - 0.2, 0.06, 0.03], bevel: 0.006, skip: 'z- x- x+' });
  quad(b, 'enamel', -x + 0.1, x - 0.1, 0.9, h - 0.04, 0.03, { tint: K.inside || 0xe2d2ae, seg: 1.1 });
  quad(b, 'tile', -x + 0.1, x - 0.1, 0, 0.9, 0.03, { tint: K.tint, seg: 1.1 });
  b.quad('lino', {
    tint: K.floor, p: [[-x + 0.1, 0.012, d - 0.12], [x - 0.1, 0.012, d - 0.12], [x - 0.1, 0.012, 0.03], [-x + 0.1, 0.012, 0.03]], seg: 1.1,
  });
  b.quad('enamel', {
    tint: 'cream', p: [[-x + 0.1, h - 0.04, 0.03], [x - 0.1, h - 0.04, 0.03], [x - 0.1, h - 0.04, d - 0.1], [-x + 0.1, h - 0.04, d - 0.1]],
    seg: 1.2,
  });
}
/** For a shop with nothing over it: a cornice, a flat roof, a brass ball at each corner. */
function roof(b, { w, h, d }, K) {
  b.box('enamel', { at: [0, h - 0.02, d / 2 + 0.05], size: [w + 0.16, 0.12, d + 0.2], tint: 'cream', bevel: 0.03, skip: 'z-', seg: 1.6 });
  b.box('brass', { at: [0, h + 0.1, d / 2 + 0.05], size: [w + 0.04, 0.03, d + 0.08], bevel: 0.008, skip: 'z- y-', seg: 1.8 });
  for (const s of [-1, 1]) {
    b.lathe('brass', {
      at: [s * (w / 2 - 0.14), h + 0.12, d - 0.05], profile: [[0.1, 0], [0.09, 0.05], [0.03, 0.09], [0.03, 0.14]], seg: 8, crease: 0.8,
    });
    b.sphere('brass', { at: [s * (w / 2 - 0.14), h + 0.24, d - 0.05], r: 0.09, seg: lod(b, 10, 7), rings: 5 });
    if (K.awning !== undefined) quadSide(b, s, w, h, d, K);
  }
}
/** Outside of a side wall: a dado in the shop's colour under the cream. */
function quadSide(b, s, w, h, d, K) {
  b.at({ x: s * (w / 2 + 0.002), z: d / 2 - 0.05, ry: s * HALF }, () => {
    quad(b, 'enamel', -d / 2 + 0.06, d / 2 - 0.06, 0, 1.0, 0, { tint: K.tint, seg: 1.3 });
    b.box('brass', { at: [0, 0.98, 0], size: [d - 0.12, 0.04, 0.03], bevel: 0.008, skip: 'z- x- x+' });
  });
}
/** The street side: corner posts, sign board, top lights, glass or counter, blind. */
function face(b, S, K, F) {
  const { w, h, d } = S;
  const T = K.tint;
  const x = w / 2;
  const sill = 0.68;
  const head = 2.42; // underside of the top lights
  const fy = h - 0.66; // underside of the sign board
  b.at({ z: d - 0.1 }, () => {
    for (const s of [-1, 1]) {
      b.box('enamel', { at: [s * (x - 0.14), 0, 0.03], size: [0.28, h, 0.16], tint: T, bevel: 0.016, skip: 'y- z-', seg: 1.5 });
      b.box('brass', { at: [s * (x - 0.14), 0, 0.05], size: [0.3, 0.2, 0.17], bevel: 0.012, skip: 'y- z-' });
      b.box('brass', { at: [s * (x - 0.14), fy - 0.1, 0.05], size: [0.31, 0.07, 0.17], bevel: 0.012, skip: 'z-' });
    }
    b.box('enamel', { at: [0, fy, 0.05], size: [w - 0.02, h - fy, 0.18], tint: T, bevel: 0.014, skip: 'z-', seg: 1.5 });
    for (const y of [fy, h - 0.05]) b.box('brass', { at: [0, y, 0.155], size: [w - 0.02, 0.035, 0.04], bevel: 0.008, skip: 'z- x- x+' });
    const sw = Math.min(w - 1.2, Math.max(3, K.sign.length * 0.44));
    sign(b, K.sign, { style: 'gilt', at: [0, fy + 0.1, 0.136], w: sw, h: 0.46, px: 130, gloss: 0.6 });
    F.sign = frameOf(b, [0, fy + 0.33, 0.15], { w: sw, h: 0.46 });
    // a trough under the board that lights it
    b.box('brass', { at: [0, fy + 0.02, 0.24], size: [sw + 0.3, 0.05, 0.05], bevel: 0.012 });
    b.glow('box', { at: [0, fy + 0.07, 0.235], size: [sw + 0.2, 0.006, 0.03], tint: 0xffdcae, power: S.o.closed ? 0.2 : 3 });
    if (!S.o.closed) b.light({
      type: 'tube', at: [-sw / 2, fy + 0.16, 0.36], to: [sw / 2, fy + 0.16, 0.36], color: 0xffd6a4, power: 2.6, range: 3.6, size: 0.1,
      clear: 0.24,
    });
    const X0 = -x + 0.28;
    const X1 = x - 0.28;
    if (S.o.closed) {
      rollShutter(b, { x0: X0, x1: X1, h: fy, z: 0.0, tint: K.shutter, chalk: S.o.chalk });
      b.box('brass', { at: [0, 0.02, 0.05], size: [0.09, 0.11, 0.05], bevel: 0.014 });
      return;
    }
    // milk-glass top lights: a warm band all along the street
    const door = K.open ? 0 : 1.05;
    const n = Math.max(2, Math.round((X1 - X0) / 0.62));
    b.glow('quad', {
      p: [[X0, head + 0.05, 0.02], [X1, head + 0.05, 0.02], [X1, fy - 0.03, 0.02], [X0, fy - 0.03, 0.02]], tint: 0xffc67e, power: 0.8, seg: 2.4,
    });
    for (let i = 1; i < n; i++) b.box('brass', {
      at: [X0 + ((X1 - X0) * i) / n, head + 0.04, 0.032], size: [0.022, fy - head - 0.06, 0.022], bevel: 0, skip: 'z- y- y+',
    });
    b.box('walnut', { at: [0, head, 0.04], size: [X1 - X0, 0.06, 0.1], bevel: 0.012 });
    if (K.awning) {
      const n = S.o.split ? 2 : 1;
      const aw = (X1 - X0 + 0.2) / n - (n - 1) * 0.3;
      for (let i = 0; i < n; i++) awning(b, {
        at: [n > 1 ? (i ? 1 : -1) * (aw / 2 + 0.3) : 0, fy - 0.02, 0.16], w: aw, out: 0.9, fall: 0.44, tints: K.awning,
      });
    }
    if (K.sub) label(b, K.sub, { at: [0, fy - 0.27, 0.045], w: Math.min(3.2, K.sub.length * 0.118), h: 0.18, bg: '#efe6d2', fg: '#3a2a1e', px: 120 });
    if (K.open) return;
    // glass shopfront with a door at the left end
    const gx = X0 + door;
    b.box('enamel', { at: [(gx + X1) / 2, 0, 0.02], size: [X1 - gx, sill, 0.12], tint: T, bevel: 0.01, skip: 'y- z-', seg: 1.4 });
    b.box('brass', { at: [(gx + X1) / 2, 0, 0.085], size: [X1 - gx, 0.16, 0.02], bevel: 0.004, skip: 'z- y-' });
    b.box('walnut', { at: [(gx + X1) / 2, sill - 0.03, 0.03], size: [X1 - gx, 0.05, 0.2], bevel: 0.012 });
    b.quad('glass', { p: [[gx, sill, 0.03], [X1, sill, 0.03], [X1, head, 0.03], [gx, head, 0.03]], nu: 1, nv: 1 });
    const m = Math.max(2, Math.round((X1 - gx) / 1.5));
    for (let i = 0; i <= m; i++) b.box('brass', {
      at: [gx + ((X1 - gx) * i) / m, sill, 0.035], size: [0.04, head - sill, 0.045], bevel: 0.008, skip: 'y- y+',
    });
    b.at({ x: X0 + door / 2 - 0.02 }, () => {
      for (const s of [-1, 1]) b.box('walnut', { at: [s * 0.45, 0, 0.02], size: [0.11, head, 0.07], bevel: 0.01, skip: 'y-' });
      b.box('walnut', { at: [0, 0.02, 0.02], size: [0.8, 0.72, 0.06], bevel: 0.01 });
      b.box('walnut', { at: [0, head - 0.14, 0.02], size: [0.8, 0.14, 0.06], bevel: 0.01 });
      b.box('brass', { at: [0, 0.04, 0.052], size: [0.74, 0.18, 0.008], bevel: 0.002, skip: 'z-' });
      b.quad('glass', { p: [[-0.4, 0.74, 0.02], [0.4, 0.74, 0.02], [0.4, head - 0.14, 0.02], [-0.4, head - 0.14, 0.02]], nu: 1, nv: 1 });
      b.tube('brass', { path: [[0.33, 0.95, 0.05], [0.33, 0.95, 0.1], [0.33, 1.3, 0.1], [0.33, 1.3, 0.05]], r: 0.012, radial: 6, bend: 0.03 });
      label(b, 'OPEN', { at: [0, 1.5, 0.028], w: 0.26, h: 0.11, bg: '#1f4a3f', fg: '#ece2c9', px: 130 });
    });
    if (K.pole)
      b.at({ x: X0 + door + 0.02, y: 1.5, z: 0.3 }, () => {
        const P = each(8, (i) => i);
        for (const i of P) b.cyl('enamel', {
          at: [0, i * 0.11, 0], r: 0.062, h: 0.11, seg: lod(b, 12, 9), caps: false, tint: i % 2 ? 'cream' : 'oxblood',
        });
        for (const y of [-0.05, 0.88]) b.lathe('brass', {
          at: [0, y, 0], profile: [[0.04, 0], [0.078, 0.012], [0.078, 0.05], [0.04, 0.06]], seg: 10,
        });
        b.sphere('brass', { at: [0, 0.93, 0], r: 0.055, seg: 9, rings: 6 });
        for (const y of [0.0, 0.82]) b.box('brass', { at: [0, y, -0.14], size: [0.03, 0.03, 0.22], bevel: 0.006 });
      });
  });
}

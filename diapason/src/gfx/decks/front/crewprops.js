// What the crew sleep in, sit on, eat off and hang up. Wall things: wall at z = 0, +z into the room. The rest face +z.
import { sign } from '../../kit.js';
import { bright, cushion, frameOf, isModel, label, lod, prism, prop } from './util.js';
import { keys, pipeRow, readingLamp } from './parts.js';
import { stool } from './desks.js';
import {
  basket, bookRow, bottle, boots, cup, hat, hungCoat, jar, kettle, newspaper, pie, plates, radio, teapot, telephone, typewriter,
} from './goods.js'; // prettier-ignore
import './signs.js';

const HALF = Math.PI / 2;
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n > 1 ? i / (n - 1) : 0.5));
/** Zigzag for prism(): n folds from x0 to x1, d deep. */
const pleats = (x0, x1, n, d) => each(n * 2 + 1, (i, t) => [x0 + (x1 - x0) * t, (i % 2 ? 1 : -1) * d * (0.7 + 0.3 * Math.sin(i * 2.3))]);
/** Hanging cloth with folds, seen from both sides. */
function hang(b, x0, x1, y0, y1, z, tint, n = 5, d = 0.035) {
  const P = pleats(x0, x1, n, d).map(([x, q]) => [x, z + q]);
  prism(b, 'cloth', P, y0, y1, { crease: 1.2, tint });
  prism(b, 'cloth', [...P].reverse().map(([x, q]) => [x, q - 0.006]), y0, y1, { crease: 1.2, tint });
}

// ---- sleeping -------------------------------------------------------------------------------------------------------
/**
 * Bunk beds against a wall, 2.05 long, 0.88 deep. o: tiers (2), h (1.92), tint (blankets, a list), frame (enamel tint), curtain (tint | false),
 * plate (text on the lower rail), made (true; false for just got up), shelf (true), ladder (1 | -1 | 0: which end), lamp (true).
 * Returns { berths: [{ x, y, z, w, d }], plate, lamp }: a berth frame sits on top of its mattress. (1.1k, 1.7k)
 */
export const bunk = bright((b, o) => {
  const W = 2.05;
  const D = 0.88;
  const n = o.tiers || 2;
  const H = o.h || (n > 1 ? 1.92 : 1.1);
  const T = o.frame || 'bottle';
  const col = [].concat(o.tint || ['oxblood', 'slate']);
  const F = { berths: [] };
  const seg = lod(b, 8, 6);
  for (const x of [-W / 2 + 0.03, W / 2 - 0.03])
    for (const z of [0.05, D - 0.04]) {
      b.cyl('enamel', { at: [x, 0, z], r: 0.024, h: H, seg, tint: T, caps: false });
      b.sphere('brass', { at: [x, H - 0.01, z], r: 0.036, seg: 7, rings: 5 });
    }
  for (let k = 0; k < n; k++) {
    const y = 0.4 + k * 0.96;
    b.box('enamel', { at: [0, y - 0.09, D - 0.04], size: [W - 0.08, 0.1, 0.035], tint: T, bevel: 0.01, skip: 'x- x+' });
    b.box('enamel', { at: [0, y - 0.09, 0.05], size: [W - 0.08, 0.1, 0.03], tint: T, bevel: 0, skip: 'x- x+ z-' });
    b.quad('enamel', {
      tint: 'cream',
      p: [[-W / 2 + 0.05, y - 0.02, 0.05], [W / 2 - 0.05, y - 0.02, 0.05], [W / 2 - 0.05, y - 0.02, D - 0.05], [-W / 2 + 0.05, y - 0.02, D - 0.05]],
    });
    for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) b.box('enamel', {
      at: [x, y - 0.06, D / 2], size: [0.03, 0.06, D - 0.1], tint: T, bevel: 0, skip: 'z- z+',
    });
    b.at({ x: 0, y, z: D / 2 }, () => cushion(b, 'cloth', { size: [W - 0.12, 0.13, D - 0.12], puff: 0.02, square: 6, tint: 0xe6dcc6 }));
    // blanket: tucked in, or thrown back
    const c = col[k % col.length];
    if (o.made === false && k === 0) {
      b.at({ x: 0.36, y: y + 0.1, z: D / 2 + 0.08, ry: 0.16 }, () => cushion(b, 'cloth', { size: [0.95, 0.13, 0.7], puff: 0.05, tint: c }));
      b.at({
        x: -0.62, y: y + 0.1, z: D / 2 + 0.12, ry: -0.5, rz: 0.06,
      }, () => cushion(b, 'cloth', { size: [0.46, 0.12, 0.3], puff: 0.05, tint: 'ivory' }));
    } else {
      b.box('cloth', { at: [0.22, y + 0.02, D / 2], size: [W - 0.56, 0.135, D - 0.1], tint: c, bevel: 0.035, skip: 'y-', seg: 0.6 });
      b.box('cloth', { at: [-0.52, y + 0.124, D / 2], size: [0.2, 0.036, D - 0.098], tint: 'ivory', bevel: 0.012, skip: 'y-' });
      b.at({ x: -W / 2 + 0.36, y: y + 0.12, z: D / 2 }, () => cushion(b, 'cloth', { size: [0.46, 0.12, 0.4], puff: 0.05, tint: 'ivory' }));
    }
    F.berths.push(frameOf(b, [0, y + 0.15, D / 2], { w: W, d: D }));
    if (o.shelf !== false) {
      b.box('walnut', { at: [-W / 2 + 0.33, y + 0.5, 0.075], size: [0.5, 0.02, 0.14], bevel: 0.005, skip: 'z-' });
      if (k) cup(b, { at: [-W / 2 + 0.2, y + 0.52, 0.09], ry: 1, tea: false });
      bookRow(b, { at: [-W / 2 + 0.42, y + 0.52, 0.08], w: 0.16, d: 0.12, seed: k * 5 + (o.seed || 0) });
    }
    if (o.curtain !== false) {
      const yt = y + (k === n - 1 && n > 1 ? H - y - 0.12 : 0.78);
      b.cyl('brass', { at: [-W / 2 + 0.04, yt, D + 0.0], rot: [0, 0, -HALF], r: 0.009, h: W - 0.08, seg: 5, caps: false });
      const open = k ? 0.34 : 0.42;
      hang(b, W / 2 - 0.06 - open, W / 2 - 0.06, y - 0.02, yt - 0.01, D + 0.005, o.curtain || 'mustard', 4, 0.03);
    }
  }
  if (o.lamp !== false) {
    const y = 0.4 + 0.62;
    b.lathe('brass', {
      at: [-W / 2 + 0.72, y, 0.04], rot: [HALF - 0.5, 0, 0], profile: [[0.045, 0], [0.03, 0.05], [0.012, 0.06], [0.01, 0.1]], seg: 7,
    });
    b.glow('sphere', { at: [-W / 2 + 0.72, y - 0.02, 0.075], r: 0.022, seg: 6, rings: 4, tint: 0xffdca8, power: 5 });
    b.light({ at: [-W / 2 + 0.72, y - 0.04, 0.2], color: 0xffcf98, power: o.power ?? 1.1, range: 2.6, size: 0.05, clear: 0.1 });
    F.lamp = frameOf(b, [-W / 2 + 0.72, y, 0.08]);
  }
  if (n > 1 && o.ladder !== 0) {
    const x = (o.ladder || 1) * (W / 2 - 0.3);
    for (const s of [-1, 1]) b.cyl('enamel', { at: [x + s * 0.17, 0, D + 0.05], r: 0.014, h: 1.5, seg: 5, tint: T });
    for (let i = 0; i < 5; i++) b.cyl('enamel', {
      at: [x - 0.17, 0.26 + i * 0.27, D + 0.05], rot: [0, 0, -HALF], r: 0.011, h: 0.34, seg: 5, caps: false, tint: T,
    });
  }
  if (o.plate !== false) {
    sign(b, o.plate || '40-117\nONE PERSON ONLY', { style: 'plate', at: [-0.3, 0.315, D - 0.022], w: 0.5, h: 0.09, px: 300 });
    F.plate = frameOf(b, [-0.3, 0.36, D]);
  }
  // a drawer underneath for everything you own
  b.box('walnut', { at: [-0.4, 0.03, D / 2 + 0.05], size: [0.95, 0.24, D - 0.18], bevel: 0.01, skip: 'y- z-' });
  b.box('brass', { at: [-0.4, 0.16, D - 0.035], size: [0.16, 0.022, 0.024], bevel: 0.006, skip: 'z-' });
  b.wall({ at: [0, 0, D / 2], size: [W, 0.54, D], noNav: true, surf: 'cloth' });
  if (n > 1) b.wall({ at: [0, 1.2, D / 2], size: [W, 0.36, D], noNav: true });
  return F;
});

// ---- sitting --------------------------------------------------------------------------------------------------------
/** Bentwood chair. o: at, ry, tint (seat). Returns its seat frame. (190, 330) */
export function bentChair(b, o = {}) {
  let F;
  prop(b, o, () => {
    const q = { radial: lod(b, 6, 4), seg: lod(b, 0.5, 1) };
    b.lathe('walnut', { at: [0, 0.43, 0], profile: [[0.19, 0], [0.205, 0.012], [0.2, 0.03], [0.17, 0.036]], seg: lod(b, 16, 10) });
    b.lathe(o.tint ? 'leather' : 'cloth', {
      at: [0, 0.462, 0], tint: o.tint || 0xb58a4a, profile: [[0.172, 0], [0.1, 0.008], [0, 0.008]], seg: lod(b, 16, 10),
    });
    for (const s of [-1, 1]) b.tube('walnut', { path: [[s * 0.14, 0.44, 0.13], [s * 0.17, 0, 0.19]], r: 0.016, taper: (t) => 1 - 0.3 * t, ...q });
    b.tube('walnut', {
      path: [
        [-0.17, 0, -0.2], [-0.16, 0.45, -0.15], [-0.17, 0.8, -0.2], [-0.09, 0.9, -0.22], [0.09, 0.9, -0.22], [0.17, 0.8, -0.2],
        [0.16, 0.45, -0.15], [0.17, 0, -0.2],
      ],
      r: 0.016, bend: 0.07, ...q,
    });
    b.tube('walnut', {
      path: [[-0.08, 0.45, -0.17], [-0.085, 0.72, -0.2], [0, 0.8, -0.21], [0.085, 0.72, -0.2], [0.08, 0.45, -0.17]], r: 0.011, bend: 0.06, ...q,
    });
    if (!isModel(b)) b.wall({ size: [0.38, 0.45, 0.4], noNav: true, surf: 'wood' });
    F = frameOf(b, [0, 0.47, 0]);
  });
  return F;
}
/** Sofa with three legs and some reading matter. o: at, ry, w (1.95), tint, throw (tint | false), whole (it still has all four). (520, 700) */
export const sofa = bright((b, o) => {
  const w = o.w || 1.95;
  const t = o.tint || 'rust';
  b.at({ rz: o.whole ? 0 : -0.012 }, () => {
    b.box('leather', { at: [0, 0.12, 0.4], size: [w - 0.1, 0.2, 0.72], tint: t, bevel: 0.03, seg: 0.8 });
    for (const s of [-1, 1]) {
      b.at({ x: (s * (w - 0.42)) / 4, y: 0.3, z: 0.46 }, () => cushion(b, 'leather', {
        size: [(w - 0.42) / 2 - 0.01, 0.16, 0.62], puff: 0.035, tint: t,
      }));
      b.at({ x: (s * (w - 0.42)) / 4, y: 0.42, z: 0.19, rx: -0.2 }, () => cushion(b, 'leather', {
        size: [(w - 0.42) / 2 - 0.01, 0.46, 0.17], puff: 0.04, tint: t,
      }));
      b.at({ x: s * (w / 2 - 0.12), y: 0.12, z: 0.4 }, () => cushion(b, 'leather', { size: [0.22, 0.5, 0.78], puff: 0.03, tint: t }));
    }
    b.box('leather', { at: [0, 0.12, 0.07], size: [w - 0.12, 0.74, 0.13], tint: t, bevel: 0.045, seg: 0.8 });
    if (o.throw !== false) {
      b.box('cloth', { at: [-w * 0.24, 0.462, 0.47], ry: 0.09, size: [0.5, 0.02, 0.64], tint: o.throw || 'mustard', bevel: 0.006, skip: 'y-' });
      b.box('cloth', { at: [-w * 0.24, 0.1, 0.785], ry: 0.09, size: [0.5, 0.38, 0.014], tint: o.throw || 'mustard', bevel: 0.004 });
    }
    b.at({ x: w * 0.27, y: 0.47, z: 0.34, ry: -0.5, rx: -0.9 }, () => cushion(b, 'cloth', { size: [0.36, 0.1, 0.36], puff: 0.05, tint: 'bottle' }));
  });
  for (const [x, z] of [[-1, 0.12], [1, 0.12], [-1, 0.7]]) b.cyl('walnut', { at: [x * (w / 2 - 0.12), 0, z], r: 0.02, r2: 0.032, h: 0.13, seg: 6 });
  if (o.whole) b.cyl('walnut', { at: [w / 2 - 0.12, 0, 0.7], r: 0.02, r2: 0.032, h: 0.13, seg: 6 });
  else each(4, (i) => b.box('leather', {
    at: [w / 2 - 0.13, i * 0.029, 0.68], ry: i * 0.3 - 0.4, size: [0.2, 0.028, 0.145], tint: ['oxblood', 'bottle', 'ochre', 'slate'][i],
    bevel: 0.004,
  }));
  b.wall({ at: [0, 0, 0.42], size: [w, 0.45, 0.8], noNav: true, surf: 'cloth' });
  b.wall({ at: [0, 0.45, 0.08], size: [w, 0.42, 0.16], noNav: true, surf: 'cloth' });
  return { seats: [-1, 1].map((s) => frameOf(b, [(s * w) / 4.6, 0.46, 0.5])) };
});

// ---- eating, playing ------------------------------------------------------------------------------------------------
/**
 * Long table with an oilcloth and a bench each side. o: at, ry (length along x), w (2.4), benches (true), laid (true | false), seed. Returns {
 * seats }. (700 bare, 1.6k laid)
 */
export const messTable = bright((b, o) => {
  const w = o.w || 2.4;
  const d = 0.78;
  const S = o.seed || 0;
  b.box('walnut', { at: [0, 0.7, 0], size: [w, 0.045, d], bevel: 0.012, seg: 1 });
  b.quad('lino', {
    tint: o.cloth || (S % 2 ? 0xc98f7a : 0xb7c4a4), tile: 0.5,
    p: [
      [-w / 2 + 0.05, 0.747, d / 2 - 0.05], [w / 2 - 0.05, 0.747, d / 2 - 0.05], [w / 2 - 0.05, 0.747, -d / 2 + 0.05],
      [-w / 2 + 0.05, 0.747, -d / 2 + 0.05],
    ],
    seg: 0.8,
  });
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.32);
    b.tube('brass', { path: [[x, 0.02, d / 2 - 0.06], [x, 0.06, 0.12], [x, 0.7, 0.1]], r: 0.022, radial: 6, bend: 0.12 });
    b.tube('brass', { path: [[x, 0.02, -d / 2 + 0.06], [x, 0.06, -0.12], [x, 0.7, -0.1]], r: 0.022, radial: 6, bend: 0.12 });
  }
  const F = { seats: [] };
  if (o.benches !== false)
    for (const s of [-1, 1]) {
      b.box('walnut', { at: [0, 0.42, s * 0.66], size: [w - 0.1, 0.04, 0.26], bevel: 0.01, seg: 1.2 });
      for (const q of [-1, 1]) b.tube('iron', {
        tint: 'ink',
        path: [
          [q * (w / 2 - 0.3), 0, s * 0.66 - 0.11], [q * (w / 2 - 0.3), 0.42, s * 0.66 - 0.07], [q * (w / 2 - 0.3), 0.42, s * 0.66 + 0.07],
          [q * (w / 2 - 0.3), 0, s * 0.66 + 0.11],
        ],
        r: 0.014, radial: 5, bend: 0.03,
      });
      b.wall({ at: [0, 0, s * 0.66], size: [w - 0.1, 0.46, 0.28], noNav: true, surf: 'wood' });
      each(Math.round(w / 0.65), (i, t) => F.seats.push(frameOf(b, [(t - 0.5) * (w - 0.7), 0.46, s * 0.66], { face: -s })));
    }
  if (o.laid !== false) {
    const y = 0.748;
    each(Math.round(w / 0.62), (i, t) => {
      const x = (t - 0.5) * (w - 0.6);
      const s = (i + S) % 2 ? 1 : -1;
      if ((i + S) % 3 !== 2) b.at({ x, y, z: s * 0.2, ry: i }, () => plates(b, { n: 1, r: 0.12, tint: 0x9fb0a0 }));
      cup(b, { at: [x + 0.2, y, s * 0.14], ry: i * 2.1 });
      if ((i + S) % 3 === 1) b.box('steel', { at: [x - 0.17, y, s * 0.22], ry: 0.1, size: [0.02, 0.006, 0.19], bevel: 0 });
    });
    teapot(b, { at: [0.1, y, 0.02], ry: 0.7, cosy: S % 2 ? 'mustard' : undefined });
    bottle(b, { at: [-0.12, y, 0.05], h: 0.2, tint: 0x5a1f12 });
    jar(b, { at: [-0.22, y, -0.03], r: 0.032, h: 0.08, tint: 'ivory' });
    if (S % 2 === 0) newspaper(b, { at: [w * 0.3, y, -0.14], ry: 0.5, text: o.paper || 'THE DAILY A|Forty-one worlds, one note. Again.' });
    else pie(b, { at: [w * 0.27, y, 0.02], r: 0.13 });
  }
  b.wall({ size: [w, 0.75, d], surf: 'wood' });
  return F;
});
/** Round table with green baize, a game nobody will finish, and chairs. o: at, ry, chairs (3), game (true). Returns { seats, top }. (1.3k, 1.9k) */
export const cardTable = bright((b, o) => {
  const n = lod(b, 20, 13);
  const R = 0.52;
  b.lathe('walnut', { at: [0, 0.68, 0], profile: [[R - 0.05, 0], [R + 0.01, 0.01], [R + 0.02, 0.045], [R - 0.03, 0.06]], seg: n, crease: 0.7 });
  b.lathe('cloth', { at: [0, 0.736, 0], tint: 'bottle', profile: [[R - 0.028, 0], [R * 0.5, 0.001], [0, 0.001]], seg: n });
  b.lathe('walnut', { profile: [[0.27, 0], [0.25, 0.04], [0.06, 0.1], [0.05, 0.4], [0.08, 0.5], [0.05, 0.6], [0.16, 0.68]], seg: 8, crease: 0.9 });
  const F = { seats: [], top: frameOf(b, [0, 0.737, 0]) };
  const k = o.chairs ?? 3;
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2 + 0.5;
    F.seats.push(bentChair(b, { at: [Math.sin(a) * 0.86, 0, Math.cos(a) * 0.86], ry: a + Math.PI + (i === 1 ? 0.5 : 0.06) }));
    if (o.game === false) continue;
    b.at({ x: Math.sin(a) * 0.3, y: 0.7375, z: Math.cos(a) * 0.3, ry: a }, () => {
      if (i === 1) for (let c = 0; c < 4; c++) b.box('cloth', {
        at: [(c - 1.5) * 0.03, c * 0.0012, 0], ry: (1.5 - c) * 0.16, size: [0.058, 0.001, 0.088], tint: 'ivory', bevel: 0, skip: 'y-',
      });
      else for (let c = 0; c < 3; c++) b.box('cloth', {
        at: [(c - 1) * 0.07, 0, 0], ry: (c - 1) * 0.1, size: [0.058, 0.0014, 0.088], tint: c === 1 ? 'oxblood' : 'ivory', bevel: 0, skip: 'y-',
      });
    });
    cup(b, { at: [Math.sin(a + 0.6) * 0.38, 0.737, Math.cos(a + 0.6) * 0.38], ry: a });
  }
  if (o.game !== false) {
    b.box('cloth', { at: [0.02, 0.737, 0.03], ry: 0.3, size: [0.06, 0.022, 0.09], tint: 'oxblood', bevel: 0, skip: 'y-' });
    each(7, (i) => b.cyl('brass', { at: [Math.sin(i * 1.9) * 0.07 - 0.12, 0.737, Math.cos(i * 1.9) * 0.05 - 0.04], r: 0.013, h: 0.004, seg: 6 }));
  }
  b._solidCyl(0, 0, 0, R, 0.74, { surf: 'wood' });
  return F;
});

// ---- washing, warming -----------------------------------------------------------------------------------------------
/**
 * Butler sink with two taps, a mirror and a shelf of mugs with one toothbrush each. o: at, ry, w (1.1), mirror (true). Returns { tap, stand }.
 * (900, 1.3k)
 */
export const sink = bright((b, o) => {
  const w = o.w || 1.1;
  const y = 0.56;
  const h = 0.3;
  const d = 0.48;
  const wall = (x, z, sx, sz) => b.box('enamel', { at: [x, y, z], size: [sx, h, sz], tint: 'ivory', gloss: 0.5, bevel: 0.014, skip: 'y-' });
  wall(0, d - 0.02, w, 0.05);
  wall(0, 0.05, w, 0.05);
  for (const s of [-1, 1]) wall(s * (w / 2 - 0.025), d / 2 + 0.015, 0.05, d - 0.1);
  b.box('enamel', { at: [0, y, d / 2 + 0.015], size: [w - 0.09, 0.05, d - 0.09], tint: 'ivory', gloss: 0.5, bevel: 0, skip: 'x- x+ z- z+' });
  b.cyl('brass', { at: [0.1, y + 0.05, 0.25], r: 0.025, h: 0.003, seg: 8 });
  for (const s of [-1, 1]) b.box('walnut', { at: [s * (w / 2 - 0.1), 0, d / 2], size: [0.07, y, d - 0.06], bevel: 0.01, skip: 'y- y+' });
  b.tube('brass', {
    path: [[0.1, y, 0.25], [0.1, 0.34, 0.25], [0.1, 0.26, 0.18], [0.1, 0.34, 0.1], [0.1, 0.34, 0.0]], r: 0.021, radial: 6, bend: 0.06,
  });
  b.quad('tile', { tint: 'ivory', p: [[-w / 2, y + h, 0.012], [w / 2, y + h, 0.012], [w / 2, 1.3, 0.012], [-w / 2, 1.3, 0.012]], seg: 0.8 });
  b.box('walnut', { at: [0, 1.3, 0.05], size: [w + 0.04, 0.03, 0.12], bevel: 0.008, skip: 'z-' });
  each(4, (i) => {
    const x = -w / 2 + 0.16 + i * 0.2;
    cup(b, { at: [x, 1.33, 0.06], ry: i * 1.4, tea: false, tint: ['cream', 'celadon', 'coral', 'mustard'][i] });
    b.cyl('walnut', {
      at: [x, 1.36, 0.06], rot: [0.25, 0, i % 2 ? 0.3 : -0.3], r: 0.004, h: 0.14, seg: 4, tint: ['coral', 'sky', 'ivory', 'bottle'][i],
    });
  });
  for (const s of [-1, 1]) {
    b.tube('brass', { path: [[s * 0.13, 1.06, 0.01], [s * 0.13, 1.06, 0.16], [s * 0.13, 0.98, 0.18]], r: 0.014, radial: 6, bend: 0.05, caps: true });
    b.lathe('brass', { at: [s * 0.13, 1.07, 0.1], profile: [[0.012, 0], [0.012, 0.04], [0.034, 0.045], [0.034, 0.056], [0, 0.06]], seg: 6 });
    b.sphere('enamel', { at: [s * 0.13, 1.128, 0.1], r: 0.009, seg: 5, rings: 3, tint: s < 0 ? 'oxblood' : 'sky' });
  }
  if (o.mirror !== false) {
    b.box('brass', { at: [0, 1.42, 0.014], size: [0.56, 0.62, 0.026], bevel: 0.01, skip: 'z-' });
    b.box('enamel', { at: [0, 1.45, 0.028], size: [0.5, 0.56, 0.003], tint: 0xa9bdbb, gloss: 0.1, bevel: 0, skip: 'z- x- x+ y- y+' });
    label(b, 'THIS IS YOU.\nCARRY ON', { at: [0.11, 1.47, 0.0325], w: 0.22, h: 0.08, bg: '#efe6d2', px: 230 });
  }
  b.box('cloth', { at: [w / 2 - 0.16, 0.5, d + 0.01], size: [0.26, 0.36, 0.014], tint: 'celadon', bevel: 0.005 });
  b.wall({ at: [0, 0, d / 2], size: [w, y + h, d], surf: 'stone' });
  return { tap: frameOf(b, [-0.13, 1.1, 0.12]), stand: frameOf(b, [0, 0, d + 0.45]) };
});
/**
 * Little iron range with a flue up to the ceiling. o: at, ry, h (ceiling height, 2.7), lit (true), pot (true). Returns { kettle, door, stand }.
 * (1.2k, 1.6k)
 */
export const stove = bright((b, o) => {
  const H = o.h || 2.7;
  const w = 0.78;
  b.box('iron', { at: [0, 0.14, 0.36], size: [w, 0.64, 0.56], tint: 'ink', bevel: 0.02, skip: 'z-' });
  b.box('iron', { at: [0, 0.78, 0.36], size: [w + 0.06, 0.04, 0.62], tint: 'ink', bevel: 0.012 });
  for (const s of [-1, 1]) for (const z of [0.14, 0.58]) b.lathe('iron', {
    at: [s * (w / 2 - 0.06), 0, z], tint: 'ink', profile: [[0.05, 0], [0.02, 0.04], [0.03, 0.15]], seg: 6,
  });
  b.box('iron', { at: [-0.14, 0.24, 0.645], size: [0.4, 0.42, 0.03], tint: 'soot', bevel: 0.01, skip: 'z-' });
  b.glow('box', { at: [-0.14, 0.32, 0.6615], size: [0.24, 0.1, 0.004], tint: 0xff7a2a, power: o.lit === false ? 0 : 4, flicker: 0.4 });
  for (let i = 0; i < 4; i++) b.box('iron', { at: [-0.23 + i * 0.06, 0.315, 0.665], size: [0.012, 0.11, 0.008], tint: 'soot', bevel: 0, skip: 'z-' });
  b.tube('brass', { path: [[-w / 2, 0.7, 0.66], [-w / 2, 0.7, 0.71], [w / 2, 0.7, 0.71], [w / 2, 0.7, 0.66]], r: 0.012, radial: 6, bend: 0.03 });
  b.box('cloth', { at: [0.2, 0.44, 0.712], size: [0.22, 0.28, 0.026], tint: 'ivory', bevel: 0.01 });
  for (const x of [-0.18, 0.18]) b.lathe('iron', {
    at: [x, 0.82, 0.38], tint: 'soot', profile: [[0.13, 0], [0.125, 0.008], [0, 0.009]], seg: lod(b, 14, 10),
  });
  const F = { kettle: frameOf(b, [-0.18, 0.829, 0.38]), door: frameOf(b, [-0.14, 0.45, 0.67]), stand: frameOf(b, [0, 0, 1.15]) };
  if (o.pot !== false) {
    kettle(b, { at: [-0.18, 0.829, 0.38], ry: 0.5 });
    b.lathe('enamel', {
      at: [0.18, 0.829, 0.38], tint: 'bottle', gloss: 0.6,
      profile: [[0.12, 0], [0.125, 0.015], [0.125, 0.15], [0.13, 0.155], [0.08, 0.175], [0.02, 0.185], [0.024, 0.205], [0, 0.21]],
      seg: lod(b, 14, 10), crease: 0.8,
    });
  }
  b.lathe('iron', {
    at: [0.2, 0.82, 0.13], tint: 'ink', profile: [[0.09, 0], [0.075, 0.03], [0.075, H - 1.0], [0.1, H - 0.98], [0.1, H - 0.82]],
    seg: lod(b, 11, 8), vseg: 0.9,
  });
  basket(b, { at: [0.62, 0, 0.36], r: 0.17, h: 0.28, tint: 'soot', fill: 0x1c1a18 });
  if (o.lit !== false) b.light({ at: [-0.14, 0.36, 0.85], color: 0xff8a3c, power: 2.6, range: 3.4, size: 0.12, clear: 0.15 });
  b.wall({ at: [0, 0, 0.36], size: [w + 0.06, 0.84, 0.64] });
  return F;
});
/** Cast-iron radiator with somebody's socks on it. o: at, ry, w (0.9), h (0.62), tint, socks (true). (260, 700) */
export const radiator = bright((b, o) => {
  const h = o.h || 0.62;
  const n = Math.round((o.w || 0.9) / 0.072);
  const t = o.tint || 'cream';
  for (let i = 0; i < n; i++)
    b.box('enamel', {
      at: [(i - (n - 1) / 2) * 0.072, 0.1, 0.13], size: [0.05, h, 0.13], tint: t, bevel: lod(b, 0.022, 0), skip: lod(b, 'y-', 'y- z-'), seg: 1,
    });
  const x = (n * 0.072) / 2;
  for (const y of [0.16, h + 0.02]) b.cyl('enamel', { at: [-x, y, 0.13], rot: [0, 0, -HALF], r: 0.026, h: x * 2, seg: 6, tint: t });
  for (const s of [-1, 1]) b.box('enamel', { at: [s * (x - 0.036), 0, 0.13], size: [0.05, 0.11, 0.12], tint: t, bevel: 0.01, skip: 'y- y+' });
  b.tube('brass', { path: [[x, 0.16, 0.13], [x + 0.09, 0.16, 0.13], [x + 0.09, 0, 0.13]], r: 0.013, radial: 6, bend: 0.03 });
  b.lathe('brass', { at: [x + 0.09, 0.17, 0.13], profile: [[0.012, 0], [0.012, 0.05], [0.034, 0.055], [0.034, 0.07], [0, 0.075]], seg: 7 });
  if (o.socks !== false) for (const [k, c] of [[-0.2, 'oxblood'], [-0.08, 'oxblood'], [0.17, 'bottle']]) sock(b, k * (x / 0.45), h + 0.108, 0.2, c);
  b.wall({ at: [0, 0, 0.13], size: [x * 2, h + 0.1, 0.18] });
});
/** A sock over an edge, or on a line. Hangs from y. */
function sock(b, x, y, z, tint) {
  b.extrude('cloth', {
    at: [x, y, z], center: true,
    shape: [[-0.032, 0], [-0.034, -0.18], [-0.03, -0.23], [0.07, -0.235], [0.075, -0.19], [0.036, -0.165], [0.034, 0]], d: 0.018, bevel: 0, tint,
  });
}
const WASH = {
  shirt: {
    w: 0.62,
    s: [
      [-0.1, 0], [-0.31, -0.06], [-0.3, -0.34], [-0.2, -0.33], [-0.19, -0.18], [-0.19, -0.66], [0.19, -0.66], [0.19, -0.18], [0.2, -0.33],
      [0.3, -0.34], [0.31, -0.06], [0.1, 0],
    ],
  },
  johns: {
    w: 0.44,
    s: [
      [-0.19, 0], [-0.21, -0.4], [-0.2, -0.86], [-0.08, -0.86], [-0.04, -0.4], [0, -0.32], [0.04, -0.4], [0.08, -0.86], [0.2, -0.86],
      [0.21, -0.4], [0.19, 0],
    ],
  },
  towel: { w: 0.46, s: [[-0.21, 0], [-0.21, -0.62], [0.21, -0.62], [0.21, 0]] },
  vest: { w: 0.4, s: [[-0.13, 0], [-0.16, -0.14], [-0.17, -0.5], [0.17, -0.5], [0.16, -0.14], [0.13, 0]] },
};
/** Washing on a line. o: from, to, sag (0.1), items (list of shirt johns towel vest sock), tints. 40 triangles a garment. */
export function washingLine(b, o) {
  const [p, q] = [o.from, o.to];
  const len = Math.hypot(q[0] - p[0], q[2] - p[2]);
  const ry = Math.atan2(-(q[2] - p[2]), q[0] - p[0]);
  const T = o.tints || ['ivory', 'celadon', 'coral', 'ivory', 'mustard', 'sky'];
  b.at({ x: p[0], y: p[1], z: p[2], ry }, () => {
    const dy = q[1] - p[1];
    const y = (x) => (dy * x) / len - Math.sin((Math.PI * x) / len) * (o.sag ?? 0.1);
    b.tube('cloth', { tint: 'cream', path: each(9, (i, t) => [t * len, y(t * len), 0]), r: 0.005, radial: 3, bend: 0, seg: 9 });
    let x = 0.16;
    let i = 0;
    const L = o.items || ['shirt', 'sock', 'sock', 'johns', 'towel', 'vest', 'shirt'];
    while (i < 40) {
      const k = L[i % L.length];
      const g = WASH[k];
      const w = g ? g.w : 0.12;
      if (x + w > len - 0.1) break;
      b.at({ x: x + w / 2, y: y(x + w / 2) + 0.004, ry: ((i * 7) % 5) * 0.05 - 0.1, rx: ((i * 3) % 4) * 0.03 - 0.045 }, () => {
        if (g) b.extrude('cloth', { center: true, shape: g.s, d: 0.012, bevel: 0, tint: T[i % T.length] });
        else sock(b, 0, 0, 0, T[(i * 5) % T.length]);
        for (const s of g ? [-1, 1] : [0]) b.box('walnut', {
          at: [s * w * (k === 'shirt' ? 0.15 : 0.36), -0.03, 0], size: [0.012, 0.06, 0.03], bevel: 0,
        });
      });
      x += w + 0.05;
      i++;
    }
  });
}

// ---- storing --------------------------------------------------------------------------------------------------------
/**
 * Wall shelves with a household on them. at = the wall at floor level. o: w (1.4), ys ([1.3, 1.7]), seed, things (list of jar book cup kettle
 * radio plates pot). (700 a metre and row)
 */
export const shelfOfThings = bright((b, o) => {
  const w = o.w || 1.4;
  const L = o.things || ['jar', 'jar', 'book', 'cup', 'jar', 'plates', 'kettle', 'jar', 'cup', 'radio', 'book', 'jar'];
  let i = o.seed || 0;
  for (const y of o.ys || [1.35, 1.75]) {
    b.box('walnut', { at: [0, y - 0.03, 0.12], size: [w, 0.03, 0.24], bevel: 0.007, skip: 'z-', seg: 1.4 });
    for (const s of [-1, 1]) b.box('brass', {
      at: [s * (w / 2 - 0.12), y - 0.17, 0.02], rot: [0.95, 0, 0], size: [0.016, 0.02, 0.22], bevel: 0, skip: 'z- z+',
    });
    let x = -w / 2 + 0.03;
    for (let n = 0; n < 30; n++, i++) {
      const k = L[i % L.length];
      const s = { jar: 0.13, book: 0.3, cup: 0.12, kettle: 0.34, radio: 0.42, plates: 0.26, pot: 0.34 }[k] || 0.14;
      if (x + s > w / 2 - 0.02) break;
      const at = [x + s / 2, y, 0.13];
      if (k === 'jar') jar(b, { at, r: 0.05, h: 0.13 + (i % 3) * 0.02, tint: ['ochre', 0x8b3f22, 'cream', 'bottle', 0xd9a441, 0x5b3a5a][i % 6] });
      else if (k === 'book') bookRow(b, { at, w: s - 0.03, d: 0.14, seed: i });
      else if (k === 'cup') cup(b, { at, ry: i, tea: false, tint: ['cream', 'celadon', 'coral'][i % 3] });
      else if (k === 'kettle') kettle(b, { at, ry: 0.3, tint: i % 2 ? 'celadon' : undefined });
      else if (k === 'radio') radio(b, { at: [at[0], y, 0.13] });
      else if (k === 'plates') plates(b, { at, n: 5, r: 0.1 });
      else if (k === 'pot') teapot(b, { at, ry: 0.5 });
      x += s;
    }
  }
});
/**
 * Filing cabinet. o: at, ry, drawers (4), open (which drawer is out, -1), tint, label, top (true: things on it). Returns { drawers: [frame] }.
 * (300, 560)
 */
export const filingCabinet = bright((b, o) => {
  const n = o.drawers || 4;
  const w = 0.46;
  const d = 0.62;
  const h = 0.06 + n * 0.32;
  const t = o.tint || 'bottle';
  const T = [].concat(o.label || ['A TO C', 'D TO D', 'TEA', 'DO NOT']);
  const F = { drawers: [] };
  b.box('enamel', { at: [0, 0, d / 2], size: [w, h, d - 0.02], tint: t, bevel: 0.01, skip: 'y- z-' });
  for (let i = 0; i < n; i++) {
    const y = 0.05 + (n - 1 - i) * 0.32;
    const out = i === (o.open ?? -1) ? 0.36 : 0;
    b.at({ y, z: d - 0.01 + out }, () => {
      b.box('enamel', { size: [w - 0.03, 0.3, 0.025], at: [0, 0, 0.0125], tint: t, bevel: 0.007 });
      b.box('brass', { at: [0, 0.09, 0.04], size: [0.14, 0.018, 0.03], bevel: 0.005, skip: 'z-' });
      sign(b, T[i % T.length], { style: 'small', at: [0, 0.17, 0.0255], w: 0.17, h: 0.06, px: 260 });
      F.drawers.push(frameOf(b, [0, 0.15, 0.03]));
      if (!out) return;
      for (const s of [-1, 1]) b.box('enamel', {
        at: [s * (w / 2 - 0.03), 0.02, -out / 2], size: [0.012, 0.2, out], tint: t, bevel: 0, skip: 'z- z+',
      });
      each(9, (k) => b.box('cloth', {
        at: [0, 0.03, -0.03 - k * 0.036], rot: [0.12, 0, 0], size: [w - 0.09, 0.21 + (k % 3) * 0.012, 0.012], tint: k % 4 ? 0xd8c08c : 'ivory',
        bevel: 0, skip: 'y-',
      }));
    });
  }
  if (o.top !== false) {
    b.at({ x: -0.06, y: h, z: 0.3, ry: 0.2 }, () => each(3, (i) => b.box('cloth', {
      at: [i * 0.01, i * 0.022, 0], ry: i * 0.09, size: [0.24, 0.022, 0.32], tint: ['ivory', 0xd8c08c, 'ivory'][i], bevel: 0, skip: 'y-',
    })));
    cup(b, { at: [0.13, h, 0.42], ry: 2 });
  }
  b.wall({ at: [0, 0, d / 2], size: [w, h, d] });
  return F;
});
/**
 * Hooks along a wall with coats, hats over them and boots beneath. at = the wall at floor level. o: n (5), y (1.7), full (0.7: how many are
 * taken), tints. (1.1k for five)
 */
export const coatRow = bright((b, o) => {
  const n = o.n || 5;
  const w = n * 0.42;
  const y = o.y || 1.72;
  const T = o.tints || ['oxide', 'slate', 'bottle', 'ochre'];
  b.box('walnut', { at: [0, y - 0.05, 0.012], size: [w, 0.11, 0.024], bevel: 0.006, skip: 'z-' });
  b.box('walnut', { at: [0, y + 0.28, 0.13], size: [w, 0.025, 0.26], bevel: 0.006, skip: 'z-' });
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.42;
    const on = ((i * 5 + 2) % 7) / 7 < (o.full ?? 0.7);
    if (on) hungCoat(b, { at: [x, y, 0.02], tint: T[i % T.length], h: 0.9 + (i % 3) * 0.08, scarf: i % 3 === 1 ? 'mustard' : undefined });
    else b.tube('brass', { path: [[x, y + 0.03, 0.02], [x, y, 0.08], [x, y + 0.035, 0.095]], r: 0.007, radial: 5, bend: 0.02, caps: true });
    if ((i + 1) % 2) hat(b, { at: [x, y + 0.305, 0.15], ry: 0.3 * i, tint: T[(i + 1) % T.length], kind: i % 4 === 2 ? 'bowler' : 'cap' });
    if (i % 3 !== 2) boots(b, { at: [x, 0, 0.2], tidy: i % 2 === 0, tint: [0x2a1c14, 0x4a2a16][i % 2] });
  }
  return { hooks: each(n, (i) => frameOf(b, [(i - (n - 1) / 2) * 0.42, y, 0.03])) };
});

// ---- working --------------------------------------------------------------------------------------------------------
/**
 * Somebody's desk. o: at, ry (you sit on the +z side), w (1.5), type (typewriter, true), phone (true), chair (true), text (what is in the
 * typewriter), lamp. Returns { stand, paper, phone, seat }. (2.2k, 3.6k)
 */
export const officeDesk = bright((b, o) => {
  const w = o.w || 1.5;
  const d = 0.74;
  const y = 0.76;
  b.box('walnut', { at: [0, y - 0.05, 0], size: [w, 0.05, d], bevel: 0.014, seg: 0.9 });
  b.box('leather', { at: [0, y - 0.001, 0.02], size: [w - 0.24, 0.004, d - 0.2], tint: 'bottle', bevel: 0, skip: 'y-' });
  for (const s of [-1, 1]) {
    b.box('walnut', { at: [s * (w / 2 - 0.22), 0.04, -0.01], size: [0.4, y - 0.09, d - 0.08], bevel: 0.01, skip: 'y- y+' });
    for (let i = 0; i < 3; i++) {
      b.box('burl', { at: [s * (w / 2 - 0.22), 0.07 + i * 0.21, d / 2 - 0.045], size: [0.35, 0.19, 0.02], bevel: 0.006, skip: 'z-' });
      b.lathe('brass', {
        at: [s * (w / 2 - 0.22), 0.165 + i * 0.21, d / 2 - 0.035], rot: [HALF, 0, 0], profile: [[0.012, 0], [0.018, 0.016], [0, 0.024]], seg: 6,
      });
    }
  }
  b.box('walnut', { at: [0, 0.3, -d / 2 + 0.05], size: [w - 0.8, y - 0.35, 0.03], bevel: 0, skip: 'x- x+ y- y+' });
  const F = { stand: frameOf(b, [0, 0, 0.95]), paper: frameOf(b, [0, y + 0.01, 0.16]) };
  if (o.lamp !== false) readingLamp(b, { at: [-w / 2 + 0.28, y, -0.16], ry: 0.25, w: 0.27, h: 0.36, power: o.lamp || 1 });
  if (o.phone !== false) {
    telephone(b, { at: [w / 2 - 0.2, y, -0.12], ry: -0.4 });
    F.phone = frameOf(b, [w / 2 - 0.2, y, -0.12]);
  }
  if (o.type !== false) typewriter(b, { at: [0.04, y + 0.003, -0.02], text: o.text });
  // trays: in, out, and under the tea
  b.at({ x: w / 2 - 0.24, y, z: 0.16 }, () => {
    each(3, (i) => b.box('cloth', {
      at: [i * 0.006, i * 0.012, 0], ry: 0.05 * i - 0.04, size: [0.22, 0.012, 0.29], tint: i === 1 ? 0xd8c08c : 'ivory', bevel: 0, skip: 'y-',
    }));
    cup(b, { at: [0.02, 0.037, 0.02], ry: 1.2 });
  });
  bookRow(b, { at: [-w / 2 + 0.3, y, -0.28], w: 0.34, d: 0.14, seed: o.seed || 3 });
  if (o.chair !== false) F.seat = bentChair(b, { at: [0.05, 0, 0.62], ry: Math.PI + 0.25, tint: 'oxblood' });
  b.wall({ size: [w, y, d], surf: 'wood' });
  return F;
});

// ---- making a noise -------------------------------------------------------------------------------------------------
/** Upright piano nobody tunes. Back at z = 0. o: at, ry, stool (true), lid (true: open). Returns { keys, music, stand, seat }. (1.9k, 2.5k) */
export const piano = bright((b, o) => {
  const w = 1.42;
  const h = 1.2;
  b.box('walnut', { at: [0, 0.05, 0.19], size: [w, h - 0.05, 0.36], bevel: 0.016, skip: 'z- y-', seg: 1 });
  b.box('walnut', { at: [0, h, 0.2], size: [w + 0.06, 0.03, 0.42], bevel: 0.012, skip: 'y-' });
  b.box('burl', { at: [0, 0.16, 0.372], size: [w - 0.26, 0.4, 0.012], bevel: 0.004, skip: 'z-' });
  b.box('burl', { at: [0, 0.86, 0.372], size: [w - 0.2, 0.28, 0.012], bevel: 0.004, skip: 'z-' });
  for (const s of [-1, 1]) {
    b.box('walnut', { at: [s * (w / 2 - 0.05), 0.62, 0.52], size: [0.1, 0.19, 0.32], bevel: 0.024, skip: 'z-' });
    b.lathe('walnut', {
      at: [s * (w / 2 - 0.06), 0, 0.6], profile: [[0.03, 0], [0.045, 0.05], [0.028, 0.16], [0.05, 0.5], [0.06, 0.62]], seg: 7, crease: 0.9,
    });
    b.box('walnut', { at: [s * (w / 2 - 0.06), 0, 0.38], size: [0.1, 0.06, 0.5], bevel: 0.012, skip: 'y-' });
    // candles
    b.tube('brass', { path: [[s * 0.5, 0.98, 0.38], [s * 0.54, 0.96, 0.5], [s * 0.58, 1.02, 0.5]], r: 0.008, radial: 5, bend: 0.03 });
    b.lathe('brass', { at: [s * 0.58, 1.02, 0.5], profile: [[0.01, 0], [0.04, 0.012], [0.02, 0.014], [0.018, 0.04]], seg: 8 });
    b.cyl('enamel', { at: [s * 0.58, 1.05, 0.5], r: 0.012, h: s > 0 ? 0.1 : 0.05, seg: 6, tint: 'ivory' });
    b.glow('sphere', { at: [s * 0.58, s > 0 ? 1.15 : 1.1, 0.5], r: 0.012, sy: 2, seg: 5, rings: 4, tint: 0xffc070, power: 8, flicker: 0.5 });
  }
  b.box('walnut', { at: [0, 0.62, 0.52], size: [w - 0.18, 0.06, 0.32], bevel: 0.008, skip: 'x- x+' });
  b.at({ y: 0.712, z: 0.66 }, () => keys(b, { n: 48, kw: 0.0252, d: 0.15 }));
  b.box('iron', { at: [0, 0.68, 0.5], size: [w - 0.2, 0.034, 0.012], tint: 'ink', bevel: 0 });
  if (o.lid !== false) b.box('walnut', { at: [0, 0.73, 0.4], rot: [-0.12, 0, 0], size: [w - 0.2, 0.12, 0.016], bevel: 0.005 });
  sign(b, o.name || 'STROUD & DAUGHTERS', { style: 'gilt', at: [0, 0.76, 0.41], rot: [-0.12, 0, 0], w: 0.44, h: 0.05, px: 300 });
  b.box('walnut', { at: [0, 0.87, 0.42], rot: [-0.24, 0, 0], size: [0.62, 0.24, 0.014], bevel: 0.004 });
  b.box('walnut', { at: [0, 0.865, 0.45], size: [0.62, 0.016, 0.05], bevel: 0.004 });
  sign(b, o.tune || 'The Ninth Step', { style: 'music', at: [0, 0.885, 0.434], rot: [-0.24, 0, 0], w: 0.44, h: 0.24, px: 260 });
  label(b, o.text || 'TUNED ONCE.\nIT DID NOT TAKE', { at: [0.42, 0.3, 0.379], w: 0.24, h: 0.11, bg: '#efe6d2', px: 230 });
  b.at({ y: h + 0.03 }, () => {
    b.extrude('walnut', { at: [-0.5, 0, 0.14], shape: [[-0.055, 0], [0.055, 0], [0.022, 0.2], [-0.022, 0.2]], d: 0.1, bevel: 0.006 });
    b.box('brass', { at: [-0.5, 0.04, 0.246], rot: [0, 0, 0.3], size: [0.006, 0.17, 0.004], bevel: 0 });
    bottle(b, { at: [0.36, 0, 0.2], tint: 'bottle' });
    cup(b, { at: [0.5, 0, 0.24], ry: 2.4 });
    bookRow(b, { at: [0.02, 0, 0.18], w: 0.3, seed: 11 });
  });
  for (const s of [-1, 1]) b.box('brass', { at: [s * 0.07, 0.06, 0.42], size: [0.05, 0.02, 0.12], bevel: 0.006 });
  if (o.stool !== false) stool(b, { at: [0.1, 0, 1.05], h: 0.5 });
  b.light({ at: [0, 1.18, 0.72], color: 0xffb870, power: 1.5, range: 3, size: 0.1, clear: 0.1 });
  b.wall({ at: [0, 0, 0.34], size: [w, h, 0.66], surf: 'wood' });
  return {
    keys: frameOf(b, [0, 0.712, 0.6]), music: frameOf(b, [0, 1, 0.45]), stand: frameOf(b, [0.1, 0, 1.35]), seat: frameOf(b, [0.1, 0.5, 1.05]),
  };
});

const BLACK = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
const PK = { kw: 0.036, n: 37, len: 0.2 };
/** One key of the practice organ. Origin at its hinge (the back edge of its top), front toward +z: press by turning about x by 0.06. o: black */
export function organKey(b, o = {}) {
  if (o.black) b.box('enamel', { at: [0, 0.0, 0.055], size: [PK.kw * 0.54, 0.018, 0.115], tint: 'ink', gloss: 0.45, bevel: 0.0035, skip: 'z-' });
  else b.box('enamel', {
    at: [0, -0.024, PK.len / 2], size: [PK.kw - 0.0025, 0.024, PK.len], tint: 'ivory', gloss: 0.5, bevel: 0.002, skip: 'z- y-',
  });
}
/**
 * A small organ to practise on: one keyboard of three octaves from C, six stops, thirteen pipes, a treadle. Back at z = 0, 1.7 wide, 2.35 high.
 * o: at, ry, h (2.35), live (leave out keys and stops), bench (true), stops (six names).
 * Returns { keys: [{ ...frame, black, note }] (37, note = semitones above the bottom C), stops: [{ ...frame, name, travel }], pipes: [frame at each
 * mouth, low to high], treadle, music, stand, seat }. Keys: organKey(mb, { black }). Stops: stopKnob(mb, { out, face }). (2.8k, 4k)
 */
export const practiceOrgan = bright((b, o) => {
  const W = 1.7;
  const H = o.h || 2.35;
  const y = 0.78;
  const F = { keys: [], stops: [], pipes: [] };
  const N = o.stops || ['Lark', 'Kettle', 'Draught', 'Aunt', 'Bellow', 'Sorry'];
  b.box('walnut', { at: [0, 0.08, 0.28], size: [W, y - 0.2, 0.5], bevel: 0.016, skip: 'z- y-', seg: 0.9 });
  b.box('iron', { at: [0, 0, 0.27], size: [W - 0.04, 0.08, 0.46], tint: 'ink', bevel: 0, skip: 'y- y+ z-' });
  for (const s of [-1, 1]) b.box('burl', { at: [s * W * 0.31, 0.16, 0.533], size: [0.5, 0.36, 0.012], bevel: 0.004, skip: 'z-' });
  // key bed and cheeks
  b.box('walnut', { at: [0, y - 0.12, 0.45], size: [W, 0.09, 0.56], bevel: 0.014, seg: 1 });
  for (const s of [-1, 1]) b.box('walnut', { at: [s * (W / 2 - 0.08), y - 0.03, 0.5], size: [0.16, 0.13, 0.42], bevel: 0.022, skip: 'z- y-' });
  b.box('burl', { at: [0, y - 0.03, 0.31], size: [W, 0.42, 0.1], bevel: 0.012, skip: 'z- y-', seg: 1 });
  b.at({ y: y + 0.004, z: 0.46 }, () => {
    let white = 0;
    for (let i = 0; i < PK.n; i++) {
      const black = !!BLACK[i % 12];
      const x = (white - 10.5 - (black ? 0.5 : 0)) * PK.kw;
      if (!black) white++;
      const f = () => {
        if (!o.live) organKey(b, { black });
        F.keys.push(frameOf(b, [0, 0, 0], { black, note: i }));
      };
      b.at({ x, y: 0, z: black ? 0.002 : 0 }, f);
    }
    b.box('cloth', { at: [0, -0.001, -0.004], size: [22 * PK.kw + 0.02, 0.028, 0.006], tint: 'oxblood', bevel: 0, skip: 'z-' });
  });
  // stops, three a side
  N.slice(0, 6).forEach((name, i) => {
    const s = i < 3 ? -1 : 1;
    b.at({ x: s * (0.47 + (i % 3) * 0.13), y: y + 0.21, z: 0.361 }, () => {
      b.lathe('brass', { rot: [HALF, 0, 0], profile: [[0.034, 0], [0.032, 0.006], [0.018, 0.008]], seg: 10 });
      if (!o.live) b.lathe('walnut', {
        rot: [HALF, 0, 0], profile: [[0.012, 0], [0.012, 0.04], [0.03, 0.05], [0.03, 0.066], [0, 0.068]], seg: 10, tint: 'ink',
      });
      F.stops.push(frameOf(b, [0, 0, 0.004], { name, travel: 0.045 }));
      label(b, name, { at: [0, -0.066, 0.0005], w: 0.1, h: 0.026, bg: '#efe6d2', px: 380 });
    });
  });
  b.box('walnut', { at: [0, y + 0.13, 0.39], rot: [-0.22, 0, 0], size: [0.56, 0.24, 0.014], bevel: 0.004 });
  b.box('walnut', { at: [0, y + 0.125, 0.42], size: [0.56, 0.016, 0.05], bevel: 0.004 });
  sign(b, o.tune || 'Exercise 1. A. Again.', { style: 'music', at: [0, y + 0.145, 0.402], rot: [-0.22, 0, 0], w: 0.46, h: 0.22, px: 260 });
  F.music = frameOf(b, [0, y + 0.25, 0.42]);
  // the case above: a shelf, and pipes that rise to the sides
  b.box('walnut', { at: [0, y + 0.39, 0.24], size: [W + 0.06, 0.05, 0.42], bevel: 0.014 });
  const y1 = y + 0.44;
  const n = 13;
  const top = (t) => (H - y1 - 0.1) * (0.62 + 0.38 * Math.pow(Math.abs(2 * t - 1), 1.3));
  b.at({ y: y1, z: 0.27 }, () => {
    pipeRow(b, { n, w: W - 0.36, top, mat: (i) => (i % 2 ? 'enamel' : 'brass'), foot: () => 0.2 });
    each(n, (i, t) => F.pipes.push(frameOf(b, [(t - 0.5) * (W - 0.46), 0.24, 0.06])));
  });
  for (const s of [-1, 1]) {
    b.box('walnut', { at: [s * (W / 2 - 0.05), y1, 0.24], size: [0.11, H - y1 - 0.12, 0.34], bevel: 0.014, seg: 1 });
    b.lathe('brass', {
      at: [s * (W / 2 - 0.05), H - 0.12, 0.24], profile: [[0.05, 0], [0.06, 0.02], [0.03, 0.05], [0.045, 0.09], [0, 0.13]], seg: 8, crease: 1,
    });
  }
  b.box('cloth', { at: [0, y1, 0.07], size: [W - 0.2, H - y1 - 0.3, 0.02], tint: 'bottle', bevel: 0, skip: 'z- x- x+ y-', seg: 1 });
  b.box('walnut', { at: [0, H - 0.34, 0.09], size: [W - 0.2, 0.07, 0.05], bevel: 0.012 });
  // treadle, bench
  F.treadle = frameOf(b, [0, 0.12, 0.6]);
  if (!o.live) for (const s of [-1, 1]) b.box('iron', {
    at: [s * 0.13, 0.05, 0.62], rot: [0.34, 0, 0], size: [0.2, 0.02, 0.26], tint: 'soot', bevel: 0.006,
  });
  sign(b, o.plate || 'PRACTICE ORGAN\nIT HAS HEARD WORSE', { style: 'plate', at: [0, 0.56, 0.5325], w: 0.62, h: 0.1, px: 300 });
  if (o.bench !== false) {
    b.box('walnut', { at: [0, 0.46, 1.1], size: [0.9, 0.05, 0.3], bevel: 0.014 });
    for (const s of [-1, 1]) b.box('walnut', { at: [s * 0.36, 0, 1.1], size: [0.05, 0.46, 0.26], bevel: 0.01, skip: 'y- y+' });
    b.box('leather', { at: [0, 0.51, 1.1], size: [0.84, 0.035, 0.26], tint: 'oxblood', bevel: 0.014, skip: 'y-' });
    b.wall({ at: [0, 0, 1.1], size: [0.9, 0.54, 0.3], noNav: true, surf: 'wood' });
  }
  F.seat = frameOf(b, [0, 0.545, 1.1]);
  F.stand = frameOf(b, [0, 0, 1.55]);
  b.light({ at: [0, y + 0.66, 0.95], color: 0xffd6a0, power: 0.85, range: 3, size: 0.2, clear: 0.14 });
  b.wall({ at: [0, 0, 0.34], size: [W, 1.2, 0.68], surf: 'wood' });
  b.wall({ at: [0, 1.2, 0.24], size: [W, H - 1.2, 0.44], noNav: true, surf: 'wood' });
  return F;
});
/** Wind-up gramophone with a brass horn. o: at, ry, s. Returns { disc }. (330, 520) */
export const gramophone = bright((b, o) => {
  const s = o.s || 1;
  b.box('walnut', { size: [0.36 * s, 0.17 * s, 0.36 * s], bevel: 0.012 });
  b.box('burl', { at: [0, 0.04 * s, 0.1805 * s], size: [0.28 * s, 0.09 * s, 0.004], bevel: 0, skip: 'z-' });
  b.cyl('rubber', { at: [0, 0.18 * s, 0.02 * s], r: 0.14 * s, h: 0.008, seg: lod(b, 20, 12), tint: 'ink' });
  b.cyl('cloth', { at: [0, 0.19 * s, 0.02 * s], r: 0.045 * s, h: 0.002, seg: 10, tint: 'oxblood' });
  b.tube('brass', {
    path: [[0.13, 0.2, -0.13], [0.14, 0.34, -0.15], [0.02, 0.4, -0.1], [0, 0.42, -0.02]].map((p) => p.map((v) => v * s)), r: 0.014 * s,
    taper: (t) => 0.8 + t * 0.8, radial: 6, bend: 0.06 * s,
  });
  b.at({ y: 0.42 * s, z: -0.02 * s, rx: 0.95 }, () => {
    const P = [[0.02, 0], [0.035, 0.08], [0.07, 0.17], [0.15, 0.26], [0.24, 0.31]].map(([r, y]) => [r * s, y * s]);
    const n = lod(b, 16, 10);
    b.lathe('brass', { profile: P, seg: n, crease: 1 });
    b.lathe('brass', { profile: [...P].reverse().map(([r, y]) => [r - 0.004, y + 0.002]), seg: n, crease: 1, tint: 0xffe2b0 });
  });
  return { disc: frameOf(b, [0, 0.19 * s, 0.02 * s]) };
});
/** Oval rag rug in rings. o: at, ry, w (1.9), d (1.2), tints. (130, 190) */
export function ragRug(b, o = {}) {
  const T = o.tints || ['felt', 'oxblood', 'rust', 'slate', 'oxblood', 'bottle', 'ochre', 'slate'];
  const R = T.length;
  const w = o.w || 1.9;
  const d = o.d || 1.2;
  prop(b, o, () => {
    const n = lod(b, 26, 16);
    for (let k = 0; k < R; k++) {
      const pos = [];
      const nor = [];
      const uv = [];
      const idx = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        for (const q of [k / R, (k + 1) / R]) {
          // plaited, so nothing about it is quite round
          const m = q * (1 + 0.012 * Math.sin(a * 5 + k));
          pos.push((Math.sin(a) * w * m) / 2, 0.006 + (q === 1 ? -0.004 : 0), (Math.cos(a) * d * m) / 2);
          nor.push(0, 1, 0);
          uv.push(Math.sin(a) * q, Math.cos(a) * q);
        }
        if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
      }
      b.mesh('cloth', { pos, nor, uv, idx, tint: T[k % T.length] });
    }
  });
}

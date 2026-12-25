// What stands about in the Great: seats, plants, posters and boards, the kiosk, signs and banners, lost property.
// Wall things: the wall at z = 0 and +z into the hall. Free-standing things face +z. Everything stands on y = 0.
import { sign } from '../../kit.js';
import { bright, frameOf, label, lod, prop, spoke, TAU } from './util.js';
import { jewel, pictureLamp } from './parts.js';
import { bookRow, boots, cup, hat, jar, newspaper, parcel, suitcase, till } from './goods.js';
import './signs.js';

const HALF = Math.PI / 2;
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n > 1 ? i / (n - 1) : 0.5));

// ---- sitting and waiting --------------------------------------------------------------------------------------------
/** Two seats back to back on brass pipe ends. o: at, ry, w (2.4), tint, single (one side only). (560, 700) */
export const hallBench = bright((b, o) => {
  const w = o.w || 2.4;
  const sides = o.single ? [0] : [0, Math.PI];
  for (const ry of sides)
    b.at({ ry, z: ry ? -0.03 : 0.03 }, () => {
      for (let i = 0; i < 4; i++) b.box('walnut', {
        at: [0, 0.4 + (i === 3 ? 0.008 : 0), 0.13 + i * 0.105], size: [w - 0.14, 0.032, 0.09], bevel: lod(b, 0.01, i === 3 ? 0.008 : 0),
        skip: lod(b, 'x- x+', 'x- x+ z-'), seg: 1.4,
      });
      for (let i = 0; i < 3; i++) b.box('walnut', {
        at: [0, 0.54 + i * 0.13, 0.055 - i * 0.012], rot: [-0.1, 0, 0], size: [w - 0.14, 0.1, 0.026], bevel: lod(b, 0.008, i === 2 ? 0.008 : 0),
        skip: 'z- x- x+', seg: 1.4,
      });
      for (const s of [-1, 1])
        b.tube('brass', {
          path: [[s * (w / 2 - 0.05), 0.02, 0.44], [s * (w / 2 - 0.05), 0.62, 0.47], [s * (w / 2 - 0.05), 0.62, 0.05]], r: 0.026,
          radial: lod(b, 8, 6), bend: 0.1, seg: 1.2,
        });
    });
  for (const s of [-1, 1]) {
    b.tube('brass', { path: [[s * (w / 2 - 0.05), 0.02, 0], [s * (w / 2 - 0.05), 0.98, 0]], r: 0.03, radial: 7, caps: true });
    b.box('brass', { at: [s * (w / 2 - 0.05), 0.36, 0], size: [0.03, 0.03, o.single ? 0.5 : 0.96], bevel: 0.006 });
  }
  b.wall({ at: [0, 0, o.single ? 0.26 : 0], size: [w, 0.44, o.single ? 0.5 : 0.98], surf: 'wood' });
  b.wall({ at: [0, 0.44, 0], size: [w, 0.5, 0.14], noNav: true, surf: 'wood' });
});
/** One leaf: a folded blade along an arching path, drawn on both sides. */
function blade(M, o) {
  const { a, len, wide, up, droop, n, y0 = 0, r0 = 0.02 } = o;
  const s = Math.sin(a);
  const c = Math.cos(a);
  const P = each(n + 1, (i, t) => {
    const out = r0 + len * Math.cos(up) * t + 0.12 * len * t * t;
    const y = y0 + len * (Math.sin(up) * t - droop * t * t);
    const k = wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.75) * (o.tip ? 1 - 0.25 * t : 1);
    return [out, y, k];
  });
  for (const f of [1, -1]) {
    const base = M.pos.length / 3;
    P.forEach(([r, y, k], i) => {
      const q = P[Math.min(n, i + 1)];
      const p = P[Math.max(0, i - 1)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const nr = (-(q[1] - p[1]) / l) * f;
      const ny = ((q[0] - p[0]) / l) * f;
      for (const e of [-1, 0, 1]) {
        const x = r * s + e * k * c;
        const z = r * c - e * k * s;
        M.pos.push(x, y + (e ? k * 0.35 : 0), z);
        const m = [nr * s - e * 0.4 * c * f, ny, nr * c + e * 0.4 * s * f];
        const L = Math.hypot(...m);
        M.nor.push(m[0] / L, m[1] / L, m[2] / L);
        M.uv.push(r, e * k);
      }
    });
    for (let i = 0; i < n; i++)
      for (const e of [0, 1]) {
        const p = base + i * 3 + e;
        M.idx.push(...(f > 0 ? [p, p + 4, p + 1, p, p + 3, p + 4] : [p, p + 1, p + 4, p, p + 4, p + 3]));
      }
  }
}
/**
 * Something alive. kind: 'palm' (tall, arching) | 'aspidistra' (broad, upright) | 'fern' | 'dead' (nobody watered it). No pot.
 * o: at, h (scale, 1), n (leaves), tint. (300 to 760)
 */
export function plant(b, o = {}) {
  const K = {
    palm: { n: lod(b, 15, 10), len: 1.25, wide: 0.1, up: 1.12, droop: 0.95, seg: lod(b, 6, 4), y0: 0.75, tint: 0x3f7a3c, tip: true },
    aspidistra: { n: lod(b, 16, 11), len: 0.78, wide: 0.085, up: 1.22, droop: 0.42, seg: lod(b, 5, 3), y0: 0, tint: 0x2d6236 },
    fern: { n: lod(b, 22, 14), len: 0.62, wide: 0.055, up: 0.95, droop: 1.0, seg: lod(b, 5, 4), y0: 0, tint: 0x5a8f3e, tip: true },
    dead: { n: 9, len: 0.6, wide: 0.05, up: 1.15, droop: 1.25, seg: 4, y0: 0, tint: 0x7a5a2c, tip: true },
  }[o.kind || 'palm'];
  const k = o.h || 1;
  prop(b, o, () => {
    for (const half of [0, 1]) {
      const M = { pos: [], nor: [], uv: [], idx: [] };
      for (let i = half; i < K.n; i += 2) {
        const j = (i * 0.618) % 1;
        blade(M, {
          a: i * 2.39996, len: K.len * k * (0.78 + 0.4 * j), wide: K.wide * k * (0.85 + 0.3 * j), up: K.up - 0.42 * ((i * 0.382) % 1),
          droop: K.droop * (0.8 + 0.4 * j), n: K.seg, y0: K.y0 * k, tip: K.tip,
        });
      }
      const t = o.tint || K.tint;
      const dim = ((t >> 1) & 0x7f7f7f) + ((t >> 2) & 0x3f3f3f);
      b.mesh('leather', { ...M, tint: half ? t : dim, gloss: 1.1 });
    }
    if (K.y0) b.lathe('cloth', {
      tint: 0x5a4326, profile: [[0.075, 0], [0.05, K.y0 * k * 0.6], [0.065, K.y0 * k], [0, K.y0 * k + 0.04]].map(([r, y]) => [r * k, y]), seg: 7,
      vseg: 0.5,
    });
  });
}
/**
 * Terrazzo tub with brass bands and a plant in it: chest-high cover with leaves over the top. o: at, ry, kind, r (0.5), h (0.62), long (metres: a
 * trough), tint.
 */
export const planter = bright((b, o) => {
  const r = o.r || 0.5;
  const h = o.h || 0.62;
  if (o.long) {
    const w = o.long;
    b.box('terrazzo', { size: [w, h, r * 1.7], tint: o.tint || 'bottle', bevel: 0.03, skip: 'y- y+', seg: 1.2 });
    for (const y of [0.07, h - 0.1]) b.box('brass', { at: [0, y, 0], size: [w + 0.02, 0.05, r * 1.7 + 0.02], bevel: 0.008, skip: 'y-', seg: 2 });
    b.box('cloth', { at: [0, h - 0.07, 0], size: [w - 0.06, 0.03, r * 1.7 - 0.06], tint: 0x2a1c12, bevel: 0, skip: 'y- x- x+ z- z+' });
    const n = Math.max(2, Math.round(w / 0.72));
    each(n, (i) => plant(b, {
      at: [-w / 2 + (w * (i + 0.5)) / n, h - 0.06, (i % 2 ? 0.1 : -0.1)], ry: i * 1.7, kind: o.kind || (i % 2 ? 'fern' : 'aspidistra'),
    }));
    b.wall({ size: [w, h + 0.5, r * 1.7], surf: 'stone' });
    return;
  }
  const n = lod(b, 18, 12);
  b.lathe('terrazzo', {
    tint: o.tint || 'slate',
    profile: [[r * 0.72, 0], [r * 0.78, 0.04], [r, h * 0.8], [r * 1.05, h - 0.02], [r * 1.02, h], [r * 0.9, h], [r * 0.88, h - 0.08]], seg: n,
    crease: 0.6,
  });
  for (const [y, k] of [[0.06, 0.8], [h * 0.72, 0.985]]) b.lathe('brass', {
    at: [0, y, 0], profile: [[r * k, 0], [r * k + 0.012, 0.008], [r * k + 0.02, 0.04], [r * k + 0.012, 0.05]], seg: n,
  });
  b.lathe('cloth', { at: [0, h - 0.07, 0], tint: 0x2a1c12, profile: [[r * 0.89, 0], [0, 0.03]], seg: n });
  plant(b, { at: [0, h - 0.06, 0], kind: o.kind || 'palm', h: o.grow || 1, ry: o.at ? o.at[2] : 0 });
  b._solidCyl(0, 0, 0, r, h + 0.4, { surf: 'stone' });
});

// ---- paper ----------------------------------------------------------------------------------------------------------
/**
 * Poster behind glass in a brass frame. o: at (bottom centre, on the wall), w (0.9), h (1.3), text 'HEAD|small', art, bg, fg, style ('poster'),
 * lamp (true), power. Returns its frame. (60, lamp 160)
 */
export const posterFrame = bright((b, o) => {
  const w = o.w || 0.9;
  const h = o.h || 1.3;
  sign(b, o.text || 'LISTEN|It is the least you can do.', {
    style: o.style || 'poster', art: o.art, bg: o.bg, fg: o.fg, at: [0, 0, 0.008], w, h, px: o.px || 170, gloss: 0.35,
  });
  for (const s of [-1, 1]) {
    b.box('brass', { at: [(s * (w + 0.05)) / 2, -0.05, 0.014], size: [0.05, h + 0.1, 0.03], bevel: 0.007, skip: 'z-' });
    b.box('brass', { at: [0, s > 0 ? h : -0.05, 0.014], size: [w, 0.05, 0.03], bevel: 0.007, skip: 'z- x- x+' });
  }
  if (o.lamp !== false) pictureLamp(b, { at: [0, h + 0.12, 0], w: w * 0.7, power: o.power ?? 1.6 });
  return frameOf(b, [0, 0, 0.012], { w, h });
});
/** Cork board in a walnut frame. items: [{ style, text, art, fg, bg, x, y, w, h, tilt }] with x, y from its bottom-left corner. */
export const corkBoard = bright((b, o) => {
  const w = o.w || 2.4;
  const h = o.h || 1.3;
  b.box('cloth', { size: [w, h, 0.04], at: [0, 0, 0.02], tint: 0x9a6a3a, bevel: 0, skip: 'z- x- x+ y- y+', seg: 0.8, tile: 0.4 });
  for (const s of [-1, 1]) {
    b.box('walnut', { at: [s * (w / 2 + 0.03), -0.06, 0.03], size: [0.07, h + 0.12, 0.06], bevel: 0.012, skip: 'z-' });
    b.box('walnut', { at: [0, s > 0 ? h : -0.06, 0.03], size: [w, 0.06, 0.06], bevel: 0.012, skip: 'z- x- x+' });
  }
  if (o.title) sign(b, o.title, { style: 'plate', at: [0, h + 0.09, 0.0], w: Math.min(w * 0.9, 2.2), h: 0.3 });
  const F = { frame: frameOf(b, [0, 0, 0.045], { w, h }), items: [] };
  (o.items || BOARD_ITEMS).forEach((q, i) => {
    const x = q.x - w / 2;
    b.at({ x, y: q.y + q.h / 2, z: 0.042 + (i % 3) * 0.0012, rz: q.tilt ?? ((i * 7) % 5) * 0.022 - 0.044 }, () => {
      sign(b, q.text, { style: q.style || 'notice', art: q.art, fg: q.fg, bg: q.bg, at: [0, -q.h / 2, 0], w: q.w, h: q.h, px: q.px || 210 });
      b.sphere('enamel', { at: [0, q.h / 2 - 0.045, 0.002], r: 0.011, seg: 5, rings: 3, tint: ['oxblood', 'bottle', 'mustard'][i % 3], gloss: 0.5 });
      F.items.push(frameOf(b, [0, 0, 0.01], { w: q.w, h: q.h }));
    });
  });
  if (o.lamp !== false) for (const x of w > 2.6 ? [-w * 0.28, w * 0.28] : [0]) pictureLamp(b, {
    at: [x, h + (o.title ? 0.5 : 0.14), 0], w: 0.7, power: o.power ?? 2,
  });
  return F;
});
const BOARD_ITEMS = [
  { x: 0.42, y: 0.28, w: 0.5, h: 0.72, text: 'FOUND|One glove, left. One glove, left. Umbrella. It has never rained.' },
  { x: 1.02, y: 0.62, w: 0.46, h: 0.52, text: 'LOST|B flat. Reward. No questions.', fg: '#1f4a3f' },
  { x: 1.02, y: 0.12, w: 0.5, h: 0.4, style: 'drawing', text: 'OUR TRAM' },
  { x: 1.62, y: 0.24, w: 0.6, h: 0.82, style: 'rota', text: 'CHOIR|Bunks,Time|600 to 619,Six|620 to 639,Six|640,See us' },
  { x: 2.12, y: 0.4, w: 0.34, h: 0.5, text: 'KETTLE CLUB|Tuesdays. Bring a kettle.', bg: '#d9e2d4' },
];
/**
 * The duty board: four cards in brass slots, each under its own little lamp. cards: [{ title, line, small }] (DUTY in story/notices.js).
 * Returns { cards: [frame, ...], stand }. About 900 triangles.
 */
export const dutyBoard = bright((b, o) => {
  const C = o.cards || [];
  const n = Math.max(4, C.length);
  const k = 0.78;
  const w = n * k + 0.3;
  const h = 1.36;
  b.box('burl', { at: [0, 0.86, 0.03], size: [w, h, 0.06], bevel: 0.014, skip: 'z-', seg: 1 });
  for (const s of [-1, 1]) b.lathe('brass', {
    at: [s * (w / 2 + 0.05), 0.7, 0.04], arc: [-1.8, 1.8], profile: [[0.02, 0], [0.05, 0.25], [0.05, h + 0.1], [0.09, h + 0.3]], seg: 8,
    crease: 0.8,
  });
  sign(b, o.title || 'DUTY BOARD\nNOBODY IS MAKING YOU', { style: 'plate', at: [0, 0.86 + h + 0.05, 0.02], w: 2.3, h: 0.42 });
  const F = { cards: [] };
  each(n, (i) => {
    const x = (i - (n - 1) / 2) * k;
    const c = C[i] || { title: '', line: '' };
    b.box('brass', { at: [x, 1.0, 0.066], size: [0.62, 0.035, 0.045], bevel: 0.006, skip: 'z-' });
    for (const s of [-1, 1]) b.box('brass', { at: [x + s * 0.3, 1.03, 0.066], size: [0.022, 0.9, 0.02], bevel: 0.004, skip: 'z- y-' });
    sign(b, `${c.title}|${c.line} ${c.small || ''}`, { style: 'notice', at: [x, 1.035, 0.062], w: 0.57, h: 0.9, px: 230 });
    jewel(b, { at: [x, 2.04, 0.062], r: 0.022, tint: [0xffb648, 0xff6a3a, 0x8fe0b8, 0xffd9a0][i % 4] });
    F.cards.push(frameOf(b, [x, 1.5, 0.08], { w: 0.57, h: 0.9 }));
  });
  for (const x of [-w * 0.27, w * 0.27]) pictureLamp(b, { at: [x, 0.86 + h + 0.56, 0], w: 0.9, power: 2.6 });
  F.stand = frameOf(b, [0, 0, 1.3]);
  return F;
});
/**
 * Newspaper kiosk with a copper cap, eight-sided, 2.6 m across. o: at, ry (counter faces +z), papers ['MASTHEAD|headline', ...]. Returns {
 * counter, keeper }. (2.6k, 3.2k)
 */
export const kiosk = bright((b, o) => {
  const R = 1.22;
  const w = 2 * R * Math.tan(Math.PI / 8);
  const P = o.papers || [
    'THE INTERVAL|Strike to go ahead. Weather none.', 'THE DAILY A|Forty-one worlds, one note. Again.',
    'THE FLAT|What they are not telling you. We cannot say.',
  ];
  const q = (mat, x0, x1, y0, y1, z, p = {}) => b.quad(mat, { p: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], ...p });
  for (let i = 0; i < 8; i++)
    spoke(b, (i / 8) * TAU, R, () => {
      const front = i === 0;
      const side = i === 1 || i === 7;
      q('enamel', -w / 2, w / 2, 0.14, 0.94, 0, { tint: 'bottle', seg: 1 });
      b.box('iron', { at: [0, 0, 0.01], size: [w + 0.03, 0.14, 0.06], tint: 'ink', bevel: 0, skip: 'z- y- x- x+' });
      for (const y of [0.24, 0.82]) b.box('brass', { at: [0, y, 0.004], size: [w - 0.2, 0.016, 0.012], bevel: 0, skip: 'z- x- x+' });
      b.box('walnut', {
        at: [0, 0.94, front || side ? 0.1 : 0.0], size: [w + (front || side ? 0.14 : 0.04), 0.05, front || side ? 0.44 : 0.12], bevel: 0.012,
      });
      b.box('brass', { at: [w / 2, 0.14, 0.0], ry: Math.PI / 8, size: [0.06, 2.5, 0.06], bevel: 0.012, skip: 'y-' });
      b.glow('quad', {
        p: [[-w / 2 + 0.03, 2.22, -0.01], [w / 2 - 0.03, 2.22, -0.01], [w / 2 - 0.03, 2.58, -0.01], [-w / 2 + 0.03, 2.58, -0.01]], tint: 0xffc67e,
        power: 0.9,
      });
      b.box('walnut', { at: [0, 2.17, 0], size: [w, 0.06, 0.07], bevel: 0.01 });
      b.box('enamel', { at: [0, 2.6, 0.04], size: [w + 0.06, 0.32, 0.1], tint: 'oxblood', bevel: 0.01, skip: 'z-' });
      if (i % 2 === 0) sign(b, i % 4 ? 'TOBACCO, NONE' : 'PAPERS', { style: 'gilt', at: [0, 2.63, 0.092], w: w * 0.9, h: 0.25, px: 130 });
      if (front || side) {
        b.at({ y: 0.99, z: 0.12, x: side ? 0 : -0.24 }, () => newspaper(b, { text: P[i % 3], ry: 0.1 }));
        if (front) b.at({ y: 0.99, z: 0.14, x: 0.24 }, () => newspaper(b, { text: P[1], ry: -0.14 }));
      } else {
        q('walnut', -w / 2, w / 2, 0.98, 2.18, -0.02, { seg: 1 });
        for (const [x, y, k] of [[-0.24, 1.62, 0], [0.24, 1.62, 1], [-0.24, 1.08, 2], [0.24, 1.08, 0]])
          sign(
            b,
            k === 1 ? ['KNITS|For the larger engine.', 'PIPE WORLD|Bigger. Again.', 'THE TUNER|Our sharpest number yet.'][i % 3] : P[(i + k) % 3],
            {
              style: k === 1 ? 'poster' : 'paper', art: ['cup', 'fork', 'ear'][i % 3], at: [x, y, -0.012], w: k === 1 ? 0.3 : 0.42,
              h: k === 1 ? 0.44 : 0.3, px: 190,
            }
          );
      }
    });
  const n = 8;
  b.at({ ry: Math.PI / 8 }, () => {
    b.lathe('enamel', {
      at: [0, 2.9, 0], tint: 0x5f9a86, gloss: 0.9,
      profile: [[1.46, 0], [1.42, 0.08], [1.2, 0.2], [0.86, 0.46], [0.5, 0.62], [0.3, 0.68], [0.3, 0.8], [0.12, 0.92], [0.06, 1.1], [0, 1.24]],
      seg: n, crease: 0.3,
    });
    b.lathe('brass', { at: [0, 2.88, 0], profile: [[1.4, -0.03], [1.48, -0.02], [1.48, 0.03], [1.44, 0.04]], seg: n, crease: 0.3 });
    b.lathe('enamel', { at: [0, 2.64, 0], tint: 'cream', profile: [[0, 0], [1.24, 0]], seg: n, crease: 0.3 });
  });
  till(b, { at: [0.1, 0.99, R - 0.36], ry: Math.PI, text: '1 SCRIP' });
  b.light({ at: [0, 2.35, 0.3], color: 0xffd6a2, power: 6, range: 5.5, size: 0.3, clear: 0.2 });
  b._solidCyl(0, 0, 0, R + 0.05, 1.0, { surf: 'wood' });
  b._solidCyl(0, 1.0, 0, R, 2.2, { noNav: true, see: true });
  return { counter: frameOf(b, [0, 0.99, R + 0.3]), keeper: frameOf(b, [0, 0, 0.35]) };
});

// ---- odds and ends --------------------------------------------------------------------------------------------------
/** Enamel sign on two chains, painted both sides. o: at (its underside), ry, text, w, h, drop, bg. (60) */
export const hangSign = bright((b, o) => {
  const w = o.w || 1.8;
  const h = o.h || 0.42;
  b.box('enamel', { size: [w, h, 0.05], tint: 'ink', bevel: 0.01 });
  for (const ry of [0, Math.PI]) b.at({ ry }, () => sign(b, o.text || 'TRAMS', {
    style: 'plate', at: [0, 0.01, 0.0245], w: w - 0.03, h: h - 0.02, bg: o.bg,
  }));
  for (const s of [-1, 1]) b.cyl('brass', { at: [s * w * 0.4, h, 0], r: 0.01, h: o.drop || 1, seg: 5, caps: false });
});
/** Long cloth banner on a brass pole, both sides. o: at (top middle), ry, w (1.1), h (3.4), text, bg, fg. (80) */
export const banner = bright((b, o) => {
  const w = o.w || 1.1;
  const h = o.h || 3.4;
  for (const ry of [0, Math.PI]) b.at({ ry }, () => sign(b, o.text ?? 'ONE\nNOTE', {
    style: 'banner', at: [0, -h, 0.003], w, h, px: 80, bg: o.bg, fg: o.fg,
  }));
  b.cyl('brass', { at: [-w / 2 - 0.12, 0, 0], rot: [0, 0, -HALF], r: 0.022, h: w + 0.24, seg: 7 });
  b.cyl('walnut', { at: [-w / 2, -h, 0], rot: [0, 0, -HALF], r: 0.018, h: w, seg: 6 });
  for (const s of [-1, 1]) b.sphere('brass', { at: [s * (w / 2 + 0.14), -0.04, 0], r: 0.04, seg: 7, rings: 5 });
  if (o.drop) for (const s of [-1, 1]) b.cyl('brass', { at: [s * w * 0.4, 0, 0], r: 0.012, h: o.drop, seg: 4, caps: false });
});
/** Letter box in oxblood enamel. o: at, ry, text. (230, 330) */
export const letterBox = bright((b, o) => {
  const n = lod(b, 16, 11);
  b.lathe('enamel', {
    tint: 'oxblood', gloss: 0.5, profile: [[0.27, 0.1], [0.25, 0.14], [0.25, 1.28], [0.29, 1.32], [0.29, 1.38], [0.2, 1.45], [0, 1.48]], seg: n,
    crease: 0.6, vseg: 0.8,
  });
  b.lathe('iron', { tint: 'ink', profile: [[0.28, 0], [0.28, 0.1], [0.25, 0.12]], seg: n });
  b.box('brass', { at: [0, 1.06, 0.245], size: [0.25, 0.08, 0.03], bevel: 0.01, skip: 'z-' });
  b.box('iron', { at: [0, 1.085, 0.262], size: [0.2, 0.028, 0.004], tint: 'ink', bevel: 0, skip: 'z-' });
  label(b, o.text || 'NEXT COLLECTION\nWHEN SAID SO', { at: [0, 0.72, 0.25], w: 0.24, h: 0.2, bg: '#efe6d2', px: 200 });
  b._solidCyl(0, 0, 0, 0.27, 1.45, {});
});
/**
 * Brass telescope on a pillar. It is not for looking through. Points along -z and up a little. o: at, ry, h, live (leave the tube out). Returns {
 * eye, tube, stand }. (420, 640)
 */
export const telescope = bright((b, o) => {
  const h = o.h || 1.38;
  const n = lod(b, 14, 9);
  b.lathe('enamel', {
    tint: 'bottle', profile: [[0.24, 0], [0.24, 0.04], [0.1, 0.12], [0.06, 0.3], [0.05, h - 0.2], [0.08, h - 0.14]], seg: n, crease: 0.7,
  });
  b.lathe('brass', { at: [0, h - 0.15, 0], profile: [[0.085, 0], [0.09, 0.03], [0.05, 0.07], [0.04, 0.14]], seg: n });
  let F;
  b.at({ y: h + 0.06, rx: 0.1 }, () => {
    F = { tube: frameOf(b, [0, 0, 0]), eye: frameOf(b, [0, 0, 0.62]) };
    if (!o.live) telescopeTube(b);
  });
  label(b, 'SIGNALS\nNOT FOR LOOKING THROUGH', { at: [0, 0.86, 0.056], w: 0.36, h: 0.13, bg: '#c79a45', px: 210 });
  b._solidCyl(0, 0, 0, 0.2, h, {});
  F.stand = frameOf(b, [0, 0, 1.05]);
  return F;
});
/** The moving part of telescope(): pivot at the origin, looks along -z. Works in a ModelBuilder. */
export function telescopeTube(b) {
  const n = lod(b, 14, 9);
  b.lathe('brass', {
    at: [0, 0, 0.55], rot: [-HALF, 0, 0],
    profile: [
      [0, 0], [0.034, 0], [0.036, 0.03], [0.028, 0.05], [0.028, 0.2], [0.04, 0.21], [0.04, 0.52], [0.056, 0.54], [0.056, 1.12], [0.066, 1.13],
      [0.066, 1.24], [0.05, 1.24], [0.045, 1.16], [0, 1.16],
    ],
    seg: n, crease: 0.6,
  });
  b.lathe('leather', { at: [0, 0, -0.04], rot: [-HALF, 0, 0], tint: 'oxblood', profile: [[0.058, 0], [0.058, 0.4]], seg: n });
  b.torus('brass', { at: [0, 0, 0], R: 0.075, r: 0.012, seg: 10, tubeSeg: 5, rot: [0, 0, HALF] });
}
/** Verger's sentry box: oxide enamel, a red lamp, a stool with a newspaper on it. o: at, ry, lit. Returns { stand }. (560, 700) */
export const sentryBox = bright((b, o) => {
  const n = lod(b, 14, 10);
  const A = [1.0, TAU - 1.0]; // open toward +z
  const H = 2.35;
  b.lathe('enamel', { arc: A, tint: 'oxide', profile: [[0.62, 0.08], [0.62, H]], seg: n, vseg: 1.2 });
  b.lathe('enamel', { arc: A, tint: 'cream', profile: [[0.57, H], [0.57, 0.08]], seg: n, vseg: 1.2 });
  b.lathe('iron', { tint: 'ink', profile: [[0.68, 0], [0.68, 0.08], [0, 0.082]], seg: n });
  b.lathe('enamel', {
    at: [0, H, 0], tint: 'oxide', profile: [[0.6, -0.02], [0.72, 0], [0.7, 0.06], [0.4, 0.26], [0.1, 0.34], [0, 0.35]], seg: n, crease: 0.6,
  });
  for (const s of [-1, 1]) b.tube('brass', {
    path: [[Math.sin(1.0) * 0.6 * s, 0.08, Math.cos(1.0) * 0.6], [Math.sin(1.0) * 0.6 * s, H, Math.cos(1.0) * 0.6]], r: 0.026, radial: 6,
  });
  b.lathe('brass', { at: [0, H + 0.34, 0], profile: [[0.07, 0], [0.06, 0.04]], seg: 8 });
  b.glow('sphere', { at: [0, H + 0.36, 0], r: 0.075, seg: 8, rings: 6, tint: 0xff4a24, power: o.lit === false ? 0.2 : 5 });
  b.lathe('walnut', { at: [-0.16, 0.08, -0.2], profile: [[0.13, 0], [0.13, 0.46], [0.16, 0.47], [0.16, 0.5], [0, 0.5]], seg: 9, crease: 0.5 });
  b.at({ x: -0.16, y: 0.58, z: -0.2, ry: 0.4 }, () => newspaper(b, { text: 'THE DAILY A|Forty-one worlds, one note. Again.' }));
  sign(b, 'VERGERS', { style: 'plate', at: [0, H - 0.02, 0.63], w: 0.86, h: 0.2, bg: '#7c2118' });
  if (o.lit !== false) b.light({ at: [0, H - 0.3, 0.1], color: 0xffcf9a, power: 1.6, range: 3, size: 0.1, clear: 0.12 });
  b.wall({ at: [0, 0, -0.42], size: [1.0, H, 0.24] });
  for (const s of [-1, 1]) b.wall({ at: [s * 0.54, 0, -0.05], size: [0.16, H, 0.7] });
  return { stand: frameOf(b, [0.1, 0.08, 0.1]) };
});
/** Fluted brass bin. (120) */
export const litterBin = bright((b) => {
  b.lathe('brass', { profile: [[0.17, 0], [0.18, 0.03], [0.2, 0.56], [0.225, 0.6], [0.2, 0.63], [0.17, 0.58]], seg: lod(b, 14, 9), crease: 0.6 });
  b.lathe('iron', { at: [0, 0.5, 0], tint: 'ink', profile: [[0.19, 0], [0, 0.01]], seg: 9 });
  b._solidCyl(0, 0, 0, 0.21, 0.62, { noNav: true });
});
/**
 * Six-sided poster pillar with a copper cap. o: at, ry, h (3.1), items [{ text, art }] (POSTERS in story/notices.js; six fit). Returns their
 * frames. (300)
 */
export const posterPillar = bright((b, o) => {
  const h = o.h || 3.1;
  const R = 0.58;
  const w = 2 * R * Math.tan(Math.PI / 6);
  const P = o.items || [];
  const F = [];
  b.at({ ry: Math.PI / 6 }, () => {
    b.lathe('terrazzo', { tint: 'slate', profile: [[0.78, 0], [0.76, 0.18], [0.7, 0.24]], seg: 6, crease: 0.3 });
    b.lathe('enamel', { tint: 'bottle', profile: [[0.67, 0.2], [0.67, h]], seg: 6, crease: 0.3 });
    for (const y of [0.62, h - 0.34]) b.lathe('brass', {
      at: [0, y, 0], profile: [[0.67, 0], [0.7, 0.01], [0.7, 0.05], [0.67, 0.06]], seg: 6, crease: 0.3,
    });
    b.lathe('enamel', {
      at: [0, h, 0], tint: 0x5f9a86, profile: [[0.67, -0.02], [0.82, 0], [0.8, 0.07], [0.5, 0.2], [0.22, 0.42], [0.08, 0.5], [0, 0.72]], seg: 6,
      crease: 0.3,
    });
    b.lathe('enamel', { at: [0, h - 0.012, 0], tint: 'cream', profile: [[0, 0], [0.8, 0]], seg: 6, crease: 0.3 });
  });
  for (let i = 0; i < 6; i++)
    spoke(b, (i / 6) * TAU, R, () => {
      const q = P[i % Math.max(1, P.length)] || { text: 'LISTEN|It is the least you can do.', art: 'ear' };
      sign(b, q.text, { style: q.style || 'poster', art: q.art, bg: q.bg, at: [0, 0.76, 0.004], w: w - 0.06, h: 1.0 * 0.9, px: 190 });
      F.push(frameOf(b, [0, 0.76, 0.01], { w: w - 0.06, h: 0.9 }));
      const p = P[(i + 1) % Math.max(1, P.length)];
      if (p) sign(b, p.text, { style: p.style || 'poster', art: p.art, bg: p.bg, at: [0, 1.72, 0.004], w: w - 0.06, h: 0.9, px: 150 });
    });
  b._solidCyl(0, 0, 0, 0.7, h, {});
  return F;
});
/** A string of little flags between two points. o: from, to, sag (1.1), tints, size. About 4 triangles a flag and 100 for the string. */
export function bunting(b, o) {
  const [p, q] = [o.from, o.to];
  const len = Math.hypot(q[0] - p[0], q[2] - p[2]);
  const s = o.size || 0.3;
  const n = Math.max(3, Math.round(len / (s * 1.5)));
  const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(Math.PI * t) * (o.sag ?? 1.1), p[2] + (q[2] - p[2]) * t];
  b.tube('cloth', { tint: 'cream', path: each(13, (i, t) => at(t)), r: 0.009, radial: 3, bend: 0, seg: 9 });
  const T = o.tints || ['oxblood', 'cream', 'bottle', 'mustard'];
  const [ux, uz] = [(q[0] - p[0]) / len, (q[2] - p[2]) / len];
  for (const [k, tint] of T.entries()) {
    const M = { pos: [], nor: [], uv: [], idx: [] };
    for (let i = k; i < n; i += T.length) {
      const [x, y, z] = at((i + 0.5) / n);
      const lean = ((i * 7) % 5) * 0.02 - 0.04;
      for (const f of [1, -1]) {
        const v = M.pos.length / 3;
        M.pos.push(x - ux * s * 0.46, y, z - uz * s * 0.46, x + ux * s * 0.46, y, z + uz * s * 0.46, x + uz * lean, y - s * 1.25, z - ux * lean);
        for (let j = 0; j < 3; j++) M.nor.push(-uz * f, 0.1, ux * f);
        M.uv.push(0, 0, 1, 0, 0.5, 1);
        M.idx.push(...(f > 0 ? [v, v + 2, v + 1] : [v, v + 1, v + 2]));
      }
    }
    if (M.idx.length) b.mesh('cloth', { ...M, tint });
  }
}
/**
 * Lost property: a walnut rack against the wall with a brass wire front and everybody's left glove. o: at, ry, w (2.4), items (paper list). (1.5k)
 */
export const lostProperty = bright((b, o) => {
  const w = o.w || 2.4;
  const h = 1.9;
  for (const s of [-1, 1]) b.box('walnut', { at: [(s * (w - 0.05)) / 2, 0, 0.2], size: [0.05, h, 0.4], bevel: 0.01, skip: 'y-' });
  b.quad('walnut', { p: [[-w / 2, 0, 0.02], [w / 2, 0, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02]], seg: 1 });
  for (const y of [0.12, 0.62, 1.12, h - 0.04]) b.box('walnut', {
    at: [0, y, 0.2], size: [w - 0.08, 0.04, 0.38], bevel: 0.008, skip: 'x- x+', seg: 1.2,
  });
  const X = (t) => (t - 0.5) * (w - 0.4);
  suitcase(b, { at: [X(0.12), 0.16, 0.2], ry: 0.1 });
  suitcase(b, { at: [X(0.42), 0.16, 0.18], ry: -0.08, tint: 0x5a2a20 });
  boots(b, { at: [X(0.75), 0.16, 0.2] });
  boots(b, { at: [X(0.97), 0.16, 0.2], tidy: true, tint: 0x4a2a16 });
  hat(b, { at: [X(0.08), 0.66, 0.2], tint: 'slate' });
  hat(b, { at: [X(0.3), 0.66, 0.2], kind: 'bowler', tint: 'ink' });
  jar(b, { at: [X(0.5), 0.66, 0.2], r: 0.06, h: 0.16, tint: 'coral' });
  for (const [t, y, r] of [[0.68, 0.66, 0.3], [0.8, 0.66, -0.4], [0.1, 1.16, 0.2]]) glove(b, { at: [X(t), y, 0.22], ry: r });
  cup(b, { at: [X(0.95), 0.66, 0.2], tea: false });
  bookRow(b, { at: [X(0.36), 1.16, 0.2], w: 0.4, seed: 5 });
  parcel(b, { at: [X(0.72), 1.16, 0.2], size: [0.3, 0.2, 0.22] });
  b.at({ x: X(0.97), y: 1.16, z: 0.16, rz: 0.1 }, () => b.lathe('cloth', {
    profile: [[0.006, 0], [0.032, 0.1], [0.036, 0.44], [0.01, 0.5]], seg: 6, tint: 'bottle', crease: 1,
  }));
  sign(b, o.title || 'LOST PROPERTY\nIT IS NOT LOST. IT IS HERE.', { style: 'plate', at: [0, h + 0.04, 0.03], w: w * 0.86, h: 0.36 });
  if (o.list) sign(b, o.list, { style: 'notice', at: [w / 2 + 0.42, 0.95, 0.012], w: 0.58, h: 0.86, px: 190 });
  b.light({ at: [0, h + 0.5, 0.9], color: 0xffd9a8, power: o.power ?? 2.4, range: 4, size: 0.2, clear: 0.3 });
  b.wall({ at: [0, 0, 0.2], size: [w, h, 0.4], surf: 'wood' });
  return { stand: frameOf(b, [0, 0, 1.2]), list: frameOf(b, [w / 2 + 0.42, 1.38, 0.02]) };
});
/** A left glove. (60) */
export function glove(b, o = {}) {
  prop(b, o, () => {
    const t = o.tint || 'leather';
    const T = t === 'leather' ? 0x6b3c1e : t;
    b.box('leather', { at: [0, 0, 0], size: [0.085, 0.026, 0.1], tint: T, bevel: 0.01, skip: 'y-' });
    b.box('leather', { at: [0, 0, -0.085], size: [0.07, 0.03, 0.08], tint: T, bevel: 0.01, skip: 'y-' });
    for (let i = 0; i < 4; i++) b.box('leather', {
      at: [-0.032 + i * 0.021, 0, 0.083 + (i % 3 ? 0.008 : 0)], size: [0.017, 0.02, 0.07], tint: T, bevel: 0, skip: 'y- z-',
    });
    b.box('leather', { at: [0.056, 0, 0.02], ry: 0.6, size: [0.018, 0.02, 0.062], tint: T, bevel: 0, skip: 'y- z-' });
  });
}

// Small things people own, sell, drink out of and leave lying about. All stand on y = 0 and face +z.
// Triangle counts in brackets are for the low and high tiers.
import { isModel, label, lod, mt, prop, shine, surface } from './util.js';

const HALF = Math.PI / 2;

/** Flat round thing facing up: tea, soup, the top of a jar. */
const pool = (b, mat, y, r, tint, n = 8, gloss = 0.4) => b.lathe(mat, { at: [0, y, 0], tint, gloss, profile: [[r, 0], [0, 0.0005]], seg: n });

/** Canteen cup, cheap enough for a shelf full. tea: false for an empty one. (52, 66) */
export function cup(b, o) {
  prop(b, o, () => {
    const n = lod(b, 9, 7);
    b.lathe('enamel', { tint: o.tint || 'cream', gloss: 0.6, profile: [[0.032, 0], [0.041, 0.012], [0.042, 0.085]], seg: n });
    pool(b, 'enamel', 0.076, 0.041, o.tea === false ? 0xd8cdb4 : 0x3a1d0c, n);
    if (!b.coarse) b.tube('enamel', {
      tint: o.tint || 'cream', path: [[0.038, 0.074, 0], [0.066, 0.064, 0], [0.064, 0.03, 0], [0.039, 0.02, 0]], r: 0.0062, radial: 4, bend: 0,
    });
  });
}
/** Whistling kettle with a wooden grip. (274, 418) */
export function kettle(b, o) {
  const t = o.tint;
  const m = t ? 'enamel' : 'brass';
  prop(b, o, () => {
    b.lathe(m, {
      tint: t, gloss: 0.6,
      profile: [
        [0.1, 0], [0.12, 0.015], [0.125, 0.06], [0.1, 0.14], [0.06, 0.17], [0.05, 0.176], [0.054, 0.182], [0.03, 0.198], [0.012, 0.2],
        [0.018, 0.22], [0, 0.23],
      ],
      seg: lod(b, 14, 10), crease: 0.9,
    });
    b.tube(m, {
      tint: t, gloss: 0.6, path: [[0.09, 0.05, 0], [0.16, 0.09, 0], [0.185, 0.165, 0]], r: 0.019, taper: (k) => 1.3 - 0.6 * k, radial: 6,
      bend: 0.06, caps: true,
    });
    b.tube('brass', { path: [[-0.075, 0.15, 0], [-0.085, 0.27, 0], [0.075, 0.27, 0], [0.07, 0.15, 0]], r: 0.006, radial: 5, bend: 0.05 });
    b.cyl(mt(b, 'walnut'), { at: [-0.05, 0.27, 0], rot: [0, 0, -HALF], r: 0.013, h: 0.1, seg: 7 });
  });
}
/** Brown teapot, in or out of a knitted cosy (o.cosy: tint). (212, 330) */
export function teapot(b, o) {
  prop(b, o, () => {
    const t = o.tint || 0x5a2d17;
    if (o.cosy) b.lathe('cloth', {
      tint: o.cosy, profile: [[0.095, 0], [0.108, 0.03], [0.104, 0.1], [0.07, 0.15], [0.02, 0.165], [0.03, 0.18], [0.02, 0.2], [0, 0.203]],
      seg: lod(b, 14, 9), crease: 1.2,
    });
    else b.lathe('enamel', {
      tint: t, gloss: 0.4,
      profile: [[0.05, 0], [0.085, 0.02], [0.1, 0.07], [0.08, 0.12], [0.045, 0.135], [0.04, 0.142], [0.012, 0.155], [0.016, 0.17], [0, 0.176]],
      seg: lod(b, 14, 9), crease: 1,
    });
    b.tube('enamel', {
      tint: t, gloss: 0.4, path: [[0.08, 0.05, 0], [0.13, 0.08, 0], [0.155, 0.13, 0]], r: 0.014, taper: (k) => 1.4 - 0.7 * k, radial: 6,
      bend: 0.04, caps: true,
    });
    b.tube('enamel', {
      tint: t, gloss: 0.4, path: [[-0.085, 0.1, 0], [-0.145, 0.1, 0], [-0.14, 0.04, 0], [-0.09, 0.035, 0]], r: 0.009, radial: 5, bend: 0.03,
    });
  });
}
/** Brass tea urn with a tap. h about 0.6 at scale 1. (262, 402) */
export function urn(b, o) {
  const k = o.s || 1;
  prop(b, o, () => {
    const P = [
      [0.13, 0], [0.13, 0.025], [0.05, 0.06], [0.06, 0.1], [0.16, 0.2], [0.178, 0.33], [0.15, 0.45], [0.12, 0.47], [0.126, 0.485], [0.085, 0.53],
      [0.025, 0.555], [0.03, 0.58], [0, 0.6],
    ];
    b.lathe('brass', { profile: P.map(([r, y]) => [r * k, y * k]), seg: lod(b, 14, 9), crease: 0.8, gloss: 0.7 });
    b.tube('brass', { path: [[0, 0.17 * k, 0.14 * k], [0, 0.17 * k, 0.23 * k], [0, 0.13 * k, 0.24 * k]], r: 0.013, radial: 5, bend: 0.02 });
    b.box(mt(b, 'walnut'), { at: [0, 0.185 * k, 0.215 * k], size: [0.06, 0.012, 0.012], bevel: 0.003, skip: 'y-' });
    for (const s of [-1, 1]) b.tube('brass', {
      path: [[s * 0.16 * k, 0.4 * k, 0], [s * 0.23 * k, 0.41 * k, 0], [s * 0.23 * k, 0.3 * k, 0], [s * 0.17 * k, 0.29 * k, 0]], r: 0.009,
      radial: 4, bend: 0.03,
    });
  });
}
/** Lidded jar. tint is what is inside. (56, 80) */
export function jar(b, o) {
  const r = o.r || 0.055;
  const h = o.h || 0.15;
  prop(b, o, () => {
    const n = lod(b, 10, 7);
    b.lathe('enamel', {
      tint: o.tint || 'ochre', gloss: 0.35, profile: [[r * 0.94, 0], [r, 0.01], [r, h * 0.8], [r * 0.8, h * 0.9]], seg: n, crease: 0.7,
    });
    b.lathe(o.lid || 'brass', { at: [0, h * 0.88, 0], profile: [[r * 0.88, 0], [r * 0.88, h * 0.12], [0, h * 0.14]], seg: n });
    if (o.text) label(b, o.text, { at: [0, h * 0.22, r], w: r * 1.5, h: h * 0.36, bg: '#efe6d2', px: 130 });
  });
}
/** Glass bottle with a cork. (54, 78) */
export function bottle(b, o) {
  const h = o.h || 0.24;
  const r = o.r || 0.036;
  prop(b, o, () => {
    const n = lod(b, 8, 6);
    b.lathe('enamel', {
      tint: o.tint || 'deepgreen', gloss: 0.25, profile: [[r, 0], [r, h * 0.56], [r * 0.4, h * 0.74], [r * 0.36, h * 0.94], [r * 0.46, h * 0.95]],
      seg: n, crease: 0.7,
    });
    if (!b.coarse) b.lathe('cloth', { at: [0, h * 0.94, 0], tint: 'ochre', profile: [[r * 0.4, 0], [r * 0.4, h * 0.05], [0, h * 0.055]], seg: n });
  });
}
const SPINES = ['oxblood', 'bottle', 'ochre', 'slate', 'cream', 'rust', 'deepgreen', 'felt'];
/** Books along +x, one of them leaning. o: w, d, seed. 6 to 10 triangles a book. */
export function bookRow(b, o) {
  const w = o.w || 0.6;
  const d = o.d || 0.16;
  prop(b, o, () => {
    let x = -w / 2;
    let i = o.seed || 0;
    while (x < w / 2 - 0.03) {
      const t = 0.022 + ((i * 37) % 11) * 0.0026;
      const h = 0.19 + ((i * 53) % 9) * 0.009;
      b.box('leather', {
        at: [x + t / 2, 0, 0], size: [t - 0.002, h, d], tint: SPINES[(i * 5 + (i >> 2)) % SPINES.length], bevel: 0, skip: 'y- z-', gloss: 0.9,
      });
      if (i % 3 === 0) b.box('brass', { at: [x + t / 2, h * 0.72, d / 2], size: [t - 0.004, 0.012, 0.002], bevel: 0, skip: 'z- x- x+ y- y+' });
      x += t;
      i++;
    }
  });
}
/** Brown paper and string. size [w, h, d]. (60) */
export function parcel(b, o) {
  const [w, h, d] = o.size || [0.3, 0.16, 0.22];
  prop(b, o, () => {
    b.box('cloth', { size: [w, h, d], tint: o.tint || 0xa8814e, bevel: 0.012, skip: 'y-' });
    b.box('cloth', { at: [w * 0.06, 0, 0], size: [0.007, h + 0.004, d + 0.006], tint: 'cream', bevel: 0, skip: 'y-' });
    b.box('cloth', { at: [0, 0, d * 0.05], size: [w + 0.006, h + 0.0055, 0.007], tint: 'cream', bevel: 0, skip: 'y-' });
    if (o.text) label(b, o.text, { at: [-w * 0.18, h + 0.001, d * 0.24], rot: [-HALF, 0, 0], w: w * 0.4, h: d * 0.3, bg: '#efe6d2', px: 170 });
  });
}
/** Cash register: brass case, sloping keys, a flag that says what you owe. (190) */
export function till(b, o) {
  prop(b, o, () => {
    b.box(mt(b, 'walnut'), { size: [0.4, 0.09, 0.36], bevel: 0.008, skip: 'y-' });
    b.extrude('brass', {
      at: [0, 0.09, 0], rot: [0, -HALF, 0], center: true, shape: [[-0.14, 0], [0.15, 0], [0.15, 0.05], [0.0, 0.17], [-0.03, 0.27], [-0.14, 0.27]],
      d: 0.36, bevel: 0.01, gloss: 0.8,
    });
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 5; i++) b.box('enamel', {
        at: [(i - 2) * 0.058, 0.158 + r * 0.034, 0.128 - r * 0.043], rot: [0.67, 0, 0], size: [0.03, 0.02, 0.03],
        tint: i === 4 ? 'oxblood' : 'ivory', bevel: 0, skip: 'y-',
      });
    b.box('enamel', { at: [0, 0.36, -0.08], size: [0.3, 0.08, 0.05], tint: 'ink', bevel: 0.006, skip: 'y-' });
    label(b, o.text || '2 SCRIP', { at: [0, 0.37, -0.054], w: 0.24, h: 0.06, bg: '#efe6d2', px: 140 });
    b.tube('brass', { path: [[0.19, 0.2, 0.0], [0.235, 0.2, 0.0], [0.235, 0.29, 0.03]], r: 0.007, radial: 5, bend: 0.02 });
  });
}
/** Hotel bell for a counter. (50, 72) */
export function counterBell(b, o) {
  prop(b, o, () => b.lathe('brass', {
    gloss: 0.7, profile: [[0.055, 0], [0.055, 0.012], [0.05, 0.016], [0.046, 0.03], [0.03, 0.05], [0.008, 0.056], [0.008, 0.066], [0, 0.068]],
    seg: lod(b, 11, 8), crease: 1,
  }));
}
/** Pie in a dish, crimped, with a bird to let the steam out. (70, 100) */
export function pie(b, o) {
  const r = o.r || 0.1;
  prop(b, o, () => {
    const n = lod(b, 12, 9);
    b.lathe('enamel', { tint: 'cream', gloss: 0.5, profile: [[r * 0.72, 0], [r, 0.035]], seg: n });
    b.lathe('cloth', {
      at: [0, 0.03, 0], tint: 0xb87a35, gloss: 0.7, profile: [[r * 1.02, 0], [r * 1.02, 0.012], [r * 0.86, 0.02], [r * 0.5, 0.036], [0, 0.042]],
      seg: n, crease: 0.7,
    });
  });
}
/** Shop scales with two brass pans. (260) */
export function scales(b, o) {
  prop(b, o, () => {
    b.box('iron', { size: [0.36, 0.05, 0.15], tint: 'ink', bevel: 0.01, skip: 'y-' });
    b.lathe('brass', { at: [0, 0.05, 0], profile: [[0.05, 0], [0.02, 0.03], [0.016, 0.16], [0.03, 0.18], [0, 0.2]], seg: 8 });
    b.at({ y: 0.21, rz: o.tilt ?? 0.09 }, () => {
      b.box('brass', { size: [0.42, 0.014, 0.02], bevel: 0.004, center: true });
      for (const s of [-1, 1]) {
        b.cyl('brass', { at: [s * 0.2, 0, 0], r: 0.006, h: 0.04, seg: 5, caps: false });
        b.lathe('brass', {
          at: [s * 0.2, 0.035, 0], gloss: 0.7, profile: [[0.02, 0], [0.09, 0.012], [0.1, 0.03], [0.085, 0.016], [0, 0.008]], seg: lod(b, 12, 9),
          crease: 0.9,
        });
      }
    });
  });
}
/** Leather case with straps. o: size, tint, open. (150) */
export function suitcase(b, o) {
  const [w, h, d] = o.size || [0.62, 0.42, 0.2];
  prop(b, o, () => {
    b.box('leather', { size: [w, h, d], tint: o.tint || 0x7a4a26, bevel: 0.022, skip: 'y-' });
    for (const s of [-1, 1]) {
      b.box('leather', { at: [s * w * 0.27, 0.002, 0], size: [0.036, h + 0.004, d + 0.01], tint: 0x3c2212, bevel: 0, skip: 'y-' });
      b.box('brass', { at: [s * w * 0.27, h * 0.6, d / 2 + 0.006], size: [0.046, 0.05, 0.008], bevel: 0, skip: 'z-' });
      for (const y of [0, h - 0.05]) b.box('leather', {
        at: [s * (w / 2 - 0.028), y, 0], size: [0.062, 0.052, d + 0.007], tint: 0x3c2212, bevel: 0.012,
      });
    }
    b.tube('leather', {
      tint: 0x3c2212, path: [[-0.08, h, 0], [-0.07, h + 0.045, 0], [0.07, h + 0.045, 0], [0.08, h, 0]], r: 0.011, radial: 5, bend: 0.03,
    });
    if (o.text) label(b, o.text, { at: [w * 0.02, h * 0.3, d / 2], w: w * 0.3, h: h * 0.24, bg: '#d9c79c', px: 130 });
    if (!isModel(b) && o.solid !== false) b.wall({ size: [w, h, d], noNav: true });
  });
}
/** Yesterday's paper, folded and put down. (4) */
export function newspaper(b, o) {
  prop(b, o, () => {
    b.box('cloth', { size: [0.3, 0.012, 0.21], tint: 0xe4dac2, bevel: 0, skip: 'y-' });
    label(b, o.text || 'THE INTERVAL|Nothing new. Six pages.', {
      style: 'paper', at: [0, 0.0125, 0.1], rot: [-HALF, 0, 0], w: 0.29, h: 0.2, px: 420,
    });
  });
}
/** Verger's or tram conductor's cap, or a bowler (kind: 'cap' | 'bowler'). (90, 120) */
export function hat(b, o) {
  const n = lod(b, 14, 10);
  prop(b, o, () => {
    if (o.kind === 'bowler') b.lathe('cloth', {
      tint: o.tint || 'ink', profile: [[0.09, 0.004], [0.145, 0.0], [0.15, 0.018], [0.1, 0.012], [0.098, 0.07], [0.07, 0.115], [0, 0.122]],
      seg: n, crease: 1,
    });
    else {
      b.lathe('cloth', {
        tint: o.tint || 'deepgreen', profile: [[0.096, 0], [0.098, 0.05], [0.13, 0.08], [0.12, 0.1], [0, 0.105]], seg: n, crease: 0.9,
      });
      b.lathe('leather', { tint: 'ink', gloss: 0.4, arc: [-0.95, 0.95], profile: [[0.098, 0.012], [0.16, -0.004]], seg: 6 });
      b.box('brass', { at: [0, 0.03, 0.102], size: [0.04, 0.03, 0.006], bevel: 0.002, skip: 'z-' });
    }
  });
}
/** Pair of work boots, one fallen over unless tidy. (168, 200) */
export function boots(b, o) {
  const one = () => {
    if (b.coarse) return b.extrude('leather', {
      rot: [0, -HALF, 0], center: true, shape: [[-0.05, 0], [0.2, 0], [0.18, 0.09], [0.06, 0.13], [0.05, 0.27], [-0.05, 0.27]], d: 0.095,
      bevel: 0, tint: o.tint || 0x2a1c14, crease: 0.9,
    });
    const P = [[-0.04, 0.02], [0.17, 0.02], [0.2, 0.05], [0.17, 0.095], [0.08, 0.12], [0.055, 0.27], [-0.05, 0.27], [-0.055, 0.06]];
    b.extrude('leather', { rot: [0, -HALF, 0], center: true, shape: P, d: 0.095, bevel: lod(b, 0.018, 0), tint: o.tint || 0x2a1c14, crease: 0.9 });
    b.extrude('rubber', {
      rot: [0, -HALF, 0], center: true, shape: [[-0.058, 0], [0.205, 0], [0.205, 0.024], [-0.058, 0.024]], d: 0.105, bevel: lod(b, 0.004, 0),
      tint: 'ink',
    });
  };
  prop(b, o, () => {
    b.at({ x: -0.075, ry: 0.12 }, one);
    if (o.tidy) b.at({ x: 0.075, ry: -0.1 }, one);
    else b.at({ x: 0.16, y: 0.05, z: 0.05, ry: 0.9, rz: 1.5 }, one);
  });
}
/** Work coat on a hook. Hook at y = 0, cloth hangs below. (150, 260) */
export function hungCoat(b, o) {
  const t = o.tint || 'oxide';
  const h = o.h || 1.0;
  prop(b, o, () => {
    b.tube('brass', { path: [[0, 0.03, 0], [0, 0.0, 0.06], [0, 0.035, 0.075]], r: 0.007, radial: 5, bend: 0.02, caps: true });
    const nu = lod(b, 14, 10);
    surface(b, 'cloth', nu, lod(b, 6, 4), (u, v) => {
      const a = (u - 0.5) * Math.PI * 1.02;
      const w = 0.05 + 0.2 * Math.pow(1 - v, 0.55) + 0.05 * (1 - v);
      const f = 0.016 * Math.sin(u * 19 + 1) * (1 - v);
      return [Math.sin(a) * (w + f), -h + v * (h + 0.005), 0.02 + Math.cos(a) * (0.05 + 0.07 * Math.pow(1 - v, 0.8) + f)];
    }, { tint: t, us: 0.6, vs: h, both: false });
    for (const s of [-1, 1])
      b.tube('cloth', {
        tint: t, path: [[s * 0.1, -0.1, 0.06], [s * 0.225, -0.3, 0.075], [s * 0.235, -0.62, 0.09]], r: 0.05, radial: 6, bend: 0.1,
        taper: (k) => 1 - 0.2 * k,
      });
    if (o.scarf) b.tube('cloth', {
      tint: o.scarf, path: [[0.06, -0.04, 0.09], [0.075, -0.3, 0.15], [0.06, -0.66, 0.16]], r: 0.032, radial: 5, bend: 0.1,
      taper: (k) => 1 + 0.3 * k,
    });
  });
}
/** Wind-up typewriter with a sheet in it. (330, 470) */
export function typewriter(b, o) {
  const t = o.tint || 'ink';
  prop(b, o, () => {
    b.extrude('enamel', {
      rot: [0, -HALF, 0], center: true, tint: t, gloss: 0.5,
      shape: [[-0.15, 0], [0.17, 0], [0.17, 0.03], [0.02, 0.085], [-0.0, 0.13], [-0.15, 0.13]], d: 0.3, bevel: 0.012,
    });
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 9; i++) b.box('enamel', {
        at: [(i - 4) * 0.028 + (r % 2) * 0.012, 0.04 + r * 0.0165, 0.146 - r * 0.031], size: [0.017, 0.0145, 0.017], bevel: lod(b, 0.004, 0),
        skip: 'y-', tint: 'ivory',
      });
    b.cyl('rubber', { at: [-0.19, 0.155, -0.07], rot: [0, 0, -HALF], r: 0.021, h: 0.38, seg: lod(b, 9, 7), tint: 'ink' });
    for (const s of [-1, 1]) b.cyl('brass', { at: [s * 0.2 - 0.008, 0.155, -0.07], rot: [0, 0, -HALF], r: 0.026, h: 0.016, seg: 8 });
    b.tube('brass', { path: [[-0.19, 0.17, -0.05], [-0.23, 0.18, 0.0], [-0.23, 0.18, 0.05]], r: 0.005, radial: 4, bend: 0.02 });
    b.quad('cloth', { p: [[-0.1, 0.17, -0.052], [0.1, 0.17, -0.052], [0.1, 0.35, -0.11], [-0.1, 0.35, -0.11]], tint: 'ivory' });
    b.quad('cloth', { p: [[0.1, 0.17, -0.053], [-0.1, 0.17, -0.053], [-0.1, 0.35, -0.111], [0.1, 0.35, -0.111]], tint: 'ivory' });
    label(b, o.text || 'To whom it may concern,\nit concerns me.', {
      at: [0, 0.2, -0.0605], rot: [-0.31, 0, 0], w: 0.18, h: 0.1, bg: '#f3ead6', px: 260,
    });
  });
}
/** Candlestick telephone with the earpiece on its hook. (250, 360) */
export function telephone(b, o) {
  const n = lod(b, 12, 8);
  prop(b, o, () => {
    b.lathe('brass', {
      profile: [[0.07, 0], [0.068, 0.018], [0.03, 0.036], [0.014, 0.06], [0.012, 0.23], [0.022, 0.24], [0.022, 0.262], [0, 0.268]], seg: n,
      crease: 0.9,
    });
    b.lathe('enamel', {
      at: [0, 0.258, 0.012], rot: [HALF - 0.25, 0, 0], tint: 'ink', gloss: 0.5,
      profile: [[0.017, 0], [0.018, 0.03], [0.036, 0.062], [0.031, 0.062], [0, 0.04]], seg: n,
    });
    b.tube('brass', { path: [[-0.01, 0.2, 0], [-0.055, 0.2, 0], [-0.055, 0.216, 0.02]], r: 0.005, radial: 4, bend: 0.01 });
    b.lathe('enamel', {
      at: [-0.062, 0.09, 0.012], rot: [0, 0, 0.06], tint: 'ink', gloss: 0.5,
      profile: [[0.012, 0], [0.014, 0.08], [0.018, 0.1], [0.033, 0.13], [0.03, 0.142], [0, 0.142]], seg: n,
    });
    b.tube('rubber', {
      tint: 'ink', path: [[-0.06, 0.092, 0.012], [-0.075, 0.02, 0.03], [-0.03, 0.006, 0.09], [0.04, 0.006, 0.04]], r: 0.004, radial: 4,
      bend: 0.03,
    });
  });
}
/** Table radio, always tuned to the same thing. Grille is a fork. (130, 170) */
export function radio(b, o) {
  prop(b, o, () => {
    const s = [[-0.19, 0], [0.19, 0], [0.19, 0.16]];
    for (let i = 0; i <= 6; i++) s.push([Math.cos((i / 6) * Math.PI) * 0.19, 0.16 + Math.sin((i / 6) * Math.PI) * 0.15]);
    s.push([-0.19, 0.16]);
    b.extrude(mt(b, 'burl'), {
      at: [0, 0, -0.08], shape: s.filter((p, i) => i === 0 || p[0] !== s[i - 1][0] || p[1] !== s[i - 1][1]), d: 0.16, bevel: 0.012, crease: 0.7,
    });
    b.at({ z: 0.082 }, () => {
      b.box('cloth', { at: [0, 0.13, -0.002], size: [0.26, 0.13, 0.004], tint: 'ochre', bevel: 0, skip: 'z-' });
      for (const x of [-0.05, 0.05]) b.box('brass', { at: [x, 0.16, 0.001], size: [0.013, 0.1, 0.006], bevel: 0, skip: 'z-' });
      b.box('brass', { at: [0, 0.148, 0.001], size: [0.113, 0.013, 0.006], bevel: 0, skip: 'z-' });
      b.box('brass', { at: [0, 0.128, 0.001], size: [0.013, 0.022, 0.006], bevel: 0, skip: 'z-' });
      shine(b, 'box', { at: [0, 0.07, -0.002], size: [0.18, 0.034, 0.005], tint: 0xffc070, power: o.off ? 0.1 : 1.6 });
      for (const q of [-1, 1]) b.lathe('brass', {
        at: [q * 0.13, 0.05, -0.002], rot: [HALF, 0, 0], profile: [[0.02, 0], [0.018, 0.016], [0, 0.018]], seg: 7,
      });
    });
  });
}
/** Stack of enamel plates. (n rings) */
export function plates(b, o) {
  const n = o.n || 6;
  const r = o.r || 0.11;
  prop(b, o, () => {
    const s = lod(b, 12, 8);
    const P = [];
    for (let i = 0; i < n; i++) P.push([r * 0.6, i * 0.011], [r, i * 0.011 + 0.009]);
    b.lathe('enamel', {
      tint: o.tint || 'cream', gloss: 0.5, profile: [...P, [r * 0.62, n * 0.011 - 0.003], [0, n * 0.011 - 0.003]], seg: s, crease: 0.3,
    });
  });
}
/** Wicker basket. o: r, h, tint. fill: tint of the washing in it. (120, 170) */
export function basket(b, o) {
  const r = o.r || 0.26;
  const h = o.h || 0.32;
  prop(b, o, () => {
    const n = lod(b, 16, 11);
    b.lathe('cloth', {
      tint: o.tint || 0x9a7038, profile: [[r * 0.78, 0], [r, h], [r * 1.05, h + 0.012], [r * 0.95, h + 0.016], [r * 0.93, h - 0.02]], seg: n,
      crease: 0.6, tile: 0.25,
    });
    b.lathe('cloth', {
      at: [0, h * 0.72, 0], tint: o.fill || 0x4a2f16,
      profile: [[r * 0.92, 0], [r * 0.7, o.fill ? h * 0.3 : 0], [r * 0.2, o.fill ? h * 0.42 : 0], [0, o.fill ? h * 0.36 : 0]], seg: n,
      crease: 1.2,
    });
    if (!isModel(b)) b._solidCyl(0, 0, 0, r, h, { noNav: true });
  });
}

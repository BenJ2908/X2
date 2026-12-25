// Curved station desks for the bridge. They stand on the lip of a tier and are its parapet, like the front of a
// theatre balcony. Frame: origin on the floor at the centre of the curve; the operator stands outside the arc.
import { TAU, arcN, arcPts, frameOf, isModel, label, lod, mt, prop, radial, ringSolid, shine, spoke } from './util.js';
import { jewel, keys, knob, lever, readingLamp, speakingTube } from './parts.js';

const HALF = Math.PI / 2;

// Section through a desk: [distance from the lip toward the operator, height]
const TOP = 1.06; // the ledge people lean on, and take cover behind
const SLOPE = { y: 0.7875, z: 0.6, rx: 0.19 }; // middle of the writing slope
const FACE = { y: 0.935, z: 0.312, rx: -0.49 }; // middle of the instrument board
const SECTION = [
  [0, 0],
  [0.36, 0],
  [0.36, 0.63],
  [0.8, 0.665],
  [0.85, 0.7],
  [0.85, 0.735],
  [0.38, 0.828],
  [0.26, 1.03],
  [0.25, TOP],
  [0, TOP],
];
/** Run fn on the writing slope: +y out of it, +z toward the operator. */
export const onSlope = (b, fn, x = 0) => b.at({ x, y: SLOPE.y, z: SLOPE.z, rx: SLOPE.rx }, fn);
/** Run fn on the instrument board: +z out of it, y up it. */
export const onFace = (b, fn, x = 0) => b.at({ x, y: FACE.y, z: FACE.z, rx: FACE.rx }, fn);

/**
 * The bare desk. o: r (lip radius), a0, a1 (a0 < a1), y (floor), leather (tint), solid.
 * Costs about 330 triangles a metre with drawers.
 */
export function curvedDesk(b, o) {
  const { r, a0, a1 } = o;
  b.at({ y: o.y || 0 }, () => {
    const n = arcN(r + 0.4, a0, a1, lod(b, 0.7, 1.1));
    const P = arcPts(r, a0, a1, n);
    const run = (mat, profile, q = {}) => b.sweep(mat, { path: P, profile, smooth: true, seg: 2, ...q });
    run('burl', [[-0.001, 1.0], [-0.001, 0.0]]);
    run('walnut', [
      [0.25, 1.028], [0.262, 1.04], [0.25, TOP], [0.02, TOP], [-0.02, TOP - 0.012], [-0.03, TOP - 0.03], [-0.02, 1.0], [0, 0.99],
    ], { crease: 0.8 });
    run('burl', [[0.36, 0.12], [0.36, 0.63]]);
    run('iron', [[0.385, 0], [0.385, 0.1], [0.36, 0.12]], { tint: 'ink' });
    run('walnut', [[0.36, 0.63], [0.8, 0.665], [0.835, 0.675], [0.852, 0.7], [0.85, 0.728], [0.832, 0.742], [0.79, 0.752]], { crease: 0.7 });
    run('leather', [[0.79, 0.7495], [0.4, 0.826]], { tint: o.leather || 'bottle', gloss: 0.9 });
    run('brass', [[0.402, 0.822], [0.402, 0.834], [0.38, 0.838], [0.38, 0.828]], { crease: 1.2 });
    run('burl', [[0.38, 0.832], [0.258, 1.03]]);
    // a brass lip along the front so nothing rolls into the stalls
    b.tube('brass', { path: arcPts(r + 0.03, a0, a1, n, TOP + 0.045), r: 0.014, radial: 6, bend: 0, seg: 9, caps: true });
    const posts = Math.max(2, Math.round(((a1 - a0) * r) / 0.9));
    for (let i = 0; i <= posts; i++)
      spoke(b, a0 + ((a1 - a0) * i) / posts, r + 0.03, () => b.cyl('brass', { at: [0, TOP - 0.004, 0], r: 0.009, h: 0.045, seg: 5, caps: false }));
    b.tube('brass', { path: arcPts(r + 0.62, a0 + 0.02, a1 - 0.02, n, 0.13), r: 0.019, radial: 6, bend: 0, seg: 9, caps: true });
    // ends
    for (const e of [0, 1])
      radial(b, e ? a1 : a0, () => {
        b.at({ x: r }, () => {
          b.extrude('walnut', {
            at: [0, 0, 0], center: true, shape: SECTION.map(([x, y]) => [x === 0 ? -0.035 : x + (x > 0.7 ? 0.02 : 0), y > 1 ? y + 0.022 : y]),
            d: 0.07, bevel: 0.01,
          });
          b.box('brass', { at: [0.15, TOP + 0.022, 0], size: [0.3, 0.008, 0.055], bevel: 0.003 });
        });
      });
    // drawer pedestals between the knee holes
    const peds = o.pedestals ?? Math.max(1, Math.round(((a1 - a0) * r) / 2.4));
    for (let i = 0; i < peds; i++)
      spoke(b, a0 + ((a1 - a0) * (i + 0.5)) / peds, r, () => {
        b.box('walnut', { at: [0, 0.06, 0.56], size: [0.42, 0.575, 0.42], bevel: 0.008, skip: 'z- y+' });
        b.box('iron', { at: [0, 0, 0.54], size: [0.4, 0.06, 0.4], tint: 'ink', bevel: 0, skip: 'z- y+ y-' });
        for (let k = 0; k < 3; k++) {
          const y = 0.085 + k * 0.18;
          b.box('burl', { at: [0, y, 0.771], size: [0.37, 0.165, 0.016], bevel: 0.005, skip: 'z-' });
          b.tube('brass', {
            path: [[-0.05, y + 0.085, 0.778], [-0.045, y + 0.08, 0.8], [0.045, y + 0.08, 0.8], [0.05, y + 0.085, 0.778]], r: 0.005, radial: 5,
            bend: 0.01,
          });
        }
      });
    if (o.solid !== false) {
      ringSolid(b, { r0: r - 0.02, r1: r + 0.38, a0, a1, y: 0, h: TOP, step: 1.6, o: { noNav: true, surf: 'wood' } });
      ringSolid(b, { r0: r + 0.38, r1: r + 0.85, a0, a1, y: 0.55, h: 0.22, step: 1.6, o: { noNav: true, surf: 'wood' } });
    }
  });
}

/** Brass-rimmed instrument. face: a screen kind, or text for a painted dial. Faces +z. o: r, kind, seed, param, tint, power, text, needle (0..1). */
export function dial(b, o) {
  const r = o.r || 0.08;
  prop(b, o, () => {
    b.lathe('brass', {
      rot: [HALF, 0, 0],
      profile: [
        [r * 1.2, 0],
        [r * 1.2, r * 0.16],
        [r * 1.1, r * 0.28],
        [r * 0.99, r * 0.3],
        [r * 0.97, r * 0.12],
      ],
      seg: lod(b, 20, 12),
      crease: 0.8,
    });
    const z = r * 0.12;
    // the prop frame has already used at and ry: do not apply them a second time to the glass
    if (o.kind && !isModel(b)) roundScreen(b, { ...o, at: [0, 0, z], ry: 0, rot: undefined, r: r * 0.97 });
    else {
      const n = lod(b, 20, 12);
      disc(b, 'enamel', { at: [0, 0, z], r: r * 0.97, n, tint: o.face || 'cream', gloss: 0.6 });
      const ticks = o.ticks || 11;
      for (let i = 0; i < ticks; i++) {
        const a = -2.25 + (4.5 * i) / (ticks - 1);
        const L = i % 5 ? 0.1 : 0.18;
        b.box('enamel', {
          at: [Math.sin(a) * r * (0.86 - L / 2), Math.cos(a) * r * (0.86 - L / 2), z + 0.0008],
          rot: [0, 0, -a],
          center: true,
          size: [r * (i % 5 ? 0.02 : 0.034), r * L, 0.0016],
          tint: o.red !== undefined && i / (ticks - 1) >= o.red ? 'oxblood' : 'ink',
          bevel: 0,
          skip: 'z- x- x+ y- y+',
        });
      }
      if (o.needle !== undefined) b.at({ z: z + 0.003 }, () => needle(b, { r: r * 0.8, v: o.needle }));
      if (o.text) label(b, o.text, { at: [0, -r * 0.42, z + 0.001], h: r * 0.24, w: r * 0.9, bg: '#f0e8d6', fg: '#231f1a', px: 60 });
    }
  });
}
/** Pointer for a dial: v 0..1 sweeps the same arc as the ticks. Works as a moving model: build it with v = undefined and turn it about z. */
export function needle(b, o = {}) {
  const r = o.r || 0.08;
  const a = o.v === undefined ? 0 : -2.25 + 4.5 * o.v;
  b.at({ rz: -a }, () => {
    b.mesh('enamel', {
      tint: o.tint || 'ink',
      pos: [-r * 0.045, -r * 0.2, 0, r * 0.045, -r * 0.2, 0, r * 0.012, r, 0, -r * 0.012, r, 0],
      nor: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      idx: [0, 1, 2, 0, 2, 3],
    });
    b.lathe('brass', { rot: [HALF, 0, 0], profile: [[r * 0.11, -0.001], [r * 0.1, r * 0.06], [0, r * 0.08]], seg: 8 });
  });
}
/** Flat disc facing +z. */
export function disc(b, mat, o) {
  const n = o.n || 16;
  const pos = [0, 0, 0];
  const nor = [0, 0, 1];
  const uv = [0, 0];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    pos.push(Math.cos(a) * o.r, Math.sin(a) * o.r, 0);
    nor.push(0, 0, 1);
    uv.push(Math.cos(a) * o.r, Math.sin(a) * o.r);
    if (i < n) idx.push(0, i + 1, i + 2);
  }
  return b.mesh(mat, { at: o.at, ry: o.ry, rot: o.rot, tint: o.tint, gloss: o.gloss, pos, nor, uv, idx, ex: o.ex, rawUV: o.rawUV });
}
const KIND = { scope: 0, bars: 1, text: 2, radar: 3, dial: 4, grid: 5, tuning: 6, plot: 7, static: 8, clock: 9, chart: 10 };
/** A tube face cut round. */
export function roundScreen(b, o) {
  const n = o.n || lod(b, 24, 16);
  const pos = [0, 0, 0];
  const nor = [0, 0, 1];
  const uv = [0.5, 0.5];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    pos.push(Math.cos(a) * o.r, Math.sin(a) * o.r, 0);
    nor.push(0, 0, 1);
    uv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    if (i < n) idx.push(0, i + 1, i + 2);
  }
  return b.mesh('screen', {
    at: o.at,
    ry: o.ry,
    rot: o.rot,
    rawUV: true,
    pos,
    nor,
    uv,
    idx,
    ex: [KIND[o.kind] ?? 3, o.seed ?? 1, 1, o.param ?? 0.5],
    tint: o.tint || 0x8fe0b8,
    gloss: ((o.power ?? 2.4) / 16) * 2,
  });
}
/** Swivelling stool: leather seat on a brass stalk. */
export function stool(b, o) {
  const h = o.h || 0.62;
  prop(b, o, () => {
    b.lathe('brass', {
      profile: [[0.2, 0], [0.19, 0.02], [0.06, 0.05], [0.028, 0.09], [0.028, h - 0.12], [0.06, h - 0.09]], seg: lod(b, 12, 8), crease: 0.9,
    });
    b.torus('brass', { at: [0, 0.2, 0], R: 0.15, r: 0.009, seg: lod(b, 14, 8), tubeSeg: lod(b, 4, 3) });
    b.lathe('leather', {
      at: [0, h - 0.09, 0], tint: o.tint || 'oxblood',
      profile: lod(b, [
        [0.06, 0], [0.18, 0.01], [0.2, 0.04], [0.185, 0.075], [0.09, 0.092], [0, 0.088],
      ], [[0.17, 0.005], [0.2, 0.045], [0.14, 0.088], [0, 0.09]]),
      seg: lod(b, 14, 9), crease: 1.2,
    });
    if (!isModel(b)) b._solidCyl(0, 0, 0, 0.19, h, { noNav: true, see: true });
  });
}
const papers = (b, x, z, a, tint) => b.box('cloth', {
  at: [x, 0.003, z], ry: a, size: [0.21, 0.004, 0.29], tint: tint || 'ivory', bevel: 0, skip: 'y-',
});
const pencil = (b, x, z, a) => b.cyl('enamel', { at: [x, 0.0065, z], rot: [HALF, a, 0], r: 0.0042, h: 0.17, tint: 'oxblood', seg: 5, caps: false });
export function mug(b, o) {
  prop(b, o, () => {
    b.lathe('enamel', {
      tint: o.tint || 'cream', gloss: 0.6, profile: [[0.034, 0], [0.04, 0.006], [0.041, 0.09], [0.037, 0.091], [0.035, 0.02], [0, 0.018]],
      seg: lod(b, 11, 8), crease: 0.9,
    });
    disc(b, 'enamel', { at: [0, 0.074, 0], rot: [-HALF, 0, 0], r: 0.0365, n: 9, tint: 0x3a1d0c, gloss: 0.4 });
    b.tube('enamel', {
      tint: o.tint || 'cream', path: [[0.038, 0.076, 0], [0.066, 0.07, 0], [0.066, 0.03, 0], [0.038, 0.022, 0]], r: 0.0062, radial: 5,
      bend: 0.018,
    });
  });
}

// ---- stations -------------------------------------------------------------------------------------------------------
/** The bar of glass with a bubble in it. o.live leaves the bubble out. Returns the frame the bubble slides in (x = -range..range). */
export function level(b, o) {
  const w = o.w || 0.9;
  let f;
  prop(b, o, () => {
    for (const s of [-1, 1]) {
      b.lathe('brass', {
        at: [s * w * 0.5, 0.0, 0], rot: [0, 0, s * -HALF], profile: [[0.052, -0.05], [0.056, -0.045], [0.056, 0.02], [0.03, 0.04], [0, 0.042]],
        seg: 12,
      });
      b.box('brass', { at: [s * w * 0.5, -0.17, 0], size: [0.03, 0.14, 0.05], bevel: 0.006 });
      b.box('brass', { at: [s * w * 0.5, -0.18, 0], size: [0.1, 0.014, 0.11], bevel: 0.004 });
    }
    // liquid: a soft mint tube, brighter at the back so the bubble shows
    shine(b, 'cyl', { at: [-w / 2, 0, 0], rot: [0, 0, -HALF], r: 0.04, h: w, seg: lod(b, 12, 8), caps: false, tint: 0x3f9a66, power: 0.62 });
    for (const s of [-1, 1]) b.torus('iron', { at: [s * 0.075, 0, 0], rot: [0, 0, HALF], R: 0.0425, r: 0.0028, seg: 16, tubeSeg: 4, tint: 'ink' });
    b.sweep('brass', { path: [[-w / 2, 0, 0], [w / 2, 0, 0]], profile: [[-0.02, -0.052], [0.026, -0.05], [0.03, -0.034]], seg: 2 });
    for (let i = -8; i <= 8; i++) if (i) b.box('enamel', {
      at: [i * w * 0.053, -0.05, 0.0285], size: [0.004, i % 4 ? 0.008 : 0.014, 0.002], tint: 'ink', bevel: 0, skip: 'z- y- x- x+',
    });
    f = frameOf(b, [0, 0, 0], { range: w * 0.42, r: 0.04 });
    if (!o.live) b.at({ x: (o.v ?? 0.18) * w * 0.42 }, () => bubble(b));
  });
  return f;
}
/** The bubble itself. Slides along x in the frame returned by the level. */
export function bubble(b) {
  shine(b, 'sphere', { at: [0, -0.028, 0.006], r: 0.0385, sy: 0.92, seg: 12, rings: 7, tint: 0xe9ffe9, power: 2.2 });
}
/** Brass and walnut wheel, 1.3 m across, turning about z. Origin at the hub. About 1900 triangles. */
export function helmWheel(b, o = {}) {
  const R = o.r || 0.6;
  const n = 8;
  b.torus('brass', { rot: [HALF, 0, 0], at: [0, 0, 0], R, r: 0.03, seg: lod(b, 40, 26), tubeSeg: lod(b, 8, 6) });
  b.torus(mt(b, 'walnut'), { rot: [HALF, 0, 0], R: R * 0.93, r: 0.022, seg: lod(b, 40, 26), tubeSeg: 6 });
  for (let i = 0; i < n; i++)
    b.at({ rz: (-i / n) * TAU }, () => {
      b.lathe(mt(b, 'walnut'), {
        at: [0, 0.07, 0],
        profile: [[0.018, 0], [0.014, 0.05], [0.026, R * 0.42], [0.013, R * 0.7], [0.018, R * 0.84]],
        seg: 7,
        crease: 1,
      });
      b.lathe(i ? mt(b, 'walnut') : 'brass', {
        at: [0, R + 0.022, 0],
        profile: [[0.012, 0], [0.013, 0.02], [0.021, 0.06], [0.02, 0.11], [0.012, 0.142], [0, 0.146]],
        seg: 7,
        crease: 1,
      });
    });
  b.lathe('brass', {
    rot: [HALF, 0, 0], at: [0, 0, -0.06], profile: [[0.1, 0], [0.105, 0.02], [0.095, 0.09], [0.05, 0.115], [0.045, 0.14], [0, 0.146]],
    seg: lod(b, 16, 10), crease: 0.6,
  });
}
/** Helm: the wheel on its column in a gap in the desk, and the level above it. */
function helm(b, o, F) {
  const live = o.live;
  // column, with a gearbox that disappears into the desk
  b.lathe('brass', {
    at: [0, 0, 1.02], profile: [[0.2, 0], [0.19, 0.03], [0.1, 0.09], [0.07, 0.16], [0.066, 0.86], [0.09, 0.9], [0.09, 0.93]], seg: 12,
    crease: 0.8,
  });
  b.box('burl', { at: [0, 0.9, 0.96], size: [0.24, 0.27, 0.34], bevel: 0.03 });
  b.box('brass', { at: [0, 0.9, 0.96], size: [0.26, 0.02, 0.36], bevel: 0.006 });
  b.cyl('brass', { at: [0, 1.035, 1.12], rot: [HALF, 0, 0], r: 0.035, h: 0.16, seg: 9 });
  b.box('walnut', { at: [0, 0, 1.35], size: [1.7, 0.09, 0.95], bevel: 0.016, skip: 'y-' });
  b.box('tread', { at: [0, 0.09, 1.35], size: [1.56, 0.006, 0.82], bevel: 0, skip: 'y-', tint: 'brass' });
  b.wall?.({ at: [0, 0, 1.35], size: [1.7, 0.092, 0.95], surf: 'wood' });
  b.at({ y: 1.035, z: 1.3 }, () => {
    F.wheel = frameOf(b, [0, 0, 0], { r: 0.6 });
    if (!live) b.at({ rz: 0.2 }, () => helmWheel(b));
  });
  F.bubble = level(b, { at: [0, 1.36, 0.16], w: 1.3, live });
  b.box('walnut', { at: [0, TOP, 0.13], size: [1.5, 0.1, 0.18], bevel: 0.014, skip: 'y-' });
  b.box('brass', { at: [0, TOP + 0.1, 0.13], size: [1.44, 0.012, 0.15], bevel: 0.004 });
  if (!isModel(b)) b.light({ at: [0, 1.42, 0.42], color: 0xaaf0c8, power: 0.9, range: 3, size: 0.4, clear: 0.3 });
  label(b, 'TRIM', { at: [0, 1.108, 0.222], h: 0.05, w: 0.24, bg: '#c79a45', fg: '#1b1d1c', px: 90 });
  for (const s of [-1, 1]) {
    onFace(b, () => {
      dial(b, { at: [0, 0, 0], r: 0.078, needle: 0.5 + s * 0.13, red: 0.9, text: s < 0 ? 'YAW' : 'PITCH' });
      dial(b, { at: [s * 0.24, 0, 0], r: 0.055, needle: 0.3, text: s < 0 ? 'HEEL' : 'DRIFT' });
      for (let i = 0; i < 4; i++) jewel(b, { at: [s * (0.38 + i * 0.075), 0.03, 0], tint: i === 1 ? 0xff9a3c : 0x7fe0a8, on: i < 3 });
      for (let i = 0; i < 4; i++) knob(b, { at: [s * (0.38 + i * 0.075), -0.05, 0], r: 0.013, out: 0.016 });
    }, s * 0.95);
    onSlope(b, () => {
      keys(b, { n: 14, d: 0.12, kw: 0.026 });
      papers(b, s * 0.34, 0.05, 0.3 * s);
      pencil(b, s * 0.34, 0.02, 1.1);
    }, s * 1.1);
  }
  readingLamp(b, { at: [-1.5, TOP, 0.11] });
  readingLamp(b, { at: [1.5, TOP, 0.11] });
  mug(b, { at: [1.86, TOP, 0.13], ry: 0.7, tint: 'bottle' });
}

/** Big lamp in a brass hood, facing +z. o.on false for unlit; o.live leaves the lens out and returns only its frame. */
export function signalLamp(b, o) {
  const r = o.r || 0.1;
  let f;
  prop(b, o, () => {
    b.lathe('brass', {
      at: [0, 0, -0.12], rot: [HALF, 0, 0],
      profile: [
        [0, 0], [r * 0.7, 0.006], [r * 0.95, 0.04], [r * 1.06, 0.09], [r * 1.06, 0.16], [r * 1.2, 0.165], [r * 1.2, 0.185], [r * 1.0, 0.185],
        [r * 0.98, 0.13],
      ],
      seg: lod(b, 16, 10), crease: 0.8,
    });
    // hood over the top half
    b.lathe('brass', {
      at: [0, 0, 0.06], rot: [HALF, 0, 0], arc: [HALF + 0.35, HALF * 3 - 0.35], profile: [[r * 1.12, 0], [r * 1.18, 0.12]], seg: 9,
    });
    b.lathe('brass', { at: [0, 0, 0.18], rot: [-HALF, 0, 0], arc: [-HALF + 0.35, HALF - 0.35], profile: [[r * 1.17, 0], [r * 1.11, 0.12]], seg: 9 });
    b.box('brass', { at: [0, -r * 1.06 - 0.1, -0.03], size: [0.04, 0.12, 0.04], bevel: 0.006 });
    b.box('brass', { at: [0, -r * 1.06 - 0.11, -0.03], size: [0.12, 0.014, 0.12], bevel: 0.004 });
    f = frameOf(b, [0, 0, 0.012], { r });
    if (!o.live) lens(b, { r, tint: o.tint, on: o.on });
  });
  return f;
}
/** Ribbed lens for a signal lamp, facing +z. */
export function lens(b, o) {
  const r = (o.r || 0.1) * 0.99;
  const s = {
    rot: [HALF, 0, 0], profile: [[r, 0], [r * 0.93, r * 0.16], [r * 0.7, r * 0.3], [r * 0.4, r * 0.38], [0, r * 0.41]], seg: lod(b, 14, 10),
    crease: 1.2, tint: o.tint || 0xffb648,
  };
  if (o.on === false) b.lathe(mt(b, 'enamel'), { ...s, gloss: 0.3 });
  else shine(b, 'lathe', { ...s, power: o.power || 3 });
}
const LAMPS = [0xff5a3c, 0xffb648, 0x6fe0a8];
/** Signals: three jewel lamps, a wide key under each, a patch bay and two speaking tubes. */
function signals(b, o, F) {
  F.lamps = [];
  F.keys = [];
  b.box('walnut', { at: [0, TOP, 0.13], size: [1.5, 0.05, 0.22], bevel: 0.012, skip: 'y-' });
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.42;
    F.lamps.push(signalLamp(b, { at: [x, TOP + 0.25, 0.15], tint: LAMPS[i], live: o.live, on: true }));
    onSlope(b, () => {
      b.box('walnut', { at: [0, 0, 0.05], size: [0.2, 0.02, 0.24], bevel: 0.006, skip: 'y-' });
      b.at({ y: 0.024, z: 0.04 }, () => {
        F.keys.push(frameOf(b, [0, 0, 0], { w: 0.13, d: 0.18 }));
        if (!o.live) signalKey(b, { tint: LAMPS[i] });
      });
    }, x);
  }
  // patch bay left, tape and headphones right
  onFace(b, () => {
    for (let i = 0; i < 12; i++)
      for (let k = 0; k < 2; k++) {
        const x = -1.42 + i * 0.062;
        b.lathe('brass', {
          at: [x, 0.035 - k * 0.075, 0], rot: [HALF, 0, 0], profile: [[0.013, 0], [0.012, 0.006], [0.006, 0.007], [0.005, 0.0]], seg: 6,
        });
      }
    const cord = (x0, y0, x1, y1, tint) => b.tube('rubber', {
      tint, path: [[x0, y0, 0.004], [x0, y0, 0.05], [(x0 + x1) / 2, Math.min(y0, y1) - 0.09, 0.085], [x1, y1, 0.05], [x1, y1, 0.004]], r: 0.0055,
      radial: 5, bend: 0.05,
    });
    cord(-1.358, 0.035, -1.048, -0.04, 'oxblood');
    cord(-1.234, 0.035, -0.986, 0.035, 'bottle');
    cord(-1.172, -0.04, -0.8, 0.035, 'ochre');
    for (let i = 0; i < 9; i++) jewel(b, { at: [0.72 + i * 0.075, 0.045, 0], r: 0.011, tint: i % 3 ? 0xffb648 : 0x7fe0a8, on: i % 2 === 0 });
    dial(b, { at: [1.52, 0, 0], r: 0.08, kind: 'clock' });
    label(b, 'SIGNALS. ANSWER IN THE SAME ORDER.', { at: [0, 0.03, 0.001], h: 0.04, w: 0.86, bg: '#c79a45', fg: '#1b1d1c', px: 110 });
    label(b, 'If in doubt, send tea.', { at: [0.98, -0.045, 0.001], h: 0.034, w: 0.42, bg: '#efe6d2', fg: '#3a2a1e', px: 90 });
  });
  onSlope(b, () => {
    keys(b, { n: 21, d: 0.12, kw: 0.026 });
    papers(b, 0.44, 0.04, -0.2);
  }, -1.12);
  onSlope(b, () => {
    papers(b, 0, 0.02, 0.15);
    papers(b, 0.13, 0.03, -0.25, 'cream');
    pencil(b, 0.05, 0.05, 0.6);
    headphones(b, { at: [0.52, 0, 0.02], ry: 0.5 });
  }, 0.9);
  readingLamp(b, { at: [-1.05, TOP, 0.11] });
  readingLamp(b, { at: [1.3, TOP, 0.11] });
}
/** One wide enamel key, origin at the middle of its top edge. Rocks about x at the back. */
export function signalKey(b, o = {}) {
  b.box('enamel', { at: [0, -0.012, 0], size: [0.13, 0.026, 0.18], tint: 'ivory', gloss: 0.6, bevel: 0.007 });
  b.lathe('enamel', {
    at: [0, 0.0135, 0.045], profile: [[0.02, 0], [0.018, 0.005], [0, 0.007]], seg: 10, tint: o.tint || 'oxblood', gloss: 0.5, crease: 1.2,
  });
}
export function headphones(b, o) {
  prop(b, o, () => {
    b.tube('leather', {
      tint: 'oxblood', path: [[-0.085, 0.03, 0], [-0.08, 0.028, -0.09], [0, 0.026, -0.14], [0.08, 0.028, -0.09], [0.085, 0.03, 0]], r: 0.0085,
      radial: 6, bend: 0.06,
    });
    for (const s of [-1, 1]) {
      b.lathe('brass', { at: [s * 0.088, 0.004, 0.02], profile: [[0.036, 0], [0.04, 0.008], [0.03, 0.03], [0, 0.034]], seg: 10 });
      b.torus('leather', { at: [s * 0.088, 0.008, 0.02], R: 0.034, r: 0.011, seg: 10, tubeSeg: 5, tint: 'ink' });
    }
  });
}

const STOPS = ['Lark', 'Gale', 'Draught', 'Sigh', 'Kettle', 'Gust', 'Yawn', 'Bellow', 'Breeze', 'Squall', 'Puff', 'Lull'];
/** Wind: two rows of drawstops, three gauges, the bellows lever and the card that says what to draw. */
function wind(b, o, F) {
  F.stops = [];
  // stop board: a raised, tilted panel standing on the ledge
  b.box('walnut', { at: [0, TOP, 0.12], size: [2.1, 0.06, 0.26], bevel: 0.012, skip: 'y-' });
  b.at({ y: TOP + 0.05, z: 0.12, rx: -0.16 }, () => {
    b.box('burl', { size: [1.98, 0.46, 0.09], bevel: 0.016 });
    b.box('brass', { at: [0, 0.455, 0], size: [2.02, 0.016, 0.12], bevel: 0.005 });
    for (let i = 0; i < 12; i++) {
      const row = i < 6 ? 0 : 1;
      const x = ((i % 6) - 2.5) * 0.21 + (row ? 0.0 : 0.0);
      const y = row ? 0.13 : 0.32;
      b.lathe('brass', { at: [x, y, 0.045], rot: [HALF, 0, 0], profile: [[0.044, 0], [0.042, 0.006], [0.024, 0.009]], seg: 10 });
      label(b, STOPS[i], { at: [x, y - 0.074, 0.0462], h: 0.044, w: 0.168, bg: '#efe6d2', fg: '#2a1c14', px: 84 });
      const out = [0, 3, 4, 8, 10].includes(i) ? 0.07 : 0.022;
      F.stops.push(frameOf(b, [x, y, 0.05], { name: STOPS[i], travel: 0.05 }));
      if (!o.live) b.at({ x, y, z: 0.05 }, () => stopKnob(b, { out }));
    }
    for (const s of [-1, 1]) dial(b, {
      at: [s * 0.78, 0.27, 0.045], r: 0.115, needle: s < 0 ? 0.62 : 0.41, red: 0.8, text: s < 0 ? 'FEET' : 'INCHES',
    });
    label(b, 'WIND', { at: [-0.78, 0.075, 0.0462], h: 0.05, w: 0.26, bg: '#c79a45', fg: '#1b1d1c', px: 80 });
    label(b, 'Do not whistle.', { at: [0.78, 0.075, 0.0462], h: 0.045, w: 0.3, bg: '#efe6d2', fg: '#3a2a1e', px: 80 });
  });
  // the card in its brass holder, on the slope in front of the player
  onSlope(b, () => {
    b.box('brass', { at: [0, 0, 0.02], size: [0.36, 0.01, 0.27], bevel: 0.004, skip: 'y-' });
    b.box('cloth', { at: [0, 0.01, 0.02], size: [0.32, 0.003, 0.23], tint: 'ivory', bevel: 0, skip: 'y-' });
    F.card = frameOf(b, [0, 0.0145, 0.02], { w: 0.32, h: 0.23 });
    label(b, 'WIND FOR TODAY\nLark  Sigh  Kettle\nBreeze  Puff', {
      at: [0, 0.0135, 0.125], rot: [-HALF, 0, 0], h: 0.21, w: 0.3, bg: '#f3ead6', fg: '#2a1c14', px: 150,
    });
  });
  onSlope(b, () => {
    for (let i = 0; i < 3; i++) lever(b, {
      at: [(i - 1) * 0.085, 0, 0.0], h: 0.17, lean: [0.3, -0.25, 0.1][i], tint: ['oxblood', 'ivory', 'ink'][i],
    });
    papers(b, 0.4, 0.05, 0.25);
  }, 0.72);
  onSlope(b, () => {
    keys(b, { n: 14, d: 0.12, kw: 0.026 });
    papers(b, -0.42, 0.04, -0.15, 'cream');
    pencil(b, -0.42, 0.05, 1.9);
  }, -0.75);
  readingLamp(b, { at: [-1.4, TOP, 0.11] });
  readingLamp(b, { at: [1.4, TOP, 0.11] });
}
/** Turned knob with an ivory face, pulling along +z from the board. */
export function stopKnob(b, o = {}) {
  knob(b, { at: [0, 0, 0], r: 0.029, out: o.out ?? 0.022, seg: 10, face: o.face });
}

/** Guns: five big dials with a lever under each. */
function guns(b, o, F) {
  F.dials = [];
  const R = 0.17;
  b.box('walnut', { at: [0, TOP, 0.12], size: [2.5, 0.06, 0.26], bevel: 0.012, skip: 'y-' });
  b.at({ y: TOP + 0.04, z: 0.12, rx: -0.12 }, () => {
    // board with a scalloped top, one scallop to a dial
    const shape = [[1.2, 0], [1.2, 0.3]];
    for (let i = 4; i >= 0; i--)
      for (let k = 0; k <= 6; k++) {
        const a = (k / 6) * Math.PI;
        shape.push([(i - 2) * 0.46 + Math.cos(a) * 0.222, 0.3 + Math.sin(a) * 0.19]);
      }
    shape.push([-1.2, 0.3], [-1.2, 0]);
    b.extrude('burl', { at: [0, 0, -0.045], shape, d: 0.09, bevel: 0.01, crease: 0.7 });
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.46;
      dial(b, { at: [x, 0.27, 0.046], r: R, kind: 'radar', seed: 11 + i * 7, tint: i === 3 ? 0xffb35c : 0x9fe8c0, power: 2.2 });
      F.dials.push(frameOf(b, [x, 0.27, 0.046 + R * 0.13], { r: R * 0.97 }));
      label(b, `BATTERY ${['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'][i]}`, {
        at: [x, 0.045, 0.0465], h: 0.042, w: 0.3, bg: '#c79a45', fg: '#1b1d1c', px: 80,
      });
    }
  });
  F.levers = [];
  for (let i = 0; i < 5; i++)
    onSlope(b, () => {
      F.levers.push(frameOf(b, [0, 0, 0]));
      if (!o.live) lever(b, { h: 0.19, lean: i === 3 ? -0.35 : 0.3, tint: i === 3 ? 'ochre' : 'oxblood' });
      for (const s of [-1, 1]) knob(b, { at: [s * 0.09, 0.012, -0.16], r: 0.012, out: 0.012 });
    }, (i - 2) * 0.46);
  readingLamp(b, { at: [-1.5, TOP, 0.11] });
  readingLamp(b, { at: [1.5, TOP, 0.11] });
  mug(b, { at: [-1.78, TOP, 0.14], ry: 2.2, tint: 'cream' });
}

const STATIONS = { helm, signals, wind, guns };
const LONG = { helm: 4.6, signals: 4.4, wind: 4.2, guns: 4.4 };
/**
 * A desk with one station's instruments at its middle.
 * o: kind 'helm'|'signals'|'wind'|'guns', r, a (centre angle), len (metres, default to suit), y, live (leave moving parts out)
 * Returns the frames of everything a player touches, plus stand: where to put them.
 */
export function stationDesk(b, o) {
  const len = o.len || LONG[o.kind];
  const half = len / 2 / (o.r + 0.4);
  curvedDesk(b, { r: o.r, a0: o.a - half, a1: o.a + half, y: o.y });
  const F = { kind: o.kind };
  spoke(b, o.a, o.r, () => {
    STATIONS[o.kind](b, o, F);
    F.stand = frameOf(b, [0, 0, o.kind === 'helm' ? 1.95 : 1.35]);
    F.face = frameOf(b, [0, 1.2, 0.2]);
    if (o.kind !== 'helm') stool(b, { at: [0.95, 0, 1.2] });
  }, o.y || 0);
  return F;
}

// ---- plot table -----------------------------------------------------------------------------------------------------
/** Round chart table, lit from inside. o: at, ry, r (1.25), h (0.92). Returns { chart (centre of the glass, +y up), r }. */
export function plotTable(b, o) {
  const r = o.r || 1.25;
  const h = o.h || 0.92;
  let f;
  prop(b, o, () => {
    const n = lod(b, 40, 26);
    b.lathe('walnut', { profile: [[r * 0.62, 0], [r * 0.62, 0.07], [r * 0.55, 0.1]], seg: n, tint: 0x8a7a70 });
    b.lathe('burl', { profile: [[r * 0.52, 0.09], [r * 0.5, 0.2], [r * 0.62, 0.5], [r * 0.88, 0.64]], seg: n, vseg: 0.3 });
    b.lathe('brass', { profile: [[r * 0.885, 0.635], [r * 0.915, 0.65], [r * 0.9, 0.67]], seg: n, crease: 1.2 });
    b.lathe('burl', { profile: [[r * 0.9, 0.66], [r * 0.97, 0.7], [r * 0.97, h - 0.07]], seg: n });
    // rim: leather armrest, brass bezel engraved with the degrees
    b.lathe('leather', {
      tint: 'oxblood',
      profile: [
        [r * 0.97, h - 0.08], [r * 1.02, h - 0.075], [r * 1.05, h - 0.045], [r * 1.04, h - 0.01], [r * 0.985, h + 0.004], [r * 0.95, h - 0.002],
      ],
      seg: n, crease: 1.2,
    });
    b.lathe('brass', {
      profile: [[r * 0.955, h - 0.004], [r * 0.95, h + 0.012], [r * 0.875, h + 0.012], [r * 0.868, h + 0.002]], seg: n, crease: 0.9,
    });
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      const L = i % 6 ? 0.018 : 0.045;
      b.at({ x: Math.sin(a) * r * 0.905, y: h + 0.0128, z: Math.cos(a) * r * 0.905, ry: a }, () =>
        b.quad('enamel', { tint: 'ink', p: [[-0.0022, 0, L / 2], [0.0022, 0, L / 2], [0.0022, 0, -L / 2], [-0.0022, 0, -L / 2]], nu: 1, nv: 1 }),
      );
    }
    roundScreen(b, {
      at: [0, h + 0.002, 0], rot: [-HALF, 0, 0], r: r * 0.87, n: n, kind: o.kind || 'plot', seed: 3, tint: o.tint || 0x9ff0cc,
      power: o.power || 1.7,
    });
    f = frameOf(b, [0, h + 0.004, 0], { r: r * 0.87 });
    // what the plotters left lying about
    b.at({ y: h + 0.006 }, () => {
      b.box('brass', { at: [r * 0.3, 0, r * 0.35], ry: 0.6, size: [0.6, 0.008, 0.05], bevel: 0.002, skip: 'y-' });
      b.at({ x: -r * 0.42, z: r * 0.3, ry: -0.5 }, () => {
        for (const s of [-1, 1]) b.tube('brass', { path: [[0, 0.012, -0.12], [s * 0.05, 0.008, 0.08]], r: 0.0048, radial: 5 });
        b.sphere('brass', { at: [0, 0.002, -0.125], r: 0.011, seg: 7, rings: 5 });
      });
      pencil(b, r * 0.1, r * 0.55, 0.9);
      for (const [x, z, t] of [[-0.35, -0.2, 'brass'], [0.42, -0.5, 'brass'], [0.1, -0.42, 'oxblood'], [-0.62, 0.1, 'brass']])
        b.lathe(t === 'brass' ? 'brass' : 'enamel', {
          at: [x * r, 0, z * r], tint: t === 'brass' ? null : t,
          profile: [[0.022, 0], [0.02, 0.006], [0.006, 0.012], [0.005, 0.03], [0.0, 0.036]], seg: 8,
        });
    });
    mug(b, { at: [r * 0.62, h + 0.013, r * 0.68], ry: 0.6, tint: 'cream' });
    if (!isModel(b)) {
      b.light({ at: [0, h + 0.45, 0], color: o.tint || 0x9ff0cc, power: o.light ?? 3.2, range: 6, size: 0.8, clear: 0.6 });
      b._solidCyl(0, 0, 0, r * 1.02, h, { noNav: true, surf: 'wood' });
    }
  });
  return { chart: f, r: r * 0.87 };
}

/** Two or three speaking tubes on a plate, for the arm of a chair or the end of a desk. */
export function tubeCluster(b, o) {
  const names = o.names || ['ENGINES', 'CHOIR', 'TEA'];
  const F = [];
  prop(b, o, () => {
    names.forEach((t, i) => {
      const a = (i - (names.length - 1) / 2) * 0.5;
      b.at({ x: (i - (names.length - 1) / 2) * 0.17, ry: a }, () => {
        speakingTube(b, { h: (o.h || 1.3) + (i % 2) * 0.12, text: t, cork: o.cork === t });
        F.push(frameOf(b, [0, (o.h || 1.3) + (i % 2) * 0.12, 0.1], { name: t }));
      });
    });
    b.box('walnut', { at: [0, 0, -0.05], size: [names.length * 0.18 + 0.06, 0.02, 0.2], bevel: 0.006, skip: 'y-' });
  });
  return F;
}

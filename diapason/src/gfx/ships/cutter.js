// The cutter. Two seats, one bell, two engines that do not quite match. Everything on it has been mended.
// And the Vergers' one, which has been washed.
import { C, TAU, around, ball, block, both, clamp, curve, fender, headlamp, pipe, ring, rod, rope, segs, skin, turn, turnAft } from './kit.js';
import { stick } from './decals.js';

const HULL = [
  // z, y, half width, up, down, squareness
  [-2.2, -0.08, 1.12, 0.76, 1.0, 2.4],
  [-1.5, -0.02, 1.36, 0.82, 1.22, 2.8],
  [-0.2, 0, 1.44, 0.82, 1.3, 3],
  [1.2, 0.02, 1.4, 0.82, 1.26, 3],
  [2.4, 0.1, 1.22, 0.78, 1.08, 2.8],
  [3.3, 0.22, 0.94, 0.64, 0.82, 2.5],
  [3.8, 0.28, 0.62, 0.46, 0.54, 2.2],
];
const OPEN = 0.415; // where the cockpit is cut out of the top, in turns from the keel
const [Z0, Z1] = [-1.5, 1.62]; // cockpit, front and back
const SILL = 0.75;
const HALF = 0.92;

/** Hull row at some z. */
function row(z) {
  let i = 0;
  while (i < HULL.length - 2 && HULL[i + 1][0] < z) i++;
  const [a, b] = [HULL[i], HULL[i + 1]];
  const t = clamp((z - a[0]) / (b[0] - a[0]));
  return a.map((v, k) => v + (b[k] - v) * t);
}
/** Point on the side of the hull at height y. */
export function side(s, z, y, out = 0) {
  const r = row(z);
  const h = (y - r[1]) / (y > r[1] ? r[3] : r[4]);
  const x = r[2] * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(h)), r[5])), 1 / r[5]);
  return [s * (x + out), y, z];
}

export const CUTTER = {
  work: { top: C.cream, low: C.bottle, line: C.mustard, bow: C.bronze, pod: [C.oxide, C.cream], wear: 0.72, seat: C.oxblood, number: 'n4' },
  verger: { top: 0x15110f, low: 0x5e2219, line: C.brass, bow: 0x2a2320, pod: [0x15110f, 0x15110f], wear: 0.1, seat: C.black, number: 'crest' },
};

export function cutterBody(b, o = {}) {
  const p = { ...CUTTER[o.style || 'work'], ...o };
  const law = o.style === 'verger';
  const w = { wear: p.wear };

  // ---- hull: green below the line, cream above, cockpit cut out of the top
  skin(b, 'enamel', HULL, { arc: [-0.262, 0.262], tint: p.low, ...w, ends: [1], n: segs(b, 24, 14) });
  const cut = [HULL[1], HULL[2], [Z1, 0.04, 1.34, 0.81, 1.2, 2.95]];
  skin(b, 'enamel', cut, { arc: [0.262, OPEN], n: segs(b, 7, 4), tint: p.top, ...w });
  skin(b, 'enamel', cut, { arc: [1 - OPEN, 0.738], n: segs(b, 7, 4), tint: p.top, ...w });
  skin(b, 'enamel', [HULL[0], HULL[1]], { arc: [0.262, 0.738], n: segs(b, 16, 10), sub: 1, tint: p.top, ...w });
  skin(b, 'enamel', [cut[2], HULL[4], HULL[5], HULL[6]], { arc: [0.262, 0.738], n: segs(b, 16, 10), tint: p.top, ...w, ends: [1] });
  // rubbing strake along the line, and a second, thinner line that somebody was proud of
  both((s) => {
    const pts = [-2.1, -1.2, 0, 1.2, 2.4, 3.2, 3.75].map((z) => side(s, z, row(z)[1] - 0.04, 0.02));
    pipe(b, law ? 'brass' : 'walnut', curve(pts, segs(b, 12, 7)), 0.058,
      { tint: law ? C.brass : C.walnut, bend: 0, gloss: 1.3, radial: 6, wear: 0.1 });
    if (!b.fine) return;
    const thin = [-1.6, 0, 1.6, 3].map((z) => side(s, z, row(z)[1] - 0.22, 0.004));
    pipe(b, 'enamel', curve(thin, 8), 0.018, { tint: p.line, bend: 0, radial: 3, wear: 0.3 });
  });

  if (law) prow(b, p);
  else bow(b, p);
  pit(b, p, law);
  if (law) visor(b);
  else glasshouse(b);
  under(b, law);
  if (law) colours(b);
  else junk(b);
  guns(b, law);
}

const BELL = [
  [1.42, 0.1], [1.48, -0.02], [1.62, -0.08], [1.68, 0], [1.66, 0.09], [1.5, 0.24], [1.31, 0.46], [1.17, 0.78], [1.1, 1.08], [1.14, 1.12],
    [1.14, 1.2], [1.08, 1.24],
  [1.03, 1.52], [0.99, 1.84], [1.02, 1.88], [1.02, 1.95], [0.95, 1.98], [0.86, 2.2], [0.67, 2.4], [0.4, 2.51], [0.22, 2.54], [0.22, 2.66], [0, 2.68],
];
/** The bow is a bell, hung mouth aft over the front of the hull. */
function bow(b, p) {
  turn(b, 'brass', [0, -0.26, -1.92], b.fine ? BELL : BELL.filter((_, i) => i % 2 === 1 || i > 19),
    { tint: p.bow, wear: 0.62, seg: segs(b, 32, 18), crease: 0.45 });
  // the loop it would hang by, now a towing eye
  b.torus('brass', { at: [0, -0.26, -4.68], rot: [0, 0, Math.PI / 2], R: 0.16, r: 0.06, seg: segs(b, 14, 8), tubeSeg: segs(b, 6, 4), tint: p.bow,
    wear: 0.5 });
  // bolts through the lip
  if (b.fine) around(12, 1.56, (a, x, y) => ball(b, 'brass', [x, y - 0.26, -1.82], 0.04, { tint: C.gilt, seg: 5, rings: 3 }), 0.2);
}
/** The Vergers have the same bell under there. They blacked it, banded it, and gave it something to carry in front. */
function prow(b, p) {
  const at = [0, -0.26, -1.92];
  turn(b, 'enamel', at, b.fine ? BELL : BELL.filter((_, i) => i % 2 === 1 || i > 19),
    { tint: p.bow, wear: 0.08, gloss: 0.7, seg: segs(b, 32, 18), crease: 0.45 });
  for (const [r, z] of [[1.665, 0.02], [1.13, 1.16], [1.01, 1.915]]) ring(b, 'brass', [0, -0.26, -1.92 - z], r, 0.05,
    { tint: C.brass, wear: 0.1, seg: segs(b, 28, 16), tubeSeg: segs(b, 6, 4) });
  // an upright blade round the nose, like the head of a halberd nobody has ever had to use
  const n = segs(b, 16, 9);
  const arc = (r, shift, a0, a1) => Array.from({ length: n + 1 },
    (_, i) => a0 + ((a1 - a0) * i) / n).map((a) => [-(1.72 + shift + Math.cos(a) * r), Math.sin(a) * r * 1.12]);
  const shape = [...arc(1.62, 0.2, -1.62, 1.62), ...arc(1.2, 0.02, 1.5, -1.5)];
  b.at({ x: 0, y: -0.26, z: -1.92 }, () => {
    b.extrude('brass', { rot: [0, -Math.PI / 2, 0], at: [0.04, 0, 0], shape: shape.map(([z, y]) => [z, y]).reverse(), d: 0.08,
      bevel: b.fine ? 0.02 : 0, tint: C.gilt, wear: 0.12, crease: 1 });
    for (const y of [-1.9, 1.9]) ball(b, 'brass', [0, y, -1.86], 0.1, { tint: C.gilt, seg: 8, rings: 6, wear: 0.1 });
  });
}

/** Inside: enough of a room that you can see there are people in it. */
function pit(b, p, law) {
  const [x, y] = [HALF - 0.04, -0.62];
  const dark = { tint: law ? C.black : 0x4b3a2c, wear: 0.3 };
  b.quad('walnut', { p: [[-x, y, Z1], [x, y, Z1], [x, y, Z0], [-x, y, Z0]], tint: 0x5a4030 });
  b.quad('plate', { p: [[x, y, Z1], [x, SILL, Z1], [x, SILL, Z0], [x, y, Z0]], ...dark });
  b.quad('plate', { p: [[-x, y, Z0], [-x, SILL, Z0], [-x, SILL, Z1], [-x, y, Z1]], ...dark });
  b.quad('plate', { p: [[-x, y, Z0], [x, y, Z0], [x, SILL, Z0], [-x, SILL, Z0]], ...dark });
  b.quad('plate', { p: [[x, y, Z1], [-x, y, Z1], [-x, SILL, Z1], [x, SILL, Z1]], ...dark });
  // padded sill
  const sill = [[0, SILL + 0.03, Z0], [HALF, SILL + 0.03, Z0], [HALF, SILL + 0.03, Z1], [-HALF, SILL + 0.03, Z1], [-HALF, SILL + 0.03, Z0],
    [0, SILL + 0.03, Z0]];
  pipe(b, 'leather', sill, 0.075, { bend: b.fine ? 0.24 : 0, tint: law ? 0x2c2320 : C.leather, radial: 6 });
  if (law) return;
  for (const z of [-0.5, 0.95]) {
    block(b, 'leather', [0, -0.18, z], [0.62, 0.16, 0.56], { tint: p.seat, bevel: 0.05 });
    block(b, 'leather', [0, 0.28, z + 0.32], [0.6, 0.84, 0.15], { rx: 0.16, tint: p.seat, bevel: 0.05 });
    block(b, 'leather', [0, 0.83, z + 0.42], [0.36, 0.2, 0.13], { rx: 0.16, tint: p.seat, bevel: 0.05 });
    // dash: a walnut hood with faces of light behind it
    block(b, 'walnut', [0, 0.42, z - 0.74], [1.5, 0.34, 0.16], { rx: -0.3, bevel: 0.03 });
    if (b.fine) for (const dx of [-0.42, -0.14, 0.14, 0.42]) turnAft(b, 'glowing', [dx, 0.44, z - 0.67], [[0.085, 0.0], [0, 0.012]],
      { tint: 0xffdca0, power: 1.6, seg: 8 });
  }
}

/** Glass and brass bars, like something tomatoes are grown in. */
const GLASS = [
  [-2.06, SILL, 0.5, 0.1, 0, 2],
  [Z0, SILL, HALF, 0.68, 0, 2.25],
  [-0.3, SILL, HALF + 0.02, 0.86, 0, 2.3],
  [0.8, SILL, HALF + 0.01, 0.88, 0, 2.3],
  [Z1, SILL, HALF - 0.03, 0.7, 0, 2.2],
  [2.2, SILL + 0.02, 0.52, 0.12, 0, 2],
];
const glassRow = (z) => {
  let i = 0;
  while (i < GLASS.length - 2 && GLASS[i + 1][0] < z) i++;
  const t = clamp((z - GLASS[i][0]) / (GLASS[i + 1][0] - GLASS[i][0]));
  return GLASS[i].map((v, k) => v + (GLASS[i + 1][k] - v) * t);
};
const onGlass = (z, t, out = 0) => {
  const r = glassRow(z);
  const e = 2 / r[5];
  const [cs, sn] = [-Math.cos(t * TAU), Math.sin(t * TAU)];
  return [Math.sign(sn) * Math.pow(Math.abs(sn), e) * (r[2] + out), r[1] + Math.pow(Math.max(0, cs), e) * (r[3] + out), z];
};
export function cutterGlass(b, o = {}) {
  if (o.style === 'verger') return;
  skin(b, 'glass', GLASS, { arc: [0.25, 0.75], n: segs(b, 16, 10), sub: 1, straight: true, tint: 0xffffff });
}
function glasshouse(b) {
  const bar = { tint: C.brass, wear: 0.5, bend: 0, radial: 4 };
  const n = segs(b, 12, 6);
  for (const z of b.fine ? [-2.06, Z0, -0.85, -0.2, 0.45, 1.05, Z1, 2.16] : [-2.06, Z0, -0.2, 0.8, Z1, 2.16])
    pipe(b, 'brass', Array.from({ length: n + 1 }, (_, i) => onGlass(z, 0.25 + (0.5 * i) / n, 0.006)), z < -1.4 || z > 1.4 ? 0.042 : 0.026, bar);
  for (const t of b.fine ? [0.33, 0.42, 0.5, 0.58, 0.67] : [0.36, 0.5, 0.64]) {
    const zs = [-2.06, Z0, -0.3, 0.8, Z1, 2.16];
    pipe(b, 'brass', zs.map((z) => onGlass(z, t, 0.006)), t === 0.5 ? 0.034 : 0.022, bar);
  }
}
/** The other kind: a lacquered lid with slots in it, and somebody looking out of them. */
function visor(b) {
  skin(b, 'enamel', GLASS.map((r) => [r[0], r[1], r[2] + 0.02, r[3] * 0.9, 0, 2.5]),
    { arc: [0.25, 0.75], n: segs(b, 16, 10), tint: 0x15110f, wear: 0.06, gloss: 0.7 });
  // a brow and two hard little windows either side of the ridge, front and back
  for (const z of [-1.72, -0.98]) {
    const f = 0.9;
    const at = (t, out) => {
      const q = onGlass(z, t, out);
      return [q[0], SILL + (q[1] - SILL) * f, q[2]];
    };
    pipe(b, 'glowing', Array.from({ length: 7 }, (_, i) => at(0.36 + 0.28 * (i / 6), 0.0)), 0.05, { bend: 0, radial: 5, tint: 0xffa04a, power: 3 });
    for (const d of [-0.075, 0.075])
      pipe(b, 'brass', Array.from({ length: 9 }, (_, i) => at(0.32 + 0.36 * (i / 8), 0.02).map((v, k) => (k === 2 ? v + d : v))), 0.032,
        { bend: 0, radial: 5, tint: C.brass, wear: 0.05 });
    if (b.fine) for (const t of [0.43, 0.5, 0.57]) block(b, 'brass', at(t, 0.03), [0.05, 0.05, 0.2], { tint: C.brass, wear: 0.05 });
  }
}
function colours(b) {
  // three pipes on the crown of the lid, the way they wear them on their hats
  for (const [x, h] of [[-0.2, 0.66], [0, 0.94], [0.2, 0.66]]) {
    b.at({ x, y: SILL + 0.72, z: 0.75, rx: 0.3 }, () => {
      b.lathe('brass', { at: [0, 0, 0], profile: [[0.02, -0.12], [0.08, 0.06], [0.08, h], [0.095, h + 0.01], [0.095, h + 0.05], [0.05, h + 0.05],
        [0.05, h - 0.1]], seg: segs(b, 10, 6), crease: 0.5, vseg: 99, tint: C.brass, wear: 0.1 });
      block(b, 'iron', [0, 0.13, -0.075], [0.075, 0.04, 0.03], { tint: C.black, wear: 0 });
    });
  }
  block(b, 'enamel', [0, SILL + 0.74, 0.78], [0.64, 0.12, 0.36], { tint: C.oxide, wear: 0.1, bevel: 0.03 });
  // two stiff pennons at the stern, cut like flags and made of plate, because flags move
  both((s) => {
    b.at({ x: s * 0.72, y: 0.56, z: 2.75, rz: -s * 0.36 }, () => {
      rod(b, 'brass', [0, -0.1, 0], [0, 1.72, 0.3], 0.036, { tint: C.brass, seg: 6, wear: 0.1 });
      ball(b, 'brass', [0, 1.8, 0.31], 0.08, { tint: C.brass, seg: 7, rings: 5, wear: 0.1 });
      b.extrude('enamel', { at: [-0.03, 0, 0], rot: [0, -Math.PI / 2, 0],
        shape: [[0.12, 0.52], [1.5, 0.4], [1.18, 0.84], [1.66, 1.4], [0.27, 1.56]].map(([z, y]) => [z, y]), d: 0.05, bevel: 0, tint: 0x7a2c1f,
        wear: 0.1 });
    });
  });
}

function guns(b, law) {
  // two organ pipes with a grudge
  both((s) => {
    const at = [s * 1.0, -0.9, -1.5];
    turn(b, 'brass', at, [[0, -0.4], [0.14, -0.38], [0.16, 0], [0.12, 0.1], [0.095, 0.4], [0.085, 2.0], [0.11, 2.12], [0.13, 2.3], [0.09, 2.3],
      [0.06, 2.1], [0, 2.1]], { tint: law ? 0x6b5a48 : C.brass, wear: 0.5, seg: segs(b, 12, 7) });
    if (b.fine) for (const f of [0.55, 1.2]) turn(b, 'iron', at, [[0.09, f], [0.125, f + 0.01], [0.125, f + 0.1], [0.09, f + 0.11]],
      { tint: C.iron, seg: 10 });
    block(b, 'iron', [s * 1.0, -0.76, -1.3], [0.2, 0.26, 0.5], { tint: C.iron });
  });
}

/** Skids to land on, a hook to work with. */
function under(b, law) {
  both((s) => {
    const x = s * 0.82;
    pipe(b, 'steel', curve([[x, -1.05, -2.15], [x, -1.52, -1.7], [x, -1.7, -0.9], [x, -1.7, 1.5], [x, -1.62, 2.3], [x, -1.44, 2.65]],
      segs(b, 14, 7)), 0.062, { tint: law ? C.black : C.steel, bend: 0, radial: 6 });
    for (const z of [-0.8, 1.35]) {
      rod(b, 'iron', [x, -1.68, z], [s * 0.7, -1.1, z - 0.12], 0.048, { caps: false });
      // a spring round each leg
      if (b.fine) for (let i = 0; i < 3; i++) b.torus('steel',
        { at: [x - s * 0.02 - s * i * 0.03, -1.52 + i * 0.12, z - 0.03 - i * 0.03], R: 0.08, r: 0.018, seg: 8, tubeSeg: 3, tint: C.oxide });
    }
    block(b, 'rubber', [x, -1.75, 0.3], [0.14, 0.05, 1.7]);
  });
  // tow winch and hook
  b.cyl('iron', { at: [-0.3, -0.72, 3.2], rot: [0, 0, -Math.PI / 2], r: 0.17, h: 0.6, seg: segs(b, 12, 7) });
  if (!law && b.fine) for (let i = 0; i < 4; i++) b.torus('cloth',
    { at: [-0.18 + i * 0.12, -0.72, 3.2], rot: [0, 0, Math.PI / 2], R: 0.18, r: 0.045, seg: 10, tubeSeg: 4, tint: C.rope });
  pipe(b, 'steel', curve([[0, -0.66, 3.25], [0, -0.76, 3.8], [0, -0.96, 4.12], [0, -1.16, 3.98], [0, -1.1, 3.78]], segs(b, 9, 5)), 0.048,
    { bend: 0, radial: 6 });
  // stern door and the lamp over it
  turnAft(b, 'brass', [0, 0.23, 3.78], [[0.37, 0], [0.4, 0.05], [0.37, 0.1], [0.3, 0.1]], { tint: C.brass, wear: 0.4, seg: segs(b, 18, 10) });
  turnAft(b, 'enamel', [0, 0.23, 3.78], [[0.31, 0.02], [0.27, 0.09], [0, 0.13]], { tint: law ? C.black : C.oxide, wear: 0.6, seg: segs(b, 16, 9) });
  if (b.fine) rod(b, 'brass', [-0.13, 0.23, 3.94], [0.13, 0.23, 3.94], 0.022);
  b.cyl('brass', { at: [0, 0.72, 3.56], r: 0.1, h: 0.05, seg: 8, bevel: 0, tint: C.brass });
  b.cyl('glowing', { at: [0, 0.77, 3.56], r: 0.075, r2: 0.06, h: 0.16, seg: 8, bevel: 0.01, tint: law ? 0xff5a3a : 0xff9a50, power: 7 });
  b.cyl('brass', { at: [0, 0.93, 3.56], r: 0.09, r2: 0.03, h: 0.06, seg: 8, bevel: 0, tint: C.brass });
  // eyes to hang it by
  for (const [z, y] of [[-1.75, 0.84], [2.3, 0.92], [2.95, 0.92]]) b.torus('steel',
    { at: [0, y, z], rot: [Math.PI / 2, 0, 0], R: 0.1, r: 0.032, seg: segs(b, 10, 6), tubeSeg: 4 });
}

/** Everything that was not on the drawing. */
function junk(b) {
  // cork fenders, because she parks by ear
  both((s) => {
    for (const z of [-0.9, 2.1]) {
      const q = side(s, z, 0.02);
      fender(b, q[0] + s * 0.17, -0.42, z, 1.1, { up: 0.62, in: 0.16 });
    }
  });
  headlamp(b, [0.52, 0.98, -2.36], 0.18, { ry: -0.04 });
  rod(b, 'brass', [0.52, 0.62, -2.24], [0.52, 0.84, -2.34], 0.03);
  headlamp(b, [-0.5, 0.92, -2.34], 0.125, { ry: 0.1, power: 3.5 });
  rod(b, 'brass', [-0.5, 0.62, -2.22], [-0.5, 0.82, -2.32], 0.024);
  // lifebelt
  b.torus('enamel', { at: [1.2, 0.5, 2.2], rot: [0.12, 0.1, -1.28], R: 0.31, r: 0.09, seg: segs(b, 18, 9), tubeSeg: segs(b, 7, 4), tint: C.oxide,
    wear: 0.5 });
  // toolbox and a folded tarpaulin strapped on behind the glass
  block(b, 'enamel', [-0.4, 0.94, 2.62], [0.66, 0.28, 0.42], { ry: 0.05, tint: C.green, wear: 0.9 });
  for (let i = 0; i < 2; i++) block(b, 'cloth', [0.36, 0.9 + i * 0.1, 2.66], [0.68 - i * 0.05, 0.1, 0.46 - i * 0.03],
    { ry: 0.03 * i - 0.04, tint: i & 1 ? 0xa88f63 : 0xb79d6e, bevel: 0.03 });
  // pennant mast
  rod(b, 'brass', [-0.42, 0.62, 3.25], [-0.5, 1.95, 3.56], 0.018, { r2: 0.01, seg: 4 });
  // a patch: one sheet of somebody else's boat
  const q = [[0.55, -0.55], [1.65, -0.55], [1.65, 0.24], [0.55, 0.24]].map(([z, y]) => side(-1, z, y, 0.022));
  b.quad('enamel', { p: [q[0], q[1], q[2], q[3]], nu: 3, nv: 3, tint: 0x6d7f86, wear: 0.85 });
  if (!b.fine) return;
  // a horn, brass, the kind with a rubber bulb
  b.at({ x: -1.1, y: 0.88, z: -0.95, ry: 0.12 }, () => {
    turn(b, 'brass', [0, 0, 0], [[0.03, -0.3], [0.03, 0.05], [0.05, 0.2], [0.09, 0.34], [0.2, 0.46], [0.18, 0.46], [0.05, 0.3], [0, 0.28]],
      { tint: C.gilt, wear: 0.3, seg: 12 });
    ball(b, 'rubber', [0, 0, 0.36], 0.085, { tint: 0x5a2018, seg: 9, rings: 6 });
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    b.at({ x: 1.2, y: 0.5, z: 2.2, rx: 0.12, ry: 0.1, rz: -1.28 },
      () => b.torus('cloth', { at: [Math.sin(a) * 0.31, 0, Math.cos(a) * 0.31], rot: [Math.PI / 2, a + Math.PI / 2, 0], R: 0.095, r: 0.02,
      seg: 7, tubeSeg: 3, tint: C.bone }));
  }
  block(b, 'brass', [-0.38, 1.02, 2.4], [0.1, 0.07, 0.03], { tint: C.brass });
  rope(b, [[-0.74, 0.74, 2.62], [-0.72, 1.12, 2.62], [-0.05, 1.12, 2.66], [0.0, 0.84, 2.7]], 0.016);
  rope(b, [[0.04, 0.78, 2.66], [0.06, 1.08, 2.66], [0.66, 1.08, 2.66], [0.7, 0.7, 2.66]], 0.016);
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const e = t < 0.25 ? [t * 4, 0] : t < 0.5 ? [1, t * 4 - 1] : t < 0.75 ? [3 - t * 4, 1] : [0, 4 - t * 4];
    ball(b, 'steel', side(-1, 0.6 + e[0] * 1.0, -0.5 + e[1] * 0.68, 0.026), 0.024, { seg: 5, rings: 3 });
  }
}

/** Decals, on their own builder. */
export function cutterPaint(b, o = {}) {
  const p = { ...CUTTER[o.style || 'work'], ...o };
  const law = o.style === 'verger';
  const on = (s, z0, y0, w, h) => (u, v) => side(s, s > 0 ? z0 + w * (1 - u) : z0 + w * u, y0 + h * v, 0.004);
  both((s) => {
    if (law) stick(b, 'crest', on(s, 1.9, -0.42, 0.85, 0.85));
    else {
      stick(b, p.number, on(s, 1.86, -0.4, 0.94, 0.94));
      stick(b, 'dept', on(s, -1.2, 0.07, 1.9, 0.24), { grid: [8, 2] });
    }
  });
  if (law) return;
  stick(b, 'pies', on(-1, -1.35, 0.34, 1.25, 0.4), { grid: [6, 3] });
  stick(b, 'hands', on(1, -1.3, -0.74, 0.9, 0.15));
}

/** One engine with its arm. s: -1 port, 1 starboard. Origin at the root, on the hull. */
export function cutterEngine(b, s, o = {}) {
  const p = { ...CUTTER[o.style || 'work'], ...o };
  const law = o.style === 'verger';
  const [X, Y, Z] = [s * 1.92, -0.12, -0.35];
  const body = p.pod[s < 0 ? 0 : 1];
  const w = { wear: p.wear };
  // the arm: a short gull wing over two bent springs
  b.at({ x: 0, y: 0, z: 0.2, ry: (-s * Math.PI) / 2 }, () => {
    const rows = [[0.06, 0.02, 0.98, 0.09, 0.08, 2.6], [-0.55, 0.13, 0.8, 0.08, 0.07, 2.6], [-1.1, 0.12, 0.68, 0.07, 0.06, 2.6],
      [-1.5, -0.02, 0.66, 0.07, 0.06, 2.6]];
    skin(b, 'enamel', rows, { tint: law ? 0x5e2219 : p.top, ...w, n: segs(b, 14, 8), sub: 2, subLo: 1 });
  });
  for (const z of [-0.62, 1.0]) pipe(b, 'steel', curve([[0, -0.32, z], [s * 0.6, -0.16, z], [s * 1.35, -0.3, z]], segs(b, 5, 3)), 0.05,
    { bend: 0, tint: law ? C.black : C.steel, radial: 6 });
  for (const z of [0.9, -0.5]) rod(b, 'steel', [0, 0.42, z], [s * 1.62, 0.3, z * 0.15], 0.016, { seg: 3 });

  // the engine: a drum in front, a trumpet behind
  const at = [X, Y, Z - 0.95];
  turnAft(b, 'brass', at, [[0.48, 0.34], [0.51, 0.06], [0.59, 0], [0.68, 0.05], [0.7, 0.18]], { tint: C.brass, wear: 0.45, seg: segs(b, 22, 12) });
  turnAft(b, 'enamel', at, [[0.68, 0.16], [0.69, 0.3], [0.69, 1.62], [0.66, 1.72]], { tint: body, ...w, seg: segs(b, 22, 12) });
  turnAft(b, 'iron', at, [[0.48, 0.34], [0, 0.34]], { tint: C.black, wear: 0, seg: segs(b, 14, 8) });
  const horn = [[0.67, 1.7], [0.55, 1.92], [0.41, 2.14], [0.33, 2.44], [0.32, 2.74], [0.37, 3.02], [0.5, 3.26], [0.74, 3.46], [0.86, 3.51],
    [0.88, 3.57], [0.84, 3.57], [0.7, 3.46], [0.44, 3.22], [0.29, 2.9]];
  turnAft(b, 'brass', at, b.fine ? horn : horn.filter((_, i) => i % 2 === 1 || i === 0),
    { tint: law ? 0x7a6a58 : C.brass, wear: 0.55, seg: segs(b, 24, 13) });
  turnAft(b, 'glowing', at, [[0.3, 2.86], [0, 2.84]], { tint: 0xff8a3a, power: 5, seg: segs(b, 12, 7) });
  // hoops and tension rods, tuned by ear
  for (const f of [0.34, 1.56]) ring(b, law ? 'brass' : 'walnut', [X, Y, at[2] + f], 0.705, 0.05,
    { tint: law ? C.brass : C.walnut, seg: segs(b, 22, 12), tubeSeg: segs(b, 5, 4), wear: 0.1 });
  if (b.fine)
    around(8, 0.77, (a, x, y) => {
      rod(b, 'steel', [X + x, Y + y, at[2] + 0.3], [X + x, Y + y, at[2] + 1.6], 0.017, { seg: 3 });
      block(b, 'brass', [X + x * 0.97, Y + y * 0.97, at[2] + 0.95], [0.08, 0.08, 0.22], { rz: -a, tint: C.brass, wear: 0.3, bevel: 0 });
    });
  // spinner and fan
  turn(b, 'brass', [X, Y, at[2] + 0.34], [[0.16, 0], [0.14, 0.12], [0.07, 0.24], [0, 0.29]], { tint: C.gilt, wear: 0.2, seg: segs(b, 10, 6) });
  around(b.fine ? 9 : 5, 0.28, (a) => {
    b.at({ x: X, y: Y, z: at[2] + 0.24, rz: -a }, () => block(b, 'steel', [0, 0.31, 0], [0.15, 0.36, 0.015], { ry: 0.6, tint: C.steel }));
  });
  // plumbing
  if (b.fine) pipe(b, 'brass', curve([[s * 0.1, 0.2, 1.3], [s * 0.7, 0.36, 1.35], [X - s * 0.3, Y + 0.68, at[2] + 1.9],
    [X, Y + 0.38, at[2] + 2.3]], 8), 0.055, { tint: C.copper, bend: 0 });
}

export function cutterCrew(b) {
  // two people, from far away: leather, a scarf, goggles
  for (const [z, hair, scarf] of [[-0.42, 0xa5502a, C.mustard], [1.02, 0x3a2a22, C.oxide]]) {
    ball(b, 'leather', [0, 0.36, z + 0.02], 0.3, { sy: 1.1, tint: 0x5d3a28, seg: 10, rings: 6 });
    both((s) => rod(b, 'leather', [s * 0.26, 0.42, z], [s * 0.3, 0.12, z - 0.42], 0.075, { tint: 0x5d3a28, seg: 6, caps: false }));
    b.torus('cloth', { at: [0, 0.7, z], R: 0.12, r: 0.055, seg: segs(b, 9, 6), tubeSeg: 4, tint: scarf });
    ball(b, 'skin', [0, 0.86, z - 0.02], 0.125, { sy: 1.15, seg: 9, rings: 6 });
    ball(b, 'leather', [0, 0.9, z + 0.012], 0.135, { sy: 1.05, tint: hair, seg: 9, rings: 6 });
    if (b.fine) for (const s of [-1, 1]) turn(b, 'glass', [s * 0.052, 0.885, z - 0.115], [[0.045, 0], [0.045, 0.035], [0, 0.04]],
      { seg: 7, tint: 0x8fb0a0 });
  }
}

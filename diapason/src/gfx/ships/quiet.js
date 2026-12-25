// The Quiet's boats. Nobody on Tacet builds ships, so these were made by people who make quilts.
import { C, TAU, around, ball, block, both, curve, pipe, ring, rod, rope, segs, skin, turn, turnAft } from './kit.js';
import { stick } from './decals.js';

const FELT = { tint: C.indigo };
const DARK = { tint: C.indigoLo };

/** A seam: a cord laid along points, with somebody's stitches over it. */
function seam(b, pts, r = 0.03, o = {}) {
  pipe(b, 'cloth', pts, r, { bend: 0, radial: 5, tint: o.tint || C.indigoHi });
  if (!b.fine && !o.always) return;
  const n = o.n || Math.max(3, pts.length * 2);
  for (let i = 0; i < n; i++) {
    const f = ((i + 0.5) / n) * (pts.length - 1);
    const k = Math.min(pts.length - 2, Math.floor(f));
    const [p, q] = [pts[k], pts[k + 1]];
    const t = f - k;
    const m = [0, 1, 2].map((j) => p[j] + (q[j] - p[j]) * t);
    const d = [0, 1, 2].map((j) => q[j] - p[j]);
    // a stitch crosses the seam, lying on the surface: across = seam x outward
    const out = o.out ? o.out(m) : [m[0], m[1], 0];
    const c = [d[1] * out[2] - d[2] * out[1], d[2] * out[0] - d[0] * out[2], d[0] * out[1] - d[1] * out[0]];
    const l = Math.hypot(...c) || 1;
    const s = (o.stitch || r * 3.4) / l;
    const ol = Math.hypot(...out) || 1;
    const lift = m.map((v, j) => v + (out[j] / ol) * r * 0.7);
    rod(b, 'cloth', lift.map((v, j) => v - c[j] * s), lift.map((v, j) => v + c[j] * s), r * 0.5, { tint: 0xc9b98f, seg: 3, caps: false });
  }
}
/** The eye. Glass, teal, half asleep. Looks along -z. */
export function eye(b, at, r, o = {}) {
  b.at({ x: at[0], y: at[1], z: at[2], rx: o.rx || 0, ry: o.ry || 0 }, () => {
    turn(b, 'leather', [0, 0, r * 0.35], [[r * 1.02, 0], [r * 1.34, r * 0.05], [r * 1.38, r * 0.3], [r * 1.22, r * 0.52], [r * 1.0, r * 0.5]],
      { tint: C.cork, gloss: 1.7, seg: segs(b, 22, 12) });
    // a ball of green glass with a lamp behind it and a dark iris
    b.sphere('glowing', { at: [0, -r, r * 0.35], r, tint: 0x49b9a6, power: o.power ?? 0.9, seg: segs(b, 18, 10), rings: segs(b, 10, 6) });
    turn(b, 'glowing', [0, 0, r * 0.35], [[r * 0.62, r * 0.8], [r * 0.56, r * 0.86], [r * 0.24, r * 1.0], [r * 0.22, r * 0.99]],
      { tint: 0xc9fff0, power: (o.power ?? 0.9) * 1.9, seg: segs(b, 18, 10) });
    turn(b, 'glass', [0, 0, r * 0.35], [[r * 0.26, r * 0.98], [r * 0.2, r * 1.03], [0, r * 1.05]], { tint: 0x03100e, seg: segs(b, 12, 7) });
    // lids: a heavy one above, a thin one below
    b.lathe('felt', { at: [0, 0, r * 0.35], rot: [-Math.PI / 2 - (o.lid ?? 0.5), 0, 0],
      profile: [[r * 1.12, 0], [r * 1.08, r * 0.4], [r * 0.84, r * 0.8], [r * 0.46, r * 1.05], [0, r * 1.13]], arc: [Math.PI / 2, Math.PI * 1.5],
      seg: segs(b, 14, 8), vseg: 99, crease: 1.2, ...DARK });
    b.lathe('felt', { at: [0, 0, r * 0.35], rot: [-Math.PI / 2 + 0.72, 0, 0],
      profile: [[r * 1.12, 0], [r * 1.08, r * 0.4], [r * 0.84, r * 0.8], [r * 0.46, r * 1.05], [0, r * 1.13]], arc: [-Math.PI / 2, Math.PI / 2],
      seg: segs(b, 14, 8), vseg: 99, crease: 1.2, ...DARK });
  });
}
const wax = (b, p, r = 0.09) => b.lathe('enamel',
  { at: p, profile: [[0, -r * 0.2], [r * 0.9, -r * 0.2], [r, 0.02], [r * 0.7, r * 0.35], [0, r * 0.3]], seg: 9, vseg: 99, tint: C.wax, wear: 0,
  gloss: 0.8 });

// ---- moth --------------------------------------------------------------------------------------------------
const MOTH = [
  [-2.05, 0.02, 0.4, 0.36, 0.36, 2],
  [-1.6, 0.05, 0.66, 0.6, 0.56, 2],
  [-0.9, 0.08, 0.86, 0.8, 0.7, 2],
  [0, 0.06, 0.84, 0.74, 0.66, 2],
  [0.9, 0, 0.64, 0.56, 0.52, 2],
  [1.9, -0.06, 0.44, 0.38, 0.38, 2],
  [2.7, -0.12, 0.2, 0.2, 0.2, 2],
  [2.95, -0.14, 0.05, 0.05, 0.05, 2],
];
export function moth(b) {
  // the abdomen is stuffed in sections, and tied off between them
  const pinch = (p, i, t) => {
    const k = i > 0.42 ? 1 - 0.13 * Math.pow(Math.abs(Math.cos(i * 23)), 5) : 1;
    void t;
    return [p[0] * k, p[1] * k, p[2]];
  };
  skin(b, 'felt', MOTH, { ...FELT, quilt: 0.62, warp: pinch, sub: 3, subLo: 1, n: segs(b, 20, 10) });
  // a ruff
  for (const [z, r, t] of [[-1.28, 0.78, C.indigoHi], [-1.12, 0.86, C.indigo]]) {
    b.lathe('cloth', { at: [0, 0.07, z], rot: [-Math.PI / 2, 0, 0], profile: [[r * 0.7, 0.2], [r * 1.12, 0.12], [r * 1.18, 0], [r * 0.8, -0.1]],
      seg: segs(b, 24, 14), vseg: 99, tint: t, crease: 1.2 });
  }
  eye(b, [0, 0.02, -2.2], 0.44, { lid: 0.55 });
  // combs for listening with
  both((s) => {
    const spine = curve([[s * 0.24, 0.42, -1.95], [s * 0.62, 0.95, -2.35], [s * 1.25, 1.28, -2.3], [s * 1.75, 1.36, -1.85]], segs(b, 10, 6));
    pipe(b, 'walnut', spine, 0.03, { bend: 0, radial: 4, tint: C.bone });
    for (let i = 2; i < spine.length; i++) {
      const p = spine[i];
      const l = 0.46 * Math.sin((i / spine.length) * Math.PI * 0.86 + 0.3);
      for (const d of [-1, 1]) rod(b, 'cloth', p, [p[0] + s * 0.05, p[1] + d * l * 0.45 - 0.1, p[2] + d * l], 0.016,
        { tint: 0x8f86a8, seg: 3, r2: 0.004 });
    }
  });
  seam(b, [-1.5, -0.8, 0, 0.8, 1.7, 2.5].map((z) => [0, (z < 1 ? 0.78 : 0.42) - Math.abs(z + 0.4) * 0.1 - (z > 1.6 ? 0.14 : 0), z]), 0.028,
    { out: () => [0, 1, 0], n: 13 });
  // three little cork feet and the clapper-gun under the chin
  for (const [x, z] of [[-0.4, -0.7], [0.4, -0.7], [0, 0.7]]) b.cyl('leather',
    { at: [x, -0.95, z], r: 0.09, r2: 0.13, h: 0.34, tint: C.cork, gloss: 1.7, seg: 9 });
  turn(b, 'iron', [0, -0.52, -1.3], [[0, 0], [0.13, 0.02], [0.13, 0.5], [0.08, 0.56], [0.07, 1.0], [0.14, 1.14], [0.11, 1.14], [0, 0.9]],
    { tint: 0x3a3844, wear: 0.4 });
  turnAft(b, 'leather', [0, -0.1, 2.3], [[0.3, 0], [0.34, 0.18], [0.26, 0.4], [0.2, 0.4], [0.16, 0.2]], { tint: C.cork, gloss: 1.6 });
  wax(b, [0.34, 0.74, -0.3], 0.1);
}
/** One pair of wings, port or starboard, hinged at the shoulder. Two layers of felt over bone battens. */
export function mothWing(b, s) {
  // outline along the wing: how far out, leading edge z, trailing edge z, droop
  const fore = [[0.1, -0.75, 0.75, 0], [0.9, -1.35, 0.95, 0.14], [2.1, -1.85, 1.15, 0.24], [3.4, -1.95, 1.0, 0.2], [4.6, -1.55, 0.72, 0.04],
    [5.5, -0.7, 0.42, -0.2], [5.95, 0.02, 0.2, -0.34]];
  const hind = [[0.1, 0.35, 1.35, -0.1], [0.9, 0.5, 2.35, -0.06], [1.9, 0.7, 3.0, -0.02], [2.9, 0.85, 2.9, -0.06], [3.6, 1.05, 2.25, -0.16],
    [3.95, 1.4, 1.75, -0.24]];
  const sub = b.fine ? 2 : 1;
  const sheet = (rows, tint, lift, nv) => {
    const [pos, nor, uv, idx] = [[], [], [], []];
    const S = curve(rows.map((r) => [r[0], r[1], r[2]]), (rows.length - 1) * sub);
    const D = curve(rows.map((r) => [r[3], 0, 0]), (rows.length - 1) * sub);
    const P = S.map((r, i) =>
      Array.from({ length: nv + 1 }, (_, k) => {
        const t = k / nv;
        const billow = Math.sin(t * Math.PI) * 0.16 * Math.sin((Math.min(1,
          i / S.length + 0.1)) * Math.PI) - 0.05 * Math.pow(Math.abs(Math.sin((i / sub) * Math.PI)), 2) * Math.sin(t * Math.PI);
        // a scalloped trailing edge, drawn up between the battens
        const scallop = t > 0.5 ? (t - 0.5) * 0.36 * Math.abs(Math.sin((i / sub) * Math.PI)) : 0;
        return [s * r[0], D[i][0] + billow + lift, r[1] + (r[2] - r[1]) * t - scallop];
      }),
    );
    for (const up of [1, -1]) {
      const base = pos.length / 3;
      P.forEach((row, i) =>
        row.forEach((p, k) => {
          const [a, c, d, e] = [P[Math.max(0, i - 1)][k], P[Math.min(P.length - 1, i + 1)][k], row[Math.max(0, k - 1)], row[Math.min(nv, k + 1)]];
          const [x, y] = [c.map((v, j) => v - a[j]), e.map((v, j) => v - d[j])];
          let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
          const l = Math.hypot(...n) || 1;
          n = n.map((v) => (v / l) * (n[1] > 0 ? 1 : -1) * up);
          pos.push(p[0], p[1] + (up > 0 ? 0.02 : -0.02), p[2]);
          nor.push(...n);
          uv.push(p[0], p[2]);
        }),
      );
      const w = nv + 1;
      for (let i = 0; i < P.length - 1; i++)
        for (let k = 0; k < nv; k++) {
          const q = base + i * w + k;
          const f = [q, q + w, q + w + 1, q, q + w + 1, q + 1];
          // which way round depends on the side of the ship and the side of the wing
          if (s * up > 0) f.reverse();
          idx.push(...f);
        }
    }
    b.mesh('felt', { pos, nor, uv, idx, tint });
    return P;
  };
  const F = sheet(fore, C.indigo, 0.05, segs(b, 6, 4));
  const H = sheet(hind, 0x3b3960, -0.1, segs(b, 5, 3));
  for (const [P, every] of [[F, sub], [H, sub]]) {
    for (let i = every; i < P.length - 1; i += every) pipe(b, 'walnut', P[i].map((p) => [p[0], p[1], p[2]]), 0.034,
      { bend: 0, radial: 4, tint: 0xb7a67f });
    pipe(b, 'cloth', P.map((r) => r[0]), 0.055, { bend: 0, radial: 5, tint: C.indigoHi });
    pipe(b, 'cloth', P.map((r) => r[r.length - 1]), 0.028, { bend: 0, radial: 3, tint: 0xa58c5c });
  }
  // the eye-spots: sewn on, cream round plum round teal, to give the gunners something to feel bad about
  const height = (P, x, z) => {
    let i = 0;
    while (i < P.length - 2 && Math.abs(P[i + 1][0][0]) < x) i++;
    const f = Math.min(1, Math.max(0, (x - Math.abs(P[i][0][0])) / (Math.abs(P[i + 1][0][0]) - Math.abs(P[i][0][0]))));
    const on = (row) => {
      let k = 0;
      while (k < row.length - 2 && row[k + 1][2] < z) k++;
      const g = Math.min(1, Math.max(0, (z - row[k][2]) / (row[k + 1][2] - row[k][2])));
      return row[k][1] + (row[k + 1][1] - row[k][1]) * g;
    };
    return on(P[i]) + (on(P[i + 1]) - on(P[i])) * f;
  };
  const spot = (P, x, z, r, lit) => {
    const n = segs(b, 18, 10);
    for (const up of [1, -1]) {
      for (const [mat, r0, r1, tint, lift] of [['cloth', 0.7, 1, 0xb9a87e, 0.034], ['cloth', 0.28, 0.72, 0x43243a, 0.03],
        ['glowing', 0, 0.3, C.teal, 0.04]]) {
        const [pos, nor, idx] = [[], [], []];
        for (let i = 0; i <= n; i++)
          for (const q of [r0, r1]) {
            const [px, pz] = [x + Math.sin((i / n) * TAU) * q * r, z + Math.cos((i / n) * TAU) * q * r * 1.12];
            pos.push(s * px, height(P, px, pz) + up * lift, pz);
            nor.push(0, up, 0);
          }
        for (let i = 0; i < n; i++) {
          const k = i * 2;
          const f = [k, k + 1, k + 3, k, k + 3, k + 2];
          if (s * up < 0) f.reverse();
          idx.push(...f);
        }
        b.mesh(mat, { pos, nor, idx, tint, power: lit });
      }
    }
  };
  spot(F, 3.3, -0.5, 0.64, 1.9);
  spot(H, 2.3, 1.75, 0.5, 1.2);
}

// ---- tender --------------------------------------------------------------------------------------------------
const WHALE = [
  [-8.2, 0.1, 1.9, 1.75, 1.75, 2.3],
  [-7.2, 0.12, 2.35, 2.15, 2.0, 2.4],
  [-4.4, 0.2, 2.75, 2.55, 2.15, 2.4],
  [-1, 0.25, 2.8, 2.6, 2.2, 2.4],
  [2.6, 0.3, 2.35, 2.2, 1.8, 2.3],
  [5.4, 0.5, 1.5, 1.5, 1.2, 2.1],
  [7.6, 0.8, 0.75, 0.85, 0.65, 2],
  [9.2, 1.05, 0.34, 0.4, 0.3, 2],
];
const JAW = 0.19; // how much of the way round the chin goes, either side of the keel, in turns
const HINGE = [0, -1.5, -2.9];
const pleat = (p, i, t) => {
  // throat grooves, deepest under the chin
  const a = Math.min(Math.abs(t), Math.abs(1 - t));
  void a;
  const low = Math.max(0, -p[1] / 2) * Math.max(0, 1 - Math.abs(p[2] + 3) / 6.5);
  const k = 1 - 0.045 * low * (0.5 + 0.5 * Math.cos(Math.atan2(p[0], -p[1]) * 34));
  return [p[0] * k, p[1] * k, p[2]];
};
export function tender(b) {
  const front = [WHALE[0], WHALE[1], WHALE[2], [HINGE[2], 0.22, 2.78, 2.58, 2.18, 2.4]];
  skin(b, 'felt', front, { ...FELT, quilt: 1.15, arc: [JAW, 1 - JAW], warp: pleat, n: segs(b, 26, 14) });
  skin(b, 'felt', [front[3], WHALE[3], ...WHALE.slice(4)], { ...FELT, quilt: 1.15, warp: pleat, n: segs(b, 36, 18) });
  // inside: a padded room with benches, hooks and one bad bulb
  const inner = front.map((r) => [r[0] + 0.05, r[1], r[2] - 0.22, r[3] - 0.22, r[4] - 0.22, r[5]]);
  const back = [0.9, 0.22, 2.4, 2.25, 1.9, 2.4];
  skin(b, 'cloth', [...inner, back], { tint: 0x57557f, arc: [JAW, 1 - JAW], inside: true, quilt: 0.8, n: segs(b, 18, 10), sub: 2, subLo: 1 });
  b.quad('leather', { p: [[-1.9, -1.32, 0.9], [1.9, -1.32, 0.9], [1.9, -1.32, HINGE[2]], [-1.9, -1.32, HINGE[2]]], tint: 0x6a5238 });
  b.lathe('cloth', { at: [0, 0.2, 0.88], rot: [-Math.PI / 2, 0, 0], profile: [[2.4, 0], [1.4, -0.12], [0.1, 0], [0, 0.02]], seg: segs(b, 22, 12),
    vseg: 99, tint: 0x3a3960 });
  both((s) => {
    block(b, 'leather', [s * 1.72, -0.88, -1.6], [0.5, 0.16, 4.4], { tint: C.cork, gloss: 1.6, bevel: 0.05 });
    for (let i = 0; i < 4; i++) rod(b, 'cloth', [s * 1.72, -0.95, -3.4 + i * 1.2], [s * 1.72, -1.34, -3.4 + i * 1.2], 0.05,
      { tint: 0x3a3960, seg: 5 });
    for (let i = 0; i < 3; i++) {
      const z = -5.6 + i * 2;
      ball(b, 'glowing', [s * 0.8, 1.95, z], 0.13, { tint: C.teal, power: 7, seg: 9, rings: 6 });
      rope(b, [[s * 0.8, 2.05, z], [s * 0.8, 2.4, z]], 0.02);
    }
  });
  // the brow: cork, bitten off for the mouth
  const r = 1.95;
  cork(b, [0, 0.12, -8.1], r, [JAW * TAU + 0.04, TAU - JAW * TAU - 0.04]);
  pipe(b, 'leather', curve(Array.from({ length: 13 }, (_, i) => gape(i / 12)), segs(b, 26, 14)), 0.17, { bend: 0, tint: C.cork, gloss: 1.7 });

  eye(b, [0, 2.42, -7.35], 0.62, { rx: 0.1, lid: 0.45 });
  // flukes, sewn on a little crooked
  both((s) => {
    const [pos, P] = [[], []];
    void pos;
    for (const [x, z0, z1, y] of [[0.1, 8.3, 9.6, 1.05], [1.0, 8.35, 10.0, 1.14], [2.0, 8.75, 10.6, 1.3], [2.9, 9.7, 11.0, 1.46],
      [3.3, 10.8, 11.2, 1.5]]) P.push([x * s, z0, z1, y]);
    paddle(b, P, s, 0.13);
    paddle(b, [[2.3, -3.6, -2.0, -0.7], [3.2, -3.3, -1.5, -1.05], [4.2, -2.6, -0.9, -1.5],
      [4.9, -1.6, -0.5, -1.82]].map((q) => [q[0] * s, q[1], q[2], q[3]]), s, 0.15);
  });
  // seams: five long ones, and rings where the pieces meet
  for (const t of [0.3, 0.4, 0.5, 0.6, 0.7]) seam(b, along(WHALE, t, -7.4, 8.6, segs(b, 11, 7)), 0.05, { n: 24, stitch: 0.17 });
  for (const z of [-4.6, -0.6, 3.1, 6.1]) seam(b, about(WHALE, z, z < -3 ? JAW + 0.01 : 0.02, z < -3 ? 0.99 - JAW : 0.98, segs(b, 14, 9)), 0.045,
    { n: 18, stitch: 0.15, out: (m) => [m[0], m[1] - 0.25, 0] });
  // portholes the size of dinner plates, and patches
  both((s) => {
    for (const z of [-3.4, -1.9, -0.4, 1.1]) {
      const p = at(WHALE, z, s > 0 ? 0.305 : 0.695, 0.02);
      b.at({ x: p[0], y: p[1], z: p[2], ry: (-s * Math.PI) / 2, rx: -0.18 }, () => {
        turn(b, 'leather', [0, 0, 0], [[0.3, -0.04], [0.33, 0.06], [0.27, 0.11], [0.2, 0.08]], { tint: C.cork, gloss: 1.6, seg: 14 });
        turn(b, 'glowing', [0, 0, 0], [[0.22, 0.05], [0, 0.07]], { tint: C.teal, power: 2.6, seg: 12 });
      });
    }
  });
  wax(b, [1.1, 2.53, 0.4], 0.2);
  // two soft breaths of engine, low at the back
  both((s) => {
    turnAft(b, 'cloth', [s * 1.5, 0.0, 3.6], [[0.5, 0], [0.62, 0.35], [0.5, 0.6], [0.6, 0.95], [0.48, 1.2], [0.57, 1.55], [0.44, 1.8]],
      { tint: C.indigoLo, seg: segs(b, 18, 10), crease: 1.2 });
    turnAft(b, 'leather', [s * 1.5, 0.0, 5.4], [[0.44, -0.05], [0.52, 0.1], [0.46, 0.4], [0.34, 0.4], [0.3, 0.2]],
      { tint: C.cork, gloss: 1.6, seg: segs(b, 18, 10) });
    turnAft(b, 'glowing', [s * 1.5, 0.0, 5.5], [[0.32, 0.12], [0, 0.1]], { tint: C.teal, power: 2.2, seg: 12 });
  });
}
/** The chin, which is also the ramp. Built where it is when shut; hinged at the back. */
export function tenderJaw(b) {
  b.at({ x: -HINGE[0], y: -HINGE[1], z: -HINGE[2] }, () => {
    const front = [WHALE[0], WHALE[1], WHALE[2], [HINGE[2] - 0.05, 0.22, 2.78, 2.58, 2.18, 2.4]];
    skin(b, 'felt', front, { ...FELT, quilt: 1.15, arc: [-JAW, JAW], warp: pleat, n: segs(b, 24, 10) });
    // tread: cork battens on a walnut board, worn down the middle
    b.quad('walnut', { p: [[-1.7, -1.3, HINGE[2]], [1.7, -1.3, HINGE[2]], [1.5, -1.12, -8.2], [-1.5, -1.12, -8.2]], tint: 0x6b4a30 });
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9;
      block(b, 'leather', [0, -1.28 + 0.17 * t, HINGE[2] - 5.2 * t], [3.1 - 0.4 * t, 0.07, 0.13], { tint: C.cork, gloss: 1.7, bevel: 0.025 });
    }
    cork(b, [0, 0.12, -8.1], 1.95, [-JAW * TAU + 0.04, JAW * TAU - 0.04]);
    both((s) => ball(b, 'glowing', [s * 1.62, -0.98, -7.9], 0.09, { tint: C.teal, power: 6, seg: 8, rings: 5 }));
  });
}
export const TENDER = { hinge: HINGE, open: 0.42 };

/** A segment of a very large cork, end grain showing. arc is measured from the keel. */
function cork(b, at3, r, arc) {
  const prof = [[r * 1.02, 0], [r * 1.06, 0.18], [r * 1.0, 0.55], [r * 0.9, 0.78], [r * 0.62, 0.92], [r * 0.6, 0.88], [r * 0.36, 0.98],
    [r * 0.34, 0.94], [0, 1.0]];
  // laid along -z, a lathe counts its angle from straight up; the keel is half way round
  b.lathe('leather', { at: at3, rot: [-Math.PI / 2, 0, 0], profile: prof, arc: [arc[0] + Math.PI, arc[1] + Math.PI], seg: segs(b, 34, 18),
    vseg: 99, tint: C.cork, gloss: 1.75, crease: 0.5 });
}
const rowAt = (S, z) => {
  let i = 0;
  while (i < S.length - 2 && S[i + 1][0] < z) i++;
  const t = Math.max(0, Math.min(1, (z - S[i][0]) / (S[i + 1][0] - S[i][0])));
  const cr = (k) => {
    const [a, p, q, d] = [S[Math.max(0, i - 1)][k], S[i][k], S[i + 1][k], S[Math.min(S.length - 1, i + 2)][k]];
    return 0.5 * (2 * p + (q - a) * t + (2 * a - 5 * p + 4 * q - d) * t * t + (3 * p - a - 3 * q + d) * t * t * t);
  };
  return [z, cr(1), cr(2), cr(3), cr(4), cr(5)];
};
/** Point on a skin at z, t of the way round from the keel. */
function at(S, z, t, out = 0) {
  const r = rowAt(S, z);
  const [cs, sn] = [-Math.cos(t * TAU), Math.sin(t * TAU)];
  const e = 2 / r[5];
  return [Math.sign(sn) * Math.pow(Math.abs(sn), e) * (r[2] + out),
    r[1] + Math.sign(cs) * Math.pow(Math.abs(cs), e) * ((cs > 0 ? r[3] : r[4]) + out), z];
}
const along = (S, t, z0, z1, n) => Array.from({ length: n + 1 }, (_, i) => at(S, z0 + ((z1 - z0) * i) / n, t, 0.012));
const about = (S, z, t0, t1, n) => Array.from({ length: n + 1 }, (_, i) => at(S, z, t0 + ((t1 - t0) * i) / n, 0.012));
/** The lip of the mouth, from the hinge on one side round the front to the other. */
function gape(t) {
  const u = Math.abs(t * 2 - 1);
  const s = t < 0.5 ? 1 : -1;
  const z = HINGE[2] - 5.2 * (1 - Math.pow(u, 1.0));
  return at(WHALE, Math.max(-8.1, z), s > 0 ? JAW : 1 - JAW, 0.0).map((v, k) => (k === 0 && u < 0.02 ? 0 : v));
}
/** A soft flat limb. rows: [x, front z, back z, y] */
function paddle(b, rows, s, thick) {
  const R = rows.map((q) => [(q[1] + q[2]) / 2, q[3], (q[2] - q[1]) / 2, q[0]]);
  const n = segs(b, 12, 8);
  const [pos, nor, uv, idx] = [[], [], [], []];
  R.forEach(([z, y, c, x], i) => {
    const th = thick * (1 - 0.75 * (i / (R.length - 1)));
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * TAU;
      pos.push(x, y + Math.sin(a) * th, z + Math.cos(a) * c);
      const l = Math.hypot(Math.sin(a) / th, Math.cos(a) / c);
      nor.push(0, Math.sin(a) / th / l, Math.cos(a) / c / l);
      uv.push(x, a * c);
    }
  });
  for (let i = 0; i < R.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const q = i * (n + 1) + k;
      const f = [q, q + n + 1, q + n + 2, q, q + n + 2, q + 1];
      if (s < 0) f.reverse();
      idx.push(...f);
    }
  b.mesh('felt', { pos, nor, uv, idx, tint: 0x454372 });
  pipe(b, 'cloth', R.map(([z, y, c, x]) => [x, y, z - c]), 0.05, { bend: 0, radial: 5, tint: C.indigoHi });
}

// ---- bomber ----------------------------------------------------------------------------------------------------
export function bomber(b) {
  // three bolsters and a mattress
  const roll = (x, y, z0, z1, r, tint) => {
    const s = [[z0, y, r * 0.5, r * 0.5, r * 0.5, 2], [z0 + 0.4, y, r * 0.92, r * 0.92, r * 0.92, 2], [z0 + 1.2, y, r, r, r, 2],
      [z1 - 1.2, y, r, r, r, 2], [z1 - 0.4, y, r * 0.9, r * 0.9, r * 0.9, 2], [z1, y, r * 0.3, r * 0.3, r * 0.3, 2]];
    skin(b, 'felt', s, { tint, quilt: 0.9, n: segs(b, 22, 12), ends: [0, 1],
      warp: (p, i, t) => [p[0] * (1 - 0.05 * Math.pow(Math.abs(Math.cos(i * 14)), 8)) + x,
      y + (p[1] - y) * (1 - 0.05 * Math.pow(Math.abs(Math.cos(i * 14)), 8)), p[2]], sub: 3 });
    for (const f of [0.12, 0.5, 0.88]) b.torus('cloth',
      { at: [x, y, z0 + (z1 - z0) * f], rot: [Math.PI / 2, 0, 0], R: r * 1.0, r: 0.07, seg: segs(b, 24, 14), tubeSeg: 5, tint: C.rope });
  };
  // the big one is where the eye is
  roll(0, 0.3, -5.6, 5.4, 1.5, C.indigo);
  both((s) => {
    roll(s * 4.7, 0.0, -3.4, 4.4, 1.05, 0x45447a);
    // quilting between, tufted
    const [x0, x1] = [1.1, 4.0];
    for (const up of [1, -1]) {
      const [nu, nv] = b.fine ? [6, 10] : [3, 5];
      const [pos, nor, uv, idx] = [[], [], [], []];
      const f = (i, j) => {
        const [u, v] = [i / nu, j / nv];
        const puff = Math.abs(Math.sin(u * Math.PI * 3) * Math.sin(v * Math.PI * 5));
        return [s * (x0 + (x1 - x0) * u), 0.16 - 0.1 * u + up * (0.2 + 0.26 * Math.pow(puff, 0.5)), -2.7 + 6.2 * v + u * 0.4];
      };
      for (let i = 0; i <= nu; i++)
        for (let j = 0; j <= nv; j++) {
          const [p, a, c, d, e] = [f(i, j), f(i - 0.5, j), f(i + 0.5, j), f(i, j - 0.5), f(i, j + 0.5)];
          const [x, y] = [c.map((v, k) => (v - a[k]) * s), e.map((v, k) => v - d[k])];
          const n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
          const l = Math.hypot(...n) * (n[1] > 0 ? up : -up) || 1;
          pos.push(...p);
          nor.push(...n.map((v) => v / l));
          uv.push(p[0], p[2]);
        }
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const q = i * (nv + 1) + j;
          const t = [q, q + 1, q + nv + 2, q, q + nv + 2, q + nv + 1];
          if (s * up < 0) t.reverse();
          idx.push(...t);
        }
      b.mesh('felt', { pos, nor, uv, idx, tint: 0x4a4878, quilt: 1.05 });
    }
    for (const v of [-2.7, 3.5]) pipe(b, 'cloth', [[s * x0, 0.16, v], [s * x1, 0.06, v + 0.4]], 0.26, { bend: 0, radial: 8, tint: C.indigoHi });
    for (let i = 1; i < 3; i++) for (let j = 1; j < 5; j++) ball(b, 'enamel',
      [s * (x0 + ((x1 - x0) * i) / 3), 0.37 - 0.033 * i, -2.7 + (6.2 * j) / 5 + i * 0.13], 0.085, { tint: C.wax, wear: 0, seg: 7, rings: 4 });
    // tassels
    for (const [x, y, z] of [[s * 4.7, 0, 4.6], [s * 0.7, 0.2, 5.6]])
      for (let i = 0; i < 4; i++) rope(b, [[x, y, z - 0.1], [x + (i - 1.5) * 0.09, y - 0.1, z + 0.6],
        [x + (i - 1.5) * 0.16, y - 0.24 + i * 0.05, z + 1.3]], 0.03);
    turnAft(b, 'leather', [s * 4.7, 0, 4.1], [[0.4, 0], [0.5, 0.2], [0.42, 0.5], [0.3, 0.5]], { tint: C.cork, gloss: 1.6 });
    turnAft(b, 'glowing', [s * 4.7, 0, 4.4], [[0.32, 0.1], [0, 0.08]], { tint: C.teal, power: 2.4, seg: 12 });
    // racks for the load
    for (const z of [-1.5, 1.7]) {
      block(b, 'walnut', [s * 2.6, -0.34, z], [0.3, 0.3, 1.6], { tint: 0x5a3d2a });
      rope(b, [[s * 2.4, -0.1, z - 0.4], [s * 2.6, -0.62, z - 0.42], [s * 2.8, -0.1, z - 0.4]], 0.03);
    }
  });
  eye(b, [0, 0.42, -5.45], 0.72, { lid: 0.42 });
  seam(b, along([[-5, 0.3, 1.5, 1.5, 1.5, 2], [4.8, 0.3, 1.5, 1.5, 1.5, 2]], 0.5, -4.2, 4.2, 9), 0.05, { out: () => [0, 1, 0], n: 20, stitch: 0.16 });
  turnAft(b, 'felt', [0, 0.3, 4.4], [[0.9, 0], [1.0, 0.3], [0.7, 1.2], [0.2, 2.0], [0, 2.1]], { ...DARK });
}
/** What a bomber carries: a mute, for a trumpet a kilometre long. Nose down along -z. */
export function mute(b) {
  turn(b, 'felt', [0, 0, 1.0], [[0, 0], [0.62, 0.04], [0.74, 0.16], [0.7, 0.4], [0.5, 1.1], [0.38, 1.7]], { tint: C.indigoLo, crease: 1 });
  turn(b, 'leather', [0, 0, -0.7], [[0.4, 0], [0.42, 0.08], [0.32, 0.55], [0.26, 0.62], [0, 0.62]], { tint: C.cork, gloss: 1.7 });
  ring(b, 'cloth', [0, 0, 0.5], 0.66, 0.035, { tint: C.rope });
  turnAft(b, 'glowing', [0, 0, 1.0], [[0.16, 0], [0, 0.04]], { tint: C.teal, power: 5, seg: 10 });
  b.torus('cloth', { at: [0, 0, 1.12], rot: [0, 0, Math.PI / 2], R: 0.16, r: 0.03, seg: 10, tubeSeg: 5, tint: C.rope });
}

// ---- borer: comes through the wall, four metres across, and then opens like a flower ------------------------------
export function borer(b) {
  // the collar that seals the hole behind it, stuffed and buttoned
  b.torus('felt', { at: [0, 0, 0.55], rot: [Math.PI / 2, 0, 0], R: 1.96, r: 0.34, seg: segs(b, 40, 22), tubeSeg: segs(b, 12, 7), ...FELT });
  around(b.fine ? 16 : 8, 1.98, (a, x, y) => ball(b, 'enamel', [x, y, 0.24], 0.06, { tint: C.wax, wear: 0, seg: 7, rings: 4 }), 0.1);
  // the barrel behind, quilted
  const pr = [];
  for (let i = 0; i <= 6; i++) pr.push([1.86, i * 0.55 + 0.55], [1.94, i * 0.55 + 0.82]);
  turnAft(b, 'felt', [0, 0, 0], pr, { ...DARK, seg: segs(b, 32, 18), crease: 1.2 });
  // inside
  b.lathe('cloth', { at: [0, 0, 0.1], rot: [Math.PI / 2, 0, 0], profile: [[1.72, 3.9], [1.72, 0]], seg: segs(b, 28, 16), vseg: 99, tint: 0x5a5888 });
  turn(b, 'cloth', [0, 0, 3.9], [[1.72, 0], [0.9, -0.1], [0, 0]], { tint: 0x3a3960, seg: segs(b, 28, 16) });
  for (const z of [0.9, 2.0, 3.1]) ring(b, 'leather', [0, 0, z], 1.7, 0.06, { tint: C.cork, gloss: 1.6, tubeSeg: 5 });
  around(3, 1.45, (a, x, y) => {
    for (const z of [1.45, 2.6]) ball(b, 'glowing', [x, y, z], 0.13, { tint: C.teal, power: 8, seg: 9, rings: 6 });
  });
  b.quad('leather', { p: [[-1.1, -1.3, 3.8], [1.1, -1.3, 3.8], [1.1, -1.3, 0.1], [-1.1, -1.3, 0.1]], tint: 0x6a5238 });
  // a step, because they are considerate
  block(b, 'leather', [0, -1.42, 0.0], [1.7, 0.16, 0.5], { tint: C.cork, gloss: 1.7, bevel: 0.05 });
}
export const BORER = { petals: 6, r: 1.72, deep: 1.25 };
/** One petal: a slice of cork cone with a bone blade let into it. Hinged on its outer edge, which is the origin. */
export function petal(b) {
  const { petals, r, deep } = BORER;
  const h = Math.PI / petals;
  const n = segs(b, 6, 4);
  // cone from the rim (z 0, radius r) to the tip (z -deep, radius 0), spiralling as it goes
  const P = (u, k) => {
    const rr = r * (1 - u);
    const a = -h + (2 * h * k) / n + u * 0.75;
    const bump = 1 + 0.04 * Math.sin(u * 22);
    return [Math.sin(a) * rr * bump, Math.cos(a) * rr * bump - r, -deep * Math.pow(u, 0.82)];
  };
  const m = segs(b, 9, 6);
  for (const inside of [false, true]) {
    const [pos, nor, uv, idx] = [[], [], [], []];
    for (let i = 0; i <= m; i++)
      for (let k = 0; k <= n; k++) {
        const u = Math.min(0.995, i / m);
        const p = P(u, k);
        const [a, c, d, e] = [P(Math.max(0, u - 0.02), k), P(Math.min(0.999, u + 0.02), k), P(u, k - 0.3), P(u, k + 0.3)];
        const [x, y] = [c.map((v, j) => v - a[j]), e.map((v, j) => v - d[j])];
        let q = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
        const l = Math.hypot(...q) || 1;
        const sgn = q[2] < 0 ? 1 : -1; // outward is forward
        q = q.map((v) => (v / l) * sgn * (inside ? -1 : 1));
        pos.push(p[0], p[1], p[2] + (inside ? 0.09 : 0));
        nor.push(...q);
        uv.push(p[0], p[1]);
      }
    for (let i = 0; i < m; i++)
      for (let k = 0; k < n; k++) {
        const q = i * (n + 1) + k;
        const f = [q, q + n + 1, q + n + 2, q, q + n + 2, q + 1];
        if (!inside) f.reverse();
        idx.push(...f);
      }
    b.mesh(inside ? 'cloth' : 'leather', { pos, nor, uv, idx, tint: inside ? C.indigoHi : C.cork, gloss: inside ? 1 : 1.7 });
  }
  // the blade: bone, hooked, sharpened by hand
  const spine = Array.from({ length: 9 }, (_, i) => {
    const p = P((i / 8) * 0.96, n * 0.5);
    return [p[0], p[1], p[2] - 0.07];
  });
  for (let i = 0; i < 8; i++) rod(b, 'enamel', spine[i], spine[i + 1], 0.075 * (1 - i * 0.07),
    { r2: 0.075 * (1 - (i + 1) * 0.07), tint: C.bone, wear: 0.25, seg: 5 });
  for (let i = 1; i < 8; i++) {
    const p = spine[i];
    rod(b, 'enamel', p, [p[0] + 0.12, p[1] + 0.02, p[2] - 0.2 + i * 0.012], 0.055, { r2: 0.01, tint: C.bone, wear: 0.2, seg: 5 });
  }
  ball(b, 'enamel', [0, -0.06, -0.06], 0.1, { tint: C.wax, wear: 0, seg: 9, rings: 5 });
}
export function quietPaint(b, kind) {
  if (kind === 'tender') both((s) => stick(b, 'rest',
    (u, v) => at(WHALE, 3.0 - (s > 0 ? u : 1 - u) * 1.3, (s > 0 ? 0.24 : 0.76) + (s > 0 ? 1 : -1) * v * 0.1, 0.02), { lift: 0.012 }));
  if (kind === 'bomber') both((s) => stick(b, 'rest', (u, v) => [s * 4.7 + (u - 0.5) * 1.1, 1.06 - 0.25 * (u - 0.5) ** 2, 1.4 - v * 1.6],
    { lift: 0.03 }));
}

// The bridge as a building: tiers, flights of steps, splayed pipe ranks, nested arches, coffers and the proscenium.
// Room frame: x across, -z toward the window, y = 0 on the stage. Tiers are rings about a point C on the stage.
import { arcN, arcPts, archNormals, archPath, archRing, archSweep, fan, frameMould, lod, prism, radial, ringSolid, spoke } from './util.js';
import { sign } from '../../kit.js';
import { brassRail, pipe } from './parts.js';
import { drape, windowWall } from './window.js';

const PI = Math.PI;
/** Everything the bridge is laid out from. Metres and radians. */
export const DIM = {
  W: 23, // half width
  back: 26.6,
  cz: -14, // the strike desk stands here; the tiers curve round it
  R: [12, 19, 29], // lips of tier one, tier two and the top
  H: [0, 1.35, 2.7, 4.05],
  top: 17,
  spring: 8,
  ribs: [26.17, 18.7, 11.2, 3.7, -5.1, -13.85],
  arch: -22.6, // front face of the proscenium
  open: { w: 19, s: 7, h: 14.3 },
  glass: -27,
  front: { z: 39.84, r: 65.99 }, // the floor stops on this circle, a stride short of the glass
  // flights of steps: [tier, angle, half angle]
  steps: [
    [1, -0.42, 0.115],
    [1, 0.42, 0.115],
    [2, 0, 0.112],
    [2, -0.8, 0.07],
    [2, 0.8, 0.07],
    [3, 0, 0.092],
    [3, -0.68, 0.05],
    [3, 0.68, 0.05],
  ],
};
const { W, back, cz, R, H, top, spring, arch, open } = DIM;
const CB = back - cz;

/** Distance from C to the side or back wall along angle a. */
export const toWall = (a, w = W) => {
  const s = Math.abs(Math.sin(a));
  const c = Math.cos(a);
  return Math.min(s > 1e-4 ? w / s : 1e9, c > 1e-4 ? CB / c : 1e9);
};
/** Distance from C to the brass edge in front of the glass. */
const toFront = (a, line = null) => {
  const c = Math.cos(a);
  if (c > -1e-4) return 1e9;
  if (line !== null) return (line - cz) / c;
  const F = DIM.front;
  const k = F.z - cz;
  return k * c + Math.sqrt(Math.max(0, k * k * c * c - k * k + F.r * F.r));
};
const round = (b, fn) => b.at({ z: cz }, fn);

// ---- floors ---------------------------------------------------------------------------------------------------
export function floors(b) {
  const wood = { uv: 'polar', turn: PI / 4, seg: 1.15 };
  round(b, () => {
    // the stage: a full rose of parquet about the strike desk, ivory ring, dark border
    fan(b, 'parquet', { r0: 2.7, r1: 8.2, a0: -PI, a1: PI, ...wood, seg: 0.8 });
    fan(b, 'terrazzo', { r0: 8.2, r1: 8.55, a0: -PI, a1: PI, seg: 0.9, tint: 'cream', gloss: 0.8 });
    fan(b, 'parquet', { r0: 8.55, r1: 11.45, a0: -PI / 2, a1: PI / 2, ...wood, seg: 0.9 });
    fan(b, 'burl', { r0: 11.45, r1: R[0], a0: -PI / 2, a1: PI / 2, uv: 'polar', turn: PI / 2, gloss: 0.8 });
    for (const s of [-1, 1]) {
      const a0 = PI / 2;
      const a1 = PI;
      const q = (o) => ({ ...o, a0: s > 0 ? a0 : -a1, a1: s > 0 ? a1 : -a0 });
      const C = [2.316, 2.0, 1.9].map((v) => v * s); // corners of the platforms
      const lim = (w) => (a) => Math.min(w / Math.max(1e-4, Math.abs(Math.sin(a))), toFront(a));
      fan(b, 'parquet', q({ r0: 8.55, r1: 17, ...wood, seg: 0.95, rim: lim(R[0]), cuts: C }));
      // the platforms beside the stage, and the galleries under the pipes
      fan(b, 'parquet', q({
        r0: 8.55, r1: 24, ...wood, y: H[1], seg: 1.1, hub: (a) => R[0] / Math.max(1e-4, Math.abs(Math.sin(a))), rim: lim(R[1]), cuts: C,
      }));
      fan(b, 'parquet', q({
        r0: 8.55, r1: 26, ...wood, y: H[2], seg: 1.2,
        hub: (a) => R[1] / Math.max(1e-4, Math.abs(Math.sin(a))),
        rim: (a) => Math.min(W / Math.max(1e-4, Math.abs(Math.sin(a))), toFront(a, arch)),
      }));
    }
    // forty-one brass rays, one for each world, running in to the desk
    for (let i = 0; i < 41; i++) {
      const a = ((i + 0.5) / 41) * PI * 2;
      radial(b, a, () => b.quad('brass', {
        p: [[2.75, 0.004, 0.011], [8.15, 0.004, 0.024], [8.15, 0.004, -0.024], [2.75, 0.004, -0.011]], seg: 1.6, gloss: 0.8,
      }));
    }
    for (const [r, k] of [[2.72, 0.03], [8.18, 0.03], [8.57, 0.03]]) fan(b, 'brass', {
      r0: r - k, r1: r + k, a0: -PI, a1: PI, y: 0.005, gloss: 0.8, seg: 0.8, rseg: 1,
    });
    // tiers: parquet, a carpet that follows the curve, parquet, brass between
    const tier = (k, c0, c1, r1, rim) => {
      const y = H[k];
      const r0 = R[k - 1];
      const A = PI / 2;
      fan(b, 'parquet', { r0, r1: c0, a0: -A, a1: A, y, ...wood });
      fan(b, 'carpet', { r0: c0, r1: c1, a0: -A, a1: A, y, uv: 'polar', turn: PI / 2, rim });
      fan(b, 'parquet', { r0: c1, r1, a0: -A, a1: A, y, ...wood, rim });
      for (const r of [c0, c1]) fan(b, 'brass', { r0: r - 0.025, r1: r + 0.025, a0: -A, a1: A, y: y + 0.004, gloss: 0.8, seg: 1.4, rseg: 1, rim });
    };
    tier(1, R[0] + 1.75, R[0] + 4.4, R[1]);
    tier(2, R[1] + 1.75, R[1] + 5.4, R[2], (a) => toWall(a));
    const ac = Math.atan2(W, CB);
    const aw = Math.asin(W / R[2]);
    fan(b, 'parquet', { r0: R[2], r1: 47, a0: -aw, a1: aw, y: H[3], ...wood, seg: 1.5, rseg: 1.5, rim: (a) => toWall(a), cuts: [-ac, ac] });
  });
  // aisle runner from the door to the first step
  const x = 1.75;
  const z1 = cz + R[2] + 0.1;
  b.quad('carpet', { p: [[-x, H[3] + 0.007, back], [x, H[3] + 0.007, back], [x, H[3] + 0.007, z1], [-x, H[3] + 0.007, z1]], seg: 1.2 });
  for (const s of [-1, 1]) b.box('brass', { at: [s * x, H[3], (back + z1) / 2], size: [0.05, 0.011, back - z1], bevel: 0.002, skip: 'y-' });

  // what you stand on
  const d = 0.4;
  b.wall({ at: [0, -d, (back + arch) / 2], size: [W * 2, d, back - arch], surf: 'wood' });
  round(b, () => {
    ringSolid(b, { r0: R[0], r1: R[1], a0: -PI / 2, a1: PI / 2, y: -d, h: H[1] + d, o: { surf: 'wood' } });
    ringSolid(b, { r0: R[1], r1: R[2], a0: -PI / 2, a1: PI / 2, y: -d, h: H[2] + d, rim: (a) => toWall(a, W + 0.2), o: { surf: 'wood' } });
    ringSolid(b, { r0: R[2], r1: 47.5, a0: -1.04, a1: 1.04, y: -d, h: H[3] + d, rim: (a) => toWall(a, W + 0.2), step: 3, o: { surf: 'wood' } });
  });
  for (const s of [-1, 1]) {
    b.wall({ at: [(s * (R[0] + R[1])) / 2, -d, (cz + arch) / 2], size: [R[1] - R[0], H[1] + d, cz - arch], surf: 'wood' });
    b.wall({ at: [(s * (R[1] + W)) / 2, -d, (cz + arch) / 2], size: [W - R[1], H[2] + d, cz - arch], surf: 'wood' });
  }
}

/** Strip of floor between the arch and the glass, with its rail. win = result of windowWall, in room coordinates. */
export function promenade(b, win, inset) {
  const P = win.edge(inset).map(([x, z]) => [x, z + DIM.glass]);
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i];
    const [cx, cz_] = P[i + 1];
    const m = (ax + cx) / 2;
    const y = Math.abs(m) > R[0] ? H[1] : 0;
    const dx = cx - ax;
    const dz = cz_ - az;
    const l = Math.hypot(dx, dz);
    const ry = Math.atan2(-dz, dx);
    b.wall({ at: [m + Math.sin(ry) * 2, y - 0.4, (az + cz_) / 2 + Math.cos(ry) * 2], ry, size: [l + 0.2, 0.4, 4], surf: 'wood' });
  }
  // brass edge, kick plate and rail; it steps up with the platforms
  const cut = (x0, x1) => {
    const f = (x) => {
      const k = DIM.front;
      return k.z - Math.sqrt(k.r * k.r - x * x);
    };
    const n = Math.max(2, Math.round((x1 - x0) / 1.9));
    return Array.from({ length: n + 1 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / n;
      return [x, f(x)];
    });
  };
  for (const [x0, x1, y] of [[-19, -R[0] - 0.06, H[1]], [-R[0], R[0], 0], [R[0] + 0.06, 19, H[1]]]) {
    const Q = cut(x0, x1);
    b.sweep('brass', {
      path: Q.map((p) => [p[0], y, p[1] + 0.02]), profile: [[0.12, 0.004], [0.12, 0.05], [0.02, 0.07], [-0.03, 0.07], [-0.03, -0.5]], seg: 3,
    });
    brassRail(b, Q.map((p) => [p[0], p[1] + 0.09]), y, { h: 1.0, mid: [0.35, 0.68], every: 1.9, bend: 0, seg: 4 });
    // nobody climbs over it: beyond is a trench down to the foot of the glass. Looks and shots go through.
    for (let i = 1; i < Q.length; i++) {
      const [ax, az] = Q[i - 1];
      const [bx, bz] = Q[i];
      const l = Math.hypot(bx - ax, bz - az) + 0.1;
      b.wall({ at: [(ax + bx) / 2, y, (az + bz) / 2], ry: Math.atan2(az - bz, bx - ax), size: [l, 9, 0.12], see: true, shot: false, noNav: true });
    }
  }
}

// ---- steps ------------------------------------------------------------------------------------------------------
/** One flight, falling inward from the lip of tier k at angle a. half = half its angle. */
export function flight(b, k, a, half) {
  const r = R[k - 1];
  const y0 = H[k - 1];
  const y1 = H[k];
  const n = 8;
  const run = 0.29;
  const dh = (y1 - y0) / n;
  const a0 = a - half;
  const a1 = a + half;
  const m = 0.34 / r;
  round(b, () => {
    for (let i = 1; i <= n; i++) {
      // step i: riser at r - (i - 1) * run, its tread is the floor for i = 1
      const y = y1 - (i - 1) * dh;
      const rr = r - (i - 1) * run;
      const lay = (A, C, mat, prof, o = {}) => b.sweep(mat, {
        path: arcPts(rr, C, A, arcN(rr, A, C, 1.4), 0), profile: prof, smooth: true, seg: 9, ...o,
      });
      const riser = [[0, y - dh], [0, y - 0.062]];
      lay(a0 + m, a1 - m, 'carpet', riser);
      lay(a0, a0 + m, 'walnut', riser);
      lay(a1 - m, a1, 'walnut', riser);
      b.glow('sweep', {
        path: arcPts(rr, a1, a0, arcN(rr, a0, a1, 1.4)), profile: [[0.001, y - 0.062], [0.001, y - 0.046]], tint: 0xffc47a, power: 1.5, seg: 9,
      });
      lay(a0, a1, 'brass', [
        [0.0, y - 0.046], [0.026, y - 0.044], [0.034, y - 0.03], [0.03, y - 0.006], [0.02, y + 0.003], [-0.035, y + 0.003],
      ], { crease: 0.9, gloss: 0.8 });
      if (i > 1) {
        const t = (A, C, mat) => fan(b, mat, { r0: rr, r1: rr + run, a0: A, a1: C, y, uv: 'polar', turn: PI / 2, seg: 1.4, rseg: 1 });
        t(a0 + m, a1 - m, 'carpet');
        t(a0, a0 + m, 'walnut');
        t(a1 - m, a1, 'walnut');
      }
    }
    const rf = r - (n - 1) * run;
    // solid cheeks with a sloping brass cap, ending in a lamp
    for (const s of [-1, 1]) {
      const ac = s < 0 ? a0 : a1;
      const lo = rf - 0.42;
      const hi = r + 0.08;
      const cap = 0.62;
      radial(b, ac, () => {
        const shape = [[lo, y0], [hi, y0], [hi, y1 + cap], [r - 0.05, y1 + cap], [rf - 0.12, y0 + cap + dh * 0.6], [lo, y0 + cap + dh * 0.6]];
        // +z here points to smaller angles, so the outside of the stair is on the -s side
        const zc = -s * 0.075;
        const e = y0 + cap + dh * 0.6;
        b.extrude('burl', { at: [0, 0, zc], center: true, shape, d: 0.15, bevel: 0.012 });
        const top_ = [[hi - 0.02, y1 + cap + 0.03, zc], [r - 0.05, y1 + cap + 0.03, zc], [rf - 0.12, e + 0.03, zc], [lo + 0.04, e + 0.03, zc]];
        b.tube('brass', { path: top_, r: 0.034, radial: 7, bend: 0.1, caps: true });
        b.wall({ at: [(lo + hi) / 2, y0, zc], size: [hi - lo, (y1 - y0) / 2 + cap, 0.16], noNav: true });
        b.wall({ at: [(rf + hi) / 2 + 0.5, y0, zc], size: [hi - rf - 0.9, y1 - y0 + cap, 0.16], noNav: true });
        newel(b, lo - 0.02, y0, zc, cap + dh * 0.6);
      });
    }
    // the ramp people actually walk on
    const w = 2 * Math.sin(half) * (r - 0.3);
    const L = n * run;
    const A = Math.atan2(y1 - y0, L);
    spoke(b, a, r - L, () => {
      b.at({ ry: PI }, () => {
        // it runs on a hand's width under both floors, so that there is no crack at the lip for a foot or the nav grid to find
        b.wall({
          at: [0, (y1 - y0) / 2 - 0.1 * Math.cos(A) - 0.02, -L / 2], rot: [A, 0, 0], size: [w, 0.1, Math.hypot(L, y1 - y0) + 0.3], surf: 'cloth',
        });
        b.wall({ at: [0, 0, -L * 0.64], size: [w, (y1 - y0) * 0.27, L * 0.66], noNav: true });
      });
    }, y0);
  });
}
/** Stub column with a milk-glass lamp at the foot of a stair. */
function newel(b, x, y, z, h) {
  b.at({ x, y, z }, () => {
    b.box('walnut', { size: [0.24, h + 0.06, 0.24], bevel: 0.02, skip: 'y-' });
    b.box('brass', { at: [0, h + 0.06, 0], size: [0.29, 0.03, 0.29], bevel: lod(b, 0.01, 0), skip: 'y-' });
    b.lathe('brass', { at: [0, h + 0.09, 0], profile: [[0.07, 0], [0.05, 0.03], [0.03, 0.05], [0.055, 0.1], [0.075, 0.12]], seg: 10 });
    b.glow('sphere', { at: [0, h + 0.18, 0], r: 0.115, tint: 0xffe2b8, power: 2.6, seg: lod(b, 12, 8), rings: lod(b, 7, 5) });
    b.light({ at: [0, h + 0.36, 0], color: 0xffd8a4, power: 1.7, range: 5, size: 0.14, clear: 0.42 });
    b.wall({ size: [0.24, h + 0.3, 0.24], noNav: true });
  });
}

// ---- tier fronts ---------------------------------------------------------------------------------------------------
/** The panelled drop below a lip, seen from the stage, with footlights. a0..a1 plus the straight runs to the arch. */
export function tierFront(b, k, o = {}) {
  const r = R[k - 1];
  const y0 = H[k - 1];
  const y1 = H[k];
  const A = PI / 2;
  round(b, () => {
    const n = arcN(r, -A, A, 1.3);
    const P = arcPts(r, A, -A, n);
    const zf = (o.to ?? arch) - cz;
    P.unshift([r, 0, zf]);
    P.push([-r, 0, zf]);
    const go = (mat, prof, q = {}) => b.sweep(mat, { path: P, profile: prof, smooth: true, seg: 1.5, ...q });
    go('iron', [[0.05, y0], [0.05, y0 + 0.1], [0.03, y0 + 0.12]], { tint: 'ink' });
    go('brass', [[0.03, y0 + 0.12], [0.045, y0 + 0.13], [0.045, y0 + 0.16], [0.02, y0 + 0.175], [0.0, y0 + 0.175]], { crease: 1 });
    go('enamel', [[0, y0 + 0.175], [0, y1 - 0.24]], { tint: 0xe9dcc0, gloss: 1.2, seg: 1.1 });
    go('walnut', [
      [0, y1 - 0.24], [0.03, y1 - 0.23], [0.045, y1 - 0.2], [0.045, y1 - 0.15], [0.09, y1 - 0.11], [0.1, y1 - 0.07], [0.1, y1 - 0.02], [0.08, y1],
    ], { crease: 0.5 });
    go('brass', [[0.045, y1 - 0.2], [0.055, y1 - 0.195], [0.055, y1 - 0.16], [0.045, y1 - 0.155]]);
    // gilt like a theatre balcony: three reeds between panels, the mark in the middle of each
    const m = Math.round((2 * A * r) / 1.5);
    const lim = (a) => Math.abs(Math.sin(a)) * r < W - 0.1; // nothing behind the side walls
    for (let i = 0; i <= m; i++) {
      const a = -A + (2 * A * i) / m;
      if (lim(a))
        spoke(b, a, r, () => b.at({ ry: PI }, () => {
          for (const q of [-0.045, 0, 0.045]) b.box('brass', {
            at: [q, y0 + 0.19, 0.004], size: [0.022, y1 - y0 - 0.45, 0.02], bevel: 0.006, skip: 'z- y- y+',
          });
        }));
      if (i < m && lim(a + A / m))
        spoke(b, a + A / m, r * Math.cos(A / m) + 0.006, () => b.at({ ry: PI }, () => {
          const w = r * Math.sin(A / m) - 0.17;
          frameMould(b, 'brass', {
            x0: -w, x1: w, y0: y0 + 0.27, y1: y1 - 0.33, profile: [[0, 0], [0.003, 0.012], [0.013, 0.012], [0.017, 0]], gloss: 0.9,
          });
          sign(b, '', { style: 'balcony', at: [0, (y0 + y1) / 2 - 0.27, -0.001], w: 0.98, h: 0.46, px: 190, gloss: 0.7 });
        }));
    }
  });
}

// ---- proscenium, window, curtains -----------------------------------------------------------------------------------
export function proscenium(b, o = {}) {
  const n = lod(b, 44, 28);
  const foot = -0.02;
  const inner = archPath({ ...open, foot, n, square: 2.4 });
  const outer = archPath({ w: W + 0.3, s: spring, h: top + 0.3, foot, n, square: 2.5 });
  b.at({ z: arch }, () => {
    archRing(b, 'enamel', inner, outer, { parts: 4, tint: 0xe6d8bb, gloss: 1.2 });
    const N = archNormals(inner);
    // a fat brass bolection, a dark cavetto, a thin brass line, then the reveal
    archSweep(b, 'brass', {
      path: inner, normals: N, crease: 1, profile: [[0.09, -0.02], [0.13, 0.06], [0.08, 0.17], [-0.05, 0.22], [-0.17, 0.15], [-0.2, 0.0]],
      gloss: 0.8,
    });
    archSweep(b, 'walnut', { path: inner, normals: N, profile: [[-0.2, 0.09], [-0.42, 0.05], [-0.5, 0]], gloss: 0.9 });
    archSweep(b, 'brass', { path: inner, normals: N, crease: 1.2, profile: [[-0.6, 0], [-0.63, 0.035], [-0.69, 0.035], [-0.72, 0]], gloss: 0.8 });
    archSweep(b, 'burl', { path: inner, normals: N, profile: [[0.09, -0.02], [0.02, -0.85]], flip: true });
    archRing(b, 'enamel', inner, outer, { z: -0.85, back: true, tint: 'ink', parts: 1 });
    // a green band for the motto, between brass lines
    const at = (k) => inner.map((p, i) => [p[0] + (outer[i][0] - p[0]) * k, p[1] + (outer[i][1] - p[1]) * k]);
    archRing(b, 'enamel', at(0.36), at(0.84), { z: 0.016, tint: 'deepgreen', gloss: 0.8, parts: 1 });
    for (const k of [0.36, 0.84]) {
      const mid = at(k);
      archSweep(b, 'brass', {
        path: mid, normals: archNormals(mid), crease: 1.2, profile: [[0.045, 0], [0.03, 0.04], [-0.03, 0.04], [-0.045, 0]], gloss: 0.8,
      });
    }
    // border lights along the top, thrown down the face of the arch
    const rim = at(0.985);
    archSweep(b, 'brass', { path: rim, normals: archNormals(rim), profile: [[0.0, 0.62], [0.16, 0.62], [0.2, 0.58], [0.2, 0.4]], gloss: 0.9 });
    archSweep(b, 'glow', {
      path: rim, normals: archNormals(rim), profile: [[0.17, 0.58], [0.17, 0.4]], flip: true, gloss: 3 / 8, tint: 0xffd29a, ex: [0, 0, 0, 0],
    });
    const m = 9;
    for (let i = 1; i < m - 1; i++) {
      const p = rim[Math.round(((i + 0.06) / m) * n)];
      const q = rim[Math.round(((i + 0.94) / m) * n)];
      const N1 = archNormals(rim)[Math.round(((i + 0.5) / m) * n)];
      b.light({
        type: 'tube', at: [p[0] + N1[0] * 0.3, p[1] + N1[1] * 0.3, 0.6], to: [q[0] + N1[0] * 0.3, q[1] + N1[1] * 0.3, 0.6], color: 0xffd2a0,
        power: 7, range: 9, size: 0.12, clear: 0.55,
      });
    }
  });
  if (o.motto !== '') b.at(
    { z: arch }, () => inscription(b, o.motto || 'FORTY-ONE WORLDS  ONE NOTE', { w: 21.4, s: 7.6, h: 15.92, size: 1.0, z: 0.02 })
  );
  // colliders: two piers and a stepped lintel
  for (const s of [-1, 1]) b.wall({ at: [s * (open.w + (W + 0.6 - open.w) / 2), -0.4, arch - 0.42], size: [W + 0.6 - open.w, top + 1, 0.85] });
  for (let i = 0; i < inner.length - 1; i++) {
    const p = inner[i];
    const q = inner[i + 1];
    const y = Math.max(p[1], q[1]);
    if (y < 3.5 || Math.abs(p[0] - q[0]) < 0.05) continue;
    b.wall({ at: [(p[0] + q[0]) / 2, y, arch - 0.42], size: [Math.abs(p[0] - q[0]) + 0.02, top + 0.6 - y, 0.85], noNav: true });
  }
  const win = windowWall(b, {
    at: [0, 0, DIM.glass],
    w: 39.6,
    sag: 3,
    lean: 1.7,
    y0: -1.7,
    y1: 15.4,
    facets: 11,
    rows: [0.95, 8.9, 12.2],
    light: o.light,
  });
  // soffit over the glass, and the dark trough below the floor's edge
  b.quad('burl', { p: [[-20, 15.2, -29.2], [20, 15.2, -29.2], [20, 15.2, arch - 0.85], [-20, 15.2, arch - 0.85]], seg: 2.5 });
  b.wall({ at: [0, 15.2, -26.3], size: [42, 0.4, 6.5], noNav: true });
  // the house curtain, tied back
  if (o.curtains !== false)
    for (const s of [-1, 1])
      drape(b, {
        at: [s * 17.5, H[1], arch - 0.44], w: 3.0, h: 12.2, folds: 11, depth: 0.14, tie: { y: 3.1, w: 0.95, x: s * 0.95 }, rows: lod(b, 16, 10),
        tint: 0x7a201c,
      });
  return win;
}

// ---- ceiling --------------------------------------------------------------------------------------------------------
export function ceiling(b, o = {}) {
  const Z = [...DIM.ribs, arch];
  const nu = 19;
  const cof = archPath({ w: W, s: spring, h: top, n: nu });
  const cn = archNormals(cof);
  const rib = archPath({ w: W, s: spring, h: top, n: lod(b, 40, 26) });
  const rn = archNormals(rib);
  for (let k = 0; k < Z.length - 1; k++) {
    const z1 = Z[k] - 0.42;
    const z0 = Z[k + 1] + (k < Z.length - 2 ? 0.42 : 0);
    coffers(b, cof, cn, z0, z1, 3, 1);
  }
  Z.slice(0, -1).forEach((z, k) => ribArch(b, z, rib, rn, k));
  // keep light and shots in
  for (let i = 0; i < rib.length - 1; i += 2) {
    const p = rib[i];
    const q = rib[Math.min(rib.length - 1, i + 2)];
    const e = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const nx = rn[Math.min(rib.length - 1, i + 1)];
    b.wall({
      at: [(p[0] + q[0]) / 2 - nx[0] * 0.62, (p[1] + q[1]) / 2 - nx[1] * 0.62 - 0, (back + arch) / 2], rot: [0, 0, e],
      size: [l + 0.3, 0.3, back - arch], noNav: true,
    });
  }
}
/** Recessed panels between two ribs. P: arch points, one panel between each pair. */
function coffers(b, P, N, z0, z1, rows, skip) {
  const D = 0.42;
  const rim = 0.21;
  const dz = (z1 - z0) / rows;
  for (let i = 0; i < P.length - 1; i++) {
    const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
    const f = rim / L;
    const S = (u, z, d) => {
      const nx = N[i][0] + (N[i + 1][0] - N[i][0]) * u;
      const ny = N[i][1] + (N[i + 1][1] - N[i][1]) * u;
      return [P[i][0] + (P[i + 1][0] - P[i][0]) * u - nx * d, P[i][1] + (P[i + 1][1] - P[i][1]) * u - ny * d, z];
    };
    if (i < skip || i >= P.length - 1 - skip) {
      b.quad('burl', { p: [S(0, z0, 0), S(0, z1, 0), S(1, z1, 0), S(1, z0, 0)], seg: 1.6 });
      continue;
    }
    for (let j = 0; j < rows; j++) {
      const a = z0 + dz * j;
      const c = a + dz;
      const A = [S(0, a, 0), S(0, c, 0), S(1, c, 0), S(1, a, 0)];
      const B = [S(f, a + rim, 0), S(f, c - rim, 0), S(1 - f, c - rim, 0), S(1 - f, a + rim, 0)];
      const k = rim * 1.35;
      const g = k / L;
      const E = [S(g, a + k, D), S(g, c - k, D), S(1 - g, c - k, D), S(1 - g, a + k, D)];
      for (let q = 0; q < 4; q++) {
        const p = (q + 1) % 4;
        b.quad('walnut', { p: [A[q], A[p], B[p], B[q]], nu: 1, nv: 1 });
        b.quad('burl', { p: [B[q], B[p], E[p], E[q]], nu: 1, nv: 1 });
      }
      if (b.paint?.vault) b.quad('enamel', { p: E, nu: 1, nv: 1, tint: b.paint.vault, gloss: 0.8 });
      else b.quad('brass', { p: E, nu: 1, nv: 1, tint: 0xf2dcb4, gloss: 1.9 });
      stud(b, S(0.5, (a + c) / 2, D), S(0.5, (a + c) / 2, D - 0.09), 0.13);
    }
  }
}
/** Four-sided brass stud from its centre on the panel toward a tip. */
function stud(b, c, t, r) {
  const n = [t[0] - c[0], t[1] - c[1]];
  const l = Math.hypot(...n);
  const ux = -n[1] / l;
  const uy = n[0] / l;
  const q = [[c[0] + ux * r, c[1] + uy * r, c[2]], [c[0], c[1], c[2] + r], [c[0] - ux * r, c[1] - uy * r, c[2]], [c[0], c[1], c[2] - r]];
  const pos = [];
  const nor = [];
  const idx = [];
  for (let i = 0; i < 4; i++) {
    const p = q[i];
    const e = q[(i + 1) % 4];
    const u = [e[0] - p[0], e[1] - p[1], e[2] - p[2]];
    const v = [t[0] - p[0], t[1] - p[1], t[2] - p[2]];
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const s = pos.length / 3;
    const out = m[0] * n[0] + m[1] * n[1] > 0;
    const k = (out ? 1 : -1) / (Math.hypot(...m) || 1);
    pos.push(...p, ...e, ...t);
    for (let w = 0; w < 3; w++) nor.push(m[0] * k, m[1] * k, m[2] * k);
    idx.push(...(out ? [s, s + 1, s + 2] : [s, s + 2, s + 1]));
  }
  b.mesh('brass', { pos, nor, idx, gloss: 0.8 });
}
/** One of the great ribs, with a lamp trough hidden on its window side. */
function ribArch(b, z, P, N, k) {
  b.at({ z }, () => {
    const w = (mat, profile, o = {}) => archSweep(b, mat, { path: P, normals: N, profile, ...o });
    w('burl', [[0, -0.42], [0.5, -0.42], [0.56, -0.36], [0.56, 0.36], [0.5, 0.42], [0, 0.42]]);
    w('brass', [[0.565, -0.09], [0.585, -0.07], [0.585, 0.07], [0.565, 0.09]], { crease: 1.2 });
    w('brass', [[0.3, 0.422], [0.285, 0.45], [0.215, 0.45], [0.2, 0.422]], { crease: 1.2 });
    if (z < arch + 1) return;
    w('walnut', [[0.08, -0.9], [0.27, -0.9], [0.3, -0.86], [0.3, -0.42]]);
    w('glow', [[0.24, -0.5], [0.24, -0.82]], { gloss: 3.4 / 8, tint: 0xffc68a, ex: [0, 0, 0, 0] });
    // the light it throws, broken into straight lengths
    const m = 7;
    for (let i = 0; i < m; i++) {
      const at = (t) => {
        const f = t * (P.length - 1);
        const j = Math.min(P.length - 2, Math.floor(f));
        const g = f - j;
        return [P[j][0] + (P[j + 1][0] - P[j][0]) * g + N[j][0] * 0.12, P[j][1] + (P[j + 1][1] - P[j][1]) * g + N[j][1] * 0.12, -0.78];
      };
      b.light({ type: 'tube', at: at((i + 0.08) / m), to: at((i + 0.92) / m), color: 0xffcb92, power: 5, range: 8, size: 0.1, clear: 0.5 });
    }
  });
}

/**
 * Gilt capitals following an arch, one decal each, so the same letter is only painted once. o: w, s, h (as archPath), z, size, gap
 */
export function inscription(b, text, o) {
  const P = archPath({ w: o.w, s: o.s, h: o.h, n: 200, square: o.square || 2.45 });
  const N = archNormals(P);
  const step = P.length_ / 200;
  const size = o.size || 0.8;
  const wide = (c) => (c === ' ' ? 0.42 : c === 'I' || c === '-' ? 0.42 : c === 'M' || c === 'W' ? 0.98 : 'EFLST'.includes(c) ? 0.62 : 0.8);
  const gap = o.gap ?? 0.12;
  const total = [...text].reduce((t, c) => t + (wide(c) + gap) * size, 0);
  // the path runs from the right springing to the left, so reading order runs backwards along it
  let s = P.length_ / 2 + total / 2;
  for (const c of text) {
    const w = wide(c) * size;
    s -= (w + gap * size) / 2;
    if (c !== ' ') {
      const i = Math.max(0, Math.min(199, Math.floor(s / step)));
      const f = s / step - i;
      const x = P[i][0] + (P[i + 1][0] - P[i][0]) * f;
      const y = P[i][1] + (P[i + 1][1] - P[i][1]) * f;
      b.at({ x, y, z: o.z || 0, rz: Math.atan2(N[i][0], -N[i][1]) }, () => sign(b, c, {
        style: 'gilt', at: [0, -size / 2, 0], w, h: size, px: 130, gloss: 0.6,
      }));
    }
    s -= (w + gap * size) / 2;
  }
}
/** Height of the coffered ceiling over a given x. */
export const roofAt = (x) => spring + (top - spring) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / W), 2.5)), 0.4);

// ---- side walls and pipe ranks --------------------------------------------------------------------------------------
/** Pipes of one bay: a shelf that leans out toward the window, and a rank that climbs with it. */
export function pipeBay(b, s, zb, zf, y, o = {}) {
  const d0 = 1.15; // how far the shelf stands out at the back end, and at the window end
  const d1 = 2.4;
  const z1 = zb - 0.44;
  const z0 = zf + 0.44;
  const xb = s * (W - d0);
  const xf = s * (W - d1);
  const h = 0.36;
  const path = s > 0 ? [[xf, y, z0], [xb, y, z1]] : [[xb, y, z1], [xf, y, z0]];
  b.sweep('walnut', {
    path, profile: [[0, 0], [0.05, 0], [0.05, 0.05], [0.11, 0.1], [0.15, 0.17], [0.15, 0.24], [0.2, 0.28], [0.2, h], [-0.25, h]], crease: 0.5,
    seg: 2.2,
  });
  b.sweep('brass', { path, profile: [[0.15, 0.17], [0.165, 0.18], [0.165, 0.23], [0.15, 0.24]], crease: 1, seg: 4 });
  const wx = s * W;
  const under = [[wx, y, z0], [xf, y, z0], [xb, y, z1], [wx, y, z1]];
  const q = (mat, p, o_) => b.quad(mat, { p: s > 0 ? [...p].reverse() : p, ...o_ });
  q('burl', under, { seg: 1.5 });
  const over = [[wx, y + h, z0], [wx, y + h, z1], [xb, y + h, z1], [xf, y + h, z0]];
  q('walnut', over, { seg: 1.5 });
  // end caps, toward the window and toward the door
  q('walnut', [[wx, y, z0], [wx, y + h, z0], [xf, y + h, z0], [xf, y, z0]], { nu: 1, nv: 1 });
  q('walnut', [[xb, y, z1], [xb, y + h, z1], [wx, y + h, z1], [wx, y, z1]], { nu: 1, nv: 1 });
  b.at({ x: (wx + (xb + xf) / 2) / 2, y, z: (z0 + z1) / 2 }, () => b.wall({
    at: [0, 0, 0], size: [W - Math.abs(xb + xf) / 2, h, z1 - z0], noNav: true,
  }));
  // hidden uplight just inside the lip
  const L = Math.hypot(xf - xb, z1 - z0);
  const in_ = s * 0.12;
  b.glow('sweep', { path: path.map((p) => [p[0], p[1] + h + 0.004, p[2]]), profile: [[-0.03, 0], [-0.1, 0]], tint: 0xffc07c, power: 2.2, seg: 9 });
  b.light({
    type: 'tube', at: [xb + in_, y + h + 0.16, z1 - 0.3], to: [xf + in_, y + h + 0.16, z0 + 0.3], color: 0xffb873, power: o.power ?? 6, range: 8,
    size: 0.12, clear: 0.35,
  });
  // the rank itself, facing out from the shelf
  const n = o.n || 14;
  const ry = Math.atan2(-s * (z1 - z0), 0) + s * Math.atan2(d1 - d0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const g = 0.12 + t * 0.88;
    const r = (L / n) * (0.36 + 0.11 * t);
    const x = xb + (xf - xb) * t + s * (0.32 + r * 0.6);
    const z = z1 + (z0 - z1) * t;
    const cap = roofAt(Math.abs(x) + r) - 0.55 - (y + h);
    // tops hang in a swag between the ribs, climbing toward the window
    const sag = 0.7 + 0.3 * Math.pow(Math.abs(2 * t - 1), 1.35);
    const H_ = cap * sag * (0.86 + 0.14 * t);
    pipe(b, {
      at: [x, y + h, z], ry, r, h: H_, foot: 0.62 + 0.6 * g * (1 - 0.5 * (1 - sag)), mat: i % 2 ? 'enamel' : 'brass', tint: 'cream',
      seg: lod(b, 8, 5),
    });
  }
}

/** The biggest pipes, standing on the gallery floor beside the arch. */
export function giants(b, s) {
  const list = [[19.75, 0.42, 7.9], [20.72, 0.46, 8.3], [21.7, 0.44, 7.0], [22.5, 0.34, 5.6]];
  list.forEach(([x, r, h], i) => {
    pipe(b, {
      at: [s * x, H[2], arch + 0.62 + (i % 2) * 0.12], r, h, foot: 1.9 - i * 0.12, mat: i % 2 ? 'enamel' : 'brass', tint: 'cream',
      seg: lod(b, 14, 9), vseg: 1.2,
    });
    b.lathe('walnut', { at: [s * x, H[2], arch + 0.62 + (i % 2) * 0.12], profile: [[r * 0.75, 0], [r * 0.75, 0.12], [r * 0.4, 0.2]], seg: 12 });
  });
  b.wall({ at: [s * 21.1, H[2], arch + 0.6], size: [3.9, 6, 1.0] });
  b.light({
    type: 'tube', at: [s * 19.5, H[2] + 0.35, arch + 1.7], to: [s * 22.6, H[2] + 0.35, arch + 1.7], color: 0xffb873, power: 7, range: 9,
    size: 0.12, clear: 0.4,
  });
}

/** Fluted pilaster on a wall frame: x centre, y0..y1, w wide. */
export function pilaster(b, x, y0, y1, w, o = {}) {
  const d = o.d || 0.13;
  const n = b.detail ? (o.flutes ?? 5) : Math.min(o.flutes ?? 5, 4);
  const m = w * 0.13;
  const pts = [[x - w / 2, 0], [x - w / 2, d], [x - w / 2 + m, d]];
  const fw = (w - m * 2) / Math.max(1, n);
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + m + fw * i;
    const k = fw * 0.16;
    pts.push([a + k, d], [a + fw * 0.34, d - fw * 0.26], [a + fw * 0.66, d - fw * 0.26], [a + fw - k, d]);
  }
  pts.push([x + w / 2 - m, d], [x + w / 2, d], [x + w / 2, 0]);
  const bh = o.base ?? 0.32;
  const ch = o.cap ?? 0.3;
  const mat = o.mat || 'walnut';
  prism(b, mat, pts, y0 + bh, y1 - ch, { crease: 0.75, tint: o.tint, gloss: o.gloss, seg: o.seg || lod(b, 1.3, 1.9) });
  b.box(mat, { at: [x, y0, d / 2 + 0.02], size: [w + 0.08, bh, d + 0.06], bevel: 0.02, skip: 'z- y-', tint: o.tint });
  b.box('brass', { at: [x, y0 + bh, d / 2 + 0.01], size: [w + 0.05, 0.045, d + 0.04], bevel: 0.014, skip: 'z-' });
  // capital: a little rank of five brass pipe-ends under an abacus
  b.box('brass', { at: [x, y1 - ch, d / 2 + 0.01], size: [w + 0.05, 0.04, d + 0.04], bevel: 0.014, skip: 'z-' });
  const c = lod(b, 5, 3);
  for (let i = 0; i < c; i++) {
    const u = (i - (c - 1) / 2) / ((c - 1) / 2);
    const r = (w / c) * 0.5;
    b.lathe('brass', {
      at: [x + (u * (w - r * 2)) / 2, y1 - ch + 0.04, d + 0.005], arc: [-1.6, 1.6],
      profile: [[r * 0.8, 0], [r, (ch - 0.12) * 0.5], [r * 0.95, ch - 0.12]], seg: 5,
    });
  }
  b.box(mat, { at: [x, y1 - 0.09, d / 2 + 0.03], size: [w + 0.14, 0.09, d + 0.1], bevel: 0.02, skip: 'z-', tint: o.tint });
}

/** Panelled lower wall in a wall frame, from x0 to x1. o: y0, y1, field (what goes in the middle), n panels */
export function panelling(b, x0, x1, o) {
  const { y0, y1 } = o;
  const dado = y0 + (o.dado ?? 0.92);
  const L = x1 - x0;
  const n = o.n || Math.max(1, Math.round(L / 1.9));
  b.quad('walnut', { p: [[x0, y0, 0], [x1, y0, 0], [x1, dado, 0], [x0, dado, 0]], seg: 1.2 });
  // b.paint.field: hung with cloth of that colour instead of wood (buildBridge's `paint`)
  const field = b.paint?.field;
  b.quad(field ? 'cloth' : 'burl', { p: [[x0, dado, 0], [x1, dado, 0], [x1, y1, 0], [x0, y1, 0]], seg: 1.1, ...(field && { tint: field }) });
  const run = (mat, y, prof, q) => b.sweep(mat, { path: [[x0, y, 0], [x1, y, 0]], profile: prof, seg: 3, ...q });
  run('walnut', y0, [[0.045, 0], [0.045, 0.17], [0.02, 0.21], [0, 0.21]]);
  run('brass', y0, [[0.047, 0.02], [0.054, 0.03], [0.054, 0.09], [0.047, 0.1]]);
  run('walnut', dado - 0.05, [[0, 0], [0.05, 0.015], [0.065, 0.05], [0.05, 0.085], [0, 0.1]], { crease: 1 });
  run('brass', dado + 0.05, [[0, 0], [0.018, 0.004], [0.018, 0.02], [0, 0.026]], { crease: 1.2 });
  for (let i = 0; i < n; i++) {
    const a = x0 + (L * i) / n + 0.12;
    const c = x0 + (L * (i + 1)) / n - 0.12;
    frameMould(b, 'walnut', { x0: a, x1: c, y0: y0 + 0.3, y1: dado - 0.13 });
    if (!o.skip?.(i)) {
      frameMould(b, 'brass', { x0: a, x1: c, y0: dado + 0.17, y1: y1 - 0.14, profile: [[0, 0], [0.004, 0.014], [0.018, 0.016], [0.026, 0.004]] });
      frameMould(b, 'walnut', { x0: a + 0.045, x1: c - 0.045, y0: dado + 0.215, y1: y1 - 0.185 });
    }
  }
}

// Shapes and small conveniences shared by the front-of-house decks.
//
// Angles on curved rooms run from +z toward +x. A "spoke" frame stands at radius r with +z pointing outward.
import * as THREE from 'three';
import { ModelBuilder } from '../../builder.js';
import { sign } from '../../kit.js';
import { TAU } from '../../../core/util.js';

export { TAU };
export const isModel = (b) => b instanceof ModelBuilder;
/** Pick a count by quality tier. */
export const lod = (b, hi, lo) => {
  if (!b.coarse) return b.detail ? hi : lo;
  return Number.isInteger(lo) && lo > 6 ? Math.max(5, Math.round(lo * 0.7)) : lo;
};
/** Everything built inside fn is only ever seen from across a counter: rounder things get fewer sides. */
export function coarse(b, fn) {
  const was = b.coarse;
  b.coarse = true;
  try {
    return fn();
  } finally {
    b.coarse = was;
  }
}

// Moving models only know the plain materials, so parts that can be either swap the fancy ones here.
const PLAIN = {
  burl: 'walnut',
  parquet: 'walnut',
  tufted: 'leather',
  carpet: 'cloth',
  terrazzo: 'enamel',
  panel: 'enamel',
  tile: 'enamel',
  lino: 'rubber',
  tread: 'steel',
  gilt: 'brass',
};
export const mt = (b, m) => (isModel(b) && PLAIN[m]) || m;

const FINE = 0.0081;
/** Inside fn every piece of brass is the kind that gets polished each morning. Models are left alone. */
export function polished(b, fn) {
  if (isModel(b) || Object.hasOwn(b, 'bucket')) return fn(b);
  const plain = b.bucket;
  b.bucket = (m) => plain.call(b, m === 'brass' ? 'gilt' : m);
  // on the low tier a rounded edge under 8 mm is a pixel at best, and three quarters of the triangles in the box
  if (!b.detail) {
    const box = b.box;
    b.box = (m, o) => box.call(b, m, (o.bevel ?? Math.min(0.012, Math.min(...o.size) * 0.18)) <= FINE ? { ...o, bevel: 0 } : o);
  }
  try {
    return fn(b);
  } finally {
    delete b.bucket;
    if (Object.hasOwn(b, 'box')) delete b.box;
  }
}
/** Run fn in a prop's own frame: o.at, o.ry. */
export const prop = (b, o, fn) => b.at({ x: o.at?.[0] || 0, y: o.at?.[1] || 0, z: o.at?.[2] || 0, ry: o.ry || 0 }, fn);

/** Lamp surface that works in rooms and in moving models. */
export function shine(b, shape, o) {
  if (isModel(b)) return b[shape]('glowing', { bevel: 0, ...o, power: o.power ?? 4 });
  return b.glow(shape, o);
}
/** Painted label; moving models have no sign atlas, so they go without. */
export function label(b, text, o) {
  if (!isModel(b)) sign(b, text, { style: 'small', ...o });
}

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
/**
 * Where something ended up in the world, so a level can animate it, aim at it or hang a prompt on it.
 * { x, y, z, ry, q:[x,y,z,w], n:[facing], up:[...], ...extra }. Give q to a moving part and it sits exactly here.
 */
export function frameOf(b, p = [0, 0, 0], extra = {}) {
  const w = b.world(...p);
  b.frame.decompose(_p, _q, _s);
  return { x: w[0], y: w[1], z: w[2], ry: b.yaw(), q: _q.toArray(), n: b.worldDir(0, 0, 1), up: b.worldDir(0, 1, 0), ...extra };
}
/** b.at() that hands back what fn returned (b.at itself returns the builder). */
export function inside(b, t, fn) {
  let F;
  b.at(t, () => (F = fn(b)));
  return F;
}
/** The frame of a place turned or tilted: t as for b.at. */
export const frameAt = (b, t, extra) => inside(b, t, () => frameOf(b, [0, 0, 0], extra));

// ---- free surfaces ---------------------------------------------------------------------------------
/**
 * Grid of nu x nv faces from fn(u, v) -> [x, y, z], smooth normals. The front is the side du x dv points to.
 * o: wrapU (u = 1 joins u = 0), flip, both (draw the back as well), us/vs texture size in metres.
 */
export function surface(b, mat, nu, nv, fn, o = {}) {
  const W = nu + 1;
  const P = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(fn(i / nu, j / nv));
  const at = (i, j) => {
    if (o.wrapU) i = (i + nu) % nu;
    return P[Math.max(0, Math.min(nv, j)) * W + Math.max(0, Math.min(nu, i))];
  };
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  let us = o.us;
  let vs = o.vs;
  if (!us || !vs) {
    const mj = nv >> 1;
    const mi = nu >> 1;
    let a = 0;
    let c = 0;
    for (let i = 0; i < nu; i++) a += dist(at(i, mj), P[mj * W + i + 1]);
    for (let j = 0; j < nv; j++) c += dist(at(mi, j), at(mi, j + 1));
    us ||= a;
    vs ||= c;
  }
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = P[j * W + i];
      const l = at(i - 1, j);
      const r = at(i + 1, j);
      const d = at(i, j - 1);
      const t = at(i, j + 1);
      const du = [r[0] - l[0], r[1] - l[1], r[2] - l[2]];
      const dv = [t[0] - d[0], t[1] - d[1], t[2] - d[2]];
      const n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
      const k = (o.flip ? -1 : 1) / (Math.hypot(...n) || 1);
      pos.push(...p);
      nor.push(n[0] * k, n[1] * k, n[2] * k);
      uv.push((i / nu) * us, (j / nv) * vs);
    }
  const base = pos.length / 3;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * W + i;
      const c = a + W;
      if (o.flip) idx.push(a, c + 1, a + 1, a, c, c + 1);
      else idx.push(a, a + 1, c + 1, a, c + 1, c);
    }
  if (o.both) {
    for (let i = 0; i < base; i++) {
      pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      nor.push(-nor[i * 3], -nor[i * 3 + 1], -nor[i * 3 + 2]);
      uv.push(uv[i * 2], uv[i * 2 + 1]);
    }
    for (let i = 0, n = idx.length; i < n; i += 3) idx.push(base + idx[i], base + idx[i + 2], base + idx[i + 1]);
  }
  return b.mesh(mat, { ...o, pos, nor, uv, idx });
}
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

/** Padded thing: a box puffed up like a cushion. size [w, h, d], stands on its base. Four rounded sides and a top. */
export function cushion(b, mat, o) {
  const [w, h, d] = o.size;
  const n = o.n || lod(b, 6, 4);
  const k = o.puff ?? 0.35;
  // superellipse footprint, crowned top
  prop(b, o, () => {
    const ring = n * 4;
    const edge = (u, s) => {
      const a = u * TAU;
      const c = Math.cos(a);
      const q = Math.sin(a);
      const e = 2 / (o.square || 5);
      return [((Math.sign(c) * Math.pow(Math.abs(c), e) * w) / 2) * s, ((-Math.sign(q) * Math.pow(Math.abs(q), e) * d) / 2) * s];
    };
    const rows = [
      [0.9, 0],
      [1, h * k * 0.5],
      [1, h * (1 - k)],
      [0.93, h * (1 - k * 0.28)],
      [0.62, h * 0.99],
      [0.001, h],
    ];
    surface(
      b,
      mat,
      ring,
      rows.length - 1,
      (u, v) => {
        const [s, y] = rows[Math.round(v * (rows.length - 1))];
        const e = edge(u, s);
        return [e[0], y, e[1]];
      },
      { tint: o.tint, gloss: o.gloss, wrapU: true, us: (w + d) * 2, vs: h + Math.min(w, d) / 2, tile: o.tile },
    );
  });
}

/** Extrude a line of [x, z] points straight up (or down a lean): fluting, curtains, folded screens. Front = right of travel. */
export function prism(b, mat, pts, y0, y1, o = {}) {
  const rows = o.rows || Math.max(1, Math.ceil((y1 - y0) / (o.seg || b.defaultSeg)));
  const N = pts.length;
  const crease = Math.cos(o.crease ?? 0.9);
  const en = [];
  for (let i = 0; i < N - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dz = pts[i + 1][1] - pts[i][1];
    const l = Math.hypot(dx, dz) || 1;
    en.push([-dz / l, dx / l, l]);
  }
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  let run = 0;
  for (let i = 0; i < N - 1; i++) {
    const e = en[i];
    const av = (m) => {
      if (!m || m[0] * e[0] + m[1] * e[1] < crease) return e;
      const l = Math.hypot(m[0] + e[0], m[1] + e[1]) || 1;
      return [(m[0] + e[0]) / l, (m[1] + e[1]) / l];
    };
    const n0 = av(en[i - 1]);
    const n1 = av(en[i + 1]);
    const base = pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      const y = y0 + ((y1 - y0) * j) / rows;
      pos.push(pts[i][0], y, pts[i][1], pts[i + 1][0], y, pts[i + 1][1]);
      nor.push(n0[0], 0, n0[1], n1[0], 0, n1[1]);
      uv.push(run, y, run + e[2], y);
    }
    for (let j = 0; j < rows; j++) {
      const a = base + j * 2;
      idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    run += e[2];
  }
  return b.mesh(mat, { ...o, pos, nor, uv, idx });
}

/** Moulding round a rectangle on a wall. profile: [[inset, out], ...] from the outer edge inward. */
export function frameMould(b, mat, o) {
  const pr = o.profile || (b.detail ? PANEL : PANEL_LOW);
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const { x0, x1, y0, y1 } = o;
  const z = o.z || 0;
  const corner = (i, p) => {
    const q = Math.min(p[0], (x1 - x0) / 2, (y1 - y0) / 2);
    return [
      [x0 + q, y0 + q],
      [x1 - q, y0 + q],
      [x1 - q, y1 - q],
      [x0 + q, y1 - q],
    ][i % 4];
  };
  const IN = [
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 0],
  ];
  for (let k = 0; k < pr.length - 1; k++) {
    const p = pr[k];
    const q = pr[k + 1];
    const di = q[0] - p[0];
    const dz = q[1] - p[1];
    const l = Math.hypot(di, dz) || 1;
    for (let i = 0; i < 4; i++) {
      const a = corner(i, p);
      const c = corner(i + 1, p);
      const d = corner(i + 1, q);
      const e = corner(i, q);
      const s = pos.length / 3;
      const m = (n, w) => pos.push(n[0], n[1], z + w);
      m(a, p[1]);
      m(c, p[1]);
      m(d, q[1]);
      m(e, q[1]);
      for (let t = 0; t < 4; t++) nor.push((-dz / l) * IN[i][0], (-dz / l) * IN[i][1], di / l);
      for (const t of [a, c, d, e]) uv.push(t[0], t[1]);
      idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }
  return b.mesh(mat, { tint: o.tint, gloss: o.gloss, at: o.at, ry: o.ry, rot: o.rot, pos, nor, uv, idx });
}
export const PANEL = [
  [0, 0],
  [0, 0.025],
  [0.035, 0.034],
  [0.055, 0.026],
  [0.075, 0.006],
];
const PANEL_LOW = [[0, 0.004], [0.032, 0.034], [0.075, 0.006]]; // prettier-ignore

// ---- round rooms ---------------------------------------------------------------------------------------
/** Points along a circle, for sweeps and tubes. */
export const arcPts = (r, a0, a1, n, y = 0, cx = 0, cz = 0) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r];
  });
export const arcN = (r, a0, a1, step = 1) => Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / step));
/** Frame at angle a, radius r: +z points away from the centre, +x along the curve. */
export const spoke = (b, a, r, fn, y = 0) => b.at({ x: Math.sin(a) * r, y, z: Math.cos(a) * r, ry: a }, fn);
/** Frame at angle a whose +x runs outward from the centre: x is the radius. */
export const radial = (b, a, fn, y = 0) => b.at({ y, ry: a - Math.PI / 2 }, fn);

/**
 * Flat piece of a ring. o: r0, r1, a0, a1, y, rim(a) (outer limit, for walls), hub(a) (inner limit), cuts:[angles to include],
 * seg, rseg, down, uv:'world'|'polar', turn (radians, polar only).
 */
export function fan(b, mat, o) {
  const { r0, r1, a0, a1 } = o;
  const y = o.y || 0;
  const seg = o.seg || 1;
  const s = o.down ? -1 : 1;
  const n = Math.max(1, Math.ceil((Math.abs(a1 - a0) * r1) / seg));
  const A = Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n);
  for (const c of o.cuts || []) if (c > a0 && c < a1) A.push(c);
  A.sort((p, q) => p - q);
  const lim = A.map((a) => {
    const R1 = o.rim ? Math.min(r1, o.rim(a)) : r1;
    return [Math.min(R1, o.hub ? Math.max(r0, o.hub(a)) : r0), R1];
  });
  const nr = Math.max(1, Math.ceil(Math.max(...lim.map(([p, q]) => q - p)) / (o.rseg || seg)));
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const rm = (r0 + r1) / 2;
  const ct = Math.cos(o.turn || 0);
  const st = Math.sin(o.turn || 0);
  A.forEach((a, i) => {
    const [R0, R1] = lim[i];
    for (let k = 0; k <= nr; k++) {
      const r = R0 + ((R1 - R0) * k) / nr;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      pos.push(x, y, z);
      nor.push(0, s, 0);
      if (o.uv === 'polar') {
        const u = a * rm;
        uv.push(u * ct - r * st, u * st + r * ct);
      } else {
        const w = b.world(x, y, z);
        uv.push(w[0], -w[2]);
      }
    }
  });
  const W = nr + 1;
  for (let i = 0; i < A.length - 1; i++) {
    if (lim[i][1] - lim[i][0] < 0.004 && lim[i + 1][1] - lim[i + 1][0] < 0.004) continue; // trimmed away by the wall
    for (let k = 0; k < nr; k++) {
      const p = i * W + k;
      const q = p + W;
      if (s > 0) idx.push(p, p + 1, q + 1, p, q + 1, q);
      else idx.push(p, q + 1, p + 1, p, q, q + 1);
    }
  }
  return b.mesh(mat, { tint: o.tint, gloss: o.gloss, tile: o.tile, pos, nor, uv, idx });
}

/** Chamfered rectangle as a closed sweep profile, standing d out from the path and h up. */
export const slab = (d, h, c = 0.012, x = 0, y = 0) => [
  [x + c, y],
  [x + d - c, y],
  [x + d, y + c],
  [x + d, y + h - c],
  [x + d - c, y + h],
  [x + c, y + h],
  [x, y + h - c],
  [x, y + c],
];
/** Curved bar: a slab swept round a circle from r0 to r1. */
export function arcBar(b, mat, o) {
  const n = arcN(o.r1, o.a0, o.a1, o.step || 1);
  return b.sweep(mat, {
    path: arcPts(o.r0, o.a0, o.a1, n, o.y || 0),
    profile: slab(o.r1 - o.r0, o.h, o.bevel ?? 0.012),
    closed: true,
    smooth: true,
    tint: o.tint,
    gloss: o.gloss,
    crease: o.crease,
    caps: o.caps,
    seg: o.seg,
  });
}
/** Colliders for a solid piece of a ring, as overlapping boxes. rim(a) trims the outside to a wall. */
export function ringSolid(b, o) {
  const n = arcN(o.r1, o.a0, o.a1, o.step || 2.4);
  const da = (o.a1 - o.a0) / n;
  for (let i = 0; i < n; i++) {
    const a = o.a0 + da * (i + 0.5);
    const lim = o.rim ? Math.max(o.rim(a - da / 2), o.rim(a + da / 2)) : 1e9;
    const R1 = Math.min(o.r1, lim);
    if (R1 - o.r0 < 0.02) continue;
    const w = 2 * R1 * Math.tan(da / 2);
    const m = (o.r0 + R1) / 2;
    b.wall({ ...o.o, at: [Math.sin(a) * m, o.y, Math.cos(a) * m], ry: a, size: [w + 0.02, o.h, R1 - o.r0] });
  }
}

// ---- arches ---------------------------------------------------------------------------------------------
/** Flattened arch as n+1 evenly spaced [x, y] points, from the right springing over the crown to the left. */
export function archPath(o) {
  const { w, s, h } = o;
  const e = 2 / (o.square || 2.5);
  const D = [];
  for (let i = 0; i <= 400; i++) {
    const a = (Math.PI * i) / 400;
    const c = Math.cos(a);
    D.push([Math.sign(c) * Math.pow(Math.abs(c), e) * w, s + (h - s) * Math.pow(Math.max(0, Math.sin(a)), e)]);
  }
  if (o.foot !== undefined) {
    D.unshift([w, o.foot]);
    D.push([-w, o.foot]);
  }
  const L = [0];
  for (let i = 1; i < D.length; i++) L.push(L[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]));
  const n = o.n || 24;
  const out = [];
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const t = (L[L.length - 1] * i) / n;
    while (k < L.length - 2 && L[k + 1] < t) k++;
    const f = (t - L[k]) / (L[k + 1] - L[k] || 1);
    out.push([D[k][0] + (D[k + 1][0] - D[k][0]) * f, D[k][1] + (D[k + 1][1] - D[k][1]) * f]);
  }
  out.length_ = L[L.length - 1];
  return out;
}
/** Unit normals of an arch path, pointing into the room. */
export const archNormals = (P) =>
  P.map((_, i) => {
    const a = P[Math.max(0, i - 1)];
    const c = P[Math.min(P.length - 1, i + 1)];
    const dx = c[0] - a[0];
    const dy = c[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  });
/**
 * Run a profile over an arch standing in the xy plane. profile: [[in, z], ...] with `in` = distance into the room.
 * Walk the profile so the visible side is on your left when the room is ahead of you; flip if it comes out inside out.
 */
export function archSweep(b, mat, o) {
  const P = o.path;
  const N = o.normals || archNormals(P);
  const pr = o.profile;
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const f = o.flip ? -1 : 1;
  const crease = Math.cos(o.crease ?? 0.6);
  const pn = pr.slice(0, -1).map((p, k) => {
    const di = pr[k + 1][0] - p[0];
    const dz = pr[k + 1][1] - p[1];
    const l = Math.hypot(di, dz) || 1;
    return [(dz / l) * f, (-di / l) * f, l];
  });
  const R = [0];
  for (let i = 1; i < P.length; i++) R.push(R[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  let v = 0;
  for (let k = 0; k < pr.length - 1; k++) {
    const e = pn[k];
    const av = (m) => {
      if (!m || m[0] * e[0] + m[1] * e[1] < crease) return e;
      const l = Math.hypot(m[0] + e[0], m[1] + e[1]) || 1;
      return [(m[0] + e[0]) / l, (m[1] + e[1]) / l];
    };
    const n0 = av(pn[k - 1]);
    const n1 = av(pn[k + 1]);
    const parts = Math.max(1, Math.ceil(e[2] / (o.seg || 99)));
    for (let q = 0; q < parts; q++) {
      const base = pos.length / 3;
      for (let i = 0; i < P.length; i++)
        for (const t of [q / parts, (q + 1) / parts]) {
          const d = pr[k][0] + (pr[k + 1][0] - pr[k][0]) * t;
          const z = pr[k][1] + (pr[k + 1][1] - pr[k][1]) * t;
          const m = [n0[0] + (n1[0] - n0[0]) * t, n0[1] + (n1[1] - n0[1]) * t];
          pos.push(P[i][0] + N[i][0] * d, P[i][1] + N[i][1] * d, z);
          nor.push(N[i][0] * m[0], N[i][1] * m[0], m[1]);
          uv.push(R[i], v + e[2] * t);
        }
      for (let i = 0; i < P.length - 1; i++) {
        const a = base + i * 2;
        if (f > 0) idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
        else idx.push(a, a + 3, a + 1, a, a + 2, a + 3);
      }
    }
    v += e[2];
  }
  return b.mesh(mat, { tint: o.tint, gloss: o.gloss, at: o.at, ry: o.ry, pos, nor, uv, idx, ex: o.ex });
}
/** Wall between two arches with the same number of points, facing +z (or -z with back). */
export function archRing(b, mat, inner, outer, o = {}) {
  const parts = o.parts || 2;
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const s = o.back ? -1 : 1;
  for (let i = 0; i < inner.length; i++)
    for (let k = 0; k <= parts; k++) {
      const t = k / parts;
      const x = inner[i][0] + (outer[i][0] - inner[i][0]) * t;
      const y = inner[i][1] + (outer[i][1] - inner[i][1]) * t;
      pos.push(x, y, o.z || 0);
      nor.push(0, 0, s);
      uv.push(x * s, y);
    }
  const W = parts + 1;
  for (let i = 0; i < inner.length - 1; i++)
    for (let k = 0; k < parts; k++) {
      const a = i * W + k;
      const c = a + W;
      if (s > 0) idx.push(a, a + 1, c + 1, a, c + 1, c);
      else idx.push(a, c + 1, a + 1, a, c, c + 1);
    }
  return b.mesh(mat, { tint: o.tint, gloss: o.gloss, pos, nor, uv, idx });
}

/** Turns fn(b, o) -> frames into a prop: placed by o.at and o.ry, brass polished, frames handed back in world coordinates. */
export const bright = (fn) => (b, o = {}) => {
  let F;
  prop(b, o, () => polished(b, () => (F = fn(b, o))));
  return F;
};

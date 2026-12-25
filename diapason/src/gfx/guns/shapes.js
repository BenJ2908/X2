// Shapes the gun makers share: turned brass, carved wood, folded enamel, dials.
// Gun space is metres with the right-hand grip at the origin, y up and the barrel along -z.
// Outlines are written as [forward, up], because that is how you would draw a gun on paper.
import { TAU, clamp, lerp } from '../../core/util.js';

/** Metal, wood and paint. Hex colours are what the eye should see under a white lamp. */
export const C = {
  brass: 0xdca650,
  gilt: 0xf2cd84,
  bronze: 0xa56a38,
  copper: 0xc67a4e,
  nickel: 0xd2cfc4,
  steel: 0x9a9a94,
  dark: 0x3b3c3a,
  walnut: 0x6b3f25,
  rosewood: 0x5c2a1c,
  ebony: 0x241c18,
  ivory: 0xf1e6cb,
  cream: 0xeadfc2,
  green: 0x1f4a3d,
  celadon: 0x9fbca9,
  oxide: 0x8a3a2b,
  coral: 0xd9694b,
  hide: 0x7c4a2c,
  oxblood: 0x5e231d,
  indigo: 0x4a4b78,
  indigoDark: 0x2b2b47,
  cork: 0xb98a58,
  wax: 0xa8322a,
  teal: 0x7fe0cf,
  lacquer: 0x17130f,
  void: 0x0b0908,
};

const FWD = [-Math.PI / 2, 0, 0]; // turns a lathe so its profile runs forward
const SIDE = [0, Math.PI / 2, 0]; // turns an outline so x means forward

/** Pick a segment count: `hi` for the gun in your hands, `lo` for one across the room. ROUND is the dial for all of them at once. */
const ROUND = 0.86;
export const seg = (b, hi, lo = Math.max(5, Math.round(hi * 0.45))) => (b.fine ? (hi < 10 ? hi : Math.round(hi * ROUND)) : lo);

/** Turned piece along the barrel. profile: [[radius, forward], ...] from back to front, relative to `at`. */
export function turn(b, mat, profile, o = {}) {
  b.lathe(mat, { crease: 0.6, ...o, at: o.at || [0, 0, 0], rot: o.rot || FWD, profile, seg: seg(b, o.n || 14, o.lo), vseg: 9 });
}

/** Turned piece standing along any axis. from/to are its ends; profile: [[radius, 0..1 along], ...]. */
export function spindle(b, mat, from, to, profile, o = {}) {
  const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const l = Math.hypot(...d);
  const pitch = Math.acos(clamp(d[1] / l, -1, 1));
  const yaw = Math.atan2(d[0], d[2]);
  b.lathe(mat, {
    crease: 0.6,
    ...o,
    at: from,
    rot: [pitch, yaw, 0],
    profile: profile.map((p) => [p[0], p[1] * l]),
    seg: seg(b, o.n || 10, o.lo),
    vseg: 9,
  });
}

/** Plain rod between two points. */
export const rod = (b, mat, from, to, r, o = {}) =>
  spindle(
    b,
    mat,
    from,
    to,
    [
      [0, 0],
      [r, 0],
      [r, 1],
      [0, 1],
    ],
    { n: 8, ...o },
  );

/** Box and ball placed by their centres (the builder's own stand on their base). Boxes turn about their centre too. */
export function block(b, mat, at, size, o = {}) {
  const { rx = 0, ry = 0, rz = 0, ...rest } = o;
  b.at({ x: at[0], y: at[1], z: at[2], rx, ry, rz }, () => b.box(mat, { bevel: 0.0008, ...rest, at: [0, -size[1] / 2, 0], size }));
}
export function ball(b, mat, at, r, o = {}) {
  b.sphere(mat, { ...o, at: [at[0], at[1] - r * (o.sy ?? 1), at[2]], r, seg: seg(b, o.n || 12, o.lo || 6), rings: b.fine ? (o.rings ?? 8) : 6 });
}

/** Flat plate cut to an outline of [forward, up], centred on x = o.x (default 0), `d` thick. */
export function plate(b, mat, outline, d, o = {}) {
  const area = outline.reduce((s, p, i) => {
    const q = outline[(i + 1) % outline.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0);
  const shape = area < 0 ? [...outline].reverse() : outline;
  b.extrude(mat, { crease: 0.7, ...o, shape, d, center: true, bevel: o.bevel ?? 0.0015, at: [o.x || 0, 0, 0], rot: SIDE });
}

/** Replace every corner of an outline with a small arc. r: one radius, or a function of the corner index. */
export function soften(pts, r, n = 3) {
  const out = [];
  const N = pts.length;
  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const a = pts[(i + N - 1) % N];
    const c = pts[(i + 1) % N];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]);
    const lc = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const k = Math.min(p[2] ?? (typeof r === 'function' ? r(i) : r), la * 0.48, lc * 0.48);
    if (k < 1e-4) {
      out.push([p[0], p[1]]);
      continue;
    }
    const A = [p[0] + ((a[0] - p[0]) * k) / la, p[1] + ((a[1] - p[1]) * k) / la];
    const B = [p[0] + ((c[0] - p[0]) * k) / lc, p[1] + ((c[1] - p[1]) * k) / lc];
    for (let q = 0; q <= n; q++) {
      const t = q / n;
      const u = 1 - t;
      out.push([A[0] * u * u + 2 * p[0] * u * t + B[0] * t * t, A[1] * u * u + 2 * p[1] * u * t + B[1] * t * t]);
    }
  }
  return out;
}

/** The same outline drawn `k` metres further in. */
export function inset(pts, k) {
  const n = pts.length;
  const area = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * p[1], 0);
  const w = Math.sign(area) * k;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n];
    const c = pts[(i + 1) % n];
    const e = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1;
    const f = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    const nx = -(p[1] - a[1]) / e - (c[1] - p[1]) / f;
    const ny = (p[0] - a[0]) / e + (c[0] - p[0]) / f;
    const l = Math.max(0.6, (nx * nx + ny * ny) / 2);
    return [p[0] + (nx * w) / l, p[1] + (ny * w) / l];
  });
}

const crom = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Smooth curve through rows of numbers. `sub` steps between neighbours. */
export function through(rows, sub) {
  const out = [];
  const n = rows.length;
  for (let i = 0; i < n - 1; i++) {
    const A = rows[Math.max(0, i - 1)];
    const D = rows[Math.min(n - 1, i + 2)];
    for (let q = 0; q < sub; q++) out.push(rows[i].map((v, k) => crom(A[k], v, rows[i + 1][k], D[k], q / sub)));
  }
  out.push(rows[n - 1].slice());
  return out;
}

/**
 * Carved piece: a skin over cross-sections [x, y, z, halfWidth, halfHeight, squareness].
 * Squareness 2 is an ellipse, 4 a soft box. Width is measured along `o.ref` (default x), height across it.
 * o: { sub, n (points round), lo, round0, round1 (end radii; null leaves the end open), ref, tint, ... }
 */
export function loft(b, mat, sections, o = {}) {
  const sub = b.fine ? (o.sub ?? 2) : 1;
  const S = through(
    sections.map((s) => [s[0], s[1], s[2], s[3], s[4], s[5] ?? 2]),
    sub,
  );
  const n = seg(b, o.n || 14, o.lo);
  const rings = S.map((s, i) => frame(S, i, o.ref || [1, 0, 0]));
  addEnd(rings, 0, o.round0 === undefined ? 0.004 : o.round0, b.fine ? (o.ends ?? 2) : 1);
  addEnd(rings, 1, o.round1 === undefined ? 0.004 : o.round1, b.fine ? (o.ends ?? 2) : 1);
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const P = rings.map((r) => ringPoints(r, n));
  let run = 0;
  for (let i = 0; i < P.length; i++) {
    if (i) run += Math.hypot(rings[i].c[0] - rings[i - 1].c[0], rings[i].c[1] - rings[i - 1].c[1], rings[i].c[2] - rings[i - 1].c[2]);
    const A = P[Math.max(0, i - 1)];
    const B = P[Math.min(P.length - 1, i + 1)];
    for (let k = 0; k <= n; k++) {
      const p = P[i][k];
      const e = P[i][k === n ? 1 : k + 1];
      const f = P[i][k === 0 ? n - 1 : k - 1];
      const g = [B[k][0] - A[k][0], B[k][1] - A[k][1], B[k][2] - A[k][2]];
      const h = [e[0] - f[0], e[1] - f[1], e[2] - f[2]];
      pos.push(...p);
      nor.push(g[1] * h[2] - g[2] * h[1], g[2] * h[0] - g[0] * h[2], g[0] * h[1] - g[1] * h[0]);
      uv.push((k / n) * TAU * Math.max(rings[i].w, rings[i].h), run);
    }
  }
  const row = n + 1;
  for (let i = 0; i < P.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const a = i * row + k;
      idx.push(a, a + row, a + row + 1, a, a + row + 1, a + 1);
    }
  for (const end of [0, 1]) {
    if ((end ? o.round1 : o.round0) === null) continue;
    const r = rings[end ? rings.length - 1 : 0];
    const pts = P[end ? P.length - 1 : 0];
    const s = end ? 1 : -1;
    const c0 = pos.length / 3;
    pos.push(...r.c);
    nor.push(r.t[0] * s, r.t[1] * s, r.t[2] * s);
    uv.push(0, 0);
    for (let k = 0; k <= n; k++) {
      pos.push(...pts[k]);
      nor.push(r.t[0] * s, r.t[1] * s, r.t[2] * s);
      uv.push(0, 0);
    }
    for (let k = 0; k < n; k++) end ? idx.push(c0, c0 + k + 2, c0 + k + 1) : idx.push(c0, c0 + k + 1, c0 + k + 2);
  }
  b.mesh(mat, { ...o, pos, nor, uv, idx });
}

/** Where a section sits and which way it faces. */
function frame(S, i, ref) {
  const a = S[Math.max(0, i - 1)];
  const c = S[Math.min(S.length - 1, i + 1)];
  const t = unit([c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
  const d = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2];
  const side = unit([ref[0] - t[0] * d, ref[1] - t[1] * d, ref[2] - t[2] * d]);
  const up = [side[1] * t[2] - side[2] * t[1], side[2] * t[0] - side[0] * t[2], side[0] * t[1] - side[1] * t[0]];
  return { c: S[i].slice(0, 3), t, side, up, w: S[i][3], h: S[i][4], p: S[i][5] };
}
/** Extra rings that round off an end. */
function addEnd(rings, end, r, steps) {
  if (!r) return;
  const e = rings[end ? rings.length - 1 : 0];
  const s = end ? 1 : -1;
  for (let q = 1; q <= steps; q++) {
    const a = ((q / steps) * Math.PI) / 2;
    const k = r * (1 - Math.cos(a));
    const f = r * Math.sin(a) * s;
    const ring = {
      ...e,
      c: [e.c[0] + e.t[0] * f, e.c[1] + e.t[1] * f, e.c[2] + e.t[2] * f],
      w: Math.max(e.w * 0.05, e.w - k),
      h: Math.max(e.h * 0.05, e.h - k),
    };
    end ? rings.push(ring) : rings.unshift(ring);
  }
}
function ringPoints(r, n) {
  const out = [];
  const e = 2 / r.p;
  for (let k = 0; k <= n; k++) {
    const a = ((k % n) * TAU) / n;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = Math.sign(c) * Math.pow(Math.abs(c), e) * r.w;
    const y = Math.sign(s) * Math.pow(Math.abs(s), e) * r.h;
    out.push([r.c[0] + r.side[0] * x + r.up[0] * y, r.c[1] + r.side[1] * x + r.up[1] * y, r.c[2] + r.side[2] * x + r.up[2] * y]);
  }
  return out;
}
export function unit(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/** Painted line lying on a side panel at x. pts: [forward, up]. side: -1 left, 1 right. */
export function lining(b, pts, x, w = 0.0012, o = {}) {
  const side = Math.sign(x) || 1;
  const n = pts.length;
  const loop = o.loop !== false;
  const at = (i) => {
    const p = pts[i];
    const a = pts[(i + n - 1) % n];
    const c = pts[(i + 1) % n];
    const e = !loop && i === 0 ? [c[0] - p[0], c[1] - p[1]] : [p[0] - a[0], p[1] - a[1]];
    const f = !loop && i === n - 1 ? e : [c[0] - p[0], c[1] - p[1]];
    const le = Math.hypot(...e) || 1;
    const lf = Math.hypot(...f) || 1;
    const m = [-(e[1] / le + f[1] / lf), e[0] / le + f[0] / lf];
    const k = w / 2 / Math.max(0.5, Math.hypot(...m) / 2) / 2;
    return [
      [x, p[1] + m[1] * k, -(p[0] + m[0] * k)],
      [x, p[1] - m[1] * k, -(p[0] - m[0] * k)],
    ];
  };
  for (let i = 0; i < (loop ? n : n - 1); i++) {
    const [A, B] = at(i);
    const [D, E] = at((i + 1) % n);
    const p = side > 0 ? [B, E, D, A] : [A, D, E, B];
    b.quad(o.mat || 'brass', { tint: C.gilt, ...o, p, nu: 1, nv: 1 });
  }
}

/** Slotted screw head. at: centre; dir: the way it faces. */
export function screw(b, at, dir, r = 0.0032, tint = C.gilt) {
  const to = [at[0] + dir[0] * r * 0.5, at[1] + dir[1] * r * 0.5, at[2] + dir[2] * r * 0.5];
  spindle(
    b,
    'brass',
    at,
    to,
    [
      [r, 0],
      [r * 0.75, 1],
      [0, 1.05],
    ],
    { n: 6, lo: 4, tint },
  );
}

/** Ring of metal round something along the barrel: at z, half sizes w and h, squareness p. */
export function band(b, z, y, w, h, len, o = {}) {
  loft(
    b,
    o.mat || 'brass',
    [
      [o.x || 0, y, z, w, h, o.p ?? 2],
      [o.x || 0, y, z - len, w, h, o.p ?? 2],
    ],
    { tint: C.brass, n: 14, lo: 7, sub: 1, ends: 1, round0: 0.0012, round1: 0.0012, ...o },
  );
}

/**
 * Pressure dial facing `dir`. Returns nothing; the needle is a separate part so it can move.
 * at: centre of the face, r: radius. Ticks run over 270 degrees, the last fifth in red.
 */
export function dial(b, at, rot, r) {
  b.at({ x: at[0], y: at[1], z: at[2], rx: rot[0], ry: rot[1] }, () => {
    // body and bezel, turned about z
    b.lathe('brass', {
      rot: [Math.PI / 2, 0, 0],
      tint: C.brass,
      seg: seg(b, 20, 10),
      vseg: 9,
      crease: 0.5,
      profile: [
        [0, -0.011],
        [r * 0.7, -0.011],
        [r * 1.02, -0.006],
        [r * 1.16, -0.001],
        [r * 1.16, 0.002],
        [r * 1.06, 0.0042],
        [r * 0.98, 0.0028],
        [r * 0.97, 0],
      ],
    });
    b.lathe('enamel', {
      rot: [Math.PI / 2, 0, 0],
      tint: C.ivory,
      seg: seg(b, 20, 10),
      vseg: 9,
      profile: [
        [r, 0],
        [0, 0.0001],
      ],
      gloss: 1.2,
    });
    if (!b.fine) return;
    const at_ = (t) => -Math.PI * 0.75 + t * Math.PI * 1.5;
    const mark = (t, r0, r1, w, tint) => {
      const a = at_(t);
      const s = Math.sin(a);
      const c = Math.cos(a);
      const p = (q, k) => [s * q + c * k, c * q - s * k, 0.0004];
      b.quad('enamel', { tint, p: [p(r0, -w), p(r0, w), p(r1, w), p(r1, -w)], nu: 1, nv: 1 });
    };
    for (let i = 0; i <= 14; i++) mark(i / 14, r * (i % 7 ? 0.78 : 0.66), r * 0.92, r * (i % 7 ? 0.02 : 0.035), i < 4 ? C.wax : C.lacquer);
    for (let i = 0; i < 4; i++) {
      // red arc at the empty end
      const a0 = at_(i / 14);
      const a1 = at_((i + 1) / 14);
      const p = (a, q) => [Math.sin(a) * q, Math.cos(a) * q, 0.0003];
      b.quad('enamel', { tint: C.coral, p: [p(a0, r * 0.94), p(a0, r * 0.99), p(a1, r * 0.99), p(a1, r * 0.94)].reverse(), nu: 1, nv: 1 });
    }
  });
}
/** Needle for dial(): points up at half pressure, turns about z. Build it at the dial's own origin. */
export function needle(b, r) {
  b.extrude('iron', {
    tint: C.lacquer,
    d: 0.0006,
    bevel: 0,
    at: [0, 0, 0.0008],
    shape: [
      [-r * 0.05, -r * 0.2],
      [r * 0.05, -r * 0.2],
      [r * 0.012, r * 0.84],
      [-r * 0.012, r * 0.84],
    ],
  });
  b.cyl('brass', { tint: C.gilt, r: r * 0.12, h: 0.0022, bevel: 0.0006, seg: seg(b, 8, 5), rot: [Math.PI / 2, 0, 0] });
}
/** Turn for the needle at a pressure of 0..1. */
export const needleAngle = (t) => -(-Math.PI * 0.75 + clamp(t) * Math.PI * 1.5);

/** Row of evenly spaced values from a to b. */
export const row = (a, b, n) => Array.from({ length: n }, (_, i) => (n === 1 ? a : lerp(a, b, i / (n - 1))));

// Geometry accumulator. Everything static in a level goes through here and comes out as one
// merged mesh per (cell, material). Primitives take metres and radians.
//
// Conventions
//   at:[x,y,z]  bottom-centre of the piece in the current frame (y is where it stands)
//   ry / rot    yaw, or [rx,ry,rz]; pivots on `at`
//   tint        colour name from PALETTE or a hex number; multiplies the material
//   gloss       0..2 roughness multiplier (1 = as authored, lower = shinier)
//   solid       also add a collider of the same shape
//   seg         longest edge before a face is split (baked light lives on vertices)
//   skip        faces to leave out, e.g. 'y- z-'
import * as THREE from 'three';
import { TAU, clamp } from '../core/util.js';

/** Station paint chart. */
export const PALETTE = {
  white: 0xffffff,
  bone: 0xe6dcc3,
  cream: 0xf1e8d2,
  ivory: 0xf3ead6,
  celadon: 0x9db8a6,
  bottle: 0x3a6156,
  deepgreen: 0x223f39,
  oxide: 0x96503c,
  oxblood: 0x6a2a24,
  rust: 0x7a4a30,
  ochre: 0xc88a2d,
  mustard: 0xd9a441,
  brass: 0xffffff,
  ink: 0x1b1d1c,
  soot: 0x2d2c29,
  slate: 0x4a5250,
  fog: 0x9aa09a,
  felt: 0x4b4a68,
  feltdark: 0x2c2b41,
  sky: 0x8fb3b8,
  coral: 0xd9694b,
};

export function toColor(t) {
  if (t == null) return [1, 1, 1];
  if (Array.isArray(t)) return t;
  const hex = typeof t === 'number' ? t : PALETTE[t];
  if (hex === undefined) throw new Error(`Unknown tint "${t}"`);
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

class Bucket {
  constructor(name, extra) {
    this.name = name;
    this.nv = 0;
    this.ni = 0;
    this.cap = 256;
    this.icap = 512;
    this.pos = new Float32Array(this.cap * 3);
    this.nor = new Int16Array(this.cap * 4);
    this.uv = new Float32Array(this.cap * 2);
    this.col = new Uint8Array(this.cap * 4);
    this.ex = extra ? new Float32Array(this.cap * 4) : null;
    this.idx = new Uint32Array(this.icap);
  }
  growV() {
    this.cap *= 2;
    const g = (a, C, k) => {
      const n = new C(this.cap * k);
      n.set(a);
      return n;
    };
    this.pos = g(this.pos, Float32Array, 3);
    this.nor = g(this.nor, Int16Array, 4);
    this.uv = g(this.uv, Float32Array, 2);
    this.col = g(this.col, Uint8Array, 4);
    if (this.ex) this.ex = g(this.ex, Float32Array, 4);
  }
  tri(a, b, c) {
    if (this.ni + 3 > this.icap) {
      this.icap *= 2;
      const n = new Uint32Array(this.icap);
      n.set(this.idx);
      this.idx = n;
    }
    this.idx[this.ni++] = a;
    this.idx[this.ni++] = b;
    this.idx[this.ni++] = c;
  }
  quad(a, b, c, d) {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }
}

const _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(1, 1, 1),
  _m = new THREE.Matrix4();

export class Builder {
  constructor({ tileOf = () => 1, detail = 1, seg = 1.4 } = {}) {
    this.cells = new Map();
    this.colliders = [];
    this.occluders = [];
    this.lights = [];
    this.tileOf = tileOf;
    this.detail = detail;
    this.defaultSeg = seg;
    this.frame = new THREE.Matrix4();
    this.L = this.frame.elements;
    this.cell = 'main';
    this.extraFor = new Set(['glow', 'screen']);
    this._tint = null;
    this.offsetUV = [0, 0];
  }

  // ---- frames, cells, state -------------------------------------------------
  /** Run fn with the origin moved/turned. t: {x,y,z,ry,rx,rz,s} or [x,y,z,ry]. */
  at(t, fn) {
    const prev = this.frame;
    this.frame = prev.clone().multiply(this._matrix(t));
    this.L = this.frame.elements;
    try {
      fn(this);
    } finally {
      this.frame = prev;
      this.L = prev.elements;
    }
    return this;
  }
  _matrix(t) {
    if (Array.isArray(t)) t = { x: t[0], y: t[1], z: t[2], ry: t[3] || 0 };
    _e.set(t.rx || 0, t.ry || 0, t.rz || 0, 'YXZ');
    _q.setFromEuler(_e);
    const s = t.s || 1;
    return new THREE.Matrix4().compose(_p.set(t.x || 0, t.y || 0, t.z || 0), _q, _s.set(s, s, s));
  }
  inCell(name, fn) {
    const p = this.cell;
    this.cell = name;
    try {
      fn(this);
    } finally {
      this.cell = p;
    }
    return this;
  }

  bucket(mat) {
    let c = this.cells.get(this.cell);
    if (!c) this.cells.set(this.cell, (c = new Map()));
    let b = c.get(mat);
    if (!b) c.set(mat, (b = new Bucket(mat, this.extraFor.has(mat))));
    return b;
  }

  /** Transform a local point to the world. */
  world(x, y, z) {
    const e = this.L;
    return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
  }
  worldDir(x, y, z) {
    const e = this.L;
    const X = e[0] * x + e[4] * y + e[8] * z,
      Y = e[1] * x + e[5] * y + e[9] * z,
      Z = e[2] * x + e[6] * y + e[10] * z,
      l = Math.hypot(X, Y, Z) || 1;
    return [X / l, Y / l, Z / l];
  }
  yaw() {
    const d = this.worldDir(0, 0, 1);
    return Math.atan2(d[0], d[2]);
  }

  _begin(mat, o) {
    this._prevL = this.L;
    if (o.at || o.rot || o.ry) {
      const a = o.at || [0, 0, 0],
        r = o.rot || [0, o.ry || 0, 0];
      _e.set(r[0], r[1], r[2], 'YXZ');
      _q.setFromEuler(_e);
      _m.compose(_p.set(a[0], a[1], a[2]), _q, _s.set(1, 1, 1));
      this.L = new THREE.Matrix4().multiplyMatrices(this.frame, _m).elements;
    }
    const b = this.bucket(mat),
      c = this._paint(mat, o.tint);
    this._cr = Math.sqrt(clamp(c[0])) * 255;
    this._cg = Math.sqrt(clamp(c[1])) * 255;
    this._cb = Math.sqrt(clamp(c[2])) * 255;
    this._ca = clamp((o.gloss ?? 1) * 0.5) * 255;
    this._ex = o.ex || null;
    this._tile = o.tile || this.tileOf(mat);
    this._ex4(mat, o);
    return b;
  }
  _ex4() {}
  /** Vertex colour for a piece. Static materials carry their own colour in the texture; models override this. */
  _paint(mat, tint) {
    return toColor(tint);
  }
  _end() {
    this.L = this._prevL;
  }

  /** Push one vertex (local space). u,v are in metres unless raw. Returns its index. */
  _v(b, x, y, z, nx, ny, nz, u, v, raw) {
    if (b.nv >= b.cap) b.growV();
    const e = this.L,
      i = b.nv++,
      i3 = i * 3,
      i4 = i * 4,
      i2 = i * 2;
    b.pos[i3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    b.pos[i3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    b.pos[i3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    let X = e[0] * nx + e[4] * ny + e[8] * nz,
      Y = e[1] * nx + e[5] * ny + e[9] * nz,
      Z = e[2] * nx + e[6] * ny + e[10] * nz;
    const l = 32767 / (Math.hypot(X, Y, Z) || 1);
    b.nor[i4] = X * l;
    b.nor[i4 + 1] = Y * l;
    b.nor[i4 + 2] = Z * l;
    const t = raw ? 1 : 1 / this._tile;
    b.uv[i2] = u * t;
    b.uv[i2 + 1] = v * t;
    b.col[i4] = this._cr;
    b.col[i4 + 1] = this._cg;
    b.col[i4 + 2] = this._cb;
    b.col[i4 + 3] = this._ca;
    if (b.ex && this._ex) {
      b.ex[i4] = this._ex[0];
      b.ex[i4 + 1] = this._ex[1];
      b.ex[i4 + 2] = this._ex[2];
      b.ex[i4 + 3] = this._ex[3];
    }
    return i;
  }

  /** World-planar UV for a face with this local normal, so neighbouring pieces line up. */
  _planar(nx, ny, nz) {
    const e = this.L;
    let X = e[0] * nx + e[4] * ny + e[8] * nz,
      Y = e[1] * nx + e[5] * ny + e[9] * nz,
      Z = e[2] * nx + e[6] * ny + e[10] * nz;
    const l = Math.hypot(X, Y, Z) || 1;
    X /= l;
    Y /= l;
    Z /= l;
    if (Math.abs(Y) > 0.72) return (x, y, z) => [e[0] * x + e[4] * y + e[8] * z + e[12], -(e[2] * x + e[6] * y + e[10] * z + e[14])];
    const h = Math.hypot(X, Z) || 1,
      tx = Z / h,
      tz = -X / h;
    return (x, y, z) => {
      const px = e[0] * x + e[4] * y + e[8] * z + e[12],
        py = e[1] * x + e[5] * y + e[9] * z + e[13],
        pz = e[2] * x + e[6] * y + e[10] * z + e[14];
      return [px * tx + pz * tz, py];
    };
  }

  // ---- primitives -----------------------------------------------------------
  /** Box, bottom-centred on `at`. Bevels reuse the face normals so edges catch light softly. */
  box(mat, o) {
    const [w, h, d] = o.size,
      H = [w / 2, h / 2, d / 2],
      cy = o.center ? 0 : h / 2;
    const r = Math.min(o.bevel ?? Math.min(0.012, Math.min(w, h, d) * 0.18), H[0] * 0.95, H[1] * 0.95, H[2] * 0.95);
    const seg = o.seg ?? this.defaultSeg,
      skip = o.skip || '';
    const b = this._begin(mat, o);
    const has = (a, s) => !skip.includes('xyz'[a] + (s > 0 ? '+' : '-'));
    const F = {};
    for (let a = 0; a < 3; a++) {
      const ub = (a + 1) % 3,
        vc = (a + 2) % 3;
      for (const s of [-1, 1]) {
        if (!has(a, s)) continue;
        const u0 = -H[ub] + (has(ub, -1) ? r : 0),
          u1 = H[ub] - (has(ub, 1) ? r : 0),
          v0 = -H[vc] + (has(vc, -1) ? r : 0),
          v1 = H[vc] - (has(vc, 1) ? r : 0);
        const nu = Math.max(1, Math.ceil((2 * H[ub]) / seg - 0.001)),
          nv = Math.max(1, Math.ceil((2 * H[vc]) / seg - 0.001));
        const n = [0, 0, 0];
        n[a] = s;
        const uvf = this._planar(n[0], n[1], n[2]),
          grid = [];
        const P = [0, 0, 0];
        P[a] = s * H[a];
        for (let i = 0; i <= nu; i++) {
          const row = [];
          P[ub] = u0 + ((u1 - u0) * i) / nu;
          for (let j = 0; j <= nv; j++) {
            P[vc] = v0 + ((v1 - v0) * j) / nv;
            const y = P[1] + cy,
              t = uvf(P[0], y, P[2]);
            row.push(this._v(b, P[0], y, P[2], n[0], n[1], n[2], t[0], t[1]));
          }
          grid.push(row);
        }
        for (let i = 0; i < nu; i++)
          for (let j = 0; j < nv; j++) {
            if (s > 0) b.quad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
            else b.quad(grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]);
          }
        F[a * 2 + (s > 0 ? 1 : 0)] = { grid, nu, nv };
      }
    }
    if (r > 0.0005) {
      // border vertices of face (a,sa) on the side facing (b,sb), running along c
      const border = (a, sa, bx, sb) => {
        const f = F[a * 2 + (sa > 0 ? 1 : 0)];
        if (!f) return null;
        if (bx === (a + 1) % 3) return f.grid[sb > 0 ? f.nu : 0];
        const j = sb > 0 ? f.nv : 0;
        return f.grid.map((row) => row[j]);
      };
      for (let a = 0; a < 3; a++) {
        const bb = (a + 1) % 3;
        for (const sa of [-1, 1])
          for (const sb of [-1, 1]) {
            const A = border(a, sa, bb, sb),
              B = border(bb, sb, a, sa);
            if (!A || !B) continue;
            for (let k = 0; k < A.length - 1; k++) {
              if (sa * sb < 0) b.quad(A[k], A[k + 1], B[k + 1], B[k]);
              else b.quad(A[k], B[k], B[k + 1], A[k + 1]);
            }
          }
      }
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          for (const sz of [-1, 1]) {
            const X = F[sx > 0 ? 1 : 0],
              Y = F[2 + (sy > 0 ? 1 : 0)],
              Z = F[4 + (sz > 0 ? 1 : 0)];
            if (!X || !Y || !Z) continue;
            const i = X.grid[sy > 0 ? X.nu : 0][sz > 0 ? X.nv : 0],
              j = Y.grid[sz > 0 ? Y.nu : 0][sx > 0 ? Y.nv : 0],
              k = Z.grid[sx > 0 ? Z.nu : 0][sy > 0 ? Z.nv : 0];
            if (sx * sy * sz > 0) b.tri(i, j, k);
            else b.tri(i, k, j);
          }
    }
    if (o.solid) this._solidBox(0, cy, 0, H, o);
    else if (o.occlude) this._solidBox(0, cy, 0, H, { ...o, ghost: true });
    this._end();
    return this;
  }

  /** Surface of revolution. profile: [[radius,y],...] walked bottom to top with the outside on the right. */
  lathe(mat, o) {
    const pr = o.profile,
      arc = o.arc || [0, TAU],
      full = Math.abs(arc[1] - arc[0]) > TAU - 1e-4;
    const maxR = Math.max(...pr.map((p) => p[0]));
    const n = o.seg || Math.max(8, Math.min(64, Math.round((10 + maxR * 22) * (this.detail ? 1 : 0.6) * ((arc[1] - arc[0]) / TAU)) + 2));
    const crease = Math.cos(o.crease ?? 0.7),
      b = this._begin(mat, o);
    const sn = [];
    for (let i = 0; i < pr.length - 1; i++) {
      const dr = pr[i + 1][0] - pr[i][0],
        dy = pr[i + 1][1] - pr[i][1],
        l = Math.hypot(dr, dy) || 1;
      sn.push([dy / l, -dr / l]);
    }
    const rep = full ? Math.max(1, Math.round((TAU * maxR) / this._tile)) * this._tile : (arc[1] - arc[0]) * maxR;
    const ring = (r, y, nr, ny, v) => {
      const out = [];
      for (let k = 0; k <= n; k++) {
        const t = arc[0] + ((arc[1] - arc[0]) * k) / n,
          c = Math.sin(t),
          s = Math.cos(t);
        out.push(this._v(b, c * r, y, s * r, c * nr, ny, s * nr, (rep * k) / n, v));
      }
      return out;
    };
    let len = 0;
    for (let i = 0; i < pr.length - 1; i++) {
      const N = sn[i],
        P = sn[i - 1],
        Q = sn[i + 1],
        avg = (m) => {
          if (!m || m[0] * N[0] + m[1] * N[1] < crease) return N;
          const x = m[0] + N[0],
            y = m[1] + N[1],
            l = Math.hypot(x, y) || 1;
          return [x / l, y / l];
        };
      const n0 = avg(P),
        n1 = avg(Q),
        L = Math.hypot(pr[i + 1][0] - pr[i][0], pr[i + 1][1] - pr[i][1]);
      if (L < 1e-6) continue;
      const parts = Math.max(1, Math.ceil(L / (o.vseg ?? this.defaultSeg) - 0.001));
      let prev = null;
      for (let q = 0; q <= parts; q++) {
        const t = q / parts,
          r = pr[i][0] + (pr[i + 1][0] - pr[i][0]) * t,
          y = pr[i][1] + (pr[i + 1][1] - pr[i][1]) * t;
        const cur = ring(r, y, n0[0] + (n1[0] - n0[0]) * t, n0[1] + (n1[1] - n0[1]) * t, len + L * t);
        if (prev) for (let k = 0; k < n; k++) b.quad(prev[k], prev[k + 1], cur[k + 1], cur[k]);
        prev = cur;
      }
      len += L;
    }
    if (o.solid) {
      const y0 = Math.min(...pr.map((p) => p[1])),
        y1 = Math.max(...pr.map((p) => p[1]));
      this._solidCyl(0, y0, 0, o.solidR || maxR, y1 - y0, o);
    }
    this._end();
    return this;
  }

  /** Cylinder or cone. */
  cyl(mat, o) {
    const r = o.r,
      r2 = o.r2 ?? r,
      h = o.h,
      bv = Math.min(o.bevel ?? 0.01, r * 0.4, h * 0.4),
      caps = o.caps ?? 'both';
    const p = [];
    const lo = caps === true || caps === 'both' || caps === 'bottom',
      hi = caps === true || caps === 'both' || caps === 'top';
    if (lo) p.push([0, 0], [r - bv, 0], [r, bv]);
    else p.push([r, 0]);
    if (hi) p.push([r2, h - bv], [Math.max(0, r2 - bv), h], [0, h]);
    else p.push([r2, h]);
    return this.lathe(mat, { ...o, profile: p, crease: o.crease ?? 0.5 });
  }
  sphere(mat, o) {
    const r = o.r,
      n = Math.max(6, o.rings || Math.round(6 + r * 14)),
      a0 = o.from ?? -Math.PI / 2,
      a1 = o.to ?? Math.PI / 2,
      sy = o.sy ?? 1,
      p = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      p.push([Math.max(0, Math.cos(a) * r), r * sy + Math.sin(a) * r * sy]);
    }
    return this.lathe(mat, { crease: 1.2, vseg: 99, ...o, profile: p });
  }
  /** Ring lying flat (axis = y) unless rotated. */
  torus(mat, o) {
    const p = [],
      n = o.tubeSeg || 10;
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI / 2 + (TAU * i) / n;
      p.push([o.R + Math.cos(a) * o.r, Math.sin(a) * o.r]);
    }
    return this.lathe(mat, { crease: 1.6, vseg: 99, ...o, profile: p });
  }

  /** Extrude an open or closed profile along a mostly horizontal path.
   *  Walk the path with the visible side on your RIGHT; profile runs bottom to top, x = how far it stands out. */
  sweep(mat, o) {
    const b = this._begin(mat, o),
      closed = !!o.closed,
      loop = !!o.loop,
      path = o.path,
      pr = o.profile,
      N = path.length,
      segs = loop ? N : N - 1;
    const crease = Math.cos(o.crease ?? 0.6),
      pn = [];
    const m = closed ? pr.length : pr.length - 1;
    for (let j = 0; j < m; j++) {
      const a = pr[j],
        c = pr[(j + 1) % pr.length],
        dx = c[0] - a[0],
        dy = c[1] - a[1],
        l = Math.hypot(dx, dy) || 1;
      pn.push([dy / l, -dx / l]);
    }
    const T = [],
      R = [];
    for (let i = 0; i < segs; i++) {
      const a = path[i],
        c = path[(i + 1) % N],
        t = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        l = Math.hypot(...t) || 1;
      t[0] /= l;
      t[1] /= l;
      t[2] /= l;
      T.push([...t, l]);
      const h = Math.hypot(t[0], t[2]) || 1;
      R.push([-t[2] / h, 0, t[0] / h]);
    }
    const mitre = (i, side) => {
      // offset direction at a path corner
      const cur = R[i],
        o2 = side < 0 ? (i > 0 ? R[i - 1] : loop ? R[segs - 1] : null) : i < segs - 1 ? R[i + 1] : loop ? R[0] : null;
      if (!o2) return cur;
      const dt = cur[0] * o2[0] + cur[2] * o2[2],
        k = 1 / Math.max(0.25, 1 + dt);
      return [(cur[0] + o2[0]) * k, 0, (cur[2] + o2[2]) * k];
    };
    let run = 0;
    const seg = o.seg ?? this.defaultSeg;
    for (let i = 0; i < segs; i++) {
      const A = path[i],
        C = path[(i + 1) % N],
        L = T[i][3],
        r0 = mitre(i, -1),
        r1 = mitre(i, 1),
        nr = R[i],
        n = Math.max(1, Math.ceil(L / seg - 0.001));
      let v = 0;
      const sm = (rr) => (o.smooth ? rr : nr);
      for (let j = 0; j < m; j++) {
        const p = pr[j],
          q = pr[(j + 1) % pr.length],
          cur = pn[j],
          lj = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (lj < 1e-6) continue;
        const av = (k) => {
          const w = closed ? pn[(k + m) % m] : pn[k];
          if (!w || w[0] * cur[0] + w[1] * cur[1] < crease) return cur;
          const x = w[0] + cur[0],
            y = w[1] + cur[1],
            l = Math.hypot(x, y) || 1;
          return [x / l, y / l];
        };
        const n0 = av(j - 1),
          n1 = av(j + 1);
        let pa = -1,
          pb = -1;
        for (let k = 0; k <= n; k++) {
          const t = k / n,
            rx = r0[0] + (r1[0] - r0[0]) * t,
            rz = r0[2] + (r1[2] - r0[2]) * t,
            x = A[0] + (C[0] - A[0]) * t,
            y = A[1] + (C[1] - A[1]) * t,
            z = A[2] + (C[2] - A[2]) * t;
          const N0 = sm(k === 0 ? r0 : r1);
          const ia = this._v(b, x + rx * p[0], y + p[1], z + rz * p[0], N0[0] * n0[0], n0[1], N0[2] * n0[0], run + L * t, v),
            ib = this._v(b, x + rx * q[0], y + q[1], z + rz * q[0], N0[0] * n1[0], n1[1], N0[2] * n1[0], run + L * t, v + lj);
          if (k) b.quad(pa, ia, ib, pb);
          pa = ia;
          pb = ib;
        }
        v += lj;
      }
      run += L;
    }
    if (closed && o.caps !== false && !loop)
      for (const end of [0, 1]) {
        const i = end ? segs - 1 : 0,
          P = end ? path[N - 1] : path[0],
          t = T[i],
          s = end ? 1 : -1;
        const tri = THREE.ShapeUtils.triangulateShape(
          pr.map((q) => new THREE.Vector2(q[0], q[1])),
          [],
        );
        const ids = pr.map((q) => this._v(b, P[0] + R[i][0] * q[0], P[1] + q[1], P[2] + R[i][2] * q[0], t[0] * s, t[1] * s, t[2] * s, q[0], q[1]));
        // profile is counter-clockwise in (right, up); seen from the far end that is clockwise
        for (const f of tri)
          if (s > 0) b.tri(ids[f[0]], ids[f[2]], ids[f[1]]);
          else b.tri(ids[f[0]], ids[f[1]], ids[f[2]]);
      }
    this._end();
    return this;
  }

  /** Round pipe through points, with bent elbows. */
  tube(mat, o) {
    const b = this._begin(mat, o),
      r = o.r,
      rad = o.radial || Math.max(6, Math.min(20, Math.round(8 + r * 40))),
      bend = o.bend ?? Math.max(r * 2.2, 0.05),
      pts = [],
      src = o.path.map((p) => new THREE.Vector3(...p));
    for (let i = 0; i < src.length; i++) {
      if (i === 0 || i === src.length - 1 || bend <= 0) {
        pts.push(src[i].clone());
        continue;
      }
      const p = src[i],
        a = src[i - 1].clone().sub(p),
        c = src[i + 1].clone().sub(p),
        la = a.length(),
        lc = c.length();
      a.normalize();
      c.normalize();
      if (a.dot(c) < -0.999) {
        pts.push(p.clone());
        continue;
      }
      const k = Math.min(bend, la * 0.49, lc * 0.49),
        A = p.clone().addScaledVector(a, k),
        C = p.clone().addScaledVector(c, k),
        n = this.detail ? 6 : 3;
      for (let q = 0; q <= n; q++) {
        const t = q / n,
          u = 1 - t;
        pts.push(
          new THREE.Vector3()
            .addScaledVector(A, u * u)
            .addScaledVector(p, 2 * u * t)
            .addScaledVector(C, t * t),
        );
      }
    }
    const seg = o.seg ?? this.defaultSeg * 1.5,
      P = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const L = pts[i].distanceTo(pts[i - 1]),
        n = Math.max(1, Math.ceil(L / seg - 0.001));
      for (let q = 1; q <= n; q++) P.push(pts[i - 1].clone().lerp(pts[i], q / n));
    }
    const tan = (i) => {
      const a = P[Math.max(0, i - 1)],
        c = P[Math.min(P.length - 1, i + 1)];
      return c.clone().sub(a).normalize();
    };
    let t0 = tan(0),
      nrm = Math.abs(t0.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    nrm.sub(t0.clone().multiplyScalar(nrm.dot(t0))).normalize();
    const rep = Math.max(1, Math.round((TAU * r) / this._tile)) * this._tile;
    let prev = null,
      len = 0,
      bi = new THREE.Vector3();
    for (let i = 0; i < P.length; i++) {
      const t = tan(i);
      if (i) {
        nrm.sub(t.clone().multiplyScalar(nrm.dot(t))).normalize();
        len += P[i].distanceTo(P[i - 1]);
      }
      bi.crossVectors(t, nrm);
      const ring = [],
        R = typeof o.taper === 'function' ? r * o.taper(i / (P.length - 1)) : r;
      for (let k = 0; k <= rad; k++) {
        const a = (TAU * k) / rad,
          c = Math.cos(a),
          s = Math.sin(a),
          x = nrm.x * c + bi.x * s,
          y = nrm.y * c + bi.y * s,
          z = nrm.z * c + bi.z * s;
        ring.push(this._v(b, P[i].x + x * R, P[i].y + y * R, P[i].z + z * R, x, y, z, (rep * k) / rad, len));
      }
      if (prev) for (let k = 0; k < rad; k++) b.quad(prev[k], prev[k + 1], ring[k + 1], ring[k]);
      if (o.caps && (i === 0 || i === P.length - 1)) {
        const s = i ? 1 : -1,
          c0 = this._v(b, P[i].x, P[i].y, P[i].z, t.x * s, t.y * s, t.z * s, 0, 0),
          rr = [];
        for (let k = 0; k <= rad; k++) {
          const a = (TAU * k) / rad,
            c = Math.cos(a),
            q = Math.sin(a);
          rr.push(
            this._v(
              b,
              P[i].x + (nrm.x * c + bi.x * q) * R,
              P[i].y + (nrm.y * c + bi.y * q) * R,
              P[i].z + (nrm.z * c + bi.z * q) * R,
              t.x * s,
              t.y * s,
              t.z * s,
              c * R,
              q * R,
            ),
          );
        }
        for (let k = 0; k < rad; k++)
          if (s > 0) b.tri(c0, rr[k], rr[k + 1]);
          else b.tri(c0, rr[k + 1], rr[k]);
      }
      prev = ring;
    }
    this._end();
    return this;
  }

  /** Flat polygon [[x,y],...] (counter-clockwise, facing +z) given thickness `d` along z. */
  extrude(mat, o) {
    const b = this._begin(mat, o),
      P = o.shape,
      d = o.d,
      bv = o.bevel ?? 0.006,
      z0 = o.center ? -d / 2 : 0,
      z1 = z0 + d,
      n = P.length;
    const tri = THREE.ShapeUtils.triangulateShape(
      P.map((q) => new THREE.Vector2(q[0], q[1])),
      [],
    );
    const inset = P.map((q, i) => {
      const a = P[(i + n - 1) % n],
        c = P[(i + 1) % n],
        e = [q[0] - a[0], q[1] - a[1]],
        f = [c[0] - q[0], c[1] - q[1]],
        le = Math.hypot(...e) || 1,
        lf = Math.hypot(...f) || 1,
        n0 = [e[1] / le, -e[0] / le],
        n1 = [f[1] / lf, -f[0] / lf],
        k = bv / Math.max(0.35, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
      return [q[0] - (n0[0] + n1[0]) * k, q[1] - (n0[1] + n1[1]) * k];
    });
    const uf = this._planar(0, 0, 1),
      front = inset.map((q) => {
        const t = uf(q[0], q[1], z1);
        return this._v(b, q[0], q[1], z1, 0, 0, 1, t[0], t[1]);
      });
    const back =
      o.back === false
        ? null
        : inset.map((q) => {
            const t = uf(q[0], q[1], z0);
            return this._v(b, q[0], q[1], z0, 0, 0, -1, t[0], t[1]);
          });
    for (const f of tri) {
      b.tri(front[f[0]], front[f[1]], front[f[2]]);
      if (back) b.tri(back[f[0]], back[f[2]], back[f[1]]);
    }
    const smooth = Math.cos(o.crease ?? 0.45),
      en = P.map((q, i) => {
        const c = P[(i + 1) % n],
          f = [c[0] - q[0], c[1] - q[1]],
          l = Math.hypot(...f) || 1;
        return [f[1] / l, -f[0] / l, l];
      });
    let run = 0;
    for (let i = 0; i < n; i++) {
      const a = P[i],
        c = P[(i + 1) % n],
        N = en[i],
        pv = en[(i + n - 1) % n],
        nx = en[(i + 1) % n];
      const av = (m) => {
        if (m[0] * N[0] + m[1] * N[1] < smooth) return N;
        const x = m[0] + N[0],
          y = m[1] + N[1],
          l = Math.hypot(x, y) || 1;
        return [x / l, y / l];
      };
      const n0 = av(pv),
        n1 = av(nx);
      const p0 = this._v(b, a[0], a[1], z0 + bv, n0[0], n0[1], 0, run, z0),
        p1 = this._v(b, c[0], c[1], z0 + bv, n1[0], n1[1], 0, run + N[2], z0),
        p2 = this._v(b, c[0], c[1], z1 - bv, n1[0], n1[1], 0, run + N[2], z1),
        p3 = this._v(b, a[0], a[1], z1 - bv, n0[0], n0[1], 0, run, z1);
      b.quad(p0, p1, p2, p3);
      b.quad(p3, p2, front[(i + 1) % n], front[i]);
      if (back) b.quad(back[i], back[(i + 1) % n], p1, p0);
      run += N[2];
    }
    this._end();
    return this;
  }

  /** Four corners, counter-clockwise from the visible side; split into nu x nv. */
  quad(mat, o) {
    const [A, B, C, D] = o.p,
      b = this._begin(mat, o),
      seg = o.seg ?? this.defaultSeg,
      L = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const nu = o.nu || Math.max(1, Math.ceil(Math.max(L(A, B), L(D, C)) / seg - 0.001)),
      nv = o.nv || Math.max(1, Math.ceil(Math.max(L(A, D), L(B, C)) / seg - 0.001));
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
      v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
    if (Math.hypot(...v) < 1e-6) {
      v[0] = C[0] - B[0];
      v[1] = C[1] - B[1];
      v[2] = C[2] - B[2];
    }
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      l = Math.hypot(...n) || 1;
    n[0] /= l;
    n[1] /= l;
    n[2] /= l;
    const uf = this._planar(...n),
      ids = [];
    for (let i = 0; i <= nu; i++) {
      const s = i / nu,
        row = [];
      for (let j = 0; j <= nv; j++) {
        const t = j / nv,
          p = [0, 1, 2].map((k) => (A[k] * (1 - s) + B[k] * s) * (1 - t) + (D[k] * (1 - s) + C[k] * s) * t);
        if (o.uv01) row.push(this._v(b, ...p, ...n, o.uv01[0] + (o.uv01[2] - o.uv01[0]) * s, o.uv01[1] + (o.uv01[3] - o.uv01[1]) * t, true));
        else {
          const w = uf(...p);
          row.push(this._v(b, ...p, ...n, w[0], w[1]));
        }
      }
      ids.push(row);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) b.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]);
    this._end();
    return this;
  }

  /** Any indexed triangle soup in local space. */
  mesh(mat, o) {
    const b = this._begin(mat, o),
      n = o.pos.length / 3,
      base = b.nv;
    for (let i = 0; i < n; i++)
      this._v(
        b,
        o.pos[i * 3],
        o.pos[i * 3 + 1],
        o.pos[i * 3 + 2],
        o.nor[i * 3],
        o.nor[i * 3 + 1],
        o.nor[i * 3 + 2],
        o.uv ? o.uv[i * 2] : 0,
        o.uv ? o.uv[i * 2 + 1] : 0,
        !!o.rawUV,
      );
    for (let i = 0; i < o.idx.length; i += 3) b.tri(base + o.idx[i], base + o.idx[i + 1], base + o.idx[i + 2]);
    this._end();
    return this;
  }

  // ---- emissive bits --------------------------------------------------------
  /** Lamp surface. shape: 'box'|'cyl'|'sphere'|... with that primitive's options. group 0 main, 1 alert, 2 always on. */
  glow(shape, o) {
    return this[shape]('glow', { bevel: 0, ...o, gloss: clamp((o.power ?? 4) / 16) * 2, ex: [o.group ?? 0, o.flicker ?? 0, o.pulse ?? 0, 0] });
  }
  /** Animated instrument face on a quad. kind: see SCREENS in materials.js. */
  screen(o) {
    const [w, h] = o.size;
    const r = { at: o.at, rot: o.rot, ry: o.ry };
    return this.quad('screen', {
      ...r,
      tint: o.tint || 'mustard',
      gloss: clamp((o.power ?? 1.6) / 16) * 2,
      ex: [
        o.kind || 0,
        o.seed ?? Math.abs(Math.sin((o.at?.[0] || 0) * 12.9 + (o.at?.[2] || 0) * 78.2 + (o.at?.[1] || 0) * 37.7)) * 97,
        w / h,
        o.param || 0,
      ],
      p: [
        [-w / 2, 0, 0],
        [w / 2, 0, 0],
        [w / 2, h, 0],
        [-w / 2, h, 0],
      ],
      nu: 1,
      nv: 1,
      uv01: [0, 0, 1, 1],
    });
  }

  // ---- colliders & lights ---------------------------------------------------
  _solidBox(x, y, z, H, o) {
    const e = this.L,
      c = this.world(x, y, z),
      sc = Math.hypot(e[0], e[1], e[2]);
    const ax = [this.worldDir(1, 0, 0), this.worldDir(0, 1, 0), this.worldDir(0, 0, 1)];
    const rec = {
      type: 'box',
      c,
      h: [H[0] * sc, H[1] * sc, H[2] * sc],
      ax,
      cell: this.cell,
      tag: o.tag || null,
      see: !!o.see,
      soft: !!o.soft,
      noNav: !!o.noNav,
      surf: o.surf || null,
    };
    if (o.ghost) this.occluders.push(rec);
    else {
      this.colliders.push(rec);
      if (!o.see && !o.noBake) this.occluders.push(rec);
    }
    return rec;
  }
  _solidCyl(x, y, z, r, h, o) {
    const e = this.L,
      sc = Math.hypot(e[0], e[1], e[2]),
      c = this.world(x, y + h / 2, z);
    const rec = {
      type: 'cyl',
      c,
      r: r * sc,
      hh: (h * sc) / 2,
      cell: this.cell,
      tag: o.tag || null,
      see: !!o.see,
      soft: !!o.soft,
      noNav: !!o.noNav,
      surf: o.surf || null,
    };
    this.colliders.push(rec);
    if (!o.see && !o.noBake) this.occluders.push(rec);
    return rec;
  }
  /** Invisible collider. see:true lets sight and light through (glass, railings). shot:false lets bullets through too. */
  wall(o) {
    const prev = this.L;
    if (o.at || o.ry || o.rot) {
      const a = o.at || [0, 0, 0],
        r = o.rot || [0, o.ry || 0, 0];
      _e.set(r[0], r[1], r[2], 'YXZ');
      _q.setFromEuler(_e);
      _m.compose(_p.set(a[0], a[1], a[2]), _q, _s.set(1, 1, 1));
      this.L = new THREE.Matrix4().multiplyMatrices(this.frame, _m).elements;
    }
    const [w, h, d] = o.size,
      rec = this._solidBox(0, h / 2, 0, [w / 2, h / 2, d / 2], o);
    if (o.shot === false) rec.noShot = true;
    this.L = prev;
    return rec;
  }
  /** Static light for the bake. type: 'point' | 'spot' | 'tube' | 'rect'. group 'main' | 'alert'. */
  light(o) {
    const L = { type: 'point', group: 'main', power: 6, range: 9, size: 0.15, ...o, color: toColor(o.color ?? 'cream'), cell: this.cell };
    L.pos = this.world(...(o.at || [0, 0, 0]));
    if (o.to) L.pos2 = this.world(...o.to);
    if (o.dir) L.dir = this.worldDir(...o.dir);
    if (L.type === 'rect') {
      L.u = this.worldDir(...(o.u || [1, 0, 0]));
      L.w = o.w || 1;
      L.h = o.h || 1;
    }
    this.lights.push(L);
    return L;
  }
  stats() {
    let v = 0,
      t = 0,
      n = 0;
    for (const c of this.cells.values())
      for (const b of c.values()) {
        v += b.nv;
        t += b.ni / 3;
        n++;
      }
    return { verts: v, tris: t, meshes: n, colliders: this.colliders.length, lights: this.lights.length };
  }
}

/** Material response per name for one-draw-call models (actors, weapons, props that move). */
export const MODEL_MATS = {
  // rough, metal, glow, weave
  enamel: [0.36, 0.0, 0, 0],
  steel: [0.4, 0.95, 0, 0],
  brass: [0.27, 1.0, 0, 0],
  iron: [0.56, 0.35, 0, 0],
  rubber: [0.86, 0.0, 0, 0],
  leather: [0.5, 0.0, 0, 0.35],
  cloth: [0.94, 0.0, 0, 1],
  felt: [0.98, 0.0, 0, 1.0],
  skin: [0.62, 0.0, 0, 0],
  glass: [0.06, 0.2, 0, 0],
  walnut: [0.28, 0.0, 0, 0],
  glowing: [0.5, 0.0, 1, 0],
  hull: [0.55, 0.4, 0, 0],
  plate: [0.5, 0.2, 0, 0],
};
// Models have no paint textures, so each material brings its own colour unless a tint is given.
const MODEL_TINT = {
  steel: 0xa9a8a3,
  brass: 0xcfa45a,
  iron: 0x6f6c67,
  rubber: 0x2b2927,
  leather: 0x6a3b2a,
  cloth: 0xc9c2b4,
  felt: 0x4b4a68,
  skin: 0xc98f6b,
  glass: 0x20302e,
  walnut: 0x6b452b,
  glowing: 0xffd9a0,
  hull: 0xb5ada0,
  plate: 0xbdb8ae,
};
/**
 * Same primitives, but everything lands in one bucket with material response stored per vertex.
 * Models that bend call startSkin() first; after that every vertex also gets up to four bones:
 *   mb.hangOn(3, (b) => b.box(...))                      // rigid: all of it follows bone 3
 *   mb.hangOn((x, y, z, out) => { ... }, (b) => ...)     // soft: fill out with [bone, weight, bone, weight, ...]
 * The point handed to the function is where the vertex ends up in the finished model.
 */
export class ModelBuilder extends Builder {
  constructor(o = {}) {
    super({ tileOf: () => 0.5, seg: 99, ...o });
    this.extraFor = new Set(['model']);
    this.bone = 0;
    this.boneFn = null;
    this.skin = null;
  }
  /** Begin collecting bone weights (rigid models never pay for them). */
  startSkin() {
    this.skin = { i: new Uint8Array(1024), w: new Uint8Array(1024), out: new Float32Array(8) };
    return this;
  }
  hangOn(bone, fn) {
    const was = [this.bone, this.boneFn];
    if (typeof bone === 'function') this.boneFn = bone;
    else [this.bone, this.boneFn] = [bone, null];
    try {
      fn(this);
    } finally {
      [this.bone, this.boneFn] = was;
    }
    return this;
  }
  _v(b, x, y, z, nx, ny, nz, u, v, raw) {
    const i = super._v(b, x, y, z, nx, ny, nz, u, v, raw);
    if (this.skin) this._weigh(b, i);
    return i;
  }
  /** Store one vertex's bones as bytes that add up to exactly 255, so nothing drifts off its skeleton. */
  _weigh(b, i) {
    const s = this.skin,
      k = i * 4;
    if (k + 4 > s.i.length)
      for (const a of ['i', 'w']) {
        const n = new Uint8Array(s[a].length * 2);
        n.set(s[a]);
        s[a] = n;
      }
    if (!this.boneFn) {
      s.i[k] = this.bone;
      s.w[k] = 255;
      return;
    }
    const o = s.out.fill(0);
    this.boneFn(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2], o);
    const sum = o[1] + o[3] + o[5] + o[7] || 1;
    let left = 255,
      top = 0;
    for (let q = 0; q < 4; q++) {
      const w = Math.min(left, Math.round((o[q * 2 + 1] / sum) * 255));
      s.i[k + q] = o[q * 2];
      s.w[k + q] = w;
      left -= w;
      if (w > s.w[k + top]) top = q;
    }
    s.w[k + top] += left;
  }
  bucket() {
    return super.bucket('model');
  }
  _paint(mat, tint) {
    return toColor(tint === 'brass' ? MODEL_TINT.brass : (tint ?? MODEL_TINT[mat]));
  }
  _ex4(mat, o) {
    const m = MODEL_MATS[mat];
    if (!m) throw new Error(`No model material "${mat}"`);
    this._ex = [clamp(m[0] * (o.gloss ?? 1), 0.04, 1), o.metal ?? m[1], m[2] ? (o.power ?? 4) : 0, m[3]];
  }
  /** Finish as a BufferGeometry with position, normal, uv, color, aMat (and skinIndex, skinWeight). */
  geometry() {
    const b = super.bucket('model');
    return bucketGeometry(b, 'aMat', this.skin);
  }
}

export function bucketGeometry(b, exName = 'aEx', skin = null) {
  const g = new THREE.BufferGeometry(),
    n = b.nv;
  g.setAttribute('position', new THREE.BufferAttribute(b.pos.slice(0, n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(b.nor.slice(0, n * 4), 4, true));
  g.setAttribute('uv', new THREE.BufferAttribute(b.uv.slice(0, n * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(b.col.slice(0, n * 4), 4, true));
  if (b.ex) g.setAttribute(exName, new THREE.BufferAttribute(b.ex.slice(0, n * 4), 4));
  if (skin) {
    g.setAttribute('skinIndex', new THREE.BufferAttribute(skin.i.slice(0, n * 4), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(skin.w.slice(0, n * 4), 4, true));
  }
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(b.idx.subarray(0, b.ni)) : b.idx.slice(0, b.ni), 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

// Sculpting tools for people: lofted tubes, skins pulled over a distance field, and shade baked into the paint.
import * as THREE from 'three';
import { ModelBuilder, MODEL_MATS, bucketGeometry, toColor } from '../../gfx/builder.js';
import { TAU, clamp, lerp } from '../../core/util.js';
import { BONES, I } from '../body/rig.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** The same bone on the other side. */
const OTHER = BONES.map((n) => (n.endsWith('L') ? I[n.slice(0, -1) + 'R'] : n.endsWith('R') ? I[n.slice(0, -1) + 'L'] : I[n]));
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

// ---- curves --------------------------------------------------------------------------------------
/** Smooth curve through keys that never overshoots them. keys: [[t, a, b, …], …] Returns fn(t, k) for column k. */
export function curve(keys) {
  const n = keys.length;
  const m = keys[0].length - 1;
  const tan = keys.map(() => new Array(m).fill(0));
  for (let k = 0; k < m; k++) {
    const d = [];
    for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][k + 1] - keys[i][k + 1]) / (keys[i + 1][0] - keys[i][0] || 1e-9));
    for (let i = 0; i < n; i++) {
      if (i === 0) tan[i][k] = d[0] || 0;
      else if (i === n - 1) tan[i][k] = d[n - 2];
      else
        tan[i][k] =
          d[i - 1] * d[i] <= 0 ? 0 : (3 * d[i - 1] * d[i]) / (d[i - 1] + d[i] + Math.max(d[i - 1], d[i], -d[i - 1], -d[i]) * Math.sign(d[i]));
    }
  }
  return (t, k = 0) => {
    if (t <= keys[0][0]) return keys[0][k + 1];
    if (t >= keys[n - 1][0]) return keys[n - 1][k + 1];
    let i = 0;
    while (i < n - 2 && t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0];
    const u = (t - keys[i][0]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      keys[i][k + 1] * (2 * u3 - 3 * u2 + 1) +
      tan[i][k] * h * (u3 - 2 * u2 + u) +
      keys[i + 1][k + 1] * (3 * u2 - 2 * u3) +
      tan[i + 1][k] * h * (u3 - u2)
    );
  };
}
/** 0 below a, 1 above b, eased between. */
export const ease = (a, b, v) => {
  const t = clamp((v - a) / (b - a || 1e-9));
  return t * t * (3 - 2 * t);
};
/** A soft hump of width w centred on c. */
export const hump = (v, c, w) => {
  const t = clamp(1 - Math.abs(v - c) / w);
  return t * t * (3 - 2 * t);
};
/** Signed difference of two angles. */
export const turnTo = (a, b) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

// ---- the builder ---------------------------------------------------------------------------------
/**
 * ModelBuilder that remembers which pot of paint each vertex came from, so one sculpture can be painted many ways,
 * and bakes soft shade into the corners. Tints are names from the look's paint box first, then the station's chart.
 */
export class Sculpt extends ModelBuilder {
  constructor(o = {}) {
    super(o);
    this.startSkin();
    this.fine = o.detail ? 1 : 0;
    this.thrift = o.thrift ?? 0; // 0..1: how far the finer model leans toward the plainer one
    this.pots = [];
    this.potOf = new Map();
    this.pot = 0;
    this.shade = 1;
    this.pot2 = 0;
    this.mixK = 0;
    this.slot = new Uint8Array(1024);
    this.slot2 = new Uint8Array(1024);
    this.mixes = new Float32Array(1024);
    this.tone = new Float32Array(1024);
    this.groups = []; // ranges of vertices that get their own, finer shade pass
    this.mirrored = false;
  }
  /** Pick a count for the current detail: full, or thinned for small machines. */
  n(high, low = Math.max(3, Math.round(high * 0.62))) {
    return this.fine ? Math.round(high + (low - high) * this.thrift) : low;
  }
  _paint(mat, tint) {
    const key = tint ?? mat;
    if (!this.potOf.has(key)) {
      this.potOf.set(key, this.pots.length);
      this.pots.push({ key, mat, base: super._paint(mat, typeof key === 'string' && key.startsWith('@') ? null : tint) });
    }
    this.pot = this.potOf.get(key);
    return this.pots[this.pot].base;
  }
  _ex4(mat, o) {
    super._ex4(mat, o);
    if (o.weave !== undefined) this._ex[3] = o.weave;
    else if (mat === 'leather') this._ex[3] = 0;
    this.shade = o.shade ?? 1;
  }
  /** Switch paint half way through a piece. */
  use(mat, tint, o = {}) {
    this._paint(mat, tint);
    this._ex4(mat, o);
  }
  /** Stir some of another pot into the next vertex only. */
  mix(tint, k) {
    const was = this.pot;
    const ex = this._ex;
    this._paint('skin', tint);
    this.pot2 = this.pot;
    this.mixK = k;
    this.pot = was;
    this._ex = ex;
  }
  _v(b, x, y, z, nx, ny, nz, u, v, raw) {
    const i = super._v(b, x, y, z, nx, ny, nz, u, v, raw);
    if (i >= this.slot.length)
      for (const [k, C] of [
        ['slot', Uint8Array],
        ['slot2', Uint8Array],
        ['mixes', Float32Array],
        ['tone', Float32Array],
      ]) {
        const n = new C(this[k].length * 2);
        n.set(this[k]);
        this[k] = n;
      }
    this.slot[i] = this.pot;
    this.tone[i] = this.shade;
    this.slot2[i] = this.pot2;
    this.mixes[i] = this.mixK;
    this.mixK = 0;
    return i;
  }
  /** Build the left-hand side with fn, then the same thing in a mirror for the right. */
  both(fn) {
    fn(this, 1);
    const b = super.bucket('model');
    const n0 = b.ni;
    this.mirrored = true;
    this.frameAt(new THREE.Matrix4().makeScale(-1, 1, 1), () => fn(this, -1));
    this.mirrored = false;
    for (let i = n0; i < b.ni; i += 3) [b.idx[i + 1], b.idx[i + 2]] = [b.idx[i + 2], b.idx[i + 1]];
    return this;
  }
  _weigh(b, i) {
    if (!this.mirrored) return super._weigh(b, i);
    // weights are asked for on the left and handed to the right
    b.pos[i * 3] *= -1;
    super._weigh(b, i);
    b.pos[i * 3] *= -1;
    const s = this.skin.i;
    for (let q = i * 4; q < i * 4 + 4; q++) s[q] = OTHER[s[q]];
  }
  get count() {
    return super.bucket('model').nv;
  }
  /** Work inside a frame given by a Matrix4. */
  frameAt(m, fn) {
    const prev = this.frame;
    this.frame = prev.clone().multiply(m);
    this.L = this.frame.elements;
    try {
      fn(this);
    } finally {
      this.frame = prev;
      this.L = prev.elements;
    }
    return this;
  }
  /** Hang everything fn builds, rigidly, from whatever the cloth at point p hangs from. */
  pin(fnWeights, p, fn) {
    const o = new Float32Array(8);
    const w = this.frame.elements;
    const x = w[0] * p[0] + w[4] * p[1] + w[8] * p[2] + w[12];
    const y = w[1] * p[0] + w[5] * p[1] + w[9] * p[2] + w[13];
    const z = w[2] * p[0] + w[6] * p[1] + w[10] * p[2] + w[14];
    fnWeights(x, y, z, o);
    return this.hangOn((a, b, c, out) => out.set(o), fn);
  }

  // ---- grids ---------------------------------------------------------------------------------------
  /**
   * Skin over a grid of points: P[row][col] = [x,y,z]. Normals follow the grid. o: { wrap, uv:[su,sv], flip, paint(r,c) -> shade, skip(r,c) }
   * `at(r, c)` may set per-vertex paint through this.use().
   */
  grid(mat, P, o = {}) {
    const b = this._begin(mat, o);
    const R = P.length;
    const C = P[0].length;
    const wrap = o.wrap;
    const s = o.flip ? -1 : 1;
    const ids = [];
    let v = 0;
    for (let r = 0; r < R; r++) {
      const row = [];
      const a = P[Math.max(0, r - 1)];
      const z = P[Math.min(R - 1, r + 1)];
      if (r) v += dist(P[r][0], P[r - 1][0]);
      let u = 0;
      for (let c = 0; c < C; c++) {
        const p = P[r][c];
        const l = c ? P[r][c - 1] : wrap ? P[r][C - 2] : p;
        const q = c < C - 1 ? P[r][c + 1] : wrap ? P[r][1] : p;
        if (c) u += dist(p, P[r][c - 1]);
        let n = o.normal?.(r, c, p) || cross3(q, l, z[c], a[c], s);
        if (!n) n = o.pole || [0, 1, 0];
        if (o.paint) this.shade = o.paint(r, c, p) ?? 1;
        row.push(this._v(b, p[0], p[1], p[2], n[0], n[1], n[2], o.rep ? (o.rep * c) / (C - 1) : u, v));
      }
      ids.push(row);
    }
    for (let r = 0; r < R - 1; r++)
      for (let c = 0; c < C - 1; c++) {
        if (o.skip?.(r, c)) continue;
        const [i, j, k, l] = [ids[r][c], ids[r][c + 1], ids[r + 1][c + 1], ids[r + 1][c]];
        if (s > 0) b.quad(i, j, k, l);
        else b.quad(i, l, k, j);
      }
    this._end();
    this.shade = 1;
    return ids;
  }

  /**
   * Tube through cross-sections. keys: [{ at:[x,y,z], w, f, k, n, sub }] bottom to top, or along a limb.
   *   w half width, f depth in front, k depth behind (default f), n squareness (2 round, 4 boxy), sub = rows to the next key
   * o: { flat (sections stay level), front:[x,y,z] (which way is "in front"), cols, arc:[from,to] (radians, 0 = front, + = left hand),
   *      push(a, t, p) -> metres outwards, paint(a, t) -> shade, caps:[bool,bool], lip:[start, end] thickness of a turned edge, inside }
   * Returns the Loft, which can be asked for points on its surface afterwards.
   */
  loft(mat, keys, o = {}) {
    const L = new Loft(keys, o);
    const cols = Array.isArray(o.cols) ? o.cols : null;
    const nc = cols ? cols.length - 1 : o.cols || this.n(16);
    const [a0, a1] = o.arc || [-Math.PI, Math.PI];
    const full = a1 - a0 > TAU - 1e-4;
    // level sections stacked downwards wind the other way round
    if (o.flat && keys.at(-1).at[1] < keys[0].at[1]) o = { ...o, flip: !o.flip };
    const ts = [];
    for (let i = 0; i < keys.length - 1; i++) {
      const sub = Math.max(1, this.fine ? (keys[i].sub ?? o.sub ?? 2) : Math.round((keys[i].sub ?? o.sub ?? 2) * 0.55));
      for (let q = 0; q < sub; q++) ts.push(i + q / sub);
    }
    ts.push(keys.length - 1);
    const ang = (c) => (cols ? cols[c] : a0 + ((a1 - a0) * c) / nc);
    const P = [];
    const T = [];
    const lip = o.lip || [];
    const edge = (t, dir, thick) => {
      // a hem: over the edge and back up inside, so cloth looks as thick as it is
      const rows = [[], []];
      for (let c = 0; c <= nc; c++) {
        const a = ang(c);
        rows[0].push(L.point(a, t, -thick));
        const p = L.point(a, t - dir * (o.lipDeep ?? 0.05), -thick * 1.25);
        rows[1].push(p);
      }
      return rows;
    };
    if (lip[0]) {
      const [x, y] = edge(0, -1, lip[0]);
      P.push(y, x);
      T.push(-2, -1);
    }
    for (const t of ts) {
      P.push(Array.from({ length: nc + 1 }, (_, c) => L.point(ang(c), t, 0)));
      T.push(t);
    }
    if (lip[1]) {
      const [x, y] = edge(keys.length - 1, 1, lip[1]);
      P.push(x, y);
      T.push(-1, -2);
    }
    const ids = this.grid(mat, P, {
      ...o,
      wrap: full,
      rep: o.rep ?? L.girth,
      paint: (r, c) => (T[r] === -2 ? 0.25 : T[r] === -1 ? 0.7 : 1) * (o.paint?.(ang(c), Math.max(0, T[r])) ?? 1),
    });
    const caps = o.caps || [];
    for (const e of [0, 1])
      if (caps[e]) {
        const ring = P[e ? P.length - 1 : 0];
        const up = o.flat && o.flip ? -1 : 1;
        const n = L.axis(e ? keys.length - 1 : 0).map((v) => (e ? v : -v) * up);
        this.cap(mat, ring, n, { ...o, dome: caps[e] === true ? 0 : caps[e], end: up > 0 ? e : !e });
      }
    L.ids = ids;
    return L;
  }
  /** Close a ring of points; dome > 0 rounds it out along n. */
  cap(mat, ring, n, o = {}) {
    const b = this._begin(mat, o);
    const m = ring.length - 1;
    const c = [0, 0, 0];
    for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) c[k] += ring[i][k] / m;
    const d = o.dome || 0;
    const top = this._v(b, c[0] + n[0] * d, c[1] + n[1] * d, c[2] + n[2] * d, n[0], n[1], n[2], 0, 0);
    const ids = ring.map((p) => {
      const e = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
      const l = Math.hypot(...e) || 1;
      const k = d ? 0.75 : 0;
      return this._v(b, ...p, n[0] + (e[0] / l) * k, n[1] + (e[1] / l) * k, n[2] + (e[2] / l) * k, e[0], e[1] + e[2]);
    });
    for (let i = 0; i < m; i++) {
      if (o.end) b.tri(top, ids[i], ids[i + 1]);
      else b.tri(top, ids[i + 1], ids[i]);
    }
    this._end();
  }

  // ---- finishing -----------------------------------------------------------------------------------
  /** Everything fn builds is shaded against itself at a finer scale (heads, hands). size = voxel edge in metres. */
  group(size, fn, strength) {
    const a = this.count;
    fn(this);
    this.groups.push({ a, b: this.count, size, strength });
    return this;
  }
  finish(o = {}) {
    const b = super.bucket('model');
    const n = b.nv;
    const ao = new Float32Array(n).fill(1);
    if (o.ao !== false) {
      soften(b, 0, n, 0.026, ao, o.strength ?? 0.8);
      for (const g of this.groups) soften(b, g.a, g.b, g.size, ao, g.strength ?? 0.8);
      spread(b, ao);
    }
    // turn round to face -z
    for (let i = 0; i < n; i++) {
      b.pos[i * 3] = -b.pos[i * 3];
      b.pos[i * 3 + 2] = -b.pos[i * 3 + 2];
      b.nor[i * 4] = -b.nor[i * 4];
      b.nor[i * 4 + 2] = -b.nor[i * 4 + 2];
    }
    const g = bucketGeometry(b, 'aMat', this.skin);
    g.deleteAttribute('color');
    const cut = (a) => a.slice(0, n);
    const paint = { slot: cut(this.slot), slot2: cut(this.slot2), mix: cut(this.mixes), tone: cut(this.tone) };
    return { geometry: g, ...paint, ao, pots: this.pots, tris: b.ni / 3, verts: n };
  }
}

/** One set of clothes and skin tones for a finished sculpture. paints: { potName: colour } */
export function paintOver(model, paints = {}) {
  const g = new THREE.BufferGeometry();
  for (const k of Object.keys(model.geometry.attributes)) g.setAttribute(k, model.geometry.attributes[k]);
  g.setIndex(model.geometry.index);
  g.boundingSphere = model.geometry.boundingSphere;
  g.boundingBox = model.geometry.boundingBox;
  const pal = model.pots.map((p) => {
    const c = paints[p.key] !== undefined ? toColor(paints[p.key]) : p.base;
    return { r: c[0], g: c[1], b: c[2], skin: p.mat === 'skin' };
  });
  const n = model.slot.length;
  const col = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const p = pal[model.slot[i]];
    const q = pal[model.slot2[i]];
    const k = model.mix[i];
    const t = model.tone[i];
    const a = model.ao[i];
    // light that gets lost in skin comes back red; in cloth it just gets dark
    col[i * 4] = Math.sqrt(clamp(lerp(p.r, q.r, k) * t * lerp(1, a, p.skin ? 0.72 : 0.95))) * 255;
    col[i * 4 + 1] = Math.sqrt(clamp(lerp(p.g, q.g, k) * t * lerp(1, a, 0.97))) * 255;
    col[i * 4 + 2] = Math.sqrt(clamp(lerp(p.b, q.b, k) * t * a)) * 255;
    col[i * 4 + 3] = 255;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
  return g;
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Normal from two differences: along columns (q - l) and rows (z - a). */
function cross3(q, l, z, a, s) {
  const ux = q[0] - l[0];
  const uy = q[1] - l[1];
  const uz = q[2] - l[2];
  const vx = z[0] - a[0];
  const vy = z[1] - a[1];
  const vz = z[2] - a[2];
  const x = uy * vz - uz * vy;
  const y = uz * vx - ux * vz;
  const w = ux * vy - uy * vx;
  const d = Math.hypot(x, y, w);
  return d > 1e-12 ? [(s * x) / d, (s * y) / d, (s * w) / d] : null;
}

/** The surface behind Sculpt.loft: ask it for points to hang buttons, straps and pockets on. */
export class Loft {
  constructor(keys, o = {}) {
    this.keys = keys;
    this.o = o;
    const cols = ['w', 'f', 'k', 'n', 'x', 'y', 'z', 'yaw', 'tip', 'lean'];
    this.c = curve(
      keys.map((k, i) => [i, k.w, k.f ?? k.w, k.k ?? k.f ?? k.w, k.n ?? 2, k.at[0], k.at[1], k.at[2], k.yaw || 0, k.tip || 0, k.lean || 0]),
    );
    this.i = Object.fromEntries(cols.map((n, i) => [n, i]));
    this.front = o.front || [0, 0, 1];
    let g = 0;
    for (const k of keys) g += TAU * Math.sqrt((k.w * k.w + (k.f ?? k.w) ** 2) / 2);
    this.girth = g / keys.length;
    this._f = new Map();
  }
  axis(t) {
    if (this.o.flat) return [0, 1, 0];
    const e = 0.04;
    const n = this.keys.length - 1;
    const a = Math.max(0, t - e);
    const b = Math.min(n, t + e);
    const d = [4, 5, 6].map((k) => this.c(b, k) - this.c(a, k));
    const l = Math.hypot(...d) || 1;
    return d.map((v) => v / l);
  }
  /** Centre, sideways, forward and along axes at t. */
  frame(t) {
    const key = Math.round(t * 512);
    let F = this._f.get(key);
    if (F) return F;
    const A = this.axis(t);
    const f = this.front;
    const k = A[0] * f[0] + A[1] * f[1] + A[2] * f[2];
    let Z = [f[0] - A[0] * k, f[1] - A[1] * k, f[2] - A[2] * k];
    const l = Math.hypot(...Z) || 1;
    Z = Z.map((v) => v / l);
    // left-hand side: for a level section facing +z this is +x
    let X = [A[1] * Z[2] - A[2] * Z[1], A[2] * Z[0] - A[0] * Z[2], A[0] * Z[1] - A[1] * Z[0]];
    const yaw = this.c(t, 7);
    if (yaw) {
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      const Q = X.map((v, i) => v * c - Z[i] * s);
      Z = Z.map((v, i) => v * c + X[i] * s);
      X = Q;
    }
    const tip = this.c(t, 8); // nod the section: front goes down
    const lean = this.c(t, 9); // left side goes down
    let Y = A;
    if (tip) [Z, Y] = [Z.map((v, i) => v * Math.cos(tip) - Y[i] * Math.sin(tip)), Y.map((v, i) => v * Math.cos(tip) + Z[i] * Math.sin(tip))];
    if (lean) [X, Y] = [X.map((v, i) => v * Math.cos(lean) - Y[i] * Math.sin(lean)), Y.map((v, i) => v * Math.cos(lean) + X[i] * Math.sin(lean))];
    F = { o: [this.c(t, 4), this.c(t, 5), this.c(t, 6)], X, Y, Z };
    this._f.set(key, F);
    return F;
  }
  /** Point at angle a (0 = front, + toward the left hand), `off` metres off the surface. */
  point(a, t, off = 0) {
    const F = this.frame(t);
    const n = this.c(t, 3);
    const e = 2 / n;
    const s = Math.sin(a);
    const c = Math.cos(a);
    let x = spow(s, e) * this.c(t, 0);
    let z = spow(c, e) * (c >= 0 ? this.c(t, 1) : this.c(t, 2));
    const push = off + (this.o.push ? this.o.push(a, t) : 0);
    if (push) {
      const w = this.c(t, 0);
      const d = c >= 0 ? this.c(t, 1) : this.c(t, 2);
      let nx = spow(s, 2 - e) / (w || 1e-6);
      let nz = spow(c, 2 - e) / (d || 1e-6);
      const l = Math.hypot(nx, nz) || 1;
      x += (nx / l) * push;
      z += (nz / l) * push;
    }
    return [0, 1, 2].map((i) => F.o[i] + F.X[i] * x + F.Z[i] * z);
  }
  /** Frame for something sewn on at (a, t): x along the cloth to its left, y up it, z out. Returns { p, m }. */
  place(a, t, off = 0, spin = 0) {
    const h = 0.02;
    const p = this.point(a, t, off);
    const u = V(...this.point(a + h, t)).sub(V(...this.point(a - h, t)));
    const v = V(...this.point(a, Math.min(this.keys.length - 1, t + h))).sub(V(...this.point(a, Math.max(0, t - h))));
    const n = V().crossVectors(u, v).normalize();
    const up = v.addScaledVector(n, -v.dot(n)).normalize();
    const x = V().crossVectors(up, n);
    if (spin) {
      const x2 = x.clone().multiplyScalar(Math.cos(spin)).addScaledVector(up, Math.sin(spin));
      up.crossVectors(n, x2);
      x.copy(x2);
    }
    const m = new THREE.Matrix4().makeBasis(x, up, n).setPosition(...p);
    return { p, m };
  }
  /** Parameter t whose centre is nearest height y (level lofts). */
  tAt(y) {
    let lo = 0;
    let hi = this.keys.length - 1;
    const up = this.c(hi, 5) > this.c(lo, 5);
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2;
      if (this.c(m, 5) < y === up) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }
}

// ---- skins over a distance field ---------------------------------------------------------------------
/** Where a ray from o along d (unit) last leaves the shape f. */
export function lastHit(f, o, d, far) {
  let t = far;
  let s = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
  let was = t;
  for (let i = 0; i < 40 && s > 0.004; i++) {
    was = t;
    t -= Math.max(s * 0.8, 0.01);
    if (t <= 0) return 0;
    s = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
  }
  let lo = t;
  let hi = was;
  for (let i = 0; i < 5; i++) {
    const m = (lo + hi) / 2;
    if (f(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) > 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
export function slope(f, p, e = 0.12) {
  const [x, y, z] = p;
  const a = f(x + e, y, z) - f(x - e, y, z);
  const b = f(x, y + e, z) - f(x, y - e, z);
  const c = f(x, y, z + e) - f(x, y, z - e);
  const l = len(a, b, c) || 1;
  return [a / l, b / l, c / l];
}
// distances (centimetres in heads, but unitless)
export const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};
/** Math.hypot takes such care over the last digit that it is many times slower, and these are asked a million times. */
const len = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
export const ball = (x, y, z, cx, cy, cz, r) => len(x - cx, y - cy, z - cz) - r;
export const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const a = (x - cx) / rx;
  const b = (y - cy) / ry;
  const c = (z - cz) / rz;
  const k = len(a, b, c);
  return k < 1e-6 ? -Math.min(rx, ry, rz) : (k * (k - 1)) / len(a / rx, b / ry, c / rz);
};
export const stick = (x, y, z, ax, ay, az, bx, by, bz, r, r2 = r) => {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz));
  return len(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r + (r2 - r) * t);
};

// ---- shade ---------------------------------------------------------------------------------------------
const DIRS = (() => {
  const out = [];
  const n = 22;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  return out;
})();
let _vox = new Uint8Array(0);

/** Even the shade out between neighbours, so single vertices do not leave smears. */
function spread(b, ao) {
  const n = ao.length;
  for (let pass = 0; pass < 2; pass++) {
    const sum = new Float32Array(n);
    const num = new Uint16Array(n);
    for (let i = 0; i < b.ni; i++) {
      const p = b.idx[i];
      const q = b.idx[i % 3 === 2 ? i - 2 : i + 1];
      sum[p] += ao[q];
      sum[q] += ao[p];
      num[p]++;
      num[q]++;
    }
    for (let i = 0; i < n; i++) if (num[i]) ao[i] = ao[i] * 0.45 + (sum[i] / num[i]) * 0.55;
  }
}

/** Darken vertices a..b that sit in corners: fill a voxel grid with the surface, then look around from each vertex. */
function soften(b, a, e, size, ao, strength) {
  const pos = b.pos;
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (let i = a; i < e; i++)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], pos[i * 3 + k]);
      hi[k] = Math.max(hi[k], pos[i * 3 + k]);
    }
  const nx = Math.ceil((hi[0] - lo[0]) / size) + 3;
  const ny = Math.ceil((hi[1] - lo[1]) / size) + 3;
  const nz = Math.ceil((hi[2] - lo[2]) / size) + 3;
  if (!(nx * ny * nz > 0) || nx * ny * nz > 4e6) return;
  if (_vox.length < nx * ny * nz) _vox = new Uint8Array(nx * ny * nz);
  else _vox.fill(0, 0, nx * ny * nz);
  const ox = lo[0] - size;
  const oy = lo[1] - size;
  const oz = lo[2] - size;
  for (let i = 0; i < b.ni; i += 3) {
    const p = b.idx[i];
    if (p < a || p >= e) continue;
    const q = b.idx[i + 1] * 3;
    const r = b.idx[i + 2] * 3;
    const o = p * 3;
    // everything in cells from here on: whole numbers are what is wanted, and there are a great many of them
    const X = (pos[o] - ox) / size;
    const Y = (pos[o + 1] - oy) / size;
    const Z = (pos[o + 2] - oz) / size;
    const ux = (pos[q] - pos[o]) / size;
    const uy = (pos[q + 1] - pos[o + 1]) / size;
    const uz = (pos[q + 2] - pos[o + 2]) / size;
    const vx = (pos[r] - pos[o]) / size;
    const vy = (pos[r + 1] - pos[o + 1]) / size;
    const vz = (pos[r + 2] - pos[o + 2]) / size;
    const n = Math.ceil(Math.max(len(ux, uy, uz), len(vx, vy, vz)) / 0.8) + 1;
    for (let s = 0; s <= n; s++) {
      const f = s / n;
      for (let t = 0; t <= n - s; t++) {
        const g = t / n;
        _vox[((X + ux * f + vx * g) | 0) + nx * (((Y + uy * f + vy * g) | 0) + ny * ((Z + uz * f + vz * g) | 0))] = 1;
      }
    }
  }
  const reach = 7;
  for (let i = a; i < e; i++) {
    const X = b.nor[i * 4] / 32767;
    const Y = b.nor[i * 4 + 1] / 32767;
    const Z = b.nor[i * 4 + 2] / 32767;
    const x = (pos[i * 3] - ox) / size + X * 1.6;
    const y = (pos[i * 3 + 1] - oy) / size + Y * 1.6;
    const z = (pos[i * 3 + 2] - oz) / size + Z * 1.6;
    let lit = 0;
    let all = 0;
    for (let j = 0; j < DIRS.length; j++) {
      const d = DIRS[j];
      const c = d[0] * X + d[1] * Y + d[2] * Z;
      if (c < 0.12) continue;
      all += c;
      let open = 1;
      for (let s = 0; s < reach; s++) {
        const k = 0.6 + s * 1.05;
        const gx = Math.floor(x + d[0] * k);
        const gy = Math.floor(y + d[1] * k);
        const gz = Math.floor(z + d[2] * k);
        if (gx < 0 || gy < 0 || gz < 0 || gx >= nx || gy >= ny || gz >= nz) break;
        if (_vox[gx + nx * (gy + ny * gz)]) {
          open = (s / reach) * 0.7;
          break;
        }
      }
      lit += c * open;
    }
    ao[i] *= 1 - strength * (1 - (all ? lit / all : 1));
  }
}
export { V };

// Geometry for things measured in kilometres. One unit is a hundred metres.
// Every vertex knows what it is made of (kind), which district it belongs to, and where it sits on
// its surface in metres, so one shader can draw windows, streets, plating and brass.
import * as THREE from 'three';

export const K = { plate: 0, facade: 1, street: 2, bone: 3, brass: 4, dark: 5, pipe: 6, lamp: 7, felt: 8, house: 9, trim: 10, wood: 11 };
export const M = 100; // metres in a unit

const V = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export class Geo {
  constructor() {
    this.p = [];
    this.n = [];
    this.uv = [];
    this.k = [];
    this.i = [];
    this.nv = 0;
    // current paint: kind, district, seed (0..1), extra (surface height in metres, or lamp power)
    this.pen = [0, 0, 0, 0];
  }
  paint(kind, district = this.pen[1], seed = this.pen[2], extra = 0) {
    this.pen = [kind, district, seed, extra];
    return this;
  }
  v(p, n, u, w, k = this.pen) {
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.uv.push(u, w);
    this.k.push(k[0], k[1], k[2], k[3]);
    return this.nv++;
  }
  tri(a, b, c) {
    this.i.push(a, b, c);
  }
  /** Flat four-sided face, corners counter-clockwise from the visible side. uv runs in metres from corner a, u along ab. */
  quad(a, b, c, d, o = {}) {
    const e = V(a, b);
    const f = V(a, d);
    const g = V(a, c);
    const n = o.n || norm(cross(Math.hypot(...e) > 1e-6 ? e : V(d, c), Math.hypot(...f) > 1e-6 ? f : g));
    const lu = Math.max(Math.hypot(...e), Math.hypot(...V(d, c))) * M;
    const lv = Math.max(Math.hypot(...f), Math.hypot(...V(b, c))) * M;
    const u = o.u || 0;
    const w = o.v || 0;
    const N = o.ns || [n, n, n, n];
    const i = this.v(a, N[0], u, w);
    this.v(b, N[1], u + lu, w);
    this.v(c, N[2], u + lu, w + lv);
    this.v(d, N[3], u, w + lv);
    this.tri(i, i + 1, i + 2);
    this.tri(i, i + 2, i + 3);
    return this;
  }
  /** Axis-aligned box by centre and size. skip: string of faces to leave out, e.g. 'y-'. */
  box(c, s, o = {}) {
    const [x, y, z] = c;
    const [a, b, d] = [s[0] / 2, s[1] / 2, s[2] / 2];
    const t = o.taper ?? 1; // top is this much of the bottom
    const skip = o.skip || '';
    const P = (i, j, k) => {
      const q = j > 0 ? t : 1;
      return [x + i * a * q, y + j * b, z + k * d * q];
    };
    if (!skip.includes('x+')) this.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1));
    if (!skip.includes('x-')) this.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1));
    if (!skip.includes('z+')) this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1));
    if (!skip.includes('z-')) this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1));
    if (!skip.includes('y+')) this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1));
    if (!skip.includes('y-')) this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1));
    return this;
  }
  /** Turned shape about an axis from a to b. profile: [[radius, distance along the axis, kind?], …] */
  lathe(a, axis, profile, o = {}) {
    const n = o.seg || 20;
    const ax = norm(axis);
    const e1 = norm(cross(Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], ax));
    const e2 = cross(ax, e1);
    const a0 = o.from ?? 0;
    const a1 = o.to ?? Math.PI * 2;
    const at = (r, h, t) => [0, 1, 2].map((q) => a[q] + ax[q] * h + (e1[q] * Math.cos(t) + e2[q] * Math.sin(t)) * r);
    let run = o.v || 0;
    for (let j = 0; j < profile.length - 1; j++) {
      const P = profile[j];
      const Q = profile[j + 1];
      const dr = Q[0] - P[0];
      const dh = Q[1] - P[1];
      const l = Math.hypot(dr, dh);
      if (l < 1e-6) continue;
      if (P[2] !== undefined) this.paint(P[2], this.pen[1], this.pen[2], P[3] || 0);
      const nr = dh / l;
      const nh = -dr / l;
      const R = Math.max(P[0], Q[0]);
      const base = this.nv;
      for (let i = 0; i <= n; i++) {
        const t = a0 + ((a1 - a0) * i) / n;
        const nn = [0, 1, 2].map((q) => (e1[q] * Math.cos(t) + e2[q] * Math.sin(t)) * nr + ax[q] * nh);
        const u = ((a1 - a0) * R * i * M) / n;
        this.v(at(P[0], P[1], t), nn, u, run);
        this.v(at(Q[0], Q[1], t), nn, u, run + l * M);
      }
      for (let i = 0; i < n; i++) {
        const q = base + i * 2;
        this.tri(q, q + 2, q + 3);
        this.tri(q, q + 3, q + 1);
      }
      run += l * M;
    }
    return this;
  }
  /** Straight round bar between two points. */
  rod(a, b, r, o = {}) {
    const d = V(a, b);
    const l = Math.hypot(...d);
    const pr = o.caps === false ? [[r, 0], [r, l]] : [[0, 0], [r, 0], [r, l], [0, l]];
    return this.lathe(a, d, pr, { seg: o.seg || 8, ...o });
  }
  /** A small rectangle at c facing n: a lamp that nobody will ever stand beside, a mouth in a pipe. */
  patch(c, n, w, h = w) {
    const r = norm(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n));
    const u = cross(n, r);
    const P = (i, j) => [0, 1, 2].map((q) => c[q] + (r[q] * i * w + u[q] * j * h) / 2);
    return this.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1));
  }
  /** Closed outline [[x,y],…] (counter-clockwise seen from +z) pushed from z0 to z1. sides: false for only its two ends. */
  prism(outline, z0, z1, o = {}) {
    const n = o.sides === false ? 0 : outline.length;
    for (let i = 0; i < n; i++) {
      const a = outline[i];
      const b = outline[(i + 1) % n];
      if (a[2] !== undefined) this.paint(a[2], this.pen[1], this.pen[2], a[3] || 0);
      this.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]);
    }
    if (o.caps === false) return this;
    const tri = THREE.ShapeUtils.triangulateShape(
      outline.map((q) => new THREE.Vector2(q[0], q[1])),
      [],
    );
    // walls are measured up from their foot, so ends are too
    const foot = Math.min(...outline.map((q) => q[1]));
    const tall = (Math.max(...outline.map((q) => q[1])) - foot) * M;
    if (o.capKind !== undefined) this.paint(o.capKind, this.pen[1], this.pen[2], tall);
    for (const s of o.only ? [o.only] : [1, -1]) {
      const ids = outline.map((q) => this.v([q[0], q[1], s > 0 ? z1 : z0], [0, 0, s], q[0] * M * s, (q[1] - foot) * M));
      for (const f of tri) s > 0 ? this.tri(ids[f[0]], ids[f[1]], ids[f[2]]) : this.tri(ids[f[0]], ids[f[2]], ids[f[1]]);
    }
    return this;
  }
  /** Add everything again, passed through fn(x,y,z) -> [x,y,z]; mirrored:true flips the winding. size: how much bigger, for uv. */
  copy(from, fn, mirrored = false, size = 1) {
    const base = this.nv;
    const q = [];
    const o = fn(0, 0, 0);
    for (let i = 0; i < from.nv; i++) {
      const a = fn(from.p[i * 3], from.p[i * 3 + 1], from.p[i * 3 + 2]);
      const n = fn(from.n[i * 3], from.n[i * 3 + 1], from.n[i * 3 + 2]);
      this.p.push(a[0], a[1], a[2]);
      this.n.push(n[0] - o[0], n[1] - o[1], n[2] - o[2]);
      this.uv.push(from.uv[i * 2] * size, from.uv[i * 2 + 1] * size);
      for (let c = 0; c < 3; c++) this.k.push(from.k[i * 4 + c]);
      this.k.push(from.k[i * 4 + 3] * (from.k[i * 4] === K.lamp ? 1 : size));
      this.nv++;
    }
    for (let i = 0; i < from.i.length; i += 3) {
      const [a, b, c] = [from.i[i], from.i[i + 1], from.i[i + 2]];
      q.push(base + a, base + (mirrored ? c : b), base + (mirrored ? b : c));
    }
    for (const v of q) this.i.push(v);
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    const n = new Int16Array(this.nv * 4);
    for (let i = 0; i < this.nv; i++) {
      const l = Math.hypot(this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]) || 1;
      for (let c = 0; c < 3; c++) n[i * 4 + c] = (this.n[i * 3 + c] / l) * 32767;
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(this.k), 4));
    g.setIndex(this.nv < 65536 ? new THREE.BufferAttribute(new Uint16Array(this.i), 1) : new THREE.BufferAttribute(new Uint32Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** Sorts a geometry's triangles into those that show their faces to somebody and those that do not: two lists for an index. */
function sortOut(geo, eyes, upTo = geo.index.count, slack = 0.03) {
  const p = geo.attributes.position.array;
  const ix = geo.index.array;
  const seen = [];
  const rest = [];
  for (let i = 0; i < upTo; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3];
    const [x, y, z] = [p[a], p[a + 1], p[a + 2]];
    const [ux, uy, uz] = [p[b] - x, p[b + 1] - y, p[b + 2] - z];
    const [vx, vy, vz] = [p[c] - x, p[c + 1] - y, p[c + 2] - z];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(nx, ny, nz);
    let shows = false;
    for (let j = 0; j < eyes.length && !shows && l > 1e-9; j++) {
      const [dx, dy, dz] = [eyes[j][0] - x, eyes[j][1] - y, eyes[j][2] - z];
      shows = nx * dx + ny * dy + nz * dz > -slack * l * Math.hypot(dx, dy, dz); // a little past edge-on, for things that sway
    }
    (shows ? seen : rest).push(ix[i], ix[i + 1], ix[i + 2]);
  }
  return [seen, rest];
}

/**
 * Puts the triangles that can be seen from somewhere in front of those that cannot. Returns how far into the index they go.
 * eyes: corners of a box round every place it will be looked at from, in the geometry's own axes. A triangle with its back to all
 * the corners has its back to everything between them. upTo: sort only this much of the index, to put a smaller lot in front of a
 * larger one.
 */
export function seenFirst(geo, eyes, upTo) {
  const [seen, rest] = sortOut(geo, eyes, upTo);
  geo.index.array.set(seen);
  geo.index.array.set(rest, seen.length);
  return seen.length;
}

/** For one more place to look from: what shows there is written again after the end of the index. Returns [where it starts, how much]. */
export function seenAlso(geo, eyes) {
  const [seen] = sortOut(geo, eyes);
  const old = geo.index.array;
  const all = new old.constructor(old.length + seen.length);
  all.set(old);
  all.set(seen, old.length);
  geo.setIndex(new THREE.BufferAttribute(all, 1));
  return [old.length, seen.length];
}

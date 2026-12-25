// What you can hit. Every solid thing answers one question, "how far away are you?", in metres, negative inside. That is
// enough to scrape along it, to bounce off it, to hear it go by, to stop a shot and to hide the sun.
import { clamp } from '../../core/util.js';

// The city walls as src/gfx/backdrop/gap.js builds them, in its own units of 42 m: balconies stepping back to a covered
// avenue on either side of y = 0, and every few hundred metres a rib with an arch over the avenue. Its own list has one flat
// box for each bay; reading the steps back out of the kinds means the streets can really be flown down.
const U = 42;
const KINDS = ['terraces', 'case', 'fine', 'broad', 'case', 'terraces', 'fine'];
const LEDGES = {
  terraces: [10.7, 8.5, 6.5, 4.6, 2.9, 1.4],
  fine: [10.7, 9.5, 8.2, 6.9, 5.6, 4.3, 3.0, 1.5],
  broad: [10.6, 7.0, 3.6, 1.3],
  case: [10.4, 1.5],
};
const AVENUE = 6.4;
const STEPS = {};
for (const k in LEDGES) {
  const n = LEDGES[k].length;
  STEPS[k] = k === 'case' ? [0, 2.6, AVENUE] : [...LEDGES[k].map((_, i) => (i ? 0.5 + 3.4 * Math.pow(i / (n - 1), 0.8) : 0)), AVENUE];
}
const ARCH_Y = 3.15;
const ARCH_X = 4.9;

export class Walls {
  /** Returns null when the wall is not built the way we think it is; the plain boxes do then. */
  static read(gap) {
    const half = gap.width / 2;
    const sides = [];
    for (const side of [-1, 1]) {
      const bays = [];
      for (const b of gap.colliders) {
        if (b.kind !== 'wall' || Math.sign(b.c[0]) !== side || Math.abs(Math.abs(b.c[0]) - half - 260) > 1 || Math.abs(b.h[0] - 262) > 1) continue;
        const [z0, z1] = [b.c[2] + b.h[2], b.c[2] - b.h[2]];
        const twin = bays.find((q) => Math.abs(q.z0 - z0) < 0.01);
        if (twin) twin.split = true;
        else bays.push({ z0, z1, split: Math.abs(b.c[1]) > 1 });
      }
      bays.sort((a, b) => b.z0 - a.z0);
      const at = side > 0 ? 2 : 0;
      bays.forEach((b, i) => (b.kind = KINDS[(i + at) % KINDS.length]));
      if (bays.length < 6 || bays.some((b) => (b.kind === 'broad') !== b.split)) return null;
      const ribs = gap.colliders
        .filter((b) => b.kind === 'rib' && Math.sign(b.c[0]) === side && b.c[1] > 0)
        .map((b) => ({ z: b.c[2], half: b.h[2], out: (((b.h[0] - 60) / (0.62 * U)) * 1.25 + 0.3) * U }))
        .sort((a, b) => b.z - a.z);
      if (ribs.length < 6) return null;
      sides.push({ bays, ribs, i: 0, j: 0 });
    }
    return new Walls(half, sides);
  }
  constructor(half, sides) {
    this.half = half;
    this.sides = sides;
    this.kind = 'wall';
  }
  bay(S, z) {
    const b = S.bays;
    while (S.i > 0 && z > b[S.i].z0) S.i--;
    while (S.i < b.length - 1 && z < b[S.i].z1) S.i++;
    return b[S.i];
  }
  /** How far out from the balcony lips there is still air, at this height. */
  depth(side, y, z) {
    const b = this.bay(this.sides[side < 0 ? 0 : 1], z);
    const Y = LEDGES[b.kind];
    const h = Math.abs(y) / U;
    let i = 0;
    while (i < Y.length && h < Y[i]) i++;
    return STEPS[b.kind][i] * U;
  }
  sdf(x, y, z) {
    const S = this.sides[x < 0 ? 0 : 1];
    const out = Math.abs(x) - this.half; // how far past the lip
    if (out < -130) return -out - 60;
    const b = this.bay(S, z);
    const Y = LEDGES[b.kind];
    const R = STEPS[b.kind];
    const h = Math.abs(y) / U;
    let i = 0;
    while (i < Y.length && h < Y[i]) i++;
    let d = R[i] * U - out;
    if (i > 0) {
      const up = (Y[i - 1] - h) * U;
      const lip = R[i - 1] * U - out;
      d = Math.min(d, lip < 0 ? up : Math.hypot(up, lip));
    }
    // the nearest rib, before or behind
    const r = S.ribs;
    while (S.j > 0 && Math.abs(r[S.j - 1].z - z) < Math.abs(r[S.j].z - z)) S.j--;
    while (S.j < r.length - 1 && Math.abs(r[S.j + 1].z - z) < Math.abs(r[S.j].z - z)) S.j++;
    const q = r[S.j];
    const dz = Math.abs(z - q.z) - q.half;
    if (dz < 60) {
      let f = -q.out - out;
      if (h < ARCH_Y) {
        const c = h / ARCH_Y;
        const s = Math.sqrt(1 - c * c);
        const p = Math.pow(s, 0.72);
        const slope = s > 0.05 ? (ARCH_X * 0.72 * p * c) / (s * s * ARCH_Y) : 9;
        f = (f + ARCH_X * p * U) / Math.sqrt(1 + slope * slope);
      }
      d = Math.min(d, dz <= 0 ? Math.max(f, dz) : f < 0 ? dz : Math.hypot(dz, f));
    }
    return d;
  }
}

const BIN = 120;
const E = 0.35;

export class Solids {
  constructor(length) {
    this.z0 = 900; // a little before the start of the leg
    this.bins = Array.from({ length: Math.ceil((length + 2400) / BIN) }, () => []);
    this.boxes = [];
    this.shapes = [];
    this.walls = null;
    this.what = null; // the last thing measured to be nearest
  }
  _bin(z) {
    return clamp(Math.floor((this.z0 - z) / BIN), 0, this.bins.length - 1);
  }
  _file(b, z0, z1) {
    for (let i = this._bin(z0); i <= this._bin(z1); i++) this.bins[i].push(b);
  }
  /** b: { c:[x,y,z], h:[hx,hy,hz], kind, on }. c and h may change later as long as it stays where it is along the course. */
  box(b, slack = 12) {
    b.on ??= true;
    this.boxes.push(b);
    this._file(b, b.c[2] + b.h[2] + slack, b.c[2] - b.h[2] - slack);
    return b;
  }
  /** s: { z0, z1 (the stretch it lives in, z0 > z1), kind, on, sdf(x, y, z) } */
  shape(s) {
    s.on ??= true;
    this.shapes.push(s);
    this._file(s, s.z0 + 20, s.z1 - 20);
    return s;
  }
  remove(b) {
    for (const l of this.bins) {
      const i = l.indexOf(b);
      if (i >= 0) l.splice(i, 1);
    }
  }
  one(b, x, y, z) {
    if (b.sdf) return b.sdf(x, y, z);
    const dx = Math.abs(x - b.c[0]) - b.h[0];
    const dy = Math.abs(y - b.c[1]) - b.h[1];
    const dz = Math.abs(z - b.c[2]) - b.h[2];
    if (dx <= 0 && dy <= 0 && dz <= 0) return Math.max(dx, dy, dz);
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0));
  }
  /** Distance to the nearest solid thing. What it was is left in this.what. */
  sdf(x, y, z) {
    let d = 1e6;
    this.what = null;
    const l = this.bins[this._bin(z)];
    for (let i = 0; i < l.length; i++) {
      const b = l[i];
      if (!b.on) continue;
      const q = this.one(b, x, y, z);
      if (q < d) {
        d = q;
        this.what = b;
      }
    }
    if (this.walls) {
      const q = this.walls.sdf(x, y, z);
      if (q < d) {
        d = q;
        this.what = this.walls;
      }
    }
    return d;
  }
  /** Which way is out, at a point close to `what`. */
  normal(what, x, y, z, out) {
    const f = (a, b, c) => (what === this.walls ? this.walls.sdf(a, b, c) : this.one(what, a, b, c));
    out.set(f(x + E, y, z) - f(x - E, y, z), f(x, y + E, z) - f(x, y - E, z), f(x, y, z + E) - f(x, y, z - E));
    return out.lengthSq() > 1e-9 ? out.normalize() : out.set(0, 0, 1);
  }
  /** Walk from p along unit d. Returns how far you get (metres) before something is closer than r, or max. */
  free(p, d, max, r = 4) {
    let t = 0;
    for (let i = 0; i < 26 && t < max; i++) {
      const q = this.sdf(p.x + d.x * t, p.y + d.y * t, p.z + d.z * t) - r;
      if (q < 0.5) return t;
      t += Math.max(q, 4);
    }
    return Math.min(t, max);
  }
}

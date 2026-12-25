// Walkable grid with stacked floors, A*, and cover spots, all derived from the colliders.
import { HIT } from './physics.js';

const STEP = 0.5,
  R = 0.34,
  CLIMB = 0.42,
  TALL = 1.75;
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

export class Nav {
  /** boxes: [[x0,y0,z0,x1,y1,z1], ...] areas to scan. */
  constructor(phys, boxes) {
    this.p = phys;
    this.nodes = [];
    this.map = new Map();
    this.cover = [];
    this.blocks = new Map();
    const o = {};
    const seen = new Set();
    for (const b of boxes)
      for (let ix = Math.ceil(b[0] / STEP); ix <= Math.floor(b[3] / STEP); ix++)
        for (let iz = Math.ceil(b[2] / STEP); iz <= Math.floor(b[5] / STEP); iz++) {
          const k = this.key(ix, iz);
          if (seen.has(k + ':' + b[1])) continue;
          seen.add(k + ':' + b[1]);
          const x = ix * STEP,
            z = iz * STEP;
          let y = b[4] + 0.01;
          for (let n = 0; n < 6 && y > b[1] - 0.6; n++) {
            const h = phys.ray(x, y, z, 0, -1, 0, y - b[1] + 0.8, HIT.MOVE);
            if (!h) break;
            const fy = h.y;
            y = Math.min(h.c.b[1], fy) - 0.02;
            if (h.ny < 0.72 || h.c.noNav || h.c.dyn || fy > b[4] - 1.4) continue; // not walkable, or the top of a wall
            if (phys.ray(x, fy + 0.12, z, 0, 1, 0, TALL, HIT.MOVE)) continue;
            if (this._hit(x, fy + 0.45, z, o)) continue; // high enough to clear the slope of a stair (up to 40 degrees)
            const l = this.map.get(k);
            if (l && l.some((i) => Math.abs(this.nodes[i].y - fy) < 0.3)) continue;
            const id = this.nodes.length;
            this.nodes.push({ id, ix, iz, x, y: fy, z, n: null, c: 0, g: 0, f: 0, from: -1, st: 0, closed: 0 });
            if (l) l.push(id);
            else this.map.set(k, [id]);
          }
        }
    for (const n of this.nodes) n.n = this._links(n);
    this._components();
    this._covers();
    this.run = 0;
  }
  key(ix, iz) {
    return (ix + 4096) * 8192 + iz + 4096;
  }
  _hit(x, y, z, o) {
    // would a person standing here overlap something?
    for (const c of this.p._near(x - R, z - R, x + R, z + R)) {
      if (!(c.mask & HIT.MOVE) || c.dyn || c.b[4] < y || c.b[1] > y + 1.25) continue;
      const cy = Math.max(y, Math.min(y + 1.25, (c.b[1] + c.b[4]) / 2));
      if (this.p._closest(c, x, cy, z, o).d < R || this.p._closest(c, x, y, z, o).d < R * 0.98) return true;
    }
    return false;
  }
  _at(ix, iz, y, tol) {
    const l = this.map.get(this.key(ix, iz));
    if (!l) return -1;
    let b = -1,
      bd = tol;
    for (const i of l) {
      const d = Math.abs(this.nodes[i].y - y);
      if (d <= bd) {
        bd = d;
        b = i;
      }
    }
    return b;
  }
  _links(n) {
    const out = [],
      ok = [];
    for (let d = 0; d < 8; d++) {
      const [dx, dz] = DIRS[d];
      if (d > 3) {
        const a = dx > 0 ? 0 : 1,
          b = dz > 0 ? 2 : 3;
        if (!ok[a] || !ok[b]) continue;
      }
      const m = this._at(n.ix + dx, n.iz + dz, n.y, CLIMB);
      if (m < 0) continue;
      ok[d] = true;
      out.push(m);
    }
    return out;
  }
  _components() {
    let c = 0;
    const q = [];
    for (const s of this.nodes) {
      if (s.c) continue;
      s.c = ++c;
      q.push(s.id);
      while (q.length)
        for (const m of this.nodes[q.pop()].n)
          if (!this.nodes[m].c) {
            this.nodes[m].c = c;
            q.push(m);
          }
    }
  }
  _covers() {
    for (const n of this.nodes) {
      if (n.n.length === 8) continue;
      let lo = 0,
        hi = 0;
      for (let d = 0; d < 4; d++) {
        const [dx, dz] = DIRS[d];
        if (this.p.ray(n.x, n.y + 0.7, n.z, dx, 0, dz, 0.95, HIT.SHOT)) {
          lo |= 1 << d;
          if (this.p.ray(n.x, n.y + 1.5, n.z, dx, 0, dz, 0.95, HIT.SHOT)) hi |= 1 << d;
        }
      }
      if (lo) this.cover.push({ id: n.id, x: n.x, y: n.y, z: n.z, lo, hi, by: null });
    }
  }
  /** Nearest node to a point (searches outward), or null. */
  node(x, y, z, reach = 4) {
    const ix = Math.round(x / STEP),
      iz = Math.round(z / STEP);
    let best = null,
      bd = 1e9;
    for (let r = 0; r <= reach / STEP; r++) {
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++) {
          if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
          const l = this.map.get(this.key(ix + a, iz + b));
          if (!l) continue;
          for (const i of l) {
            const n = this.nodes[i],
              d = Math.hypot(n.x - x, (n.y - y) * 2, n.z - z);
            if (d < bd) {
              bd = d;
              best = n;
            }
          }
        }
      if (best && bd <= (r + 0.5) * STEP + 0.6) break;
    }
    return best;
  }
  /** Mark nodes under a closed door (or similar) so paths avoid it. */
  block(id, box, on) {
    if (!on) {
      this.blocks.delete(id);
      return;
    }
    const s = new Set();
    for (const n of this.nodes)
      if (n.x > box[0] && n.x < box[3] && n.z > box[2] && n.z < box[5] && n.y > box[1] - 1 && n.y < box[4] + 0.5) s.add(n.id);
    this.blocks.set(id, s);
  }
  _blocked(id) {
    for (const s of this.blocks.values()) if (s.has(id)) return true;
    return false;
  }

  /** Path as [{x,y,z}] or null. opts.cost(node) adds per-node cost (danger, crowding). */
  path(a, b, opts = {}) {
    const s = this.node(a.x, a.y, a.z),
      g = this.node(b.x, b.y, b.z);
    if (!s || !g || s.c !== g.c) return null;
    const st = ++this.run,
      N = this.nodes,
      heap = [],
      max = opts.max || Math.max(9000, N.length * 3); // the longest walk in the hub takes 12000
    const push = (n) => {
      heap.push(n);
      let i = heap.length - 1;
      while (i) {
        const p = (i - 1) >> 1;
        if (heap[p].f <= heap[i].f) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const t = heap[0],
        e = heap.pop();
      if (heap.length) {
        heap[0] = e;
        let i = 0;
        for (;;) {
          let c = i * 2 + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++;
          if (heap[i].f <= heap[c].f) break;
          [heap[c], heap[i]] = [heap[i], heap[c]];
          i = c;
        }
      }
      return t;
    };
    const hf = (n) => {
      const dx = Math.abs(n.x - g.x),
        dz = Math.abs(n.z - g.z);
      return Math.max(dx, dz) + 0.414 * Math.min(dx, dz);
    };
    s.st = st;
    s.g = 0;
    s.f = hf(s);
    s.from = -1;
    s.closed = 0;
    push(s);
    let it = 0;
    while (heap.length && it++ < max) {
      const n = pop();
      if (n === g) break;
      if (n.closed === st) continue;
      n.closed = st;
      for (const mi of n.n) {
        const m = N[mi];
        if (m.closed === st || (this.blocks.size && m !== g && this._blocked(mi))) continue;
        const ex = m.x - n.x;
        const ez = m.z - n.z;
        let c = Math.sqrt(ex * ex + ez * ez) + Math.abs(m.y - n.y) * 0.6 + (m.n.length < 8 ? 0.22 : 0);
        if (opts.cost) c += opts.cost(m);
        const ng = n.g + c;
        if (m.st !== st || ng < m.g) {
          m.st = st;
          m.g = ng;
          m.f = ng + hf(m);
          m.from = n.id;
          push(m);
        }
      }
    }
    if (g.st !== st || (g !== s && g.from < 0)) return null;
    const out = [];
    let n = g;
    while (n) {
      out.push({ x: n.x, y: n.y, z: n.z });
      if (n === s || n.from < 0) break;
      n = N[n.from];
    }
    out.reverse();
    return this._pull(out);
  }
  /** Straighten the staircase that a grid path makes. */
  _pull(p) {
    if (p.length < 3) return p;
    const out = [p[0]];
    let i = 0;
    while (i < p.length - 1) {
      let j = Math.min(p.length - 1, i + 14);
      while (j > i + 1 && !this.straight(p[i], p[j])) j--;
      out.push(p[j]);
      i = j;
    }
    return out;
  }
  straight(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z),
      n = Math.ceil(d / (STEP * 0.6));
    let y = a.y;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        k = this._at(Math.round((a.x + (b.x - a.x) * t) / STEP), Math.round((a.z + (b.z - a.z) * t) / STEP), y, CLIMB);
      if (k < 0 || (this.blocks.size && this._blocked(k))) return false;
      y = this.nodes[k].y;
    }
    return Math.abs(y - b.y) < CLIMB;
  }
  /** Best cover near `from` that hides from `threat`. score(c) may add preferences (lower is better). */
  findCover(from, threat, { min = 5, max = 22, reach = 16, who = null, score = null } = {}) {
    let best = null,
      bs = 1e9;
    const me = this.node(from.x, from.y, from.z);
    for (const c of this.cover) {
      if (c.by && c.by !== who) continue;
      const d = Math.hypot(c.x - from.x, c.z - from.z);
      if (d > reach) continue;
      if (me && this.nodes[c.id].c !== me.c) continue;
      const tx = threat.x - c.x,
        tz = threat.z - c.z,
        td = Math.hypot(tx, tz);
      if (td < min || td > max) continue;
      const bit = Math.abs(tx) > Math.abs(tz) ? (tx > 0 ? 1 : 2) : tz > 0 ? 4 : 8;
      if (!(c.lo & bit)) continue;
      let s = d + Math.abs(td - (min + max) / 2) * 0.35 + (c.hi & bit ? 1.5 : 0);
      if (score) s += score(c);
      if (s < bs) {
        bs = s;
        best = c;
      }
    }
    return best;
  }
  random(near, r, rng = Math.random) {
    for (let i = 0; i < 24; i++) {
      const a = rng() * 6.283,
        d = Math.sqrt(rng()) * r,
        n = this.node(near.x + Math.cos(a) * d, near.y, near.z + Math.sin(a) * d, 1);
      if (n) return n;
    }
    return null;
  }
}

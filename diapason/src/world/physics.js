// Collision world: oriented boxes and upright cylinders in a spatial hash. No triangles.
// Used for walking, bullets, sight lines and building the nav grid.
const CELL = 3;
export const HIT = { MOVE: 1, SHOT: 2, SIGHT: 4 };

export class Physics {
  constructor() {
    this.grid = new Map();
    this.all = [];
    this.dynamic = [];
    this.stamp = 0;
    this.big = [];
  }

  _bounds(c) {
    if (c.type === 'cyl') return [c.c[0] - c.r, c.c[1] - c.hh, c.c[2] - c.r, c.c[0] + c.r, c.c[1] + c.hh, c.c[2] + c.r];
    const e = [0, 1, 2].map((k) => Math.abs(c.ax[0][k]) * c.h[0] + Math.abs(c.ax[1][k]) * c.h[1] + Math.abs(c.ax[2][k]) * c.h[2]);
    return [c.c[0] - e[0], c.c[1] - e[1], c.c[2] - e[2], c.c[0] + e[0], c.c[1] + e[1], c.c[2] + e[2]];
  }
  _mask(c) {
    return c.mask ?? (c.soft ? 0 : HIT.MOVE) | (c.noShot ? 0 : HIT.SHOT) | (c.see ? 0 : HIT.SIGHT);
  }

  /** Static collider (from the builder). */
  add(c) {
    c.b = this._bounds(c);
    c.mask = this._mask(c);
    c.on = true;
    c.stamp = 0;
    this.all.push(c);
    const x0 = Math.floor(c.b[0] / CELL),
      x1 = Math.floor(c.b[3] / CELL),
      z0 = Math.floor(c.b[2] / CELL),
      z1 = Math.floor(c.b[5] / CELL);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 4000) {
      this.big.push(c);
      return c;
    }
    for (let x = x0; x <= x1; x++)
      for (let z = z0; z <= z1; z++) {
        const k = (x * 73856093) ^ (z * 19349663);
        let l = this.grid.get(k);
        if (!l) this.grid.set(k, (l = []));
        l.push(c);
      }
    return c;
  }
  /** Collider that moves or toggles: doors, lifts, vehicles. Edit c.c / c.ax then call touch(c). */
  addDynamic(c) {
    if (c.type !== 'cyl' && !c.ax)
      c.ax = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ];
    c.b = this._bounds(c);
    c.mask = this._mask(c);
    c.on = c.on ?? true;
    c.dyn = true;
    c.stamp = 0;
    this.dynamic.push(c);
    return c;
  }
  touch(c) {
    c.b = this._bounds(c);
  }
  remove(c) {
    const i = this.dynamic.indexOf(c);
    if (i >= 0) this.dynamic.splice(i, 1);
    c.on = false;
  }

  /** What might touch this square. The next call fills the same list again: be through with it before you ask anew. */
  _near(x0, z0, x1, z1) {
    const found = (this._found ||= []);
    found.length = 0;
    const st = ++this.stamp,
      a = Math.floor(x0 / CELL),
      b = Math.floor(x1 / CELL),
      c = Math.floor(z0 / CELL),
      d = Math.floor(z1 / CELL);
    for (let x = a; x <= b; x++)
      for (let z = c; z <= d; z++) {
        const l = this.grid.get((x * 73856093) ^ (z * 19349663));
        if (l)
          for (const o of l)
            if (o.stamp !== st) {
              o.stamp = st;
              if (o.on) found.push(o);
            }
      }
    for (const o of this.big) if (o.on) found.push(o);
    for (const o of this.dynamic) if (o.on) found.push(o);
    return found;
  }

  /** Closest point on a collider to p, with outward normal and signed distance. */
  _closest(c, x, y, z, out) {
    if (c.type === 'cyl') {
      const dx = x - c.c[0],
        dz = z - c.c[2],
        dy = y - c.c[1],
        r = Math.sqrt(dx * dx + dz * dz) || 1e-6, // hypot() leaves garbage, and this is asked thousands of times a second
        qy = Math.max(-c.hh, Math.min(c.hh, dy));
      if (r <= c.r && Math.abs(dy) <= c.hh) {
        const side = c.r - r,
          cap = c.hh - Math.abs(dy);
        if (side < cap) {
          out.nx = dx / r;
          out.ny = 0;
          out.nz = dz / r;
          out.d = -side;
        } else {
          out.nx = 0;
          out.ny = Math.sign(dy) || 1;
          out.nz = 0;
          out.d = -cap;
        }
        return out;
      }
      const rr = Math.min(r, c.r),
        px = (dx / r) * rr,
        pz = (dz / r) * rr,
        ex = dx - px,
        ey = dy - qy,
        ez = dz - pz,
        d = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6;
      out.nx = ex / d;
      out.ny = ey / d;
      out.nz = ez / d;
      out.d = d;
      return out;
    }
    const a = c.ax,
      h = c.h,
      dx = x - c.c[0],
      dy = y - c.c[1],
      dz = z - c.c[2];
    const p = dx * a[0][0] + dy * a[0][1] + dz * a[0][2],
      q = dx * a[1][0] + dy * a[1][1] + dz * a[1][2],
      s = dx * a[2][0] + dy * a[2][1] + dz * a[2][2];
    const cp = Math.max(-h[0], Math.min(h[0], p)),
      cq = Math.max(-h[1], Math.min(h[1], q)),
      cs = Math.max(-h[2], Math.min(h[2], s));
    let ex = p - cp,
      ey = q - cq,
      ez = s - cs,
      d = Math.sqrt(ex * ex + ey * ey + ez * ez);
    if (d < 1e-6) {
      const m = [h[0] - Math.abs(p), h[1] - Math.abs(q), h[2] - Math.abs(s)],
        i = m[0] < m[1] ? (m[0] < m[2] ? 0 : 2) : m[1] < m[2] ? 1 : 2,
        sg = Math.sign([p, q, s][i]) || 1;
      out.nx = a[i][0] * sg;
      out.ny = a[i][1] * sg;
      out.nz = a[i][2] * sg;
      out.d = -m[i];
      return out;
    }
    ex /= d;
    ey /= d;
    ez /= d;
    out.nx = a[0][0] * ex + a[1][0] * ey + a[2][0] * ez;
    out.ny = a[0][1] * ex + a[1][1] * ey + a[2][1] * ez;
    out.nz = a[0][2] * ex + a[1][2] * ey + a[2][2] * ez;
    out.d = d;
    return out;
  }

  /**
   * Push a standing capsule (feet at pos) out of the world. Mutates pos {x,y,z}. Returns contact info.
   * step: a lip no higher than this above the feet is climbed, not run into, however little of it was reached this time.
   */
  resolve(pos, r, h, res = {}, step = 0) {
    res.ground = false;
    res.wall = false;
    res.ceil = false;
    res.surf = null;
    res.on = null;
    const o = this._o || (this._o = {});
    for (let it = 0; it < 4; it++) {
      let any = false;
      for (const c of this._near(pos.x - r - 0.1, pos.z - r - 0.1, pos.x + r + 0.1, pos.z + r + 0.1)) {
        if (!(c.mask & HIT.MOVE) || c.b[4] < pos.y - 0.05 || c.b[1] > pos.y + h + 0.05) continue;
        const y0 = pos.y + r,
          y1 = pos.y + Math.max(r, h - r); // the capsule as its nearest sphere to this collider
        const cy =
          c.type === 'cyl' || Math.abs(c.ax[1][1]) > 0.999 ? Math.max(y0, Math.min(y1, Math.max(c.b[1], Math.min(c.b[4], (y0 + y1) / 2)))) : null;
        const ys = cy === null ? [y0, (y0 + y1) / 2, y1] : [cy, y0];
        const feet = pos.y; // where ys were measured from: whoever has been lifted meanwhile is higher up, and is not lifted twice
        for (const y of ys) {
          this._closest(c, pos.x, y + pos.y - feet, pos.z, o);
          if (o.d >= r - 1e-4) continue;
          const k = r - o.d;
          if (o.ny > 0.6 || (o.ny > 0.25 && c.b[4] - pos.y < step)) {
            pos.y += k / o.ny;
            res.ground = true;
            res.surf = c.surf;
            res.on = c;
          } else {
            pos.x += o.nx * k;
            pos.z += o.nz * k;
            if (o.ny < -0.5) {
              pos.y += o.ny * k;
              res.ceil = true;
            } else {
              res.wall = true;
              res.wx = o.nx;
              res.wz = o.nz;
            }
          }
          any = true;
        }
      }
      if (!any) break;
    }
    return res;
  }

  /** Height of the first walkable surface below (x, yFrom, z), or null. */
  floor(x, z, yFrom, maxDrop = 50) {
    const h = this.ray(x, yFrom, z, 0, -1, 0, maxDrop, HIT.MOVE);
    return h ? h.y : null;
  }

  /** Nearest hit along a ray. Direction must be unit length. */
  ray(ox, oy, oz, dx, dy, dz, max = 200, mask = HIT.SHOT, ignore = null) {
    let best = max,
      hit = null;
    const res = this._r || (this._r = {});
    const test = (c) => {
      if (!c.on || !(c.mask & mask) || c === ignore) return;
      const t = this._rayC(c, ox, oy, oz, dx, dy, dz, best, res);
      if (t >= 0 && t < best) {
        best = t;
        hit = hit || {};
        hit.c = c;
        hit.nx = res.nx;
        hit.ny = res.ny;
        hit.nz = res.nz;
      }
    };
    const st = ++this.stamp;
    let x = Math.floor(ox / CELL),
      z = Math.floor(oz / CELL);
    const sx = dx > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1,
      ix = Math.abs(CELL / (dx || 1e-9)),
      iz = Math.abs(CELL / (dz || 1e-9));
    let tx = (dx > 0 ? (x + 1) * CELL - ox : ox - x * CELL) / Math.abs(dx || 1e-9),
      tz = (dz > 0 ? (z + 1) * CELL - oz : oz - z * CELL) / Math.abs(dz || 1e-9),
      t = 0;
    for (let n = 0; n < 400 && t <= best; n++) {
      const l = this.grid.get((x * 73856093) ^ (z * 19349663));
      if (l)
        for (const c of l)
          if (c.stamp !== st) {
            c.stamp = st;
            test(c);
          }
      if (tx < tz) {
        t = tx;
        tx += ix;
        x += sx;
      } else {
        t = tz;
        tz += iz;
        z += sz;
      }
    }
    for (const c of this.big) test(c);
    for (const c of this.dynamic) test(c);
    if (!hit) return null;
    hit.t = best;
    hit.x = ox + dx * best;
    hit.y = oy + dy * best;
    hit.z = oz + dz * best;
    return hit;
  }
  _rayC(c, ox, oy, oz, dx, dy, dz, max, res) {
    if (c.type === 'cyl') {
      const x = ox - c.c[0],
        z = oz - c.c[2],
        a = dx * dx + dz * dz,
        b = x * dx + z * dz,
        k = x * x + z * z - c.r * c.r,
        y0 = c.c[1] - c.hh,
        y1 = c.c[1] + c.hh;
      let best = -1;
      if (a > 1e-9) {
        const D = b * b - a * k;
        if (D >= 0) {
          const t = (-b - Math.sqrt(D)) / a,
            y = oy + dy * t;
          if (t >= 0 && y >= y0 && y <= y1) {
            best = t;
            res.nx = (x + dx * t) / c.r;
            res.ny = 0;
            res.nz = (z + dz * t) / c.r;
          }
        }
      }
      if (Math.abs(dy) > 1e-9) {
        const Y = dy > 0 ? y0 : y1,
          t = (Y - oy) / dy,
          px = x + dx * t,
          pz = z + dz * t;
        if (t >= 0 && px * px + pz * pz <= c.r * c.r && (best < 0 || t < best)) {
          best = t;
          res.nx = 0;
          res.ny = dy > 0 ? -1 : 1;
          res.nz = 0;
        }
      }
      return best;
    }
    const a = c.ax,
      px = c.c[0] - ox,
      py = c.c[1] - oy,
      pz = c.c[2] - oz;
    let t0 = -1e9,
      t1 = max,
      ni = 0,
      ns = 1;
    for (let i = 0; i < 3; i++) {
      const e = a[i][0] * px + a[i][1] * py + a[i][2] * pz,
        f = a[i][0] * dx + a[i][1] * dy + a[i][2] * dz,
        h = c.h[i];
      if (Math.abs(f) > 1e-7) {
        let u = (e - h) / f,
          v = (e + h) / f,
          s = -1;
        if (u > v) {
          const q = u;
          u = v;
          v = q;
          s = 1;
        }
        if (u > t0) {
          t0 = u;
          ni = i;
          ns = s;
        }
        if (v < t1) t1 = v;
        if (t0 > t1) return -1;
      } else if (Math.abs(e) > h) return -1;
    }
    if (t0 < 0) return -1;
    res.nx = a[ni][0] * ns;
    res.ny = a[ni][1] * ns;
    res.nz = a[ni][2] * ns;
    return t0;
  }
  /** True when nothing opaque stands between two points. */
  sees(ax, ay, az, bx, by, bz, mask = HIT.SIGHT) {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      l = Math.hypot(dx, dy, dz) || 1e-6;
    return !this.ray(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05, mask);
  }
}

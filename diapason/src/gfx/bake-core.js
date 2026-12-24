// Light baker. Pure number-crunching: runs in workers, or on the main thread if workers are refused.
// Occluders are voxelised; rays step through the voxels. Output per vertex:
//   aL0 = main-layer light (rgb sqrt-encoded, a = range/16)   aL1 = dominant direction (xyz) + alert light (w)
// plus a grid of probes (L1 spherical harmonics) for everything that moves.
//
// The work comes in three phases so that several workers can share it. Each has its own Baker:
//   direct(segments)      lamps and occlusion at vertices  -> bounce map (merge them all, give everyone the sum)
//   probes(rad, k0, k1)   probe slices                      -> partial grids (merge, give everyone the whole)
//   combine(ind, ok)      final encoding of the vertices from phase one

export class Baker {
  /** job: { occ, lights, bounds, rays, ambient, sky, cell, probeStep } */
  constructor(job) {
    Object.assign(this, setup(job));
  }
}

/** Add one bounce map into another. Maps are { keys:Float64Array, vals:Float32Array(4 per key) }. */
export function mergeRad(list) {
  const m = new Map();
  for (const { keys, vals } of list)
    for (let i = 0; i < keys.length; i++) {
      let s = m.get(keys[i]);
      if (!s) m.set(keys[i], (s = [0, 0, 0, 0]));
      for (let c = 0; c < 4; c++) s[c] += vals[i * 4 + c];
    }
  return packRad(m);
}
function packRad(m) {
  const keys = new Float64Array(m.size);
  const vals = new Float32Array(m.size * 4);
  let i = 0;
  for (const [k, s] of m) {
    keys[i] = k;
    vals.set(s, i++ * 4);
  }
  return { keys, vals };
}

/** Probe grid dimensions for a job. */
export function probeGrid({ bounds, probeStep = 2 }) {
  const n = (k) => Math.max(2, Math.ceil((bounds[k + 3] - bounds[k]) / probeStep) + 1);
  return { nx: n(0), ny: n(1), nz: n(2), step: probeStep, min: [bounds[0], bounds[1] + 0.3, bounds[2]] };
}

function setup(job) {
  const { occ, lights, bounds, rays = 12, ambient = [0.02, 0.02, 0.022], sky = null, cell = 0.25, probeStep = 2 } = job;
  // ---- voxels ----------------------------------------------------------------
  const pad = 1,
    ox = bounds[0] - pad,
    oy = bounds[1] - pad,
    oz = bounds[2] - pad;
  let cs = cell;
  const vol = (c) => Math.ceil((bounds[3] + pad - ox) / c) * Math.ceil((bounds[4] + pad - oy) / c) * Math.ceil((bounds[5] + pad - oz) / c);
  while (vol(cs) > 28e6) cs *= 1.12;
  const NX = Math.ceil((bounds[3] + pad - ox) / cs) + 1,
    NY = Math.ceil((bounds[4] + pad - oy) / cs) + 1,
    NZ = Math.ceil((bounds[5] + pad - oz) / cs) + 1;
  const vox = new Uint8Array(NX * NY * NZ),
    inv = 1 / cs;
  const at = (x, y, z) => x + NX * (y + NY * z);
  for (const o of occ) {
    if (o.type === 'cyl') {
      const x0 = Math.max(0, Math.floor((o.c[0] - o.r - ox) * inv)),
        x1 = Math.min(NX - 1, Math.floor((o.c[0] + o.r - ox) * inv)),
        z0 = Math.max(0, Math.floor((o.c[2] - o.r - oz) * inv)),
        z1 = Math.min(NZ - 1, Math.floor((o.c[2] + o.r - oz) * inv)),
        y0 = Math.max(0, Math.floor((o.c[1] - o.hh - oy) * inv + 0.02)),
        y1 = Math.min(NY - 1, Math.floor((o.c[1] + o.hh - oy) * inv - 0.02)),
        R = o.r + cs * 0.15;
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++) {
          const dx = ox + (x + 0.5) * cs - o.c[0],
            dz = oz + (z + 0.5) * cs - o.c[2];
          if (dx * dx + dz * dz > R * R) continue;
          for (let y = y0; y <= y1; y++) vox[at(x, y, z)] = 1;
        }
      continue;
    }
    const a = o.ax,
      h = o.h,
      ex = [0, 1, 2].map((k) => Math.abs(a[0][k]) * h[0] + Math.abs(a[1][k]) * h[1] + Math.abs(a[2][k]) * h[2]);
    const lo = [0, 1, 2].map((k) => Math.max(0, Math.floor((o.c[k] - ex[k] - [ox, oy, oz][k]) * inv + 0.02))),
      hi = [0, 1, 2].map((k) => Math.min([NX, NY, NZ][k] - 1, Math.floor((o.c[k] + ex[k] - [ox, oy, oz][k]) * inv - 0.02)));
    const axis = Math.abs(a[0][0]) + Math.abs(a[0][1]) + Math.abs(a[0][2]) < 1.001 && Math.abs(a[1][1]) > 0.999,
      g = cs * 0.5;
    for (let z = lo[2]; z <= hi[2]; z++)
      for (let y = lo[1]; y <= hi[1]; y++)
        for (let x = lo[0]; x <= hi[0]; x++) {
          if (!axis) {
            const dx = ox + (x + 0.5) * cs - o.c[0],
              dy = oy + (y + 0.5) * cs - o.c[1],
              dz = oz + (z + 0.5) * cs - o.c[2];
            if (
              Math.abs(dx * a[0][0] + dy * a[0][1] + dz * a[0][2]) > h[0] + g ||
              Math.abs(dx * a[1][0] + dy * a[1][1] + dz * a[1][2]) > h[1] + g ||
              Math.abs(dx * a[2][0] + dy * a[2][1] + dz * a[2][2]) > h[2] + g
            )
              continue;
          }
          vox[at(x, y, z)] = 1;
        }
  }
  const solidAt = (x, y, z) => {
    const i = Math.floor((x - ox) * inv),
      j = Math.floor((y - oy) * inv),
      k = Math.floor((z - oz) * inv);
    return i >= 0 && j >= 0 && k >= 0 && i < NX && j < NY && k < NZ && vox[at(i, j, k)] === 1;
  };
  // Step a ray; returns hit distance, or -1 when it travels maxD freely. Leaves the hit voxel in HV.
  const HV = [0, 0, 0];
  const trace = (px, py, pz, dx, dy, dz, maxD) => {
    let x = (px - ox) * inv,
      y = (py - oy) * inv,
      z = (pz - oz) * inv,
      i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z);
    const sx = dx > 0 ? 1 : -1,
      sy = dy > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1,
      ix = Math.abs(1 / (dx || 1e-9)),
      iy = Math.abs(1 / (dy || 1e-9)),
      iz = Math.abs(1 / (dz || 1e-9));
    let tx = (dx > 0 ? i + 1 - x : x - i) * ix,
      ty = (dy > 0 ? j + 1 - y : y - j) * iy,
      tz = (dz > 0 ? k + 1 - z : z - k) * iz,
      t = 0;
    const m = maxD * inv;
    for (;;) {
      if (tx < ty) {
        if (tx < tz) {
          i += sx;
          t = tx;
          tx += ix;
        } else {
          k += sz;
          t = tz;
          tz += iz;
        }
      } else if (ty < tz) {
        j += sy;
        t = ty;
        ty += iy;
      } else {
        k += sz;
        t = tz;
        tz += iz;
      }
      if (t > m) return -1;
      if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) return -1;
      if (vox[at(i, j, k)]) {
        HV[0] = i;
        HV[1] = j;
        HV[2] = k;
        return t * cs;
      }
    }
  };
  // ---- lights as sample points -------------------------------------------------
  const LS = lights.map((l) => {
    const pts = [];
    if (l.type === 'tube' && l.pos2) {
      const L = Math.hypot(l.pos2[0] - l.pos[0], l.pos2[1] - l.pos[1], l.pos2[2] - l.pos[2]),
        n = Math.max(2, Math.min(12, Math.round(L / 1.2) + 1));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        pts.push([l.pos[0] + (l.pos2[0] - l.pos[0]) * t, l.pos[1] + (l.pos2[1] - l.pos[1]) * t, l.pos[2] + (l.pos2[2] - l.pos[2]) * t]);
      }
    } else if (l.type === 'rect') {
      const n = l.dir,
        u = l.u,
        v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]],
        a = Math.max(1, Math.min(5, Math.round(l.w / 1.6))),
        b = Math.max(1, Math.min(4, Math.round(l.h / 1.6)));
      for (let i = 0; i < a; i++)
        for (let j = 0; j < b; j++) {
          const p = ((i + 0.5) / a - 0.5) * l.w,
            q = ((j + 0.5) / b - 0.5) * l.h;
          pts.push([l.pos[0] + u[0] * p + v[0] * q, l.pos[1] + u[1] * p + v[1] * q, l.pos[2] + u[2] * p + v[2] * q]);
        }
    } else pts.push(l.pos);
    return {
      ...l,
      pts,
      w: 1 / pts.length,
      c0: Math.cos(l.angle ?? 0.6),
      c1: Math.cos((l.angle ?? 0.6) * (l.soft ?? 0.55)),
      r2: l.range * l.range,
      s2: Math.max(0.05, l.size * l.size),
    };
  });
  let seed = 1234567;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  // Coarse buckets of lights so each vertex only looks at its neighbours.
  const LG = 6,
    lgx = Math.ceil((NX * cs) / LG) + 1,
    lgy = Math.ceil((NY * cs) / LG) + 1,
    lgz = Math.ceil((NZ * cs) / LG) + 1,
    buckets = new Map();
  LS.forEach((l, li) => {
    let a = [1e9, 1e9, 1e9],
      b = [-1e9, -1e9, -1e9];
    for (const p of l.pts)
      for (let k = 0; k < 3; k++) {
        a[k] = Math.min(a[k], p[k] - l.range);
        b[k] = Math.max(b[k], p[k] + l.range);
      }
    const f = (v, o, n) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / LG)));
    for (let x = f(a[0], ox, lgx); x <= f(b[0], ox, lgx); x++)
      for (let y = f(a[1], oy, lgy); y <= f(b[1], oy, lgy); y++)
        for (let z = f(a[2], oz, lgz); z <= f(b[2], oz, lgz); z++) {
          const key = x + lgx * (y + lgy * z);
          let s = buckets.get(key);
          if (!s) buckets.set(key, (s = []));
          s.push(li);
        }
  });
  const near = (x, y, z) =>
    buckets.get(
      Math.max(0, Math.min(lgx - 1, Math.floor((x - ox) / LG))) +
        lgx * (Math.max(0, Math.min(lgy - 1, Math.floor((y - oy) / LG))) + lgy * Math.max(0, Math.min(lgz - 1, Math.floor((z - oz) / LG)))),
    ) || [];
  // Step off our own surface into open air. Trim is often half buried in a wall or ceiling, so if the
  // way straight out is blocked, sidle along each axis too. Result in FP; false if truly enclosed.
  const FP = [0, 0, 0],
    NUDGE = [
      [0, -1, 0],
      [0, 1, 0],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
  const free = (x, y, z, nx, ny, nz) => {
    let d = cs * 0.75;
    for (let i = 0; i < 4; i++) {
      if (!solidAt(x + nx * d, y + ny * d, z + nz * d)) {
        FP[0] = x + nx * d;
        FP[1] = y + ny * d;
        FP[2] = z + nz * d;
        return true;
      }
      d += cs * 0.5;
    }
    for (const k of [1.05, 1.9])
      for (const o of NUDGE) {
        const X = x + nx * cs * 0.8 + o[0] * cs * k,
          Y = y + ny * cs * 0.8 + o[1] * cs * k,
          Z = z + nz * cs * 0.8 + o[2] * cs * k;
        if (!solidAt(X, Y, Z)) {
          FP[0] = X;
          FP[1] = Y;
          FP[2] = Z;
          return true;
        }
      }
    return false;
  };
  // Light arriving at a point from every lamp. n = null collects without a surface (for probes).
  const acc = { r: 0, g: 0, b: 0, x: 0, y: 0, z: 0, al: 0 };
  const probeSH = new Float64Array(13);
  const gather = (x, y, z, n, sh) => {
    acc.r = acc.g = acc.b = acc.x = acc.y = acc.z = acc.al = 0;
    let sx = x,
      sy = y,
      sz = z;
    if (n) {
      if (!free(x, y, z, n[0], n[1], n[2])) return;
      sx = FP[0];
      sy = FP[1];
      sz = FP[2];
    }
    for (const li of near(x, y, z)) {
      const l = LS[li];
      for (const p of l.pts) {
        const j = l.size;
        let dx = p[0] + (rnd() - 0.5) * j - x,
          dy = p[1] + (rnd() - 0.5) * j - y,
          dz = p[2] + (rnd() - 0.5) * j - z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > l.r2) continue;
        const d = Math.sqrt(d2) || 1e-4;
        dx /= d;
        dy /= d;
        dz /= d;
        let k = n ? dx * n[0] + dy * n[1] + dz * n[2] : 1;
        if (n) {
          k = (k + 0.12) / 1.12;
          if (k <= 0) continue;
        }
        const wd = 1 - (d2 / l.r2) * (d2 / l.r2);
        k *= (l.power * l.w * wd * wd) / (d2 + l.s2 + 0.35);
        if (l.type === 'spot') {
          const c = -(dx * l.dir[0] + dy * l.dir[1] + dz * l.dir[2]);
          if (c <= l.c0) continue;
          const s = Math.min(1, (c - l.c0) / (l.c1 - l.c0 || 1e-6));
          k *= s * s * (3 - 2 * s);
        } else if (l.type === 'rect') {
          const c = -(dx * l.dir[0] + dy * l.dir[1] + dz * l.dir[2]);
          if (c <= 0) continue;
          k *= c;
        }
        if (k < 0.0025) continue;
        if (!l.noShadow) {
          const ex = p[0] - sx,
            ey = p[1] - sy,
            ez = p[2] - sz,
            el = Math.hypot(ex, ey, ez) || 1e-4,
            stop = el - (l.clear ?? 0.45);
          if (stop > 0 && trace(sx, sy, sz, ex / el, ey / el, ez / el, stop) >= 0) continue;
        }
        if (l.group === 'alert') {
          acc.al += k;
          if (sh) sh[12] += k * 0.5;
          continue;
        }
        acc.r += l.color[0] * k;
        acc.g += l.color[1] * k;
        acc.b += l.color[2] * k;
        const lum = k * (l.color[0] * 0.3 + l.color[1] * 0.59 + l.color[2] * 0.11);
        acc.x += dx * lum;
        acc.y += dy * lum;
        acc.z += dz * lum;
        if (sh)
          for (let c = 0; c < 3; c++) {
            const v = l.color[c] * k;
            sh[c] += v * 0.42;
            sh[3 + c] += v * dx * 0.5;
            sh[6 + c] += v * dy * 0.5;
            sh[9 + c] += v * dz * 0.5;
          }
      }
    }
  };
  // ---- phase one: direct light at vertices -----------------------------------------
  // what each lit surface gives back is splatted into coarse voxels for the bounce
  const RS = 0.75,
    rk = (x, y, z) => Math.floor((x - ox) / RS) + 4096 * (Math.floor((y - oy) / RS) + 4096 * Math.floor((z - oz) / RS));
  let mine = [];
  /** segments: [{ pos, nor, col, alb, seed }] */
  const direct = (segments, onProgress = () => {}) => {
    mine = segments;
    const total = segments.reduce((s, m) => s + m.pos.length / 3, 0) || 1,
      rad = new Map();
    let done = 0;
    for (const m of segments) {
      const n = m.pos.length / 3;
      seed = m.seed | 0;
      m.L = new Float32Array(n * 3);
      m.D = new Float32Array(n * 3);
      m.A = new Float32Array(n);
      m.O = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = m.pos[i * 3],
          y = m.pos[i * 3 + 1],
          z = m.pos[i * 3 + 2],
          N = [m.nor[i * 4] / 32767, m.nor[i * 4 + 1] / 32767, m.nor[i * 4 + 2] / 32767];
        gather(x, y, z, N, null);
        m.L[i * 3] = acc.r;
        m.L[i * 3 + 1] = acc.g;
        m.L[i * 3 + 2] = acc.b;
        m.D[i * 3] = acc.x;
        m.D[i * 3 + 1] = acc.y;
        m.D[i * 3 + 2] = acc.z;
        m.A[i] = acc.al;
        // short-range occlusion, cosine weighted
        let open = 0;
        if (free(x, y, z, N[0], N[1], N[2])) {
          const sx = FP[0],
            sy = FP[1],
            sz = FP[2],
            tx = Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
          let ux = N[1] * tx[2] - N[2] * tx[1],
            uy = N[2] * tx[0] - N[0] * tx[2],
            uz = N[0] * tx[1] - N[1] * tx[0];
          const ul = Math.hypot(ux, uy, uz) || 1;
          ux /= ul;
          uy /= ul;
          uz /= ul;
          const vx = N[1] * uz - N[2] * uy,
            vy = N[2] * ux - N[0] * uz,
            vz = N[0] * uy - N[1] * ux,
            ph = rnd() * 6.283;
          for (let q = 0; q < rays; q++) {
            const u = (q + 0.5) / rays,
              r = Math.sqrt(u),
              a = ph + q * 2.39996,
              c = Math.sqrt(1 - u),
              p = r * Math.cos(a),
              s = r * Math.sin(a);
            const h = trace(sx, sy, sz, ux * p + vx * s + N[0] * c, uy * p + vy * s + N[1] * c, uz * p + vz * s + N[2] * c, 2.2);
            open += h < 0 ? 1 : Math.min(1, h / 2.2) * 0.85;
          }
          open /= rays;
        }
        m.O[i] = open;
        const k = rk(x + N[0] * 0.1, y + N[1] * 0.1, z + N[2] * 0.1);
        let s = rad.get(k);
        if (!s) rad.set(k, (s = [0, 0, 0, 0]));
        const cr = (m.col[i * 4] / 255) ** 2 * m.alb[0],
          cg = (m.col[i * 4 + 1] / 255) ** 2 * m.alb[1],
          cb = (m.col[i * 4 + 2] / 255) ** 2 * m.alb[2];
        s[0] += m.L[i * 3] * cr;
        s[1] += m.L[i * 3 + 1] * cg;
        s[2] += m.L[i * 3 + 2] * cb;
        s[3]++;
        if ((++done & 4095) === 0) onProgress(done / total);
      }
    }
    return packRad(rad);
  };
  // ---- phase two: probes ----------------------------------------------------------------
  const { nx: PX, ny: PY, nz: PZ, step: PS } = probeGrid(job);
  let IND = null,
    ok = null;
  /** Compute slices k0..k1-1 of the probe grid. rad = the merged bounce map. */
  const probes = (radPacked, k0, k1, onProgress = () => {}) => {
    const rad = new Map();
    for (let i = 0; i < radPacked.keys.length; i++) rad.set(radPacked.keys[i], radPacked.vals.subarray(i * 4, i * 4 + 4));
    const slice = PX * PY,
      base = k0 * slice,
      NP = slice * (k1 - k0),
      SH = new Float32Array(NP * 13),
      IN = new Float32Array(NP * 12),
      okk = new Uint8Array(NP),
      R = Math.max(24, rays * 3),
      dirs = [];
    for (let i = 0; i < R; i++) {
      const y = 1 - (2 * (i + 0.5)) / R,
        r = Math.sqrt(1 - y * y),
        a = i * 2.399963;
      dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    const pPos = (i, j, k) => [bounds[0] + i * PS, bounds[1] + j * PS + 0.3, bounds[2] + k * PS];
    const fetch = (px, py, pz) => {
      const k = rk(px, py, pz);
      let s = rad.get(k);
      if (s) return s;
      for (let q = 1; q <= 26; q++) {
        const a = (q % 3) - 1,
          b = (Math.floor(q / 3) % 3) - 1,
          c = (Math.floor(q / 9) % 3) - 1;
        s = rad.get(k + a + 4096 * (b + 4096 * c));
        if (s) return s;
      }
      return null;
    };
    for (let k = k0; k < k1; k++) {
      seed = 7919 * (k + 1);
      for (let j = 0; j < PY; j++)
        for (let i = 0; i < PX; i++) {
          const id = i + PX * (j + PY * k) - base,
            p = pPos(i, j, k);
          if (solidAt(p[0], p[1], p[2])) {
            let moved = false;
            for (const o of [
              [0, 0.6, 0],
              [0.6, 0, 0],
              [-0.6, 0, 0],
              [0, 0, 0.6],
              [0, 0, -0.6],
            ])
              if (!solidAt(p[0] + o[0], p[1] + o[1], p[2] + o[2])) {
                p[0] += o[0];
                p[1] += o[1];
                p[2] += o[2];
                moved = true;
                break;
              }
            if (!moved) continue;
          }
          okk[id] = 1;
          const o = id * 12;
          for (const d of dirs) {
            const h = trace(p[0], p[1], p[2], d[0], d[1], d[2], 60);
            let c;
            if (h < 0) c = sky ? (Array.isArray(sky[0]) ? sky[d[1] > 0 ? 0 : 1] : sky) : ambient;
            else {
              const s = fetch(p[0] + d[0] * (h - 0.05), p[1] + d[1] * (h - 0.05), p[2] + d[2] * (h - 0.05));
              c = s ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : ambient;
            }
            for (let q = 0; q < 3; q++) {
              const v = c[q] / R;
              IN[o + q] += v;
              IN[o + 3 + q] += v * d[0] * 1.6;
              IN[o + 6 + q] += v * d[1] * 1.6;
              IN[o + 9 + q] += v * d[2] * 1.6;
            }
          }
          probeSH.fill(0);
          gather(p[0], p[1], p[2], null, probeSH);
          for (let q = 0; q < 13; q++) SH[id * 13 + q] = probeSH[q] + (q < 12 ? IN[o + q] : 0) + (q < 3 ? ambient[q] : 0);
        }
      onProgress((k - k0 + 1) / (k1 - k0));
    }
    return { sh: SH, ind: IN, ok: okk, k0, k1 };
  };
  const indirect = (x, y, z, N, out) => {
    const fx = (x - bounds[0]) / PS,
      fy = (y - bounds[1] - 0.3) / PS,
      fz = (z - bounds[2]) / PS,
      i0 = Math.floor(fx),
      j0 = Math.floor(fy),
      k0 = Math.floor(fz);
    let w = 0;
    out[0] = out[1] = out[2] = 0;
    for (let q = 0; q < 8; q++) {
      const i = i0 + (q & 1),
        j = j0 + ((q >> 1) & 1),
        k = k0 + (q >> 2);
      if (i < 0 || j < 0 || k < 0 || i >= PX || j >= PY || k >= PZ) continue;
      const id = i + PX * (j + PY * k);
      if (!ok[id]) continue;
      const p = [bounds[0] + i * PS - x, bounds[1] + j * PS + 0.3 - y, bounds[2] + k * PS - z];
      const face = (p[0] * N[0] + p[1] * N[1] + p[2] * N[2]) / (Math.hypot(...p) || 1);
      const ww = (1 - Math.abs(fx - i)) * (1 - Math.abs(fy - j)) * (1 - Math.abs(fz - k)) * Math.max(0.02, face + 0.3) + 1e-5;
      w += ww;
      const o = id * 12;
      for (let c = 0; c < 3; c++) out[c] += ww * Math.max(0, IND[o + c] + N[0] * IND[o + 3 + c] + N[1] * IND[o + 6 + c] + N[2] * IND[o + 9 + c]);
    }
    if (w > 0) {
      out[0] /= w;
      out[1] /= w;
      out[2] /= w;
    }
  };
  // ---- phase three: combine and encode -------------------------------------------------------
  const combine = (indAll, okAll) => {
    IND = indAll;
    ok = okAll;
    const out = [],
      ind = [0, 0, 0];
    for (const m of mine) {
      const n = m.pos.length / 3,
        L0 = new Uint8Array(n * 4),
        L1 = new Int8Array(n * 4);
      for (let i = 0; i < n; i++) {
        const N = [m.nor[i * 4] / 32767, m.nor[i * 4 + 1] / 32767, m.nor[i * 4 + 2] / 32767];
        indirect(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], N, ind);
        const ao = m.O[i],
          dao = 0.55 + 0.45 * ao;
        const r = m.L[i * 3] * dao + (ind[0] * 1.25 + ambient[0]) * ao,
          g = m.L[i * 3 + 1] * dao + (ind[1] * 1.25 + ambient[1]) * ao,
          b = m.L[i * 3 + 2] * dao + (ind[2] * 1.25 + ambient[2]) * ao;
        const M = Math.min(16, Math.max(r, g, b, 1e-5)),
          a = Math.max(1, Math.ceil((M / 16) * 255)),
          s = 1 / ((a / 255) * 16);
        L0[i * 4] = Math.sqrt(Math.min(1, r * s)) * 255;
        L0[i * 4 + 1] = Math.sqrt(Math.min(1, g * s)) * 255;
        L0[i * 4 + 2] = Math.sqrt(Math.min(1, b * s)) * 255;
        L0[i * 4 + 3] = a;
        const dl = Math.hypot(m.D[i * 3], m.D[i * 3 + 1], m.D[i * 3 + 2]) || 1,
          lum = r * 0.3 + g * 0.59 + b * 0.11 + 1e-5,
          k = Math.min(1, dl / lum) / dl;
        L1[i * 4] = m.D[i * 3] * k * 127;
        L1[i * 4 + 1] = m.D[i * 3 + 1] * k * 127;
        L1[i * 4 + 2] = m.D[i * 3 + 2] * k * 127;
        L1[i * 4 + 3] = Math.min(1, m.A[i] * 0.5 * dao) * 127;
      }
      out.push({ L0, L1 });
    }
    mine = [];
    return out;
  };
  return { direct, probes, combine };
}

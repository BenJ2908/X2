// Things that breathe: pleated leather from a yard high to a hundred feet, still or moving.
import * as THREE from 'three';
import { clamp, smooth } from '../../../core/util.js';
import { bolts, rivets, post, strut, pairs, mat as pick, shaded } from './common.js';
import { floodlight } from './lamps.js';

/** Rounded rectangle in plan, clockwise from above so that outward is on the right: [{ x, z, nx, nz, s (distance along) }]. */
export function footprint(w, d, r, step = 2, arcs = 4) {
  const out = [];
  const x = w / 2 - r;
  const z = d / 2 - r;
  const corners = [
    [x, z, 0],
    [x, -z, 1],
    [-x, -z, 2],
    [-x, z, 3],
  ];
  // corner k turns from facing (sin, cos) of 90° × k; straight runs follow each corner
  corners.forEach(([cx, cz, k], i) => {
    for (let j = 0; j <= arcs; j++) {
      const a = (k + j / arcs) * (Math.PI / 2);
      const nx = Math.sin(a);
      const nz = Math.cos(a);
      out.push({ x: cx + nx * r, z: cz + nz * r, nx, nz });
    }
    const [ex, ez] = corners[(i + 1) % 4];
    const a = out[out.length - 1];
    const c = { x: ex + a.nx * r, z: ez + a.nz * r };
    const n = Math.max(1, Math.round(Math.hypot(c.x - a.x, c.z - a.z) / step));
    for (let j = 1; j < n; j++) out.push({ x: a.x + ((c.x - a.x) * j) / n, z: a.z + ((c.z - a.z) * j) / n, nx: a.nx, nz: a.nz });
  });
  let s = 0;
  out.forEach((p, i) => {
    if (i) s += Math.hypot(p.x - out[i - 1].x, p.z - out[i - 1].z);
    p.s = s;
  });
  return out;
}
/** How deep the folds are at a given height. Leather does not stretch: as the thing rises the folds draw in. */
export const foldDepth = (H, n, full, least) => Math.sqrt(Math.max(0.0001, (full / (2 * n)) ** 2 + least ** 2 - (H / (2 * n)) ** 2));

/**
 * Both. Pleated wall standing on y = 0. o: w, d, h (full height), n (pleats), open (0..1), low (0.5: share of h left when shut), r (corner), fold
 * (least depth), tint, step, arcs, bands
 * Returns { H, E, F } so that you can put a lid on it.
 */
export function pleats(b, o) {
  const { w, d, h, n } = o;
  const H = h * ((o.low ?? 0.5) + (1 - (o.low ?? 0.5)) * (o.open ?? 1));
  const least = o.fold ?? Math.min(0.7, (h / n) * 0.42);
  const E = foldDepth(H, n, h, least);
  const F = footprint(w, d, o.r ?? Math.min(w, d) * 0.1, o.step ?? 2, o.arcs ?? (b.detail ? 5 : 3));
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const shade = [];
  const K = F.length;
  const len = Math.hypot(H / (2 * n), E);
  for (let j = 0; j < n * 2; j++) {
    const out = j % 2 === 0; // this panel leans outward as it rises
    const y0 = (H * j) / (n * 2);
    const dy = H / (n * 2);
    const ny = (out ? -E : E) / len;
    const nh = dy / len;
    const base = pos.length / 3;
    for (let k = 0; k <= K; k++) {
      const p = F[k % K];
      const u = k === K ? F[K - 1].s + Math.hypot(F[0].x - F[K - 1].x, F[0].z - F[K - 1].z) : p.s;
      for (const [f, bulge, dark] of [
        [0, 0, out ? 0.2 : 1],
        [0.5, 0.05 * len, 0.72],
        [1, 0, out ? 1 : 0.2],
      ]) {
        const e = (out ? f - 0.5 : 0.5 - f) * E + bulge * nh;
        pos.push(p.x + p.nx * e, y0 + dy * f + bulge * ny, p.z + p.nz * e);
        nor.push(p.nx * nh, ny, p.nz * nh);
        uv.push(u, (j + f) * len);
        shade.push(dark);
      }
      if (k) {
        const v = base + (k - 1) * 3;
        for (const i of [0, 1]) idx.push(v + i, v + i + 3, v + i + 4, v + i, v + i + 4, v + i + 1);
      }
    }
  }
  shaded(b, pick(b, 'leather'), { pos, nor, uv, idx, shade, tint: o.tint || 'oxblood', gloss: o.gloss });
  return { H, E, F };
}
/** Both. A hoop that follows a footprint: shape [[out, up], …] seen in section, walked bottom to top on its outside. o: tint, gloss, open (do not
 * join the ends) */
export function hoop(b, m, F, y, shape, o = {}) {
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const K = F.length;
  let v0 = 0;
  for (let i = 0; i + 1 < shape.length; i++) {
    const p = shape[i];
    const q = shape[i + 1];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const no = (q[1] - p[1]) / l;
    const nu = -(q[0] - p[0]) / l;
    const base = pos.length / 3;
    for (let k = 0; k <= (o.open ? K - 1 : K); k++) {
      const c = F[k % K];
      const u = k === K ? F[K - 1].s + Math.hypot(F[0].x - F[K - 1].x, F[0].z - F[K - 1].z) : c.s;
      for (const [e, v] of [
        [p, v0],
        [q, v0 + l],
      ]) {
        // prettier-ignore
        pos.push(c.x + c.nx * e[0], y + e[1], c.z + c.nz * e[0]);
        nor.push(c.nx * no, nu, c.nz * no);
        uv.push(u, v);
      }
      if (k) {
        const a = base + (k - 1) * 2;
        idx.push(a, a + 2, a + 3, a, a + 3, a + 1);
      }
    }
    v0 += l;
  }
  return b.mesh(pick(b, m), { pos, nor, uv, idx, tint: o.tint, gloss: o.gloss });
}
/** Both. Flat board following a footprint: top and edge. */
export function board(b, m, F, y, t, out, o = {}) {
  hoop(b, m, F, y, pairs([out - 0.03, 0, out, 0.03, out, t - 0.03, out - 0.03, t]), o);
  for (const up of o.under ? [1, -1] : [1]) {
    const pos = [0, up > 0 ? y + t : y, 0];
    const nor = [0, up, 0];
    const uv = [0, 0];
    const idx = [];
    F.forEach((c, i) => {
      const e = out - 0.03;
      const x = c.x + c.nx * e;
      const z = c.z + c.nz * e;
      pos.push(x, pos[1], z);
      nor.push(0, up, 0);
      uv.push(x, -z);
      const j = (i + 1) % F.length;
      if (up > 0) idx.push(0, i + 1, j + 1);
      else idx.push(0, j + 1, i + 1);
    });
    b.mesh(pick(b, m), { pos, nor, uv, idx, tint: o.tint, gloss: o.gloss });
  }
}

/** Both. A whole small bellows: base board, pleats, top board, weights. Origin at the floor in the middle. o: w (1.4), d (1), h (1.4), n (5), open,
 * low, tint, weights (3) */
export function bellows(b, o = {}) {
  const w = o.w || 1.4;
  const d = o.d || 1;
  const h = o.h || 1.4;
  const F = footprint(w, d, Math.min(w, d) * 0.08, 9, 2);
  board(b, 'walnut', F, 0, 0.09, 0.09);
  let top = 0;
  b.at({ y: 0.09 }, () => {
    top = pleats(b, { ...o, w, d, h, n: o.n || 5, step: 9, arcs: 2, r: Math.min(w, d) * 0.08, fold: o.fold ?? 0.09 }).H;
  });
  board(b, 'walnut', F, top + 0.09, 0.08, 0.09, { under: true });
  const k = o.weights ?? 3;
  for (let i = 0; i < k; i++)
    b.box('iron', { at: [(i - (k - 1) / 2) * w * 0.26, top + 0.17, 0], size: [w * 0.18, 0.1 + (i % 2) * 0.05, d * 0.5], tint: 'soot', bevel: 0.02 });
  return top + 0.17;
}

// ---- the lung ---------------------------------------------------------------------------------------------------------------
/**
 * Build a breathing bellows of any size. Call from build(), then drive it with new Lung(L, name) once the level has loaded.
 * It lives in a cell of its own so that its leather keeps the light baked onto it while it moves.
 * o: at (floor, centre), ry, cell (the room it stands in), w (9), d (13), h (24 when full), pleats (14), low (0.55: share of h when empty), rest
 * (0.6: the pose the light is baked in),
 *    base (1.5: height of the plinth), tint, frames (an iron hoop every n pleats, 3), posts (true: guide posts at the corners up to `postTop`),
 *    weights (true),
 *    floods (big ones only; 48: power of the floodlights round the foot, 0 none), floodColor
 */
export function buildLung(b, L, name, o) {
  const w = o.w || 9;
  const d = o.d || 13;
  const h = o.h || 24;
  const n = o.pleats || 14;
  const low = o.low ?? 0.55;
  const rest = o.rest ?? 0.6;
  const base = o.base ?? 1.5;
  const big = h > 6;
  const at = o.at || [0, 0, 0];
  const fold = o.fold ?? Math.min(0.75, (h / n) * 0.44);
  const inner = Math.max(0.5, Math.min(w, d) / 2 - 1.2);
  L.cell(name, {
    box: [at[0] - inner, at[1] + base, at[2] - inner, at[0] + inner, at[1] + base + h * low, at[2] + inner],
    nav: false,
    probe: false,
    label: name,
  });
  const reach = Math.hypot(w, d) / 2 + 1.5;
  L.portal(o.cell, name, [at[0] - reach, at[1], at[2] - reach, at[0] + reach, at[1] + base + h + 2, at[2] + reach]);
  const H0 = h * (low + (1 - low) * rest);
  const E0 = foldDepth(H0, n, h, fold);
  const tags = {};
  /** Everything built inside fn rides at height share t and moves out with the folds by s (-1 inner fold … 1 outer fold). */
  const tag = (t, s, fn) => {
    const c = b.cells.get(name);
    const was = new Map([...(c || [])].map(([m, k]) => [m, k.nv]));
    fn();
    for (const [m, k] of b.cells.get(name)) if (k.nv > (was.get(m) || 0)) (tags[m] ||= []).push([was.get(m) || 0, k.nv, t, s]);
  };
  const F = footprint(w, d, o.r ?? Math.min(w, d) * 0.1, big ? 2 : 9, b.detail ? 5 : 3);
  const frames = o.frames ?? 3;
  b.inCell(name, () =>
    b.at({ x: at[0], y: at[1], z: at[2], ry: o.ry || 0 }, () =>
      b.at({ y: base }, () => {
        tag(null, null, () => pleats(b, { w, d, h, n, low, open: rest, fold, tint: o.tint, r: o.r ?? Math.min(w, d) * 0.1, step: big ? 2 : 9 }));
        const e = E0 / 2;
        for (let j = 0; j < n; j++) {
          const t = (j * 2 + 1) / (n * 2);
          const y = t * H0;
          tag(t, 1, () => {
            const k = big ? 1 : 0.35;
            if (frames && j % frames === frames - 1 && big) {
              hoop(
                b,
                'enamel',
                F,
                y,
                pairs([
                  e - 0.05,
                  -0.17,
                  e + 0.12,
                  -0.17,
                  e + 0.12,
                  -0.13,
                  e + 0.05,
                  -0.12,
                  e + 0.05,
                  0.12,
                  e + 0.12,
                  0.13,
                  e + 0.12,
                  0.17,
                  e - 0.05,
                  0.17,
                ]),
                { tint: 0x262b2a },
              );
              const pts = F.filter((_, i) => i % 2 === 0).map((p) => [p.x + p.nx * (e + 0.05), y, p.z + p.nz * (e + 0.05), p]);
              for (const p of pts) rivets(b, [p.slice(0, 3)], [p[3].nx, 0, p[3].nz], { mat: 'brass', r: 0.045 });
            } else
              hoop(
                b,
                'leather',
                F,
                y,
                pairs([e - 0.02 * k, -0.07 * k, e + 0.035 * k, -0.045 * k, e + 0.035 * k, 0.045 * k, e - 0.02 * k, 0.07 * k]),
                { tint: 0x9a5a48 },
              );
          });
        }
        tag(1, 0, () => {
          const T = big ? 0.4 : 0.08;
          board(b, 'walnut', F, H0, T, big ? 0.7 : 0.1, { under: true });
          if (big) hoop(b, 'brass', F, H0 + 0.14, pairs([0.7, 0, 0.73, 0.01, 0.73, 0.11, 0.7, 0.12]));
          if (o.weights !== false) {
            const m = Math.max(2, Math.round(w / (big ? 1.8 : 0.5)));
            for (let i = 0; i < m; i++)
              for (const s of [-1, 0, 1]) {
                const k = big ? 1 : 0.3;
                b.box('iron', {
                  at: [w * ((i + 0.5) / m - 0.5) * 0.86, H0 + T, s * d * 0.3],
                  size: [1.1 * k, (0.5 + ((i * 7 + s) % 3) * 0.14) * k, 1.7 * k],
                  tint: 'soot',
                  bevel: 0.08 * k,
                });
              }
          }
          if (big && o.posts !== false)
            for (const sx of [-1, 1])
              for (const sz of [-1, 1]) {
                const x = sx * (w / 2 + 0.9);
                const z = sz * (d / 2 + 0.9);
                strut(b, 'iron', [sx * (w / 2 - 0.4), H0 + 0.24, sz * (d / 2 - 0.4)], [x, H0 + 0.24, z], {
                  w: 0.3,
                  t: 0.16,
                  tint: 'soot',
                  caps: true,
                });
                b.at({ x, y: H0 + 0.24, z, ry: Math.atan2(sx, sz) }, () =>
                  b.at({ rz: Math.PI / 2 }, () =>
                    b.lathe('brass', { at: [0, -0.12, 0], profile: pairs([0, 0, 0.2, 0, 0.16, 0.08, 0.16, 0.16, 0.2, 0.24, 0, 0.24]), seg: 12 }),
                  ),
                );
              }
        });
      }),
    ),
  );
  // what stays still: plinth, guide posts, colliders
  b.inCell(o.cell, () =>
    b.at({ x: at[0], y: at[1], z: at[2], ry: o.ry || 0 }, () => {
      if (base > 0.05) {
        const k = big ? 1 : 0.12;
        hoop(b, 'iron', F, 0, pairs([1.0 * k + 0.1, 0, 1.0 * k + 0.1, 0.24 * k + 0.02, 0.86 * k + 0.08, 0.3 * k + 0.04]), { tint: 'ink' });
        hoop(b, 'walnut', F, 0.3 * k + 0.04, pairs([0.86 * k + 0.08, 0, 0.86 * k + 0.08, base - 0.3 * k - 0.2]));
        board(b, 'enamel', F, base - 0.16, 0.16, 1.0 * k + 0.08, { tint: 0x262b2a });
        if (big) hoop(b, 'brass', F, base * 0.62, pairs([0.86 + 0.08, 0, 0.985, 0.02, 0.985, 0.09, 0.94, 0.11]));
      }
      if (big && o.posts !== false) {
        const top = o.postTop || base + h + 1.6;
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            const x = sx * (w / 2 + 1.28);
            const z = sz * (d / 2 + 1.28);
            const ry = Math.atan2(sx, sz);
            b.at({ x, z, ry }, () => {
              b.box('iron', { size: [1, 0.5, 0.8], tint: 'ink', bevel: 0.06, skip: 'y-' });
              for (const e of [-1, 1]) post(b, 'enamel', [e * 0.3, 0.5, 0], [e * 0.3, top, 0], { w: 0.14, t: 0.24, tint: 0x262b2a, seg: 2.6 });
              for (let y = 1; y < top - 1; y += 1.3)
                strut(b, 'enamel', [-0.3, y, 0.06], [0.3, y + 0.9, 0.06], { w: 0.08, t: 0.02, up: [0, 0, 1], tint: 0x262b2a });
              strut(b, 'steel', [0, 0.5, -0.17], [0, top, -0.17], { w: 0.14, t: 0.04, up: [0, 0, 1], seg: 2.6 });
              bolts(b, [[-0.4, 0.5, 0.28], [0.4, 0.5, 0.28]], [0, 1, 0], { r: 0.05 }); // prettier-ignore
              b.wall({ size: [0.9, 6, 0.5] });
            });
          }
      }
      if (big && o.floods !== 0)
        for (const [n1, half, off] of [
          [Math.max(1, Math.round(w / 6)), w / 2, d / 2],
          [Math.max(1, Math.round(d / 8)), d / 2, w / 2],
        ])
          for (const s of [-1, 1])
            for (const e of [-1, 1])
              for (let i = 0; i < n1; i++) {
                const u = e * half * (0.42 + (0.4 * i) / n1);
                const v = s * (off + 3.3);
                const long = off === w / 2;
                const ry = long ? -s * (Math.PI / 2) : s > 0 ? Math.PI : 0;
                floodlight(b, {
                  at: long ? [v, 0, u] : [u, 0, v],
                  ry,
                  tilt: 1.22,
                  power: o.floods ?? 48,
                  range: h * 1.5,
                  angle: 0.62,
                  r: 0.24,
                  color: o.floodColor || 0xffdcb4,
                });
              }
      const g = big ? 1.4 : 0.2;
      b.wall({ size: [w + g, base + h * low, d + g], noBake: true, surf: 'leather' });
      if (Math.min(w, d) > 2.4) b.wall({ size: [w - 1.6, base + H0, d - 1.6], ghost: true });
      else b.wall({ size: [w * 0.7, base + H0, d * 0.7], ghost: true });
    }),
  );
  (L.lungs ||= new Map()).set(name, { o: { ...o, w, d, h, n, low, rest, base, fold, at, ry: o.ry || 0 }, tags, H0, E0, F });
}

/**
 * The breathing itself. new Lung(L, name) after load, for a name given to buildLung.
 * setOpen(0..1) · breathe({ in: 4, out: 5, low: 0.1, high: 1, hold: 0.25, phase, onTurn(dir) }) · stop() · open · flow (-1..1: air moving in is
 * positive) · top (height of its lid)
 */
export class Lung {
  constructor(L, name) {
    const R = L.lungs.get(name);
    const o = (this.o = R.o);
    this.L = L;
    this.flow = 0;
    const cell = L.cells.get(name);
    const host = L.cells.get(o.cell);
    const c = Math.cos(o.ry);
    const s = Math.sin(o.ry);
    this.u = { uFoldA: { value: new THREE.Vector4(0, 0, 0, 0) }, uFoldB: { value: new THREE.Vector4(1, 0, 0, 0) } };
    cell.group.traverse((m) => {
      if (!m.isMesh) return;
      const g = m.geometry;
      const p = g.attributes.position;
      const f = new Float32Array(p.count * 4);
      const q = new Float32Array(p.count);
      for (const [from, to, t, k] of R.tags[m.userData.mat] || [])
        for (let i = from; i < to; i++) {
          // back into the lung's own frame
          const X = p.getX(i) - o.at[0];
          const Z = p.getZ(i) - o.at[2];
          const x = X * c - Z * s;
          const z = X * s + Z * c;
          const n = nearest(R.F, x, z);
          f[i * 4] = n.nx * c + n.nz * s;
          f[i * 4 + 1] = -n.nx * s + n.nz * c;
          if (t === null) {
            const y = p.getY(i) - o.at[1] - o.base;
            const v = clamp(y / R.H0);
            f[i * 4 + 3] = v;
            const a = (v * o.n * 2) % 2; // 0 inner fold, 1 outer fold
            f[i * 4 + 2] = (a < 1 ? a : 2 - a) * 2 - 1;
            q[i] = Math.sign(g.attributes.normal.getY(i)) || 1;
          } else {
            f[i * 4 + 3] = t;
            f[i * 4 + 2] = k;
          }
        }
      g.setAttribute('aFold', new THREE.BufferAttribute(f, 4));
      g.setAttribute('aPanel', new THREE.BufferAttribute(q, 1));
      m.frustumCulled = false;
      this._patch(m.material);
      if (host?.env && m.material.envMap !== undefined) m.material.envMap = host.env;
      m.material.needsUpdate = true;
    });
    if (host) for (const k of ['uBoxOn', 'uBoxMin', 'uBoxMax', 'uBoxPos', 'uMain', 'uAlert']) cell.u[k].value = host.u[k].value;
    this.R = R;
    this.setOpen(o.rest);
    L.add(this);
  }
  _patch(m) {
    if (m.userData.fold) return;
    m.userData.fold = true;
    const was = m.onBeforeCompile;
    const key = m.customProgramCacheKey?.() || '';
    m.onBeforeCompile = (s, r) => {
      was.call(m, s, r);
      Object.assign(s.uniforms, this.u);
      // uFoldA: rise of the lid, change of fold depth, panel height, fold depth now; uFoldB.x: light left in the folds
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aFold; attribute float aPanel; uniform vec4 uFoldA, uFoldB;')
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
          if ( abs( aPanel ) > .5 ) objectNormal = normalize( vec3( aFold.x * uFoldA.z, aPanel * uFoldA.w, aFold.y * uFoldA.z ) );`,
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed.y += aFold.w * uFoldA.x; transformed.xz += aFold.xy * aFold.z * uFoldA.y;',
        )
        .replace('vBd = aL1;', 'vBd = aL1; vBk *= mix( uFoldB.x, 1.0, aPanel == 0.0 ? 1.0 : aFold.z * .5 + .5 );');
    };
    m.customProgramCacheKey = () => key + '|fold';
  }
  setOpen(v) {
    const { h, n, low, fold } = this.o;
    this.open = clamp(v);
    const H = h * (low + (1 - low) * this.open);
    const E = foldDepth(H, n, h, fold);
    this.top = this.o.at[1] + this.o.base + H;
    this.u.uFoldA.value.set(H - this.R.H0, (E - this.R.E0) / 2, H / (2 * n), E);
    this.u.uFoldB.value.x = 0.45 + 0.75 * this.open;
    return this;
  }
  breathe(o = {}) {
    this.b = { in: 4, out: 5, low: 0.08, high: 1, hold: 0.25, t: 0, ...o };
    this.b.t = (o.phase || 0) * (this.b.in + this.b.out + this.b.hold * 2);
    return this;
  }
  stop() {
    this.b = null;
    this.flow = 0;
  }
  update(dt) {
    const b = this.b;
    if (!b || dt <= 0) return;
    const T = b.in + b.out + b.hold * 2;
    b.t = (b.t + dt) % T;
    const was = this.open;
    const k = b.t < b.in ? smooth(b.t / b.in) : b.t < b.in + b.hold ? 1 : b.t < b.in + b.hold + b.out ? 1 - smooth((b.t - b.in - b.hold) / b.out) : 0;
    this.setOpen(b.low + (b.high - b.low) * k);
    this.flow = ((this.open - was) / dt / (b.high - b.low || 1)) * (this.open >= was ? b.in : b.out) * 0.66;
    const dir = b.t < b.in + b.hold ? 1 : -1;
    if (dir !== b.dir) {
      b.dir = dir;
      b.onTurn?.(dir);
    }
  }
  dispose() {
    this.stop();
  }
}
/** Outward direction of the nearest point of a footprint. */
function nearest(F, x, z) {
  let best = F[0];
  let bd = 1e9;
  for (const p of F) {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

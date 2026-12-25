// The working parts: hammers, coupler bridges, organ cases, the keywork down the back of each tine,
// and the houses that have grown on every ledge.
import * as THREE from 'three';
import { TAU, makeRng } from '../../core/util.js';
import { Geo, K, M } from './geo.js';

const HALF_GAP = 20; // the same four kilometres as station.js, which imports this file
const H = 12;

/**
 * A strike hammer, made like a piano's: a walnut moulding, red under-felt, a thick pear of cream felt, a long shank.
 * The pivot is at the origin, the shank stands up along +y and the nose points to +x. About 1.4 km tall. lean: see station.js.
 */
export function hammerGeometry(q = 1, lean = false) {
  const g = new Geo();
  const rng = makeRng('hammer');
  const L = 13;
  const seg = q ? 14 : 8;
  // the fork it swings in
  g.paint(K.brass, 0, rng(), 0);
  g.lathe([0, 0, -1.5], [0, 0, 1], [[0, 0], [0.62, 0], [0.62, 0.3], [0.45, 0.36], [0.45, 2.64], [0.62, 2.7], [0.62, 3], [0, 3]],
    { seg: q ? 18 : 12 });
  // shank: turned hornbeam, thick at the foot, with brass bands and a lit stair winding up it
  const prof = [[0.52, 0, K.wood], [0.44, 3, K.brass], [0.5, 3.05], [0.5, 3.35, K.wood], [0.4, 3.4], [0.34, 7, K.brass], [0.41, 7.05],
    [0.41, 7.3, K.wood], [0.33, 7.35], [0.3, L - 1.4, K.brass], [0.5, L - 1.3], [0.62, L - 0.6]];
  g.lathe([0, 0, 0], [0, 1, 0], prof, { seg });
  // head: layers as you see them in a piano that has been taken apart
  const drop = (nose, tail, wide, end, sharp) => {
    const p = [];
    const n = q ? 26 : 16;
    for (let i = 0; i <= n; i++) {
      const t = i / n; // round the nose from the lower tail to the upper
      const a = (t * 2 - 1) * Math.PI * 0.5;
      const w = Math.sin(a);
      const x = nose * Math.pow(Math.cos(a), sharp);
      p.push([x, L + w * wide]);
    }
    const back = [];
    const m = 5;
    for (let i = 1; i <= m; i++) {
      const t = i / m;
      const k = t * t * (3 - 2 * t);
      back.push([tail * t, wide + (end - wide) * k]);
    }
    for (const [x, w] of back) p.push([x, L + w]);
    for (const [x, w] of back.reverse()) p.push([x, L - w]);
    return p;
  };
  const slab = (outline, h, kind, seed, edge) => {
    g.paint(kind, 0, seed, 0);
    const c = [0, L];
    const inner = outline.map(([x, y]) => [c[0] + (x - c[0]) * 0.93, c[1] + (y - c[1]) * 0.9]);
    g.prism(outline, -h / 2 + edge, h / 2 - edge, { caps: false });
    const n = outline.length;
    for (const s of [1, -1])
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const [z0, z1] = [s * (h / 2 - edge), (s * h) / 2];
        const [o0, o1, i0, i1] = [outline[i], outline[j], inner[i], inner[j]];
        if (s > 0) g.quad([...o0, z0], [...o1, z0], [...i1, z1], [...i0, z1]);
        else g.quad([...o1, z0], [...o0, z0], [...i0, z1], [...i1, z1]);
      }
    g.prism(inner, -h / 2, h / 2, { capKind: kind, sides: false });
  };
  slab(drop(2.9, -1.7, 1.55, 0.86, 0.62), 2.3, K.felt, 0.2, 0.22);
  slab(drop(1.35, -2.05, 0.92, 0.66, 0.7), 2.44, K.felt, 0.9, 0.1);
  slab(drop(0.6, -3.1, 0.5, 0.62, 0.9), 2.62, K.wood, 0.4, 0.08);
  // the wire that holds the felt on, and a gallery round the moulding for the people who comb it
  g.paint(K.brass, 0, rng(), 0);
  for (const s of [-1, 1]) g.rod([-1.05, L + s * 0.98, -1.3], [-1.05, L + s * 0.98, 1.3], 0.09, { seg: 6 });
  g.lathe([-2.55, L, -1.42], [0, 0, 1], [[0, 0], [0.26, 0], [0.26, 0.1], [0.18, 0.12], [0.18, 2.72], [0.26, 2.74], [0.26, 2.84], [0, 2.84]],
    { seg: 10 });
  g.paint(K.lamp, 0, 0.6, 5);
  for (let i = 0; i < 40; i++) {
    const a = i * 0.9;
    const y = 0.7 + i * 0.27;
    const r = 0.47 - 0.16 * (y / L);
    const out = [Math.cos(a), 0, Math.sin(a)];
    if (lean) g.patch([out[0] * (r + 0.02), y, out[2] * (r + 0.02)], out, 0.055);
    else g.box([out[0] * r, y, out[2] * r], [0.045, 0.045, 0.045]);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const at = [-2.9 + i * 0.32, L - 0.72 + Math.min(0, i - 4) * -0.01, s * 1.34];
      if (lean) g.patch(at, [0, 0, s], 0.06);
      else g.box(at, [0.05, 0.05, 0.05]);
    }
  return g;
}

/** What a hammer stands on: a quarter arch out from the wall, and the brass plate it is there to hit. Wall on +x. */
export function bracketGeometry(wall, pivot, strike, q = 1) {
  const g = new Geo();
  const rng = makeRng('bracket');
  const [px, py] = pivot;
  const n = q ? 10 : 6;
  const dx = wall - px + 0.4;
  for (const z of [-1.15, 1.15]) {
    const p = [[px - 0.8, py + 0.5], [px - 0.8, py - 0.55]];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 0.5;
      p.push([px - 0.3 + Math.sin(a) * (dx + 0.3), py - 0.6 - (1 - Math.cos(a)) * 2.5]);
    }
    p.push([px + dx, py + 0.5]);
    g.paint(K.trim, 0, rng(), 0).prism(p, z - 0.22, z + 0.22, { capKind: K.trim });
  }
  g.paint(K.street, 0, rng(), 180).box([(px + wall) / 2 + 0.4, py - 0.42, 0], [dx - 0.2, 0.12, 2.1]);
  // strike plate: turned brass let into the wall, worn bright in the middle
  const [sx, sy, r] = strike;
  g.lathe([sx + 0.6, sy, 0], [-1, 0, 0], [[r * 1.3, 0, K.trim], [r * 1.3, 0.5, K.brass], [r * 1.12, 0.62], [r * 1.05, 0.55], [r, 0.7],
    [r * 0.72, 0.8], [r * 0.68, 0.74], [r * 0.2, 0.84], [0, 0.84]], { seg: q ? 36 : 22 });
  return g;
}

/** A coupler: arches over and under the Gap that meet at a clamp in the middle, each with a lit road along it. o: district, lean */
export function couplerGeometry(q = 1, o = {}) {
  const g = new Geo();
  const rng = makeRng('coupler');
  const W = HALF_GAP + 1.5; // reaches a little way into each tine
  const d = 0.85; // half its depth along the Gap
  const n = q ? 26 : 16;
  const D = o.district || 0;
  const arch = (y0, rise, t) => (x) => y0 + rise * (1 - Math.pow(Math.abs(x) / W, 2.1)) - t;
  const beam = (fn, thick, z, dz, kind) => {
    g.paint(kind, D, rng(), 0);
    let u = 0;
    for (let i = 0; i < n; i++) {
      const x0 = -W + (2 * W * i) / n;
      const x1 = -W + (2 * W * (i + 1)) / n;
      const a = fn(x0);
      const b = fn(x1);
      const th = (x) => thick * (0.75 + 0.65 * Math.pow(Math.abs(x) / W, 2));
      const l = Math.hypot(x1 - x0, b - a) * M;
      const [ta, tb] = [th(x0), th(x1)];
      g.quad([x0, a - ta, z + dz], [x1, b - tb, z + dz], [x1, b, z + dz], [x0, a, z + dz], { u });
      g.quad([x1, b - tb, z - dz], [x0, a - ta, z - dz], [x0, a, z - dz], [x1, b, z - dz], { u });
      g.quad([x0, a, z + dz], [x1, b, z + dz], [x1, b, z - dz], [x0, a, z - dz], { u });
      g.quad([x0, a - ta, z - dz], [x1, b - tb, z - dz], [x1, b - tb, z + dz], [x0, a - ta, z + dz], { u });
      u += l;
    }
  };
  for (const s of [1, -1]) {
    const start = g.nv;
    const y0 = 8.6;
    const top = arch(y0, 6.4, 0);
    for (const z of [-d, d]) {
      beam(top, 0.62, z, 0.16, K.bone);
      beam(arch(y0 - 1.5, 6.1, 0), 0.3, z, 0.12, K.plate);
    }
    // lattice between the two chords
    g.paint(K.dark, D, rng(), 0);
    const low = arch(y0 - 1.5, 6.1, 0);
    const m = n;
    for (const z of [-d, d])
      for (let i = 0; i < m; i++) {
        const x0 = -W + (2 * W * i) / m;
        const x1 = -W + (2 * W * (i + 1)) / m;
        const up = i % 2 === 0;
        g.rod([x0, up ? low(x0) - 0.1 : top(x0) - 0.4, z], [x1, up ? top(x1) - 0.4 : low(x1) - 0.1, z], 0.07, { seg: 3, caps: false });
      }
    for (let i = 1; i < m; i += 2) {
      const x = -W + (2 * W * i) / m;
      g.rod([x, top(x) - 0.3, -d], [x, top(x) - 0.3, d], 0.09, { seg: 4, caps: false });
    }
    // the road, slung underneath
    const yr = y0 - 2.3;
    g.paint(K.street, D, rng(), 90);
    g.quad([-W, yr, d * 0.62], [W, yr, d * 0.62], [W, yr, -d * 0.62], [-W, yr, -d * 0.62]);
    g.paint(K.facade, D, rng(), 34);
    g.quad([-W, yr - 0.34, d * 0.62], [W, yr - 0.34, d * 0.62], [W, yr, d * 0.62], [-W, yr, d * 0.62]);
    g.quad([W, yr - 0.34, -d * 0.62], [-W, yr - 0.34, -d * 0.62], [-W, yr, -d * 0.62], [W, yr, -d * 0.62]);
    g.paint(K.dark, D, rng(), 0);
    g.quad([-W, yr - 0.34, -d * 0.62], [W, yr - 0.34, -d * 0.62], [W, yr - 0.34, d * 0.62], [-W, yr - 0.34, d * 0.62]);
    for (let i = 1; i < m; i++) {
      const x = -W + (2 * W * i) / m;
      if (Math.abs(x) > W - 2.5) continue;
      for (const z of [-d * 0.62, d * 0.62]) g.rod([x, yr, z], [x, low(x) - 0.2, z * 1.4], 0.035, { seg: 3, caps: false });
    }
    couplerHead(g, [0, top(0) - 0.9, 0], D, rng, q, o.lean);
    if (s < 0) {
      // the lower arch is the upper one turned over
      for (let i = start; i < g.nv; i++) {
        g.p[i * 3 + 1] *= -1;
        g.p[i * 3 + 2] *= -1;
        g.n[i * 3 + 1] *= -1;
        g.n[i * 3 + 2] *= -1;
      }
    }
  }
  return g;
}

/** The clamp where two half-arches meet: a brass drum in jaws. This is what Watch Seven is about. */
export function couplerHead(g, c, D, rng, q = 1, lean = false) {
  const seg = q ? 18 : lean ? 10 : 12;
  const [x, y, z] = c;
  g.paint(K.brass, D, rng(), 0);
  const drum = lean
    ? [[1.15, 0.1, K.brass], [1.15, 0.5], [0.95, 0.6, K.plate], [0.95, 1.5, K.brass], [1.62, 1.75, K.bone], [1.62, 2.65, K.brass],
      [0.95, 2.9, K.plate], [0.95, 3.8, K.brass], [1.15, 3.9], [1.15, 4.3]]
    : [[0, 0], [1.0, 0, K.brass], [1.15, 0.16], [1.15, 0.5], [0.95, 0.6, K.plate], [0.95, 1.5, K.brass], [1.5, 1.6], [1.62, 1.8, K.bone],
      [1.62, 2.6, K.brass], [1.5, 2.8], [0.95, 2.9, K.plate], [0.95, 3.8, K.brass], [1.15, 3.9], [1.15, 4.24], [1.0, 4.4], [0, 4.4]];
  g.lathe([x - 2.2, y, z], [1, 0, 0], drum, { seg });
  g.paint(K.lamp, D, 1, 9);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const out = [0, Math.cos(a), Math.sin(a)];
    if (lean) g.patch([x, y + out[1] * 1.69, z + out[2] * 1.69], out, 0.11);
    else g.box([x, y + out[1] * 1.66, z + out[2] * 1.66], [0.1, 0.09, 0.09]);
  }
}

/**
 * Ranks of pipes standing in the organ-case bays. s0..s1 along the bar; put(a, y, q) maps to S.
 * far: 1 when they are never seen from close by, and only their front halves are made; 2 when a whole rank is a few pixels.
 */
export function pipework(g, zone, put, district, rng, q = 1, far = 0) {
  const len = zone[1] - zone[0];
  const f = new Geo();
  const n = Math.max(7, Math.round(len / (q ? 1.35 : 2)) | 1);
  const r = (len * 0.47) / n;
  const a = -H + 2.6 - r * 0.9;
  const foot = (half) => (half > 0 ? 1.9 : -10.3);
  const top = (half, i) => {
    const t = (i / (n - 1)) * 2 - 1;
    return Math.min(foot(half) + 4.6 + 3.7 * Math.abs(Math.sin(t * Math.PI * 0.9 + (half > 0 ? 0 : 0.4))), half > 0 ? 10.3 : -1.9);
  };
  if (far > 1) {
    // four boards to a rank, cut to the line of the pipe tops
    const seed = rng();
    for (let i = 1; i < n * 4; i++) rng(); // whatever is built next keeps the lights it had
    for (const half of [1, -1])
      for (let j = 0; j < 4; j++) {
        const [i0, i1] = [Math.round((j * n) / 4), Math.round(((j + 1) * n) / 4)];
        let y1 = 0;
        for (let i = i0; i < i1; i++) y1 += top(half, i) / (i1 - i0);
        const [z0, z1, y0, x] = [zone[0] + (len * i0) / n, zone[0] + (len * i1) / n, foot(half), a - r * 0.6];
        f.paint(K.pipe, district, seed, 0).quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]);
        f.paint(K.lamp, district, 0.8, 0.5).patch([x - 0.02, y0 + 1.1, (z0 + z1) / 2], [-1, 0, 0], z1 - z0, 0.05);
      }
    g.copy(f, put, true);
    return;
  }
  for (const half of [1, -1])
    for (let i = 0; i < n; i++) {
      const z = zone[0] + (len * (i + 0.5)) / n;
      const y0 = foot(half);
      const y1 = top(half, i);
      f.paint(K.pipe, district, rng(), 0);
      if (far) {
        const l = y1 - y0;
        f.lathe([a, y0, z], [0, 1, 0], [[r * 0.92, 0.3, K.pipe], [r * 0.92, l, K.brass], [r, l + 0.02], [r, l + 0.14], [0, l + 0.14]],
          { seg: 3, from: Math.PI, to: TAU });
        f.paint(K.dark, district, rng(), 0).patch([a - r * 0.97, y0 + 1.35, z], [-1, 0, 0], r * 0.9, 0.42);
        f.paint(K.lamp, district, 0.8, 2.2).patch([a - r * 1.02, y0 + 1.1, z], [-1, 0, 0], r * 0.8, 0.05);
        continue;
      }
      const seg = q ? 9 : 6;
      f.lathe([a, y0, z], [0, 1, 0], [[r * 0.3, 0, K.brass], [r * 0.92, 0.9, K.pipe], [r * 0.92, y1 - y0, K.brass], [r, y1 - y0 + 0.02],
        [r, y1 - y0 + 0.14], [0, y1 - y0 + 0.14]], { seg });
      // the mouth: a dark slot with a lit lip
      f.paint(K.dark, district, rng(), 0);
      f.box([a - r * 0.9, y0 + 1.35, z], [r * 0.3, 0.42, r * 0.9], { skip: 'x+' });
      f.paint(K.lamp, district, 0.8, 2.2);
      f.box([a - r * 1.02, y0 + 1.1, z], [0.05, 0.05, r * 0.8], { skip: 'x+' });
    }
  g.copy(f, put, true);
}

/** Rods, posts and cups down the back of a tine, like the keys on a bassoon. They open the louvres. */
export function keywork(g, s0, s1, put, district, rng, q = 1) {
  const f = new Geo();
  const len = s1 - s0;
  const seg = q ? 8 : 5;
  const face = (y) => H + 3 * (1 - (y / H) * (y / H));
  const rows = [
    [5.4, 0.3, 1.15],
    [3.2, 0.24, 0.95],
    [-6.6, 0.28, 1.05],
  ];
  for (const [y, r, up] of rows) {
    if (rng() < 0.18) continue;
    const a = face(y) + up;
    const e = 0.7 + rng() * 1.6;
    f.paint(K.brass, district, rng(), 0);
    f.rod([a, y, s0 + e], [a, y, s1 - e], r, { seg });
    const posts = Math.max(2, Math.round(len / 5));
    for (let i = 0; i <= posts; i++) {
      const z = s0 + e + 0.3 + ((len - 2 * e - 0.6) * i) / posts;
      f.paint(K.bone, district, rng(), 0);
      f.lathe([face(y) - 0.3, y, z], [1, 0, 0], [[0.42, 0], [0.24, 0.6], [0.24, up], [0.5, up + 0.02], [0.5, up + 0.65], [0, up + 0.7]], { seg });
    }
  }
  // cups: hinged lids the size of a stadium over the shutters
  const cups = len > 14 ? 2 : 1;
  for (let i = 0; i < cups; i++) {
    const z = s0 + (len * (i + 0.5)) / cups + rng.range(-0.8, 0.8);
    const y = rng.range(-2.6, 0.4);
    const R = rng.range(1.7, 2.5) * (len > 14 ? 1 : 0.7);
    f.paint(K.bone, district, rng(), 0);
    f.lathe([face(y) - 0.25, y, z], [1, 0, 0], [[R * 1.12, 0, K.bone], [R * 1.12, 0.5, K.plate], [R * 1.04, 0.62, K.facade, 40],
      [R * 0.98, 0.95, K.brass], [R, 1.0], [R * 0.96, 1.28, K.bone], [R * 0.66, 1.42, K.brass], [R * 0.6, 1.36, K.plate],
      [R * 0.2, 1.4, K.brass], [R * 0.16, 1.62], [0, 1.66]], { seg: q ? 26 : 16 });
    f.paint(K.brass, district, rng(), 0);
    f.rod([face(y) + 1.3, y, z], [face(4.6) + 1.0, 4.9, z], 0.2, { seg: 6 });
  }
  g.copy(f, put, true);
}

/** Houses on the ledges. Returns an InstancedMesh; upper galleries have theirs hanging. flat: plain roofs, for when a house is a few pixels. */
export function makeBlocks(bays, mat, q, rng = makeRng('houses'), flat = false) {
  const list = [];
  for (const b of bays) {
    if (b.kind === 'case' || b.far > 0.38) continue; // beyond that a house is smaller than a pixel
    const { Y, R } = b.tiers;
    const len = b.s1 - b.s0 - 2.2;
    const lod = b.far; // 0 near the root, 1 at the tips
    for (const half of [1, -1])
      for (let i = 0; i < Y.length; i++) {
        const inner = i < Y.length - 1 ? R[i + 1] : 6.4;
        const room = i ? Y[i - 1] - Y[i] : 2.2;
        const deep = inner - R[i];
        let s = b.s0 + 1.1 + rng() * 0.8;
        while (s < b.s0 + 1.1 + len) {
          const w = rng.range(0.14, 0.52) * (1 + lod * 2.4) * (q ? 1 : 1.7);
          const gap = (rng() < 0.2 ? rng.range(0.5, 2.2) : rng.range(0.03, 0.16)) * (1 + lod);
          if (rng() < 0.62 - b.far * 0.4) {
            const tall = i === 0 && rng() < 0.12;
            const h = (tall ? rng.range(0.9, 2.2) : rng.range(0.12, 0.62) * room) * (0.4 + 0.6 * rng());
            const d = Math.min(deep * 0.6, rng.range(0.12, 0.36));
            const r = tall ? R[i] + d * 0.6 : inner - d / 2 - rng() * (deep - d) * 0.5;
            list.push([s + w / 2, -H + r, half * -(Y[i] - (half > 0 ? 0 : 0)), w, h, d, half, b, tall ? 0.9 : rng()]);
          }
          s += w + gap;
        }
      }
  }
  const geo = new THREE.InstancedBufferGeometry();
  const box = new Geo();
  if (flat) box.paint(K.house).box([0, -0.05, 0], [1, 0.9, 1], { skip: 'y-' });
  else box.paint(K.house).box([0, -0.09, 0], [1, 0.82, 1], { skip: 'y-y+' });
  // a hipped roof; the shader reads its faces as plating because they do not stand upright
  const [e, r] = [0.5, 0.32];
  for (const [c, d] of flat ? [] : [
    [[-e, r, e], [e, r, e]],
    [[e, r, e], [e, r, -e]],
    [[e, r, -e], [-e, r, -e]],
    [[-e, r, -e], [-e, r, e]],
  ]) {
    const ridge = (p) => [p[0] * 0.45, 0.5, 0];
    box.quad(c, d, ridge(d), ridge(c));
  }
  const base = box.build();
  for (const k of ['position', 'normal', 'uv', 'aK']) geo.setAttribute(k, base.attributes[k]);
  // the short ends of the roof come to a point, which leaves half of each quad empty
  const at = base.attributes.position;
  const same = (i, j) => at.getX(i) === at.getX(j) && at.getY(i) === at.getY(j) && at.getZ(i) === at.getZ(j);
  const tris = [];
  for (let i = 0; i < base.index.count; i += 3) {
    const [p, q1, r1] = [0, 1, 2].map((k) => base.index.getX(i + k));
    if (!same(p, q1) && !same(q1, r1) && !same(r1, p)) tris.push(p, q1, r1);
  }
  geo.setIndex(tris);
  const aB = new Float32Array(list.length * 4);
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4();
  const [x, y, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  list.forEach(([s, a, y0, w, h, d, half, b, r], i) => {
    const p = b.put(a, y0 + (half > 0 ? h / 2 : -h / 2), 0, s);
    const [t, n] = [b.dirs(s).t, b.dirs(s).w];
    // half = 1: standing on a lower terrace; -1: hanging from an upper one, so its roof points down
    x.set(t[0], 0, t[1]);
    y.set(0, half, 0);
    z.set(n[0], 0, n[1]);
    if (new THREE.Vector3().crossVectors(x, y).dot(z) < 0) x.negate();
    m.makeBasis(x.multiplyScalar(w), y.multiplyScalar(h), z.multiplyScalar(d)).setPosition(p[0], p[1], p[2]);
    mesh.setMatrixAt(i, m);
    aB.set([K.house, b.district, rng(), h * M], i * 4);
  });
  geo.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 4));
  mesh.frustumCulled = false;
  mesh.name = 'houses';
  return mesh;
}

/**
 * The same houses in up to three lots, by which of their ends can be seen. way, here, end: corners of a box round all the places they
 * are looked at from, and round the two where the view may stay (see eyesOf in station.js). Returns [{ mesh, way, here, end }, …]
 * with, for each of the three, which stretch of the index shows: [start, how much].
 */
export function sortBlocks(all, way, here = way, end = way) {
  const { position, index } = { position: all.geometry.attributes.position, index: all.geometry.index };
  const tris = [];
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(position, index.getX(i + k)));
    const n = b.sub(a).cross(c.sub(a)).normalize();
    tris.push({ n, d: n.dot(a), end: n.x > 0.9 ? 1 : n.x < -0.9 ? 2 : 0 });
  }
  const lots = [0, 1, 2, 3].map(() => ({ ids: [], way: new Set(), here: new Set(), end: new Set() }));
  const m = new THREE.Matrix4();
  const seenBy = (corners) => {
    const e = corners.map((q) => new THREE.Vector3(...q).applyMatrix4(m)); // the windows, as this house sees them
    return tris.map((t) => e.some((q) => t.n.dot(q) > t.d));
  };
  for (let i = 0; i < all.count; i++) {
    all.getMatrixAt(i, m);
    m.invert();
    const first = seenBy(here);
    const lot = lots[tris.reduce((k, t, j) => k | (first[j] ? t.end : 0), 0)];
    lot.ids.push(i);
    first.forEach((v, j) => v && lot.here.add(j) && lot.way.add(j));
    if (here !== way) seenBy(way).forEach((v, j) => v && lot.way.add(j));
    if (end !== way) seenBy(end).forEach((v, j) => v && lot.end.add(j));
  }
  const aB = all.geometry.attributes.aB;
  return lots.filter((l) => l.ids.length).map(({ ids, ...sees }) => {
    const g = new THREE.InstancedBufferGeometry();
    for (const k of ['position', 'normal', 'uv', 'aK']) g.setAttribute(k, all.geometry.attributes[k]);
    const order = [...new Set([...sees.here, ...sees.way, ...tris.keys()]), ...sees.end]; // the last lot is there twice
    g.setIndex(order.flatMap((j) => [0, 1, 2].map((k) => index.getX(j * 3 + k))));
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(ids.length * 4), 4));
    const mesh = new THREE.InstancedMesh(g, all.material, ids.length);
    ids.forEach((id, i) => {
      all.getMatrixAt(id, m);
      mesh.setMatrixAt(i, m);
      for (let k = 0; k < 4; k++) g.attributes.aB.array[i * 4 + k] = aB.array[id * 4 + k];
    });
    mesh.frustumCulled = false;
    mesh.name = all.name;
    const front = [0, sees.way.size * 3];
    return { mesh, way: front, here: [0, sees.here.size * 3], end: end === way ? front : [tris.length * 3, sees.end.size * 3] };
  });
}

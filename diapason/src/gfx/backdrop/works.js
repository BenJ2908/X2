// The working parts: hammers, coupler bridges, organ cases, the keywork down the back of each tine,
// and the houses that have grown on every ledge.
import * as THREE from 'three';
import { TAU, makeRng } from '../../core/util.js';
import { Geo, K, M } from './geo.js';

const HALF_GAP = 20; // the same four kilometres as station.js, which imports this file
const H = 12;

/**
 * A strike hammer, made like a piano's: a wooden core, red under-felt, a thick pear of cream felt, on a long shank.
 * Built with the pivot at the origin, the shank along -z and the nose pointing to +x. About 1.4 km long.
 */
export function hammerGeometry(q = 1) {
  const g = new Geo();
  const rng = makeRng('hammer');
  const L = 14;
  g.paint(K.brass, 0, rng(), 0);
  g.lathe([0, -2.1, 0], [0, 1, 0], [[0, 0], [1.25, 0], [1.25, 0.4], [0.9, 0.5], [0.9, 3.7], [1.25, 3.8], [1.25, 4.2], [0, 4.2]], { seg: q ? 20 : 12 });
  // shank: a tapering girder with a walkway of lamps
  g.paint(K.plate, 0, rng(), 0);
  const w0 = 0.46;
  const w1 = 0.3;
  const yh = 0.6;
  for (const s of [-1, 1]) {
    g.quad([-w0, s * yh, 0], [w0, s * yh, 0], [w1, s * yh * 0.8, -L], [-w1, s * yh * 0.8, -L], { n: [0, s, 0] });
    if (s < 0) g.i.splice(-6, 6, g.nv - 4, g.nv - 2, g.nv - 3, g.nv - 4, g.nv - 1, g.nv - 2);
  }
  g.paint(K.bone, 0, rng(), 0);
  g.quad([w0, -yh, 0], [w1, -yh * 0.8, -L], [w1, yh * 0.8, -L], [w0, yh, 0]);
  g.quad([-w0, -yh, 0], [-w0, yh, 0], [-w1, yh * 0.8, -L], [-w1, -yh * 0.8, -L]);
  g.paint(K.brass, 0, rng(), 0);
  for (const z of [-3.4, -7, -10.4]) g.box([0, 0, z], [1.15 - (z / -14) * 0.3, 1.5 - (z / -14) * 0.25, 0.3]);
  // head: three layers, each an outline in (x, z) given height in y, the way felt is wrapped over a moulding
  const pear = (k, tail, half) => {
    const p = [];
    const n = q ? 22 : 14;
    for (let i = 0; i <= n; i++) {
      const a = ((i / n) * 2 - 1) * Math.PI * 0.62;
      const nose = Math.pow(Math.max(0, Math.cos(a)), 1.5);
      p.push([(Math.cos(a) * 1.5 + nose * 1.15) * k + 0.75, Math.sin(a) * 1.72 * k]);
    }
    p.push([tail, half], [tail, -half]);
    return p;
  };
  const slab = (outline, h, kind, seed) => {
    const f = new Geo();
    f.paint(kind, 0, seed, 0);
    const edge = 0.18;
    f.prism(outline, -h / 2 + edge, h / 2 - edge, { caps: false });
    const inner = outline.map(([x, y]) => [x * 0.93 + 0.02, y * 0.9]);
    for (const s of [1, -1]) {
      const n = outline.length;
      for (let i = 0; i < n; i++) {
        const [a, b] = [outline[i], outline[(i + 1) % n]];
        const [c, d] = [inner[i], inner[(i + 1) % n]];
        const [z0, z1] = [s * (h / 2 - edge), (s * h) / 2];
        if (s > 0) f.quad([a[0], a[1], z0], [b[0], b[1], z0], [d[0], d[1], z1], [c[0], c[1], z1]);
        else f.quad([b[0], b[1], z0], [a[0], a[1], z0], [c[0], c[1], z1], [d[0], d[1], z1]);
      }
    }
    f.prism(inner, -h / 2, h / 2, { capKind: kind });
    g.copy(f, (x, y, z) => [x, z, -L - y], false);
  };
  slab(pear(1.12, -0.5, 1.0), 3.0, K.felt, 0.2);
  slab(pear(0.8, -0.95, 0.85), 3.22, K.felt, 0.9);
  slab(pear(0.58, -2.0, 0.7), 3.5, K.plate, 0.4);
  g.paint(K.brass, 0, rng(), 0);
  g.lathe([-0.9, -2.15, -L], [0, 1, 0], [[0, 0], [0.4, 0], [0.4, 0.3], [0.26, 0.36], [0.26, 3.94], [0.4, 4.0], [0.4, 4.3], [0, 4.3]], { seg: 12 });
  // the wire staples that hold the felt
  for (const y of [-0.9, 0.9]) g.rod([-0.1, y, -L - 1.62], [-0.1, y, -L + 1.62], 0.09, { seg: 6 });
  // work lamps along the shank
  g.paint(K.lamp, 0, 0.7, 5);
  for (let i = 1; i < 14; i++) for (const s of [-1, 1]) g.box([s * 0.45, yh * 0.95 + 0.03, -i], [0.05, 0.05, 0.05]);
  return g;
}

/** A coupler: arches over and under the Gap that meet at a clamp in the middle, each with a lit road along it. */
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
    couplerHead(g, [0, top(0) - 0.9, 0], D, rng, q);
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
export function couplerHead(g, c, D, rng, q = 1) {
  const seg = q ? 18 : 12;
  const [x, y, z] = c;
  g.paint(K.brass, D, rng(), 0);
  g.lathe([x - 2.2, y, z], [1, 0, 0], [[0, 0], [1.0, 0, K.brass], [1.15, 0.16], [1.15, 0.5], [0.95, 0.6, K.plate], [0.95, 1.5, K.brass], [1.5, 1.6], [1.62, 1.8, K.bone], [1.62, 2.6, K.brass], [1.5, 2.8], [0.95, 2.9, K.plate], [0.95, 3.8, K.brass], [1.15, 3.9], [1.15, 4.24], [1.0, 4.4], [0, 4.4]], { seg });
  g.paint(K.lamp, D, 1, 9);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    g.box([x, y + Math.cos(a) * 1.66, z + Math.sin(a) * 1.66], [0.1, 0.09, 0.09]);
  }
}

/** Ranks of pipes standing in the organ-case bays. s0..s1 along the bar; put(a, y, q) maps to S. */
export function pipework(g, zone, put, district, rng, q = 1) {
  const len = zone[1] - zone[0];
  const f = new Geo();
  const n = Math.max(7, Math.round(len / (q ? 1.35 : 2)) | 1);
  const r = (len * 0.47) / n;
  for (const half of [1, -1])
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * 2 - 1;
      const z = zone[0] + (len * (i + 0.5)) / n;
      const hgt = 4.6 + 3.7 * Math.abs(Math.sin(t * Math.PI * 0.9 + (half > 0 ? 0 : 0.4)));
      const a = -H + 2.6 - r * 0.9;
      const y0 = half > 0 ? 1.9 : -10.3;
      f.paint(K.pipe, district, rng(), 0);
      const y1 = Math.min(y0 + hgt, half > 0 ? 10.3 : -1.9);
      const seg = q ? 9 : 6;
      f.lathe([a, y0, z], [0, 1, 0], [[r * 0.3, 0, K.brass], [r * 0.92, 0.9, K.pipe], [r * 0.92, y1 - y0, K.brass], [r, y1 - y0 + 0.02], [r, y1 - y0 + 0.14], [0, y1 - y0 + 0.14]], { seg });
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
    f.lathe([face(y) - 0.25, y, z], [1, 0, 0], [[R * 1.12, 0, K.bone], [R * 1.12, 0.5, K.plate], [R * 1.04, 0.62, K.facade, 40], [R * 0.98, 0.95, K.brass], [R, 1.0], [R * 0.96, 1.28, K.bone], [R * 0.66, 1.42, K.brass], [R * 0.6, 1.36, K.plate], [R * 0.2, 1.4, K.brass], [R * 0.16, 1.62], [0, 1.66]], { seg: q ? 26 : 16 });
    f.paint(K.brass, district, rng(), 0);
    f.rod([face(y) + 1.3, y, z], [face(4.6) + 1.0, 4.9, z], 0.2, { seg: 6 });
  }
  g.copy(f, put, true);
}

/** Houses on the ledges. Returns an InstancedMesh; upper galleries have theirs hanging. */
export function makeBlocks(bays, mat, q, rng = makeRng('houses')) {
  const list = [];
  for (const b of bays) {
    if (b.kind === 'case') continue;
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
          const w = rng.range(0.22, 0.95) * (1 + lod * 1.6) * (q ? 1 : 1.5);
          const gap = rng() < 0.16 ? rng.range(0.5, 1.6) : rng.range(0.05, 0.22);
          if (rng() < 0.8) {
            const tall = i === 0 && rng() < 0.22;
            const h = (tall ? rng.range(1.2, 2.9) : rng.range(0.22, 0.8) * room) * (0.55 + 0.45 * rng());
            const d = Math.min(deep * 0.6, rng.range(0.2, 0.5));
            const r = tall ? R[i] + d * 0.6 : inner - d / 2 - rng() * (deep - d) * 0.5;
            list.push([s + w / 2, -H + r, half * -(Y[i] - (half > 0 ? 0 : 0)), w, h, d, half, b, tall ? 0.9 : rng()]);
          }
          s += w + gap;
        }
      }
  }
  const geo = new THREE.InstancedBufferGeometry();
  const box = new Geo();
  box.paint(K.facade).box([0, 0, 0], [1, 1, 1], { skip: 'y-' });
  const base = box.build();
  for (const k of ['position', 'normal', 'uv', 'aK']) geo.setAttribute(k, base.attributes[k]);
  geo.setIndex(base.index);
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
    aB.set([r > 0.86 ? K.bone : K.facade, b.district, rng(), h * M], i * 4);
  });
  geo.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 4));
  mesh.frustumCulled = false;
  mesh.name = 'houses';
  return mesh;
}

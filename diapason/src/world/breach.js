// How the Quiet come in. They never use a door. A boring head cuts a circle out of an outside wall, somebody knocks
// (they are polite), the circle falls into the room like a drawbridge, and the head pushes through and opens like a flower.
//
//   build(b, L):    breachPoint(b, L, 'north', { cell: 'hall', at: [0, 0, -35], ry: 0 })   // after the wall itself has been built
//   setup(S, L):    const br = new Breach(S, L, 'north')
//   in a beat:      await br.open()                         // frost, cut, knock, fall, bloom: about nine seconds
//                   await br.send('first', ['hush', 'hush', ['stopper', { hold: 6 }]])   // they step out one at a time
//                   await br.drag()                         // hauled back out through its own hole
//                   await br.seal()                         // blast shutter
//   in a skip:      br.set('open') or br.set('sealed')
//
// `at` is the foot of the wall on its room side and `ry` turns +z into the room. The way in front (4 m wide, 4.5 m deep) must be clear.
// It takes 4.9 m of wall width and height (times o.r / 1.95); pipes, lamps and signs inside the circle go with the wall.
import * as THREE from 'three';
import { ModelBuilder } from '../gfx/builder.js';
import { sign } from '../gfx/kit.js';
import { Door } from './doors.js';
import { clamp, smooth, TAU } from '../core/util.js';

const R = 1.95; // radius of the cut
const DRUM = 1.7; // radius of the head
const CY = 2.0; // height of its middle
const OUT = 0.65; // how far in front of the wall the petals hinge
const HIDDEN = -2.6; // where the head waits, behind the wall
const PETALS = 6;
const TEAL = 0x3ff0d0;
const INK = 0x3b3959;
const LINE = 0x474f78;

const at = (s, x, y, z) => {
  const c = Math.cos(s.ry);
  const n = Math.sin(s.ry);
  return new THREE.Vector3(s.x + (x * c + z * n) * s.k, s.y + y * s.k, s.z + (z * c - x * n) * s.k);
};

/**
 * Declare a place where they can come in: opens the colliders of the wall, lets its materials be cut, and hangs the blast shutter's housing.
 * o: { cell, at:[x,y,z], ry, r (radius of the cut, 1.95), shutter (true), text }
 */
export function breachPoint(b, L, id, o) {
  const s = { id, cell: o.cell, x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0, k: (o.r || R) / R, shutter: o.shutter !== false };
  L.breaches ||= new Map();
  L.breaches.set(id, s);
  const u = L.cells.get(o.cell).u;
  for (const n of ['uHole', 'uHoleAx', 'uCut']) u[n] ||= { value: [] };
  s.slot = u.uHole.value.length;
  const mid = at(s, 0, CY, 0);
  u.uHole.value.push(new THREE.Vector4(mid.x, mid.y, mid.z, 0));
  u.uHoleAx.value.push(new THREE.Vector4(Math.sin(s.ry), 0, Math.cos(s.ry), s.y + 0.03));
  u.uCut.value.push(new THREE.Vector4(0, 0, 0, 0));
  carve(b, s);
  if (s.shutter) b.inCell(o.cell, () => b.at({ x: s.x, y: s.y, z: s.z, ry: s.ry }, () => housing(b, s.k, o.text)));
  L.mark(`${id}-front`, ...at(s, 0, 0, 5).toArray(), s.ry);
  return s;
}

/** Cut a doorway through whatever wall colliders stand in the circle. The light bake still sees a whole wall. */
function carve(b, s) {
  const right = [Math.cos(s.ry), 0, -Math.sin(s.ry)];
  const out = [Math.sin(s.ry), 0, Math.cos(s.ry)];
  const axes = [right, [0, 1, 0], out];
  const o = at(s, 0, 0, 0);
  const hole = [-1.3 * s.k, 1.3 * s.k, 0.1 * s.k, 3.5 * s.k]; // left, right, bottom, top
  const keep = [];
  for (const c of b.colliders) {
    const e = c.type === 'box' && axes.map((a) => span(c, a));
    const d = e && axes.map((a) => (c.c[0] - o.x) * a[0] + (c.c[1] - o.y) * a[1] + (c.c[2] - o.z) * a[2]);
    const wall = e && e[2] < 0.6 && Math.abs(d[2]) - e[2] < 0.5 && c.ax.every((a) => axes.some((x) => Math.abs(dot(a, x)) > 0.999));
    const [x0, x1, y0, y1] = wall ? [d[0] - e[0], d[0] + e[0], d[1] - e[1], d[1] + e[1]] : [];
    if (!wall || x1 < hole[0] || x0 > hole[1] || y1 < hole[2] || y0 > hole[3]) {
      keep.push(c);
      continue;
    }
    const piece = (a0, a1, b0, b1) => {
      if (a1 - a0 < 0.02 || b1 - b0 < 0.02) return;
      const p = [(a0 + a1) / 2, (b0 + b1) / 2, d[2]];
      const q = [o.x, o.y, o.z].map((v, i) => v + axes[0][i] * p[0] + axes[1][i] * p[1] + axes[2][i] * p[2]);
      keep.push({ ...c, c: q, h: [(a1 - a0) / 2, (b1 - b0) / 2, e[2]], ax: axes });
    };
    piece(x0, Math.min(x1, hole[0]), y0, y1);
    piece(Math.max(x0, hole[1]), x1, y0, y1);
    piece(Math.max(x0, hole[0]), Math.min(x1, hole[1]), y0, Math.min(y1, hole[2]));
    piece(Math.max(x0, hole[0]), Math.min(x1, hole[1]), Math.max(y0, hole[3]), y1);
  }
  b.colliders.length = 0;
  b.colliders.push(...keep);
}
const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
const span = (c, a) => Math.abs(dot(c.ax[0], a)) * c.h[0] + Math.abs(dot(c.ax[1], a)) * c.h[1] + Math.abs(dot(c.ax[2], a)) * c.h[2];

/** Shutter box and runners: every outside wall has a few, and nobody asks why. */
function housing(b, k, text) {
  const w = 4.3 * k;
  const h = 4.15 * k;
  for (const q of [-1, 1]) {
    b.box('enamel', { at: [q * (w / 2 + 0.13), 0, 0.07], size: [0.26, h, 0.14], tint: 'oxide', bevel: 0.012, skip: 'z- y-', solid: true });
    b.box('enamel', { at: [q * (w / 2 + 0.13), 0, 0.53], size: [0.26, h, 0.1], tint: 'oxide', bevel: 0.012, skip: 'y-' });
    b.box('iron', { at: [q * (w / 2 + 0.2), 0, 0.31], size: [0.12, h, 0.4], tint: 'ink', bevel: 0, skip: 'y- y+' });
    b.wall({ at: [q * (w / 2 + 0.13), 0, 0.3], size: [0.26, h, 0.58] });
    b.box('iron', { at: [q * (w / 2 + 0.13), 0, 0.31], size: [0.34, 0.34, 0.66], tint: 'ink', bevel: 0.02, skip: 'y- z-' });
    for (let y = 0.8; y < h - 0.2; y += 0.8)
      b.lathe('steel', { at: [q * (w / 2 + 0.13), y, 0.58], rot: [Math.PI / 2, 0, 0], profile: [[0.028, 0], [0.028, 0.014], [0.016, 0.022], [0, 0.022]], seg: 6 }); // prettier-ignore
  }
  b.box('enamel', { at: [0, h, 0.32], size: [w + 0.8, 0.66, 0.64], tint: 'oxide', bevel: 0.03, skip: 'z- y-' });
  for (const q of [-1, 1]) b.box('enamel', { at: [q * (w / 2 + 0.3), h - 0.05, 0.33], size: [0.16, 0.8, 0.72], tint: 'oxide', bevel: 0.02, skip: 'z-' });
  b.box('brass', { at: [0, h + 0.08, 0.64], size: [w * 0.62, 0.34, 0.02], bevel: 0.006, skip: 'z-' });
  sign(b, text || 'IN CASE OF GUESTS', { at: [0, h + 0.105, 0.652], h: 0.29, w: w * 0.6 });
  for (const q of [-1, 1]) {
    b.lathe('brass', { at: [q * (w / 2 - 0.2), h + 0.25, 0.64], rot: [Math.PI / 2, 0, 0], profile: [[0.1, 0], [0.1, 0.03], [0.075, 0.045], [0.07, 0.02]], seg: 16 }); // prettier-ignore
    b.glow('sphere', { at: [q * (w / 2 - 0.2), h + 0.25, 0.64], rot: [Math.PI / 2, 0, 0], r: 0.07, sy: 0.6, from: 0, tint: 'coral', power: 5, group: 1, seg: 12 });
  }
}

// ---- the head, in its own frame: +y is forward (into the room), +z is down ---------------------------------------------------
const NOSE = [[1.7, 0], [1.7, 0.14], [1.6, 0.48], [1.39, 0.82], [1.02, 1.12], [0.56, 1.32], [0.06, 1.4]]; // prettier-ignore
const LINING = [[0.06, 1.3], [0.52, 1.22], [0.93, 1.03], [1.27, 0.75], [1.47, 0.42], [1.55, 0.1], [1.56, 0]]; // prettier-ignore
const HALF = Math.PI / PETALS;

const onNose = (t, a, lift = 0) => {
  const i = Math.min(NOSE.length - 2, Math.floor(t * (NOSE.length - 1)));
  const f = t * (NOSE.length - 1) - i;
  const r = NOSE[i][0] + (NOSE[i + 1][0] - NOSE[i][0]) * f;
  const y = NOSE[i][1] + (NOSE[i + 1][1] - NOSE[i][1]) * f;
  const n = [NOSE[i + 1][1] - NOSE[i][1], NOSE[i][0] - NOSE[i + 1][0]];
  const l = Math.hypot(...n);
  const q = r + (n[0] / l) * lift;
  return [Math.sin(a) * q, y + (n[1] / l) * lift, Math.cos(a) * q];
};

/** One sixth of the nose: felt outside, quilted inside, corked along the seams, studded like a carding comb. */
function petal(b) {
  const arc = [-HALF, HALF];
  b.lathe('felt', { profile: NOSE, arc, seg: 9, tint: INK, crease: 1.4, vseg: 99 });
  b.lathe('felt', { profile: LINING, arc, seg: 9, tint: LINE, crease: 1.4, vseg: 99 });
  const quilt = (t, a) => {
    const f = t * (LINING.length - 1);
    const i = Math.min(LINING.length - 2, Math.floor(f));
    const r = LINING[i][0] + (LINING[i + 1][0] - LINING[i][0]) * (f - i) - 0.012;
    return [Math.sin(a) * r, LINING[i][1] + (LINING[i + 1][1] - LINING[i][1]) * (f - i) - 0.012, Math.cos(a) * r];
  };
  for (const [t, n] of [[0.36, 2], [0.56, 3], [0.74, 4], [0.9, 5]]) // prettier-ignore
    for (let i = 0; i < n; i++) b.sphere('leather', { at: quilt(t, (((i + 0.5) / n) * 2 - 1) * HALF * 0.8), r: 0.034, sy: 0.7, seg: 7, rings: 4, tint: 0x9a7448 });
  for (const e of [-0.42, 0, 0.42]) b.tube('cloth', { r: 0.009, radial: 4, bend: 0, path: [0.25, 0.45, 0.65, 0.82, 0.97].map((t) => quilt(t, e * HALF * (1.2 - t * 0.4))), tint: 0x8fa3b8 }); // prettier-ignore
  for (const e of [-1, 1]) {
    const path = [];
    for (let i = 0; i <= 9; i++) path.push(onNose(0.02 + (i / 9) * 0.96, e * (HALF - 0.006), -0.045));
    b.tube('leather', { r: 0.062, radial: 7, bend: 0, path, tint: 0x9a7448 });
    for (let i = 0; i < 9; i++) {
      const [x, y, z] = onNose(0.08 + i * 0.1, e * (HALF - 0.05 - i * 0.004), 0.004);
      b.box('cloth', { at: [x, y, z], rot: [0, e * HALF, 0], size: [0.13, 0.018, 0.03], tint: 'bone', bevel: 0 });
    }
  }
  [0.2, 0.42, 0.62, 0.8].forEach((t, j) => {
    const n = [4, 3, 3, 2][j];
    for (let i = 0; i < n; i++) {
      const a = (((i + 0.5) / n) * 2 - 1) * HALF * 0.72 + (j % 2 ? 0.05 : -0.05);
      const [x, y, z] = onNose(t, a);
      const [X, Y, Z] = onNose(t, a, 1);
      const up = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(X - x, Y - y, Z - z).normalize());
      const e = new THREE.Euler().setFromQuaternion(up, 'YXZ');
      b.lathe('steel', { at: [x, y, z], rot: [e.x, e.y, e.z], profile: [[0.075, -0.02], [0.07, 0.02], [0.03, 0.05], [0.022, 0.13], [0, 0.15]], seg: 7, crease: 0.9 }); // prettier-ignore
    }
  });
  const [x, y, z] = onNose(0.31, 0, 0.012); // a wax seal: somebody checked this one
  b.sphere('glass', { at: [x, y - 0.02, z], rot: [1.25, 0, 0], r: 0.12, sy: 0.22, seg: 11, rings: 4, tint: 0x7c2430 });
}
/** The body behind the petals, seen from the room. */
function drum(b) {
  b.lathe('felt', { profile: [[0, -3.3], [1.35, -3.2], [1.66, -2.9], [1.72, -2.5], [1.72, -0.1], [1.7, 0.02]], seg: 36, tint: INK, crease: 0.9, vseg: 99 }); // prettier-ignore
  b.torus('leather', { at: [0, 0, 0], R: 1.63, r: 0.09, seg: 36, tubeSeg: 8, tint: 0x9a7448 });
  for (let i = 0; i < PETALS; i++) {
    const a = (i + 0.5) * HALF * 2;
    b.at({ ry: a }, () => {
      b.box('leather', { at: [0, -2.9, 1.71], size: [0.12, 2.8, 0.08], tint: 0x9a7448, bevel: 0.02 });
      b.cyl('brass', { at: [0, -0.06, 1.72], r: 0.05, h: 0.12, seg: 8 });
    });
  }
}
/** Inside: a quilted cabin with a grating to stand on, straps to hold and one lamp in a knitted bag. */
function cabin(b) {
  b.lathe('felt', { profile: [[1.56, 0], [1.52, -0.3], [1.5, -2.2], [1.36, -2.5], [0, -2.6]], seg: 30, tint: 0x59668c, crease: 1.0, vseg: 0.5 }); // prettier-ignore
  for (let i = 0; i < 10; i++) b.at({ ry: ((i + 0.5) / 10) * TAU }, () => b.box('leather', { at: [0, -2.35, 1.47], size: [0.11, 2.2, 0.07], tint: 0x6f5232, bevel: 0.015 }));
  for (const y of [-0.55, -1.25, -1.95]) b.torus('leather', { at: [0, y, 0], R: 1.5, r: 0.035, seg: 30, tubeSeg: 6, tint: 0x6f5232 });
  for (let i = -4; i <= 4; i++) b.box('iron', { at: [i * 0.145, -2.4, 1.33], size: [0.09, 2.95, 0.05], tint: 'slate', bevel: 0.006 });
  for (const y of [-2.0, -1.1, -0.2]) b.box('iron', { at: [0, y, 1.38], size: [1.3, 0.08, 0.06], tint: 'ink', bevel: 0.006 });
  for (const x of [-0.75, 0.75])
    for (const y of [-0.7, -1.5]) {
      b.tube('leather', { r: 0.014, radial: 5, bend: 0.04, path: [[x, y, -1.26], [x, y, -0.72], [x + 0.09, y, -0.58], [x, y, -0.46], [x - 0.09, y, -0.58], [x, y, -0.72]] }); // prettier-ignore
    }
  b.sphere('glowing', { at: [0, -2.3, -0.62], r: 0.2, sy: 1, seg: 14, rings: 8, tint: TEAL, power: 7 });
  b.torus('cloth', { at: [0, -2.1, -0.62], R: 0.19, r: 0.03, seg: 14, tubeSeg: 6, tint: 0x9fb0a8 });
  b.torus('cloth', { at: [0, -2.18, -0.62], R: 0.2, r: 0.02, seg: 14, tubeSeg: 6, tint: 0x9fb0a8 });
}
/** Thickness of the wall round the hole, with the ends of everything that used to run through it. */
function throat(b) {
  b.lathe('iron', { profile: [[R + 0.1, 0.03], [R + 0.02, -0.02], [R + 0.03, -0.9]], seg: 40, tint: 'ink', crease: 0.4, vseg: 99 }); // prettier-ignore
  b.torus('iron', { at: [0, 0.01, 0], R: R + 0.05, r: 0.055, seg: 40, tubeSeg: 6, tint: 'soot' });
  b.lathe('rubber', { profile: [[R + 0.03, -0.9], [DRUM - 0.05, -0.92]], seg: 40, tint: 'ink', crease: 0.4, vseg: 99 });
  [0.35, 0.8, 1.9, 2.4, 3.5, 4.4, 5.2, 5.9].forEach((a, i) =>
    b.at({ ry: a }, () => b.cyl(i % 3 ? 'steel' : 'brass', { at: [0, -0.3 - (i % 3) * 0.14, R - 0.1], rot: [0.9, 0, 0], r: 0.035 + (i % 2) * 0.02, h: 0.2, seg: 8 })),
  );
}
/** The piece of wall that falls in. Built standing up: front to +z, its foot at the origin. */
function plug(b, front) {
  const r = R - 0.03;
  const disc = (y0, y1, z, d, mat, o) => {
    const a = (y) => Math.acos(clamp((y - r) / r, -1, 1)); // angle from the top
    const shape = [];
    const n = 20;
    for (let i = 0; i <= n; i++) {
      const t = a(y0) + ((a(y1) - a(y0)) * i) / n;
      shape.push([Math.sin(t) * r, r + Math.cos(t) * r]);
    }
    for (let i = n; i >= 0; i--) {
      const t = a(y0) + ((a(y1) - a(y0)) * i) / n;
      shape.push([-Math.sin(t) * r, r + Math.cos(t) * r]);
    }
    b.extrude(mat, { shape: shape.filter((p, i) => !i || Math.hypot(p[0] - shape[i - 1][0], p[1] - shape[i - 1][1]) > 1e-3), at: [0, 0, z], d, bevel: 0.004, ...o });
  };
  let y = 0;
  for (const [tint, to, mat] of front) {
    disc(y, Math.min(to, 2 * r), -0.05, 0.05, mat || 'enamel', { tint });
    y = to;
  }
  disc(0, 2 * r, -0.09, 0.035, 'iron', { tint: 'slate' }); // what you see once it is down is the back
  b.torus('glowing', { at: [0, r, -0.045], rot: [Math.PI / 2, 0, 0], R: r, r: 0.034, seg: 48, tubeSeg: 6, tint: TEAL, power: 6 }); // still hot
  for (const x of [-1.15, -0.4, 0.4, 1.15]) {
    const h = Math.sqrt(r * r - x * x) - 0.06;
    b.box('iron', { at: [x, r - h, -0.13], size: [0.11, h * 2, 0.08], tint: 'oxide', bevel: 0.008 });
    b.box('iron', { at: [x, r - h, -0.17], size: [0.2, h * 2, 0.02], tint: 'oxide', bevel: 0.004 });
  }
  for (const v of [0.75, 1.92, 3.05]) {
    const w = Math.sqrt(Math.max(0, r * r - (v - r) * (v - r))) - 0.05;
    b.box('iron', { at: [0, v, -0.115], size: [w * 2, 0.1, 0.06], tint: 'soot', bevel: 0.008 });
  }
  for (const [x, v, w, h] of [[-0.78, 1.0, 0.6, 0.8], [0, 2.1, 0.62, 0.8], [0.78, 1.05, 0.6, 0.75], [0, 0.2, 0.6, 0.5], [0.76, 2.15, 0.56, 0.75]]) // prettier-ignore
    b.box('cloth', { at: [x, v, -0.115], size: [w, h, 0.05], tint: 0xa58c52, bevel: 0.02 });
  for (const x of [-0.95, 0.62]) b.cyl('brass', { at: [x, 0.35, -0.2], r: 0.035, h: 3, seg: 10 });
}

const shapes = new Map();
const shape = (key, fn) => {
  if (!shapes.has(key)) {
    const b = new ModelBuilder();
    fn(b);
    shapes.set(key, b.geometry());
  }
  return shapes.get(key);
};
/** Paint on the piece that falls, bottom to top: [tint, up to this height, material]. */
const WALL = [
  ['ink', 0.2],
  ['bottle', 1.2],
  ['cream', 9],
];

export class Breach {
  /** o: { front: paint of the wall as [[tint, up to, material], …] from the floor up } */
  constructor(S, L, id, o = {}) {
    const spec = (this.spec = L.breaches?.get(id));
    if (!spec) throw new Error(`Breach: no breachPoint "${id}" was built`);
    Object.assign(this, { S, L, G: L.G, id, jobs: [], state: 'whole', push: 0, petals: 0, spin: 0, turning: 0, lit: 0, lamp: null, drill: null });
    const mats = L.G.engine.mats;
    const cu = L.cells.get(spec.cell).u;
    this.hole = cu.uHole.value[spec.slot];
    this.cut = cu.uCut.value[spec.slot];
    this.root = new THREE.Group();
    this.root.position.set(spec.x, spec.y, spec.z);
    this.root.rotation.y = spec.ry;
    this.root.scale.setScalar(spec.k);
    this.u = mats.actorUniforms(); // felt, lit by the room
    this.iu = mats.actorUniforms(); // inside, lit by its own lamp
    this.pu = mats.actorUniforms(); // the piece of wall, with an edge that cools
    const skin = mats.actor(this.u, {});
    const deep = mats.actor(this.iu, {});
    this.head = new THREE.Group();
    this.head.position.set(0, CY, HIDDEN);
    this.head.rotation.x = Math.PI / 2;
    this.body = new THREE.Mesh(shape('drum', drum), skin);
    this.inside = new THREE.Mesh(shape('cabin', cabin), deep);
    this.leaves = new THREE.InstancedMesh(shape('petal', petal), skin, PETALS);
    this.leaves.frustumCulled = false;
    this.head.add(this.body, this.inside, this.leaves);
    this.rim = new THREE.Mesh(shape('throat', throat), deep);
    this.rim.rotation.x = Math.PI / 2;
    this.rim.position.set(0, CY, 0);
    const front = o.front || WALL;
    this.slab = new THREE.Mesh(
      shape('plug' + JSON.stringify(front), (b) => plug(b, front)),
      mats.actor(this.pu, {}),
    );
    this.slab.position.set(0, CY - R + 0.03, 0.02);
    this.root.add(this.head, this.rim, this.slab);
    this.mid = at(spec, 0, CY, 1.6);
    this.lampAt = at(spec, 0, CY + 0.3, OUT + 0.5);
    this.front = at(spec, 0, 0, 5);
    this._colliders();
    if (spec.shutter) {
      const p = at(spec, 0, 0, 0.31 / spec.k);
      this.shutter = new Door(L, { id: 'breach:' + id, x: p.x, y: p.y, z: p.z, ry: spec.ry, w: 4.3 * spec.k, h: 4.15 * spec.k, type: 'heavy', auto: false, lamp: false, open: true, speed: 3.4 }); // prettier-ignore
      L.add(this.shutter);
    }
    this._o = new THREE.Object3D();
    this.set('whole');
    L.add(this);
  }
  _colliders() {
    const { spec, L } = this;
    const k = spec.k;
    const box = (x, y, z, w, h, d, rx = 0, more = {}) => {
      const c = Math.cos(spec.ry);
      const n = Math.sin(spec.ry);
      const p = at(spec, x, y, z);
      return L.phys.addDynamic({
        type: 'box',
        c: p.toArray(),
        h: [w * k, h * k, d * k],
        ax: [
          [c, 0, -n],
          [Math.sin(rx) * n, Math.cos(rx), Math.sin(rx) * c],
          [Math.cos(rx) * n, -Math.sin(rx), Math.cos(rx) * c],
        ],
        surf: 'metal',
        ...more,
      });
    };
    this.bung = box(0, 1.8, -0.2, 1.3, 1.7, 0.2); // stands in for the wall while it is whole
    this.floorCol = box(0, 0.05, 2.0, 1.5, 0.05, 1.8);
    const tilt = 0.243; // the bottom petal is the way down
    this.cols = [
      box(0, 0.3, -0.75, 1.25, 0.32, 1.4, 0, { surf: 'cloth' }), // from side to side: whoever looks in must not find a gap
      box(0, 0.32, 1.66, 0.82, 0.06, 1.1, tilt, { surf: 'cloth' }),
      ...[-1, 1].map((q) => box(q * 1.45, CY, -0.75, 0.25, 1.6, 1.4, 0, { surf: 'cloth' })),
      ...[-1, 1].map((q) => box(q * 2.45, 1.6, 0.6, 0.85, 1.6, 0.5, 0, { surf: 'cloth' })),
      box(0, CY, -2.35, 1.6, 1.7, 0.15, 0, { surf: 'cloth' }),
    ];
  }
  _solid(state) {
    this.bung.on = state === 'whole' || state === 'sealed' || state === 'hole';
    this.floorCol.on = state !== 'whole';
    for (const c of this.cols) c.on = state === 'open';
    const s = this.spec;
    const edge = [-2.9, 2.9].flatMap((x) => [-0.4, 1.3].map((z) => at(s, x, 0, z)));
    const lim = (f, v) => f(...edge.map((p) => p[v]));
    this.L.nav?.block('breach:' + this.id, [lim(Math.min, 'x'), s.y - 0.4, lim(Math.min, 'z'), lim(Math.max, 'x'), s.y + 2, lim(Math.max, 'z')], state === 'open');
  }

  // ---- at once, for skips and restarts ---------------------------------------------------------------------------
  /** 'whole' | 'open' (head in, petals out) | 'hole' (head gone) | 'sealed' (shutter down) */
  set(state) {
    const down = state !== 'whole';
    this.state = state;
    this.jobs.length = 0;
    this.drill?.stop?.(0.1);
    this.drill = null;
    this.push = state === 'open' ? 1 : 0;
    this.petals = state === 'open' ? 1 : 0;
    this.turning = 0;
    this.spin = 0;
    this.gone = 0;
    this.lit = state === 'open' ? 1 : 0;
    this._lampOut();
    this.hole.w = down ? (R + 0.02) * this.spec.k : 0;
    this.cut.set(down ? R * this.spec.k : 0, down ? 1 : 0, down ? 0.75 : 0, down ? 0.06 : 0);
    this.head.visible = state === 'open';
    this.rim.visible = down;
    this.slab.visible = down;
    this.slab.rotation.x = down ? Math.PI / 2 : 0;
    this.slab.position.y = down ? 0.02 : CY - R + 0.03;
    this.slab.position.z = down ? 0.12 : 0.02;
    this._solid(state);
    this.shutter?.set(state === 'sealed' ? 0 : 1);
    this._pose();
    return this;
  }

  _lampOut() {
    if (this.lamp) this.lamp.life = Math.min(this.lamp.life, 0.01);
    this.lamp = null;
  }

  // ---- the performance -----------------------------------------------------------------------------------------------
  /** Something that takes `sec`; fn gets 0..1. Resolves at the end. */
  _over(sec, fn = () => {}) {
    return new Promise((ok) => this.jobs.push({ t: 0, sec, fn, ok }));
  }
  _sound(name, o = {}) {
    this.G.audio?.at?.(name, this.mid, { range: 60, ...o });
  }
  /** Shake that fades with distance. */
  _thump(v, far = 34) {
    const P = this.G.player;
    if (P) P.shake?.(v * clamp(1.15 - P.pos.distanceTo(this.mid) / far));
  }
  /** Cut, knock, fall in, bloom. o: { sec: how long the cut takes (4), knock: true } */
  async open(o = {}) {
    const { G, spec, cut } = this;
    const k = spec.k;
    const fx = G.fx;
    this.state = 'cutting';
    cut.set(R * k, 0, 0, 1);
    this.drill = G.audio?.loop?.('breach:' + this.id, 'breach_cut', this.mid, { vol: 0.4, range: 60 });
    await this._over(1.4, (t) => {
      cut.z = t * 0.6;
      this.drill?.set?.({ vol: 0.4 + t * 0.4 });
    });
    const p = new THREE.Vector3();
    const dir = new THREE.Vector3();
    let spark = 0;
    await this._over(o.sec ?? 4, (t, dt) => {
      cut.y = t;
      cut.z = 0.6 + t * 0.4;
      const a = t * TAU;
      p.copy(at(spec, Math.sin(a) * R, Math.max(0.05, CY + Math.cos(a) * R), 0.12));
      this.tip = p;
      if ((spark -= dt) < 0) {
        spark = 0.05;
        dir.set(Math.sin(spec.ry), -0.15, Math.cos(spec.ry));
        fx?.sparks?.(p, dir, 7, TEAL);
        G.level.flash(p.x + dir.x * 0.4, p.y, p.z + dir.z * 0.4, 0x7ffff0, 9, 7, 0.09);
        this._thump(0.05);
      }
    });
    this.tip = null;
    this.drill?.stop?.(0.05);
    this.drill = null;
    await this._over(0.55);
    // manners
    if (o.knock !== false)
      for (let i = 0; i < 3; i++) {
        this._sound('breach_knock', { rate: 1 - i * 0.03 });
        this._thump(0.12);
        for (const q of [-1, 0, 1]) fx?.smoke?.(at(spec, q * R * 0.7, CY + R * 0.72, 0.2), { r: 0.4, n: 2, color: 0xcdbfa6 });
        await this._over(i < 2 ? 0.3 : 0.55);
      }
    this._fallIn();
    await this._over(0.45);
    // the head follows it in, still turning
    this.head.visible = true;
    this.turning = 1;
    this._sound('breach_push');
    this._over(1.5, (t) => {
      this.push = smooth(t);
      this.turning = 1 - t * t;
    });
    await this._over(1.55);
    this._sound('breach_bloom');
    fx?.steam?.(at(spec, 0, CY, OUT + 0.6), new THREE.Vector3(Math.sin(spec.ry), 0.2, Math.cos(spec.ry)), { rate: 40, size: 0.7, sec: 0.8 });
    this._over(1.5, (t) => {
      this.petals = 1 - Math.pow(1 - t, 3) * Math.cos(t * 5);
      this.lit = clamp(t * 1.6);
    }).then(() => this.state === 'open' && (this.petals = 1));
    await this._over(0.9);
    this.state = 'open';
    this._solid('open');
  }
  async _fallIn() {
    const { G, spec } = this;
    this.hole.w = (R + 0.02) * spec.k;
    this.rim.visible = this.slab.visible = true;
    this.cut.w = 0.8;
    this._sound('breach_fall');
    const from = this.slab.position.y;
    await this._over(0.85, (t) => {
      const f = t * t * (0.35 + 0.65 * t);
      this.slab.rotation.x = (f * Math.PI) / 2;
      this.slab.position.y = from + (0.02 - from) * f;
      this.slab.position.z = 0.02 + 0.1 * f;
      this.cut.w = 0.8 - 0.6 * t;
    });
    this.slab.rotation.x = Math.PI / 2;
    this._solid('fallen');
    this.bung.on = false;
    this._sound('breach_slam', { vol: 1 });
    this._thump(0.75, 46);
    const fx = G.fx;
    const c = at(spec, 0, 0.1, R);
    fx?.ring?.(c, { r: 4.5 * spec.k, color: 0xcdbfa6, life: 0.7, normal: new THREE.Vector3(0, 1, 0) });
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI - Math.PI / 2;
      fx?.smoke?.(at(spec, Math.sin(a) * R, 0.15, R + Math.cos(a) * R), { r: 0.9, n: 3, color: 0xcdbfa6 });
    }
    fx?.debris?.(at(spec, 0, 0.6, 1.2), { n: 14, mat: 'enamel', size: 0.12, speed: 4 });
    // anyone standing under it regrets that
    const P = G.player;
    if (P?.active) {
      const dx = P.pos.x - spec.x;
      const dz = P.pos.z - spec.z;
      const x = dx * Math.cos(spec.ry) - dz * Math.sin(spec.ry);
      const z = dx * Math.sin(spec.ry) + dz * Math.cos(spec.ry);
      if (Math.abs(x) < R * spec.k && z > -0.5 && z < 2.2 * R * spec.k && Math.abs(P.pos.y - spec.y) < 2) {
        P.hurt({ dmg: 18, kind: 'blast', from: { x: spec.x, y: spec.y + 1, z: spec.z } });
        P.vel.x += Math.sin(spec.ry) * 7;
        P.vel.z += Math.cos(spec.ry) * 7;
        P.vel.y = Math.max(P.vel.y, 2.5);
      }
    }
    await this._over(3.5, (t) => (this.cut.w = 0.2 - 0.14 * t));
  }
  /** Enemies step out one after another. kinds: ['hush', ['stopper', { opts }], …]. Returns them once the last is on its way. */
  async send(group, kinds, o = {}) {
    const all = [];
    for (let i = 0; i < kinds.length; i++) {
      const [kind, x = {}] = Array.isArray(kinds[i]) ? kinds[i] : [kinds[i]];
      const p = at(this.spec, ((i % 2) - 0.5) * 0.5, 0.62, -1.2);
      const [e] = this.S.spawn(group, [[kind, { x: p.x, y: p.y, z: p.z, yaw: this.spec.ry + Math.PI }, { from: 'breach', ...x }]]).slice(-1);
      all.push(e);
      if (i < kinds.length - 1) await this._over(o.gap ?? 0.8);
    }
    return all;
  }
  /** Pulled out by the roots. o: { sec } */
  async drag(o = {}) {
    this.state = 'dragged';
    this._solid('hole');
    this.bung.on = false;
    this._sound('breach_drag');
    // it holds on twice, then lets go
    for (const jerk of [0.12, 0.2]) {
      const was = this.gone;
      this._thump(0.35);
      await this._over(0.24, (t) => (this.gone = was + jerk * smooth(t)));
    }
    const was = this.gone;
    await this._over(o.sec ?? 1.3, (t) => {
      this.gone = was + t * t * 16;
      this.petals = Math.min(this.petals, 1 - clamp((this.gone - 0.4) / 1.4) * 0.97); // scraped shut by its own hole
      this.lit = 1 - t;
      this.head.rotation.y = t * 1.4;
    });
    this.head.visible = false;
    this.head.rotation.y = 0;
    this._lampOut();
    this.state = 'hole';
    this._solid('hole');
  }
  /** Blast shutter: down like a guillotine. */
  async seal() {
    if (!this.shutter) return;
    this.shutter.force(false);
    await this._over(0.3);
    this._sound('breach_shutter', { vol: 1 });
    this._thump(0.6, 50);
    this.G.fx?.sparks?.(at(this.spec, -2.1, 0.1, 0.4), new THREE.Vector3(0, 1, 0), 10, 0xffc070);
    this.G.fx?.sparks?.(at(this.spec, 2.1, 0.1, 0.4), new THREE.Vector3(0, 1, 0), 10, 0xffc070);
    this.state = 'sealed';
    this._solid('sealed');
    await this._over(0.4);
  }

  _pose() {
    const o = this._o;
    this.head.position.z = HIDDEN + (OUT - HIDDEN) * this.push - this.gone;
    this.body.rotation.y = this.spin;
    for (let i = 0; i < PETALS; i++) {
      // whichever has stopped at the bottom is a ramp, its neighbours clear the floor, the rest fold right back
      const a = (i / PETALS) * TAU + this.spin;
      const from = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const open = this.petals * (from < 0.52 ? 1.03 : from < 1.6 ? 1.72 : from > 2.7 ? 1.86 : 2.02);
      o.matrix.makeRotationY(a);
      M.makeTranslation(0, 0, DRUM - 0.06);
      o.matrix.multiply(M);
      M.makeRotationX(open);
      o.matrix.multiply(M);
      M.makeTranslation(0, 0, -(DRUM - 0.06));
      o.matrix.multiply(M);
      this.leaves.setMatrixAt(i, o.matrix);
    }
    this.leaves.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    if (dt > 0)
      for (const j of [...this.jobs]) {
        j.t += dt;
        const t = clamp(j.t / Math.max(1e-3, j.sec));
        j.fn(t, dt);
        if (t >= 1) {
          this.jobs.splice(this.jobs.indexOf(j), 1);
          j.ok();
        }
      }
    if (this.state === 'whole') return;
    if (this.turning > 0.01) this.spin += dt * this.turning * 5;
    else if (this.spin) {
      // come to rest with a petal pointing straight down
      const step = TAU / PETALS;
      const rest = Math.round(this.spin / step) * step;
      this.spin += (rest - this.spin) * Math.min(1, dt * 8);
    }
    if (this.head.visible) this._pose();
    this.L.light(this.u, this.mid.x, this.mid.y, this.mid.z);
    const s = this.iu.uSH.value;
    for (let i = 0; i < 4; i++) {
      s[i].copy(this.u.uSH.value[i]).multiplyScalar(0.16);
      this.pu.uSH.value[i].copy(this.u.uSH.value[i]);
    }
    this.pu.uGlow.value = Math.max(0, this.cut.w - 0.06);
    s[0].x += 0.05 * this.lit;
    s[0].y += 0.42 * this.lit;
    s[0].z += 0.36 * this.lit;
    this.iu.uGlow.value = 0.05 + this.lit;
    const rim = Math.max(this.lit * 0.12, this.push * (1 - this.lit) * 0.3); // teal catches the felt as it noses in
    this.u.uRim.value.setRGB(rim * 0.06, rim, rim * 0.8);
    if (this.lit > 0.02 && this.state !== 'hole') {
      const p = this.lampAt;
      if (!this.lamp || this.lamp.life <= 0) this.lamp = this.L.flash(p.x, p.y, p.z, 0x55ffe0, 0, 11 * this.spec.k, 0.5);
      this.lamp.power = 9 * this.lit;
      this.lamp.life = this.lamp.max = 0.5;
    }
  }
  dispose() {
    this.drill?.stop?.(0);
    this.hole.w = 0;
    this.cut.set(0, 0, 0, 0);
    for (const m of [this.body, this.inside, this.slab]) m.material.dispose();
    this.leaves.dispose();
  }
}
const M = new THREE.Matrix4();

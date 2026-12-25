// The hall is ninety six metres long and mostly small brass things. Nobody can see a beading at fifty metres, so nobody draws one.
//
// Each mesh of the hall keeps its triangles in twelve slabs across it, and each slab three lists: everything; points within 5 cm
// of one another joined; and within 12 cm. Which list a slab uses depends on how many slabs away you are, and slabs you are not
// looking at are left off either end. Only lists of numbers change hands: every point, light and colour stays where it was baked,
// and nothing moves by more than about a pixel.
import * as THREE from 'three';

const SLAB = 8;
const N = 13; // the last one is the window and what stands in it
const CELLS = [0, 0.05, 0.12];
const LEAST = 1500; // triangles: below that it is not worth the trouble
const SKIP = new Set(['decal', 'glow', 'glass']);
/** Which list for a slab so many slabs off. */
const list = (d) => (d <= 2 ? 0 : d <= 4 ? 1 : 2);

const slabOf = (z) => Math.max(0, Math.min(N - 1, Math.floor(-z / SLAB)));

export class FarEnd {
  /** cell: the hall. window: a Box3 round the glass; the outside is only drawn while some of it is in view. */
  constructor(L, cell, window) {
    this.L = L;
    this.cell = cell;
    this.window = window;
    this.at = -1;
    this.todo = [];
    this.f = new THREE.Frustum();
    this.m = new THREE.Matrix4();
    this.boxes = Array.from({ length: N }, (_, i) =>
      new THREE.Box3(new THREE.Vector3(-14, -1, -(i + 1) * SLAB - 0.6), new THREE.Vector3(14, 16, -i * SLAB + 0.6))); // prettier-ignore
    this.boxes[0].max.z = 6;
    this.boxes[N - 1].min.z = -112;
    this.parts = cell.group.children
      .filter((q) => q.isMesh && q.geometry.index && !SKIP.has(q.userData.mat) && q.geometry.index.count >= LEAST * 3)
      .map((mesh) => new Part(mesh));
    L.add(this);
    this.update();
  }
  update() {
    if (!this.cell.visible) return;
    const cam = this.L.G.engine.camera;
    cam.updateMatrixWorld();
    this.f.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const z = -cam.position.z / SLAB;
    // half a metre past the line before it counts as crossed, or standing on one would keep everybody busy
    if (this.at < 0 || z < this.at - 0.07 || z > this.at + 1.07) {
      const s = slabOf(cam.position.z);
      const jump = this.at < 0 || Math.abs(s - this.at) > 1;
      this.at = s;
      this.todo = this.parts.slice();
      if (jump) for (const p of this.todo.splice(0)) p.fit(s);
    }
    if (this.todo.length) this.todo.pop().fit(this.at);
    if (this.todo.length) this.todo.pop().fit(this.at);
    let a = N;
    let b = -1;
    for (let i = 0; i < N; i++)
      if (this.f.intersectsBox(this.boxes[i])) {
        a = Math.min(a, i);
        b = Math.max(b, i);
      }
    for (const p of this.parts) p.show(a, b);
    if (this.window) this.cell.sky = this.f.intersectsBox(this.window);
  }
}

/** One mesh of the hall. */
class Part {
  constructor(mesh) {
    this.mesh = mesh;
    const g = mesh.geometry;
    const idx = g.index.array;
    const P = g.attributes.position.array;
    const lists = CELLS.map((c) => (c ? joined(g, idx, c) : idx));
    this.sets = lists.map((l) => bySlab(l, P));
    this.off = new Uint32Array(N + 1);
    this.index = new THREE.BufferAttribute(new idx.constructor(idx.length), 1);
    this.index.setUsage(THREE.DynamicDrawUsage);
    g.setIndex(this.index);
  }
  /** Lay out the lists for somebody standing in slab s, one slab after another. */
  fit(s) {
    const out = this.index.array;
    let n = 0;
    for (let i = 0; i < N; i++) {
      this.off[i] = n;
      const q = this.sets[list(Math.abs(i - s))][i];
      out.set(q, n);
      n += q.length;
    }
    this.off[N] = n;
    this.index.clearUpdateRanges();
    this.index.addUpdateRange(0, n);
    this.index.needsUpdate = true;
  }
  show(a, b) {
    if (b < a) return this.mesh.geometry.setDrawRange(0, 0);
    this.mesh.geometry.setDrawRange(this.off[a], this.off[b + 1] - this.off[a]);
    return null;
  }
}

/** Triangles sorted into slabs by where their middle is. Everything in the hall is cut into pieces shorter than a slab. */
function bySlab(idx, P) {
  const count = new Uint32Array(N);
  const where = new Uint8Array(idx.length / 3);
  for (let i = 0, t = 0; i < idx.length; i += 3, t++) {
    const z = (P[idx[i] * 3 + 2] + P[idx[i + 1] * 3 + 2] + P[idx[i + 2] * 3 + 2]) / 3;
    count[(where[t] = slabOf(z))]++;
  }
  const out = Array.from(count, (n) => new idx.constructor(n * 3));
  const at = new Uint32Array(N);
  for (let i = 0, t = 0; i < idx.length; i += 3, t++) {
    const s = where[t];
    out[s][at[s]++] = idx[i];
    out[s][at[s]++] = idx[i + 1];
    out[s][at[s]++] = idx[i + 2];
  }
  return out;
}

/** The same triangles after points that are near one another, and face the same way, have been made one point. */
function joined(g, idx, cell) {
  const P = g.attributes.position.array;
  const nr = g.attributes.normal;
  const n = P.length / 3;
  const to = new Uint32Array(n);
  const rep = new Map();
  for (let i = 0; i < n; i++) {
    const x = Math.round(P[i * 3] / cell) + 1024;
    const y = Math.round(P[i * 3 + 1] / cell) + 1024;
    const z = Math.round(P[i * 3 + 2] / cell) + 4096;
    const face = (Math.round(nr.getX(i) * 1.4) + 1) * 9 + (Math.round(nr.getY(i) * 1.4) + 1) * 3 + Math.round(nr.getZ(i) * 1.4) + 1;
    const k = ((x * 4096 + y) * 8192 + z) * 32 + face;
    const r = rep.get(k);
    if (r === undefined) rep.set(k, (to[i] = i));
    else to[i] = r;
  }
  const out = new idx.constructor(idx.length);
  let m = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = to[idx[i]];
    const b = to[idx[i + 1]];
    const c = to[idx[i + 2]];
    if (a === b || b === c || a === c) continue;
    out[m++] = a;
    out[m++] = b;
    out[m++] = c;
  }
  return out.slice(0, m);
}

// The hall is ninety six metres long and mostly small brass things. Nobody can see a beading at fifty metres, so nobody draws one.
//
// Each mesh of the hall keeps its triangles in twelve slabs across it, and each slab four lists: everything; points within 5 cm
// of one another joined; within 12 cm; and within 22 cm. Which list a slab uses depends on how many slabs away you are, and slabs you are not
// looking at are left off either end. Only lists of numbers change hands: every point, light and colour stays where it was baked,
// and nothing moves by more than about a pixel.
import * as THREE from 'three';

const SLAB = 8;
const N = 13; // the last one is the window and what stands in it
const CELLS = [0, 0.05, 0.12, 0.22];
const LEAST = 1500; // triangles: below that it is not worth the trouble
const SKIP = new Set(['decal', 'glow', 'glass']);
const SMALL = new Set(['houses', 'couplers', 'tramline', 'hammer', 'bracket']); // outside the window, by name
let sooner = 0; // on the smallest pictures a pixel is that much larger, and every list has its turn one slab nearer
/** Which list for a slab so many slabs off. */
const list = (d) => (d + sooner <= 2 ? 0 : d + sooner <= 4 ? 1 : d + sooner <= 6 ? 2 : 3);

const slabOf = (z) => Math.max(0, Math.min(N - 1, Math.floor(-z / SLAB)));

export class FarEnd {
  /** cell: the hall. window: a Box3 round the glass; the outside is only drawn while some of it is in view. */
  constructor(L, cell, window) {
    this.L = L;
    this.cell = cell;
    this.window = window;
    this.at = -1;
    sooner = L.G.engine.tier.name === 'low' ? 1 : 0;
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
    this.small = [];
    const out = L.backdrop && (L.backdrop.root || L.backdrop.group || L.backdrop.scene);
    out?.traverse((q) => SMALL.has(q.name) && this.small.push(q));
  }
  /** Start, or start again: the building outlasts the script, and its lists must only be made from the whole of it once. */
  join() {
    this.at = -1;
    this.L.add(this);
    this.update();
    return this;
  }
  update() {
    // also while a door is shut between here and there: it is drawn in the very frame the door opens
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
    this.cell.sky = this.f.intersectsBox(this.window);
    this._outside(cam.position.z);
  }
  /** The houses across the Gap, and the couplers: not a pixel each from the lifts. */
  _outside(z) {
    const on = z < -40;
    if (on === this.fine) return;
    this.fine = on;
    for (const m of this.small) m.visible = on;
  }
}

/** One mesh of the hall. */
class Part {
  constructor(mesh) {
    this.mesh = mesh;
    const g = mesh.geometry;
    const idx = g.index.array;
    const P = g.attributes.position.array;
    const where = slabs(idx, P);
    this.sets = CELLS.map((c) => bySlab(idx, where, c ? joined(g, c) : null));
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

/** Which slab each triangle belongs to: the one its middle is in. Everything in the hall is cut into pieces shorter than a slab. */
function slabs(idx, P) {
  const where = new Uint8Array(idx.length / 3);
  for (let i = 0, t = 0; i < idx.length; i += 3, t++) where[t] = slabOf((P[idx[i] * 3 + 2] + P[idx[i + 1] * 3 + 2] + P[idx[i + 2] * 3 + 2]) / 3);
  return where;
}
/**
 * The triangles of each slab, with points exchanged for the ones they have been joined to (to: point -> point, or null), and without
 * those that have nothing left in them. A triangle stays in the slab it began in, so the lists always fit where the whole one did.
 */
function bySlab(idx, where, to) {
  const count = new Uint32Array(N);
  const out = [];
  const put = (write) => {
    for (let i = 0, t = 0; i < idx.length; i += 3, t++) {
      const a = to ? to[idx[i]] : idx[i];
      const b = to ? to[idx[i + 1]] : idx[i + 1];
      const c = to ? to[idx[i + 2]] : idx[i + 2];
      if (to && (a === b || b === c || a === c)) continue;
      const s = where[t];
      if (write) {
        const k = count[s];
        out[s][k] = a;
        out[s][k + 1] = b;
        out[s][k + 2] = c;
      }
      count[s] += 3;
    }
  };
  put(false);
  for (let s = 0; s < N; s++) out.push(new idx.constructor(count[s]));
  count.fill(0);
  put(true);
  return out;
}

/** Points near one another that face the same way become one point: for each point, the one that stands for it. */
function joined(g, cell) {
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
  return to;
}

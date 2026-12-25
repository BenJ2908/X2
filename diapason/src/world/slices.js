// A cell is one piece of geometry per material, however long it is, so the half of a hall that is behind you is drawn too, and so is
// every rivet at the far end. slice() sorts a cell's triangles along one axis; after that only the stretch the camera can see goes to
// the card, and things too small to see from where you are stay at home. thin() does the second half for something that moves.
// Same vertices, at most two more draw calls for a material that has a lot of small things in it, and nothing to keep up to date.
import * as THREE from 'three';

const _f = new THREE.Frustum();
const _m = new THREE.Matrix4();
const _b = new THREE.Box3();
const _c = new THREE.Vector3();

/** [largest edge in metres, metres from which it is left out] */
const LEVELS = [
  [0.06, 22],
  [0.2, 46],
];
const PAD = 3; // triangles may stick out this far from the bin that their middle is in; longer ones are always drawn
const FEW = 900; // not worth a draw call of their own

/** Largest edge, middle and half length along axis k of triangle i. */
function measure(P, I, i, k, out) {
  const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
  const e = (u, v) => (P[u] - P[v]) ** 2 + (P[u + 1] - P[v + 1]) ** 2 + (P[u + 2] - P[v + 2]) ** 2;
  out.edge = Math.sqrt(Math.max(e(a, b), e(b, c), e(c, a)));
  const lo = Math.min(P[a + k], P[b + k], P[c + k]);
  const hi = Math.max(P[a + k], P[b + k], P[c + k]);
  out.mid = (lo + hi) / 2;
  out.half = (hi - lo) / 2;
  return out;
}

/** What stretch of the box this camera sees, as bin numbers. Worked out once for each picture. */
class Eye {
  constructor(box, k, bin) {
    Object.assign(this, { box, k, bin, n: Math.ceil((box[k + 3] - box[k]) / bin), key: '' });
  }
  look(renderer, camera) {
    const key = `${renderer.info.render.frame} ${camera.uuid}`;
    if (key === this.key) return;
    this.key = key;
    const { box, k, bin, n } = this;
    _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    _b.min.fromArray(box, 0);
    _b.max.fromArray(box, 3);
    this.lo = n;
    this.hi = -1;
    for (let i = 0; i < n; i++) {
      _b.min.setComponent(k, box[k] + i * bin - PAD);
      _b.max.setComponent(k, box[k] + (i + 1) * bin + PAD);
      if (!_f.intersectsBox(_b)) continue;
      this.lo = Math.min(this.lo, i);
      this.hi = i;
    }
    this.at = (_c.setFromMatrixPosition(camera.matrixWorld).getComponent(k) - box[k]) / bin;
  }
}

/** One mesh whose triangles are in order of bin, drawing bins lo to hi. */
function ranged(mesh, eye, starts, far) {
  const g = mesh.geometry;
  const usual = mesh.onBeforeRender;
  mesh.onBeforeRender = function (renderer, scene, camera, ...rest) {
    usual?.call(this, renderer, scene, camera, ...rest);
    eye.look(renderer, camera);
    const r = far / eye.bin;
    const lo = Math.max(eye.lo, Math.floor(eye.at - r));
    const hi = Math.min(eye.hi, Math.ceil(eye.at + r));
    if (hi < lo) g.setDrawRange(0, 0);
    else g.setDrawRange(starts[lo], starts[hi + 1] - starts[lo]);
  };
}

/**
 * Sort the geometry of a finished level's cell along its longest side (or o.axis: 'x' | 'z'), so that it is drawn a stretch at a time.
 * Call it from setup(): it does its work the first time only. o: { axis, bin (metres, 2.5), levels: [[edge, far], ...] }
 */
export function slice(L, name, o = {}) {
  const cell = L.cells.get(name);
  if (!cell?.box || cell.sliced) return;
  cell.sliced = true;
  const box = cell.box.map((v, i) => v + (i < 3 ? -2 : 2)); // walls are outside the box
  const k = o.axis ? 'xyz'.indexOf(o.axis) : box[3] - box[0] > box[5] - box[2] ? 0 : 2;
  const eye = new Eye(box, k, o.bin || 2.5);
  const levels = o.levels || LEVELS;
  for (const mesh of cell.group.children.filter((m) => m.isMesh && m.geometry.index)) sortMesh(L, cell, mesh, eye, levels);
}

function sortMesh(L, cell, mesh, eye, levels) {
  const g = mesh.geometry;
  const P = g.attributes.position.array;
  const I = g.index.array;
  const q = {};
  // piles: one for each level of smallness, then the ordinary ones, then those too long to belong anywhere
  const piles = Array.from({ length: levels.length + 2 }, () => []);
  for (let i = 0; i < I.length; i += 3) {
    measure(P, I, i, eye.k, q);
    const small = mesh.userData.mat === 'glow' ? -1 : levels.findIndex(([e]) => q.edge < e); // lamps are seen from anywhere
    const pile = q.half > PAD ? levels.length + 1 : small < 0 ? levels.length : small;
    piles[pile].push([Math.max(0, Math.min(eye.n - 1, Math.floor((q.mid - eye.box[eye.k]) / eye.bin))), i]);
  }
  const plain = piles[levels.length];
  for (let l = 0; l < levels.length; l++) if (piles[l].length < FEW) plain.push(...piles[l].splice(0));
  const make = (pile) => {
    const own = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(g.attributes)) own.setAttribute(n, a);
    const index = new I.constructor(pile.length * 3);
    const starts = new Array(eye.n + 1).fill(0);
    pile.sort((a, b) => a[0] - b[0]);
    pile.forEach(([bin, i], j) => {
      index.set(I.subarray(i, i + 3), j * 3);
      starts[bin + 1] = (j + 1) * 3;
    });
    for (let i = 1; i <= eye.n; i++) starts[i] = Math.max(starts[i], starts[i - 1]);
    own.setIndex(new THREE.BufferAttribute(index, 1));
    own.boundingBox = g.boundingBox;
    if (!g.boundingSphere) g.computeBoundingSphere();
    own.boundingSphere = g.boundingSphere;
    return [own, starts];
  };
  const add = (pile, far) => {
    if (!pile.length) return;
    const [own, starts] = make(pile);
    const m = new THREE.Mesh(own, mesh.material);
    Object.assign(m, { name: mesh.name, matrixAutoUpdate: false, renderOrder: mesh.renderOrder, castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow }); // prettier-ignore
    Object.assign(m.userData, mesh.userData);
    m.onBeforeRender = mesh.onBeforeRender;
    if (far) ranged(m, eye, starts, far);
    cell.group.add(m);
    L.meshes.push(m);
  };
  add(plain, 1e6);
  levels.forEach(([, far], l) => add(piles[l], far));
  add(piles[levels.length + 1], 0);
  cell.group.remove(mesh);
  mesh.geometry.dispose(); // it has been drawn once, for the reflections: without this the card would keep all of it for good
  const i = L.meshes.indexOf(mesh);
  if (i >= 0) L.meshes.splice(i, 1);
}

/**
 * The same thrift for one moving mesh, or everything under a group: beyond `far` metres, triangles with no edge longer than `edge` are
 * not drawn. Safe for geometry that several meshes share, if all of them are thinned. o: { edge (0.12), far (24) }
 */
export function thin(root, o = {}) {
  const { edge = 0.12, far = 24 } = o;
  root.traverse((m) => {
    if (!m.isMesh || !m.geometry.index || m.userData.thin) return;
    m.userData.thin = true;
    const g = m.geometry;
    if (!g.userData.coarse) {
      const I = g.index.array;
      const P = g.attributes.position.array;
      const [big, small, q] = [[], [], {}];
      for (let i = 0; i < I.length; i += 3) (measure(P, I, i, 2, q).edge < edge ? small : big).push(I[i], I[i + 1], I[i + 2]);
      I.set(big);
      I.set(small, big.length);
      g.index.needsUpdate = true;
      g.userData.coarse = big.length;
      if (!g.boundingSphere) g.computeBoundingSphere();
    }
    const [before, after] = [m.onBeforeRender, m.onAfterRender];
    m.onBeforeRender = function (renderer, scene, camera, ...rest) {
      before?.call(this, renderer, scene, camera, ...rest);
      const s = this.isInstancedMesh && this.boundingSphere ? this.boundingSphere : g.boundingSphere;
      const d = _c.copy(s.center).applyMatrix4(this.matrixWorld).distanceTo(_b.min.setFromMatrixPosition(camera.matrixWorld)) - s.radius;
      if (d > far) g.setDrawRange(0, g.userData.coarse);
    };
    m.onAfterRender = function (...a) {
      after?.apply(this, a);
      g.setDrawRange(0, Infinity);
    };
  });
}

/**
 * Small parts of moving things (a knob, a dial, a label on a pipe) are not drawn at all from further off than `k` times their own
 * size: each of them costs a draw call of its own, however far away it is. Looks five times a second. roots: groups, or things with a
 * root. o: { k (70) }. Gone again when the level resets.
 */
export function specks(L, roots, o = {}) {
  const k = o.k || 70;
  const list = [];
  for (const r of roots)
    (r.root || r).traverse((m) => {
      if (!m.isMesh || m.isSkinnedMesh || !m.geometry.attributes.position?.count) return;
      if (m.isInstancedMesh) m.computeBoundingSphere();
      else if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      list.push(m);
    });
  const eye = L.G.engine.camera;
  let t = 0;
  return L.add({
    update(dt) {
      if ((t -= dt) > 0) return;
      t = 0.2;
      for (const m of list) {
        const s = (m.isInstancedMesh && m.boundingSphere) || m.geometry.boundingSphere;
        const d = _c.copy(s.center).applyMatrix4(m.matrixWorld).distanceTo(_b.min.setFromMatrixPosition(eye.matrixWorld));
        if (d > (s.radius * m.matrixWorld.getMaxScaleOnAxis() + 0.02) * k) m.layers.disable(0);
        else m.layers.enable(0);
      }
    },
  });
}

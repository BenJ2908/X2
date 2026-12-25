// A big room is one mesh for each material, so the half of it behind your back is drawn as well. This cuts those meshes into slices across
// the room that the camera can leave out one at a time. Nothing is copied but the lists of triangles. The slices are as wide as the room, so
// they are tested as boxes: a ball round one of them would reach half way down the hall.
import * as THREE from 'three';

/**
 * cuts: z values, from the far end of the room (large z) to the near. Meshes with fewer than `min` triangles stay whole.
 * view: a Box3 round the window; what is outside is only drawn while some of that can be seen.
 */
export function slice(L, cell, cuts, { min = 900, view = null } = {}) {
  const group = L.cells.get(cell)?.group;
  if (!group || group.userData.sliced) return;
  const parts = (group.userData.sliced = []);
  const cull = L.cull.bind(L);
  const panes = view ? strips(view, 4) : null;
  const seen = (box) => L._f.intersectsBox(box);
  L.cull = (camera) => {
    cull(camera);
    if (group.visible) for (const m of parts) m.visible = L._f.intersectsBox(m.geometry.boundingBox);
    if (panes && L.backdrop) L.backdrop.visible = L.backdrop.visible && panes.some(seen);
    if (L.small) leaveOut(L.small, camera);
  };
  for (const mesh of [...group.children]) {
    const g = mesh.geometry;
    const pos = g?.attributes?.position?.array;
    const ix = g?.index?.array;
    const n = pos ? (ix ? ix.length : pos.length / 3) / 3 : 0;
    if (n < min) continue;
    const lists = Array.from({ length: cuts.length + 1 }, () => []);
    for (let t = 0; t < n; t++) {
      const v = [0, 1, 2].map((k) => (ix ? ix[t * 3 + k] : t * 3 + k));
      const z = (pos[v[0] * 3 + 2] + pos[v[1] * 3 + 2] + pos[v[2] * 3 + 2]) / 3;
      const at = cuts.findIndex((c) => z > c);
      lists[at < 0 ? cuts.length : at].push(...v);
    }
    group.remove(mesh);
    mesh.geometry.dispose(); // it has been drawn once, for the reflections: without this the card would keep all of it for good
    L.meshes.splice(L.meshes.indexOf(mesh), 1);
    for (const list of lists) if (list.length) parts.push(add(L, group, mesh, list));
  }
}

/** The window, a strip at a time: a box as wide as that is never quite outside anything that is tested one side after another. */
function strips(box, n) {
  const w = (box.max.x - box.min.x) / n;
  return Array.from({ length: n }, (_, i) => {
    const b = box.clone();
    b.min.x = box.min.x + w * i;
    b.max.x = b.min.x + w;
    return b;
  });
}

/**
 * Small things on a desk, each of them a mesh of its own: from across the room they are a dozen pixels, and are left out.
 * It is done with layers, because the desk uses `visible` itself, and needs a room that has been through slice().
 */
export function upClose(L, root) {
  const small = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere.radius < 0.25) small.push(o);
  });
  L.small = { at: root.getWorldPosition(new THREE.Vector3()), list: small };
}
function leaveOut({ at, list }, camera) {
  const d = camera.position.distanceTo(at);
  for (const o of list) o.layers.set(d > o.geometry.boundingSphere.radius * 110 ? 31 : 0);
}

function add(L, group, mesh, list) {
  const g = new THREE.BufferGeometry();
  const { attributes } = mesh.geometry;
  for (const k of Object.keys(attributes)) g.setAttribute(k, attributes[k]);
  const Kind = attributes.position.count > 65535 ? Uint32Array : Uint16Array;
  g.setIndex(new THREE.BufferAttribute(new Kind(list), 1));
  const box = new THREE.Box3();
  const p = new THREE.Vector3();
  for (const i of list) box.expandByPoint(p.fromBufferAttribute(attributes.position, i));
  g.boundingBox = box;
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  const m = new THREE.Mesh(g, mesh.material);
  m.name = mesh.name;
  m.matrixAutoUpdate = false;
  m.renderOrder = mesh.renderOrder;
  m.castShadow = mesh.castShadow;
  m.receiveShadow = mesh.receiveShadow;
  m.frustumCulled = false; // see L.cull above
  Object.assign(m.userData, mesh.userData);
  group.add(m);
  L.meshes.push(m);
  return m;
}

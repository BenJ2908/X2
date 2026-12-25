// What hangs from the hook. makeLoad(G, L, what) gives
//   { root, half: [along, across], bottom, grab, reach, u, pieces(scene), mend(k), dispose() }
// with its long side along x and its origin in the middle; bottom: how far down it goes, grab: how high the clamps take hold,
// reach: how far apart they are.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { makeShip } from '../../gfx/ships.js';
import { Sheet, namePlate } from '../valves/print.js';

const Q = Math.PI / 2;

export function makeLoad(G, L, what = 'cutter') {
  if (what === 'cutter') return cutter(G);
  if (what === 'crate') return crate(G);
  if (typeof what === 'function') return built(G, what);
  return thing(G, what);
}

/** Nine tonnes, two seats, eleven payments outstanding. */
function cutter(G) {
  const s = makeShip(G, 'cutter', { crew: false, fine: false });
  const root = new THREE.Group();
  s.root.rotation.y = -Q; // nose along +x
  root.add(s.root);
  const home = {};
  for (const n of ['engineL', 'engineR']) home[n] = { p: s.parts[n].position.clone(), q: s.parts[n].quaternion.clone(), m: s.parts[n] };
  return {
    kind: 'cutter',
    root,
    u: s.u,
    half: [5, 2.9],
    bottom: 1.74,
    grab: 0.98,
    reach: 3.7,
    /** Both engines come off, which is what engines are for. */
    pieces(to) {
      return Object.keys(home)
        .filter((n) => s.parts[n])
        .map((n) => ({ m: s.shed(n, to), r: 0.62 }));
    },
    /** On its way up again they are brought back to where they were, more or less. k 0..1 */
    mend(k, bent) {
      let i = 0;
      for (const n in home) {
        const h = home[n];
        if (h.m.parent !== s.root) {
          s.root.attach(h.m);
          s.parts[n] = h.m;
          h.from = { p: h.m.position.clone(), q: h.m.quaternion.clone() };
        }
        if (!h.from) continue;
        const e = i++ ? 1 : -1;
        h.m.position.lerpVectors(h.from.p, _v.set(h.p.x, h.p.y - 0.1 * bent, h.p.z + 0.12 * e * bent), k);
        h.m.quaternion.copy(h.from.q).slerp(_q.setFromEuler(_e.set(0.13 * e * bent, 0.1 * bent, -0.12 * bent)), k);
        if (k >= 1) h.from = null;
      }
    },
    dispose: () => s.dispose(),
  };
}
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

/** The other thing people send by crane. */
function crate(G) {
  const mats = G.engine.mats;
  const b = new ModelBuilder();
  const [w, h, d] = [3.4, 2.5, 2.2];
  b.box('walnut', { at: [0, -h / 2, 0], size: [w - 0.1, h - 0.06, d - 0.1], tint: 0x9a7a52, bevel: 0.01 });
  for (const z of [-1, 1])
    for (let i = 0; i < 5; i++)
      b.box('walnut', {
        at: [0, -h / 2 + 0.03 + i * (h / 5), (z * d) / 2 - z * 0.03],
        size: [w - 0.16, h / 5 - 0.03, 0.05],
        tint: i % 2 ? 0xb08c5e : 0xa27f54,
        bevel: 0.008,
      });
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.box('walnut', { at: [x * (w / 2 - 0.09), -h / 2, z * (d / 2 - 0.02)], size: [0.18, h, 0.12], tint: 0x8a6a44, bevel: 0.015 });
  for (const y of [-h / 2, h / 2 - 0.16])
    for (const z of [-1, 1]) b.box('walnut', { at: [0, y, z * (d / 2 - 0.01)], size: [w, 0.16, 0.12], tint: 0x8a6a44, bevel: 0.015 });
  for (const x of [-1.2, 1.2]) b.box('iron', { at: [x, -h / 2 - 0.01, 0], size: [0.08, h + 0.05, d + 0.08], tint: 'ink', bevel: 0.01 });
  const u = mats.actorUniforms();
  const mat = mats.actor(u, { weave: false });
  const root = new THREE.Group();
  root.add(new THREE.Mesh(b.geometry(), mat));
  const S = new Sheet(256);
  S.add('name', 256, 120, namePlate('ONE PIANO\nTHIS WAY UP'));
  const p = new ModelBuilder();
  for (const s of [-1, 1])
    p.at({ z: s * (d / 2 + 0.006), y: 0.1, ry: s > 0 ? 0 : Math.PI }, () =>
      p.quad('enamel', {
        p: [
          [-0.8, -0.38, 0],
          [0.8, -0.38, 0],
          [0.8, 0.38, 0],
          [-0.8, 0.38, 0],
        ],
        uv01: S.uv('name'),
        nu: 1,
        nv: 1,
        tint: 'white',
      }),
    );
  const paint = mats.actor(u, { weave: false });
  paint.map = S.texture();
  root.add(new THREE.Mesh(p.geometry(), paint));
  return own(root, u, { kind: 'crate', half: [w / 2, d / 2], bottom: h / 2, grab: h / 2 + 0.02, reach: 2.4 }, [mat, paint]);
}

/** Something of the level's own, from a function that is handed a ModelBuilder. Long side along x, origin in the middle. */
function built(G, build) {
  const mats = G.engine.mats;
  const b = new ModelBuilder();
  build(b);
  const u = mats.actorUniforms();
  const mat = mats.actor(u, { weave: false });
  const root = new THREE.Group();
  root.add(new THREE.Mesh(b.geometry(), mat));
  return own(root, u, measure(root), [mat]);
}
/** Or an object somebody has made already. Its materials light it; it is theirs to dispose of. */
function thing(G, obj) {
  const root = new THREE.Group();
  root.add(obj);
  return {
    root,
    u: obj.userData.u || G.engine.mats.actorUniforms(),
    ...measure(root),
    pieces: () => [],
    mend() {},
    dispose: () => root.removeFromParent(),
  };
}
function measure(root) {
  const s = new THREE.Box3().setFromObject(root);
  const w = Math.min(-s.min.x, s.max.x);
  return {
    kind: 'thing',
    half: [(s.max.x - s.min.x) / 2, (s.max.z - s.min.z) / 2],
    bottom: -s.min.y,
    grab: s.max.y,
    reach: Math.max(0.6, w * 1.3),
  };
}
function own(root, u, o, mats) {
  return {
    root,
    u,
    ...o,
    pieces: () => [],
    mend() {},
    dispose() {
      root.traverse((m) => m.isMesh && m.geometry.dispose());
      root.removeFromParent();
      for (const m of mats) {
        m.map?.dispose();
        m.dispose();
      }
    },
  };
}

/** What it looks like from straight above, soft at the edges: white on black, `size` metres across. */
export function silhouette(root, size, px = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000';
  g.fillRect(0, 0, px, px);
  g.fillStyle = '#fff';
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const m4 = new THREE.Matrix4();
  const v = new THREE.Vector3();
  root.traverse((m) => {
    if (!m.isMesh || !m.visible) return;
    m4.multiplyMatrices(inv, m.matrixWorld);
    const p = m.geometry.attributes.position;
    const idx = m.geometry.index;
    const n = idx ? idx.count : p.count;
    const xy = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m4);
      xy[i * 2] = (v.x / size + 0.5) * px;
      xy[i * 2 + 1] = (v.z / size + 0.5) * px;
    }
    g.beginPath();
    for (let i = 0; i < n; i += 3) {
      const [a, b, d] = idx ? [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)] : [i, i + 1, i + 2];
      // all wound the same way, or the ones that overlap cut holes in each other
      const flip = (xy[b * 2] - xy[a * 2]) * (xy[d * 2 + 1] - xy[a * 2 + 1]) - (xy[d * 2] - xy[a * 2]) * (xy[b * 2 + 1] - xy[a * 2 + 1]) < 0;
      const [q, r] = flip ? [d, b] : [b, d];
      g.moveTo(xy[a * 2], xy[a * 2 + 1]);
      g.lineTo(xy[q * 2], xy[q * 2 + 1]);
      g.lineTo(xy[r * 2], xy[r * 2 + 1]);
    }
    g.fill();
  });
  const img = g.getImageData(0, 0, px, px).data;
  const out = new Uint8Array(px * px * 4);
  for (let i = 0; i < px * px; i++) out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = out[i * 4 + 3] = img[i * 4];
  const t = new THREE.DataTexture(out, px, px);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

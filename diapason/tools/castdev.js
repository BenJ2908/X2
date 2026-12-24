import * as THREE from 'three';
import { Sculpt, paintOver } from '../src/actors/looks/shape.js';
import { makeRig } from '../src/actors/body/rig.js';
import { buildHead, face, skinPaints } from '../src/actors/looks/head.js';
import * as P from '../src/actors/looks/parts.js';

export function dev(G, L) {
  const mats = G.engine.mats;
  const t0 = performance.now();
  const g = face({});
  const rig = makeRig({ face: { eyeX: g.eye.x, eyeY: g.eye.y, eyeZ: g.eye.z, browY: g.brow.y } });
  const K = new Sculpt({ detail: G.engine.tier.detail });
  const W = P.weights(rig);
  const n = () => K.bucket('model').ni / 3;
  const log = [];
  const part = (name, fn) => {
    const a = n();
    const r = fn();
    log.push(name + ' ' + (n() - a));
    return r;
  };
  part('head', () => buildHead(K, rig, g, {}));
  const T = part('trunk', () => P.trunk(K, rig, W, { tint: '@coat', ease: 0.012, seams: [0, 1.5, -1.5], from: 'waist' }));
  part('pelvis', () => P.trunk(K, rig, W, { tint: '@trousers', ease: 0.006, to: 'waist' }));
  part('sleeves', () => P.sleeves(K, rig, W, { tint: '@coat', ease: 0.012, cuff: { tint: '@coat', h: 0.05 } }));
  part('hands', () => P.hands(K, rig, W, {}));
  part('legs', () => P.legs(K, rig, W, { tint: '@trousers', ease: 0.012, bag: 1 }));
  part('boots', () => P.boots(K, rig, W, { tint: '@boots', shaft: 0.12 }));
  part('skirt', () => P.skirt(K, rig, W, { tint: '@coat', lining: '@lining', top: rig.J.spine[1] + 0.04, hem: 0.45, wTop: 0.158, fTop: 0.122, kTop: 0.118, wHem: 0.27, fHem: 0.22, kHem: 0.24, gap: 0.12 }));
  part('bits', () => {
    for (const t of [0.6, 1.4, 2.4]) P.button(K, W.trunk, T, 0.14, t, 0.011, 'brass', 'brass');
    P.belt(K, W.trunk, T, 0.3, 0.045, 'leather', 'walnut');
    P.patch(K, W.trunk, T, 0.7, 2.2, 0.08, 0.09, 0.008, 'cloth', '@coat');
    P.strap(K, W.trunk, T, [[-0.9, 0.2], [-0.3, 1.5], [0.3, 2.6], [0.8, 3.6]], 0.03, 'leather', 'walnut');
  });
  const m = K.finish();
  console.log('[lab] ms', (performance.now() - t0).toFixed(0), 'tris', m.tris, 'verts', m.verts, log.join(', '));
  const geo = paintOver(m, { ...skinPaints(0xd9a07c, 0x4a3020), '@coat': 0x8d3b2a, '@trousers': 0x4d4a44, '@boots': 0x2c2622, '@lining': 0xc9a96a });
  for (let i = 0; i < 4; i++) {
    const u = mats.actorUniforms();
    const mesh = new THREE.Mesh(geo, mats.actor(u, {}));
    mesh.position.set(-1.5 + i, 0, 0);
    mesh.rotation.y = Math.PI + i * 1.2;
    L.scene.add(mesh);
    L.light(u, mesh.position.x, 1.2, 0);
  }
}

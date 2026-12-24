// The smallest complete mode, and the check of src/modes/common.js: three knobs to press in order.
import * as THREE from 'three';
import { Cursor, View, promise } from '../src/modes/common.js';

export async function create(G, L) {
  const [done, finish] = promise();
  const group = new THREE.Group();
  const u = G.engine.mats.actorUniforms();
  const mat = G.engine.mats.actor(u, {});
  const geo = new THREE.SphereGeometry(0.05, 16, 12);
  const knobs = ['a', 'b', 'c'].map((id, i) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(-0.3 + i * 0.3, 1.5 + (i % 2) * 0.12, 4);
    group.add(m);
    return { id, at: m.position, r: 0.06, m };
  });
  L.scene.add(group);
  L.light(u, 0, 1.5, 4);
  const view = new View(G);
  const cur = new Cursor(G);
  cur.targets = knobs;
  let pressed = '';
  let leaving = false;
  view.to([0, 1.6, 5.2], [0, 1.5, 4], 45, 0.6);
  return {
    done,
    cur,
    knobs,
    lock: false,
    hideHands: true,
    async update(dt) {
      view.update(dt);
      cur.update(dt);
      if (leaving) return;
      if (cur.hit) {
        pressed += cur.hit.id;
        cur.hit.off = true;
        cur.hit.m.scale.setScalar(0.6);
      }
      if (pressed.length === 3) {
        leaving = true;
        await view.back(0.5);
        finish({ pressed, home: G.engine.camera.position.distanceTo(G.player.eye) });
      }
    },
    auto(dt) {
      this.t = (this.t || 0) + dt;
      const next = knobs.find((k) => !k.off);
      if (next && this.t > 1) cur.bot(next, this.t % 0.4 < 0.2);
    },
    dispose() {
      cur.dispose();
      L.scene.remove(group);
      geo.dispose();
      mat.dispose();
    },
  };
}

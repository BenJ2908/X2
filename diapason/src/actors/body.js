// STAND-IN. A visible body for an actor.
import * as THREE from 'three';
import { ModelBuilder } from '../gfx/builder.js';
export class Body {
  constructor(G, look, o = {}) {
    const mats = G.engine.mats;
    this.root = new THREE.Group();
    this.u = mats.actorUniforms();
    const b = new ModelBuilder();
    const t = { quiet: 'slate', verger: 'oxblood', crew: 'celadon' }[o.team] || 'celadon';
    b.cyl('cloth', { at: [0, 0, 0], r: 0.24, r2: 0.3, h: 1.45, tint: t, seg: 12 });
    b.sphere('enamel', { at: [0, 1.62, 0], r: 0.16, tint: 'cream' });
    b.box('iron', { at: [0.18, 1.15, -0.35], size: [0.08, 0.1, 0.6], tint: 'ink' });
    this.mesh = new THREE.Mesh(b.geometry(), mats.actor(this.u, {}));
    this.root.add(this.mesh);
  }
  update(dt, a) {
    if (a.down) this.mesh.rotation.x = Math.max(-1.5, this.mesh.rotation.x - dt * 4);
  }
  fall() {}
  flinch() {}
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

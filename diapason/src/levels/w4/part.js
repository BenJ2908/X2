// One loose thing of its own: a model, lit like everything else, that can lean with the hull (a Mover can only turn).
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';

export class Part {
  /** o: { at: [x, y, z], q: Quaternion, ry, light: [dx, dy, dz] where to take its light from } */
  constructor(L, build, o) {
    this.L = L;
    this.root = new THREE.Group();
    this.pos = this.root.position.fromArray(o.at);
    if (o.q) this.root.quaternion.copy(o.q);
    if (o.ry) this.root.rotateY(o.ry);
    const b = new ModelBuilder();
    build(b);
    const { mats } = L.G.engine;
    this.u = mats.actorUniforms();
    this.mesh = new THREE.Mesh(b.geometry(), mats.actor(this.u, {}));
    this.mesh.castShadow = true;
    this.root.add(this.mesh);
    this.from = o.light || [0, 0.8, 0];
    this.shine();
    L.add(this);
  }
  /** Take the light of the place it is in now. */
  shine() {
    this.L.light(this.u, this.pos.x + this.from[0], this.pos.y + this.from[1], this.pos.z + this.from[2]);
  }
  show(on = true) {
    this.root.visible = on;
  }
  update() {}
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

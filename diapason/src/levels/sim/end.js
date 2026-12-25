// KNOCKED OUT, for the purposes of the exercise: you lie on the floor of an empty hall and look at the lamps, and somebody comes round
// with a mop. Any button and it is over.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { clamp } from '../../core/util.js';
import { HALL } from './map.js';

const _o = new THREE.Vector3();
export class Floor {
  constructor(S, L) {
    this.S = S;
    this.L = L;
    this.G = L.G;
    const P = this.G.player.pos;
    this.at = new THREE.Vector3(clamp(P.x, -HALL.x + 3, HALL.x - 3), 0.24, clamp(P.z, -HALL.z + 4, HALL.z - 3));
    this.t = 0;
    this.sound = 0;
    const b = new ModelBuilder();
    b.tube('walnut', { r: 0.017, radial: 7, bend: 0.02, path: [[0, 0.1, 0], [0.02, 1.7, 0]] }); // prettier-ignore
    b.box('iron', { at: [0, 0.1, 0], size: [0.3, 0.05, 0.09], bevel: 0.012 });
    for (let i = 0; i < 22; i++) {
      const x = ((i % 11) - 5) * 0.029;
      const z = i < 11 ? -0.03 : 0.03;
      const s = Math.sin(i * 12.9) * 0.05;
      b.tube('cloth', { r: 0.013, radial: 5, bend: 0.05, tint: i % 3 ? 0xd8d0bb : 0xb9b09a, path: [[x, 0.12, z], [x * 1.35 + s * 0.4, 0, z * 2.2], [x * 1.7 + s, -0.17 - Math.abs(s), z * 3.4 + s]] }); // prettier-ignore
    }
    const { mats } = this.G.engine;
    this.u = mats.actorUniforms();
    this.root = new THREE.Mesh(b.geometry(), mats.actor(this.u, { side: THREE.DoubleSide }));
    this.root.frustumCulled = false;
    this.root.visible = false;
    L.add(this);
    this.G.cineCam = this;
  }
  /** Seconds since the light came back. */
  update(dt) {
    this.t += dt;
    const { camera } = this.G.engine;
    const still = this.G.settings.reduce;
    const nod = still ? 0 : Math.sin(this.t * 0.9) * 0.012;
    camera.position.copy(this.at);
    camera.rotation.set(1.16 + nod, 0, still ? 0 : 0.16 + nod, 'YXZ');
    this.G.engine.setFov?.(74);
    camera.updateMatrixWorld(true);
    // twice over the face, there and back
    const T = this.t - 2.1;
    const k = clamp(T / 1.15) - clamp((T - 1.75) / 1.05);
    this.root.visible = T > 0 && T < 2.85;
    if (!this.root.visible) return;
    if (this.sound < 1 || (this.sound < 2 && T > 1.75)) {
      this.sound++;
      this.G.audio?.play?.('flap', { vol: 0.8, rate: 0.6 });
    }
    const x = (k * 2 - 1) * 1.25;
    _o.set(x, -0.02 + 0.1 * x * x, -0.55).applyQuaternion(camera.quaternion);
    this.root.position.copy(camera.position).add(_o);
    this.root.quaternion.copy(camera.quaternion);
    this.root.rotateZ(-0.35 * Math.cos(k * Math.PI));
    this.root.rotateX(-0.5);
    this.L.light(this.u, this.at.x, 0.7, this.at.z);
  }
  dispose() {
    this.G.cineCam = null;
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}

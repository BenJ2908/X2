// The reflector sight: warm light on the glass, and the only things on the screen that are not made of brass. The ring is
// where the notes go; the small diamond runs ahead of whatever you are chasing; three more rings close when you hold the lock.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';

const DIST = 6; // metres in front of the inner camera; everything here is sized in radians and scaled by it
const V = new THREE.Vector3();
const arc = (r, w, a, b, n = 24) => new THREE.RingGeometry(r - w / 2, r + w / 2, n, 1, a, b - a);
const bar = (x, y, w, h, rz = 0) => new THREE.PlaneGeometry(w, h).rotateZ(rz).translate(x, y, 0);

function merge(list) {
  const g = new THREE.BufferGeometry();
  const [p, idx] = [[], []];
  for (const q of list) {
    const at = p.length / 3;
    p.push(...q.attributes.position.array);
    for (const i of q.index.array) idx.push(i + at);
    q.dispose();
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  return g;
}

export class Sight {
  constructor(F) {
    this.F = F;
    this.group = new THREE.Group();
    this.group.name = 'sight';
    const make = (geo, c) => {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(...c),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.renderOrder = 50;
      m.frustumCulled = false;
      this.group.add(m);
      return m;
    };
    const T = Math.PI * 2;
    const ticks = [0, 1, 2, 3].map((i) => bar(Math.cos((i * T) / 4) * 0.041, Math.sin((i * T) / 4) * 0.041, 0.012, 0.0018, (i * T) / 4));
    this.ring = make(merge([arc(0.03, 0.0019, 0, T, 40), new THREE.CircleGeometry(0.0021, 10), ...ticks]), [2.3, 1.35, 0.5]);
    this.lead = make(
      merge(
        [0, 1, 2, 3].map((i) =>
          bar(Math.cos((i * T) / 4 + T / 8) * 0.0085, Math.sin((i * T) / 4 + T / 8) * 0.0085, 0.017, 0.002, (i * T) / 4 + T / 8 + T / 4),
        ),
      ),
      [3.2, 1.9, 0.7],
    );
    this.hits = make(
      merge(
        [0, 1, 2, 3].map((i) =>
          bar(Math.cos((i * T) / 4 + T / 8) * 0.021, Math.sin((i * T) / 4 + T / 8) * 0.021, 0.011, 0.0032, (i * T) / 4 + T / 8),
        ),
      ),
      [3.4, 2.8, 2.0],
    );
    this.rings = [0, 1, 2].map((i) =>
      make(merge([0, 1, 2].map((j) => arc(0.05, 0.0028 - i * 0.0004, (j * T) / 3 + 0.18, ((j + 1) * T) / 3 - 0.18, 12))), [3.2, 1.0, 0.35]),
    );
    this.hitK = 0;
    this.spin = 0;
    F.stage.inner.add(this.group);
  }
  hit(big) {
    this.hitK = big ? 1.5 : 1;
  }
  /** Put a mesh where a point in the world would be on the glass. Returns false when it is behind. */
  _place(m, dir) {
    const cam = this.F.G.engine.camera;
    const vm = this.F.stage.vm;
    V.copy(dir).applyQuaternion(this.inv);
    if (V.z > -0.05) return false;
    const k = Math.tan((vm.fov * Math.PI) / 360) / Math.tan((cam.fov * Math.PI) / 360);
    m.position.set((V.x / -V.z) * k * DIST, (V.y / -V.z) * k * DIST, -DIST);
    return true;
  }
  update(dt) {
    const { F } = this;
    const { boat, shots, G } = F;
    const cam = G.engine.camera;
    const vm = F.stage.vm;
    this.inv ||= new THREE.Quaternion();
    this.inv.copy(cam.quaternion).invert();
    this.group.position.copy(vm.position);
    this.group.quaternion.copy(cam.quaternion);
    const show = !F.quiet;
    // the ring keeps its size on small screens
    const size = DIST * clamp(vm.fov / 60, 1, 1.35);
    this.ring.visible = show && this._place(this.ring, boat.aim);
    this.hitK = damp(this.hitK, 0, 11, dt);
    this.ring.scale.setScalar(size * (1 + this.hitK * 0.12));
    this.hits.visible = this.ring.visible && this.hitK > 0.06;
    this.hits.position.copy(this.ring.position);
    this.hits.scale.setScalar(size * (1.7 - this.hitK * 0.6));
    const b = shots.best;
    this.lead.visible = false;
    if (show && b?.vel) {
      V.subVectors(shots.leadPos, boat.pos).normalize();
      this.lead.visible = this._place(this.lead, W.copy(V));
      this.lead.scale.setScalar(size * (shots.err < 0.03 ? 1.35 : 1));
    }
    this.spin += dt * (1.2 + shots.lockK * 3);
    const w = shots.want;
    const on = show && w?.on && shots.lockK > 0.01 && this._place(this.rings[0], W.subVectors(w.pos, boat.pos).normalize());
    this.rings.forEach((r, i) => {
      r.visible = !!on;
      if (!on) return;
      const k = clamp(shots.lockK * 3 - i);
      if (i) r.position.copy(this.rings[0].position);
      r.scale.setScalar(size * (0.55 + 0.32 * i + (1 - k) * (1.6 + i * 0.7)));
      r.rotation.z = this.spin * (i % 2 ? -1 : 1) * (1 - 0.8 * (shots.lockK >= 1 ? 1 : 0));
      r.material.opacity = 0.35 + 0.65 * k;
    });
  }
  dispose() {
    this.group.removeFromParent();
    this.group.traverse((m) => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
  }
}
const W = new THREE.Vector3();

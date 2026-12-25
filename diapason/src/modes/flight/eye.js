// Where you see it from. The head turns toward where you want to go before the boat has got there, so in a turn the
// cockpit swings across the view. The outside view hangs behind on something elastic.
import * as THREE from 'three';
import { clamp, damp, lerp } from '../../core/util.js';

const E = new THREE.Euler(0, 0, 0, 'YXZ');
const V = new THREE.Vector3();
const SIT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.1);
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

export class Eye {
  constructor(F) {
    this.F = F;
    this.out = false; // outside view
    this.k = 0; // 0 inside, 1 outside
    this.shakeV = 0;
    this.roll = 0;
    this.fov = 66;
    this.t = 0;
    this.lag = new THREE.Vector3();
    this.head = new THREE.Vector3();
  }
  shake(v) {
    const s = this.F.G.settings;
    if (!s.reduce) this.shakeV = Math.min(1.4, this.shakeV + v * (s.shake ?? 1));
  }
  /** Forget where it was: after being put somewhere else. */
  snap() {
    this.lag.set(0, 0, 0);
    this.head.set(0, 0, 0);
    this.roll = 0;
  }
  update(dt) {
    const { G, boat, stage } = this.F;
    const calm = !!G.settings.reduce;
    const cam = G.engine.camera;
    this.t += dt;
    this.shakeV = damp(this.shakeV, 0, 5.5, dt);
    const ey = wrap(boat.aimYaw - boat.yaw);
    const ep = boat.aimPitch - boat.pitch;
    const lead = this.out ? 0.7 : 0.8;
    const yaw = boat.yaw + ey * lead;
    const pitch = boat.pitch + ep * lead;
    this.roll = calm ? 0 : damp(this.roll, boat.roll * 0.58, 14, dt);
    // the whole boat hums at speed; blows come on top
    const rush = calm ? 0 : clamp((boat.vel.length() - 170) / 110) * 0.05 + boat.nerve * 0.07 + (boat.touch > 0 ? 0.3 : 0);
    const s = this.shakeV * this.shakeV + rush * 0.12;
    const n = (f, p) => Math.sin(this.t * f + p) * 0.6 + Math.sin(this.t * f * 1.73 + p * 2.1) * 0.4;
    cam.rotation.set(pitch + n(47, 1) * s * 0.035, yaw + n(41, 4) * s * 0.035, this.roll + n(33, 2) * s * 0.05);
    const wide = calm ? 0.25 : 1;
    const fov = 66 + (13 * boat.boost + 5 * clamp((boat.speed - 150) / 110) - 5 * boat.brake) * wide;
    this.fov = damp(this.fov, fov, 5, dt);
    stage.lens(this.fov, 60);
    cam.position.copy(boat.pos);
    this.k = damp(this.k, this.out ? 1 : 0, 9, dt);
    if (this.k > 0.01) this._outside(cam, dt, yaw, pitch);
    cam.updateMatrixWorld();
    this._inside(cam, dt, calm);
  }
  _outside(cam, dt, yaw, pitch) {
    const { boat, solids } = this.F;
    const c = Math.cos(pitch);
    V.set(Math.sin(yaw) * c, -Math.sin(pitch), Math.cos(yaw) * c).multiplyScalar(17 + 5 * boat.boost - 3 * boat.brake);
    V.y += 4.6;
    this.lag.lerp(V, 1 - Math.exp(-9 * dt));
    if (this.lag.lengthSq() < 1) this.lag.copy(V);
    let k = 1;
    for (let i = 0; i < 4; i++) {
      V.copy(boat.pos).addScaledVector(this.lag, this.k * k);
      if (solids.sdf(V.x, V.y, V.z) > 1.6) break;
      k *= 0.62;
    }
    cam.position.copy(V);
  }
  /** The cockpit is drawn round its own small camera, in the axes of the world, so that the sun comes in at the right side. */
  _inside(cam, dt, calm) {
    const { stage, boat, cockpit } = this.F;
    const vm = stage.vm;
    const root = cockpit.root;
    root.visible = this.k < 0.4;
    if (!root.visible) return;
    if (calm) root.quaternion.copy(cam.quaternion);
    else root.quaternion.setFromEuler(E.set(boat.pitch, boat.yaw, lerp(this.roll, boat.roll, 0.55)));
    root.quaternion.multiply(SIT); // sit up a little: more window, less dashboard
    // thrown back by the throttle, sideways by the turn, forward by the brake
    V.set(clamp(boat.wy * 0.035, -0.05, 0.05), clamp(-boat.wp * 0.025, -0.03, 0.03), boat.push * 0.13);
    if (calm) V.set(0, 0, 0);
    this.head.lerp(V, 1 - Math.exp(-8 * dt));
    vm.position.copy(this.head).applyQuaternion(root.quaternion);
    vm.quaternion.copy(cam.quaternion);
  }
}

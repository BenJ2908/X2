// Your hands and the pitch key. On a peg both hands hold the bar and swing it; on a pipe one hand holds the key by its shaft and
// taps. There is one pair to a level: whichever instrument is being worked borrows it.
import * as THREE from 'three';
import { gunMaterial } from '../../gfx/guns/rig.js';
import { makeArms } from '../../gfx/hands.js';
import { damp } from '../../core/util.js';
import { KEY, key, part, shade } from './shapes.js';

const ON_BAR = Float32Array.from([1, 60, 84, 46, 0, 64, 86, 48, -1, 67, 84, 48, -3, 68, 80, 46, -16, 22, 26, 34]);
const ON_SHAFT = Float32Array.from([2, 56, 82, 53, 0, 58, 85, 49, -2, 55, 82, 45, -4, 51, 73, 41, -6, 24, 34, 30]);
const BAR = KEY.s * (KEY.socket + KEY.bar);
const HALF = 0.086 * KEY.s;

const x = new THREE.Vector3();
const y = new THREE.Vector3();
const z = new THREE.Vector3();
const p = new THREE.Vector3();
const e = new THREE.Vector3();
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const Z = new THREE.Vector3(0, 0, 1);
/** Turn of a hand whose fingers point along f and whose palm faces along n. */
function facing(f, n) {
  z.fromArray(f).normalize().negate();
  y.fromArray(n).negate();
  y.addScaledVector(z, -y.dot(z)).normalize();
  x.crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(x, y, z));
}
const TEE = {
  right: { q: facing([-0.05, -0.2, -1], [0.04, -1, 0.2]), off: [0.004, 0.046, 0.084], elbow: [0.27, -0.37, 0.37] },
  left: { q: facing([0.05, -0.2, -1], [-0.04, -1, 0.2]), off: [-0.004, 0.046, 0.084], elbow: [-0.25, -0.4, 0.37] },
};
const SHAFT = { q: facing([-0.06, -0.98, 0.12], [-1, 0.05, 0]), at: [0.034, 0.056, 0.004] };

export class Grip {
  constructor(L) {
    this.L = L;
    const { mats } = L.G.engine;
    this.u = mats.actorUniforms();
    this.u.uGlow.value = 0;
    this.mat = gunMaterial(mats, this.u);
    this.base = [0, 1, 2, 3].map(() => new THREE.Vector3());
    this.root = new THREE.Group();
    this.root.name = 'grip';
    this.arbor = new THREE.Group();
    this.key = new THREE.Mesh(part('key', key, 0.005), this.mat);
    this.arbor.add(this.key);
    this.arms = makeArms(this.mat);
    this.root.add(this.arbor, this.arms.mesh);
    this.root.visible = false;
    this.lamp = new THREE.Color(1, 0.52, 0.2);
    this.toLamp = new THREE.Vector3(0, 0.8, -0.6);
    this.wait = 0;
    this.jolt = 0;
    this.away = 1; // 1: not there, 0: on the peg
    this.breath = 0;
  }
  /** Go to work on something. how: 'tee' (a peg, both hands) or 'tap' (a collar, one hand). */
  to(parent, how = 'tee') {
    parent.add(this.root);
    this.how = how;
    this.set = false;
    this.away = 1;
    this.root.visible = true;
    this.arms.right.setFingers(how === 'tee' ? ON_BAR : ON_SHAFT);
    this.arms.left.setFingers(ON_BAR);
    this.wait = 0;
    const p0 = parent.getWorldPosition(new THREE.Vector3());
    const env = this.L.cellAt?.(p0.x, p0.y, p0.z)?.env;
    if (env) this.mat.envMap = env;
    parent.getWorldQuaternion(q);
    this.toLamp.set(0, 0.8, -0.6).applyQuaternion(q);
  }
  leave() {
    this.root.removeFromParent();
    this.root.visible = false;
  }
  /** o: angle (radians, clockwise), away (0..1), push (0..1, pressed home), lamp (brightness of the disc), tap (metres), lift */
  update(dt, o) {
    if (!this.root.visible) return;
    this.breath += dt;
    this.jolt = damp(this.jolt, 0, 9, dt);
    const c = Math.sin(this.breath * 1.3) * 0.0012;
    this._light(dt, o.lamp ?? 0);
    if (this.how === 'tap') return this._tap(o, c);
    const a = o.away;
    this.arbor.position.set(0, 0, 0.012 * (1 - o.push) + a * 0.3);
    this.arbor.rotation.z = -o.angle;
    this.root.position.set(a * 0.05, -a * a * 0.2 + c, a * 0.1);
    this._arm(this.arms.right, TEE.right, 1, o.angle);
    this._arm(this.arms.left, TEE.left, -1, o.angle);
  }
  _arm(arm, h, side, angle) {
    const zb = this.arbor.position.z + BAR;
    const s = Math.sin(-angle);
    const k = Math.cos(-angle);
    q.setFromAxisAngle(Z, -angle * 0.92);
    p.fromArray(h.off).applyQuaternion(q);
    p.x += side * HALF * k;
    p.y += side * HALF * s;
    p.z += zb + this.jolt * 0.01 * side;
    arm.hand.position.copy(p);
    arm.hand.quaternion.copy(q).multiply(h.q);
    this._sleeve(arm, h.elbow, zb);
  }
  /** Run the sleeve back from the wrist to the elbow. */
  _sleeve(arm, elbow, zb) {
    const w = arm.hand.position;
    e.set(elbow[0] + w.x * 0.25, elbow[1] + w.y * 0.3, elbow[2] + zb);
    z.subVectors(e, w).normalize();
    y.set(0, 1, 0).applyQuaternion(arm.hand.quaternion);
    y.addScaledVector(z, -y.dot(z)).normalize();
    x.crossVectors(y, z);
    arm.fore.position.copy(w);
    arm.fore.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
  }
  /** The key as a hammer: held by the shaft, struck with the bar. The origin is where the bar meets the collar. */
  _tap(o, c) {
    const a = o.away;
    this.root.position.set(a * 0.22, -a * a * 0.45 + c, a * 0.3);
    if (this.set) return;
    this.set = true;
    // the shaft comes up from the lower right, the bar at its far end
    z.set(0.3, -0.42, 0.86).normalize();
    x.set(0, 1, 0).cross(z).normalize();
    y.crossVectors(z, x);
    const g = new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(x, y, z));
    this.arbor.quaternion.copy(g).multiply(q.setFromAxisAngle(y.set(0, 1, 0), Math.PI));
    this.arbor.position.set(0, 0, -BAR).applyQuaternion(this.arbor.quaternion);
    const arm = this.arms.right;
    arm.hand.position.set(0, 0, KEY.socket * KEY.s).applyQuaternion(this.arbor.quaternion).add(this.arbor.position);
    arm.hand.position.add(p.fromArray(SHAFT.at).multiplyScalar(KEY.s).applyQuaternion(g));
    arm.hand.quaternion.copy(g).multiply(SHAFT.q);
    this._sleeve(arm, [0.62, -0.4, 0.42], 0);
    // the other hand has nothing to do here
    this.arms.left.hand.position.set(-0.6, -3, 0.6);
    this.arms.left.fore.position.set(-0.6, -3, 0.6);
  }
  /** The room, and the warm light off the disc, which flickers with the beat. */
  _light(dt, lamp) {
    if ((this.wait -= dt) <= 0) {
      this.wait = 0.2;
      this.root.getWorldPosition(p);
      this.L.light?.(this.u, p.x, p.y + 0.15, p.z + 0.001);
      shade(this.u, 0.5);
      for (let i = 0; i < 4; i++) this.base[i].copy(this.u.uSH.value[i]);
    }
    const S = this.u.uSH.value;
    const c = this.lamp;
    const f = lamp * 0.22;
    for (let i = 0; i < 4; i++) S[i].copy(this.base[i]);
    S[0].x += c.r * f * 0.5;
    S[0].y += c.g * f * 0.5;
    S[0].z += c.b * f * 0.5;
    const d = this.toLamp;
    for (let i = 0; i < 3; i++) {
      const w = f * 0.7 * d.getComponent(i);
      S[i + 1].x += c.r * w;
      S[i + 1].y += c.g * w;
      S[i + 1].z += c.b * w;
    }
  }
  dispose() {
    this.leave();
    this.mat.dispose();
    this.arms.mesh.geometry.dispose();
    this.arms.mesh.skeleton.dispose();
  }
}

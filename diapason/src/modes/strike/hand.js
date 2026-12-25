// Gloved hands that take hold of things: the player's own, and somebody else's in white cotton at the end of a black sleeve.
import * as THREE from 'three';
import { makeArms, lerpPose, POSES } from '../../gfx/hands.js';
import { gunMaterial } from '../../gfx/guns/rig.js';
import { handQuat } from '../../actors/view/tracks.js';
import { C } from '../../actors/body/pose.js';
import { turnTo } from '../../actors/body/skeleton.js';
import { clamp, damp, smooth } from '../../core/util.js';

const V = () => new THREE.Vector3();
const P = (...a) => Float32Array.from(a.flat());
/** index, middle, ring, little, thumb: [spread, first joint, second, third] in degrees */
export const HOLD = {
  ...POSES,
  bar: P([1, 44, 70, 38], [0, 48, 72, 40], [-2, 52, 72, 40], [-4, 56, 68, 38], [-14, 12, 26, 34]),
  pole: P([1, 40, 62, 34], [0, 44, 64, 36], [-2, 48, 64, 36], [-4, 52, 60, 34], [6, 6, 20, 26]),
  pinch: P([2, 40, 34, 14], [0, 46, 40, 18], [-3, 54, 50, 26], [-6, 60, 56, 30], [-6, 16, 18, 14]),
  claw: P([9, 26, 34, 20], [2, 24, 36, 20], [-6, 26, 36, 20], [-14, 32, 36, 20], [16, 10, 20, 22]),
  loose: P([2, 14, 20, 12], [0, 18, 24, 14], [-2, 22, 28, 16], [-4, 26, 30, 18], [-2, -4, 10, 12]),
};
const LENS = [0.0245, 0.0255, 0.025, 0.022, 0.03]; // the last bone of each finger, as in gfx/hands.js
const _x = V();
const _y = V();
const _z = V();
const _s = V();
const _e = V();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();

export class Hands {
  /** o: { dress: somebody else's hands, shoulder: { left, right } fixed places for theirs } */
  constructor(G, L, o = {}) {
    this.G = G;
    this.L = L;
    this.o = o;
    const mats = G.engine.mats;
    this.u = mats.actorUniforms();
    this.mat = gunMaterial(mats, this.u);
    const a = makeArms(this.mat);
    this.mesh = a.mesh;
    if (o.dress) dress(this.mesh.geometry);
    this.sides = {};
    for (const side of ['right', 'left'])
      this.sides[side] = { side, arm: a[side], sign: side === 'left' ? -1 : 1, grip: null, k: 0, sec: 0.35, on: false, pos: V(), q: new THREE.Quaternion(), pose: Float32Array.from(HOLD.loose), p0: V(), q0: new THREE.Quaternion(), pose0: Float32Array.from(HOLD.loose), arc: 0.05, reach: 0, shiver: 0 };
    for (const s of Object.values(this.sides)) this._hide(s);
    this.t = 0;
    this.relight = 0;
    L.scene.add(this.mesh);
  }
  /** Where the fingertips meet in the hand's own space: 'pinch' thumb and first finger, 'claw' all five. */
  tips(pose, what, left) {
    const arm = this.sides.right.arm;
    arm.setFingers(pose);
    arm.hand.updateMatrixWorld(true);
    _m.copy(arm.hand.matrixWorld).invert();
    const out = V();
    const use = what === 'claw' ? [0, 1, 2, 3, 4] : [0, 4];
    for (const f of use) {
      const b = arm.bones[4 + f * 3];
      out.add(_x.set(0, 0, -LENS[f] * 0.8).applyMatrix4(b.matrixWorld).applyMatrix4(_m));
    }
    out.divideScalar(use.length);
    if (left) out.x *= -1;
    return out;
  }
  /**
   * A way of holding something. o: { on: Object3D it moves with, at: [x,y,z] on it, f: where the fingers point, p: where the
   * palm faces (both in the axes of `on`), pose, by: 'palm' | 'pinch' | 'claw', r: thickness in the palm, left,
   * bend(q): turn the hand a little more each frame }
   */
  grip(o) {
    const q = handQuat(o.f, o.p);
    const pose = HOLD[o.pose] || o.pose;
    const d = o.by === 'pinch' || o.by === 'claw' ? this.tips(pose, o.by, o.left).negate() : V().set(0, (o.r || 0.02) + 0.011, o.deep ?? 0.078);
    return { ...o, q, pose, d, pt: V().fromArray(o.at) };
  }
  /** Reach out and take hold. side: 'left' | 'right' */
  take(side, grip, sec = 0.34) {
    const s = this.sides[side];
    if (s.grip === grip) return;
    if (!s.on) {
      this._rest(s, s.pos, s.q);
      s.pose.set(HOLD.loose);
      s.on = true;
    }
    s.p0.copy(s.pos);
    s.q0.copy(s.q);
    s.pose0.set(s.pose);
    s.grip = grip;
    s.k = 0;
    s.sec = sec;
  }
  /** Let go and draw back out of sight. */
  leave(side, sec = 0.5) {
    const s = this.sides[side];
    if (!s.on || !s.grip) return;
    this.take(side, null, sec);
  }
  /** Has it closed on what it reached for? */
  there(side) {
    const s = this.sides[side];
    return !!s.grip && s.k >= 0.8;
  }
  _hide(s) {
    s.on = false;
    s.grip = null;
    s.arm.hand.scale.setScalar(1e-5);
    s.arm.fore.scale.setScalar(1e-5);
    s.arm.hand.position.set(0, -500, 0);
    s.arm.fore.position.set(0, -500, 0);
  }
  /** Out of the picture, below, on its own side. */
  _rest(s, pos, q) {
    const cam = this.G.engine.camera;
    if (this.o.shoulder) pos.copy(this.o.shoulder[s.side]).add(_x.set(0, -0.42, 0.05));
    else pos.set(s.sign * 0.3, -0.62, -0.3).applyQuaternion(cam.quaternion).add(cam.position);
    _x.set(0, 0, -1).applyQuaternion(cam.quaternion);
    _x.y = -0.2;
    _y.set(0, -1, 0);
    face(_x.normalize(), _y, q);
  }
  _goal(s, pos, q) {
    const g = s.grip;
    if (!g) return this._rest(s, pos, q);
    g.on.updateWorldMatrix(true, false);
    g.on.getWorldQuaternion(_q);
    q.copy(_q).multiply(g.q);
    g.bend?.(q);
    pos.copy(g.pt).applyMatrix4(g.on.matrixWorld).add(_x.copy(g.d).applyQuaternion(q));
  }
  update(dt) {
    this.t += dt;
    let any = false;
    for (const n of ['right', 'left']) {
      const s = this.sides[n];
      if (!s.on) continue;
      any = true;
      s.k = Math.min(1, s.k + dt / s.sec);
      const e = smooth(s.k);
      this._goal(s, s.pos, s.q);
      if (s.k < 1) {
        s.pos.lerpVectors(s.p0, s.pos, e);
        s.pos.y += Math.sin(e * Math.PI) * s.arc;
        _q.copy(s.q0).slerp(s.q, e);
        s.q.copy(_q);
      } else if (!s.grip) {
        this._hide(s);
        continue;
      }
      const to = s.grip?.pose || HOLD.loose;
      // the fingers open on the way and close when they arrive
      const open = Math.sin(clamp(s.k * 1.15) * Math.PI) * 0.35;
      lerpPose(s.pose, s.pose0, to, clamp((s.k - 0.45) / 0.55));
      for (let i = 0; i < 20; i++) s.pose[i] += (HOLD.open[i] - s.pose[i]) * open;
      if (s.shiver > 0.01) s.pos.addScaledVector(_x.set(Math.sin(this.t * 53), Math.sin(this.t * 61 + 1), Math.sin(this.t * 47 + 2)), 0.0011 * s.shiver);
      this._bones(s);
    }
    this.mesh.visible = any;
    this.relight -= dt;
    if (any && this.relight <= 0) {
      this.relight = 0.08;
      const s = this.sides.right.on ? this.sides.right : this.sides.left;
      this.L.light(this.u, s.pos.x, s.pos.y + 0.05, s.pos.z);
    }
  }
  _bones(s) {
    const { hand, fore } = s.arm;
    hand.scale.setScalar(1);
    hand.position.copy(s.pos);
    hand.quaternion.copy(s.q);
    s.arm.setFingers(s.pose);
    // the elbow hangs between the wrist and the shoulder
    const cam = this.G.engine.camera;
    if (this.o.shoulder) _s.copy(this.o.shoulder[s.side]);
    else {
      _x.set(0, 0, -1).applyQuaternion(cam.quaternion);
      const yaw = Math.atan2(-_x.x, -_x.z);
      _s.set(s.sign * 0.3, -0.4, 0.04).applyAxisAngle(_y.set(0, 1, 0), yaw).add(cam.position);
    }
    _z.subVectors(_s, s.pos);
    const d = _z.length();
    const a = 0.3; // elbow to wrist
    const b = 0.32;
    _z.divideScalar(d || 1);
    const along = d >= a + b ? a : clamp((a * a - b * b + d * d) / (2 * d), 0.02, a);
    const off = Math.sqrt(Math.max(0, a * a - along * along));
    _e.set(s.sign * 0.45, -1, 0);
    if (!this.o.shoulder) _e.applyAxisAngle(_y.set(0, 1, 0), Math.atan2(-_x.x, -_x.z));
    _e.addScaledVector(_z, -_e.dot(_z)).normalize();
    _z.multiplyScalar(along).addScaledVector(_e, off).normalize();
    _y.set(0, 1, 0).applyQuaternion(s.q);
    _y.addScaledVector(_z, -_y.dot(_z)).normalize();
    _x.crossVectors(_y, _z);
    fore.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    fore.position.copy(s.pos);
    // a long reach needs a long sleeve
    fore.scale.set(0.88, 0.88, clamp(d / 0.62, 1, 1.9));
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.skeleton.dispose();
    this.mat.dispose();
  }
}
/** Point a hand along f with the palm toward p, without making anything new. */
function face(f, p, out) {
  _z.copy(f).negate();
  _e.copy(p).negate();
  _e.addScaledVector(_z, -_e.dot(_z)).normalize();
  _s.crossVectors(_e, _z);
  return out.setFromRotationMatrix(_m.makeBasis(_s, _e, _z));
}

/**
 * Somebody who is really standing there puts their own left hand on a key. A body lets a shield say where its left arm goes;
 * this is a shield that weighs nothing. on: what the hand is on (+z out of the board).
 */
export class Lent {
  static find(L, who) {
    const a = L.actors?.find((q) => q.who === who && q.body?.sk && q.body.tL && !q.body.shield);
    return a ? a.body : null;
  }
  constructor(body, on) {
    this.b = body;
    this.on = on;
    this.k = 0;
    this.to = 0;
    this.roll = 0; // which way round the key is, 0..1
    this.hand = new Float32Array(3);
    this.grip = { w: 0, R: new Float32Array(9) };
    this.stray = null;
    body.shield = this;
  }
  take() {
    this.to = 1;
  }
  leave() {
    this.to = 0;
  }
  update() {}
  place(dt) {
    const { b, hand, grip } = this;
    this.k = damp(this.k, this.to, 3.6, dt);
    const S = b.limbs.L;
    this.on.updateWorldMatrix(true, false);
    b.root.updateMatrixWorld();
    // out of the board, and which way the fingers and the palm face, all in the body's own space
    _m.copy(b.root.matrixWorld).invert().multiply(this.on.matrixWorld);
    _z.set(0, 0, 1).transformDirection(_m);
    const a = 0.9 - 1.8 * this.roll;
    _x.set(Math.cos(a), Math.sin(a) * 0.6, 0).transformDirection(_m);
    _y.copy(_z).multiplyScalar(-0.82).addScaledVector(_s.set(0, 0.57, 0).transformDirection(_m), 0.57).normalize();
    _x.addScaledVector(_y, -_x.dot(_y)).normalize();
    // the wrist: the bow of the key lies across the roots of the fingers
    _s.set(0, 0, 0.1).applyMatrix4(_m).addScaledVector(_y, -0.112).addScaledVector(_x, -0.034);
    const k = smooth(this.k);
    hand[0] = b.tL[0] + (_s.x - b.tL[0]) * k;
    hand[1] = b.tL[1] + (_s.y - b.tL[1]) * k;
    hand[2] = b.tL[2] + (_s.z - b.tL[2]) * k;
    turnTo(grip.R, 0, _y.x, _y.y, _y.z, _x.x, _x.y, _x.z, S.handRest);
    grip.w = k;
    const { P } = b;
    P[C.curlL] += (0.82 - P[C.curlL]) * k;
    P[C.indexL] += (0.62 - P[C.indexL]) * k;
    P[C.thumbL] += (0.85 - P[C.thumbL]) * k;
  }
  drop() {}
  hit() {}
  break() {}
  lie() {}
  dispose() {
    if (this.b.shield === this) this.b.shield = null;
  }
}

/** White cotton gloves, a line of shirt cuff, evening black. */
function dress(g) {
  const c = g.attributes.color.array;
  const m = g.attributes.aMat.array;
  for (let i = 0; i < m.length; i += 4) {
    const w = Math.round(m[i + 3]);
    const cotton = w === -7 || w === -5;
    if (w === -3) continue; // buttons stay brass
    const v = cotton ? 0.93 : w === 0 ? 0.96 : 0.13;
    c[i] = v;
    c[i + 1] = v * (cotton ? 0.985 : 1);
    c[i + 2] = v * (cotton ? 0.95 : w === 0 ? 0.97 : 1.12);
    m[i] = 0.93;
    m[i + 1] = 0;
    m[i + 3] = w === 0 ? 0 : cotton ? 0.45 : 1;
  }
}

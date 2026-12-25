// How the station lies: the thing the helm moves. Everything beyond the window leans with it, so does the brass model in the middle of
// the room, and so, the other way and without noticing, does everybody who is standing up.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { orreryMoon, orreryPlanet, orreryStation } from '../../gfx/decks/front/orrery.js';
import { Live } from './live.js';

const HEAVY = 1.9; // how quickly she follows, in radians a second. Sixty kilometres: not very
const LOOSE = 0.74; // below 1 she goes a little too far, and comes back
const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);

export class Trim extends Live {
  constructor(S, L, F) {
    super(L, [0, 8.5, 3]);
    this.S = S;
    // roll: her starboard side is down. pitch: her nose is up. Radians, and where the helm wants them
    this.roll = this.pitch = this.wantRoll = this.wantPitch = 0;
    this.vr = this.vp = 0;
    this.q = new THREE.Quaternion();
    this.inv = new THREE.Quaternion();
    this.t = 0;
    this.outside(L.backdrop);
    if (F.orrery) this.model(F.orrery);
  }
  /** The camera outside is turned the other way just before each picture: nothing in the sky has to know. */
  outside(bd) {
    if (!bd?.scene) return;
    this.bd = bd;
    const was = (bd.level5 ||= bd.scene.onBeforeRender);
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    bd.scene.onBeforeRender = (r, s, cam, ...more) => {
      if (this.on && !cam.userData.inS) {
        // a room that stands still while the world tips is not for everybody: half as much for those who asked for less
        const by = this.G.settings.reduce ? _a.identity().slerp(this.inv, 0.45) : this.inv;
        p.setFromMatrixPosition(cam.matrixWorld).sub(bd.origin).applyQuaternion(by).add(bd.origin);
        q.setFromRotationMatrix(cam.matrixWorld).premultiply(by);
        cam.matrixWorld.compose(p, q, one);
        cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      }
      was(r, s, cam, ...more);
    };
  }
  model(f) {
    this.hub = this.part((b) => orreryStation(b), f.hub);
    this.hub0 = this.hub.quaternion.clone();
    this.moon = this.part((b) => orreryMoon(b), f.moon);
    this.planet = this.part((b) => orreryPlanet(b), f.planet);
  }
  /** At once: for a restart, or before the curtain goes up. */
  put(roll = 0, pitch = 0) {
    Object.assign(this, { roll, pitch, wantRoll: roll, wantPitch: pitch, vr: 0, vp: 0 });
    this.apply();
  }
  want(roll, pitch) {
    this.wantRoll = roll;
    this.wantPitch = pitch;
  }
  get speed() {
    return Math.hypot(this.vr, this.vp);
  }
  move(dt) {
    this.t += dt;
    const n = Math.max(1, Math.ceil(dt / 0.034));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vr += (HEAVY * HEAVY * (this.wantRoll - this.roll) - 2 * LOOSE * HEAVY * this.vr) * h;
      this.vp += (HEAVY * HEAVY * (this.wantPitch - this.pitch) - 2 * LOOSE * HEAVY * this.vp) * h;
      this.roll += this.vr * h;
      this.pitch += this.vp * h;
    }
    this.apply();
    if (this.moon) {
      this.moon.rotateY(dt * 0.09);
      this.planet.rotateY(dt * 0.05);
    }
    this.creak(dt);
  }
  apply() {
    const { q } = this;
    q.setFromAxisAngle(X, -this.pitch).multiply(_a.setFromAxisAngle(Z, this.roll));
    this.inv.copy(q).invert();
    this.on = Math.abs(this.roll) + Math.abs(this.pitch) > 1e-5;
    // the model leans as she does, which is the other way from what you see out of the window, and more, so that it can be seen
    if (this.hub) this.hub.quaternion.copy(_a.setFromAxisAngle(X, this.pitch * 2.2)).multiply(_b.setFromAxisAngle(Z, -this.roll * 2.2)).multiply(this.hub0);
  }
  /** Timber, and what is behind the timber. */
  creak() {
    const v = this.speed;
    if (v > 0.012 && this.t > (this.creakAt || 0)) {
      this.creakAt = this.t + 1.7 + Math.random() * 1.6;
      const a = Math.random() * 6.28;
      this.S.sound('hull_lean', { x: Math.sin(a) * 12, y: 9, z: -8 + Math.cos(a) * 12 }, { vol: clamp(0.3 + v * 12, 0.3, 1), range: 70 });
    }
  }
  end() {
    if (this.bd?.level5) this.bd.scene.onBeforeRender = this.bd.level5;
  }
}
const _a = new THREE.Quaternion();
const _b = new THREE.Quaternion();

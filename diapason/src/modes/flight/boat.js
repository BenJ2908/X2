// The boat: four tons of bronze that would like to go. The hand says where the nose should point (aim); the boat comes round
// after it, leans into the turn, and goes on sliding the old way for a while, because it is heavy.
import * as THREE from 'three';
import { clamp, damp, lerp } from '../../core/util.js';

export const CRUISE = 150;
export const BOOST = 262;
export const SLOW = 58;
const R = 3.1; // how far the middle has to stay from anything solid
const PITCH = 1.3;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

const N = new THREE.Vector3();
const V = new THREE.Vector3();
const E = new THREE.Euler(0, 0, 0, 'YXZ');

export class Boat {
  constructor(F) {
    this.F = F;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.q = new THREE.Quaternion();
    this.fwd = new THREE.Vector3(0, 0, -1);
    this.right = new THREE.Vector3(1, 0, 0);
    this.up = new THREE.Vector3(0, 1, 0);
    this.aim = new THREE.Vector3(0, 0, -1);
    this.place(this.pos, 0, 0, CRUISE);
    this.paint = 1;
  }
  /** Put it somewhere, going somewhere. */
  place(p, yaw = 0, pitch = 0, speed = CRUISE) {
    this.pos.copy(p);
    this.yaw = this.aimYaw = yaw;
    this.pitch = this.aimPitch = pitch;
    this.roll = this.wy = this.wp = this.wr = 0;
    this.speed = speed;
    this.boost = this.brake = this.side = this.push = 0;
    this.safe = 0.8; // seconds during which nothing can hurt it
    this.touch = 0; // how long since it last touched something, counting down
    this.near = 1e3; // distance to the nearest solid thing
    this.nerve = 0; // 0..1, how close and how fast, lately
    this.stuck = 0;
    this.free = false; // true: something else is moving it (a fall, a hand)
    this._axes();
    this.vel.copy(this.fwd).multiplyScalar(speed);
  }
  _axes() {
    this.q.setFromEuler(E.set(this.pitch, this.yaw, this.roll));
    this.fwd.set(0, 0, -1).applyQuaternion(this.q);
    this.right.set(1, 0, 0).applyQuaternion(this.q);
    this.up.set(0, 1, 0).applyQuaternion(this.q);
    const c = Math.cos(this.aimPitch);
    this.aim.set(-Math.sin(this.aimYaw) * c, Math.sin(this.aimPitch), -Math.cos(this.aimYaw) * c);
  }
  /** Move the aim, in radians: dx to the left, dy up. */
  steer(dx, dy) {
    this.aimYaw += dx;
    this.aimPitch = clamp(this.aimPitch + dy, -PITCH, PITCH);
  }
  /** ctl: { boost, brake 0..1, side -1..1 } */
  update(dt, ctl) {
    if (this.free) return this._axes();
    this.boost = damp(this.boost, ctl.boost, ctl.boost > this.boost ? 5 : 2.6, dt);
    this.brake = damp(this.brake, ctl.brake, 7, dt);
    this.side = damp(this.side, ctl.side, 6, dt);
    this.safe = Math.max(0, this.safe - dt);
    this.touch = Math.max(0, this.touch - dt);
    // the aim cannot run away from the nose; with the brake on you can look, and swing, much further round
    const cone = lerp(0.52, 0.98, this.brake);
    let ey = wrap(this.aimYaw - this.yaw);
    if (Math.abs(ey) > cone) {
      ey = Math.sign(ey) * cone;
      this.aimYaw = this.yaw + ey;
    }
    let ep = this.aimPitch - this.pitch;
    if (Math.abs(ep) > cone * 0.85) {
      ep = Math.sign(ep) * cone * 0.85;
      this.aimPitch = this.pitch + ep;
    }
    const k = 17 + 9 * this.brake - 5 * this.boost;
    const c = 6.9 + 1.2 * this.brake;
    this.wy += (ey * k - this.wy * c) * dt;
    this.wp += (ep * k - this.wp * c) * dt;
    this.yaw += this.wy * dt;
    this.pitch = clamp(this.pitch + this.wp * dt, -PITCH, PITCH);
    // lean into it; left to itself it comes level again
    const lean = clamp(ey * 1.25 + this.wy * 0.3, -0.95, 0.95) - this.side * 0.55;
    this.wr += ((lean - this.roll) * 30 - this.wr * 8.4) * dt;
    this.roll += this.wr * dt;
    this._axes();
    const want = lerp(lerp(CRUISE, BOOST, this.boost), SLOW, this.brake) * (this.F.pace || 1);
    const was = this.speed;
    this.speed = damp(this.speed, want, want < this.speed ? lerp(0.7, 2.3, this.brake) : lerp(0.95, 1.7, this.boost), dt);
    this.push = damp(this.push, clamp((this.speed - was) / dt / 160, -1, 1), 7, dt);
    // where it is going comes round to where it points: slowly under brake, which is how you slew it round a corner
    const grip = lerp(lerp(2.7, 3.3, this.boost), 1.25, this.brake);
    V.copy(this.fwd).multiplyScalar(this.speed);
    V.x += Math.cos(this.yaw) * this.side * 52;
    V.z -= Math.sin(this.yaw) * this.side * 52;
    this.vel.lerp(V, 1 - Math.exp(-grip * dt));
    this._move(dt);
  }
  _move(dt) {
    const { solids } = this.F;
    const v = this.vel.length();
    const n = Math.max(1, Math.ceil((v * dt) / 3.5));
    let near = 1e3;
    let hit = null;
    for (let i = 0; i < n; i++) {
      this.pos.addScaledVector(this.vel, dt / n);
      const d = solids.sdf(this.pos.x, this.pos.y, this.pos.z);
      near = Math.min(near, d);
      if (d < R) {
        hit = solids.what;
        solids.normal(hit, this.pos.x, this.pos.y, this.pos.z, N);
        this.pos.addScaledVector(N, R - d);
        this._contact(N, hit, v, dt / n);
      }
    }
    // the air above and below the tines is not worth having: it pushes you gently back between them
    const over = Math.abs(this.pos.y) - 520;
    if (over > 0) this.vel.y -= Math.sign(this.pos.y) * over * 1.6 * dt;
    this.near = near;
    const close = clamp((20 - near) / 15) * clamp((v - 90) / 120);
    this.nerve = damp(this.nerve, close, close > this.nerve ? 12 : 1.1, dt);
    this.stuck = hit && v < 45 ? this.stuck + dt : Math.max(0, this.stuck - dt * 2);
    if (this.stuck > 0.9) this._shake_loose(dt);
  }
  /** Something solid, n pointing away from it. A glancing blow costs paint and speed; a square one costs a good deal. */
  _contact(n, what, v, dt) {
    const vn = -this.vel.dot(n);
    if (vn <= 0) return;
    const sin = vn / Math.max(v, 1);
    this.vel.addScaledVector(n, vn);
    const head = sin > 0.4 && v > 60;
    // which way is along the wall? If we came straight at it, whichever way the course goes
    V.copy(this.vel);
    if (V.length() < v * 0.35 || (head && V.z > V.length() * -0.25)) {
      this.F.ahead(220, V).sub(this.pos);
      V.addScaledVector(n, -V.dot(n));
    }
    if (V.lengthSq() < 1) V.set(0, 0, -1).addScaledVector(n, n.z);
    V.normalize();
    const yaw = Math.atan2(-V.x, -V.z);
    const pitch = Math.asin(clamp(V.y + n.y * 0.12, -1, 1));
    const turn = head ? 1 : 1 - Math.exp(-7 * dt);
    const dy = wrap(yaw - this.aimYaw);
    this.aimYaw += dy * turn;
    this.aimPitch += (clamp(pitch, -PITCH, PITCH) - this.aimPitch) * turn;
    this.yaw += wrap(yaw - this.yaw) * turn * 0.45;
    if (head) {
      this.speed = Math.max(34, this.speed * (1 - 0.8 * sin));
      this.vel
        .copy(V)
        .multiplyScalar(this.speed)
        .addScaledVector(n, 26 + 16 * sin);
      this.wr += (Math.random() < 0.5 ? -1 : 1) * 7;
      if (this.safe <= 0) {
        this.F.crash(sin, n, what);
        this.safe = 0.9;
      }
    } else {
      this.speed *= 1 - clamp(0.55 * dt + sin * 0.05);
      this.vel.addScaledVector(n, 5);
      if (this.safe <= 0) this.F.scrape(sin, n, what, dt);
    }
    this.touch = 0.25;
  }
  /** Nose against a wall and nothing happening: come round by yourself. */
  _shake_loose(dt) {
    this.F.ahead(200, V).sub(this.pos).normalize();
    this.aimYaw += clamp(wrap(Math.atan2(-V.x, -V.z) - this.aimYaw), -3.6 * dt, 3.6 * dt);
    this.aimPitch += clamp(Math.asin(V.y) - this.aimPitch, -2.4 * dt, 2.4 * dt);
    this.vel.addScaledVector(V, 90 * dt);
  }
}

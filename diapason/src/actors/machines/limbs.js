// Legs and arms for machines: feet that stay planted where they were put, and joints that reach for them.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../core/util.js';

const V = () => new THREE.Vector3();
const _x = V();
const _y = V();
const _z = V();
const _u = V();
const _w = V();
const _m = new THREE.Matrix4();

/** Put a joint at `a` with its -y axis toward `b`, keeping its front (-z) as close to `front` as it can. */
export function point(joint, a, b, front) {
  _y.subVectors(a, b);
  if (_y.lengthSq() < 1e-10) _y.set(0, 1, 0);
  _y.normalize();
  _z.copy(front).negate();
  _x.crossVectors(_y, _z);
  if (_x.lengthSq() < 1e-8) _x.set(1, 0, 0);
  _x.normalize();
  _z.crossVectors(_x, _y);
  joint.position.copy(a);
  joint.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

/** Where the knee goes for a leg from a to c with bones l1 and l2, bending toward `pole`. Pulls c in if it is out of reach. */
export function knee(a, c, l1, l2, pole, out) {
  _u.subVectors(c, a);
  let d = _u.length();
  const max = (l1 + l2) * 0.999;
  const min = Math.abs(l1 - l2) * 1.001 + 1e-4;
  if (d > max || d < min) {
    _u.normalize().multiplyScalar(clamp(d, min, max));
    c.copy(a).add(_u);
    d = clamp(d, min, max);
  }
  _u.divideScalar(d);
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  _w.copy(pole).addScaledVector(_u, -pole.dot(_u));
  if (_w.lengthSq() < 1e-8) _w.set(0, 0, -1);
  _w.normalize();
  return out.copy(a).addScaledVector(_u, k).addScaledVector(_w, h);
}

/**
 * Feet that hold still on the ground while the body travels, and step when it has gone too far.
 * homes: [[x, z], …] where each foot likes to stand, in the body's frame.
 * o: { trigger: how far it may trail before stepping, time: seconds in the air, lift, lead: how far ahead of home it lands
 *      (seconds of travel), max: feet in the air at once, onStep(i, foot, speed) }
 */
export class Feet {
  constructor(homes, o = {}) {
    this.o = { trigger: 0.3, time: 0.3, lift: 0.1, lead: 0.12, max: 1, turn: 0, ...o };
    this.list = homes.map(([x, z], i) => ({ i, x, z, p: V(), from: V(), to: V(), t: 1, dur: 1, air: 0, load: 1, local: V(), h: V() }));
    this.last = -1;
    this.ready = false;
    this.shift = V(); // where the weight is, in the body's frame
  }
  _home(f, a, out) {
    const c = Math.cos(a.yaw);
    const s = Math.sin(a.yaw);
    return out.set(a.pos.x + f.x * c + f.z * s, a.pos.y, a.pos.z - f.x * s + f.z * c);
  }
  /** Height of the ground under a foot; stays near the body's own floor. */
  _ground(a, x, z) {
    const y = a.L?.phys?.floor(x, z, a.pos.y + 0.9, 2.2);
    return y === null || y === undefined ? a.pos.y : y;
  }
  plant(a) {
    for (const f of this.list) {
      this._home(f, a, f.p);
      f.p.y = this._ground(a, f.p.x, f.p.z);
      f.t = 1;
      f.air = 0;
    }
    this.ready = true;
  }
  /** hold: true keeps every foot where it is (kneeling, slamming). */
  update(dt, a, hold = false) {
    const o = this.o;
    if (!this.ready) this.plant(a);
    const sp = Math.hypot(a.vel?.x || 0, a.vel?.z || 0);
    const dur = o.time / (1 + sp * (o.haste ?? 0.18));
    let up = 0;
    for (const f of this.list) if (f.t < 1) up++;
    let worst = null;
    let far = 0;
    for (const f of this.list) {
      this._home(f, a, f.h);
      if (f.t < 1) {
        this._swing(f, dt, a, sp);
        continue;
      }
      f.air = 0;
      const e = Math.hypot(f.p.x - f.h.x, f.p.z - f.h.z);
      if (e > o.trigger * 6 + 2) return this.plant(a); // moved by something other than walking
      const lim = o.trigger * (sp > 0.15 ? 1 : 0.6);
      const bias = this.list.length < 4 && f.i === this.last ? 0.35 : 1;
      if (e * bias > lim && e * bias > far) {
        far = e * bias;
        worst = f;
      }
    }
    if (worst && up < o.max && !hold) {
      worst.from.copy(worst.p);
      worst.to.copy(worst.p);
      worst.t = 0;
      worst.dur = dur;
      worst.v = sp;
      this.last = worst.i;
    }
    this._weight(dt, a);
  }
  _swing(f, dt, a, sp) {
    const o = this.o;
    f.t = Math.min(1, f.t + dt / f.dur);
    const ahead = f.dur * (1 - f.t) + o.lead + (o.trigger * 0.8) / Math.max(sp, 0.6);
    const k = sp > 0.05 ? Math.min(ahead * sp, o.trigger * 1.7 + 0.02) / sp : 0;
    f.to.set(f.h.x + (a.vel?.x || 0) * k, 0, f.h.z + (a.vel?.z || 0) * k);
    if (f.t < 0.7 || f.gy === undefined) f.gy = this._ground(a, f.to.x, f.to.z);
    f.to.y = f.gy;
    const e = smooth(f.t);
    f.p.lerpVectors(f.from, f.to, e);
    f.air = Math.sin(Math.PI * Math.pow(f.t, 0.8));
    f.p.y += f.air * o.lift;
    if (f.t >= 1) {
      f.p.copy(f.to);
      f.air = 0;
      o.onStep?.(f.i, f, f.v);
    }
  }
  _weight(dt, a) {
    const c = Math.cos(a.yaw);
    const s = Math.sin(a.yaw);
    let x = 0;
    let z = 0;
    let w = 0;
    for (const f of this.list) {
      const dx = f.p.x - a.pos.x;
      const dz = f.p.z - a.pos.z;
      f.local.set(dx * c - dz * s, f.p.y - a.pos.y, dx * s + dz * c);
      f.load = damp(f.load, f.t < 1 ? 0 : 1, 14, dt);
      const k = 0.15 + f.load;
      x += f.local.x * k;
      z += f.local.z * k;
      w += k;
    }
    this.shift.x = damp(this.shift.x, x / w, this.o.sway ?? 6, dt);
    this.shift.z = damp(this.shift.z, z / w, this.o.sway ?? 6, dt);
  }
}

const G = 9.8;
const _q = new THREE.Quaternion();
const _r = new THREE.Quaternion();
/**
 * Loose pieces: thrown, spun, bounced, and then lying still. They move in the frame of their parent joint, whose floor is
 * y = 0. A piece is either long (it hangs down its own -y from the origin, `len` metres) or flat (len 0, lies on its y axis).
 */
export class Scrap {
  constructor() {
    this.list = [];
  }
  /** o: { v:[x,y,z], w:[x,y,z] turns in rad/s, len, r: thickness, floor, bounce, onHit } */
  throw(joint, o) {
    const p = {
      joint,
      v: V().fromArray(o.v),
      w: V().fromArray(o.w || [0, 0, 0]),
      len: 0,
      r: 0.02,
      floor: 0,
      bounce: 0.36,
      t: 0,
      hit: 0,
      ...o,
      still: false,
    };
    p.v = V().fromArray(o.v);
    p.w = V().fromArray(o.w || [0, 0, 0]);
    this.list.push(p);
    return p;
  }
  update(dt) {
    let busy = false;
    for (const p of this.list) {
      if (p.still) continue;
      busy = true;
      this._move(p, dt);
    }
    return busy;
  }
  _move(p, dt) {
    const j = p.joint;
    p.t += dt;
    p.v.y -= G * dt;
    j.position.addScaledVector(p.v, dt);
    const s = p.w.length();
    if (s > 0.01) j.quaternion.premultiply(_q.setFromAxisAngle(_x.copy(p.w).divideScalar(s), s * dt));
    if (p.hit) j.quaternion.slerp(this._lying(p), 1 - Math.exp(-dt * Math.min(12, p.hit * 4)));
    _y.set(0, 1, 0).applyQuaternion(j.quaternion);
    const low = Math.min(j.position.y, j.position.y - _y.y * p.len) - p.r - p.floor;
    if (low >= 0) return;
    j.position.y -= low;
    if (p.v.y < -0.4) {
      p.hit++;
      p.onHit?.(p, -p.v.y);
      p.v.y *= -p.bounce;
      p.v.x *= 0.62;
      p.v.z *= 0.62;
      p.w.multiplyScalar(0.45);
    } else {
      p.hit = Math.max(p.hit, 1) + dt * 3;
      p.v.y = 0;
      const k = Math.exp(-dt * 7);
      p.v.x *= k;
      p.v.z *= k;
      p.w.multiplyScalar(k);
      if (p.hit > 5 && Math.abs(p.v.x) + Math.abs(p.v.z) < 0.01) p.still = true;
    }
  }
  /** The nearest way of lying down from how it is now. */
  _lying(p) {
    _y.set(0, 1, 0).applyQuaternion(p.joint.quaternion);
    if (p.len) {
      _z.set(_y.x, 0, _y.z);
      if (_z.lengthSq() < 1e-4) _z.set(1, 0, 0.3);
    } else _z.set(0, _y.y < 0 ? -1 : 1, 0);
    return _r.setFromUnitVectors(_y, _z.normalize()).multiply(p.joint.quaternion);
  }
}

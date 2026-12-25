// Things that come off people and land somewhere else: helmets, corks, guns, a shield. Small rigid lumps with a floor under them.
// They live in the frame of the fall they belong to (its origin and yaw), which also answers where the floor is.
import { square } from './held.js';
import { turnAbout } from './skeleton.js';

/** Where somebody stood when things came apart: an origin and a yaw. Knows the way to the world's floors and walls and back. */
export class Frame {
  constructor(b, a) {
    const r = b.root.position;
    this.b = b;
    this.phys = a?.L?.phys || b.G.level?.phys;
    this.ox = r.x;
    this.oy = r.y;
    this.oz = r.z;
    this.c = Math.cos(b.yaw);
    this.s = Math.sin(b.yaw);
    this.off = [0, 0, 0]; // how far the body's root has moved since
  }
  /** World to this frame. */
  local(x, y, z) {
    const u = x - this.ox;
    const w = z - this.oz;
    return [this.c * u - this.s * w, y - this.oy, this.s * u + this.c * w];
  }
  _frame() {
    const r = this.b.root.position;
    const u = r.x - this.ox;
    const w = r.z - this.oz;
    this.off[0] = this.c * u - this.s * w;
    this.off[1] = r.y - this.oy;
    this.off[2] = this.s * u + this.c * w;
  }
  /** Height of the floor under a point, looking from `up` above it. */
  floorAt(x, y, z, up) {
    if (!this.phys) return 0;
    const f = this.phys.floor(this.ox + this.c * x + this.s * z, this.oz - this.s * x + this.c * z, this.oy + y + up, 9);
    return f === null || f === undefined ? -50 : f - this.oy;
  }
  /** Ray in this frame: returns the hit with its normal turned into the frame, or null. */
  _ray(x, y, z, dx, dz, max) {
    const { c, s } = this;
    const h = this.phys?.ray?.(this.ox + c * x + s * z, this.oy + y, this.oz - s * x + c * z, c * dx + s * dz, 0, -s * dx + c * dz, max);
    if (!h || Math.abs(h.ny) > 0.7) return null;
    _hit.t = h.t;
    _hit.x = c * h.nx - s * h.nz;
    _hit.z = s * h.nx + c * h.nz;
    return _hit;
  }
  /** Turn a loose thing back from a wall. */
  bounce(x, v, r) {
    const l = Math.hypot(v[0], v[2]);
    if (l < 0.4) return;
    const h = this._ray(x[0], x[1], x[2], v[0] / l, v[2] / l, r + l * 0.04);
    if (!h) return;
    const k = v[0] * h.x + v[2] * h.z;
    if (k > 0) return;
    v[0] -= 1.4 * k * h.x;
    v[2] -= 1.4 * k * h.z;
  }
}
const _hit = { t: 0, x: 0, z: 0 };

export class Loose {
  /**
   * half: half sizes [x, y, z], or one number for something that rolls.
   * rest: which of its own axes ends up pointing at the ceiling (0 = x for guns, 2 = z for shields); not used by round things.
   */
  constructor(half, rest = 0, bounce = 0.3) {
    this.round = typeof half === 'number';
    this.h = this.round ? [half, half, half] : half;
    this.rest = rest;
    this.e = bounce;
    this.x = new Float64Array(3);
    this.v = new Float64Array(3);
    this.w = new Float64Array(3);
    this.R = new Float32Array(9);
    this.n = 0;
    this.floor = -50;
    this.wait = 0; // seconds it stays where it was before it goes
    this.still = false;
  }
  start(x, y, z, R, o = 0) {
    this.x.set([x, y, z]);
    for (let i = 0; i < 9; i++) this.R[i] = R[o + i];
  }
  push(x, y, z, wx, wy, wz) {
    this.v.set([x, y, z]);
    this.w.set([wx, wy, wz]);
  }
  step(h, fall) {
    if (this.still || (this.wait -= h) > 0) return;
    const { x, v, w, R } = this;
    v[1] -= 9.8 * h;
    if (this.n++ % 3 === 0) {
      this.floor = fall.floorAt(x[0], x[1], x[2], 0.25);
      fall.bounce(x, v, this.h[2]);
    }
    for (let k = 0; k < 3; k++) x[k] += v[k] * h;
    this._turn(h);
    const high = this.round ? this.h[0] : Math.abs(R[3]) * this.h[0] + Math.abs(R[4]) * this.h[1] + Math.abs(R[5]) * this.h[2];
    const pen = this.floor + high - x[1];
    if (pen <= 0) return;
    x[1] += pen;
    if (v[1] < -0.8) {
      const s = -v[1];
      v[1] = s * this.e;
      for (let k = 0; k < 3; k++) w[k] += (Math.random() - 0.5) * s * (this.round ? 1.5 : 3);
      v[0] *= 0.8;
      v[2] *= 0.8;
    } else v[1] = Math.max(0, v[1]);
    this._rub(h);
  }
  /** In touch with the floor: round things roll, flat ones lie down. */
  _rub(h) {
    const { v, w, R, round } = this;
    const speed = Math.hypot(v[0], v[2]);
    const g = Math.exp(-(round ? 0.75 + 0.3 / (speed + 0.1) : 6) * h);
    v[0] *= g;
    v[2] *= g;
    if (round && speed > 0.12) {
      const k = Math.min(1, 14 * h);
      w[0] += (v[2] / this.h[0] - w[0]) * k;
      w[1] *= 1 - k * 0.3;
      w[2] += (-v[0] / this.h[0] - w[2]) * k;
      return;
    }
    // tip the way that is quickest to lie on
    const a = round ? 1 : this.rest;
    const up = R[3 + a];
    const s = up < 0 ? -1 : 1;
    const lie = round && Math.abs(up) < 0.75 ? -0.35 : 1; // a hat on its side stays on its side
    w[0] += -R[6 + a] * s * lie * 95 * h;
    w[2] += R[a] * s * lie * 95 * h;
    const d = Math.exp(-11 * h);
    for (let k = 0; k < 3; k++) w[k] *= d;
    if (speed < 0.02 && Math.hypot(w[0], w[1], w[2]) < 0.05 && this.n > 60) this.still = true;
  }
  _turn(h) {
    const { w, R } = this;
    const l = Math.hypot(w[0], w[1], w[2]);
    if (l < 1e-4) return;
    // the axis as the thing itself sees it
    const x = (R[0] * w[0] + R[3] * w[1] + R[6] * w[2]) / l;
    const y = (R[1] * w[0] + R[4] * w[1] + R[7] * w[2]) / l;
    const z = (R[2] * w[0] + R[5] * w[1] + R[8] * w[2]) / l;
    turnAbout(R, 0, 0, x, y, z, l * h);
    if (this.n % 20 === 0) square(R);
  }
}

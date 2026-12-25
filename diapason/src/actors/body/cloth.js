// Things that hang: coat tails and aprons on four panel bones, a braid or cape on three, the hat on its head.
import { clamp } from '../../core/util.js';
import { soft } from './pose.js';
import { I, NB } from './rig.js';
import { turnFrom } from './skeleton.js';

const PANELS = [
  [I.skFL, -1, 1, I.thighL],
  [I.skFR, 1, 1, I.thighR],
  [I.skBL, -1, -1, I.thighL],
  [I.skBR, 1, -1, I.thighR],
];

export class Cloth {
  constructor(rig, o = {}) {
    this.rig = rig;
    this.stiff = o.stiff ?? 1; // leather hangs heavier than linen
    this.bow = new Float32Array(4);
    this.vb = new Float32Array(4);
    this.roll = new Float32Array(4);
    this.vr = new Float32Array(4);
    this.tail = new Float32Array(9); // three points in the world
    this.was = new Float32Array(9);
    this.live = false;
    this.ground = undefined; // height of the floor in the world, once somebody is lying on it
    this.lx = this.lz = 0;
  }

  /** vx, vz: speed in the body's space (right, forward); seat: 0..1 sitting. */
  update(dt, sk, vx, vf, seat) {
    this._panels(dt, sk, vx, vf, seat);
    sk.place(I.hat);
    sk.copy(I.hat, I.head);
  }
  _panels(dt, sk, vx, vf, seat) {
    const { R } = sk;
    const step = Math.min(dt, 0.05);
    const h = I.hips * 9;
    const lean = Math.asin(clamp(R[h + 5], -1, 1)); // how far the hips bow: cloth stays plumb while they do
    const k = 130 * this.stiff;
    const drag = 13;
    PANELS.forEach(([bone, s, front, thigh], i) => {
      const o = thigh * 9;
      // how far the thigh points forward and sideways of straight down
      const f = Math.atan2(R[o + 7], R[o + 4]);
      const out = Math.asin(clamp(-R[o + 1] * s, -1, 1));
      // cloth is pushed by the leg on its own side, trails when walking, and lies on the lap when sitting (+ = hem forward)
      const hang = lean - vf * 0.035;
      const leg = f + lean;
      const near = front > 0 ? leg * 0.96 + 0.045 : Math.min(leg, this._calf(sk, thigh) + lean) * 0.94 + 0.09;
      const want = front > 0 ? Math.max(hang, near) : Math.min(hang, near) * (1 - seat) + leg * 0.75 * seat;
      this._gather(sk, bone, front > 0 ? soft(0.7, 1.35, f) : seat);
      const wide = Math.max(0, out - 0.03) * 0.95;
      const side = wide - vx * s * 0.03;
      const n = Math.max(1, Math.ceil(step / 0.02));
      const e = step / n;
      for (let q = 0; q < n; q++) {
        this.vb[i] += ((want - this.bow[i]) * k - this.vb[i] * drag) * e;
        this.bow[i] += this.vb[i] * e;
        this.vr[i] += ((side - this.roll[i]) * k - this.vr[i] * drag) * e;
        this.roll[i] += this.vr[i] * e;
      }
      // cloth may swing away from a leg, but a leg does not go through it
      if (front > 0 ? this.bow[i] < near : this.bow[i] > near && seat < 0.3) {
        this.bow[i] = near;
        this.vb[i] = 0;
      }
      if (this.roll[i] < wide) {
        this.roll[i] = wide;
        this.vr[i] = Math.max(0, this.vr[i]);
      }
      sk.place(bone);
      // a panel lifts at its hem: turning about its top, front ones forward
      turnFrom(R, bone, I.hips, -this.bow[i], 0, -this.roll[i] * s);
    });
  }

  /** How far forward the ankle is, seen from the hip: a heel kicked up behind pushes a long coat before it. */
  _calf(sk, thigh) {
    if ((this.hem ?? 1) > this.rig.T2 * 0.8) return 9;
    const { P } = sk;
    const a = thigh * 3;
    const b = (thigh === I.thighL ? I.footL : I.footR) * 3;
    return Math.atan2(P[a + 2] - P[b + 2], Math.max(0.05, P[a + 1] - P[b + 1]));
  }

  /** A long coat does not stick out past the knees of somebody sitting: it bunches up on the way. */
  _gather(sk, bone, k) {
    if (k < 0.001 && !sk.S) return;
    if (!sk.S) sk.S = new Float32Array(NB * 3).fill(1);
    const { rig } = this;
    const long = rig.B[bone * 3 + 1] - (this.hem ?? 1);
    const fit = clamp((rig.T1 + 0.08 * rig.t) / Math.max(long, 0.01), 0.4, 1);
    sk.S[bone * 3 + 1] = 1 + (fit - 1) * k;
  }

  /** Three points that follow the chest, for braids and capes. to = [px, pz, yaw] of the body in the world. */
  tails(dt, sk, pos, yaw, o) {
    const { rig, tail, was } = this;
    const { P, R, B } = sk;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const b = I.tail1 * 3;
    sk.place(I.tail1);
    const L1 = Math.hypot(B[b + 3] - B[b], B[b + 4] - B[b + 1], B[b + 5] - B[b + 2]);
    const L2 = Math.hypot(B[b + 6] - B[b + 3], B[b + 7] - B[b + 4], B[b + 8] - B[b + 5]);
    // root of the tail in the world
    let ax = pos.x + c * P[b] + s * P[b + 2];
    let ay = pos.y + P[b + 1];
    let az = pos.z - s * P[b] + c * P[b + 2];
    const step = Math.min(dt, 0.05);
    const h = I.chest * 9;
    // behind the back, in the world: cloth may not swing through the chest
    const bx = R[h + 2] * c + R[h + 8] * s;
    const bz = -R[h + 2] * s + R[h + 8] * c;
    if (!this.live) {
      for (let i = 0; i < 3; i++) {
        tail[i * 3] = was[i * 3] = ax + bx * 0.05;
        tail[i * 3 + 1] = was[i * 3 + 1] = ay - L1 * (i + 1);
        tail[i * 3 + 2] = was[i * 3 + 2] = az + bz * 0.05;
      }
      this.live = true;
    }
    const keep = Math.exp(-(o.drag ?? 3.2) * step);
    for (let i = 0; i < 3; i++) {
      const q = i * 3;
      const x = tail[q];
      const y = tail[q + 1];
      const z = tail[q + 2];
      tail[q] += (x - was[q]) * keep;
      tail[q + 1] += (y - was[q + 1]) * keep - 9.8 * step * step;
      tail[q + 2] += (z - was[q + 2]) * keep;
      was[q] = x;
      was[q + 1] = y;
      was[q + 2] = z;
      // keep its length, stay behind the back
      let dx = tail[q] - ax;
      let dy = tail[q + 1] - ay;
      let dz = tail[q + 2] - az;
      const deep = dx * bx + dz * bz;
      const least = o.lift ?? (i + 1) * 0.012;
      if (deep < least) {
        dx += bx * (least - deep);
        dz += bz * (least - deep);
      }
      const l = Math.hypot(dx, dy, dz) || 1e-5;
      const n = i === 0 ? L1 : i === 1 ? L2 : L2 * 0.9;
      const k = n / l;
      dx *= k;
      dy *= k;
      dz *= k;
      if (this.ground !== undefined && ay + dy < this.ground) dy = Math.min(0, this.ground - ay); // it lies where it lands
      tail[q] = ax + dx;
      tail[q + 1] = ay + dy;
      tail[q + 2] = az + dz;
      // turn the bone to point down this piece
      const lx = c * dx - s * dz;
      const lz = s * dx + c * dz;
      const bow = -Math.atan2(-lz, -dy) + this.rest(rig, i);
      const roll = Math.asin(clamp(-lx / n, -1, 1));
      const t = (I.tail1 + i) * 3;
      P[t] = c * (ax - pos.x) - s * (az - pos.z);
      P[t + 1] = ay - pos.y;
      P[t + 2] = s * (ax - pos.x) + c * (az - pos.z);
      turnFrom(R, I.tail1 + i, -1, -bow, o.twist ? Math.atan2(R[h + 2], R[h + 8]) : 0, roll);
      ax += dx;
      ay += dy;
      az += dz;
    }
  }
  /** Lean of each piece in the sculpture itself. */
  rest(rig, i) {
    if (!this._rest) {
      const { B } = rig;
      this._rest = [0, 1, 2].map((k) => {
        const a = (I.tail1 + Math.min(k, 1)) * 3;
        return -Math.atan2(B[a + 5] - B[a + 2], -(B[a + 4] - B[a + 1]));
      });
    }
    return this._rest[i];
  }
}

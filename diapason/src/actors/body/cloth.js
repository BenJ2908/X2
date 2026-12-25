// Things that hang: coat tails and aprons on four panel bones, a braid or cape on three, the hat on its head.
import { clamp, damp } from '../../core/util.js';
import { I } from './rig.js';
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
    const lean = -Math.asin(clamp(-R[h + 5], -1, 1)); // hips bowed forward swing the cloth back to plumb
    const k = 130 * this.stiff;
    const drag = 13;
    PANELS.forEach(([bone, s, front, thigh], i) => {
      const o = thigh * 9;
      // how far the thigh points forward and sideways of straight down
      const f = Math.atan2(R[o + 7], R[o + 4]);
      const out = Math.asin(clamp(-R[o + 1] * s, -1, 1));
      // cloth is pushed by the leg on its own side, trails when walking, and lies on the lap when sitting
      let want = -lean - vf * 0.035;
      const leg = -f - lean;
      if (front > 0) want = Math.max(want, leg * 0.92 - 0.1);
      else want = Math.min(want, leg * 0.92 + 0.12) * (1 - seat) + (leg * 0.75) * seat;
      const side = Math.max(0, out - 0.05) * 0.8 - vx * s * 0.03;
      const n = Math.max(1, Math.ceil(step / 0.02));
      const e = step / n;
      for (let q = 0; q < n; q++) {
        this.vb[i] += ((want - this.bow[i]) * k - this.vb[i] * drag) * e;
        this.bow[i] += this.vb[i] * e;
        this.vr[i] += ((side - this.roll[i]) * k - this.vr[i] * drag) * e;
        this.roll[i] += this.vr[i] * e;
      }
      sk.place(bone);
      // a panel lifts at its hem: turning about its top, front ones forward
      turnFrom(R, bone, I.hips, -this.bow[i], 0, -this.roll[i] * s);
    });
  }

  /** Three points that follow the chest, for braids and capes. to = [px, pz, yaw] of the body in the world. */
  tails(dt, sk, pos, yaw, o) {
    const { rig, tail, was } = this;
    const { P, R, B } = sk;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const b = I.tail1 * 3;
    sk.place(I.tail1);
    const j = [I.tail1, I.tail2, I.tail3];
    const L1 = Math.hypot(B[b + 3] - B[b], B[b + 4] - B[b + 1], B[b + 5] - B[b + 2]);
    const L2 = Math.hypot(B[b + 6] - B[b + 3], B[b + 7] - B[b + 4], B[b + 8] - B[b + 5]);
    const len = [0, L1, L2, L2 * 0.9];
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
    const root = [ax, ay, az];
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
      const k = len[i + 1] / l;
      dx *= k;
      dy *= k;
      dz *= k;
      tail[q] = ax + dx;
      tail[q + 1] = ay + dy;
      tail[q + 2] = az + dz;
      // turn the bone to point down this piece
      const lx = c * dx - s * dz;
      const lz = s * dx + c * dz;
      const n = len[i + 1];
      const bow = -Math.atan2(-lz, -dy) + this.rest(rig, i);
      const roll = Math.asin(clamp(-lx / n, -1, 1));
      const t = j[i] * 3;
      P[t] = c * (ax - pos.x) - s * (az - pos.z);
      P[t + 1] = ay - pos.y;
      P[t + 2] = s * (ax - pos.x) + c * (az - pos.z);
      turnFrom(R, j[i], -1, -bow, o.twist ? Math.atan2(R[h + 2], R[h + 8]) : 0, roll);
      ax += dx;
      ay += dy;
      az += dz;
    }
    void root;
    void damp;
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

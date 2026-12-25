// Walking, running and standing. Feet are planted on the world and stay there until it is their turn to step;
// the body is carried over them. Everything else about a walk (hips, shoulders, arms) follows from the same phase.
import { TAU, clamp, lerp, damp, angleDelta } from '../../core/util.js';
import { ARM, C, LEG, soft } from './pose.js';

const DEG = Math.PI / 180;
const frac = (v) => v - Math.floor(v);

class Foot {
  constructor(side) {
    this.side = side; // -1 left, +1 right
    this.x = this.y = this.z = this.yaw = 0; // the spot on the floor under the ankle when the foot is flat
    this.tx = this.ty = this.tz = this.tyaw = 0; // where it is going
    this.fx = this.fy = this.fz = this.fyaw = this.fbow = 0; // ankle when it left the floor
    this.ax = this.ay = this.az = 0; // ankle now
    this.ayaw = 0;
    this.bow = 0;
    this.air = false;
    this.s = 0; // progress of the step
    this.checked = false;
  }
}

export class Gait {
  constructor(rig, manner = {}) {
    this.rig = rig;
    this.m = manner;
    this.L = new Foot(-1);
    this.R = new Foot(1);
    this.phase = 0; // 0 = left heel strikes, 0.5 = right
    this.vx = this.vz = 0;
    this.v = 0;
    this.fwd = 1; // how much of the movement is forward, and to the right
    this.right = 0;
    this.moving = false;
    this.walk = 0; // 0..1 weights
    this.run = 0;
    this.lean = 0;
    this.drop = 0;
    this.fresh = true;
    this.shift = 0; // weight on the right foot (+) or left (-)
    this.shiftTo = 0.5;
    this.shiftIn = 2 + Math.random() * 4;
    this.t = Math.random() * 100;
    this.onStep = null; // (side, speed) when a foot lands
    this.width = 0.105 * rig.t * (manner.width ?? 1);
    this.toes = manner.toes ?? 0.15;
    this.heel = 0.06 * rig.t;
    this.ball = 0.12 * rig.t;
    this.legs = rig.T1 + rig.T2;
  }

  /** Where the ankle is when the foot stands at a spot, tipped by `bow` (+ on its ball, - on its heel). */
  ankle(f, x, y, z, yaw, bow) {
    const h = this.rig.ankle;
    let a;
    let u;
    if (bow >= 0) {
      a = this.ball - this.ball * Math.cos(bow) + h * Math.sin(bow);
      u = h * Math.cos(bow) + this.ball * Math.sin(bow);
    } else {
      a = -this.heel + this.heel * Math.cos(bow) + h * Math.sin(bow);
      u = h * Math.cos(bow) - this.heel * Math.sin(bow);
    }
    f.ax = x - Math.sin(yaw) * a;
    f.ay = y + u;
    f.az = z - Math.cos(yaw) * a;
    f.ayaw = yaw;
    f.bow = bow;
  }
  /** Put both feet under the body at once (first frame, teleports, getting up). */
  stand(pos, yaw, phys) {
    for (const f of [this.L, this.R]) {
      this.neutral(f, pos, yaw);
      f.x = f.tx;
      f.z = f.tz;
      f.yaw = f.tyaw;
      f.y = f.ty = this.ground(phys, f.tx, f.tz, pos.y);
      f.air = false;
      this.ankle(f, f.x, f.y, f.z, f.yaw, 0);
    }
    this.fresh = false;
    this.moving = false;
    this.px = pos.x;
    this.pz = pos.z;
    this.vx = this.vz = this.v = 0;
  }
  ground(phys, x, z, y) {
    if (!phys) return y;
    const g = phys.floor(x, z, y + 0.45, 1.1);
    return g === null || g === undefined ? y : g;
  }
  /** Target spot of a foot for standing still. */
  neutral(f, pos, yaw) {
    const x = f.side * this.width * (1 + this.crouch * 0.55 || 1);
    const z = this.stagger ? f.side * this.stagger : f.side * 0.018;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    f.tx = pos.x + c * x + s * z;
    f.tz = pos.z - s * x + c * z;
    f.tyaw = yaw - f.side * this.toes;
  }

  /** o: { crouch, stagger (metres the right foot stands back), slow } */
  update(dt, pos, yaw, phys, A, o) {
    this.crouch = o.crouch || 0;
    this.stagger = o.stagger || 0;
    this.t += dt;
    if (this.fresh || Math.hypot(pos.x - this.px, pos.z - this.pz) > 1.2) this.stand(pos, yaw, phys);
    const vx = (pos.x - this.px) / dt;
    const vz = (pos.z - this.pz) / dt;
    this.px = pos.x;
    this.pz = pos.z;
    const ax = this.vx;
    const az = this.vz;
    this.vx = damp(this.vx, vx, 16, dt);
    this.vz = damp(this.vz, vz, 16, dt);
    const v = (this.v = Math.hypot(this.vx, this.vz));
    const sn = Math.sin(yaw);
    const cs = Math.cos(yaw);
    if (v > 0.05) {
      this.fwd = damp(this.fwd, (-this.vx * sn - this.vz * cs) / v, 10, dt);
      this.right = damp(this.right, (this.vx * cs - this.vz * sn) / v, 10, dt);
    }
    // leaning into starts and stops
    const push = ((this.vx - ax) * -sn + (this.vz - az) * -cs) / Math.max(dt, 1e-3);
    this.lean = damp(this.lean, clamp(push * 0.022, -0.16, 0.16), 7, dt);
    this.walk = damp(this.walk, soft(0.1, 0.9, v), 9, dt);
    this.run = damp(this.run, soft(2.1, 3.5, v), 7, dt);
    const go = this.moving ? v > 0.13 : v > 0.24;
    if (go) this._stride(dt, pos, yaw, phys, v);
    else this._settle(dt, pos, yaw, phys);
    this.moving = go;
    this._feet(pos, yaw, A);
    this._body(dt, A, o);
  }

  /** Length of a full cycle (two steps) and the share of it a foot spends on the floor. */
  get stride() {
    const v = this.v;
    const t = this.rig.legLen / 0.785;
    const side = Math.abs(this.right);
    const back = Math.max(0, -this.fwd);
    const k = (1 - 0.32 * side * side) * (1 - 0.25 * back) * (1 - 0.18 * this.crouch) * (this.m.stride ?? 1);
    return (0.66 + 0.5 * v) * t * k;
  }
  _stride(dt, pos, yaw, phys, v) {
    const L = this.stride;
    const duty = lerp(0.62, 0.37, this.run);
    this.duty = duty;
    const { vx, vz } = this;
    const dx = vx / v;
    const dz = vz / v;
    if (!this.moving) {
      // set off with whichever foot is in the air already, or the one that is further behind
      const l = (this.L.x - pos.x) * dx + (this.L.z - pos.z) * dz;
      const r = (this.R.x - pos.x) * dx + (this.R.z - pos.z) * dz;
      const first = this.L.air ? this.L : this.R.air ? this.R : l < r ? this.L : this.R;
      const at = duty + (first.air ? first.s : 0) * (1 - duty);
      this.phase = frac(first === this.L ? at : at + 0.5);
    }
    this.phase = frac(this.phase + (v * dt) / L);
    const reach = duty * L * 0.5 - 0.05 * this.fwd * this.rig.t;
    const strike = this.fwd >= 0 ? lerp(-21, -7, this.run) * DEG * this.fwd : 14 * DEG * -this.fwd;
    const off = (this.fwd > 0 ? lerp(34, 46, this.run) * this.fwd : 0) * DEG + 0.12;
    const cs = Math.cos(yaw);
    const sn = Math.sin(yaw);
    for (const f of [this.L, this.R]) {
      const ph = frac(this.phase + (f.side > 0 ? 0.5 : 0));
      if (ph < duty) {
        if (f.air) this._land(f, phys, pos);
        const s = ph / duty;
        this.ankle(f, f.x, f.y, f.z, f.yaw, strike * (1 - soft(0, 0.15, s)) + off * soft(0.52, 1, s) ** 1.3);
        continue;
      }
      const s = (ph - duty) / (1 - duty);
      if (!f.air) this._lift(f);
      f.s = s;
      const rem = ((1 - ph) * L) / v;
      const w = f.side * this.width * lerp(1, 0.72, this.run);
      f.tx = pos.x + vx * rem + dx * reach + cs * w;
      f.tz = pos.z + vz * rem + dz * reach - sn * w;
      f.tyaw = yaw - f.side * this.toes * lerp(1, 0.4, this.run);
      if (!f.checked || (f.checked === 1 && s > 0.62)) {
        f.ty = this.ground(phys, f.tx, f.tz, pos.y);
        f.checked = (f.checked || 0) + 1;
      }
      this._swing(f, s, strike, lerp(0.045, 0.15, this.run) * this.rig.t + 0.02, lerp(26, 44, this.run) * DEG * Math.max(0, this.fwd));
    }
  }
  _lift(f) {
    f.air = true;
    f.s = 0;
    f.checked = 0;
    f.fx = f.ax;
    f.fy = f.ay;
    f.fz = f.az;
    f.fyaw = f.ayaw;
    f.fbow = f.bow;
  }
  _land(f, phys, pos) {
    f.air = false;
    f.x = f.tx;
    f.z = f.tz;
    f.y = this.ground(phys, f.x, f.z, pos.y);
    f.yaw = f.tyaw;
    this.onStep?.(f.side, this.v);
  }
  /** Carry a foot from where it was lifted to where it will land. */
  _swing(f, s, bow, lift, trail) {
    this.ankle(f, f.tx, f.ty, f.tz, f.tyaw, bow);
    const e = s < 0 ? 0 : s * s * (3 - 2 * s) * 0.75 + s * 0.25;
    const up = Math.sin(Math.PI * Math.min(1, s) ** 0.85);
    // toes trail behind on the way up and rise again before the heel goes down
    const b = lerp(f.fbow, bow, soft(0, 0.85, s)) + trail * Math.sin(Math.PI * Math.min(1, s * 1.7)) * (s < 0.6 ? 1 : 0);
    f.ax = lerp(f.fx, f.ax, e);
    f.az = lerp(f.fz, f.az, e);
    f.ay = lerp(f.fy, f.ay, soft(0, 1, s)) + lift * up + Math.max(0, f.ty - f.fy + 0.1) * 0.5 * up;
    f.ayaw = f.fyaw + angleDelta(f.fyaw, f.tyaw) * e;
    f.bow = b;
  }
  /** Standing: finish the step in the air, then shuffle until both feet are under the body again. */
  _settle(dt, pos, yaw, phys) {
    const speed = 3.4 * (this.m.tempo ?? 1);
    let busy = false;
    for (const f of [this.L, this.R]) {
      if (!f.air) continue;
      busy = true;
      this.neutral(f, pos, yaw);
      if (!f.checked) {
        f.ty = this.ground(phys, f.tx, f.tz, pos.y);
        f.checked = 1;
      }
      f.s = Math.min(1, f.s + dt * speed);
      this._swing(f, f.s, 0, 0.045 * this.rig.t, 0);
      if (f.s >= 1) this._land(f, phys, pos);
    }
    if (busy) return;
    let worst = null;
    let most = 1;
    for (const f of [this.L, this.R]) {
      this.ankle(f, f.x, f.y, f.z, f.yaw, damp(f.bow, 0, 14, dt));
      this.neutral(f, pos, yaw);
      const d = Math.hypot(f.x - f.tx, f.z - f.tz) / 0.085 / this.rig.t;
      const a = Math.abs(angleDelta(f.yaw, f.tyaw)) / 0.42;
      const need = Math.max(d, a, (d + a) * 0.7);
      if (need > most) {
        most = need;
        worst = f;
      }
    }
    if (worst) this._lift(worst);
  }

  /** Ankles into the body's own space. */
  _feet(pos, yaw, A) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    for (const f of [this.L, this.R]) {
      const o = f.side > 0 ? LEG : 0;
      const dx = f.ax - pos.x;
      const dz = f.az - pos.z;
      A[C.footXL + o] = c * dx - s * dz;
      A[C.footYL + o] = f.ay - pos.y;
      A[C.footFL + o] = -(s * dx + c * dz);
      A[C.footBowL + o] = f.bow;
      A[C.footYawL + o] = angleDelta(yaw, f.ayaw);
      A[C.kneeL + o] = 0;
    }
  }

  /** Hips, back, shoulders and arms. */
  _body(dt, A, o) {
    const { m, walk: w, run: r } = this;
    const t = this.rig.t;
    const f = this.phase * TAU;
    const mid = f - 0.31 * TAU; // left foot carries the weight
    const sway = m.sway ?? 1;
    const bounce = m.bounce ?? 1;
    const side = Math.cos(mid);
    this._shift(dt);
    const idle = (1 - w) * (o.still ? 0.3 : 1) * (m.still ?? 1);
    const sh = this.shift * idle;
    const crouch = this.crouch;
    // hips
    const walkBob = 0.02 * Math.cos(2 * f - 4 * Math.PI * 0.31) - 0.018;
    const runBob = 0.04 * Math.cos(2 * f - 4 * Math.PI * 0.44) - 0.055;
    A[C.hipX] = (-0.02 * sway * side * w * (1 - 0.5 * r) + 0.03 * sh) * t;
    A[C.hipY] = (w * lerp(walkBob, runBob, r) * bounce - 0.012 - Math.abs(sh) * 0.006 - crouch * 0.33) * t;
    A[C.hipF] = (0.012 * w + 0.03 * r - crouch * 0.05) * t;
    const turn = clamp(Math.atan2(-this.right, Math.max(0.25, Math.abs(this.fwd))) * Math.sign(this.fwd + 0.15), -0.75, 0.75) * w * 0.75;
    const hy = -0.1 * Math.cos(f) * w * (1 + 0.5 * r) * Math.sign(this.fwd + 0.2);
    A[C.hipYaw] = hy + turn + sh * 0.07;
    A[C.hipRoll] = 0.055 * sway * side * w * (1 - 0.4 * r) - sh * 0.055;
    A[C.hipBow] = 0.05 * r + crouch * 0.28 + this.lean * 0.3;
    // back: turns against the hips, leans into the run
    const back = Math.max(0, -this.fwd) * w;
    const bow = 0.035 * w + 0.15 * r + this.lean * 0.7 + crouch * 0.24 - back * 0.07;
    A[C.spBow] = bow * 0.55;
    A[C.chBow] = bow * 0.45;
    A[C.spYaw] = -hy * 0.8 - turn * 0.55;
    A[C.chYaw] = -hy * 0.95 - turn * 0.45 - sh * 0.05;
    A[C.spRoll] = -A[C.hipRoll] * 0.6 + sh * 0.01;
    A[C.chRoll] = -A[C.hipRoll] * 0.75;
    A[C.nkBow] = A[C.nkYaw] = A[C.nkRoll] = A[C.hdBow] = A[C.hdYaw] = 0;
    A[C.hdRoll] = 0;
    A[C.shrugL] = A[C.shrugR] = 0.02 * r + crouch * 0.02;
    A[C.pushL] = A[C.pushR] = crouch * 0.1;
    // arms swing against the legs; elbows fold for a run
    const swing = Math.cos(f) * (m.arms ?? 1);
    const e = m.elbows ?? 0.15;
    for (const s of [-1, 1]) {
      const q = s > 0 ? ARM : 0;
      const a = swing * s * (this.fwd < -0.2 ? -0.6 : 1); // + forward
      const wf = 0.27 * a * w;
      A[C.outL + q] = lerp(0.1 + e * 0.35 - Math.max(0, wf) * 0.35, 0.02 - Math.max(0, a) * 0.2, r);
      A[C.upL + q] = lerp(-0.945 + e * 0.12 + Math.abs(wf) * 0.16 + Math.max(0, wf) * 0.2, -0.45 + Math.max(0, a) * 0.2, r) + crouch * 0.12;
      A[C.fwdL + q] = lerp(0.07 + wf, 0.2 + 0.36 * a, r) + crouch * 0.12;
      A[C.bendL + q] = 0.08;
      A[C.tiltL + q] = 0;
      A[C.twistL + q] = lerp(0.25, 0.1, r);
      A[C.swingL + q] = e * 0.9 + 0.1 * r;
      A[C.curlL + q] = lerp(0.36, 0.85, r);
      A[C.indexL + q] = lerp(0.28, 0.8, r);
      A[C.thumbL + q] = lerp(0.25, 0.6, r);
    }
    for (let i = C.jaw; i <= C.worry; i++) A[i] = 0;
  }
  /** Weight goes from one foot to the other every few seconds. */
  _shift(dt) {
    if ((this.shiftIn -= dt) < 0) {
      this.shiftIn = 3 + Math.random() * 6;
      this.shiftTo = Math.random() < 0.2 ? (Math.random() - 0.5) * 0.4 : (this.shiftTo > 0 ? -1 : 1) * (0.6 + Math.random() * 0.4);
    }
    this.shift = damp(this.shift, this.shiftTo, 1.5, dt);
  }
}

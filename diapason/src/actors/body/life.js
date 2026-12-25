// Everything a living thing does without deciding to: breathing, blinking, looking about, moving its mouth, giving when it is hit.
import { clamp, damp, noise1 } from '../../core/util.js';
import { ARM, C, soft } from './pose.js';

const rnd = (a, b) => a + Math.random() * (b - a);

/** Damped spring in place: s = [x, v]. */
const spring = (s, to, k, d, dt) => {
  s[1] += ((to - s[0]) * k - s[1] * d) * dt;
  s[0] += s[1] * dt;
  return s[0];
};

export class Life {
  constructor(b) {
    this.b = b;
    this.t = rnd(0, 60);
    this.seed = Math.floor(rnd(0, 1e5));
    this.breath = rnd(0, 6);
    this.puff = 0; // out of breath
    this.blinkIn = rnd(0.5, 4);
    this.blinkT = 9;
    // where head and eyes point, in the body's space
    this.yaw = 0;
    this.bow = 0;
    this.vYaw = 0;
    this.vBow = 0;
    this.eyeYaw = 0;
    this.eyeBow = 0;
    this.dartIn = 1;
    this.dartX = this.dartY = 0;
    this.wantYaw = 0;
    this.wantBow = 0;
    // knocks: back, twist and side bend of the trunk; nod, turn and tilt of the head; give in the knees; shift of the hips; arms
    this.hit = Array.from({ length: 12 }, () => [0, 0]);
    this.jaw = 0;
    this.say = 0;
    this.sayIn = 0;
    this.stress = 0;
    this.flash = 0;
    this.mood = rnd(-1, 1);
  }

  /** A knock from `dir` (body space: x right, z back) of strength k at a body part. */
  knock(x, y, z, k, part) {
    const h = this.hit;
    const side = Math.random() < 0.5 ? -1 : 1;
    if (part === 'head') {
      h[3][1] += -z * 5.5 * k; // pushed back: chin up
      h[4][1] += (x || side * 0.4) * 6 * k;
      h[5][1] += x * 5 * k;
      h[0][1] += -z * 1.4 * k;
    } else if (part === 'leg') {
      h[6][1] += 1.6 * k;
      h[2][1] += side * 2.2 * k;
      h[0][1] += 2 * k;
    } else {
      h[0][1] += -z * 3.6 * k + 0.3 * k;
      h[1][1] += (part === 'arm' ? 4.5 : 2.4) * side * k;
      h[2][1] += x * 3.2 * k;
      h[3][1] += z * 2.6 * k; // the head stays behind
      h[5][1] += -x * 2.4 * k;
      h[6][1] += 0.5 * k;
    }
    h[7][1] += x * 0.7 * k;
    h[8][1] += z * 0.7 * k;
    h[9][1] += (2.5 + Math.random() * 2) * k; // arms fly out
    h[10][1] += side * 3 * k;
    void y;
    this.blinkT = 0;
    this.stress = 1;
    this.flash = Math.min(1, 0.5 + k * 0.5);
  }

  update(dt, a, P) {
    const { b } = this;
    this.t += dt;
    this._springs(dt);
    this._breathe(dt, P);
    this._gaze(dt, a);
    this._blink(dt);
    if (b.empty) return;
    this._mouth(dt, a, P);
    this.stress = damp(this.stress, a.aiming ? 0.45 : 0, 1.4, dt);
    P[C.browL] += this.stress * -0.7 + b.browRest + 0.25 * noise1(this.t * 0.6, this.seed);
    P[C.browR] += this.stress * -0.7 + b.browRest + 0.25 * noise1(this.t * 0.55, this.seed + 9);
    P[C.worry] += this.stress * -0.5;
    b.squint = Math.max(this.stress * 0.5, a.aiming ? 0.6 : 0);
  }
  _springs(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const e = dt / n;
    for (let i = 0; i < n; i++) {
      this.hit.forEach((s, j) => spring(s, 0, j < 3 ? 150 : j < 6 ? 190 : 120, j < 3 ? 13 : j < 6 ? 14 : 12, e));
    }
    const u = this.b.u.uFlash.value;
    this.flash = Math.max(0, this.flash - dt * 7.5);
    u.w = this.flash * this.flash * 0.5;
  }
  /** Chest, shoulders and a little sway, on top of everything. */
  _breathe(dt, P) {
    const { b, hit: h } = this;
    const run = b.gait.run;
    this.puff = clamp(this.puff + (run > 0.5 ? dt * 0.12 : -dt * 0.09), 0, 1);
    if (!b.empty) {
      this.breath += dt * (1.35 + this.puff * 3.4) * (b.asleep ? 0.75 : 1);
      const s = Math.sin(this.breath);
      const k = (0.5 + 1.5 * this.puff + (b.asleep ? 0.9 : 0)) * (b.m.breath ?? 1);
      P[C.spBow] -= 0.012 * s * k;
      P[C.chBow] -= 0.016 * s * k;
      P[C.hdBow] += 0.02 * s * k;
      P[C.shrugL] += 0.022 * s * k;
      P[C.shrugR] += 0.022 * s * k;
      P[C.hipY] += 0.0012 * s * k;
    }
    // nothing alive stands quite still
    const t = this.t * (b.m.jitter ? 2.6 : 1);
    const w = (b.empty ? 0.5 : 0.8) + (b.m.jitter || 0);
    P[C.spRoll] += 0.012 * w * noise1(t * 0.42, this.seed + 1);
    P[C.chYaw] += 0.022 * w * noise1(t * 0.35, this.seed + 2);
    P[C.spBow] += 0.01 * w * noise1(t * 0.38, this.seed + 3);
    P[C.hdRoll] += (b.m.tilt ?? 0) + 0.035 * w * noise1(t * 0.3, this.seed + 4);
    // knocks
    P[C.spBow] += h[0][0] * 0.55;
    P[C.chBow] += h[0][0] * 0.45;
    P[C.chYaw] += h[1][0];
    P[C.spRoll] += h[2][0];
    P[C.hdBow] += h[3][0];
    P[C.hdYaw] -= h[4][0];
    P[C.hdRoll] += h[5][0];
    b.nudge[0] = h[7][0];
    b.nudge[1] = -Math.abs(h[6][0]);
    b.nudge[2] = h[8][0];
    for (let q = 0; q <= ARM; q += ARM) {
      P[C.outL + q] += h[9][0] * 0.4;
      P[C.upL + q] += Math.abs(h[9][0]) * 0.4;
      P[C.fwdL + q] += h[9][0] * 0.3 + h[10][0] * (q ? 0.1 : -0.1);
    }
  }

  // ---- eyes ---------------------------------------------------------------------------------------------
  _gaze(dt, a) {
    const { b } = this;
    const p = a.look;
    let yaw = 0;
    let bow = 0.04;
    const asleep = b.asleep;
    if (p && !asleep) {
      const r = b.root;
      const dx = p.x - r.position.x;
      const dz = p.z - r.position.z;
      const c = Math.cos(b.yaw);
      const s = Math.sin(b.yaw);
      const x = c * dx - s * dz;
      const f = -(s * dx + c * dz);
      yaw = Math.atan2(-x, f);
      const up = p.y - (r.position.y + b.headY);
      bow = -Math.atan2(up, Math.max(0.35, Math.hypot(x, f)));
      if (Math.abs(yaw) > 2.3) yaw = yaw > 0 ? 0.9 : -0.9; // nearly behind: a glance over the shoulder
    } else if (!asleep) {
      // nothing in particular
      yaw = 0.42 * noise1(this.t * 0.17, this.seed + 5) * (b.gait.walk > 0.5 ? 0.35 : 1);
      bow = 0.05 + 0.1 * noise1(this.t * 0.2, this.seed + 6);
    }
    yaw = clamp(yaw, -1.3, 1.3);
    bow = clamp(bow, -0.7, 0.8);
    this.wantYaw = yaw;
    this.wantBow = bow;
    // small jumps of the eyes
    this.dartIn -= dt * (1 + (b.m.jitter || 0) * 2);
    if (this.dartIn < 0) {
      this.dartIn = p ? rnd(0.6, 2.4) : rnd(0.7, 3);
      const k = p ? 0.045 : 0.2;
      this.dartX = rnd(-k, k);
      this.dartY = rnd(-k, k) * 0.5;
      if (Math.random() < 0.3) this.blinkT = 0;
    }
    // the head follows like something with weight; empties take a moment to remember they have one
    const k = b.empty ? 26 : 62 * (b.m.quick ?? 1);
    const d = 2 * Math.sqrt(k) * (b.empty ? 1.05 : 0.86);
    const n = Math.max(1, Math.ceil(dt / 0.02));
    const e = dt / n;
    if (b.empty) {
      this.lagYaw = damp(this.lagYaw ?? yaw, yaw, 5, dt);
      this.lagBow = damp(this.lagBow ?? bow, bow, 5, dt);
      yaw = this.lagYaw;
      bow = this.lagBow;
    }
    // the last few degrees are left to the eyes
    const hy = yaw * (b.empty ? 1 : 0.86);
    const hb = bow * (b.empty ? 1 : 0.8);
    for (let i = 0; i < n; i++) {
      this.vYaw += ((hy - this.yaw) * k - this.vYaw * d) * e;
      this.yaw += this.vYaw * e;
      this.vBow += ((hb - this.bow) * k - this.vBow * d) * e;
      this.bow += this.vBow * e;
    }
    const ey = clamp(this.wantYaw + this.dartX - this.yaw, -0.44, 0.44);
    const eb = clamp(this.wantBow + this.dartY - this.bow, -0.3, 0.32);
    this.eyeYaw = damp(this.eyeYaw, ey, 34, dt);
    this.eyeBow = damp(this.eyeBow, eb, 34, dt);
  }
  _blink(dt) {
    const { b } = this;
    if ((this.blinkIn -= dt) < 0) {
      this.blinkIn = rnd(1.6, 5.5) / (b.m.blink ?? 1);
      this.blinkT = 0;
    }
    this.blinkT += dt;
    const t = this.blinkT;
    b.blink = soft(0, 0.05, t) * (1 - soft(0.075, 0.19, t));
  }

  // ---- speech ---------------------------------------------------------------------------------------------
  _mouth(dt, a, P) {
    let open = 0;
    if (a.talking) {
      this.sayIn -= dt;
      if (this.sayIn < 0) {
        // syllables: mostly short, some held, now and then a stop for breath
        const r = Math.random();
        this.sayIn = r < 0.12 ? rnd(0.12, 0.3) : rnd(0.07, 0.17);
        this.say = r < 0.12 ? 0 : this.say > 0.12 ? rnd(0.02, 0.09) : rnd(0.13, 0.36);
        if (Math.random() < 0.1) this.lift = 1;
      }
      open = this.say;
      this.lift = damp(this.lift || 0, 0, 2.2, dt);
      P[C.browL] += this.lift * 0.9;
      P[C.browR] += this.lift * 0.8;
      P[C.hdBow] += 0.045 * noise1(this.t * 2.6, this.seed + 7) - this.lift * 0.05;
      P[C.hdYaw] += 0.05 * noise1(this.t * 1.7, this.seed + 8);
      P[C.hdRoll] += 0.04 * noise1(this.t * 1.3, this.seed + 10);
    } else this.say = this.lift = 0;
    this.jaw = damp(this.jaw, open, 26, dt);
    P[C.jaw] = Math.max(P[C.jaw], this.jaw);
  }
}

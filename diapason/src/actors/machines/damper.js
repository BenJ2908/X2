// DAMPER. The Quiet's silence machine: a great felt bell turning under a parasol of ribs, on a tripod of pistons, 2.4 m tall.
//
// Reads from the actor
//   speed          walks on its three pistons, one foot at a time. Looks right up to about 1.4 m/s
//   aiming         true parts the curtains, opens the eye and holds the bell still, facing aim()
// open             0..1 or null. Set body.open yourself to drive the eyelids; null (default) follows `aiming`
// aim(yaw, pitch)  the bell turns so that the eye faces that way. With nobody aiming it turns slowly like a lighthouse
// play('pulse')    one beat of silence: the hem draws in, then snaps out. The snap is at body.PULSE_AT (0.62) of 1.3 s
// play('alert')    ribs flick up, eye goes wide (0.8 s); play('stagger') lurches, eye shut (1.2 s)
// Parts for rayHit head (the eye, only while more than a third open), body (felt), leg (pistons)
// eyeOpen          0..1, how open it is right now
// muzzle/head      the eye. Sound is thinnest within `quiet` metres (8) of it
// fall             the crown lets go: the felt drops round the tripod like a curtain, ribs sag, legs sink. 2.4 s
// size             { radius: 0.62, height: 2.4 }
import * as THREE from 'three';
import { Spring, clamp, damp, noise1, smooth, wrapAngle } from '../../core/util.js';
import { Machine } from './machine.js';
import { Feet, point } from './limbs.js';
import { HIP, HUB, RIBS, RING, TRIPOD, buildDamper } from './damper-model.js';

const V = () => new THREE.Vector3();
const _h = V();
const _f = V();
const _b = V();
const _o = V();
const ANKLE = 0.118;

export class Damper extends Machine {
  static size = { radius: 0.62, height: 2.4 };
  constructor(G) {
    super(G, 'damper', buildDamper, { height: 2.4, shadow: 0.95, reach: 1.35 });
    const leg = (joint, y0, y1) => ({ part: 'leg', joint, a: [0, y0, 0], b: [0, y1, 0], r: 0.055 });
    this.eyeShape = { part: 'head', joint: 'eye', a: [0, 0, 0.02], r: 0.175 };
    this.cloth = [
      { part: 'body', joint: 'bell', a: [0, 0.1, 0], b: [0, 0.42, 0], r: 0.43 },
      { part: 'body', joint: 'bell', a: [0, 0.0, 0], r: 0.5 },
      { part: 'body', joint: 'bell', a: [0, 0.6, 0], b: [0, 1.12, 0], r: 0.22 },
    ];
    this.shapes = [
      this.eyeShape,
      ...this.cloth,
      { part: 'body', joint: 'para', a: [0, 0.02, 0], r: 0.24 },
      ...TRIPOD.flatMap((_, i) => [leg(`bar${i}`, 0, -0.5), leg(`rod${i}`, 0, 0.4), { part: 'leg', joint: `foot${i}`, a: [0, 0.05, 0], r: 0.09 }]),
    ];
    this.broad = 1.5;
    this.clips = { pulse: { dur: 1.3 }, alert: { dur: 0.8 }, stagger: { dur: 1.2 } };
    this.open = null;
    this.eyeOpen = 0;
    this.PULSE_AT = 0.62;
    this.quiet = 8;
    this.feet = new Feet(
      TRIPOD.map((a) => [Math.sin(a) * 0.56, Math.cos(a) * 0.56]),
      { trigger: 0.24, time: 0.44, lift: 0.13, lead: 0.1, sway: 5, haste: 0.35, onStep: (i, f, v) => this._stepped(f, v) },
    );
    this.turn = this.t;
    this.rate = 0.5;
    this.spin = 0;
    this.hemYaw = new Spring(34, 4.5, this.turn);
    this.hem = new Spring(70, 7, 1);
    this.lift = new Spring(90, 9);
    this.sway = { x: new Spring(38, 4), z: new Spring(38, 4) };
    this.fold = new Spring(110, 8);
    this.ribs = Array.from({ length: RIBS }, () => new Spring(60, 6));
    this.tip = { x: new Spring(60, 9), z: new Spring(60, 9) };
    this.v0 = V();
    this.acc = V();
    this.snapped = true;
  }
  onPlay(c) {
    if (c.name === 'pulse') this.snapped = false;
    if (c.name === 'alert') this.fold.kick(-7);
  }

  animate(dt, a) {
    this._stand(dt, a);
    this._turn(dt, a);
    this._eye(dt, a);
    this._cloth(dt);
    this._parasol(dt);
  }

  // ---- legs --------------------------------------------------------------------------------
  /** Hub over the feet, swaying toward the ones that carry it, and three pistons making up the difference. */
  _stand(dt, a) {
    const { j, feet } = this;
    feet.update(dt, a);
    const c = Math.cos(a.yaw);
    const n = Math.sin(a.yaw);
    const vx = a.vel.x * c - a.vel.z * n;
    const vz = a.vel.x * n + a.vel.z * c;
    if (dt > 0) {
      this.acc.lerp(_o.set((vx - this.v0.x) / dt, 0, (vz - this.v0.z) / dt).clampLength(0, 9), 1 - Math.exp(-dt * 12));
      this.v0.set(vx, 0, vz);
    }
    const k = this.in('stagger');
    const buckle = k >= 0 ? Math.sin(Math.PI * Math.min(1, k * 1.15)) : 0;
    let up = 0;
    for (const f of feet.list) up = Math.max(up, f.air);
    j.hub.position.set(
      feet.shift.x * 0.75 - vx * 0.03,
      HUB + Math.sin(this.t * 0.9) * 0.012 - up * 0.035 - buckle * 0.24 + this.sink.x * 0.35,
      feet.shift.z * 0.75 - vz * 0.03,
    );
    this.tip.x.target = feet.shift.z * -0.35 + clamp(vz * 0.05, -0.12, 0.12) + buckle * 0.2;
    this.tip.z.target = feet.shift.x * 0.35 - clamp(vx * 0.05, -0.12, 0.12) + buckle * 0.16 * Math.sin(this.t * 9);
    j.hub.rotation.set(this.tip.x.step(dt) + this.lean.x.x * 0.6, 0, this.tip.z.step(dt) + this.lean.z.x * 0.6);
    this._legs();
  }
  _legs() {
    const { j, feet } = this;
    j.hub.updateMatrix();
    for (let i = 0; i < 3; i++) {
      const s = Math.sin(TRIPOD[i]);
      const c = Math.cos(TRIPOD[i]);
      const p = feet.list[i];
      _h.set(s * HIP, -0.03, c * HIP).applyMatrix4(j.hub.matrix);
      _f.copy(p.local);
      j[`foot${i}`].position.copy(_f);
      j[`foot${i}`].rotation.x = -p.air * 0.35;
      _f.y += ANKLE;
      _o.set(s, 0.2, c);
      point(j[`bar${i}`], _h, _f, _o);
      _b.copy(_f).multiplyScalar(2).sub(_h);
      point(j[`rod${i}`], _f, _b, _o);
    }
  }
  _stepped(f) {
    this.tip.x.kick(-f.local.z * 0.5);
    this.tip.z.kick(f.local.x * 0.5);
    this.G.audio?.at?.('damper_step', f.p, { vol: 0.5, range: 14 });
  }

  // ---- bell --------------------------------------------------------------------------------
  /** Round and round like a lighthouse, until there is somebody to look at. */
  _turn(dt, a) {
    const { j } = this;
    const on = a.aiming || this.aimed > 0;
    const want = on ? clamp(wrapAngle(this.aimYaw(a) - this.turn) * 4.5, -3.2, 3.2) : 0.5;
    this.rate = damp(this.rate, want, on ? 7 : 1.4, dt);
    this.turn += this.rate * dt;
    this.hemYaw.target = this.turn;
    this.hemYaw.step(dt);
    j.bell.rotation.y = this.turn;
    j.hem.rotation.y = clamp(this.hemYaw.x - this.turn, -0.7, 0.7);
  }
  _eye(dt, a) {
    const { j } = this;
    const p = this.in('pulse');
    let want = this.open ?? (a.aiming ? 1 : 0);
    if (this.in('stagger') >= 0) want = 0;
    if (this.in('alert') >= 0) want = Math.max(want, 1);
    if (p >= 0 && p < 0.477) want = Math.max(want, 0.55);
    this.eyeOpen = damp(this.eyeOpen, want, want > this.eyeOpen ? 6 : 11, dt);
    if (this.eyeOpen < 0.004) this.eyeOpen = 0;
    const o = this.eyeOpen;
    this.eyeShape.off = o < 0.34;
    const part = smooth(o * 1.3) * 0.66;
    j.drL.rotation.y = part;
    j.drR.rotation.y = -part;
    const quake = 1 + 0.02 * noise1(this.t * 13, 4) * (p >= 0 ? 6 : 1);
    j.eye.position.z = j.eye.rest.z - 0.085 * smooth(o);
    const err = a.aiming ? clamp(wrapAngle(this.aimYaw(a) - this.turn), -0.4, 0.4) : 0;
    j.eye.rotation.set((this.aimed > 0 ? clamp(this.look.pitch, -0.5, 0.45) : 0) * o, err * o, 0);
    j.lidU.rotation.x = 0.04 + 1.05 * smooth(o * 1.05 - 0.05) * quake;
    j.lidL.rotation.x = -0.04 - 0.92 * smooth(o * 1.05 - 0.05) * quake;
    const g = p >= 0 ? (p < 0.477 ? 1 + 2.4 * (p / 0.477) : 3.4 * (1 - p)) : 1;
    this.u.uGlow.value = damp(this.u.uGlow.value, g * (0.7 + 0.3 * o) + this.flash, 14, dt);
  }

  // ---- cloth and ribs ----------------------------------------------------------------------
  _cloth(dt) {
    const { j } = this;
    const p = this.in('pulse');
    const calm = Math.sin(this.t * 1.15);
    this.hem.target = 1 + calm * 0.03;
    this.lift.target = 0.012 * calm;
    if (p >= 0 && p < 0.477) {
      const g = smooth(p / 0.477);
      this.hem.target = 1 - 0.34 * g;
      this.lift.target = 0.1 * g;
    } else if (p >= 0 && !this.snapped) {
      this.snapped = true;
      this.hem.kick(9.5);
      this.lift.kick(1.3);
      this.fold.kick(-11);
    }
    this.hem.step(dt);
    this.lift.step(dt);
    // the whole weight of felt trails behind what the legs are doing
    this.sway.x.target = -this.acc.x * 0.016 - this.v0.x * 0.055;
    this.sway.z.target = -this.acc.z * 0.016 - this.v0.z * 0.055;
    const sx = this.sway.x.step(dt) + this.lean.z.x * 0.5;
    const sz = this.sway.z.step(dt) - this.lean.x.x * 0.5;
    const c = Math.cos(this.turn);
    const n = Math.sin(this.turn);
    const s = clamp(this.hem.x, 0.55, 1.5);
    j.hem.scale.set(s, 1, s);
    j.hem.position.set(sx * c - sz * n, RING.hem + this.lift.x, sx * n + sz * c);
    const m = 1 + (s - 1) * 0.32;
    j.cape1.scale.set(m, 1, m);
    j.cape1.position.set(j.hem.position.x * 0.3, RING.mid + this.lift.x * 0.35, j.hem.position.z * 0.3);
  }
  _parasol(dt) {
    const { j } = this;
    const p = this.in('pulse');
    const al = this.in('alert');
    this.spin -= dt * (0.32 + (p >= 0 ? 1.6 * p : 0));
    j.para.rotation.y = this.spin;
    this.fold.target =
      Math.sin(this.t * 1.15 + 0.8) * 0.045 + (p >= 0 && p < 0.477 ? 0.62 * smooth(p / 0.477) : 0) + (al >= 0 ? -0.35 * (1 - al) : 0);
    if (this.in('stagger') >= 0) this.fold.target = 0.4;
    this.fold.step(dt);
    const tx = j.hub.rotation.x;
    const tz = j.hub.rotation.z;
    for (let i = 0; i < RIBS; i++) {
      const q = this.ribs[i];
      const a = (i / RIBS) * Math.PI * 2 + this.spin;
      q.target = this.fold.x + noise1(this.t * 0.8, i) * 0.03 + (tx * Math.cos(a) - tz * Math.sin(a)) * 0.6;
      q.step(dt);
      const r = j[`rib${i}`];
      r.rotation.x = clamp(q.x, -0.7, 1.25);
      const w = j[`wt${i}`];
      w.rotation.x = -r.rotation.x + clamp(q.v * 0.05, -0.6, 0.6) + Math.sin(this.t * 1.9 + i) * 0.03;
      w.rotation.z = Math.sin(this.t * 1.6 + i * 2.1) * 0.04 + clamp(this.acc.x * Math.cos(a) * 0.03, -0.3, 0.3);
    }
  }

  // ---- when it breaks ----------------------------------------------------------------------
  wreck() {
    for (const s of this.cloth) s.off = true;
    this.eyeShape.off = false;
    this.landed = false;
    this.from = { hem: this.j.hem.position.y, mid: this.j.cape1.position.y, part: this.j.drL.rotation.y };
    this.fold.kick(-6);
    this.sag = new Spring(26, 3.4, HUB);
    this.nod = new Spring(30, 2.2);
  }
  ruin(dt) {
    const { j } = this;
    const T = this.ruined;
    // legs give, one a little more than the others
    this.sag.target = T > 0.75 ? 0.6 : HUB;
    j.hub.position.y = this.sag.step(dt);
    this.tip.x.target = T > 0.75 ? 0.17 : 0;
    this.tip.z.target = T > 0.75 ? -0.12 : 0;
    j.hub.rotation.set(this.tip.x.step(dt), 0, this.tip.z.step(dt));
    this._legs();
    this._drop(T);
    // the light flutters out and the lamp hangs its head
    const lit = Math.max(0, 1.3 - T) * (noise1(T * 26, 3) > -0.2 ? 1.5 : 0.25);
    this.u.uGlow.value = T < 0.12 ? 3 : lit;
    this.nod.target = T > 0.55 ? -0.85 : 0.2;
    j.eye.rotation.x = this.nod.step(dt);
    const lid = T < 0.5 ? 1.1 : Math.max(0.45, 1.1 - (T - 0.5) * 1.4);
    j.lidU.rotation.x = lid;
    j.lidL.rotation.x = -lid * 0.8;
    this.rate *= Math.exp(-dt * 2.5);
    this.spin -= this.rate * dt;
    j.para.rotation.y = this.spin;
    for (let i = 0; i < RIBS; i++) {
      const q = this.ribs[i];
      q.c = 4;
      q.target = T > 0.62 + ((i * 5) % RIBS) * 0.07 ? 0.98 + 0.16 * Math.sin(i * 2.3) : -0.3;
      q.step(dt);
      j[`rib${i}`].rotation.x = q.x;
      j[`wt${i}`].rotation.x = -q.x - this.tip.x.x + clamp(q.v * 0.06, -0.8, 0.8);
    }
  }
  /** The felt comes down in one piece until its hem touches the floor, then the rest of it arrives on top. */
  _drop(T) {
    const { j } = this;
    const t = Math.max(0, T - 0.22);
    const d = 3.6 * t * t;
    const floor = -j.hub.position.y;
    const ring = (o, y0, y1, wide, tall, twist) => {
      const y = Math.max(floor + y1, y0 - d);
      const k = smooth(clamp((y0 - y) / Math.max(0.01, y0 - floor - y1)));
      const flap = 1 + 0.12 * Math.sin(k * Math.PI);
      o.position.set(0, y, 0);
      o.scale.set(1 + (wide * flap - 1) * k, 1 + (tall - 1) * k, 1 + (wide * flap - 1) * k);
      o.rotation.set(0.07 * k * Math.sin(twist * 9), twist * k, 0.07 * k * Math.cos(twist * 7));
      return k;
    };
    ring(j.hem, this.from.hem, 0.115, 1.16, 0.9, 0.35);
    ring(j.cape1, this.from.mid, 0.27, 1.24, 0.42, -0.25);
    const k = ring(j.cape0, RING.neck, 0.4, 2.35, 0.42, 0.4);
    j.drL.rotation.y = this.from.part * (1 - k) - 0.1 * k;
    j.drR.rotation.y = -this.from.part * (1 - k) + 0.1 * k;
    if (k >= 1 && !this.landed) {
      this.landed = true;
      this.G.audio?.at?.('damper_drop', this.root.position, { range: 30 });
      const p = this.root.position;
      for (let i = 0; i < 6; i++)
        this.G.fx?.smoke?.(_o.set(p.x + Math.sin(i * 1.047) * 0.7, p.y + 0.1, p.z + Math.cos(i * 1.047) * 0.7), {
          size: 0.35,
          life: 0.9,
          color: 0x8f8a96,
          rise: 0.15,
          n: 1,
        });
    }
  }

  muzzle(out = V()) {
    return this.spot(out, 'eye', 0, 0, -0.1);
  }
  head(out = V()) {
    return this.spot(out, 'eye', 0, 0, 0);
  }
}

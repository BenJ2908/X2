// TICK. The Quiet's leaping clamp: sprung brass legs under a buttoned felt pad, half trap and half footstool.
//
// Reads from the actor
//   speed          scuttles; legs blur above about 3 m/s
//   crouch 0..1    the wind-up: sinks between its knees, springs tighten, jaws cock back, eye flares. Ramp it over 0.4 s or more
//   air            true while leaping: tips belly-first, legs and jaws spread wide (also implied by grounded === false)
//   latched        true while clamped on somebody: jaws shut, legs hug, body worries at it
//   vel            leans into turns; look at vel.y in the air for the tuck before landing
// play(clip)       'leap' (0.35 s kick-off, use with air), 'land' (0.4 s squash), 'clamp' (snap shut), 'free' (let go),
//                  'alert' (hops round to look, 0.7 s)
// aim(yaw, pitch)  turns the cushion and eye a little ahead of the legs
// jaw              how far shut the trap is, 0 open … 1.45 shut (read only)
// Parts for rayHit body, leg, head (the eye at the front of the pad)
// muzzle/head      the eye. Shot kind to use: 'tick'
// fall             it springs apart: legs ping off in all directions, the pad flops down. Takes 1.6 s, then lies still
// size             { radius: 0.3, height: 0.5 }
import * as THREE from 'three';
import { Spring, angleDelta, clamp, damp, noise1, smooth } from '../../core/util.js';
import { Machine } from './machine.js';
import { Scrap, knee, point } from './limbs.js';
import { CORNERS, LEG, PAD_Y, buildTick } from './tick-model.js';

const V = () => new THREE.Vector3();
const _h = V();
const _k = V();
const _f = V();
const _o = V();
const HOME = 0.262; // how far out a foot stands, each way

export class Tick extends Machine {
  static size = { radius: 0.3, height: 0.5 };
  constructor(G) {
    super(G, 'tick', buildTick, { height: 0.5, shadow: 0.42, reach: 2.4 });
    const long = (joint, len, r) => ({ part: 'leg', joint, a: [0, 0, 0], b: [0, -len, 0], r });
    this.shapes = [
      { part: 'head', joint: 'eye', a: [0, 0, -0.02], r: 0.062 },
      { part: 'body', joint: 'pad', a: [0, 0, 0], r: 0.21 },
      ...CORNERS.flatMap((c, i) => [long(`up${i}`, LEG.up, 0.032), long(`lo${i}`, LEG.lo, 0.03)]),
    ];
    this.broad = 0.75;
    this.flinchK = 1.6;
    this.clips = { leap: { dur: 0.35 }, land: { dur: 0.4 }, clamp: { dur: 0.22, hold: true }, free: { dur: 0.3 }, alert: { dur: 0.7 } };
    this.jawS = new Spring(700, 24, 0.5);
    this.y = new Spring(260, 20, PAD_Y);
    this.squash = new Spring(420, 15, 1);
    this.pitch = new Spring(220, 20);
    this.roll = new Spring(160, 15);
    this.step = this.t;
    this.k = { air: 0, latch: 0, go: 0, glow: 1 };
    this.feet = CORNERS.map(() => V());
    this.was = null;
    this.spin = 0;
    this.pat = 3;
    this.scrap = null;
  }
  get jaw() {
    return this.jawS.x;
  }
  onPlay(c) {
    if (c.name === 'land') {
      this.squash.kick(-6.5);
      this.y.kick(-1.1);
    }
    if (c.name === 'clamp') this.jawS.kick(30);
    if (c.name === 'leap') this.squash.kick(5);
    if (c.name === 'alert') this.y.kick(2.2);
  }

  animate(dt, a) {
    const { k } = this;
    const c = clamp(a.crouch || 0);
    const up = a.air || a.grounded === false;
    const held = a.latched || this.in('clamp') >= 0;
    k.air = damp(k.air, up && !held ? 1 : 0, up ? 26 : 16, dt);
    k.latch = damp(k.latch, held ? 1 : 0, 22, dt);
    this._cushion(dt, a, c);
    this._walk(dt, a, c);
    for (let i = 0; i < 4; i++) this._leg(i);
    this._glare(dt, a, c);
  }

  /** Height, tilt and squash of the pad, and the trap below it. */
  _cushion(dt, a, c) {
    const { j, k, t } = this;
    const reduce = this.G.settings?.reduce ? 0.4 : 1;
    const tight = c * c * reduce;
    const free = this.in('free');
    const breath = Math.sin(t * 2.6) * 0.006 * (1 - k.go);
    this.y.target = PAD_Y + breath - 0.155 * c + 0.03 * k.latch;
    this.y.step(dt);
    this.squash.target = 1 - 0.14 * c;
    this.squash.step(dt);
    const fall = clamp((a.vel?.y || 0) * -0.05, -0.2, 0.3);
    this.pitch.target = 0.2 * c + (1.05 + fall) * k.air + 1.4 * k.latch;
    this.pitch.step(dt);
    const bound = Math.abs(Math.sin(this.step * Math.PI * 2)) * k.go;
    const worry = k.latch * reduce;
    const look = this.aimYaw(a, 0.5) * (1 - k.air) * (1 - k.latch);
    j.pad.position.set(
      noise1(t * 31, 2) * 0.007 * tight + noise1(t * 9, 5) * 0.02 * worry,
      this.y.x + this.sink.x * 0.12 + bound * 0.022,
      0.045 * c + this.lean.x.x * 0.05 + noise1(t * 11, 6) * 0.02 * worry,
    );
    j.pad.rotation.set(
      this.pitch.x + this.lean.x.x + Math.sin(this.step * 12.566) * 0.05 * k.go + noise1(t * 8, 7) * 0.14 * worry,
      look + noise1(t * 10, 8) * 0.2 * worry,
      this.lean.z.x + this._bank(dt, a) + noise1(t * 27, 3) * 0.03 * tight + noise1(t * 9, 9) * 0.16 * worry,
    );
    const s = clamp(this.squash.x, 0.62, 1.35);
    j.pad.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    j.pad.updateMatrix();
    // the trap: half shut when strolling, cocked back before a leap, snapped to when it has you
    this.jawS.target = held(k) ? 1.42 : 0.52 + Math.sin(t * 2.6) * 0.03 - 0.66 * c - 0.3 * k.air + (free >= 0 ? -0.7 : 0) + bound * 0.12;
    this.jawS.step(dt);
    const cl = clamp(this.jawS.x, -0.35, 1.5);
    for (const [n, d] of [
      ['jawF', -1],
      ['jawB', 1],
    ]) {
      j[n].position.set(0, -0.055, 0).applyMatrix4(j.pad.matrix);
      j[n].quaternion.copy(j.pad.quaternion);
      j[n].rotateX(d * cl);
    }
  }
  _bank(dt, a) {
    if (this.was === null) this.was = a.yaw;
    const w = dt > 0 ? angleDelta(this.was, a.yaw) / dt : 0;
    this.was = a.yaw;
    this.spin = damp(this.spin, clamp(w, -9, 9), 14, dt);
    this.roll.target = clamp(this.spin * (a.speed || 0) * 0.018, -0.3, 0.3);
    return this.roll.step(dt);
  }

  /** Scuttling: opposite corners together, and never a foot that slides. */
  _walk(dt, a, c) {
    const { k, t } = this;
    const cy = Math.cos(a.yaw);
    const sy = Math.sin(a.yaw);
    const vx = (a.vel?.x || 0) * cy - (a.vel?.z || 0) * sy;
    const vz = (a.vel?.x || 0) * sy + (a.vel?.z || 0) * cy;
    const top = Math.hypot(vx, vz) + Math.abs(this.spin) * 0.3;
    k.go = damp(k.go, clamp(top / 0.5), 14, dt);
    const f = 2.3 + top * 1.55;
    if (top > 0.05) this.step += f * dt;
    this.pat -= dt;
    if (this.pat < -0.75) this.pat = 1.6 + Math.random() * 4;
    for (let i = 0; i < 4; i++) {
      const [sx, sz] = CORNERS[i];
      const p = this.feet[i];
      const out = HOME * (1 + 0.24 * c);
      p.set(sx * out, 0, sz * out);
      const u = (this.step + (i % 2) * 0.5) % 1;
      const ex = (vx + this.spin * p.z) / (4 * f);
      const ez = (vz - this.spin * p.x) / (4 * f);
      const s = u < 0.5 ? 1 - u * 4 : smooth(u * 2 - 1) * 2 - 1;
      p.x += ex * s;
      p.z += ez * s;
      p.y += u < 0.5 ? 0 : Math.sin((u * 2 - 1) * Math.PI) * 0.075 * k.go;
      // waiting: one front foot drums, tick, tick, tick
      if (i === (Math.floor(t * 0.13) & 1) && this.pat < 0 && c < 0.05) p.y += Math.max(0, Math.sin(this.pat * 25)) * 0.03 * (1 - k.go);
      if (this.in('alert') >= 0) p.y += Math.max(0, Math.sin(this.act.t * 22 + i * 1.6)) * 0.05;
      if (k.air > 0.01) this._reach(p, i, k.air, 0.3, -0.13 - 0.12 * clamp((a.vel?.y || 0) * -0.3, 0, 1), 0.05);
      if (k.latch > 0.01) this._reach(p, i, k.latch, 0.13 + noise1(t * 7, i) * 0.02, -0.27, 0);
    }
  }
  /** Blend a foot toward a place that travels with the cushion: r out from its middle, y below, z toward its front. */
  _reach(p, i, k, r, y, z) {
    const [sx, sz] = CORNERS[i];
    _o.set(sx * r, y, sz * r - z).applyMatrix4(this.j.pad.matrix);
    p.lerp(_o, k);
  }

  _leg(i) {
    const { j } = this;
    const [sx, sz] = CORNERS[i];
    _h.set(sx * LEG.hip, LEG.y, sz * LEG.hip).applyMatrix4(j.pad.matrix);
    _f.set(sx, 0, sz).normalize().applyQuaternion(j.pad.quaternion);
    _o.set(0, 1, 0).applyQuaternion(j.pad.quaternion).multiplyScalar(1.5).add(_f);
    const p = this.feet[i];
    knee(_h, p, LEG.up, LEG.lo, _o, _k);
    point(j[`up${i}`], _h, _k, _o);
    point(j[`lo${i}`], _k, p, _f);
  }

  _glare(dt, a, c) {
    const { j, k } = this;
    const want = 0.75 + Math.sin(this.t * 2.6) * 0.12 + 2.1 * c + 1.6 * k.air + (this.in('alert') >= 0 ? 1.5 : 0) + this.flash;
    k.glow = damp(k.glow, want, 16, dt);
    this.u.uGlow.value = k.glow;
    j.eye.scale.setScalar(1 + 0.1 * c + 0.08 * this.flash);
    j.eye.rotation.set(
      clamp(this.look.pitch, -0.4, 0.5) * (this.aimed > 0 ? 1 : 0) - this.pitch.x * 0.25,
      noise1(this.t * 0.7, 4) * 0.25 * (1 - c),
      0,
    );
  }

  // ---- when it goes ------------------------------------------------------------------------
  /** Everything that was sprung lets go at once. */
  wreck(hit) {
    this._fresh();
    const { j } = this;
    const s = (this.scrap = new Scrap());
    const c = Math.cos(this.root.rotation.y);
    const n = Math.sin(this.root.rotation.y);
    const d = hit?.dir;
    const px = d ? (d.x * c - d.z * n) * 1.4 : 0;
    const pz = d ? (d.x * n + d.z * c) * 1.4 : 0;
    const r = (q) => (Math.random() * 2 - 1) * q;
    CORNERS.forEach(([x, z], i) => {
      s.throw(j[`up${i}`], { v: [x * 1.5 + px + r(0.6), 2.6 + r(0.9), z * 1.5 + pz + r(0.6)], w: [r(16), r(9), r(16)], len: LEG.up, r: 0.018 });
      s.throw(j[`lo${i}`], { v: [x * 2.3 + px + r(0.8), 3 + r(1.2), z * 2.3 + pz + r(0.8)], w: [r(20), r(9), r(20)], len: LEG.lo, r: 0.02 });
    });
    s.throw(j.jawF, { v: [px + r(0.6), 3.4 + r(0.6), pz - 1.5], w: [13, r(5), r(4)], r: 0.02 });
    s.throw(j.jawB, { v: [px + r(0.6), 2.9 + r(0.6), pz + 1.5], w: [-11, r(5), r(4)], r: 0.02 });
    this.flop = s.throw(j.pad, { v: [px * 0.7, 1.2, pz * 0.7], w: [r(2.4) + 1.6, r(2), r(2.4)], r: 0.085, bounce: 0.24 });
  }
  ruin(dt) {
    const { j } = this;
    this.scrap?.update(dt);
    // the stuffing settles; the light goes out with a flutter
    const flat = smooth(clamp((this.ruined - 0.35) / 0.9));
    const squeeze = 1 - 0.34 * flat;
    this.squash.target = squeeze;
    this.squash.step(dt);
    j.pad.scale.set(1 + 0.1 * flat, clamp(this.squash.x, 0.5, 1.2), 1 + 0.1 * flat);
    if (this.flop) this.flop.r = 0.085 * squeeze;
    this.shadow.position.set(j.pad.position.x, 0.012, j.pad.position.z);
    this.shadow.scale.setScalar(0.4 - 0.1 * flat);
    this.u.uGlow.value = Math.max(0, 1.4 - this.ruined * 1.3) * (0.6 + 0.4 * Math.sign(noise1(this.t * 19, 3)));
  }

  muzzle(out = V()) {
    return this.spot(out, 'eye', 0, 0, -0.05);
  }
  head(out = V()) {
    return this.spot(out, 'eye', 0, 0, 0);
  }
}
const held = (k) => k.latch > 0.3;

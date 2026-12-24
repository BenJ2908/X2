// FIPPLE. A dented hovering kettle, 45 cm: one round eye with shutter lids, two folding arms, a spout that steams,
// a whistle on top. It cannot talk, so it acts.
//
// The actor's pos is the point on the floor below it; the kettle floats `hover` metres above that (npc.js drives it).
// Reads from the actor
//   vel            tilts into its own movement; arms and tag trail behind
//   look           point for the eye: the eye gets there first, the body follows
//   talking        whistles: the lid rattles, the spout lifts and puffs
// emote(name, sec) calm attention delight alarm sulk bravado sleep curious no yes proud sad hide wave point laugh
//                  sec: how long before it drifts back to calm (each has a sensible default); 0 keeps it until the next one
// mood             the emotion showing now
// play(clip)       the people's clip names that make sense here are mapped onto emotions: wave point nod shrug alert sleep salute …
// steam            set by the mood, 0..1. Puffs come through G.fx.smoke
// pointAt          point in the world that `point` aims its arm along (falls back to look)
// Parts for rayHit body
// muzzle           the mouth of the spout;  head: the eye
// size             { radius: 0.26, height: 0.45 }
import * as THREE from 'three';
import { Spring, angleDelta, clamp, damp, noise1, wrapAngle } from '../../core/util.js';
import { Machine } from './machine.js';
import { buildFipple, ARM } from './fipple-model.js';
import { MOODS, REST } from './fipple-moods.js';
import { knee, point } from './limbs.js';

const V = () => new THREE.Vector3();
const _a = V();
const _b = V();
const _c = V();
const _k = V();
const _f = V();
const _m = new THREE.Matrix4();
/** Lid travel: 1 is the middle of the eye, 0 just clears it, below that the shell tucks away inside the barrel. */
const lidAngle = (c) => (c > 0 ? (1 - c) * 0.95 : 0.95 - c * 4);
const AS_MOOD = {
  idle: 'calm',
  alert: 'attention',
  nod: 'yes',
  shrug: 'curious',
  look: 'curious',
  salute: 'proud',
  stagger: 'alarm',
  kneel: 'sad',
};

export class Fipple extends Machine {
  static size = { radius: 0.26, height: 0.45 };
  constructor(G) {
    super(G, 'fipple', buildFipple, { height: 0.45, shadow: 0.2, reach: 12 });
    this.shapes = [{ part: 'body', joint: 'body', a: [0, 0, 0], r: 0.21 }];
    this.broad = 2.5;
    this.hover = 1.25;
    this.mood = 'calm';
    this.moodT = 0;
    this.left = 0;
    this.steam = 0;
    this.pointAt = null;
    this.goal = {}; // what the mood asks for
    this.s = {}; // a spring for every channel
    for (const k in REST) this.s[k] = new Spring(150, 17, REST[k]);
    for (const k of ['lidU', 'lidL', 'slant']) this.s[k].k = 420;
    for (const k of ['lidU', 'lidL', 'slant']) this.s[k].c = 34;
    this.tag = { x: new Spring(120, 5), z: new Spring(120, 5) };
    this.turn = new Spring(60, 11);
    this.blink = 2;
    this.gaze = { x: 0, y: 0 };
    this.v0 = V();
    this.acc = V();
    this.puffT = 0;
    this.j.lidU.rotation.order = this.j.lidL.rotation.order = 'ZXY';
  }

  emote(name, sec) {
    const m = MOODS[name];
    if (!m) return;
    this.mood = name;
    this.moodT = 0;
    this.left = sec ?? m.sec ?? 0;
    // a whole turn leaves it facing the same way: do not unwind it
    this.turn.x = wrapAngle(this.turn.x);
    this.s.yaw.x = wrapAngle(this.s.yaw.x);
  }
  play(clip, o = {}) {
    const m = AS_MOOD[clip] || clip;
    if (MOODS[m]) this.emote(m, o.loop || o.hold ? 0 : undefined);
    return MOODS[m]?.sec || 0;
  }
  flinch(hit, dmg) {
    super.flinch(hit, dmg);
    if (this.mood !== 'hide') this.emote('alarm');
  }
  fall() {
    this.emote('sleep', 0);
  }

  animate(dt, a) {
    this.moodT += dt;
    if (this.left > 0 && (this.left -= dt) <= 0) this.emote('calm');
    const g = Object.assign(this.goal, REST);
    MOODS[this.mood].pose(g, this.moodT, this, a);
    if (a.talking) this._whistle(g);
    for (const k in g) {
      this.s[k].target = g[k];
      this.s[k].step(dt);
    }
    this._float(dt, a, g);
    this._eye(dt, a);
    this._arm('R', 1, a);
    this._arm('L', -1, a);
    this._steam(dt, a);
  }
  ruin(dt, a) {
    this.hover = damp(this.hover, 0.2, 3, dt);
    this.animate(dt, a);
  }
  _whistle(g) {
    const n = Math.abs(noise1(this.t * 11, 5));
    g.lid += 0.012 + n * 0.02;
    g.spout -= 0.35 + n * 0.25;
    g.puff += n * 0.03;
    g.pitch += 0.05 * Math.sin(this.t * 9);
    g.steam = Math.max(g.steam, 0.6);
  }

  /** Bobbing, leaning into the movement, and everything that hangs off the body lagging behind it. */
  _float(dt, a) {
    const { j, s } = this;
    const c = Math.cos(a.yaw);
    const n = Math.sin(a.yaw);
    const vx = a.vel.x * c - a.vel.z * n; // to its right
    const vz = a.vel.x * n + a.vel.z * c; // backwards
    if (dt > 0) {
      this.acc.set((vx - this.v0.x) / dt, 0, (vz - this.v0.z) / dt).clampLength(0, 14);
      this.v0.set(vx, 0, vz);
    }
    const reduce = this.G.settings?.reduce ? 0.5 : 1;
    const bob = (Math.sin(this.t * 2.1) * 0.022 + Math.sin(this.t * 3.3 + 1) * 0.008) * s.bob.x * reduce;
    j.float.position.y = this.hover + bob + s.rise.x + this.sink.x * 0.3;
    this.turn.target = s.yaw.x;
    this.turn.step(dt);
    const shake = s.shake.x * 0.05;
    j.float.rotation.y = this.turn.x + shake * Math.sin(this.t * 47);
    j.body.position.x = shake * 0.12 * Math.sin(this.t * 61);
    j.body.rotation.set(
      s.pitch.x + clamp(vz * 0.11 + this.acc.z * 0.012, -0.55, 0.55) + this.lean.x.x,
      0,
      s.roll.x + clamp(-vx * 0.11 - this.acc.x * 0.012, -0.5, 0.5) + Math.sin(this.t * 1.3) * 0.03 * s.bob.x + this.lean.z.x,
    );
    const fat = s.puff.x;
    j.body.scale.set(fat, 2 - fat + (fat - 1) * 0.55, fat);
    j.bail.rotation.x = -s.bail.x * 1.15 + clamp(this.acc.z * 0.03, -0.3, 0.3);
    const hop = s.lid.x + Math.max(0, noise1(this.t * 15, 2)) * s.rattle.x * 0.02;
    j.lid.position.y = j.lid.rest.y + Math.max(0, hop);
    j.lid.rotation.set(noise1(this.t * 13, 3) * s.rattle.x * 0.3, 0, noise1(this.t * 14, 4) * s.rattle.x * 0.3 + hop * 3);
    j.spout.rotation.x = -s.spout.x * 0.5;
    j.spoutTip.rotation.x = -s.spout.x * 0.7;
    this.tag.x.target = clamp(-this.acc.z * 0.05 - vz * 0.12, -1, 1) - j.body.rotation.x;
    this.tag.z.target = clamp(this.acc.x * 0.05 + vx * 0.12, -1, 1) - j.body.rotation.z;
    j.tag.rotation.set(this.tag.x.step(dt), 0, this.tag.z.step(dt));
    const jet = clamp(0.85 + s.rise.x * 2 + Math.abs(this.acc.x + this.acc.z) * 0.04 + noise1(this.t * 23, 8) * 0.18, 0.3, 1.7);
    j.jets.scale.set(1, jet, 1);
  }

  _eye(dt, a) {
    const { j, s } = this;
    // where to look, in the body's own frame
    let gx = s.gazeX.x + noise1(this.t * 0.45, 21) * 0.16 * s.wander.x;
    let gy = s.gazeY.x + noise1(this.t * 0.4, 22) * 0.09 * s.wander.x;
    if (a.look && s.stare.x > 0.5) {
      this.root.updateMatrixWorld(true);
      _a.copy(a.look).applyMatrix4(_m.copy(j.face.matrixWorld).invert());
      gx += clamp(Math.atan2(-_a.x, -_a.z), -0.62, 0.62);
      gy += clamp(Math.atan2(_a.y, Math.hypot(_a.x, _a.z)), -0.5, 0.5);
    }
    const quick = Math.abs(gx - this.gaze.x) + Math.abs(gy - this.gaze.y);
    if (quick > 0.7 && this.blink > 0.3) this.blink = 0; // people blink when they look round; so does it
    this.gaze.x = damp(this.gaze.x, gx, 16, dt);
    this.gaze.y = damp(this.gaze.y, gy, 16, dt);
    j.eye.rotation.set(this.gaze.y, this.gaze.x, 0);
    const p = clamp(s.pupil.x, 0.35, 1);
    j.pupil.scale.set(p, p, Math.sqrt(1 - p * p * 0.146) / Math.sqrt(1 - 0.146));
    this.blink -= dt;
    if (this.blink < -0.17) this.blink = this.mood === 'sleep' ? 9 : 1.6 + Math.random() * 4 * (Math.random() < 0.2 ? 0.06 : 1);
    const wink = this.blink < 0 ? Math.sin((Math.min(0.17, -this.blink) / 0.17) * Math.PI) : 0;
    const up = Math.max(s.lidU.x, wink * 1.15) - this.gaze.y * 0.5;
    const lo = Math.max(s.lidL.x, wink * 0.95) + this.gaze.y * 0.3;
    j.lidU.rotation.set(lidAngle(up), 0, s.slant.x);
    j.lidL.rotation.set(-lidAngle(lo), 0, s.slant.x * 0.4);
  }

  /** One arm: wrist to where the mood wants it, elbow out to the side, hand turned as asked. */
  _arm(side, k) {
    const { j, s } = this;
    const lag = clamp(this.acc.z * 0.004, -0.04, 0.04);
    _a.set(k * ARM.x, ARM.y, ARM.z);
    _b.set(k * s[`x${side}`].x + clamp(-this.acc.x * 0.004, -0.04, 0.04), s[`y${side}`].x, s[`z${side}`].x - lag);
    _f.set(k * 1, -0.35, 0.55).normalize();
    knee(_a, _b, ARM.up, ARM.fore, _f, _k);
    point(j[`up${side}`], _a, _k, _f);
    point(j[`fo${side}`], _k, _b, _f);
    // fingers: straight on from the forearm, turned toward up (h = 1) or down (h = -1)
    const h = s[`h${side}`].x;
    _c.subVectors(_b, _k).normalize();
    _c.lerp(_f.set(-k * 0.25, Math.sign(h || 1), -0.1), Math.abs(clamp(h, -1, 1))).normalize();
    _c.add(_b);
    _f.set(-k * 0.7, 0, s[`t${side}`].x);
    point(j[`ha${side}`], _b, _c, _f);
    const g = s[`g${side}`].x;
    j[`fi${side}`].rotation.x = -g * 1.25;
    j[`th${side}`].rotation.x = g * 0.95;
  }

  _steam(dt, a) {
    this.steam = this.s.steam.x;
    this.puffT -= dt * (0.25 + this.steam * 6);
    if (this.puffT > 0 || !this.G.fx?.smoke) return;
    this.puffT = 0.7 + Math.random() * 0.5;
    const from = this.steam > 0.75 && Math.random() < 0.4 ? this.spot(_a, 'lid', 0, 0.1, 0) : this.muzzle(_a);
    this.G.fx.smoke(from.clone(), { size: 0.05 + this.steam * 0.07, life: 0.7 + this.steam * 0.5, color: 0xf6f1e6, rise: 0.5, soft: true, n: 1 });
  }

  /** Turn the kettle itself (not the actor) toward a point; 0 when it already faces it. */
  bearing(a, p) {
    return angleDelta(a.yaw, Math.atan2(-(p.x - a.pos.x), -(p.z - a.pos.z)));
  }
  muzzle(out = V()) {
    return this.spot(out, 'spoutTip', 0, 0.022, -0.05);
  }
  head(out = V()) {
    return this.spot(out, 'eye', 0, 0, -0.08);
  }
}

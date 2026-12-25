// METRONOME. The station's walker: a tall walnut metronome on three brass legs, 2.3 m. The arm keeps the music's time.
//
// The arm swings with G.music.beat, one side to the other per beat, and is at the end of its swing exactly on the beat.
//   swing          -1..1, where the arm is now (its own left is -1)
//   side           -1 | 1, the side it reached last;  tock: how many ends of swing so far
//   onTock(side, n) set this and it is called at each end of the swing. That is when to fire, from muzzle().
//                  It stays quiet while the machine is run down (wind) or staggered
//   With nobody listening it ticks by itself ('metronome_tick'); its steps are 'metronome_step'
// Reads from the actor
//   speed          walks on three legs, right up to about 2 m/s
//   aiming         true opens the case doors, lights the lens in the weight and widens the swing
// aim(yaw, pitch)  turns and tilts the case (30 degrees up or down); the weight's lens points along it
// play('fire')     recoil and flash at the end of the arm; call it from onTock when it shoots
// play('wind')     it has run down: the arm hangs, the key on its back spins (2.6 s). The honest moment to hit it
// play('alert')    a run of quick ticks (0.8 s); play('stagger') (0.9 s)
// Parts for rayHit head (the weight on the arm, a moving target), tank (the spring barrel behind), body (case), leg
// muzzle(out)      the lens in the weight, wherever the arm is. Shot kind: 'metronome'
// fall             the spring lets go: arm whirls, doors burst, it folds onto its knees and topples. 2.6 s
// size             { radius: 0.5, height: 2.3 }
import * as THREE from 'three';
import { Spring, clamp, damp, noise1, smooth } from '../../core/util.js';
import { Machine } from './machine.js';
import { Feet, Scrap, knee, point } from './limbs.js';
import { BASE, FEET, HIPS, REACH, SHIN, THIGH, buildMetronome } from './metronome-model.js';

const V = () => new THREE.Vector3();
const _h = V();
const _k = V();
const _f = V();
const _o = V();
const _q = new THREE.Quaternion();
const Y = new THREE.Vector3(0, 1, 0);
const ANKLE = 0.1;
const LYING = 1.735; // how far it turns to lie on one of its slanted sides

export class Metronome extends Machine {
  static size = { radius: 0.5, height: 2.3 };
  constructor(G) {
    super(G, 'metronome', buildMetronome, { height: 2.3, shadow: 0.78, reach: 1.5 });
    this.shapes = [
      { part: 'head', joint: 'weight', a: [0, 0, 0], box: [0.125, 0.115, 0.06] },
      { part: 'head', joint: 'weight', a: [0, 0, -0.1], r: 0.095 },
      { part: 'tank', joint: 'drum', a: [0, 0, -0.03], b: [0, 0, 0.03], r: 0.175 },
      { part: 'body', joint: 'case', a: [0, 0.2, 0], b: [0, 0.55, 0], r: 0.25 },
      { part: 'body', joint: 'case', a: [0, 0.55, 0], b: [0, 1.1, 0], r: 0.155 },
      ...HIPS.flatMap((_, i) => [
        { part: 'leg', joint: `th${i}`, a: [0, 0, 0], b: [0, -THIGH, 0], r: 0.055 },
        { part: 'leg', joint: `sh${i}`, a: [0, 0, 0], b: [0, -SHIN, 0], r: 0.045 },
      ]),
    ];
    this.broad = 1.7;
    this.clips = { fire: { dur: 0.3 }, wind: { dur: 2.6 }, alert: { dur: 0.8 }, stagger: { dur: 0.9 } };
    this.swing = 0;
    this.side = 1;
    this.tock = 0;
    this.onTock = null;
    this.angle = 0; // of the arm, radians; its own left is positive
    this.rate = 0;
    this.amp = 0.42;
    this.doors = new Spring(70, 6.5);
    this.step = new Spring(300, 17); // the knock that goes through it on every beat
    this.gear = new Spring(260, 17);
    this.turn = 0; // of the key
    this.tip = { x: new Spring(80, 10), z: new Spring(80, 10) };
    this.yawS = new Spring(70, 14);
    this.pitchS = new Spring(70, 14);
    this.kick = new Spring(500, 24);
    this.hang = { R: this.j.doorR.quaternion.clone(), L: this.j.doorL.quaternion.clone() };
    this.feet = new Feet(FEET, { trigger: 0.24, time: 0.3, lift: 0.15, lead: 0.1, sway: 8, onStep: (i, f, v) => this._stepped(f, v) });
    this.scrap = null;
  }

  update(dt, a) {
    this._beat(a);
    super.update(dt, a);
  }
  /** One swing to a beat, at the end of it exactly on the beat. */
  _beat(a) {
    const m = this.G.music?.beat;
    const n = m ? m.n : Math.floor(this.t * 1.6);
    const phase = m ? m.phase : (this.t * 1.6) % 1;
    const s = n % 2 ? -1 : 1;
    this.swing = s * Math.cos(Math.PI * phase);
    if (n === this._n) return;
    const first = this._n === undefined;
    this._n = n;
    if (first || a.down || this.in('wind') >= 0 || this.in('stagger') >= 0) return;
    this.side = s;
    this.tock++;
    this.step.kick(-0.42);
    this.gear.target += Math.PI / 9;
    if (this.onTock) this.onTock(s, this.tock);
    else this.G.audio?.at?.('metronome_tick', this.root.position, { vol: 0.5, rate: s > 0 ? 1 : 0.94, range: 22 });
  }
  onPlay(c) {
    if (c.name === 'fire') this.kick.kick(3.4);
    if (c.name === 'wind') this.rate = this.rate * 0.3 + Math.sign(this.angle || 1) * 0.8;
    if (c.name === 'alert') this.doors.kick(9);
  }

  animate(dt, a) {
    this._stand(dt, a);
    this._case(dt, a);
    this._arm(dt, a);
    this._light(dt, a);
  }

  // ---- legs --------------------------------------------------------------------------------
  _stand(dt, a) {
    const { j, feet } = this;
    feet.update(dt, a);
    const c = Math.cos(a.yaw);
    const n = Math.sin(a.yaw);
    const vx = a.vel.x * c - a.vel.z * n;
    const vz = a.vel.x * n + a.vel.z * c;
    const st = this.in('stagger');
    const wd = this.in('wind');
    const buckle = st >= 0 ? Math.sin(Math.PI * Math.min(1, st * 1.2)) : 0;
    const slump = wd >= 0 ? smooth(Math.min(wd * 6, (1 - wd) * 5)) : 0;
    let up = 0;
    for (const f of feet.list) up = Math.max(up, f.air);
    this.step.step(dt);
    j.base.position.set(
      feet.shift.x * 0.7,
      BASE + this.step.x * 0.6 + up * 0.03 - buckle * 0.16 - slump * 0.1 + this.sink.x * 0.3,
      feet.shift.z * 0.7 + vz * 0.02,
    );
    const roll = this.angle * -0.09 * (1 - slump);
    this.tip.x.target = clamp(vz * 0.07, -0.16, 0.16) - slump * 0.2 + buckle * 0.18;
    this.tip.z.target = -clamp(vx * 0.07, -0.16, 0.16) + feet.shift.x * 0.5 + roll + buckle * 0.2 * Math.sin(this.t * 11);
    j.base.rotation.set(this.tip.x.step(dt) + this.lean.x.x, 0, this.tip.z.step(dt) + this.lean.z.x);
    this._legs();
  }
  _legs(floor = false) {
    const { j, feet } = this;
    j.base.updateMatrix();
    for (let i = 0; i < 3; i++) {
      const p = feet.list[i];
      _h.fromArray(HIPS[i]).applyMatrix4(j.base.matrix);
      _f.copy(p.local);
      _f.y += ANKLE;
      _o.set(FEET[i][0], floor ? 1.6 : 0.42, FEET[i][1]).normalize();
      knee(_h, _f, THIGH, SHIN, _o, _k);
      if (floor && _f.y < ANKLE) _f.y = ANKLE;
      point(j[`th${i}`], _h, _k, _o);
      point(j[`sh${i}`], _k, _f, _o);
      _f.y -= ANKLE;
      j[`ft${i}`].position.copy(_f);
      j[`ft${i}`].rotation.x = -p.air * 0.5;
    }
  }
  _stepped(f, v) {
    this.step.kick(-0.35);
    this.G.audio?.at?.('metronome_step', f.p, { vol: 0.25 + (v || 0) * 0.12, range: 18 });
  }

  // ---- case --------------------------------------------------------------------------------
  _case(dt, a) {
    const { j } = this;
    const on = a.aiming && this.in('wind') < 0;
    this.yawS.target = this.aimYaw(a, 0.75);
    this.pitchS.target = this.aimed > 0 ? clamp(this.look.pitch, -0.52, 0.52) : 0;
    this.yawS.step(dt);
    this.pitchS.step(dt);
    j.case.rotation.set(this.pitchS.x * 0.62, this.yawS.x, 0);
    const al = this.in('alert');
    this.doors.target = on ? 2.35 : al >= 0 ? 1.1 : this.in('wind') >= 0 ? 0.9 : 0;
    this.doors.step(dt);
    if (this.doors.x < 0) {
      this.doors.x = 0;
      this.doors.v *= -0.4;
    }
    this._door('R', -this.doors.x);
    this._door('L', this.doors.x);
    this.gear.step(dt);
    j.gear.rotation.z = this.gear.x;
    // the key runs down slowly, and goes round in ratcheted half turns while it is wound
    const wd = this.in('wind');
    if (wd < 0) this.turn += dt * 0.5;
    else if (wd > 0.16 && wd < 0.78) {
      const h = ((wd - 0.16) / 0.62) * 6;
      this.turn = this.key0 - (Math.floor(h) + smooth((h % 1) * 1.5)) * Math.PI;
    } else if (wd < 0.16) this.key0 = this.turn;
    j.key.rotation.z = this.turn;
    j.drum.rotation.z = this.turn * -0.15;
  }
  _door(n, x) {
    this.j[`door${n}`].quaternion.copy(this.hang[n]).multiply(_q.setFromAxisAngle(Y, x));
  }

  // ---- arm ---------------------------------------------------------------------------------
  _arm(dt, a) {
    const { j } = this;
    const wd = this.in('wind');
    this.amp = damp(this.amp, a.aiming ? 0.64 : 0.4, 3, dt);
    const was = this.angle;
    if (wd >= 0 && wd < 0.8) this._limp(dt, 10, 2.8);
    else {
      let want = -this.swing * this.amp; // its own left is +x turned round: a positive turn about z leans it to -x
      const al = this.in('alert');
      if (al >= 0) want = Math.sin(this.act.t * 38) * 0.3;
      if (this.in('stagger') >= 0) want = Math.sin(this.t * 23) * 0.5 * (1 - this.act.k);
      this.angle = damp(this.angle, want, wd >= 0 ? 6 : 34, dt);
    }
    if (dt > 0) this.rate = wd >= 0 && wd < 0.8 ? this.rate : (this.angle - was) / dt;
    this.kick.step(dt);
    j.arm.rotation.z = this.angle + this.kick.x * 0.5 * Math.sign(this.angle || 1);
    j.weight.position.y = REACH - Math.abs(this.kick.x) * 0.9;
    j.weight.rotation.set(this.pitchS.x * 0.4, 0, clamp(this.rate * -0.025, -0.2, 0.2));
  }
  /** Nothing drives it: it falls over and hangs, like any other weight on a stick. */
  _limp(dt, k, drag) {
    const roll = this.j.base.rotation.z;
    this.rate += Math.sin(this.angle + roll) * k * dt;
    this.rate *= Math.exp(-drag * dt);
    this.angle += this.rate * dt;
  }
  _light(dt, a) {
    const end = Math.pow(Math.abs(this.swing), 8);
    const f = this.in('fire');
    let g = a.aiming ? 0.8 + 1.5 * end : 0.35 + 0.25 * end;
    if (this.in('wind') >= 0) g = 0.12 + 0.1 * Math.max(0, noise1(this.t * 9, 2));
    if (f >= 0) g = 4 * (1 - f) + 1;
    this.u.uGlow.value = damp(this.u.uGlow.value, g + this.flash, f >= 0 ? 60 : 16, dt);
  }

  // ---- when the spring lets go -------------------------------------------------------------
  wreck(hit) {
    this._fresh();
    const { j } = this;
    const s = (this.scrap = new Scrap());
    const c = Math.cos(this.root.rotation.y);
    const n = Math.sin(this.root.rotation.y);
    const d = hit?.dir;
    const px = d ? d.x * c - d.z * n : 0;
    this.over = Math.sign(px || Math.random() - 0.5) || 1;
    this.rate = -this.over * 21;
    this.doors.kick(26);
    j.root.attach(j.doorL);
    s.throw(j.doorL, { v: [-1.9, 2.6, -1.6], w: [4, 7, 5], len: 0.9, r: 0.03 });
    j.root.attach(j.key);
    s.throw(j.key, { v: [0.7 * this.over, 3.6, 1.7], w: [3, 4, 26], r: 0.05 });
    this.G.fx?.sparks?.(this.spot(_o, 'drum').clone(), Y, 14, 0xffb060);
    this.thud = false;
  }
  ruin(dt) {
    const { j } = this;
    const T = this.ruined;
    this.scrap.update(dt);
    // down on its knees, then over
    const kneel = Math.pow(clamp((T - 0.35) / 0.55), 2);
    const f = clamp((T - 1.05) / 0.72);
    const after = Math.max(0, T - 1.77);
    const s = f < 1 ? f * f * f : 1 - 0.09 * Math.abs(Math.sin(after * 10)) * Math.exp(-after * 5.5);
    const th = LYING * s;
    const w = this.over;
    const shake = (1 - f) * Math.min(1, T * 4);
    j.base.position.set(
      w * 0.5 * s + noise1(T * 24, 1) * 0.02 * shake,
      BASE - kneel * 0.52 + s * (0.335 - BASE + 0.52),
      noise1(T * 21, 2) * 0.02 * shake,
    );
    j.base.rotation.set(noise1(T * 17, 3) * 0.08 * shake - 0.12 * kneel * (1 - s), 0.25 * w * s, -w * th + noise1(T * 15, 4) * 0.07 * shake);
    j.case.rotation.set(0, 0, 0);
    this._legs(true);
    if (f >= 1 && !this.thud) {
      this.thud = true;
      this.G.audio?.at?.('machine_down', this.root.position, { range: 32 });
      this.G.fx?.smoke?.(this.spot(_o, 'case', 0, 0.6, 0).clone(), { size: 0.5, life: 0.9, color: 0xa79c88, rise: 0.12, n: 5 });
    }
    // the arm whirls until it is spent, and ends up wherever gravity and the floor leave it
    this._limp(dt, T > 0.8 ? 11 : 0, T > 0.8 ? 2.2 : 0.5);
    const py = j.base.position.y + 0.235 * Math.cos(th);
    const low = (0.13 - py) / REACH;
    if (T > 0.8 && low > -1) {
      let q = (this.angle + j.base.rotation.z) % (Math.PI * 2);
      if (q > Math.PI) q -= Math.PI * 2;
      if (q < -Math.PI) q += Math.PI * 2;
      const lim = Math.acos(clamp(low, -1, 1));
      if (Math.abs(q) > lim) {
        this.angle -= q - Math.sign(q) * lim;
        this.rate *= -0.3;
      }
    }
    j.arm.rotation.z = this.angle;
    j.weight.position.y = REACH;
    this.doors.target = 2.2;
    this.doors.step(dt);
    this._door('R', -clamp(this.doors.x, 0, 2.8));
    j.drum.rotation.z += dt * 30 * Math.exp(-T * 2);
    j.gear.rotation.z -= dt * 40 * Math.exp(-T * 2.4);
    this.u.uGlow.value = Math.max(0, 3 - T * 2.2) * (0.6 + 0.4 * Math.sign(noise1(T * 21, 6)));
    this.shadow.position.set(j.base.position.x + w * 0.4 * s, 0.012, 0);
    this.shadow.scale.set(0.78 + 0.25 * s, 1, 0.78);
  }

  muzzle(out = V()) {
    return this.spot(out, 'weight', 0, 0, -0.19);
  }
  head(out = V()) {
    return this.spot(out, 'weight', 0, 0, 0);
  }
}

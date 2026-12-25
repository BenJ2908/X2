// THE REST. The Quiet's champion: 4.6 m of layered felt with a muffled bell for a head, two piano dampers for fists, hung
// with old wax seals. Slow, sad, unstoppable.
//
// setPose(name)    stand     breathes, head low
//                  walk      (also chosen by itself while speed > 0.15; good up to about 1.5 m/s)
//                  raise     both fists go up over its head and stay there. Give it 1.1 s before slam
//                  slam      down they come. They land SLAM_AT (0.32 s) after the call; it stays bent for a second, then stands
//                  hush      opens its arms and the bell swings: the wave leaves at HUSH_AT (1.0 s) of 2.4 s, then stands
//                  sweep     one arm goes round in front of it, lands across at SWEEP_AT (0.55 s) of 1.5 s
//                  kneel     sinks on its knees and holds its head
//                  collapse  finished: sits, folds, and sets its own bell down on the floor, in 4 s. fall() does this too
// pose             the current one, poseT seconds into it
// aim(yaw, pitch)  the head turns to look (60 degrees). It also follows actor.look by itself
// hideSeal(i)      seal i cracks off (0 chest, 1 its right shoulder, 2 its left shoulder, 3 belly, 4 back). seals[i] is false after
//                  Seals show cracks as they weaken if the actor has seals[] and sealHp
// fist(out, i)     where fist i is (0 right, 1 left). onStep(i, point) is called as each foot lands
// Parts for rayHit seal0..seal4 (while they hang), head, body, arm, leg
// muzzle/head      the glass eye that hangs under the bell where a clapper would be
// It makes its own steps ('rest_step', dust, a shake for whoever is near). The brain makes the sounds of slams and hushes
// size             { radius: 1.05, height: 4.4 }
import * as THREE from 'three';
import { Spring, angleDelta, clamp, damp, lerp, smooth } from '../../core/util.js';
import { Machine } from './machine.js';
import { Feet, Scrap, knee, point } from './limbs.js';
import { ANKLE, EYE_Y, FIST, JOINT, LIP, LO, SEALS, SH, TH, UP, buildRest } from './rest-model.js';

const V = () => new THREE.Vector3();
const _a = V();
const _b = V();
const _k = V();
const _o = V();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _r = new THREE.Quaternion();
const _e = new THREE.Euler();
const FRONT = new THREE.Vector3(0, 0, -1);
const NAMES = ['R', 'L'];
const FAR = 9; // how fast hands may be asked to move before the spring is given up for a straight line

/**
 * Where everything is wanted in each pose. down: hips lower by; bow: belly and chest bend forward by; hands: right wrist
 * [out, up, ahead], the left mirrors it; flat: 1 keeps the damper level with the floor; k: how quickly the arms obey.
 */
const POSES = {
  stand: { down: 0.05, belly: 0.05, chest: 0.09, neck: 0, hand: [1.36, 1.13, 0.34], flat: 0.25, k: 26 },
  walk: { down: 0.08, belly: 0.09, chest: 0.12, neck: 0.05, hand: [1.34, 1.16, 0.4], flat: 0.2, k: 26 },
  raise: { down: 0.16, belly: -0.16, chest: -0.22, neck: -0.12, hand: [0.84, 4.4, 0.06], flat: 0, k: 34 },
  slam: { down: 0.62, belly: 0.4, chest: 0.42, neck: 0.1, hand: [0.4, 0.9, 2.62], flat: 1, k: 200 },
  hush: { down: 0, belly: -0.12, chest: -0.2, neck: -0.18, hand: [2.3, 3.3, 0.5], flat: 0, k: 40 },
  sweep: { down: 0.2, belly: 0.14, chest: 0.12, neck: 0, hand: [1.4, 1.3, 0.3], flat: 0.3, k: 60 },
  kneel: { down: 0.76, belly: 0.16, chest: 0.24, neck: 0.16, hand: [0.66, 2.02, 1.18], flat: 0, k: 30 },
  collapse: { down: 0.98, belly: 0.3, chest: 0.34, neck: 0.1, hand: [1.5, 0.3, 1.25], flat: 0.2, k: 20 },
};
const LASTS = { slam: 1.55, hush: 2.4, sweep: 1.5 };

export class Rest extends Machine {
  static size = { radius: 1.05, height: 4.4 };
  constructor(G) {
    super(G, 'rest', buildRest, { height: 4.6, shadow: 1.75, reach: 1.7, farAt: 30 });
    this._shapes();
    this.broad = 4.2;
    this.flinchK = 0.4;
    this.pose = 'stand';
    this.poseT = 0;
    this.seals = [true, true, true, true, true];
    this.SLAM_AT = 0.32;
    this.HUSH_AT = 1;
    this.SWEEP_AT = 0.55;
    this.onStep = null;
    this.s = {
      down: new Spring(40, 11, 0.05),
      belly: new Spring(38, 9),
      chest: new Spring(38, 9),
      neck: new Spring(30, 7),
      twist: new Spring(40, 11),
      roll: new Spring(34, 9),
      squash: new Spring(150, 12),
      look: new Spring(16, 6),
      nod: new Spring(20, 6),
    };
    this.swing = { x: new Spring(11, 1.1), z: new Spring(11, 1.1) }; // the bell on its hook
    this.clap = { x: new Spring(17, 0.7), z: new Spring(17, 0.7) }; // the eye in the bell
    this.hand = [0, 1].map((i) => ({ p: V().set(i ? -1.36 : 1.36, 1.13, -0.34), v: V(), to: V(), at: V(), flat: 0.25 }));
    this.arm = 0; // which one sweeps
    this.hook = V();
    this.hookV = V();
    this.feet = new Feet(
      [
        [0.47, -0.02],
        [-0.47, -0.02],
      ],
      { trigger: 0.46, time: 0.66, lift: 0.2, lead: 0.16, haste: 0.1, sway: 4.5, onStep: (i, f, v) => this._stepped(i, f, v) },
    );
    this.kneel = 0;
    this.wax = SEALS.map(() => ({ jolt: new Spring(420, 13), sway: new Spring(30, 3), crack: 0 }));
    this.scrap = new Scrap();
    this.chunks = [];
    this.floored = null;
  }
  _shapes() {
    const pill = (part, joint, a, b, r) => ({ part, joint, a, b, r });
    this.waxShapes = SEALS.map((s, i) => ({ part: `seal${i}`, joint: `seal${i}`, a: [0, 0.03, 0], r: s.r * 1.25 }));
    this.shapes = [
      ...this.waxShapes,
      pill('head', 'bell', [0, -0.45, 0], [0, -0.85, 0], 0.46),
      { part: 'head', joint: 'clap', a: [0, EYE_Y + 0.34, 0], r: 0.19 },
      pill('body', 'neck', [0, 0.1, 0.1], [0, 0.95, -0.05], 0.24),
      pill('body', 'neck', [0, 0.95, -0.05], [0, 0.95, -0.85], 0.16),
      pill('body', 'chest', [-0.3, 0.1, -0.1], [0.3, 0.1, -0.1], 0.86),
      pill('body', 'chest', [-0.32, 0.5, -0.16], [0.32, 0.5, -0.16], 0.55),
      pill('body', 'belly', [-0.2, -0.25, 0], [0.2, -0.25, 0], 0.93),
      pill('body', 'hips', [-0.15, -0.55, 0], [0.15, -0.55, 0], 0.86),
      ...NAMES.flatMap((n) => [
        pill('arm', `pad${n}`, [0, -0.15, 0], null, 0.42),
        pill('arm', `up${n}`, [0, 0, 0], [0, -UP, 0], 0.27),
        pill('arm', `lo${n}`, [0, 0, 0], [0, -LO, 0], 0.25),
        { part: 'arm', joint: `fi${n}`, a: [0, (FIST.top + FIST.felt) / 2, 0], box: [FIST.w / 2, (FIST.top - FIST.felt) / 2, FIST.d / 2] },
        pill('leg', `th${n}`, [0, 0, 0], [0, -TH, 0], 0.32),
        pill('leg', `sh${n}`, [0, 0, 0], [0, -SH, 0], 0.3),
      ]),
    ];
  }

  // ---- what the brain calls ------------------------------------------------------------------
  setPose(n) {
    if (!POSES[n] || (this.pose === 'collapse' && n !== 'collapse')) return;
    if (n === this.pose && !LASTS[n]) return;
    this.was = this.pose;
    this.pose = n;
    this.poseT = 0;
    this.hit = false;
    for (const h of this.hand) h.at.copy(h.p);
    if (n === 'sweep') this.arm = this.aimed > 0 && this.want > 0 ? 1 : this.want < 0 ? 0 : 1 - this.arm;
  }
  hideSeal(i) {
    if (!this.seals[i]) return;
    this.seals[i] = false;
    this.waxShapes[i].off = true;
    this._fresh();
    const { j } = this;
    const s = Math.sin(SEALS[i].a ?? 0);
    const n = _a.set(0, 1, 0).applyQuaternion(_q.setFromRotationMatrix(_m.extractRotation(j[`seal${i}`].matrixWorld)));
    const c = Math.cos(this.root.rotation.y);
    const w = Math.sin(this.root.rotation.y);
    const x = n.x * c - n.z * w;
    const z = n.x * w + n.z * c;
    ['sa', 'sb', 'tail'].forEach((k, q) => {
      const o = j[`${k}${i}`];
      j.root.attach(o);
      const v = q === 2 ? 0.6 : 1.7 + Math.random();
      const p = this.scrap.throw(o, {
        v: [x * v + (q - 0.5) * 0.9 * (s || 1), 1.6 + Math.random() * (q === 2 ? 0.2 : 1.4), z * v],
        w: [3 - q * 5, 2 + q, 4 - q * 3],
        r: 0.03,
        bounce: 0.25,
      });
      this.chunks.push({ p, life: 3.4 + Math.random() * 0.8 });
    });
    this.s.chest.kick(i === 4 ? 1.2 : -1.2);
    this.s.roll.kick((i === 1 ? 1 : i === 2 ? -1 : 0) * 1.6);
    this.swing.x.kick(1.8);
  }
  fist(out = V(), i = 0) {
    return this.spot(out, `fi${NAMES[i]}`, 0, (FIST.wood + FIST.felt) / 2, 0);
  }
  onPlay() {}
  flinch(hit, dmg) {
    super.flinch(hit, dmg);
    const p = hit?.part;
    if (p?.startsWith?.('seal')) {
      this.wax[+p[4]].jolt.kick(4 + dmg * 0.1);
      this.s.chest.kick(+p[4] === 4 ? 0.35 : -0.35);
    } else if (p === 'head') this.swing.x.kick(0.6);
  }
  wreck() {
    this.setPose('collapse');
  }

  // ---- every frame ---------------------------------------------------------------------------
  animate(dt, a) {
    this.poseT += dt;
    this.want =
      this.aimed > 0 ? angleDelta(a.yaw, this.look.yaw) : a.look ? angleDelta(a.yaw, Math.atan2(a.pos.x - a.look.x, a.pos.z - a.look.z)) : 0;
    if (LASTS[this.pose] && this.poseT > LASTS[this.pose]) this.setPose('stand');
    if (this.pose === 'stand' && a.speed > 0.15) this.setPose('walk');
    else if (this.pose === 'walk' && a.speed <= 0.1) this.setPose('stand');
    this._play(dt, a);
  }
  ruin(dt, a) {
    this.poseT += dt;
    this._play(dt, a);
  }
  _play(dt, a) {
    const P = POSES[this.pose];
    const T = this.poseT;
    const feet = this.feet;
    const kneeling = this.pose === 'kneel' || this.pose === 'collapse';
    this.kneel = damp(this.kneel, kneeling ? 1 : 0, 3.2, dt);
    feet.update(dt, a, this.pose !== 'walk' && this.pose !== 'stand');
    this._body(dt, a, P, T);
    this._bell(dt, a, T);
    this._arms(dt, a, P, T);
    this._legs(dt, a);
    this._skirts(dt, a);
    this._seals(dt, a);
    this._light(dt, a, T);
    this._impact(T);
  }

  // ---- trunk ---------------------------------------------------------------------------------
  _body(dt, a, P, T) {
    const { j, s, feet } = this;
    const t = this.t;
    const breath = Math.sin(t * 0.95);
    let { down, belly, chest, neck } = P;
    let twist = 0;
    let roll = feet.shift.x * 0.34;
    let quick = 1;
    const pose = this.pose;
    if (pose === 'raise') {
      const dip = Math.exp(-T * 5);
      down += dip * 0.3;
      chest += dip * 0.7;
    } else if (pose === 'slam') {
      quick = T < 0.36 ? 6 : 1;
      if (T > 1.1) {
        const up = smooth(clamp((T - 1.1) / 0.45));
        down = lerp(down, 0.3, up);
        chest *= 1 - 0.4 * up;
      }
    } else if (pose === 'hush') {
      const go = smooth(clamp((T - 0.72) / 0.28));
      const after = smooth(clamp((T - 1.3) / 1));
      chest = lerp(lerp(chest - 0.1, 0.34, go), 0.12, after);
      belly = lerp(belly, 0.1, go);
      neck = lerp(neck - 0.1, 0.24, go) * (1 - after);
      quick = go > 0 && go < 1 ? 5 : 1.4;
    } else if (pose === 'sweep') {
      const w = this.arm ? 1 : -1;
      const wind = smooth(clamp(T / 0.36));
      const go = smooth(clamp((T - 0.36) / 0.32));
      twist = w * (wind * 0.62 - go * 1.35) * (1 - smooth(clamp((T - 0.95) / 0.5)));
      roll += w * 0.1 * (wind - 2 * go);
      quick = 3.4;
    } else if (pose === 'collapse') {
      // knees first, then a long bow until the bell is on the floor
      const k = smooth(clamp(T / 1.1));
      const f = smooth(clamp((T - 1.1) / 1.9));
      down = lerp(0.3, down, k);
      belly = lerp(0.02, 0.3, f);
      chest = lerp(0.2, 0.52, f);
      if (T > 2.7 && !this.floored) this.reachDown = (this.reachDown || 0) + dt * 0.3;
      neck = lerp(0.1, 0.42, f) + (this.reachDown || 0);
      roll += 0.09 * Math.sin(T * 3.1) * (1 - f);
      quick = 1.6;
    } else if (pose === 'kneel') chest += 0.03 * Math.sin(t * 5.2) * Math.exp(-T);
    s.down.target = down + breath * 0.014;
    s.belly.target = belly + breath * 0.008;
    s.chest.target = chest - breath * 0.022;
    s.neck.target = neck + breath * 0.012;
    s.twist.target = twist;
    s.roll.target = roll;
    for (const n of ['down', 'belly', 'chest', 'neck', 'twist', 'roll']) this._spring(s[n], dt, quick);
    s.squash.step(dt);
    let up = 0;
    for (const f of feet.list) up = Math.max(up, f.air);
    const q = s.squash.x;
    j.hips.position.set(feet.shift.x * 0.55, JOINT.hips[1] - s.down.x + q + up * 0.05, JOINT.hips[2] + feet.shift.z * 0.5 + this.kneel * 0.1);
    j.hips.rotation.set(-s.belly.x * 0.3 + this.lean.x.x, s.twist.x * 0.25, s.roll.x * 0.4 + this.lean.z.x);
    j.belly.rotation.set(-s.belly.x * 0.7, s.twist.x * 0.35, s.roll.x * 0.3);
    j.belly.position.y = j.belly.rest.y + q * 0.5;
    j.chest.rotation.set(-s.chest.x, s.twist.x * 0.4, -s.roll.x * 0.35);
    j.chest.position.y = j.chest.rest.y + q * 0.7 + breath * 0.012;
    j.chest.scale.setScalar(1 + breath * 0.008);
    j.neck.rotation.set(-s.neck.x, s.look.x * 0.18, 0);
    _m.compose(j.hips.position, j.hips.quaternion, j.hips.scale);
    this.toChest = (this.toChest || new THREE.Matrix4()).copy(_m);
    for (const n of ['belly', 'chest']) {
      j[n].updateMatrix();
      this.toChest.multiply(j[n].matrix);
    }
  }
  /** Springs that can be told to hurry: the same curve, run faster. */
  _spring(s, dt, k) {
    const n = Math.max(1, Math.ceil((dt * k) / 0.02));
    for (let i = 0; i < n; i++) s.step((dt * k) / n);
  }

  // ---- bell ----------------------------------------------------------------------------------
  /** It hangs. Whatever the hook does, the bell finds out a little later, and the eye later still. */
  _bell(dt, a, T) {
    const { j, s, swing, clap } = this;
    j.neck.updateMatrix();
    _m.copy(this.toChest).multiply(j.neck.matrix);
    _a.copy(j.bell.rest).applyMatrix4(_m);
    if (!this._hung) {
      this.hook.copy(_a);
      this._hung = true;
    }
    if (dt > 0) {
      _b.copy(_a).sub(this.hook).divideScalar(dt);
      swing.x.v += clamp((_b.z - this.hookV.z) * -0.6, -1.5, 1.5);
      swing.z.v += clamp((_b.x - this.hookV.x) * 0.6, -1.5, 1.5);
      this.hookV.copy(_b);
      this.hook.copy(_a);
    }
    if (this.pose === 'hush') {
      swing.x.target = T < 0.74 ? 0.62 * smooth(T / 0.74) : T < 1 ? -0.7 : 0;
      this._spring(swing.x, dt, T > 0.7 && T < 1.06 ? 5 : 2.2);
    } else {
      swing.x.target = this.pose === 'raise' ? 0.16 : 0;
      swing.x.step(dt);
    }
    swing.z.step(dt);
    if (this.pose === 'collapse' && _a.y < LIP + 0.004) this._land(_a);
    const f = this.floored;
    if (f) {
      _a.set(f.x, LIP + 0.004 + Math.abs(Math.sin(f.t * 9)) * 0.03 * Math.exp(-f.t * 4), f.z);
      f.t += dt;
      swing.x.x = 0.05 * Math.sin(f.t * 9) * Math.exp(-f.t * 3.2);
      swing.z.x = 0.035 * Math.cos(f.t * 8) * Math.exp(-f.t * 3);
    }
    s.look.target = f ? 0 : clamp(this.want || 0, -1.05, 1.05) * (this.pose === 'kneel' || this.pose === 'collapse' ? 0.15 : 1);
    s.look.step(dt);
    // upright in the body's frame, then undone for the neck it hangs from
    _r.setFromRotationMatrix(_m).invert();
    _q.setFromEuler(_e.set(clamp(swing.x.x, -0.9, 0.9), s.look.x, clamp(swing.z.x, -0.7, 0.7), 'YXZ'));
    j.bell.quaternion.copy(_r).multiply(_q);
    j.bell.position.copy(_a).applyMatrix4(_m.invert());
    clap.x.target = clap.z.target = 0;
    clap.x.v += (swing.x.v - (this._sx || 0)) * -0.7;
    clap.z.v += (swing.z.v - (this._sz || 0)) * -0.7;
    this._sx = swing.x.v;
    this._sz = swing.z.v;
    clap.x.step(dt);
    clap.z.step(dt);
    s.nod.target = f ? 0 : clamp((this.aimed > 0 ? -this.look.pitch : 0) + 0.22, -0.3, 0.6);
    s.nod.step(dt);
    const lim = f ? 0.14 : 0.42; // once it is down there is no room to swing
    if (f) clap.x.v *= 1 - Math.min(0.9, dt * 6);
    j.clap.rotation.set(clamp(clap.x.x, -lim, lim) - s.nod.x * 0.35, 0, clamp(clap.z.x, -lim, lim));
    j.clap.position.y = damp(j.clap.position.y, j.clap.rest.y + (f ? 0.3 : 0), 12, dt);
  }
  _land(at) {
    if (this.floored) return;
    this.floored = { x: at.x, z: at.z, t: 0 };
    this.G.audio?.at?.('rest_step', this.spot(_o, 'bell', 0, -LIP, 0), { vol: 0.8, range: 40 });
    this._dust(this.spot(_o, 'bell', 0, -LIP, 0), 1.3);
  }

  // ---- arms ----------------------------------------------------------------------------------
  _arms(dt, a, P, T) {
    const { j, feet } = this;
    for (let i = 0; i < 2; i++) {
      const n = NAMES[i];
      const k = i ? -1 : 1;
      const h = this.hand[i];
      const w = h.to.set(P.hand[0] * k, P.hand[1], -P.hand[2]);
      let flat = P.flat;
      let stiff = P.k;
      const pose = this.pose;
      if (pose === 'walk') {
        const f = feet.list[1 - i];
        w.z += clamp(f.local.z, -0.6, 0.6) * 0.62;
        w.y += Math.abs(f.local.z) * 0.12;
        w.x += k * f.air * 0.05;
      } else if (pose === 'stand') w.y += Math.sin(this.t * 0.95 + 0.6 + i) * 0.018;
      else if (pose === 'raise') {
        w.y += Math.sin(this.t * 17 + i * 2) * 0.012;
        w.lerp(_o.set(1.7 * k, 2.6, -0.9), Math.exp(-T * 4.5) * 0.9); // out and round, not through its own bell
      } else if (pose === 'slam') {
        const g = clamp(T / this.SLAM_AT);
        if (g < 1) {
          this._swingDown(h, w, g * g * (1.6 - 0.6 * g), k);
          flat = smooth(g * 1.3 - 0.3);
          h.flat = flat;
          this._reach(i, n, k, h, 0);
          continue;
        }
        if (T > 1.1) w.lerp(_o.set(1.1 * k, 1.1, -1.2), smooth(clamp((T - 1.1) / 0.5)));
      } else if (pose === 'hush') {
        const go = smooth(clamp((T - 0.74) / 0.3));
        const after = smooth(clamp((T - 1.3) / 1.0));
        w.y += 0.35 * smooth(T / 0.7) - go * 0.9;
        w.z -= go * 0.5 - 0.6 * smooth(T / 0.7) * (1 - go);
        w.lerp(_o.set(1.4 * k, 1.2, -0.4), after);
        stiff = go > 0 && go < 1 ? 160 : 40;
      } else if (pose === 'sweep' && i === this.arm) {
        this._swingRound(h, w, T, k);
        h.flat = 0;
        this._reach(i, n, k, h, dt);
        continue;
      } else if (pose === 'kneel') w.y += Math.sin(this.t * 5) * 0.012;
      else if (pose === 'collapse') {
        const f = smooth(clamp((T - 0.7) / 1.3));
        w.lerp(_o.set(1.35 * k, 0.94, -0.75), 1 - f);
        w.x += k * i * 0.14;
      }
      this._chase(h, w, stiff, dt);
      h.flat = damp(h.flat, flat, 8, dt);
      this._reach(i, n, k, h, dt);
    }
  }
  /** Out to the side and back, then right across the front of it at chest height. */
  _swingRound(h, w, T, k) {
    const wind = smooth(clamp(T / 0.34));
    const go = smooth(clamp((T - 0.36) / 0.36));
    const ang = lerp(lerp(-0.25, -0.75, wind), 2.5, go);
    const r = lerp(1.7, 2.15, Math.sin(Math.PI * go));
    _k.set(k * (0.3 + Math.cos(ang) * r), lerp(2.6, 2.2, go) - 0.1 * Math.sin(Math.PI * go), -0.35 - Math.sin(ang) * r);
    _k.lerpVectors(h.at, _k, smooth(clamp(T / 0.26)));
    h.p.lerpVectors(_k, w, smooth(clamp((T - 0.98) / 0.5)));
    h.v.set(0, 0, 0);
  }
  /** Over the top and down in front, along a wheel rather than a line. */
  _swingDown(h, w, g, k) {
    _b.set(0.9 * k, 2.6, -0.5);
    _a.copy(h.at).sub(_b);
    _k.copy(w).sub(_b);
    const a0 = Math.atan2(_a.y, -_a.z);
    const a1 = Math.atan2(_k.y, -_k.z);
    const r = lerp(Math.hypot(_a.y, _a.z), Math.hypot(_k.y, _k.z), g);
    const q = lerp(a0, a1, g);
    h.p.set(lerp(h.at.x, w.x, g), _b.y + Math.sin(q) * r, _b.z - Math.cos(q) * r);
    h.v.set(0, 0, 0);
  }
  _chase(h, w, k, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.016));
    const d = dt / n;
    const c = 2 * Math.sqrt(k) * 0.82;
    for (let q = 0; q < n; q++) {
      h.v.x += ((w.x - h.p.x) * k - h.v.x * c) * d;
      h.v.y += ((w.y - h.p.y) * k - h.v.y * c) * d;
      h.v.z += ((w.z - h.p.z) * k - h.v.z * c) * d;
      const s = h.v.length();
      if (s > FAR) h.v.multiplyScalar(FAR / s);
      h.p.addScaledVector(h.v, d);
    }
  }
  _reach(i, n, k, h, dt = 0) {
    const { j } = this;
    _a.set((JOINT.arm[0] - JOINT.chest[0]) * k, JOINT.arm[1] - JOINT.chest[1], JOINT.arm[2] - JOINT.chest[2]).applyMatrix4(this.toChest);
    _b.copy(h.p);
    const up = this.pose === 'raise' || (this.pose === 'slam' && this.poseT < 0.2);
    if (this.pose === 'kneel') _o.set(1.1 * k, -1, -0.1);
    else if (up) _o.set(1.4 * k, 0, 0.35);
    else _o.set(0.75 * k, 0.12, 1);
    knee(_a, _b, UP, LO, _o, _k);
    const lift = Math.max(0, 0.3 - _b.y);
    _b.y += lift; // wrists do not go through floors
    point(j[`up${n}`], _a, _k, FRONT);
    point(j[`lo${n}`], _k, _b, FRONT);
    const f = j[`fi${n}`];
    f.position.copy(_b);
    f.quaternion.copy(j[`lo${n}`].quaternion);
    if (h.flat > 0.001) f.quaternion.slerp(_q.setFromEuler(_e.set(0, this.s.twist.x * 0.5, 0, 'YXZ')), h.flat);
    // the shoulder pad goes about half way with the arm
    _k.sub(_a).normalize();
    const p = j[`pad${n}`];
    const out = clamp(_k.x * k, -0.3, 1);
    const fwd = clamp(-_k.z, -0.7, 1);
    p.rotation.z = damp(p.rotation.z, k * (clamp(_k.y + 0.75, 0, 1.6) * 0.42 + out * 0.12), 14, dt);
    p.rotation.x = damp(p.rotation.x, fwd * 0.34, 14, dt);
  }

  // ---- legs and skirts -------------------------------------------------------------------------
  _legs() {
    const { j, feet, kneel } = this;
    j.hips.updateMatrix();
    this.knees = this.knees || [V(), V()];
    for (let i = 0; i < 2; i++) {
      const n = NAMES[i];
      const k = i ? -1 : 1;
      const f = feet.list[i];
      _a.set(JOINT.leg[0] * k, JOINT.leg[1] - JOINT.hips[1], JOINT.leg[2] - JOINT.hips[2]).applyMatrix4(j.hips.matrix);
      const back = kneel * (0.62 + i * 0.12);
      const foot = j[`ft${n}`];
      foot.position.set(f.local.x + k * kneel * 0.12, f.local.y + kneel * 0.1, f.local.z + back);
      foot.rotation.set(-kneel * 0.95 - f.air * 0.16, -k * 0.13, 0);
      _b.set(0, ANKLE, 0.02).applyEuler(foot.rotation).add(foot.position);
      _o.set(0.28 * k, 0, -1);
      knee(_a, _b, TH, SH, _o, _k);
      _k.y = Math.max(_k.y, 0.3);
      point(j[`th${n}`], _a, _k, FRONT);
      point(j[`sh${n}`], _k, _b, FRONT);
      this.knees[i].copy(_k);
    }
  }
  _stepped(i, f, v = 0) {
    this.s.squash.kick(-0.55);
    this.swing.x.kick(0.12);
    const P = this.G.player;
    const d = P?.pos ? Math.hypot(P.pos.x - f.p.x, P.pos.z - f.p.z) : 99;
    this.G.audio?.at?.('rest_step', f.p, { vol: 0.75 + v * 0.15, range: 70 });
    if (d < 14 && P.active) P.shake?.(0.22 * (1 - d / 14));
    this._dust(f.p, 0.9);
    this.onStep?.(i, f.p);
  }
  _dust(p, r) {
    const f = this.G.fx;
    if (f?.burst) f.burst('dust', { x: p.x, y: p.y + 0.04, z: p.z }, { r });
  }
  /** The skirts are pushed by the knees, left behind by the walk, and pile up on the floor when it kneels. */
  _skirts(dt, a) {
    const { j, s } = this;
    const c = Math.cos(a.yaw);
    const w = Math.sin(a.yaw);
    const vx = a.vel ? a.vel.x * c - a.vel.z * w : 0;
    const vz = a.vel ? a.vel.x * w + a.vel.z * c : 0;
    const d = Math.max(0, s.down.x - s.squash.x);
    const lift = Math.max(0, d - 0.1) * 0.86;
    const puddle = smooth(clamp((d - 0.25) / 0.7));
    const [r, l] = this.knees;
    const put = (n, x, z) => {
      const h = j[`hem${n}`];
      h.position.x = damp(h.position.x, h.rest.x * (1 + puddle * 0.3) + x, 7, dt);
      h.position.y = damp(h.position.y, h.rest.y + lift, 12, dt);
      h.position.z = damp(h.position.z, h.rest.z * (1 + puddle * 0.36) + z, 7, dt);
    };
    const drag = clamp(-vz * 0.14, -0.2, 0.25);
    put('F', -vx * 0.08, Math.min(0, Math.min(r.z, l.z) + 0.3) * 0.7 + Math.max(0, drag) * 0.4);
    put('B', -vx * 0.16, Math.max(0, Math.max(r.z, l.z) - 0.35) * 0.6 + drag * 1.5);
    put('R', Math.max(0, r.x - 0.62) * 0.8 - vx * 0.08, r.z * 0.3 + drag);
    put('L', Math.min(0, l.x + 0.62) * 0.8 - vx * 0.08, l.z * 0.3 + drag);
  }

  // ---- seals ---------------------------------------------------------------------------------
  _seals(dt, a) {
    const { j } = this;
    this.scrap.update(dt);
    for (const c of this.chunks) {
      if (c.life <= 0) continue;
      c.life -= dt;
      c.p.joint.scale.setScalar(Math.max(0.0001, clamp(c.life / 0.4)));
      if (c.life <= 0) c.p.still = true;
    }
    const push = this.s.chest.v * 0.05 + this.swing.x.v * 0.015;
    for (let i = 0; i < 5; i++) {
      if (!this.seals[i]) continue;
      const w = this.wax[i];
      const left = a?.seals && a.sealHp ? clamp(a.seals[i] / a.sealHp) : 1;
      w.crack = damp(w.crack, 1 - left, 10, dt);
      w.jolt.step(dt);
      const r = SEALS[i].r;
      const gap = w.crack * r * 0.11 + Math.abs(w.jolt.x) * 0.06;
      j[`sa${i}`].position.x = -gap;
      j[`sb${i}`].position.x = gap;
      j[`sa${i}`].rotation.set(0, w.crack * 0.05, w.crack * 0.13 + w.jolt.x * 0.5);
      j[`sb${i}`].rotation.set(0, -w.crack * 0.09, -w.crack * 0.1 - w.jolt.x * 0.4);
      w.sway.target = Math.sin(this.t * 0.8 + i * 1.7) * 0.03;
      w.sway.v += push * (i % 2 ? 1 : 0.8);
      w.sway.step(dt);
      j[`tail${i}`].rotation.set(clamp(w.sway.x, -0.6, 0.1) - 0.05, w.sway.x * 0.3, 0);
    }
  }

  // ---- eye, and landings -----------------------------------------------------------------------
  _light(dt, a, T) {
    let g = 1 + 0.12 * Math.sin(this.t * 0.95);
    let k = 7;
    if (this.pose === 'raise') g = 1.6;
    else if (this.pose === 'hush') {
      g = T < 1 ? 1 + 2.2 * smooth(T) : 4.4 * Math.exp(-(T - 1) * 1.6) + 0.5;
      k = 20;
    } else if (this.pose === 'kneel') g = 0.5 + 0.12 * Math.sin(this.t * 5);
    else if (this.pose === 'collapse') g = T < 2.8 ? 0.7 - 0.12 * T : Math.max(0, 0.36 - (T - 2.8) * 0.3);
    this.u.uGlow.value = damp(this.u.uGlow.value, g + this.flash * 0.6, k, dt);
  }
  /** What each pose does to the body at the moment it lands. */
  _impact(T) {
    if (this.hit) return;
    if (this.pose === 'slam' && T >= this.SLAM_AT) {
      this.s.squash.kick(-1.3);
      this.swing.x.kick(-3.2);
    } else if (this.pose === 'kneel' && T >= 0.62) {
      this.s.squash.kick(-0.8);
      this.G.audio?.at?.('rest_step', this.root.position, { vol: 1, range: 60 });
      this._dust(this.root.position, 1.8);
    } else if (this.pose === 'collapse' && T >= 0.8) {
      this.s.squash.kick(-0.9);
      this.G.audio?.at?.('rest_slam', this.root.position, { vol: 0.6, range: 60 });
      this._dust(this.root.position, 2.2);
    } else return;
    this.hit = true;
  }

  muzzle(out) {
    return this.head(out);
  }
  head(out = V()) {
    return this.spot(out, 'clap', 0, EYE_Y + 0.34, -0.17);
  }
}

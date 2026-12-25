// A person (or a suit with nobody in it): one skinned mesh, posed from scratch every frame.
//   new Body(G, look, { seed, shadow: false })   look: a name from looks.js
// What it does comes in this order: the walk (gait.js), habits and clips (clips.js, layers.js), breath, eyes and knocks (life.js),
// then hips, back, head, hands and feet are solved onto the bones (limbs.js) and the cloth follows (cloth.js).
import * as THREE from 'three';
import { angleDelta, clamp, damp, lerp } from '../core/util.js';
import { castLook } from './looks.js';
import { Cloth } from './body/cloth.js';
import { Fall } from './body/fall.js';
import { habit, grip } from './body/clips.js';
import { Gait } from './body/gait.js';
import { Held } from './body/held.js';
import { hitShapes, rayBody } from './body/hits.js';
import { Layers } from './body/layers.js';
import { Life } from './body/life.js';
import * as limb from './body/limbs.js';
import { worn } from './body/plainer.js';
import { ARM, C, pose, soft } from './body/pose.js';
import { I, NB } from './body/rig.js';
import { Shadows } from './body/shadow.js';
import { Shield } from './body/shield.js';
import { Skeleton, Skin } from './body/skeleton.js';

export class Body {
  constructor(G, look, o = {}) {
    this.G = G;
    const mats = G.engine.mats;
    this.detail = G.engine.tier?.detail ? 1 : 0;
    const L = (this.look = castLook(G, look, o, this.detail));
    const { rig, def } = L;
    this.name = L.name;
    this.rig = rig;
    this.def = def;
    this.m = def.manner || {};
    this.empty = !!def.empty;
    this.root = new THREE.Group();
    this.root.name = 'body-' + L.name;
    this.u = mats.actorUniforms();
    this.u.uFlash.value.set(1, 0.93, 0.8, 0);
    this.sk = new Skeleton(rig);
    this.material = mats.actor(this.u, {});
    this.skin = new Skin(L.geometry, this.material, this.sk);
    this.skin.castShadow = this.skin.receiveShadow = !!G.level?.def?.sunShadow;
    this.root.add(this.skin);
    this._measure();
    this.limbs = limb.limbInfo(rig);
    this.gait = new Gait(rig, this.m);
    this.gait.onStep = (side, v) => this._step(v);
    this.tread = { vol: 0, range: 0, rate: 1 };
    this.cloth = new Cloth(rig, def.cloth);
    this.cloth.hem = L.hem;
    this.life = new Life(this);
    this.layers = new Layers(this);
    this.held = new Held(this);
    this.shapes = hitShapes(rig, def);
    this._extras();
    this.A = pose();
    this.P = pose();
    this._reset();
    this.shadows = G.level?.scene && o.shadow !== false ? Shadows.of(G.level) : null;
    this.patch = this.shadows ? this.shadows.rent() : -1;
    if (def.held) this.setHeld(def.held);
  }
  /** Heights the clips ask for, in metres. */
  _measure() {
    const { rig } = this;
    const { B } = rig;
    this.t = rig.t;
    this.hipH = B[I.hips * 3 + 1];
    this.ankle = rig.ankle;
    this.headY = this.eyeH = B[I.eyeL * 3 + 1];
    this.chinH = B[I.head * 3 + 1] - 0.012 * rig.t;
    this.shoulderH = B[I.armL * 3 + 1];
    this.reach = rig.crown * 0.72;
    this.front = this.look.front; // the belly, seen from the side
    const f = this.look.head;
    this.faceInfo = f ? { shut: f.lidUp - f.lidLow } : null;
  }
  /** Things that stop bullets without being part of anybody: drums on the back, a shield on the arm. */
  _extras() {
    const { def, rig } = this;
    this.extras = null;
    const spots = def.spots?.(rig);
    this.barrels = spots?.barrels;
    if (spots) {
      const { bone, at, h } = spots.box;
      this.tank = { part: 'tank', P: [0, 0, 0], R: new Float32Array(9), h, bone, at };
      this.extras = [this.tank];
    }
    if (def.shield) {
      this.shield = new Shield(this);
      this.extras = [this.shield.box];
    }
  }
  _reset() {
    Object.assign(this, {
      yaw: 0,
      aimW: 0,
      aimYaw: 0,
      aimPitch: 0,
      chestYaw: 0,
      lap: 0,
      loading: 0,
      loadPull: 0,
      shove: 0,
      feetHeld: 0,
      blink: 0,
      squint: 0,
      browRest: 0,
      seat: 0.5,
      onSeat: false,
      asleep: false,
      pointYaw: 0,
      pointBow: 0,
      o: {},
      fallen: null,
      rising: null,
      wait: 0,
      due: 0,
      first: true,
    });
    this.nudge = [0, 0, 0];
    this.claimed = [0, 0]; // how much of the left and right hand a clip has taken
    this.gest = { start: 0, end: 0, kind: 0, side: 1 };
    this.seed = Math.random() * 10;
    this.aimed = { yaw: 0, pitch: 0, at: -1 };
    this.play4 = this.m.fingers ? new Float32Array(8) : null;
    this.tL = new Float32Array(3);
    this.tR = new Float32Array(3);
    this.keep = new Float32Array(ARM);
  }

  // ---- what others ask of it -----------------------------------------------------------------------------------
  setHeld(kind) {
    if (kind && !this.heldMat) this.heldMat = this.G.engine.mats.actor(this.u, {});
    this.held.set(kind, this.heldMat);
  }
  /** Where the gun should point: yaw in the world, pitch up. */
  aim(yaw, pitch) {
    this.aimed.yaw = yaw;
    this.aimed.pitch = pitch;
    this.aimed.at = this.life.t;
  }
  /** Start a clip; returns its length in seconds (0 = goes on until play('idle') or another clip). */
  play(name, o) {
    if (this.fallen && name !== 'getup') return 0;
    if (name === 'fire') {
      this.held.fire();
      this.life.stress = 1;
      return 0.2;
    }
    if (name === 'getup' && this.fallen) return this.fallen.rise();
    if (name === 'sit' || name === 'sleep') this._findSeat(name);
    return this.layers.play(name, o);
  }
  flinch(hit, dmg = 10) {
    if (this.fallen || !hit) return;
    const d = hit.dir;
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    const x = d ? c * d.x - s * d.z : 0;
    const z = d ? s * d.x + c * d.z : 0.6;
    this.life.knock(x, z, clamp(0.45 + dmg / 40, 0.5, 1.5) * (this.def.solid ? 0.45 : 1), hit.part);
  }
  rayHit(actor, o, d, max) {
    this.yaw = actor.yaw;
    return rayBody(this, o, d, max, this.extras);
  }
  /** End of the barrel in the world (i: which one, for people with two). */
  muzzle(out, i) {
    const p = _v;
    if (this.barrels) {
      const b = this.barrels[(i || 0) % this.barrels.length];
      this.sk.point(b.bone, b.at[0], b.at[1], b.at[2], p);
    } else if (this.held.gun) this.held.point(this.held.def.muzzle, p);
    else {
      const h = I.handR * 3;
      for (let k = 0; k < 3; k++) p[k] = this.sk.P[h + k];
      p[2] -= 0.12;
    }
    return this._out(p, out);
  }
  /** Middle of the head in the world. */
  head(out) {
    const { B } = this.rig;
    const e = I.eyeL * 3;
    this.sk.point(I.head, 0, B[e + 1], B[e + 2] * 0.3, _v);
    return this._out(_v, out);
  }
  _out(p, out) {
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    const r = this.root.position;
    return out.set(r.x + c * p[0] + s * p[2], r.y + p[1], r.z - s * p[0] + c * p[2]);
  }

  // ---- every frame -----------------------------------------------------------------------------------------------
  update(dt, a) {
    this.actor = a;
    this.yaw = a.yaw;
    if (dt <= 0 && !this.first) return;
    this.due += dt;
    if (!this.first && (this.wait -= dt) > 0) return;
    const step = Math.min(this.due, 0.25);
    this.due = 0;
    this.wait = this._lod();
    if (this.fallen) {
      this.fallen.update(step, a);
      return;
    }
    this._pose(Math.max(step, 1e-4), a);
    this.solve(this.P);
    this.shield?.update(step);
    this._shadow(a);
    this.first = false;
  }
  /** How long this one can go without moving, by how far off it is and whether anyone is looking. */
  _lod() {
    const cam = this.G.engine.camera;
    const p = this.root.position;
    if (!cam) return 0;
    const dx = p.x - cam.position.x;
    const dz = p.z - cam.position.z;
    const d = Math.hypot(dx, dz, p.y - cam.position.y);
    if (this.look.steps) {
      const scale = (this.G.engine.canvas?.height * cam.projectionMatrix.elements[5]) / 2 / d;
      const g = worn(this.look.steps, this.skin.geometry, scale || 99);
      if (this.skin.geometry !== g) this.skin.geometry = g;
    }
    const e = cam.matrixWorld.elements;
    const behind = d > 6 && dx * -e[8] + dz * -e[10] < 0;
    if (behind) return d > 25 ? 0.2 : 0.09;
    return d > 45 ? 0.15 : d > 25 ? 0.075 : 0;
  }

  _pose(dt, a) {
    const { P, A, m, gait, layers, life } = this;
    const armed = (this.armed = !!this.held.gun);
    const prop = this.held.prop && this.held.mesh ? this.held.def : null;
    this.propHand = prop ? (prop.left ? -1 : 1) : 0;
    this.steady = prop?.level ? this.propHand : 0; // this hand must not tip what is in it
    this.free = armed ? -1 : this.propHand ? -this.propHand : 1;
    this._aimState(dt, a);
    const aim = this.aimW;
    gait.update(dt, a.pos, a.yaw, a.L?.phys || this.G.level?.phys, A, {
      crouch: (this.low = damp(this.low || 0, clamp(a.crouch || 0), 9, dt)),
      stagger: 0.17 * aim,
      still: armed || this.talkW > 0.3,
    });
    P.set(A);
    this._posture(P, aim);
    this.claimed[0] = this.claimed[1] = 0;
    this.lap = this.loading = this.loadPull = this.shove = 0;
    if (armed) this._armedHands(P);
    else if (prop?.level) this._level(P, this.propHand);
    const still = 1 - Math.max(gait.walk, this.low);
    habit(P, this, life.t, still * (1 - this.talkW));
    this._auto(dt, a);
    this.pointYaw = life.wantYaw;
    this.pointBow = life.wantBow;
    layers.apply(P, dt);
    this.asleep = !!layers.has('sleep');
    life.update(dt, a, P);
    if (this.play4) this._fingers(life.t, still);
    this.held.update(dt, a.yaw);
    this.seatW = damp(this.seatW || 0, layers.has('sit') || (layers.has('sleep') && this.onSeat) ? 1 : 0, 5, dt);
    this.dt = dt;
  }
  /** How somebody carries themselves. */
  _posture(P, aim) {
    const { m } = this;
    const s = (m.stoop ?? 0.05) + (m.lean ?? 0) * (1 - aim);
    P[C.spBow] += s * 0.45;
    P[C.chBow] += s * 0.55;
    P[C.nkBow] += (m.stoop ?? 0) * 0.6;
    P[C.hdBow] -= (m.stoop ?? 0) * 0.6 - (m.chin ?? 0);
    if (aim < 0.001) return;
    // side on to the target, weight on the front foot, cheek on the stock
    const k = 1 - 0.6 * aim;
    for (const i of [C.spYaw, C.chYaw, C.spRoll, C.chRoll, C.hipYaw, C.hipRoll]) P[i] *= k;
    const { aimYaw: y, aimPitch: p } = this;
    P[C.hipYaw] -= 0.14 * aim;
    P[C.spYaw] += (-0.1 + y * 0.3) * aim;
    P[C.chYaw] += (-0.2 + y * 0.45) * aim;
    P[C.spBow] += (0.05 - p * 0.25) * aim;
    P[C.chBow] += (0.05 - p * 0.35) * aim;
    P[C.hipY] -= 0.03 * aim * this.t;
    P[C.hipF] += 0.02 * aim;
    P[C.hdRoll] += 0.13 * aim;
    P[C.nkBow] += 0.12 * aim;
    P[C.hdBow] -= 0.1 * aim;
    P[C.shrugR] += 0.12 * aim;
  }
  _aimState(dt, a) {
    const want = a.aiming && this.held.gun && !this.layers.has('stagger') ? 1 : 0;
    this.aimW = damp(this.aimW, want, want ? 9 : 6, dt);
    if (this.aimW < 0.001) this.aimW = 0;
    const fresh = this.aimed.at >= 0 && this.life.t - this.aimed.at < 0.6;
    const y = fresh ? clamp(angleDelta(a.yaw, this.aimed.yaw), -0.9, 0.9) : 0;
    const p = fresh ? clamp(this.aimed.pitch, -1, 1) : 0;
    this.aimYaw = this.aimW > 0.05 ? damp(this.aimYaw, y, 22, dt) : y;
    this.aimPitch = this.aimW > 0.05 ? damp(this.aimPitch, p, 22, dt) : p;
  }
  _armedHands(P) {
    const a = this.aimW;
    P[C.swingR] = lerp(0.12, 0.42, a);
    P[C.swingL] = lerp(0.2, 0.12, a);
    P[C.twistL] = P[C.twistR] = P[C.bendL] = P[C.bendR] = P[C.tiltL] = P[C.tiltR] = 0;
    P[C.curlR] = 0.92;
    P[C.indexR] = lerp(0.3, 0.55, a);
    P[C.thumbR] = 0.75;
    P[C.curlL] = 0.68;
    P[C.indexL] = 0.62;
    P[C.thumbL] = 0.3;
  }
  /** A full mug is carried upright. */
  _level(P, s) {
    const sway = this.gait.walk * 0.01 * Math.sin(this.gait.phase * 12.6);
    this.arms(P, s, 1, () => {
      this.hand(P, s, s * 0.19, 1.08 + sway, 0.27, { twist: 0.05, swing: 0.2 });
      grip(P, s, 'cup');
    });
  }
  /** Hands help the words along unless they have something better to do. */
  _auto(dt, a) {
    const talk = a.talking && !a.aiming && !this.layers.busy ? 1 : 0;
    this.talkW = damp(this.talkW || 0, talk, 4, dt);
    const l = this.layers.has('talk');
    if (talk && !l) this.layers.play('talk', AUTO);
    else if (!a.talking && l?.auto) l.on = false;
    if (this.layers.list.length && this.gait.v > 0.5) this.layers.stop((x) => x.c.base && x.c.feet && x.name !== 'kneel');
  }
  /** Ambry plays an organ nobody else can see. */
  _fingers(t, k) {
    for (let i = 0; i < 8; i++) {
      const beat = Math.sin(t * (2.1 + (i % 4) * 0.23) + i * 2.4) + Math.sin(t * 1.37 + i * 1.1) * 0.6;
      this.play4[i] = 0.42 * Math.max(0, beat - 0.55) * (0.35 + 0.65 * k);
    }
  }
  /** A chair, a bench or a crate under it? Otherwise the floor will do for sleeping. */
  _findSeat(name) {
    const r = this.root.position;
    const a = this.actor?.pos || r;
    const y = this.G.level?.phys?.floor(a.x, a.z, a.y + 0.8, 0.9);
    const h = y === null || y === undefined ? 0 : y - a.y;
    this.onSeat = h > 0.25 || (name === 'sleep' && !!this.layers.has('sit'));
    this.seat = h > 0.25 ? h : this.onSeat ? this.seat : 0.47;
    if (name === 'sit') this.onSeat = true;
  }

  // ---- for clips ------------------------------------------------------------------------------------------------------
  /**
   * Put a wrist at (x right, y up, f forward) in the body's space, metres for somebody 1.76 m tall
   * (scaled or abs: metres as they are). o: { twist, bend, tilt, swing, force }
   * Heights are those of somebody standing, and sink with the body on a seat; abs ones stay where they are, like a desk.
   */
  hand(P, s, x, y, f, o = NONE) {
    if (s > 0 && this.armed && !o.force) return;
    const k = o.scaled || o.abs ? 1 : this.t;
    const S = s > 0 ? this.limbs.R : this.limbs.L;
    const q = s > 0 ? ARM : 0;
    limb.trunk(this, P);
    limb.shoulder(this, P, S);
    const { P: J, R } = this.sk;
    const a = S.arm * 3;
    const c = I.chest * 9;
    const dx = x * k - J[a];
    const sunk = o.abs ? 0 : (this.hipH - J[I.hips * 3 + 1]) * (this.seatW || 0);
    const dy = y * k - sunk - J[a + 1];
    const dz = -f * k - J[a + 2];
    const n = this.limbs.len;
    P[C.outL + q] = ((R[c] * dx + R[c + 3] * dy + R[c + 6] * dz) * s) / n;
    P[C.upL + q] = (R[c + 1] * dx + R[c + 4] * dy + R[c + 7] * dz) / n;
    P[C.fwdL + q] = -(R[c + 2] * dx + R[c + 5] * dy + R[c + 8] * dz) / n;
    P[C.bendL + q] = o.bend || 0;
    P[C.tiltL + q] = o.tilt || 0;
    P[C.twistL + q] = o.twist ?? 0.3;
    P[C.swingL + q] = o.swing ?? 0.15;
    const i = s > 0 ? 1 : 0;
    this.claimed[i] = Math.max(this.claimed[i], this.armW ?? 1);
  }
  /** Do something with one arm at a given strength. */
  arms(P, s, w, fn) {
    if (w <= 0.001 || (s > 0 && this.armed)) return;
    const o = s > 0 ? C.outR : C.outL;
    const keep = this.keep;
    for (let i = 0; i < ARM; i++) keep[i] = P[o + i];
    this.armW = Math.min(1, w);
    fn();
    this.armW = undefined;
    if (w < 1) for (let i = 0; i < ARM; i++) P[o + i] = keep[i] + (P[o + i] - keep[i]) * w;
  }

  // ---- pose to bones ------------------------------------------------------------------------------------------------------
  solve(P) {
    const { sk, limbs, life, held, claimed } = this;
    const { R: S, L } = limbs;
    limb.trunk(this, P);
    const drop = limb.sink(this, P);
    if (drop > 0) for (const i of TRUNK) sk.P[i * 3 + 1] -= drop;
    const c = I.chest * 9;
    this.chestYaw = Math.atan2(sk.R[c + 2], sk.R[c + 8]);
    limb.head(this, P, life.yaw, life.bow, 0);
    this.headY = sk.P[I.head * 3 + 1] + 0.09 * this.t;
    limb.face(this, P, life.eyeYaw + P[C.eyeYaw], life.eyeBow + P[C.eyeBow]);
    limb.shoulder(this, P, L);
    limb.shoulder(this, P, S);
    limb.handAim(this, P, L, this.tL);
    limb.handAim(this, P, S, this.tR);
    const gun = held.gun;
    const door = this.shield && !this.shield.stray ? this.shield : null;
    if (door) {
      door.place(this.dt || 0.016);
      claimed[0] = 1;
      this.tL.set(door.hand);
    }
    if (gun) {
      held.place();
      for (let k = 0; k < 3; k++) {
        this.tL[k] = lerp(held.tL[k], this.tL[k], claimed[0]);
        this.tR[k] = lerp(held.tR[k], this.tR[k], claimed[1]);
      }
    }
    limb.arm(this, P, L, this.tL, door ? door.grip : gun ? held.gripL : null);
    limb.arm(this, P, S, this.tR, gun ? held.gripR : null);
    limb.leg(this, P, L);
    limb.leg(this, P, S);
    this.cloth.update(this.dt || 0.016, sk, this.gait.v * this.gait.right, this.gait.v * this.gait.fwd, this.seatW || 0);
    if (this.def.tail) this.cloth.tails(this.dt || 0.016, sk, this.root.position, this.yaw, this.def.tail);
    held.settle();
    if (this.tank) {
      const { bone, at, P: p, R: r } = this.tank;
      sk.point(bone, at[0], at[1], at[2], p);
      for (let i = 0; i < 9; i++) r[i] = sk.R[bone * 9 + i];
    }
    if (this.rising) this._rise();
    sk.write();
  }
  /** Coming round: from how it lay into the first of the getting up. */
  _rise() {
    const { rising: r, sk } = this;
    r.t += this.dt || 0.016;
    const w = 1 - soft(0, r.dur, r.t);
    if (w <= 0) this.rising = null;
    for (let i = 0; i < NB; i++) {
      for (let j = 0; j < 9; j++) _T[j] = r.R[i * 9 + j];
      limb.mixTurn(sk.R, i * 9, _T, w);
      for (let j = 0; j < 3; j++) sk.P[i * 3 + j] = lerp(sk.P[i * 3 + j], r.P[i * 3 + j], w);
    }
  }
  /** A foot comes down at v metres a second. def.step: a sound, [sound, how loud, how high], or null for none. */
  _step(v) {
    const s = this.def.step;
    if (s === null || this.G.level?.quiet) return;
    const [name, loud, high] = Array.isArray(s) ? s : [s || 'step_boot', 1, 1];
    this.tread.vol = clamp(0.16 + v * 0.11, 0.1, 0.6) * loud;
    this.tread.range = (6 + v * 4) * loud;
    this.tread.rate = (0.94 + Math.random() * 0.12) * high;
    this.G.audio?.at?.(name, this.root.position, this.tread);
  }
  _shadow(a) {
    const { shadows: S, patch: i, gait, sk } = this;
    if (i < 0) return;
    const { x, y, z } = this.root.position;
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    const h = I.hips * 3;
    const px = x + c * sk.P[h] + s * sk.P[h + 2];
    const pz = z - s * sk.P[h] + c * sk.P[h + 2];
    const air = a.grounded === false && a.vel?.y < -1.5 ? 0.3 : 1;
    const low = 1 + 0.5 * clamp(1 - sk.P[h + 1] / this.hipH);
    const w = 0.4 * this.t * (this.def.bulk ?? 1);
    S.put(i, px, y, pz, w * low, w * 0.85 * low, this.yaw, 0.42 * air);
    let n = 1;
    for (const f of [gait.L, gait.R]) {
      const b = (f.side > 0 ? I.footR : I.footL) * 3;
      const g = f.air ? f.ty : f.y;
      const up = Math.max(0, y + sk.P[b + 1] - g - this.ankle);
      const k = this.feetHeld > 0.5 ? 0.55 : clamp(1 - up * 3.2) * 0.62;
      const fx = x + c * sk.P[b] + s * sk.P[b + 2] - Math.sin(f.ayaw) * 0.045;
      const fz = z - s * sk.P[b] + c * sk.P[b + 2] - Math.cos(f.ayaw) * 0.045;
      S.put(i + n++, fx, g, fz, 0.115 * this.t, 0.2 * this.t, f.ayaw, k * air);
    }
  }
  /** Knocked out. hit.fall may name one of the ways to go (see fall.js); otherwise the hit decides. */
  fall(hit, a) {
    if (this.fallen) return;
    this.yaw = a?.yaw ?? this.yaw;
    if (this.first) this.solve(this.P);
    this.first = false;
    this.rising = null;
    this.fallen = new Fall(this, hit, a);
  }
  dropShield(fall) {
    this.shield?.drop(fall);
  }
  /** The muffler's brain says when its door is struck and when it goes. frac: how much of it is left. */
  hitShield(hit, frac) {
    this.shield?.hit(1 - frac);
  }
  breakShield(hit) {
    this.shield?.break(hit);
    this.flinch(hit, 30);
  }
  dispose() {
    this.shadows?.back(this.patch);
    this.patch = -1;
    this.held.clear();
    this.shield?.dispose();
    this.sk.dispose();
    this.material.dispose();
    this.heldMat?.dispose();
    this.root.removeFromParent();
  }
}
let sample = null;
/** For G.warmers: one suit with a gun in its hand, which is every shader a person can ask for. Kept from level to level. */
export function warmPeople(G, L) {
  Shadows.of(L);
  sample ??= new Body(G, 'hush', { seed: 0, shadow: false });
  return [sample.root];
}
const TRUNK = [I.hips, I.spine, I.chest];
const AUTO = { auto: true };
const NONE = {};
const _v = [0, 0, 0];
const _T = new Float32Array(9);

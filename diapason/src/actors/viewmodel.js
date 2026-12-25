// What you see of yourself: two arms, the gun in them, and how both answer to walking, turning, firing and flinching.
// Everything here is drawn in engine.vmScene with engine.vmCamera and lit from the room you are standing in.
// It knows nothing of ammunition or damage: weapons.js tells it what to hold, what to play and what the dials should say.
import * as THREE from 'three';
import { GUNS } from '../gfx/guns.js';
import { gunMaterial, rigGun } from '../gfx/guns/rig.js';
import { lerpPose, makeArms } from '../gfx/hands.js';
import { Spring, clamp, damp, lerp, noise1, smooth, wrapAngle } from '../core/util.js';
import { Clip, hold, place, readPose } from './view/tracks.js';
import { HANDS, HOLDS } from './view/grips.js';
import { CLIPS } from './view/clips/index.js';
import { LIVE } from './view/live.js';
import { Flash } from './view/flash.js';
import { Glass } from './view/glass.js';

const RAD = Math.PI / 180;
const V = () => new THREE.Vector3();
const Q = () => new THREE.Quaternion();
const pose = () => ({ pos: V(), q: Q(), pose: new Float32Array(20) });
const WIDE = 16 / 9;
const FOV = 52;
const FOV_TALL = 85; // on an upright screen
const ELBOW = { right: [0.27, -0.43, 0.05], left: [-0.3, -0.44, 0.0] };
const PROPS = ['key', 'clapper'];
const SIDES = ['right', 'left'];
const BLEND = 0.15; // seconds to ease from one thing the hands were doing to the next

const _p = V();
const _q = Q();
const _p2 = V();
const _q2 = Q();
const _p3 = V();
const _q3 = Q();
const _e = new THREE.Euler();
const _m = new THREE.Matrix4();
const _x = V();
const _y = V();
const _z = V();

export class ViewModel {
  constructor(G) {
    const { engine } = G;
    this.G = G;
    this.cam = engine.vmCamera;
    this.root = new THREE.Group();
    engine.vmScene.add(this.root);
    // three finishes, one shader: arms, whatever is held, and the key, each with its own glow
    this.u = engine.mats.actorUniforms();
    this.gunU = { ...this.u, uGlow: { value: 1 } };
    this.keyU = { ...this.u, uGlow: { value: 1 } };
    const m = engine.mats;
    this.mats = { arms: gunMaterial(m, this.u), gun: gunMaterial(m, this.gunU), key: gunMaterial(m, this.keyU) };
    this.probe = { uSH: { value: [V(), V(), V(), V()] } };
    this.sh = [V(), V(), V(), V()];
    this.arms = makeArms(this.mats.arms);
    this.root.add(this.arms.mesh);
    this.flash = new Flash(this.root);
    this.glass = new Glass(this.root);
    this.flare = 0;
    this.tall = 0;
    this.flareColor = new THREE.Vector3(1, 0.7, 0.4);
    this.rigs = {};
    this.clips = {};

    // frames of everything a hand can be on, in view space
    this.gunF = { pos: V(), q: Q() };
    this.zero = { pos: V(), q: Q() };
    this.partF = { pos: V(), q: Q() };
    this.propF = { key: { pos: V(), q: Q() }, clapper: { pos: V(), q: Q() } };
    this.frame = (on) => this._frame(on);
    this.rest = { pos: V(), q: Q() }; // the gun before sway and recoil
    this.now = { right: pose(), left: pose() };
    this.was = { right: pose(), left: pose(), gun: { pos: V(), q: Q() } };

    this.kind = null;
    this.clip = null;
    this.clipT = 0;
    this.clipK = 0;
    this.pulled = false;
    this.lift = new Spring(150, 19, 0); // 0 out of sight, 1 up and ready
    this.kickZ = new Spring(300, 21);
    this.kickP = new Spring(240, 17);
    this.kickY = new Spring(200, 16);
    this.kickR = new Spring(170, 13);
    this.lagX = new Spring(90, 13);
    this.lagY = new Spring(90, 13);
    this.drop = new Spring(130, 14); // landing and jumping
    this.lean = new Spring(70, 12);
    this.springs = [this.kickZ, this.kickP, this.kickY, this.kickR, this.lagX, this.lagY, this.drop, this.lean];
    this.run = 0;
    this.wall = 0;
    this.t = 0;
    this.yaw = this.pitch = 0;
    this.grounded = true;
    this.squeeze = 0;
  }

  // ---- what to hold ------------------------------------------------------------------------------------
  /** Build a model the first time it is wanted. */
  rig(kind) {
    let r = this.rigs[kind];
    if (r) return r;
    r = this.rigs[kind] = rigGun(kind, kind === 'key' ? this.mats.key : this.mats.gun);
    r.mesh.visible = false;
    r.rest = {};
    r.list = [];
    for (const [name, bone] of Object.entries(r.parts)) {
      const h = bone.parent;
      const n = {
        name,
        bone,
        pos: h.position,
        q: h.quaternion,
        parent: GUNS[kind].parts[name].parent,
        cp: V(),
        cq: Q(),
        wp: V(),
        wq: Q(),
        moved: false,
      };
      r.rest[name] = n;
      r.list.push(n);
    }
    const H = HOLDS[kind];
    if (H) {
      r.right = hold(H.right, r.rest);
      r.left = hold(H.left, r.rest);
    }
    r.live = LIVE[kind] ? new LIVE[kind](r) : null;
    this.root.add(r.mesh);
    return r;
  }
  /** Everything, at once, while a loading card is up. */
  buildAll() {
    for (const k of [...Object.keys(HOLDS), 'clapper']) this.rig(k);
  }
  /** Change what is in the right hand, at once. The caller lowers the hands first. */
  take(kind, s) {
    this.stop(true);
    this.kind = kind;
    const r = kind && this.rig(kind);
    r?.live?.reset(s);
    for (const k of Object.keys(this.rigs)) this.rigs[k].mesh.visible = k === kind;
  }
  /** Look up a clip for the gun in hand. */
  find(name) {
    const key = CLIPS[this.kind]?.[name] ? `${this.kind}.${name}` : name;
    if (this.clips[key]) return this.clips[key];
    const def = CLIPS[this.kind]?.[name] || CLIPS.any[name];
    return def ? (this.clips[key] = new Clip(def, HANDS, this.rigs[this.kind]?.rest)) : null;
  }
  /** Play a clip by name. o: { rate, onCue(name, value), onEnd() if it is left to finish } */
  play(name, o = {}) {
    const c = this.find(name);
    if (!c) return null;
    this._remember();
    this.clip = c;
    this.clipName = name;
    this.clipT = 0;
    this.clipRate = o.rate || 1;
    this.onCue = o.onCue || null;
    this.onEnd = o.onEnd || null;
    this.cueI = 0;
    return c;
  }
  /** Leave off, in the middle or at the end: the hands ease back to where they rest. */
  stop(now = false) {
    if (this.clip) this._remember();
    if (now) this.clipK = 0;
    this.clip = null;
    this.clipName = null;
    this.onCue = this.onEnd = null;
  }
  /** Note where everything is, to ease away from. */
  _remember() {
    const { was, now } = this;
    for (const s of SIDES) {
      was[s].pos.copy(now[s].pos);
      was[s].q.copy(now[s].q);
      was[s].pose.set(now[s].pose);
    }
    was.gun.pos.copy(this.rest.pos);
    was.gun.q.copy(this.rest.q);
    for (const n of this.rigs[this.kind]?.list || []) {
      n.wp.copy(n.cp);
      n.wq.copy(n.cq);
    }
    this.clipK = 1;
  }

  // ---- knocks ---------------------------------------------------------------------------------------------
  /** Recoil. z in metres a second, the rest in radians a second. */
  kick(z, pitch = 0, yaw = 0, roll = 0) {
    this.kickZ.kick(z);
    this.kickP.kick(pitch);
    this.kickY.kick(yaw);
    this.kickR.kick(roll);
  }
  /** Light the gun and the hands from the muzzle for a moment, and draw the burst itself. */
  fire(kind, o = {}) {
    const g = GUNS[this.kind];
    if (!g) return;
    this.flare = Math.max(this.flare, o.flare ?? 1);
    if (o.color) this.flareColor.fromArray(o.color);
    this.flash.start(kind, g.muzzle, o);
  }
  /** Everything still, as after a change of place. */
  settle() {
    for (const q of this.springs) q.set(0);
    this.lit = false;
    this.clipK = 0;
    this.wall = this.run = this.flare = 0;
    this.flash.t = 0;
  }

  // ---- each frame --------------------------------------------------------------------------------------------
  /** s: { aim, up, scoped, … } from Weapons._show(), which is also what live.js reads. */
  update(dt, s) {
    const { G } = this;
    const P = G.player;
    const { camera } = G.engine;
    this.t += dt;
    this._lens(s);
    this.root.quaternion.copy(camera.quaternion);
    this.cam.quaternion.copy(camera.quaternion);
    this._sway(dt, P, s);
    this._light(dt, camera);
    const r = this.kind ? this.rigs[this.kind] : null;
    if (this.clip) this._clock(dt);
    if (this.clipK > 0) this.clipK = Math.max(0, this.clipK - dt / BLEND);
    this.lift.target = s.up && r ? 1 : 0;
    this.lift.step(dt);
    this.glass.update(dt, s, this);
    const seen = !!r && !s.scoped && this.lift.x > 0.02;
    this.arms.mesh.visible = seen;
    if (r) r.mesh.visible = seen;
    if (!r) return this._hideProps();
    this._gun(dt, s, r, P);
    this._parts(dt, s, r);
    this._prop(dt, s, seen);
    this._hands(dt, s, r);
    this.flash.update(dt, this.gunF, seen);
  }
  /** An upright phone is narrow: draw the gun smaller there and hold it further out, or it covers the very thing it is pointed at. */
  _lens(s) {
    this.tall = clamp((1 - this.cam.aspect) * 2, 0, 1);
    const fov = lerp(FOV, FOV_TALL, this.tall * (1 - 0.5 * smooth(s.aim || 0)));
    if (Math.abs(this.cam.fov - fov) < 0.01) return;
    this.cam.fov = fov;
    this.cam.updateProjectionMatrix();
  }
  /** Follow a clip's clock and call its cues. */
  _clock(dt) {
    const c = this.clip;
    this.clipT += dt * this.clipRate;
    while (this.clip === c && this.cueI < c.cues.length && c.cues[this.cueI][0] <= this.clipT) {
      const cue = c.cues[this.cueI++];
      this.onCue?.(cue[1], cue[2]);
    }
    if (this.clip !== c || this.clipT < c.dur) return;
    if (c.stay) return void (this.clipT = c.dur);
    const { onEnd } = this;
    this.stop();
    onEnd?.();
  }
  _sway(dt, P, s) {
    const dy = wrapAngle(P.yaw - this.yaw);
    const dp = P.pitch - this.pitch;
    this.yaw = P.yaw;
    this.pitch = P.pitch;
    const k = dt > 0 ? 1 / Math.max(dt, 1 / 144) : 0;
    this.lagX.target = clamp(-dy * k * 0.012, -0.075, 0.075);
    this.lagY.target = clamp(-dp * k * 0.012, -0.06, 0.06);
    const side = (P.vel.x * Math.cos(P.yaw) - P.vel.z * Math.sin(P.yaw)) / 5;
    this.lean.target = clamp(side, -1, 1);
    if (P.grounded !== this.grounded) {
      this.drop.kick(P.grounded ? clamp(P.dip.v * 0.35, -0.9, -0.12) : 0.28);
      this.grounded = P.grounded;
    }
    for (const q of this.springs) q.step(dt);
    const run = P.sprinting && P.speed > 4.6 && !s.busy;
    this.run = damp(this.run, run ? 1 : 0, run ? 9 : 14, dt);
  }
  /** Ambient light from where you stand, plus the flash of your own gun. */
  _light(dt, camera) {
    const { level } = this.G;
    const S = this.u.uSH.value;
    const B = this.sh;
    if (level?.light) {
      level.light(this.probe, camera.position.x, camera.position.y - 0.2, camera.position.z);
      const k = this.lit ? 1 - Math.exp(-dt * 9) : 1;
      this.lit = true;
      for (let i = 0; i < 4; i++) B[i].lerp(this.probe.uSH.value[i], k);
    }
    for (let i = 0; i < 4; i++) S[i].copy(B[i]);
    if (this.flare <= 0) return;
    // from the muzzle: ahead, and a little above the hands
    const f = this.flare * this.flare;
    _z.set(0, 0.25, -1).applyQuaternion(camera.quaternion);
    S[0].addScaledVector(this.flareColor, 0.3 * f);
    S[1].addScaledVector(this.flareColor, 0.7 * f * _z.x);
    S[2].addScaledVector(this.flareColor, 0.7 * f * _z.y);
    S[3].addScaledVector(this.flareColor, 0.7 * f * _z.z);
    this.flare = Math.max(0, this.flare - dt * 13);
  }

  /** Where the gun is held: at the hip, at the eye or on the run, with any clip on top. */
  _held(s, F) {
    const H = HOLDS[this.kind];
    const { sight } = GUNS[this.kind];
    const a = smooth(s.aim);
    const free = 1 - a;
    const run = smooth(this.run) * (this.clip ? 0 : 1) * free;
    const narrow = clamp(this.cam.aspect / WIDE, 0.72, 1.12);
    const at = (i, eye) => lerp(lerp(H.hip.p[i] * (i ? 1 : narrow), eye, a), H.run.p[i] * (i ? 1 : narrow), run);
    const turn = (i) => lerp(H.hip.r[i] * free, H.run.r[i], run) * RAD;
    // swing under a little on the way up to the eye
    const arc = Math.sin(a * Math.PI) * 0.016;
    F.pos.set(at(0, -sight[0]), at(1, -sight[1]) - arc, at(2, -H.relief - sight[2]));
    F.q.setFromEuler(_e.set(turn(0), turn(1), turn(2) + arc * 3, 'YXZ'));
    const c = this.clip;
    if (c?.gun) {
      readPose(c.gun, this.clipT, _p, _q);
      if (c.abs) {
        F.pos.copy(_p);
        F.pos.x *= narrow;
        F.q.copy(_q);
      } else {
        F.pos.add(_p);
        F.q.multiply(_q);
      }
    }
    F.pos.x += 0.05 * this.tall * free;
    F.pos.y -= 0.04 * this.tall * free;
    if (this.clipK > 0) {
      const k = smooth(this.clipK);
      F.pos.lerp(this.was.gun.pos, k);
      F.q.slerp(this.was.gun.q, k);
    }
    return run;
  }
  /** ...and what walking, turning, walls and recoil do to that. */
  _gun(dt, s, r, P) {
    const run = this._held(s, this.rest);
    const F = this.gunF;
    const H = HOLDS[this.kind];
    const a = smooth(s.aim);
    const free = 1 - a;
    const calm = this.G.settings.reduce ? 0.35 : 1;
    const still = lerp(1, 0.16, a);
    let x = 0;
    let y = 0;
    let z = 0;
    let rx = 0;
    let ry = 0;
    let rz = 0;

    // breathing and steps
    const v = clamp((P.speed || 0) / 5, 0, 1.4) * (P.grounded ? 1 : 0.2) * calm * still;
    const b = P.bob * 0.5;
    x += Math.cos(b) * 0.0085 * v * (1 + run) + noise1(this.t * 0.55, 5) * 0.0016 * still;
    y += -Math.abs(Math.sin(b)) * 0.0105 * v * (1 + run * 0.8) + Math.sin(this.t * 1.5) * 0.0014 * still;
    rz += Math.cos(b) * 0.018 * v - this.lean.x * 0.035 * free;
    rx += Math.sin(b * 2) * 0.008 * v + noise1(this.t * 0.4, 9) * 0.005 * still;
    // turning, landing, crouching
    const lag = lerp(1, 0.3, a) * calm;
    ry += this.lagX.x * lag;
    rx += this.lagY.x * lag;
    x += this.lagX.x * 0.12 * lag;
    y += (this.lagY.x * 0.1 + this.drop.x * 0.42) * lag;
    if (P.crouched) rz -= 0.035 * free;
    // something close in front: tip the barrel up and draw it in
    this.wall = damp(this.wall, H.reach && !this.clip ? this._near(H.reach, P) : 0, 11, dt);
    const w = smooth(this.wall) * (1 - run);
    x += w * 0.02;
    y -= w * 0.05;
    z += w * 0.13;
    rx += w * 0.75;
    ry += w * 0.25;
    // recoil
    const soft = lerp(1, 0.62, a);
    z += this.kickZ.x * soft;
    y += this.kickP.x * 0.02 * soft;
    rx += this.kickP.x * soft;
    ry += this.kickY.x * soft;
    rz += this.kickR.x * soft;
    // out of sight below
    const down = 1 - this.lift.x;
    y -= down * 0.3;
    z += down * 0.06;
    rx -= down * 0.62;
    rz += down * 0.28;

    F.q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')).multiply(this.rest.q);
    F.pos.copy(this.rest.pos);
    F.pos.x += x;
    F.pos.y += y;
    F.pos.z += z;
    r.mesh.position.copy(F.pos);
    r.mesh.quaternion.copy(F.q);
  }
  /** How much a wall is in the way of the barrel, 0..1. */
  _near(length, P) {
    const phys = this.G.level?.phys;
    if (!phys?.ray) return 0;
    const reach = length + 0.3;
    const h = phys.ray(P.eye.x, P.eye.y, P.eye.z, P.dir.x, P.dir.y, P.dir.z, reach, 1);
    return h ? clamp((reach - h.t) / (reach * 0.55)) : 0;
  }

  /** Moving parts: the gun's own workings first, then whatever a clip does on top. */
  _parts(dt, s, r) {
    for (const n of r.list) {
      n.bone.position.set(0, 0, 0);
      n.bone.quaternion.identity();
      n.bone.scale.setScalar(1);
      n.moved = false;
    }
    r.live?.update(dt, s, this);
    for (const [name, track] of this.clip?.parts || []) {
      const n = r.rest[name];
      readPose(track, this.clipT, n.cp, n.cq);
      n.moved = true;
    }
    const k = smooth(this.clipK);
    for (const n of r.list) {
      if (!n.moved) {
        n.cp.set(0, 0, 0);
        n.cq.identity();
      }
      if (k > 0) {
        n.cp.lerp(n.wp, k);
        n.cq.slerp(n.wq, k);
      }
      n.bone.position.add(n.cp);
      n.bone.quaternion.multiply(n.cq);
    }
  }
  _hideProps() {
    for (const k of PROPS) if (this.rigs[k] && k !== this.kind) this.rigs[k].mesh.visible = false;
  }
  /** The key or a clapper in the left hand. */
  _prop(dt, s, seen) {
    const c = this.clip;
    for (const k of PROPS) {
      const r = this.rigs[k];
      if (!r || k === this.kind) continue;
      const on = c?.prop === k;
      r.mesh.visible = on && seen && !(k === 'clapper' && this.loosed);
      if (!on) continue;
      const F = this.propF[k];
      readPose(c.path, this.clipT, F.pos, F.q);
      r.mesh.position.copy(F.pos);
      r.mesh.quaternion.copy(F.q);
      r.live?.update(dt, s, this);
    }
  }

  /** Frame of a named thing in view space: 'view', 'gun', 'key', 'clapper', or a part of the gun. */
  _frame(on) {
    if (on === 'gun') return this.gunF;
    if (on === 'view') return this.zero;
    if (this.propF[on]) return this.kind === on ? this.gunF : this.propF[on];
    const n = this.rigs[this.kind]?.rest[on];
    if (!n) return this.gunF;
    const F = this.partF;
    if (n.parent) {
      const up = this._frame(n.parent);
      _p3.copy(up.pos);
      _q3.copy(up.q);
    } else {
      _p3.copy(this.gunF.pos);
      _q3.copy(this.gunF.q);
    }
    F.pos.copy(n.pos).applyQuaternion(_q3).add(_p3);
    F.q.copy(_q3).multiply(n.q);
    F.pos.add(_p2.copy(n.bone.position).applyQuaternion(F.q));
    F.q.multiply(_q2.copy(n.bone.quaternion));
    return F;
  }

  _hands(dt, s, r) {
    this.squeeze = damp(this.squeeze, s.trigger ? 1 : 0, 30, dt);
    for (const side of SIDES) {
      const out = this.now[side];
      const home = r[side];
      const track = this.clip?.[side];
      if (track) track.sample(this.clipT, home, this.frame, out);
      else {
        place(home, this.frame, out);
        out.pose.set(home.pose);
        r.live?.fingers?.(side, out.pose);
        if (side === 'right' && this.kind !== 'key') {
          out.pose[1] += this.squeeze * 10;
          out.pose[2] += this.squeeze * 22;
        }
      }
      if (this.clipK > 0) {
        const k = smooth(this.clipK);
        const w = this.was[side];
        out.pos.lerp(w.pos, k);
        out.q.slerp(w.q, k);
        lerpPose(out.pose, out.pose, w.pose, k);
      }
      this._arm(this.arms[side], side, out);
    }
  }
  /** Put a hand somewhere and run the sleeve back to the elbow. */
  _arm(arm, side, h) {
    arm.hand.position.copy(h.pos);
    arm.hand.quaternion.copy(h.q);
    arm.setFingers(h.pose);
    const E = ELBOW[side];
    // the elbow follows the wrist a little
    _z.set(E[0] + h.pos.x * 0.3, E[1] + (h.pos.y + 0.14) * 0.35, E[2] + (h.pos.z + 0.3) * 0.5)
      .sub(h.pos)
      .normalize();
    _y.set(0, 1, 0).applyQuaternion(h.q);
    _y.addScaledVector(_z, -_y.dot(_z)).normalize();
    _x.crossVectors(_y, _z);
    arm.fore.position.copy(h.pos);
    arm.fore.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  }

  // ---- asking ---------------------------------------------------------------------------------------------------
  /** Where the end of the barrel appears to be, in the world, so that shots leave the gun you can see. */
  muzzle(out = V()) {
    const g = GUNS[this.kind];
    if (!g) return this.G.player.muzzle(out);
    return this.toWorld(out.fromArray(g.muzzle));
  }
  /** Gun space to the point in the world that covers the same pixel. */
  toWorld(v) {
    return this.viewToWorld(v.applyQuaternion(this.gunF.q).add(this.gunF.pos));
  }
  viewToWorld(v) {
    const { camera } = this.G.engine;
    const k = Math.tan((camera.fov * RAD) / 2) / Math.tan((this.cam.fov * RAD) / 2);
    v.x *= k;
    v.y *= k;
    return v.applyQuaternion(camera.quaternion).add(camera.position);
  }
}

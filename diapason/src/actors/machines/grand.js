// THE GRAND. Precentor Ambry's organ console, standing up: about 7 m of walnut, manuals like ribs, ranks of pipes across its
// back, piston legs in swell shoes, and Ambry behind glass in the middle of it, playing.
//
// setPose(name)    stand   breathing. Trumpets at rest, or on aim() while the actor is `aiming`
//                  walk    (also chosen by itself while speed > 0.2; good up to about 1.8 m/s)
//                  inhale  rears back, the great pipes spread like a tail, the lungs fill. Open the chests during this
//                  play    leans in, trumpets swing down to aim(), hands fly, the star on top turns
//                  slam    lifts one shoe and stamps. The shoe lands SLAM_AT (0.95 s) after the call; returns to stand by itself.
//                          The first foot(out, i) asked for after the call says which shoe; otherwise they take turns
//                  kneel   down on one knee, shutters ajar, trumpets drooping
//                  organ   folded up: a piece of furniture with somebody playing it. Any other pose gets it to its feet, in 2.8 s
//                  ruin    finished: sits down with its legs out in front of it in 3.5 s and stays. fall() does this too
// pose             the current one, poseT seconds into it
// setChest(i, open) i 0 (its right flank), 1 (belly), 2 (its left flank); open 0..1. Shutters turn, the lung glows behind them
// breakChest(i)    that lung is gone: shutters hang, light out, it leaks steam. hurtChest(i) makes it flinch there
// aim(yaw, pitch)  the case turns up to 35 degrees and the trumpets swivel the rest of the way
// muzzle(out, i)   mouth of trumpet i, 0..9, from its far left to its far right (0-4 left shoulder, 5-9 right). `guns` = 10
// fire(i)          recoil, flash and a puff at trumpet i; a key goes down and a pipe shakes
// hands(k)         0..1 how hard Ambry plays. Poses set this themselves; call it for a flourish
// foot(out, i)     where shoe i is, or will land in a slam (0 right, 1 left). onStep(i, point) is called as each shoe lands
// player           Ambry's own body, seated. He talks while the actor does. actor.look turns his head
// Parts for rayHit chest0 chest1 chest2 (only while more than a third open; shut they are body), head (the glass), body, leg
// It makes the sound of its own steps ('grand_step'), dust, and a shake for whoever is near. The brain sounds the stamp
// size             { radius: 1.5, height: 6.4 }
import * as THREE from 'three';
import { Spring, clamp, damp, lerp, noise1, smooth } from '../../core/util.js';
import { makeBody } from '../bodies.js';
import { Machine } from './machine.js';
import { Feet, Scrap, knee, point } from './limbs.js';
import { ANKLE, CASE, CHESTS, GLASS, HIP, MANUALS, OCTAVES, PEL, SEAT, SHIN, THIGH, buildGrand } from './grand-model.js';

const V = () => new THREE.Vector3();
const _inv = new THREE.Matrix4();
const AWAY = new THREE.Vector3(9000, 0, 9000);
const _a = V();
const _b = V();
const _k = V();
const _o = V();
const FRONT = new THREE.Vector3(0, 0, -1);
const NAMES = ['R', 'L'];
const LASTS = { slam: 1.7 };
const HOME = 0.86; // half the width of its stance

/** down: hips lower by; pitch: case leans back (+) or in (-); spread: angle between ranks of pipes; play: how hard he plays */
const POSES = {
  stand: { down: 0.1, pitch: 0.0, spread: 0.25, play: 0.28 },
  walk: { down: 0.14, pitch: -0.05, spread: 0.24, play: 0.45 },
  inhale: { down: 0.0, pitch: 0.17, spread: 0.37, play: 0.1 },
  play: { down: 0.22, pitch: -0.1, spread: 0.3, play: 1 },
  slam: { down: 0.12, pitch: 0.05, spread: 0.27, play: 0.8 },
  kneel: { down: 1.02, pitch: -0.2, spread: 0.14, play: 0 },
  ruin: { down: 2.02, pitch: 0.02, spread: 0.1, play: 0 },
  organ: { down: 2.02, pitch: 0.02, spread: 0.08, play: 0.16 },
};

export class Grand extends Machine {
  static size = { radius: 1.5, height: 6.4 };
  constructor(G) {
    super(G, 'grand', buildGrand, { height: 6.9, shadow: 2.4, reach: 1.4, farAt: 30 });
    this._shapes();
    this.broad = 5;
    this.flinchK = 0.18;
    this.pose = 'stand';
    this.poseT = 0;
    this.chests = [0, 0, 0];
    this.broken = [false, false, false];
    this.guns = 10;
    this.SLAM_AT = 0.95;
    this.onStep = null;
    this.s = {
      down: new Spring(34, 9.5, 0.1),
      pitch: new Spring(26, 7.5),
      roll: new Spring(28, 7),
      twist: new Spring(22, 8),
      heave: new Spring(120, 11),
      spread: new Spring(24, 6.5, 0.165),
    };
    this.bank = [0, 1].map(() => ({ yaw: new Spring(60, 11), pitch: new Spring(60, 11, 0.8) }));
    this.tube = Array.from({ length: 10 }, () => new Spring(260, 15));
    this.rank = Array.from({ length: 7 }, () => new Spring(130, 5));
    this.lungs = [0, 1, 2].map(() => ({ open: new Spring(90, 11), jolt: new Spring(300, 12) }));
    this.keys = new Float32Array(MANUALS * OCTAVES * 2);
    this.piston = [new Spring(220, 13), new Spring(220, 13)];
    this.swing = new Spring(26, 2.4); // the pedals hanging in front
    this.starV = 0;
    this.k = { kneel: 0, sit: 0, aim: 0, hands: 0.3 };
    this.feet = new Feet(
      [
        [HOME, -0.05],
        [-HOME, -0.05],
      ],
      { trigger: 0.72, time: 0.84, lift: 0.4, lead: 0.2, haste: 0.08, sway: 3.6, onStep: (i, f, v) => this._stepped(i, f, v) },
    );
    this.stamp = { foot: -1, last: 1, from: V(), to: V() };
    this.scrap = new Scrap();
    this.leaks = [];
    this.rest = {};
    for (const n in this.j) this.rest[n] = this.j[n].quaternion.clone();
    this._seat(G);
  }

  /** Put the man at the keys, and the glass in front of him. */
  _seat(G) {
    const { j } = this;
    this.player = makeBody(G, 'ambry', { shadow: false });
    // He is carried by the case, so his root has a fixed matrix; its `position` is kept in the world, because a body measures by
    // that how far off the camera is. As far as he can tell he never moves: his actor sits somewhere outside the world.
    const r = this.player.root;
    r.matrixAutoUpdate = false;
    r.matrix.makeTranslation(SEAT[0], SEAT[1] - CASE[1], SEAT[2] - CASE[2]);
    j.case.add(r);
    if (this.player.u?.uSH) this.player.u.uSH.value = this.u.uSH.value; // he sits in the same light
    this.player.setHeld?.(null);
    this.sitter = { G, who: 'ambry', pos: AWAY.clone(), vel: V(), yaw: 0, wantYaw: 0, speed: 0, pace: 0, crouch: 0 };
    Object.assign(this.sitter, { aiming: false, talking: 0, look: null, down: false, downT: 0 });
    this.player.play?.('sit');
    this.player.play?.('type', { loop: true, speed: 1 });
    this.glass = new THREE.Mesh(paneGeometry(), paneMaterial(G.engine.mats));
    this.glass.position.set(-CASE[0], -CASE[1], -CASE[2]);
    this.glass.renderOrder = 6;
    j.case.add(this.glass);
  }

  _shapes() {
    const pill = (part, joint, a, b, r) => ({ part, joint, a, b, r });
    const cy = (y) => y - CASE[1];
    this.chestShapes = CHESTS.map((c, i) => ({
      part: `chest${i}`,
      joint: `lung${i}`,
      a: [0, 0, i === 1 ? -0.2 : -0.14],
      box: i === 1 ? [0.5, 0.36, 0.3] : [0.46, 0.76, 0.26],
      off: true,
    }));
    this.shapes = [
      ...this.chestShapes,
      pill('head', 'case', [0, cy(5.1), -0.06], [0, cy(5.55), -0.06], 0.72),
      { part: 'body', joint: 'case', a: [0, cy(3.62), -0.18], box: [1.12, 1.08, 0.62] },
      { part: 'body', joint: 'case', a: [0, cy(3.62), 0.0], box: [1.27, 1.0, 0.36] },
      { part: 'body', joint: 'case', a: [0, cy(6.2), -0.35], box: [0.8, 0.3, 0.3] },
      ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({
        part: 'body',
        joint: `fan${i}`,
        a: [0, 2.3 - Math.abs(i - 3) * 0.3, 0.06],
        box: [0.2, 1.5 - Math.abs(i - 3) * 0.3, 0.16],
      })),
      ...NAMES.flatMap((n) => [
        { part: 'body', joint: `bank${n}`, a: [0, 0, -0.35], box: [0.5, 0.36, 0.9] },
        pill('leg', `th${n}`, [0, 0, 0], [0, -THIGH, 0], 0.3),
        pill('leg', `sh${n}`, [0, 0, 0], [0, -SHIN + 0.1, 0], 0.22),
        { part: 'leg', joint: `ft${n}`, a: [0, 0.2, -0.08], box: [0.36, 0.2, 0.7] },
      ]),
    ];
  }

  // ---- what the brain calls ------------------------------------------------------------------
  setPose(n) {
    if (!POSES[n] || (this.pose === 'ruin' && n !== 'ruin')) return;
    if (n === this.pose && !LASTS[n]) return;
    this.pose = n;
    this.poseT = 0;
    this.hit = false;
    this.flourish = null;
    if (n === 'slam') this.stamp.foot = -1;
    if (n === 'organ') {
      this.k.sit = 1;
      Object.assign(this.s.down, { x: POSES.organ.down, target: POSES.organ.down, v: 0 });
    }
  }
  setChest(i, v) {
    this.chests[i] = clamp(v);
  }
  hurtChest(i) {
    const l = this.lungs[i];
    l.jolt.kick(3.4);
    this.s.pitch.kick(i === 1 ? 0.14 : 0.04);
    this.s.roll.kick(i === 0 ? 0.2 : i === 2 ? -0.2 : 0);
    this.rank[1 + i * 2].kick(0.5);
  }
  breakChest(i) {
    if (this.broken[i]) return;
    this.broken[i] = true;
    this.chests[i] = 0;
    const { j } = this;
    const c = CHESTS[i];
    this._fresh();
    // two of the shutters are blown out; the others hang by one pin
    const out = _a.set(0, 0, -1).transformDirection(j[`lung${i}`].matrixWorld);
    const y = this.root.rotation.y;
    const x = out.x * Math.cos(y) - out.z * Math.sin(y);
    const z = out.x * Math.sin(y) + out.z * Math.cos(y);
    for (const k of [1, c.n - 2]) {
      const o = j[`lv${i}${k}`];
      j.root.attach(o);
      const s = k === 1 ? -1 : 1;
      this.scrap.throw(o, { v: [x * 5 + s * z * 1.6, 2.4 + k * 0.2, z * 5 - s * x * 1.6], w: [4 * s, 6, 3], r: 0.03, bounce: 0.3 });
    }
    this.G.fx?.debris?.(this.spot(_o, `lung${i}`, 0, 0, -0.4).clone(), { n: 10, mat: 'wood', speed: 6, dir: out });
    const l = this.G.fx?.steam?.(this.spot(_o, `lung${i}`, 0, 0.1, -0.3).clone(), out.clone(), { rate: 9, size: 1.5, sec: 40 });
    if (l) this.leaks.push({ l, i });
    this.lungs[i].jolt.kick(6);
    this.s.pitch.kick(i === 1 ? 0.7 : 0.2);
    this.s.roll.kick(i === 0 ? 0.9 : i === 2 ? -0.9 : 0);
    for (const r of this.rank) r.kick(1.6 - Math.random() * 3.2);
  }
  fire(i) {
    this.tube[i].kick(2.6);
    this.rank[Math.round((i / 9) * 6)].kick(i < 5 ? 0.9 : -0.9);
    this.keys[(((i * 3) % MANUALS) * OCTAVES + (i % OCTAVES)) * 2 + (i & 1)] = 1.6;
    this.flash = Math.min(0.5, this.flash + 0.16);
    const at = this.spot(_o, `tr${i}`, 0, 0, -1.2);
    this.G.fx?.smoke?.({ x: at.x, y: at.y, z: at.z }, { size: 0.16, life: 0.6, color: 0xfff0d8, rise: 0.5, soft: true, n: 1 });
  }
  hands(k) {
    this.flourish = clamp(k);
  }
  /** Where shoe i is, or where it is about to come down. */
  foot(out, i) {
    const s = this.stamp;
    if (this.pose === 'slam') {
      if (s.foot < 0 && this.poseT < 0.1) this._lift(i);
      if (s.foot === i) return out.copy(s.to);
    }
    return out.copy(this.feet.list[i].p);
  }
  wreck() {
    this.setPose('ruin');
    for (let i = 0; i < 3; i++) this.chests[i] = this.broken[i] ? 0 : 0.5;
    this.player.play?.('look');
  }

  // ---- every frame ---------------------------------------------------------------------------
  animate(dt, a) {
    this.poseT += dt;
    if (LASTS[this.pose] && this.poseT > LASTS[this.pose]) this.setPose('stand');
    if (this.pose === 'stand' && a.speed > 0.2) this.setPose('walk');
    else if (this.pose === 'walk' && a.speed <= 0.12) this.setPose('stand');
    this._play(dt, a);
  }
  ruin(dt, a) {
    this.poseT += dt;
    this._play(dt, a);
  }
  _play(dt, a) {
    const T = this.poseT;
    const pose = this.pose;
    const still = pose === 'slam' || pose === 'kneel' || pose === 'ruin' || pose === 'inhale' || pose === 'organ';
    this.last = a;
    this.k.kneel = damp(this.k.kneel, pose === 'kneel' ? 1 : 0, 3, dt);
    if (pose === 'slam') this._stamping(T, a);
    this.feet.update(dt, a, still);
    this._trunk(dt, a, POSES[pose], T);
    this._legs(dt);
    this._pipes(dt, T);
    this._trumpets(dt, a, T);
    this._chests(dt, T);
    this._keys(dt, T);
    this._man(dt, a);
    this._light(dt, T);
    this._impact(T);
  }

  // ---- trunk ---------------------------------------------------------------------------------
  _trunk(dt, a, P, T) {
    const { j, s, feet } = this;
    const t = this.t;
    const pose = this.pose;
    let { down, pitch } = P;
    let roll = -feet.shift.x * 0.12;
    let side = feet.shift.x * 0.62;
    let quick = 1;
    const beat = this.G.music?.beat?.phase ?? (t * 1.6) % 1;
    const breath = Math.sin(t * 1.1);
    if (pose === 'play') {
      down += 0.05 * Math.cos(beat * Math.PI * 2);
      roll += 0.022 * Math.sin(t * 2.1);
      pitch += 0.018 * Math.cos(beat * Math.PI * 2);
    } else if (pose === 'inhale') {
      const k = smooth(clamp(T / 1.5));
      pitch *= k;
      down = lerp(0.24, down, k);
      pitch += 0.01 * noise1(t * 9, 3) * k;
    } else if (pose === 'slam' && this.stamp.foot >= 0) {
      const k = this.stamp.foot ? -1 : 1;
      const up = smooth(clamp(T / 0.5)) * (1 - smooth(clamp((T - 0.76) / 0.2)));
      side -= k * 0.42 * up;
      roll += k * 0.14 * up;
      pitch += 0.09 * up;
      down -= 0.1 * up;
      quick = 2.2;
    } else if (pose === 'kneel') {
      const land = smooth(clamp(T / 0.7));
      down *= land;
      roll += 0.1 * land;
      pitch += 0.05 * Math.sin(T * 3.4) * Math.exp(-T * 0.8);
      quick = 1.5;
    } else if (pose === 'ruin') {
      // a moment of disbelief, then all at once
      const fall = clamp((T - 0.75) / 0.85);
      down = lerp(0.05, down, fall * fall);
      pitch += 0.12 * Math.sin(T * 9) * (1 - fall) - 0.05 * fall;
      roll += 0.08 * Math.sin(T * 7) * (1 - fall) + 0.07 * smooth(clamp((T - 1.8) / 1.4));
      side *= 1 - fall;
      quick = fall > 0 && fall < 1 ? 4 : 1.6;
      this.k.sit = smooth(clamp((T - 0.7) / 0.9));
    }
    // getting up from being an organ takes a while: it has not done it before
    if (pose !== 'ruin' && pose !== 'organ' && this.k.sit > 0) {
      this.k.sit = Math.max(0, this.k.sit - dt / 2.8);
      down = lerp(down, POSES.organ.down, smooth(this.k.sit));
      roll += 0.05 * Math.sin(t * 5) * this.k.sit * (1 - this.k.sit) * 4;
      quick = 0.8;
    }
    s.down.target = down + breath * 0.012;
    s.pitch.target = pitch + breath * 0.007;
    s.roll.target = roll;
    s.twist.target = this.aimYaw(a, 0.61) * (pose === 'ruin' || pose === 'kneel' || pose === 'organ' ? 0 : 0.72);
    for (const n of ['down', 'pitch', 'roll', 'twist']) hurry(s[n], dt, quick);
    s.heave.step(dt);
    let up = 0;
    for (const f of feet.list) up = Math.max(up, f.air);
    j.pel.position.set(PEL[0] + side, PEL[1] - s.down.x + s.heave.x + up * 0.06, PEL[2] + feet.shift.z * 0.55 + this.k.sit * 0.35);
    j.pel.rotation.set(s.pitch.x * 0.25, s.twist.x * 0.3, s.roll.x * 0.6);
    j.case.position.y = j.case.rest.y + s.heave.x * 0.5 + breath * 0.008;
    j.case.rotation.set(s.pitch.x + this.lean.x.x, s.twist.x * 0.7, s.roll.x * 0.55 + this.lean.z.x);
    // the pedals hang from it and are always a little late
    this.swing.v += clamp(s.pitch.v * -0.9 + s.heave.v * 0.5, -4, 4) * dt * 6;
    this.swing.target = 0.1 * Math.min(1, a.speed || 0);
    this.swing.step(dt);
    const sit = this.k.sit;
    for (let i = 0; i < 9; i++) {
      const p = j[`ped${i}`];
      const w = Math.sin(t * 5.2 - i * 0.7) * 0.05 * this.k.hands;
      p.rotation.x = p.restRot.x + this.swing.x * (0.8 + 0.05 * i) + w + sit * 1.32 + this.k.kneel * 0.5;
    }
  }

  // ---- legs ----------------------------------------------------------------------------------
  _lift(i) {
    const s = this.stamp;
    s.foot = s.last = i;
    const f = this.feet.list[i];
    s.from.copy(f.p);
    const a = this.last;
    const y = a?.yaw ?? this.root.rotation.y;
    const x = (i ? -1 : 1) * HOME;
    const z = -0.42;
    s.to.set(this.root.position.x + x * Math.cos(y) + z * Math.sin(y), 0, this.root.position.z - x * Math.sin(y) + z * Math.cos(y));
    s.to.y = a?.L?.phys?.floor(s.to.x, s.to.z, this.root.position.y + 0.9, 2.2) ?? this.root.position.y;
  }
  _stamping(T) {
    const s = this.stamp;
    if (s.foot < 0) {
      if (T < 0.05) return;
      this._lift(1 - s.last);
    }
    const f = this.feet.list[s.foot];
    const up = smooth(clamp(T / 0.55));
    const fall = clamp((T - 0.74) / (this.SLAM_AT - 0.74));
    f.p.lerpVectors(s.from, s.to, smooth(clamp(T / 0.75)));
    f.p.y += 1.05 * up * (1 - fall * fall);
    f.air = T < this.SLAM_AT ? up * (1 - fall) : 0;
    f.t = 1;
  }
  _legs(dt) {
    const { j, feet, k } = this;
    j.pel.updateMatrix();
    for (let i = 0; i < 2; i++) {
      const n = NAMES[i];
      const s = i ? -1 : 1;
      const f = feet.list[i];
      const down = i === 0 ? 1 : 0; // the right knee is the one that goes to the floor
      _a.set(HIP[0] * s, HIP[1] - PEL[1], HIP[2] - PEL[2]).applyMatrix4(j.pel.matrix);
      const foot = j[`ft${n}`];
      foot.position.copy(f.local);
      foot.position.z += k.kneel * (down ? 0.98 : -0.5);
      foot.position.x += k.kneel * s * 0.1;
      foot.rotation.set(f.air * 0.42 - k.kneel * down * 0.75, -s * 0.1, 0);
      foot.position.y += k.kneel * down * 0.16;
      if (k.sit > 0) {
        _b.set(s * 1.12, 0.2 + 0.5 * k.sit * (1 - k.sit), -1.62);
        foot.position.lerp(_b, k.sit);
        foot.rotation.x = lerp(foot.rotation.x, 1.12, k.sit);
        foot.rotation.y = lerp(foot.rotation.y, -s * 0.3, k.sit);
      }
      const p = this.piston[i];
      p.step(dt);
      _b.set(0, ANKLE, 0.02).applyEuler(foot.rotation).add(foot.position);
      _o.set(s * (0.3 + k.kneel * 0.5 * (1 - down)), k.kneel * (1 - down) * 0.6 + k.sit, -1 + k.sit * 0.9);
      _k.set(0, 0, 0);
      knee(_a, _b, THIGH, SHIN + clamp(p.x, -0.24, 0.06), _o, _k);
      _k.y = Math.max(_k.y, 0.24);
      point(j[`th${n}`], _a, _k, FRONT);
      point(j[`sh${n}`], _k, _b, FRONT);
      _o.copy(_b).multiplyScalar(2).sub(_k);
      point(j[`rd${n}`], _b, _o, FRONT);
      // the shoe rocks: on the beat when it plays, heel and toe when it walks
      const so = j[`so${n}`];
      const beat = this.G.music?.beat?.phase ?? (this.t * 1.6) % 1;
      const tap = this.pose === 'play' ? Math.pow(Math.abs(Math.cos((beat + i * 0.5) * Math.PI)), 6) * 0.2 : 0;
      so.rotation.x = damp(so.rotation.x, 0.07 + tap - f.air * 0.2 + k.sit * 0.1, 16, dt);
    }
  }
  _stepped(i, f, v = 0) {
    this.s.heave.kick(-0.62);
    this.piston[i].kick(-1.5);
    this.swing.kick(0.7);
    for (const r of this.rank) r.kick((Math.random() - 0.5) * 0.9);
    this._tread(f.p, 0.62 + v * 0.1, 1.2);
    this.onStep?.(i, f.p);
  }
  _tread(p, vol, dust) {
    const P = this.G.player;
    const d = P?.pos ? Math.hypot(P.pos.x - p.x, P.pos.z - p.z) : 99;
    this.G.audio?.at?.('grand_step', p, { vol, range: 90 });
    if (d < 20 && P.active) P.shake?.(0.34 * (1 - d / 20));
    this.G.fx?.burst?.('dust', { x: p.x, y: p.y + 0.05, z: p.z }, { r: dust });
  }

  // ---- pipes, trumpets, chests -------------------------------------------------------------------
  _pipes(dt, T) {
    const { j, s, rank } = this;
    s.spread.target = POSES[this.pose].spread + (this.pose === 'inhale' ? 0.015 * Math.sin(T * 14) * clamp(T - 1) : 0);
    hurry(s.spread, dt, this.pose === 'inhale' ? 1.2 : 1.6);
    const sit = this.k.sit;
    for (let i = 0; i < 7; i++) {
      const c = i - 3;
      if (this.pose === 'ruin')
        rank[i].target =
          -c * 0.1 * smooth(clamp((T - 1.7 - Math.abs(c) * 0.12) / 0.5)) - (i === 2 ? -0.2 : i === 5 ? 0.24 : 0) * smooth(clamp((T - 2.1) / 0.6));
      rank[i].step(dt);
      const f = j[`fan${i}`];
      f.rotation.z = -c * s.spread.x + rank[i].x * 0.16 * (sit ? 2 : 1);
      f.rotation.x = -0.03 - 0.1 * (s.spread.x - 0.25) * 2 - this.k.kneel * 0.06;
    }
    // the star turns while there is something to be pleased about
    const want = this.pose === 'play' ? 5.5 : this.pose === 'stand' || this.pose === 'walk' ? 0.7 : 0;
    this.starV = damp(this.starV, want, 1.6, dt);
    if (this.pose !== 'ruin') j.star.rotation.z -= this.starV * dt;
    this.scrap.update(dt);
    for (const { l, i } of this.leaks)
      l.move?.(this.spot(_o, `lung${i}`, 0, 0.1, -0.3), _k.set(0, 0.2, -1).transformDirection(j[`lung${i}`].matrixWorld));
  }
  _trumpets(dt, a, T) {
    const { j, s, k } = this;
    const pose = this.pose;
    const on = this.aimed > 0 && (pose === 'play' || a.aiming) && pose !== 'kneel' && pose !== 'ruin' && pose !== 'inhale';
    k.aim = damp(k.aim, on ? 1 : 0, 6, dt);
    const yaw = this.aimYaw(a, 1.3) - s.twist.x;
    const slack = pose === 'kneel' || pose === 'ruin';
    for (let i = 0; i < 2; i++) {
      const n = NAMES[i];
      const side = i ? -1 : 1;
      const b = this.bank[i];
      // aim() is meant from the actor's eye; these sit out to the side, so they toe in a little
      const rest = slack ? -0.62 - i * 0.12 : pose === 'inhale' ? 1.0 : 0.72 + 0.05 * Math.sin(this.t * 0.8 + i);
      b.yaw.target = lerp(-side * (slack ? 0.15 : 0.42), yaw + side * 0.08, k.aim);
      b.pitch.target = lerp(rest, clamp(this.look.pitch, -0.7, 0.6) - s.pitch.x, k.aim);
      hurry(b.yaw, dt, 1);
      hurry(b.pitch, dt, 1);
      j[`bank${n}`].rotation.set(b.pitch.x, b.yaw.x, slack ? side * -0.1 * clamp(T) : 0);
    }
    for (let i = 0; i < 10; i++) {
      this.tube[i].step(dt);
      j[`tr${i}`].position.z = j[`tr${i}`].rest.z + clamp(this.tube[i].x, -0.05, 0.2);
    }
  }
  _chests(dt, T) {
    const { j } = this;
    const ajar = this.pose === 'kneel' ? 0.3 : 0;
    const deep = this.pose === 'inhale' ? smooth(clamp(T / 1.5)) : this.pose === 'ruin' ? -1 : 0;
    for (let i = 0; i < 3; i++) {
      const c = CHESTS[i];
      const l = this.lungs[i];
      const gone = this.broken[i];
      l.open.target = gone ? 0.75 : Math.max(this.chests[i], ajar);
      l.open.step(dt);
      l.jolt.step(dt);
      this.chestShapes[i].off = gone || l.open.x < 0.34 || this.chests[i] < 0.34;
      for (let q = 0; q < c.n; q++) {
        if (gone && (q === 1 || q === c.n - 2)) continue; // blown out
        const o = j[`lv${i}${q}`];
        const w = clamp(l.open.x * 1.25 - (q / c.n) * 0.25, 0, 1.05);
        o.rotation.y = o.restRot.y + w * 1.38 + l.jolt.x * 0.3 * Math.sin(q * 2.3);
        if (gone) {
          o.rotation.z = damp(o.rotation.z, (q % 2 ? 1 : -1) * (0.13 + 0.05 * q), 5, dt);
          o.position.y = damp(o.position.y, o.rest.y - 0.1, 6, dt);
        }
      }
      const breath = 0.5 + 0.5 * Math.sin(this.t * 1.1 + i * 0.4);
      const full = gone ? 0.001 : deep < 0 ? 0.6 : 0.82 + 0.1 * breath + 0.3 * deep + l.jolt.x * 0.4;
      const g = j[`lung${i}`];
      const w = damp(g.scale.z, full, gone ? 9 : 14, dt);
      g.scale.set(gone ? w : 0.96 + 0.05 * w, gone ? w : 0.94 + 0.06 * w, Math.max(0.001, w));
    }
  }

  // ---- keys and the man at them ---------------------------------------------------------------------
  _keys(dt, T) {
    const { j, keys, k } = this;
    const want = this.flourish ?? POSES[this.pose].play;
    k.hands = damp(k.hands, want, 4, dt);
    const rate = 3 + 6 * k.hands;
    let q = 0;
    for (let m = 0; m < MANUALS; m++)
      for (let o = 0; o < OCTAVES; o++)
        for (let h = 0; h < 2; h++, q++) {
          keys[q] = Math.max(0, keys[q] - dt * 5);
          const wave = Math.max(0, Math.sin(this.t * rate - o * 1.25 * (m % 2 ? -1 : 1) + h * Math.PI + m * 1.9) - 0.45) * 1.8;
          j[`k${m}${o}${h}`].rotation.x =
            -(Math.min(1, wave) * k.hands + Math.min(1, keys[q])) * 0.13 - (this.pose === 'ruin' ? 0.08 * clamp(T - 1.6) * ((q * 7) % 3) * 0.5 : 0);
        }
  }
  _man(dt, a) {
    const p = this.player;
    const c = this.sitter;
    if (!p) return;
    this.j.case.updateWorldMatrix?.(true, false);
    const m = this.j.case.matrixWorld;
    p.root.position.set(SEAT[0], SEAT[1] - CASE[1], SEAT[2] - CASE[2]).applyMatrix4(m);
    c.L = a.L;
    c.talking = a.talking || 0;
    c.look = null;
    if (a.look && this.pose !== 'ruin') {
      const l = (this._see ||= V());
      c.look = l.copy(a.look).applyMatrix4(_inv.copy(m).invert());
      l.x += AWAY.x - SEAT[0];
      l.y += AWAY.y - SEAT[1] + CASE[1];
      l.z += AWAY.z - SEAT[2] + CASE[2];
    }
    c.downT = 0;
    const speed = 0.35 + 1.5 * this.k.hands;
    if (this.pose !== 'ruin' && (this._tempo === undefined || Math.abs(this._tempo - speed) > 0.4)) {
      this._tempo = speed;
      p.play?.('type', { loop: true, speed });
    }
    p.update?.(dt, c);
  }

  // ---- lamps, landings ----------------------------------------------------------------------------
  _light(dt, T) {
    let g = 1 + 0.05 * noise1(this.t * 3, 1);
    if (this.pose === 'inhale') g = 1 + 0.9 * smooth(clamp(T / 1.6));
    else if (this.pose === 'kneel') g = 0.55 + 0.25 * Math.max(0, noise1(this.t * 11, 5));
    else if (this.pose === 'ruin') g = T < 1.6 ? 0.5 + 0.8 * Math.max(0, noise1(T * 16, 7)) : Math.max(0.1, 0.7 - (T - 1.6) * 0.3);
    const open = Math.max(...this.chests);
    this.u.uGlow.value = damp(this.u.uGlow.value, g + open * 0.5 + this.flash * 1.2, 12, dt);
  }
  _impact(T) {
    if (this.hit) return;
    const at = this.root.position;
    if (this.pose === 'slam' && T >= this.SLAM_AT) {
      const f = this.feet.list[this.stamp.foot];
      this.s.heave.kick(-1.7);
      this.piston[this.stamp.foot].kick(-3);
      this.s.pitch.kick(-0.5);
      this.swing.kick(2);
      for (const r of this.rank) r.kick((Math.random() - 0.5) * 3);
      this.onStep?.(f.i, f.p);
    } else if (this.pose === 'kneel' && T >= 0.62) {
      this.s.heave.kick(-0.9);
      this._tread(this.feet.list[0].p, 0.9, 1.8);
      for (const r of this.rank) r.kick((Math.random() - 0.5) * 2);
    } else if (this.pose === 'ruin' && T >= 1.6) {
      this.s.heave.kick(-0.5);
      this._tread(at, 1.2, 3);
      for (const r of this.rank) r.kick((Math.random() - 0.5) * 3.4);
      this._fresh();
      this.j.root.attach(this.j.star);
      this.scrap.throw(this.j.star, {
        v: [0.7, 2.6, -2.3],
        w: [2, 1, -9],
        r: 0.03,
        bounce: 0.4,
        onHit: (p, v) => v > 1 && this.G.audio?.at?.('coin', at, { vol: 0.5, range: 30 }),
      });
    } else return;
    this.hit = true;
  }

  muzzle(out = V(), i = 4) {
    return this.spot(out, `tr${i}`, 0, 0, -1.18);
  }
  head(out = V()) {
    return this.spot(out, 'case', 0, 5.4 - CASE[1], -0.1);
  }
  dispose() {
    for (const { l } of this.leaks) l.stop?.();
    this.player?.dispose?.();
    super.dispose();
  }
}

/** Springs that can be told to hurry: the same curve, run faster. */
function hurry(s, dt, k) {
  const n = Math.max(1, Math.ceil((dt * k) / 0.02));
  for (let i = 0; i < n; i++) s.step((dt * k) / n);
}

// ---- glass -----------------------------------------------------------------------------------------
let pane = null;
function paneGeometry() {
  if (pane) return pane;
  const { r, y0, y1, z, deep } = GLASS;
  pane = new THREE.CylinderGeometry(r - 0.012, r - 0.012, y1 - y0, 28, 1, true, Math.PI - 1.75, 3.5);
  pane.translate(0, (y0 + y1) / 2, 0);
  pane.scale(1, 1, deep);
  pane.translate(0, 0, z);
  return pane;
}
const panes = new WeakMap();
/** The same glass as in windows, for something that is not part of a level. */
function paneMaterial(mats) {
  let m = panes.get(mats);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      name: 'bay',
      color: 0x1a2422,
      transparent: true,
      opacity: 0.13,
      roughness: 0.06,
      metalness: 0,
      envMap: mats.fallbackEnv,
      envMapIntensity: 0.9,
      depthWrite: false,
    });
    panes.set(mats, m);
  }
  return m;
}

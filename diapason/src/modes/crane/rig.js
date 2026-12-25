// The overhead crane: a trolley on its rails, a rope, a lifting beam with two pairs of jaws, and whatever hangs from them.
//
// It is an ordinary thing in a level. Hang one in setup() and it stands there with its load swaying a little; give it to the
// mode as o.crane and somebody can work it; afterwards it stays where it is, and so does the wreck. Everything in here is in
// the rail's own frame: x along the rail, z across it, y up, origin at the rail's first end.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { craneTrolley, craneHook } from '../../gfx/decks/works.js';
import { clamp, damp, lerp, makeRng, smooth, Spring } from '../../core/util.js';
import { makeLoad } from './loads.js';
import { Pool } from './pool.js';

export const VMAX = 7.5; // m/s along the rail
const PUSH = 2.9; // how hard the motor pulls
const BRAKE = 6.5;
const GRAVITY = 12; // of the swing: a shade quicker than life
const FALL = 13;
export const HANG = 0.34; // the moment in which nothing has happened yet
const HOOK = 1.55; // scale of the block
const BEAM = 0.62 * HOOK + 0.5 * HOOK; // from the end of the rope down to the lifting beam
const JAW = 0.62; // from the beam down to where the jaws hold
const PIVOT = 0.35; // the drum is this far below the rails
const Q = Math.PI / 2;

const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3(1, 1, 1);

export class Crane {
  /** o: { rail: [[x,y,z],[x,y,z]] top of the rails, load, start 0..1, rope (1.7 m), pool (7 m), lamp (1: brightness of the pool) } */
  constructor(L, o) {
    this.L = L;
    this.G = L.G;
    this.o = o;
    const [a, b] = o.rail;
    this.a = new THREE.Vector3(...a);
    this.len = Math.max(1, Math.hypot(b[0] - a[0], b[2] - a[2]));
    this.yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    this.rng = makeRng((this.len * 31 + a[0] * 7) | 0);
    this.load = makeLoad(this.G, L, o.load);
    this.t = 0;
    this.s = clamp(o.start ?? 0.1) * this.len;
    this.v = 0;
    this.lever = 0;
    this.brake = 0;
    this.drag = 0.1; // of the swing: more is kinder
    this.swing = { x: 0.02, v: 0 };
    this.across = { x: 0.012, v: 0 };
    this.ropeAt = o.rope ?? 1.7;
    this.rope = new Spring(70, 9, this.ropeAt);
    this.jaws = new Spring(160, 12, 0);
    this.squash = new Spring(210, 11, 0);
    this.state = 'hung'; // hung, falling, down, fetching
    this.bent = 0; // how often it has been dropped
    this.bits = [];
    this.on = {}; // the mode listens here: land(at)
    this._build(o);
    this.update(0);
    L.add(this);
    try {
      this.G.engine.renderer.compile(this.root, this.G.engine.camera, L.scene);
    } catch {
      // it will compile the first time it is drawn
    }
  }
  _mesh(build, u, parent) {
    const b = new ModelBuilder();
    build(b);
    const m = new THREE.Mesh(b.geometry(), this.mats[u]);
    parent.add(m);
    return m;
  }
  _build(o) {
    const { mats } = this.G.engine;
    this.u = mats.actorUniforms();
    this.mats = { metal: mats.actor(this.u, { weave: false }) };
    this.root = new THREE.Group();
    this.root.position.copy(this.a);
    this.root.rotation.y = this.yaw;
    this.trolley = new THREE.Group();
    this.root.add(this.trolley);
    this._mesh(
      (b) => {
        craneTrolley(b);
        // the lamp under it
        b.lathe('enamel', {
          at: [-0.5, -0.32, 0],
          seg: 16,
          tint: 'cream',
          profile: [
            [0.2, 0],
            [0.19, 0.02],
            [0.07, 0.2],
            [0.07, 0.3],
            [0, 0.3],
          ],
        });
        b.lathe('glowing', {
          at: [-0.5, -0.31, 0],
          seg: 14,
          tint: 0xffe2b0,
          power: 6,
          profile: [
            [0, 0],
            [0.16, 0.012],
          ].reverse(),
        });
      },
      'metal',
      this.trolley,
    );
    this.hang = new THREE.Group(); // turns about the drum
    this.hang.position.y = -PIVOT;
    this.hang.rotation.order = 'ZXY';
    this.trolley.add(this.hang);
    this.line = this._mesh(
      (b) => {
        for (const x of [-0.16, 0.16]) for (const z of [-0.05, 0.05]) b.cyl('steel', { at: [x, -1, z], r: 0.021, h: 1, seg: 6, tint: 'slate' });
      },
      'metal',
      this.hang,
    );
    this.hook = new THREE.Group();
    this.hang.add(this.hook);
    const R = this.load.reach / 2;
    this._mesh(
      (b) => {
        craneHook(b, { at: [0, 0, 0], drop: 0, s: HOOK });
        b.at({ y: -BEAM }, () => {
          b.box('enamel', { at: [0, -0.1, 0], size: [R * 2 + 0.7, 0.2, 0.26], tint: 'mustard', bevel: 0.03 });
          b.box('iron', { at: [0, -0.02, 0], size: [0.34, 0.24, 0.34], tint: 'ink', bevel: 0.03 });
          for (const s of [-1, 1]) {
            b.box('iron', { at: [s * R, -0.22, 0], size: [0.26, 0.26, 0.4], tint: 'ink', bevel: 0.03 });
            b.tube('steel', {
              path: [
                [s * 0.12, 0.3, 0],
                [s * (R - 0.1), 0.1, 0],
              ],
              r: 0.028,
              radial: 6,
              caps: true,
            });
          }
        });
      },
      'metal',
      this.hook,
    );
    const jaw = new ModelBuilder();
    jaw.extrude('enamel', {
      tint: 'oxide',
      d: 0.2,
      center: true,
      bevel: 0.012,
      shape: [
        [-0.06, 0.02],
        [-0.05, -0.38],
        [-0.16, -0.5],
        [-0.1, -0.56],
        [0.06, -0.42],
        [0.07, 0.02],
      ],
    });
    this.jaw = new THREE.InstancedMesh(jaw.geometry(), this.mats.metal, 4);
    this.jaw.frustumCulled = false;
    this.hook.add(this.jaw);
    // the thing itself, held by the jaws
    this.arm = () => this.rope.x + BEAM + JAW + this.load.grab;
    this.hook.add(this.load.root);
    this.load.root.position.y = -(BEAM + JAW + this.load.grab);
    this.pool = new Pool(this.load, o.pool ?? Math.max(5, this.load.half[0] * 1.35));
    this.root.add(this.pool.mesh);
    // what is left over: see _roll
    this.ring = this._mesh(
      (b) =>
        b.at({ rx: Q }, () => {
          b.lathe('brass', {
            seg: 34,
            crease: 0.5,
            tint: 0xe2b566,
            profile: [
              [0.47, -0.05],
              [0.5, -0.075],
              [0.56, -0.06],
              [0.58, 0],
              [0.56, 0.06],
              [0.5, 0.075],
              [0.47, 0.05],
              [0.47, -0.05],
            ],
          });
          b.lathe('enamel', {
            seg: 34,
            crease: 0.5,
            tint: 'oxide',
            profile: [
              [0.585, -0.02],
              [0.592, 0],
              [0.585, 0.02],
            ],
          });
        }),
      'metal',
      this.root,
    );
    this.ring.visible = false;
    this.L.scene.add(this.root);
    this.root.updateMatrixWorld(true);
  }

  // ---- where things are ------------------------------------------------------------------------------------------------
  /** A point of the rail's frame in the world. */
  world(x, y, z, out = new THREE.Vector3()) {
    return out.set(x, y, z).applyMatrix4(this.root.matrixWorld);
  }
  /** How far along the rail a place in the world is, and how far to the side of it: [along, across]. */
  along(p) {
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    const x = p.x - this.a.x;
    const z = p.z - this.a.z;
    return [x * c - z * s, x * s + z * c];
  }
  /** The middle of the load, in the rail's frame. */
  where(out = _v) {
    if (this.state === 'hung') {
      const l = this.arm();
      const c = Math.cos(this.swing.x);
      return out.set(
        this.s + Math.sin(this.swing.x) * l * Math.cos(this.across.x),
        -PIVOT - c * l * Math.cos(this.across.x),
        Math.sin(this.across.x) * l,
      );
    }
    return this.load.root.getWorldPosition(out).sub(this.a).applyAxisAngle(UP, -this.yaw);
  }
  /** How high the floor is under a place in the rail's frame, and in it. */
  floor(x, z) {
    const p = this.world(x, 0, z, _w);
    const y = this.L.phys?.floor(p.x, p.z, this.a.y - PIVOT - this.arm() - this.load.bottom - 0.1, 60);
    return (y ?? this.a.y - 12) - this.a.y;
  }
  /** Seconds from letting go to the ground. */
  _time(drop) {
    return HANG + Math.sqrt((2 * Math.max(0.2, drop)) / FALL);
  }
  /** Where it would come down if it were let go now, along the rail. */
  predict() {
    const l = this.arm();
    const y = -PIVOT - Math.cos(this.swing.x) * l - this.load.bottom;
    return this.s + Math.sin(this.swing.x) * l + (this.v + this.swing.v * l * Math.cos(this.swing.x)) * this._time(y - this.ground);
  }
  /** 0..1: how much of the load's shadow falls on somebody standing there. */
  shade(p) {
    const [x, z] = this.along(p);
    const at = this.at;
    const e = Math.hypot((x - at.x) / (this.load.half[0] + 0.7), (z - at.z) / (this.load.half[1] + 0.7));
    return 1 - smooth(clamp((e - 0.7) / 0.5));
  }

  // ---- working it ------------------------------------------------------------------------------------------------------
  sound(name, x, o) {
    return this.G.audio?.at?.(name, this.world(x ?? this.s, -1, 0, _w), o);
  }
  /** Open the jaws. */
  letGo() {
    if (this.state !== 'hung') return false;
    const p = this.where(new THREE.Vector3());
    const l = this.arm();
    const w = this.swing.v;
    this.root.attach(this.load.root);
    const vx = this._reach(p, this.v + w * l * Math.cos(this.swing.x));
    const y1 = this.floor(p.x + vx * 1.2, p.z) + this.load.bottom;
    const sec = this._time(p.y - y1);
    this.drop = { t: 0, sec, from: p, vx, vz: this.across.v * l, y1, tilt: this.swing.x, spin: clamp(w * 0.7, -0.4, 0.4), high: p.y - y1 };
    this.state = 'falling';
    this.jaws.target = 1;
    this.jaws.kick(14);
    this.rope.kick(-9);
    this.sound('clamp_release', p.x, { vol: 1 });
    this.whoosh = false;
    return true;
  }
  /** However hard it was swung, it does not go through the wall of the hall. */
  _reach(p, vx) {
    const s = Math.sign(vx) || 1;
    const at = this.world(p.x, p.y, p.z, _w);
    const wall = this.L.phys?.ray(at.x, at.y, at.z, s * Math.cos(this.yaw), 0, -s * Math.sin(this.yaw), 40);
    if (!wall) return vx;
    const sec = this._time(p.y - this.load.bottom - this.ground);
    return s * Math.min(Math.abs(vx), Math.max(0, wall.t - this.load.half[0]) / sec);
  }
  _falling(dt) {
    const d = this.drop;
    d.t += dt;
    // the sound has its own idea of how long a fall is: 0.95 s
    const rate = clamp(0.95 / (d.sec - HANG), 0.72, 1.2);
    if (!this.whoosh && d.sec - d.t <= 0.95 / rate) {
      this.whoosh = true;
      this.sound('crane_drop', d.from.x + d.vx * d.sec, { vol: 1.15, rate });
    }
    const f = Math.max(0, d.t - HANG);
    const y = Math.max(d.y1, d.from.y - 0.5 * FALL * f * f - Math.min(HANG, d.t) * 0.12);
    const r = this.load.root;
    r.position.set(d.from.x + d.vx * d.t, y, d.from.z + d.vz * d.t);
    r.rotation.set(this.across.x * 0.6, 0, clamp(d.tilt + d.spin * d.t, -0.5, 0.5), 'ZXY');
    if (d.t >= d.sec) this._land();
  }
  _land() {
    const d = this.drop;
    const r = this.load.root;
    this.state = 'down';
    this.bent++;
    const rng = this.rng;
    this.rest = {
      x: r.position.x,
      y: d.y1 - this.load.bottom * 0.2,
      z: r.position.z,
      rx: (rng.sign?.() ?? 1) * rng.range(0.05, 0.13),
      rz: r.rotation.z * 0.2 - 0.07,
    };
    this.squash.kick(13);
    this.downT = 0;
    const at = this.world(this.rest.x, d.y1 - this.load.bottom, this.rest.z);
    this.impact(at);
    for (const p of this.load.pieces(this.root)) {
      const side = Math.sign(p.m.position.z - this.rest.z) || 1;
      this.bits.push({
        ...p,
        v: new THREE.Vector3(rng.range(-3, 3) + d.vx * 0.4, rng.range(5, 7.5), side * rng.range(3.5, 6)),
        w: new THREE.Vector3(rng.range(-4, 4), rng.range(-5, 5), rng.range(-4, 4)),
        still: false,
      });
    }
    this.gag = this.load.kind === 'cutter' ? { t: -1.15, x: this.rest.x + 0.6, z: this.rest.z } : null;
    this.on.land?.(at);
  }
  /** Everything that ought to happen at once. */
  impact(at) {
    const { fx, audio } = this.G;
    const big = this.load.kind === 'crate' ? 0.6 : 1;
    for (const s of [-1, 1]) fx?.sparks?.({ x: at.x + s * 2 * big, y: at.y + 0.4, z: at.z }, { x: s * 0.6, y: 0.8, z: 0.3 }, 14);
    fx?.ring?.({ x: at.x, y: at.y + 0.08, z: at.z }, { r: 9 * big, life: 0.7, color: 0xffd9a0, normal: UP }); // with a normal: flat, no glass ball round it
    fx?.quake?.(big);
    fx?.decal?.('crack', at, { x: 0, y: 1, z: 0 }, 7 * big);
    fx?.debris?.({ x: at.x, y: at.y + 0.8, z: at.z }, { n: 14, mat: 'enamel', size: 0.22, speed: 9, spread: 1.2 });
    fx?.debris?.(
      { x: at.x, y: at.y + 0.8, z: at.z },
      { n: 8, mat: this.load.kind === 'crate' ? 'wood' : 'brass', size: 0.16, speed: 8, spread: 1.2 },
    );
    // dust: a ring of it that rolls away over the floor, and a slower heap in the middle
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const [c, z] = [Math.cos(a), Math.sin(a)];
      _w.set(at.x + c * 4 * big, at.y + 0.5, at.z + z * 3 * big);
      fx?.smoke?.(_w, { n: 6, size: 1.7 * big, life: 1.9, rise: 0.25, alpha: 0.85, color: 0xd8c3a2, dir: { x: c, y: 0.12, z } });
      if (i % 3) continue;
      _w.set(at.x + c * 2.4 * big, at.y + 1.2, at.z + z * 1.6 * big);
      fx?.smoke?.(_w, { n: 5, size: 2.4 * big, life: 3.4, rise: 0.5, alpha: 0.7, color: 0xc9b08c });
    }
    audio?.at?.('metal_crash', at, { vol: 0.9, rate: 0.8 });
    audio?.at?.('explosion_far', at, { vol: 0.7 });
    if (this.load.kind === 'crate')
      for (const [i, k] of [0.5, 0.63, 0.8, 1.06].entries()) audio?.at?.('string_snap', at, { vol: 0.6 - i * 0.08, rate: k });
    else audio?.at?.('glass_break', at, { vol: 0.8, rate: 0.85 });
  }
  /** Winch it up again. It is somewhat shorter. */
  fetch() {
    if (this.state !== 'down') return;
    this.state = 'fetching';
    if (this.col) this.L.phys.remove(this.col);
    this.col = null;
    this.job = { t: 0, s0: this.s, s1: clamp(this.rest.x, 0, this.len), held: false };
    this.gag = null;
    this.ring.visible = false;
  }
  _fetching(dt) {
    const j = this.job;
    j.t += dt;
    const r = this.load.root;
    // over to it, with the rope running out
    const over = smooth(clamp(j.t / 0.6));
    this.v = 0;
    if (!j.held) {
      this.s = lerp(j.s0, j.s1, over);
      this.rope.target = this.rope.x = lerp(this.ropeAt, -PIVOT - this.rest.y - this.load.grab - BEAM - JAW, over);
      this.rope.v = 0;
      this.swing.x = damp(this.swing.x, 0, 9, dt);
      if (over < 1) return;
      j.held = true;
      this.jaws.target = 0;
      this.jaws.kick(-14);
      this.sound('coupler_break', this.s, { vol: 0.7, rate: 1.1 });
      this.hook.attach(r);
      j.p = r.position.clone();
      j.q = r.quaternion.clone();
      this.hum = this.G.audio?.loop?.('crane-hoist', 'hoist', this.world(this.s, -3, 0), { vol: 0.9, range: 70 });
      return;
    }
    const k = clamp((j.t - 0.72) / 1.15);
    const e = smooth(k);
    this.rope.x = this.rope.target = lerp(-PIVOT - this.rest.y - this.load.grab - BEAM - JAW, this.ropeAt, e * e * 0.4 + e * 0.6);
    this.rope.v = 0;
    const g = smooth(clamp(k * 2.2));
    r.position.lerpVectors(j.p, _v.set(0, -(BEAM + JAW + this.load.grab), 0), g);
    r.quaternion.copy(j.q).slerp(_q.identity(), g);
    this.load.mend(smooth(clamp(k * 1.6)), this.bent);
    if (k < 1) return;
    this.hum?.stop?.(0.15);
    this.hum = null;
    this.bits.length = 0;
    this.state = 'hung';
    this.swing.v = 0.35;
    this.across.v = 0.12;
    this.sound('lift_stop', this.s, { vol: 0.5 });
  }

  // ---- every frame -----------------------------------------------------------------------------------------------------
  update(dt) {
    this.t += dt;
    const cam = this.G.engine.camera.position;
    this.cell ||= this.L.cellAt?.(this.a.x, this.a.y - 2, this.a.z);
    this.root.visible = this.busy || (this.cell?.visible !== false && cam.distanceToSquared(this.a) < 14400);
    if (!this.root.visible && this.state === 'hung' && !this.lever) return;
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) this._move(Math.min(left, 1 / 120));
    if (dt) {
      if (this.state !== 'fetching') this.rope.step(dt);
      this.jaws.step(dt);
      this.squash.step(dt);
    }
    if (this.state === 'falling') this._falling(dt);
    else if (this.state === 'fetching') this._fetching(dt);
    if (this.state === 'down') this._settle(dt);
    for (const b of this.bits) if (!b.still && this.state === 'down') this._bounce(b, dt);
    if (this.gag) this._roll(dt);
    this._pose();
    this._light(dt);
    this._noise();
  }
  /** Trolley and pendulum. */
  _move(h) {
    const free = this.state !== 'fetching';
    if (free) {
      let a = clamp((this.lever * VMAX - this.v) * 2.6, -PUSH, PUSH) * (this.lever ? 1 : 0.5);
      if (this.brake) a = clamp(-this.v * 9, -BRAKE, BRAKE) * this.brake;
      const out = this.s < 0 ? this.s : this.s > this.len ? this.s - this.len : 0;
      if (out) {
        a = -out * 130 - this.v * 9; // rubber buffers
        if (!this.bump && Math.abs(this.v) > 0.6) this.sound('coupler_break', this.s, { vol: clamp(Math.abs(this.v) / 5), rate: 0.8 });
        this.bump = true;
      } else this.bump = false;
      this.v += a * h;
      this.s += this.v * h;
      this.acc = a;
    } else this.acc = 0;
    const l = this.state === 'hung' ? this.arm() : this.rope.x + BEAM + 0.4;
    const { swing, across } = this;
    const loose = this.state === 'hung' ? this.drag : 0.5;
    swing.v += (-(GRAVITY / l) * Math.sin(swing.x) - (this.acc / l) * Math.cos(swing.x) - loose * swing.v) * h;
    swing.x = clamp(swing.x + swing.v * h, -1.2, 1.2);
    across.v += (-(GRAVITY / l) * across.x - 0.25 * across.v + Math.sin(this.t * 0.9) * 0.006 + swing.v * swing.x * 0.05) * h;
    across.x += across.v * h;
  }
  _settle(dt) {
    this.downT += dt;
    const r = this.load.root;
    const k = 1 - Math.exp(-dt * 16);
    r.position.y = lerp(r.position.y, this.rest.y, k);
    r.rotation.x = lerp(r.rotation.x, this.rest.rx, k * 0.7);
    r.rotation.z = lerp(r.rotation.z, this.rest.rz, k * 0.7);
  }
  _bounce(b, dt) {
    const p = b.m.position;
    b.v.y -= 15 * dt;
    p.addScaledVector(b.v, dt);
    b.m.rotation.x += b.w.x * dt;
    b.m.rotation.y += b.w.y * dt;
    b.m.rotation.z += b.w.z * dt;
    const y = this.drop.y1 - this.load.bottom + b.r;
    if (p.y > y || b.v.y > 0) return;
    p.y = y;
    const hard = -b.v.y;
    b.v.y *= -0.34;
    b.v.x *= 0.55;
    b.v.z *= 0.55;
    b.w.multiplyScalar(0.45);
    if (hard > 1.2) this.sound('impact_metal', p.x, { vol: clamp(hard / 7) * 0.9, rate: 0.55 + this.rng() * 0.2 });
    if (hard < 1.1) b.still = true;
  }
  /** One last piece comes out of the dust on its own, thinks about it, and falls over like a coin. */
  _roll(dt) {
    const g = this.gag;
    g.t += dt;
    if (g.t < 0) return;
    const R = 0.58;
    const y = this.drop.y1 - this.load.bottom;
    const m = this.ring;
    m.visible = true;
    const sec = 2.1;
    const k = clamp(g.t / sec);
    const far = 9.5 * (1 - (1 - k) * (1 - k)); // slowing down
    const turn = 0.5 + 1.5 * k * k;
    const side = (this.o.booth ?? 1) < 0 ? -1 : 1;
    const x = g.x + Math.sin(turn) * far * 0.45;
    const z = g.z + side * Math.cos(turn * 0.55) * far;
    const head = Math.atan2(x - (g.px ?? x), z - (g.pz ?? z - side));
    if (g.t < sec) {
      g.head = head;
      g.px = x;
      g.pz = z;
      g.roll = far / R;
      m.position.set(x, y + R, z);
      m.rotation.set(0, g.head + Q, 0, 'YXZ');
      m.rotateZ(-g.roll);
      if (!g.said) {
        g.said = true;
        this.sound('impact_metal', x, { vol: 0.5, rate: 1.4 });
      }
      return;
    }
    // Euler's disc: lower and lower, faster and faster
    const f = clamp((g.t - sec) / 1.5);
    if (!g.fell) {
      g.fell = true;
      this.sound('bell_plate', x, { vol: 0.85, rate: 1.5 });
      this.sound('coin', x, { vol: 1, rate: 0.55 });
    }
    const lie = lerp(0.12, Q, 1 - Math.pow(1 - f, 2.4));
    g.spin = (g.spin || 0) + dt * (5 + 26 * f) * (f < 1 ? 1 : 0);
    m.position.y = y + Math.cos(lie) * R + 0.06;
    m.rotation.set(0, g.head + Q + g.spin, 0, 'YXZ');
    m.rotateX(lie);
    if (f >= 1) this.gag = null;
  }
  _pose() {
    this.trolley.position.x = this.s;
    this.hang.rotation.set(-this.across.x, 0, this.swing.x);
    this.line.scale.y = Math.max(0.05, this.rope.x);
    this.hook.position.y = -this.rope.x;
    const R = this.load.reach / 2;
    for (let i = 0; i < 4; i++) {
      const s = i & 1 ? 1 : -1;
      const e = i & 2 ? 1 : -1;
      _q.setFromEuler(_e.set(0, e > 0 ? Q : -Q, 0)).multiply(_r.setFromEuler(_e.set(0, 0, -0.12 - this.jaws.x * 0.75)));
      _m.compose(_v.set(s * R, -BEAM - 0.2, e * 0.13), _q, _s);
      this.jaw.setMatrixAt(i, _m);
    }
    this.jaw.instanceMatrix.needsUpdate = true;
    // every drop takes a little off the length
    const short = Math.pow(0.87, Math.min(5, this.bent));
    const sq = clamp(this.squash.x, -0.5, 0.5);
    this.load.root.scale.set(short * (1 + sq * 0.12), Math.pow(0.93, Math.min(5, this.bent)) * (1 - sq * 0.55), 1 + sq * 0.2);
    // light and shadow below
    const at = this.where((this.at ||= new THREE.Vector3()));
    if (this.state !== 'down' && (this.fx0 === undefined || Math.abs(at.x - this.fx0) > 0.1)) {
      this.fx0 = at.x;
      // the deck itself, not whatever is parked in the middle of it
      this.ground = Math.min(this.floor(at.x, at.z), this.floor(at.x, at.z - 2.6), this.floor(at.x, at.z + 2.6));
    }
    this.top ??= Math.max(1, at.y - this.load.bottom - this.ground);
    const high = clamp((at.y - this.load.bottom - this.ground) / this.top);
    this.lamp = damp(this.lamp ?? 1.6, this.state === 'down' ? 0.5 : 2.3, 5, 0.016);
    this.pool.set(at.x, this.ground, at.z, this.state === 'down' ? this.load.root.rotation.y : 0, high, this.lamp * (this.o.lamp ?? 1));
  }
  _light(dt) {
    if ((this.relight = (this.relight ?? 0) - dt) > 0) return;
    this.relight = 0.1;
    this.world(this.s, -1.5, 0, _w);
    this.L.light(this.u, _w.x, _w.y, _w.z);
    this.world(this.at.x, this.at.y - 0.4, this.at.z, _w);
    this.L.light(this.load.u, _w.x, _w.y, _w.z);
  }
  _noise() {
    const fast = Math.abs(this.v) / VMAX;
    if (fast > 0.03 && !this.run) this.run = this.G.audio?.loop?.('crane-run', 'crane_run', this.world(this.s, 0, 0), { vol: 0, range: 90 });
    if (!this.run) return;
    if (fast < 0.015) {
      this.run.stop(0.25);
      this.run = null;
      return;
    }
    this.run.set?.({ vol: clamp(0.35 + fast), rate: 0.6 + 0.65 * fast, pos: this.world(this.s, 0, 0, _w) });
  }
  hush() {
    this.run?.stop?.(0.1);
    this.hum?.stop?.(0.1);
    this.run = this.hum = null;
    this.lever = this.brake = 0;
  }
  /** Something to hide behind, now that it is down. */
  solid() {
    if (this.col || this.state !== 'down') return;
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    const h = this.load.bottom * 0.7;
    const p = this.world(this.rest.x, this.ground + h, this.rest.z);
    const half = [this.load.half[0] * 0.8, h, this.load.half[1] * 0.45];
    this.col = this.L.phys.addDynamic({
      type: 'box',
      c: [p.x, p.y, p.z],
      h: half,
      ax: [
        [c, 0, -s],
        [0, 1, 0],
        [s, 0, c],
      ],
      surf: 'metal',
    });
  }
  dispose() {
    if (this.gone) return;
    this.gone = true;
    this.hush();
    this.L.remove(this);
    if (this.col) this.L.phys.remove(this.col);
    this.root.removeFromParent();
    this.load.dispose();
    this.pool.dispose();
    this.root.traverse((m) => m.isMesh && m.material === this.mats.metal && (m.geometry.dispose(), m.dispose?.()));
    this.mats.metal.dispose();
  }
}
const _w = new THREE.Vector3();
const _r = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

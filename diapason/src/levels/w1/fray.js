// Three small things for the end of the Watch: String Nine coming apart strand by strand, the felt the two on the gantry put
// up in front of themselves, and the one bolt that is still rolling when everything else has stopped.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { Mover } from '../../world/mover.js';
import { Spring, clamp, makeRng, smooth } from '../../core/util.js';
import { CLAMP } from './things.js';
import { GANTRY, stringAt } from './map.js';

const NINE = stringAt(9);
const STRANDS = 11;

/** Wires that let go, one at a time, and curl away from the clamp. Something you can hear from anywhere and see from below. */
export class Fray {
  constructor(L) {
    this.L = L;
    this.G = L.G;
    const { mats } = L.G.engine;
    const b = new ModelBuilder();
    const path = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      const a = t * t * 4.6;
      const r = 0.42 * (1 - t * 0.55);
      path.push([t * 0.12 + (1 - Math.cos(a)) * r, t * 1.35 + Math.sin(a) * r * 0.5, Math.sin(a * 0.5) * 0.12 * t]);
    }
    b.tube('steel', { path, r: 0.032, radial: 5, bend: 0 });
    this.u = mats.actorUniforms();
    this.root = new THREE.InstancedMesh(b.geometry(), mats.actor(this.u, {}), STRANDS);
    this.root.frustumCulled = false;
    this.rng = makeRng('fray');
    this.list = Array.from({ length: STRANDS }, (_, i) => ({
      a: i * 2.4 + this.rng(),
      up: i % 2 ? -1 : 1,
      s: 0.8 + this.rng() * 0.7,
      k: 0,
      w: new Spring(60, 3.2, 0),
    }));
    this.n = 0;
    this.pull = 0; // 0 still, 1 about to go
    this.pos = new THREE.Vector3(...CLAMP);
    this._pose();
    L.light(this.u, CLAMP[0] + 1, CLAMP[1], CLAMP[2] + 1);
    L.add(this);
  }
  /** The next one goes. */
  pop() {
    const s = this.list[this.n];
    if (!s) return;
    this.n++;
    s.k = 1;
    s.w.x = -1.1;
    const { G, pos } = this;
    const dir = new THREE.Vector3(Math.sin(s.a), 0.2, Math.cos(s.a));
    G.audio?.at?.('string_fray', pos, { vol: 0.9, rate: 0.9 + this.n * 0.05, range: 90 });
    G.fx?.sparks?.({ x: pos.x + dir.x * 0.6, y: pos.y, z: pos.z + dir.z * 0.6 }, dir, 14, 0xffc070);
    this.L.flash(pos.x + dir.x, pos.y, pos.z + dir.z, 0xffc070, 26, 9, 0.16);
    this._drip = 0.5;
  }
  update(dt) {
    if (!this.n || dt <= 0) return;
    for (const s of this.list) if (s.k) s.w.step(dt);
    this._pose();
    // brass dust and sparks, falling past you
    if ((this._drip = (this._drip || 0) - dt) > 0) return;
    this._drip = 0.42 - this.pull * 0.3;
    const { pos } = this;
    this.G.fx?.sparks?.({ x: pos.x + this.rng() - 0.5, y: pos.y - 0.4, z: pos.z + this.rng() - 0.5 }, { x: 0, y: -1, z: 0 }, 2, 0xffb060);
  }
  _pose() {
    const r = NINE[3] * 0.92;
    this.list.forEach((s, i) => {
      _e.set(s.up < 0 ? Math.PI : 0, s.a, s.w.x * 0.5, 'YXZ');
      _q.setFromEuler(_e);
      _p.set(Math.cos(-s.a) * r, s.up * 0.34, Math.sin(-s.a) * r).add(this.pos || _p.set(0, 0, 0));
      _s.setScalar(s.k ? s.s : 1e-4);
      this.root.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    this.root.instanceMatrix.needsUpdate = true;
  }
  away() {
    this.root.visible = false;
    this.n = 0;
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
    this.root.dispose();
  }
}
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

/** Quilted felt on brass poles, along the front of the far gantry. Shots go into it and do not come out. */
export class Screens {
  constructor(L) {
    this.L = L;
    this.G = L.G;
    const z = GANTRY.z + GANTRY.w / 2 - 0.02;
    this.list = [-5.6, -3.5, -1.4, 0.7, 2.8, 4.9].map((x, i) => {
      const m = new Mover(L, { at: [x, GANTRY.y, z], build: (b) => screen(b, i) });
      L.light(m.u, x, GANTRY.y + 1, z + 1);
      m.root.visible = false;
      const t = L.addTarget({
        pos: { x, y: GANTRY.y + 1.05, z },
        box: [1.03, 1.05, 0.08],
        hp: 1e9,
        team: 'quiet',
        surf: 'felt',
        off: true,
        onHit: (h) => this.swallow(h),
      });
      return { m, t, x, k: 0, up: false, spin: 0 };
    });
    this.heard = 0;
    L.add(this);
  }
  /** Up they go, from the door end. now: without the show. */
  raise(now) {
    this.list.forEach((s, i) => (s.wait = now ? 0 : 0.35 + i * 0.42));
    for (const s of this.list) s.up = true;
    if (now) for (const s of this.list) s.k = 1;
  }
  swallow(h) {
    const { G } = this;
    this.hits = (this.hits || 0) + 1;
    const at = { x: h.x, y: h.y, z: h.z + 0.1 };
    G.fx?.ring?.(at, { r: 0.55, color: 0x3ff0d0, life: 0.35, normal: FRONT });
    if (G.time < this.heard) return;
    this.heard = G.time + 0.09;
    G.audio?.at?.('impact_felt', at, { vol: 0.8, range: 40 });
  }
  /** Something a metre thick comes along the rail. */
  tear(s) {
    if (s.torn || !s.up) return;
    s.torn = true;
    s.t.off = true;
    s.v = new THREE.Vector3(-9 - Math.random() * 5, 4 + Math.random() * 4, 5 + Math.random() * 5);
    this.G.audio?.at?.('flap', s.m.pos, { vol: 0.8, range: 60 });
  }
  update(dt) {
    for (const s of this.list) {
      if (!s.up) continue;
      if (s.torn) {
        if (s.m.pos.y < -3) continue;
        s.v.y -= 12 * dt;
        s.m.pos.addScaledVector(s.v, dt);
        s.spin += dt * 4;
        s.m.root.rotation.set(s.spin, s.spin * 0.6, 0);
        if (s.m.pos.y < 0.2 && s.v.y < 0) s.m.pos.y = 0.2, s.v.set(0, 0, 0), (s.spin -= dt * 4); // prettier-ignore
        continue;
      }
      if ((s.wait -= dt) > 0) continue;
      if (!s.k) this.G.audio?.at?.('flap', s.m.pos, { vol: 0.6, range: 50 });
      s.k = clamp(s.k + dt * 2.6);
      s.t.off = s.k < 0.6;
      s.m.root.visible = true;
      s.m.root.scale.y = Math.max(0.02, smooth(s.k));
    }
  }
  away() {
    for (const s of this.list) {
      s.up = false;
      s.t.off = true;
      s.m.root.visible = false;
    }
  }
}
const FRONT = new THREE.Vector3(0, 0, 1);
function screen(b, i) {
  const w = 2.02;
  for (const e of [-1, 1]) b.cyl('brass', { at: [e * (w / 2 - 0.02), 0, -0.04], r: 0.028, h: 2.12, seg: 8 });
  b.box('felt', { at: [0, 0.04, 0], size: [w - 0.05, 2.02, 0.07], tint: i % 2 ? 0x474f78 : 0x3f3d62, bevel: 0.03 });
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      b.sphere('leather', {
        at: [(c - 1.5) * 0.48 + (r % 2 ? 0.12 : -0.12), 0.32 + r * 0.48, 0.04],
        r: 0.032,
        sy: 0.6,
        seg: 6,
        rings: 4,
        tint: 0x9a7448,
      });
  b.box('leather', { at: [0, 2.0, 0], size: [w, 0.09, 0.1], tint: 0x9a7448, bevel: 0.02 });
}

/** One bolt, as big as a fist, that has come a long way and is in no hurry. */
export class Bolt {
  constructor(L) {
    this.L = L;
    this.G = L.G;
    this.m = new Mover(L, {
      at: [0, -9, 0],
      build(b) {
        b.cyl('brass', { at: [0, 0, 0], rot: [0, 0, Math.PI / 2], r: 0.075, h: 0.07, seg: 6, bevel: 0.01 });
        b.cyl('steel', { at: [0, 0, 0], rot: [0, 0, -Math.PI / 2], r: 0.036, h: 0.17, seg: 10 });
      },
    });
    this.m.root.visible = false;
    this.t = -1;
    L.add(this);
  }
  /** Drop it by the wall and let it roll to a point near the player's feet. */
  roll(to) {
    const from = { x: to.x * 0.35, z: -30 };
    this.path = [from, to];
    this.t = 0;
    this.m.root.visible = true;
    this.sounds = [[0, 0.9, 1], [0.34, 0.5, 1.1], [0.55, 0.3, 1.2]]; // prettier-ignore
  }
  update(dt) {
    if (this.t < 0 || dt <= 0) return;
    this.t += dt;
    const { t, m } = this;
    const [a, c] = this.path;
    const k = 1 - Math.pow(1 - clamp((t - 0.2) / 5.2), 1.9);
    const drop = t < 0.34 ? 3 * (1 - Math.pow(t / 0.34, 2)) : t < 0.55 ? 0.3 * Math.sin(((t - 0.34) / 0.21) * Math.PI) : 0;
    const wob = Math.sin(k * 9) * 0.35 * (1 - k);
    m.pos.set(a.x + (c.x - a.x) * k + wob, 0.075 + drop, a.z + (c.z - a.z) * k);
    m.root.rotation.set(-k * 160, wob * 0.8, 0, 'YXZ');
    while (this.sounds.length && t > this.sounds[0][0]) {
      const [, vol, rate] = this.sounds.shift();
      this.G.audio?.at?.('coin', m.pos, { vol, rate: 0.6 * rate, range: 40 });
    }
    this.click = (this.click || 0) - dt;
    if (this.click < 0 && k < 0.995) {
      this.click = 0.09 + 0.5 * k * k;
      this.G.audio?.at?.('tick', m.pos, { vol: 0.35 * (1 - k * 0.6), rate: 0.7 + Math.random() * 0.2, range: 30 });
    }
  }
}

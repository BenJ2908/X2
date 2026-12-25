// They have dug in, which is to say that they have made a wall out of the tender's cushions and are standing behind it with their
// shields up. Nothing from the floor gets through. Nobody has thought about upwards.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { clamp, makeRng } from '../../core/util.js';
import { FORT, LIP } from './map.js';

const MOUTH = { x: -0.6, y: 1.7, z: LIP - 2 }; // where the cushions come from

const WALL = []; // [x, y, z, turn] of each cushion, from the middle of the fort
for (const [y, n, r] of [
  [0, 7, 3.5],
  [0.52, 6, 3.46],
  [1.04, 5, 3.42],
])
  // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * 2.5 + (y === 0.52 ? 0.02 : 0);
    WALL.push([Math.sin(a) * r, y, Math.cos(a) * r * 0.86, a]);
  }

function cushion(b) {
  b.box('felt', { at: [0, 0, 0], size: [1.36, 0.52, 0.62], tint: 0x474f78, bevel: 0.16, bevelSeg: 2 });
  for (const s of [-1, 1]) b.box('leather', { at: [s * 0.36, 0.01, 0], size: [0.07, 0.52, 0.64], tint: 0x9a7448, bevel: 0.03 });
  for (const s of [-1, 0, 1])
    b.sphere('leather', {
      at: [s * 0.36 + 0.18 * (s ? 0 : 1) - 0.18 * (s ? 0 : 1), 0.27, 0.31],
      r: 0.04,
      sy: 0.7,
      seg: 8,
      rings: 5,
      tint: 0x9a7448,
    });
}

/** Where the five of them stand. */
export const POSTS = [
  ['muffler', -1.7, 1.2],
  ['muffler', 0, 1.7],
  ['muffler', 1.7, 1.2],
  ['hush', -1, -0.6],
  ['hush', 1, -0.6],
];

export class Fort {
  constructor(L) {
    this.L = L;
    this.G = L.G;
    const b = new ModelBuilder();
    cushion(b);
    const mats = L.G.engine.mats;
    this.u = mats.actorUniforms();
    this.root = new THREE.InstancedMesh(b.geometry(), mats.actor(this.u, {}), WALL.length);
    this.root.frustumCulled = false;
    this.root.visible = false;
    this.rng = makeRng('fort');
    this.list = WALL.map(([x, y, z, a], i) => ({
      x: FORT.x + x,
      y,
      z: FORT.z + z,
      a,
      wait: 0.5 + i * 0.13,
      k: 0,
      v: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      rot: new THREE.Euler(),
    }));
    this.cols = [];
    L.add(this);
  }
  /** Up it goes. now: it is there already. */
  raise(now) {
    this.up = true;
    this.root.visible = true;
    if (now) for (const c of this.list) c.k = 1;
    for (let i = 0; i < 7; i++) {
      const c = this.list[i];
      const [s, k] = [Math.sin(c.a), Math.cos(c.a)];
      this.cols.push(this.L.phys.addDynamic({ type: 'box', c: [c.x, 0.78, c.z], h: [0.76, 0.78, 0.3], ax: [[k, 0, -s], [0, 1, 0], [s, 0, k]], surf: 'felt' })); // prettier-ignore
    }
    this.G.audio?.at?.('breach_fall', { x: FORT.x, y: 1, z: FORT.z }, { vol: 0.6, range: 60 });
    this._pose();
  }
  /** Something has landed in the middle of it. */
  burst() {
    if (!this.up || this.blown) return;
    this.blown = true;
    this.drop();
    for (const c of this.list) {
      const [dx, dz] = [c.x - FORT.x, c.z - FORT.z];
      const d = Math.hypot(dx, dz) || 1;
      const s = this.rng.range(5, 11);
      c.v.set((dx / d) * s, this.rng.range(4, 9), (dz / d) * s);
      c.spin.set(this.rng.range(-6, 6), this.rng.range(-4, 4), this.rng.range(-6, 6));
    }
  }
  drop() {
    for (const c of this.cols) this.L.phys.remove(c);
    this.cols.length = 0;
  }
  away() {
    this.drop();
    this.up = false;
    this.root.visible = false;
  }
  update(dt) {
    if (!this.up) return;
    this.L.light(this.u, FORT.x, 1.6, FORT.z + 5);
    let moving = false;
    for (const c of this.list) {
      if (this.blown) {
        if (c.rest) continue;
        moving = true;
        c.v.y -= 13 * dt;
        c.x += c.v.x * dt;
        c.y += c.v.y * dt;
        c.z += c.v.z * dt;
        c.rot.x += c.spin.x * dt;
        c.rot.y += c.spin.y * dt;
        c.rot.z += c.spin.z * dt;
        if (c.y < 0 && c.v.y < 0) {
          c.y = 0;
          c.v.multiplyScalar(0.36).setY(Math.abs(c.v.y) > 1 ? -c.v.y : 0);
          c.spin.multiplyScalar(0.3);
          if (c.v.lengthSq() < 0.4) {
            c.rest = true;
            c.rot.x = c.rot.z = 0;
          }
        }
        continue;
      }
      if (c.k >= 1) continue;
      moving = true;
      if ((c.wait -= dt) >= 0) continue;
      c.k = clamp(c.k + dt * 1.5);
      if (c.k >= 1) this.G.audio?.at?.('impact_felt', c, { vol: 0.5, range: 34 });
    }
    if (moving) this._pose();
  }
  _pose() {
    this.list.forEach((c, i) => {
      // handed out of the tender, one after another, by somebody with a good arm
      const k = c.k;
      const u = 1 - k;
      const f = k * (0.55 + 0.45 * k);
      _e.set(c.rot.x + u * 5, c.a + c.rot.y + u * 3, c.rot.z);
      _p.set(MOUTH.x + (c.x - MOUTH.x) * f, MOUTH.y + (c.y - MOUTH.y) * f + Math.sin(Math.PI * k) * 2.6, MOUTH.z + (c.z - MOUTH.z) * f);
      this.root.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _s.setScalar(k > 0 ? Math.min(1, 0.4 + k * 2) : 1e-4)));
    });
    this.root.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.drop();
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

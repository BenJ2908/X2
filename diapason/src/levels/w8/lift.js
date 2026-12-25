// The lift from the top of the Bellows to the Choir: an iron cage with a carpet in it, blown up its shaft by the lung.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { Mover } from '../../world/mover.js';
import { SHAFT, TOP, Y } from './map.js';

const W = SHAFT.w - 0.34;
const D = SHAFT.d - 0.2;
const H = 2.9;
const PARK = 60; // where a gate's collider is put while the gate is open

export class Lift {
  constructor(S, L) {
    this.S = S;
    this.L = L;
    const cols = [
      { c: [0, -0.15, 0], h: [W / 2, 0.15, D / 2] },
      { c: [0, H + 0.1, 0], h: [W / 2, 0.1, D / 2] },
      ...[-1, 1].map((s) => ({ c: [s * (W / 2 + 0.05), H / 2, 0], h: [0.05, H / 2, D / 2], see: true })),
      ...[1, -1].map((s) => ({ c: [0, H / 2, s * (D / 2 + 0.02)], h: [W / 2, H / 2, 0.05], see: true })),
    ];
    this.car = new Mover(L, { at: [SHAFT.x, TOP, SHAFT.z], build: cage, cols });
    this.gates = [1, -1].map((s, i) => new Gate(L, this.car, s, this.car.cols[4 + i]));
    for (const y of [TOP, Y]) footing(L.nav, y);
  }
  /** At the hall's end or the Choir's: 'down' | 'up'. At once, for a restart. */
  put(where) {
    this.car.pos.y = where === 'up' ? Y : TOP;
    this.car._place();
    this.gates[0].set(where !== 'up');
    this.gates[1].set(where === 'up');
  }
  /** Going up takes `sec`; the promise resolves when the gate at the other end is open. */
  async go(sec = 9) {
    const { S } = this;
    this.gates[0].open(false);
    await S.wait(0.9);
    S.sound('lift_start', this.car.pos);
    S.shake(0.25);
    const run = S.G.audio?.loop?.('w8:lift', 'lift_run', this.car.pos, { vol: 0.7, range: 24 });
    await this.car.moveTo([SHAFT.x, Y, SHAFT.z], sec);
    run?.stop?.(0.4);
    S.sound('lift_stop', this.car.pos);
    S.shake(0.2);
    this.gates[1].open(true);
    await S.wait(0.7);
  }
  dispose() {}
}

/** The cage is not there yet when the ways through the building are worked out: put its floor in at both ends of the shaft. */
function footing(nav, y) {
  if (!nav) return;
  const fresh = [];
  for (let ix = -2; ix <= 2; ix++)
    for (let iz = Math.ceil((SHAFT.z - D / 2 - 0.4) * 2); iz <= (SHAFT.z + D / 2 + 0.4) * 2; iz++) {
      const k = nav.key(ix, iz);
      const l = nav.map.get(k) || [];
      if (l.some((i) => Math.abs(nav.nodes[i].y - y) < 0.3)) continue;
      const n = { id: nav.nodes.length, ix, iz, x: ix / 2, y, z: iz / 2, n: [], c: 0, g: 0, f: 0, from: -1, st: 0, closed: 0 };
      nav.nodes.push(n);
      nav.map.set(k, [...l, n.id]);
      fresh.push(n);
    }
  let c = 0;
  for (const n of fresh) {
    n.n = nav._links(n);
    for (const m of n.n) {
      const o = nav.nodes[m];
      if (!o.n.includes(n.id)) o.n.push(n.id);
      c ||= o.c;
    }
  }
  for (const n of fresh) n.c = c;
}

/** A folding lattice gate at one end of the cage. */
class Gate {
  constructor(L, car, s, col) {
    Object.assign(this, { L, car, col, k: 0, want: 0 });
    this.z = col.off[2];
    const mats = L.G.engine.mats;
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, { weave: false });
    const b = new ModelBuilder();
    for (let i = 0; i <= 8; i++) b.box('brass', { at: [(i / 8) * W, 0.05, 0], size: [0.035, H - 0.3, 0.03], bevel: 0.006 });
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 8; i++) {
        const y = 0.3 + j * 0.5;
        b.at({ x: ((i + 0.5) / 8) * W, y, rz: i % 2 ? 0.8 : -0.8 }, () => b.box('steel', { at: [0, -0.27, 0.02], size: [0.018, 0.56, 0.012], bevel: 0.003 })); // prettier-ignore
      }
    this.mesh = new THREE.Mesh(b.geometry(), this.mat);
    this.mesh.position.set(-W / 2, 0, s * (D / 2 + 0.02));
    car.root.add(this.mesh);
    L.add(this);
    this.set(false);
  }
  set(open) {
    this.k = this.want = open ? 1 : 0;
    this._pose();
  }
  open(yes = true) {
    if (this.want === +yes) return;
    this.want = +yes;
    this.L.G.audio?.at?.('shutter_small', this.car.pos, { vol: 0.7 });
  }
  _pose() {
    this.mesh.scale.x = 1 - this.k * 0.84;
    this.col.off = [this.k > 0.6 ? PARK : 0, H / 2, this.z];
    this.car._place();
  }
  update(dt) {
    if (this.k !== this.want) {
      const d = this.want - this.k;
      this.k += Math.sign(d) * Math.min(Math.abs(d), dt * 1.7);
      this._pose();
    }
    this.L.light(this.u, this.car.pos.x, this.car.pos.y + 1.4, this.car.pos.z);
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

function cage(b) {
  b.box('walnut', { at: [0, -0.14, 0], size: [W, 0.12, D], bevel: 0.01, seg: 0.8 });
  b.box('felt', { at: [0, -0.02, 0], size: [W - 0.3, 0.02, D - 0.3], tint: 'oxblood', bevel: 0.006 });
  b.box('iron', { at: [0, -0.3, 0], size: [W, 0.16, D], tint: 0x262b2a, bevel: 0.03 });
  b.box('walnut', { at: [0, H, 0], size: [W, 0.12, D], bevel: 0.02, seg: 0.8 });
  b.sphere('glowing', { at: [0, H - 0.06, 0], r: 0.13, tint: 0xffdca8, seg: 14, rings: 8 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) b.box('brass', { at: [sx * (W / 2 - 0.04), 0, sz * (D / 2 - 0.04)], size: [0.07, H, 0.07], bevel: 0.012 });
    b.box('walnut', { at: [sx * (W / 2 - 0.02), 0, 0], size: [0.04, 1, D - 0.16], bevel: 0.008, seg: 0.8 });
    b.box('brass', { at: [sx * (W / 2 - 0.06), 1, 0], size: [0.05, 0.05, D - 0.16], bevel: 0.012 });
    for (let i = 0; i < 9; i++)
      b.box('iron', { at: [sx * (W / 2 - 0.02), 1.05, (i / 8 - 0.5) * (D - 0.3)], size: [0.02, H - 1.1, 0.02], tint: 0x262b2a, bevel: 0.004 });
  }
}

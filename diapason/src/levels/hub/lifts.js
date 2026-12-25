// The lift bank: the way to work. The middle lift is always the next Watch. The one to starboard goes to anywhere you have been,
// the one to port goes to the Console, for people with clean feet.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { liftLeaf, needle } from '../../gfx/decks/front.js';
import { clamp, damp } from '../../core/util.js';
import { LEVELS } from '../index.js';

const HALF = Math.PI / 2;
/** Where each Watch's deck is on the dial: ECHO PEDAL GREAT SWELL CHOIR HULL. */
const FLOOR = { w1: 1, w2: 3, w3: 5, w4: 5, w5: 4, w6: 0, w7: 3, w8: 1 };
const HERE = 2;

export class Lifts {
  constructor(L, F) {
    this.L = L;
    this.F = F;
    this.G = L.G;
    this.open = 0;
    this.want = 0;
    this.gone = false;
    const mats = L.G.engine.mats;
    this.u = mats.actorUniforms();
    const mat = mats.actor(this.u, {});
    this.root = new THREE.Group();
    const mesh = (fn) => {
      const mb = new ModelBuilder();
      fn(mb);
      const m = new THREE.Mesh(mb.geometry(), mat);
      this.root.add(m);
      return m;
    };
    // the two leaves of the middle door
    const d = F.lifts[1].door;
    this.door = d;
    this.leaves = [-1, 1].map((side) => {
      const m = mesh((mb) => liftLeaf(mb, { w: d.leaf.w, h: d.leaf.h, side: -side }));
      m.quaternion.fromArray(d.q);
      return { m, side };
    });
    this.col = L.phys.addDynamic({ type: 'box', c: [d.x, d.y + d.h / 2, d.z + 0.08], h: [d.w / 2, d.h / 2, 0.08], surf: 'metal' });
    // three needles
    this.dials = F.lifts.map((f, i) => {
      const m = mesh((mb) => needle(mb, { r: 0.46 }));
      m.position.set(f.dial.x, f.dial.y, f.dial.z);
      const q = new THREE.Quaternion().fromArray(f.dial.q);
      const at = [HERE, HERE, 4][i];
      return { m, q, at, want: at, turn: new THREE.Quaternion(), n: f.dial.floors.length };
    });
    L.light(this.u, d.x, 1.6, d.z - 1);
    this._pose();
    L.add(this);
  }
  dispose() {
    for (const m of this.root.children) m.geometry.dispose();
  }
  /** Which floor a needle is asked to show. */
  send(i, floor) {
    this.dials[i].want = floor;
  }
  _pose() {
    const d = this.door;
    const k = this.open * (d.leaf.w - 0.04);
    for (const { m, side } of this.leaves) {
      // local x of the leaf's outer edge, set back behind the brass surround
      const x = side * (d.w / 2 + k);
      m.position.set(d.x - x, d.y, d.z + 0.08);
    }
    this.col.on = this.open < 0.7;
    for (const q of this.dials) {
      q.turn.setFromAxisAngle(Z, -((q.at + 0.5) / q.n) * Math.PI + HALF);
      q.m.quaternion.copy(q.q).multiply(q.turn);
    }
  }
  update(dt) {
    const P = this.G.player.pos;
    if (!this.gone) {
      const near = Math.hypot(P.x - this.door.x, P.z - this.door.z) < (this.want ? 9 : 7);
      if (near !== !!this.want) {
        this.want = near ? 1 : 0;
        this.G.audio.play(near ? 'lift_bell' : 'lift_doors', { at: this.door });
        if (near) this.G.audio.play('lift_doors', { at: this.door, delay: 0.25 });
      }
    }
    this.open += clamp(this.want - this.open, -dt / 0.9, dt / 0.9);
    for (const q of this.dials) q.at = damp(q.at, q.want, 1.6, dt);
    this._pose();
  }
  /** Doors open at once, with somebody already in the car. */
  arrive() {
    this.want = this.open = 1;
    this._pose();
    this.G.audio.play('lift_bell', { at: this.door });
  }
  /** Shut the doors on whoever is inside. Resolves by itself; the needle is on its way. */
  leave(floor) {
    this.gone = true;
    this.want = 0;
    this.send(1, floor);
    this.G.audio.play('lift_doors', { at: this.door });
  }
}
const Z = new THREE.Vector3(0, 0, 1);

/** The button panel inside the middle car, in the world. */
export function panel(F) {
  const c = F.lifts[1].car;
  const q = new THREE.Quaternion().fromArray(c.q);
  const v = new THREE.Vector3(c.w / 2 - 0.03, 1.32, 0.5).applyQuaternion(q);
  return { x: c.x + v.x, y: c.y + v.y, z: c.z + v.z };
}
export const floorOf = (id) => FLOOR[id] ?? HERE;
export const deck = (id) => LEVELS[id]?.title || id;

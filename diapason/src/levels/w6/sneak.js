// How far you can be heard, shown where it happens: a ring that runs out along the floor from every step as far as the step carries.
// And what to do with somebody who has gone to sleep in the light: take them under the arms.
import * as THREE from 'three';
import { addUse } from '../../world/script.js';
import { clamp } from '../../core/util.js';

const FULL = 16; // metres: a full gauge
const REACH = 1.15; // how far behind you they come along

export class Sneak {
  constructor(S, L) {
    this.S = S;
    this.L = L;
    this.G = L.G;
    this.on = false;
    this.was = this.level = this.t = 0;
    this.near = this.load = null;
    this.at = new THREE.Vector3(0, -99, 0);
    addUse(L, {
      follow: () => this.at,
      when: () => !!(this.load || this.near) && !this.G.player.frozen,
      label: () => (this.load ? 'Put them down' : 'Take them under the arms'),
      reach: 2,
      cone: 0.2,
      thru: true,
      fn: () => (this.load ? this.drop() : this.lift()),
    });
    L.add(this);
  }
  get steps() {
    return this.on && this.G.player.active && !this.G.player.dead;
  }
  update(dt) {
    const P = this.G.player;
    if (P.noise > this.was + 0.3 && this.steps) this._step(P, P.noise);
    this.was = P.noise;
    this.level = Math.max(P.noise, this.level - dt * 14);
    if ((this.t -= dt) <= 0) {
      this.t = 0.1;
      this._gauge();
      this._look(P);
    }
    if (this.load) this._haul(P, dt);
    else if (this.near) this.at.set(this.near.pos.x, this.near.pos.y + 0.35, this.near.pos.z);
  }
  _step(P, r) {
    if (r < 0.9) return;
    this.G.fx?.ring?.(P.pos, { r, color: r > 8 ? 0xd96b3c : 0xe6dcc8, life: 0.35 + r * 0.03, w: 0.05 });
  }
  _gauge() {
    const show = this.steps && !this.G.player.frozen;
    if (show) this.G.hud.gauge('noise', { label: 'Heard', value: clamp(this.level / FULL), warn: this.level > 8 });
    else if (this.shown) this.G.hud.gauge('noise', null);
    this.shown = show;
  }
  _look(P) {
    if (this.load) return;
    this.near = null;
    for (const a of this.L.actors) if (a.down && a.team === 'verger' && !a.carried && a.pos.distanceTo(P.pos) < 2.2) this.near = a;
  }
  lift() {
    this.load = this.near;
    this.near = null;
    this.G.player.speedK = 0.62;
    this.G.audio?.at?.('cloth', this.load.pos, { range: 8 });
  }
  drop() {
    if (!this.load) return;
    this.load = null;
    this.G.player.speedK = 1;
  }
  /** They come along behind like a sledge. */
  _haul(P, dt) {
    const e = this.load;
    if (!e.down || !this.L.actors.includes(e)) return this.drop();
    const dx = P.pos.x - e.pos.x;
    const dz = P.pos.z - e.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > REACH) {
      const k = (d - REACH) / d;
      e.pos.x += dx * k;
      e.pos.z += dz * k;
      const f = this.L.phys.floor(e.pos.x, e.pos.z, e.pos.y + 0.6, 1.2);
      if (f !== null) e.pos.y = f;
    }
    if (d > 3.5) this.drop();
    this.at.set(P.eye.x + P.dir.x * 0.5, P.eye.y + P.dir.y * 0.5, P.eye.z + P.dir.z * 0.5);
    void dt;
  }
  dispose() {
    this.G.hud.gauge('noise', null);
  }
}

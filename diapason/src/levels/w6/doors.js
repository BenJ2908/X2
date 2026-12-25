// The doors down here. Foam ones give way if you walk into them and come back by themselves; one of them squeaks when it does,
// unless it is held. After a certain moment they are all shut, and then they want a note.
import { Hinged, cellDoor, wedgeDoor } from '../../gfx/decks/works.js';
import { Mover } from '../../world/mover.js';
import { addUse } from '../../world/script.js';
import { CELLS } from './map.js';

const NEAR = 1.05; // metres from the middle at which a person counts as leaning on it
const H = 2.3;

export class FoamDoor {
  /** o: { id, x, z, ry, w, squeak } */
  constructor(L, o) {
    this.L = L;
    this.G = L.G;
    this.o = o;
    this.w = o.w - 0.05;
    this.leaf = new Hinged(L, { at: [o.x, 0.015, o.z], ry: o.ry, w: this.w, h: H, t: 0.26, angle: 1.62, surf: 'cloth', build: (b) => wedgeDoor(b, { w: this.w, h: H }) }); // prettier-ignore
    this.pos = { x: o.x, y: 1.2, z: o.z };
    this.locked = false;
    this.shutAt = 0;
    this.t = this.look = 0;
    if (o.squeak)
      this.use = addUse(L, { pos: [o.x, 1.15, o.z], label: 'Ease it open', hold: 1.5, reach: 1.9, cone: 0.6, thru: true, when: () => !this.locked && this.leaf.open < 0.1, onHold: (k) => this._ease(k), fn: () => this.swing(this._side(this.G.player.pos), true) }); // prettier-ignore
    L.doors.set(o.id, this);
    L.add(this);
  }
  /** +1 or -1: which side of it p is on. */
  _side(p) {
    return (p.x - this.o.x) * Math.sin(this.o.ry) + (p.z - this.o.z) * Math.cos(this.o.ry) > 0 ? 1 : -1;
  }
  _ease(k) {
    this.leaf.o.angle = -1.62 * this._side(this.G.player.pos);
    this.leaf.set(Math.max(this.leaf.open, k * 0.5));
    this.easing = 0.2;
  }
  /** Open away from whoever is on `side`. */
  swing(side, soft = false) {
    if (this.leaf.open < 0.05) this.leaf.o.angle = -1.62 * side;
    this.shutAt = this.t + (soft ? 7 : 2.6);
    if (this.leaf.open > 0.9) return;
    const loud = this.o.squeak && !soft;
    this.G.audio?.at?.(loud ? 'door_squeak' : 'door_foam', this.pos, { range: loud ? 50 : 20 });
    if (loud) this.L.mind?.noise(this.pos, 17, this.G.player, 'thud');
    void this.leaf.to(1, soft ? 0.9 : 0.55);
  }
  shut() {
    if (this.leaf.open < 0.05) return;
    this.G.audio?.at?.('door_foam', this.pos, { range: 20 });
    void this.leaf.to(0, 1.1);
  }
  set(v) {
    this.leaf.set(v);
    this.shutAt = v ? 1e9 : 0;
  }
  update(dt) {
    this.t += dt;
    this.easing = Math.max(0, (this.easing || 0) - dt);
    if ((this.look -= dt) > 0) return;
    this.look = 0.12;
    if (this.locked) return;
    const who = this._leaning();
    if (who && !this.easing) this.swing(this._side(who.pos));
    else if (!who && !this.easing && this.leaf.open > 0.05 && this.t > this.shutAt) this.shut();
  }
  _leaning() {
    const P = this.G.player;
    // a person easing it open stands a little further off than one walking through it
    if (this._at(P.pos) && (P.speed > 0.5 || this.leaf.open > 0.05)) return P;
    for (const a of this.L.actors) if (!a.down && !a.dead && this._at(a.pos)) return a;
    return null;
  }
  _at(p) {
    return Math.abs(p.y) < 2 && Math.hypot(p.x - this.o.x, p.z - this.o.z) < NEAR;
  }
}

/** The door of a little cell, standing proud of the foam. It opens into the corridor. open: 0..1 to begin with */
export function cellLeaf(L, key, open = 0) {
  const c = CELLS[key];
  return new Hinged(L, { at: [c.at, 0.035, 14.27], ry: Math.PI, w: 1.11, h: 2.14, t: 0.14, angle: 1.75, open, build: (b) => cellDoor(b, { w: 1.11, h: 2.14 }) }); // prettier-ignore
}

/** Hers. It runs on a rail inside the wall, because a leaf that swings is a leaf that touches something. */
export class Rolling {
  constructor(L, { x, z, w, h }) {
    this.x = x;
    this.way = w + 0.1;
    this.m = new Mover(L, { at: [x, 0.015, z], ry: 0, build: (b) => cellDoor(b, { w, h }), cols: [{ c: [0, h / 2, 0], h: [w / 2, h / 2, 0.12], surf: 'cloth' }] }); // prettier-ignore
    L.light(this.m.u, x, 1.4, z + 0.7);
    this.open = 0;
  }
  set(v) {
    this.open = v;
    this.m.pos.x = this.x + this.way * v;
    this.m._place();
  }
  to(v, sec = 1.4) {
    this.open = v;
    return this.m.moveTo([this.x + this.way * v, this.m.pos.y, this.m.pos.z], sec);
  }
}

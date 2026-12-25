// The best seat on the station. What the moon looks like, if somebody gives you a telescope and tells you not to look through it.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { HIT } from '../../world/physics.js';
import { DECK } from './map.js';
import { Town } from './town.js';

const NEAR = 0.045; // radians from the middle of the glass that still count as looking at it, and more of them when the glass is set wide
const TOWARD = 0.3; // radians: lifting a gun as near to the moon as this is meant for the moon
const FAR = 260;

export class Scope {
  constructor(S, L, W) {
    Object.assign(this, { S, L, W, G: L.G, k: 0, held: 0, open: false, hidden: false, peek: 0, other: 9, lift: 0 });
    const bd = L.backdrop;
    const back = new THREE.Matrix3().copy(bd.toSky).transpose();
    this.dir = bd.tacet.u.uC.value.clone().applyMatrix3(back).normalize();
    this.town = new Town(L, this.dir);
    L.add(this);
  }
  /** Somebody is looking at the moon through the glass, right now. */
  get on() {
    const { player, weapons } = this.G;
    if (!weapons.scoped || this.hidden) return false;
    return player.dir.angleTo(this.dir) < Math.max(NEAR, (weapons.zoomFov * Math.PI * 0.2) / 180);
  }
  update(dt) {
    if (this.open) this._ready(dt);
    const on = this.on;
    this.held = on ? this.held + dt : Math.max(0, this.held - dt * 3);
    // the lamps come up out of the dark only for somebody who has stopped to look, and slowly, the way eyes do it
    if (this.open && this.held > 1.4) this.k = Math.min(1, this.k + dt / 6);
    else if (!on) this.k = this.G.weapons.scoped ? Math.max(0, this.k - dt / 3) : 0;
    const k = clamp(this.k);
    this.L.backdrop.setScope(k * k * 0.14);
    this.town.set(k);
  }
  /** Somebody wants to know. Whatever they are holding when they lift it to the moon, it is the telescope that comes up. */
  _ready(dt) {
    const { player: P, weapons, input } = this.G;
    if ((this.peek -= dt) < 0) {
      this.peek = 0.25;
      // on the stairs it comes and goes between the irons: only what has been so for a second counts
      this.other = (P.pos.y < DECK - 1 && this._behind(P.eye)) === this.hidden ? 0 : this.other + 1;
      if (this.other > 4) [this.hidden, this.other] = [!this.hidden, 0];
    }
    const other = weapons.cur !== 'reed' && !weapons.next && weapons.has('reed');
    this.lift = other && !this.hidden && input.down('aim') && P.dir.angleTo(this.dir) < TOWARD ? this.lift + dt : 0;
    if (this.lift > 0.12) weapons.select('reed');
  }
  /** The hull is round, and there are things on it. Behind a railing does not count: it has to be hidden from a whole face. */
  _behind({ x, y, z }) {
    const d = this.dir;
    return [0, -0.4, 0.4].every((k) => this.L.phys.ray(x - d.z * k, y, z + d.x * k, d.x, d.y, d.z, FAR, HIT.SIGHT));
  }
  /** The picture, line by line (T.mast_scope_on): what she is told about has to have happened. Returns how long to wait first. */
  cue(i) {
    const { tram, walk } = this.town;
    if (i === 2) tram.want = 1; // on its way before anybody mentions it
    if (i === 5) tram.want = 0;
    if (i === 6) tram.want = 1;
    if (i === 9) {
      this.town.pane = 0;
      return 0.9;
    }
    walk.on ||= i === 5;
    return 0;
  }
}

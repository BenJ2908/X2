// The best seat on the station. What the moon looks like, if somebody gives you a telescope and tells you not to look through it.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { Town } from './town.js';

const NEAR = 0.045; // radians from the middle of the glass that still count as looking at it

export class Scope {
  constructor(S, L, W) {
    Object.assign(this, { S, L, W, G: L.G, k: 0, held: 0, open: false });
    const bd = L.backdrop;
    const back = new THREE.Matrix3().copy(bd.toSky).transpose();
    this.dir = bd.tacet.u.uC.value.clone().applyMatrix3(back).normalize();
    this.town = new Town(L, this.dir);
    L.add(this);
  }
  /** Somebody is looking at the moon through the glass, right now. */
  get on() {
    const P = this.G.player;
    return !!this.G.weapons.scoped && P.dir.angleTo(this.dir) < NEAR;
  }
  update(dt) {
    const on = this.on;
    this.held = on ? this.held + dt : 0;
    // the lamps come up out of the dark only for somebody who has stopped to look, and slowly, the way eyes do it
    if (this.open && this.held > 1.4) this.k = Math.min(1, this.k + dt / 6);
    else if (!on) this.k = this.G.weapons.scoped ? Math.max(0, this.k - dt / 3) : 0;
    const k = clamp(this.k);
    this.L.backdrop.setScope(k * k * 0.55);
    this.town.set(k);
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

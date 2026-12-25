// The best seat on the station. What the moon looks like, if somebody gives you a telescope and tells you not to look through it.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';

const NEAR = 0.05; // radians from the middle of the glass that still count as looking at it

export class Scope {
  constructor(S, L, W) {
    Object.assign(this, { S, L, W, G: L.G, k: 0, held: 0, open: false });
    const bd = L.backdrop;
    const back = new THREE.Matrix3().copy(bd.toSky).transpose();
    this.dir = bd.tacet.u.uC.value.clone().applyMatrix3(back).normalize();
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
    // the lamps come up out of the dark only for somebody who has stopped to look
    const want = this.open && this.held > 1.4 ? 1 : 0;
    if (want) this.k = Math.min(1, this.k + dt / 5);
    else if (!on) this.k = Math.max(0, this.k - dt / 1.5);
    this.L.backdrop.setScope(clamp(this.k) ** 2);
  }
}

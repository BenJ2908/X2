// Somebody who can work the gun without the player: the test pilot, and Bao when he is asked to finish it. Good, not perfect:
// the aim wanders, it takes a moment to change its mind, and it forgets about the barrels until they are pink.
import * as THREE from 'three';
import { angleDelta, clamp, noise1 } from '../../core/util.js';

const v = new THREE.Vector3();

export class Gunner {
  constructor(T, skill = 0.8) {
    this.T = T;
    this.skill = clamp(skill, 0, 1);
    this.t = 0;
    this.hold = 0;
    this.foe = null;
    this.out = { yaw: 0, pitch: 0.15, fire: false, vent: false, free: false, off: 9 };
  }
  _choose() {
    const T = this.T;
    let best = null;
    let bs = -1e9;
    for (const f of T.foes) {
      if (!f.alive || f.minor || (!f.mark && !f.big)) continue;
      T.lead(f, v);
      const turn = Math.abs(angleDelta(T.aim.yaw, Math.atan2(-v.x, -v.z)));
      let s = f.threat * 900 - f.pos.length() * 0.55 - turn * 260 + (f === this.foe ? 180 : 0);
      if (f.big) s = f.now ? 900 : -600;
      if (s > bs) {
        bs = s;
        best = f;
      }
    }
    return best;
  }
  think(dt) {
    const T = this.T;
    const o = this.out;
    this.t += dt;
    if ((this.hold -= dt) <= 0 || !this.foe?.alive) {
      const f = this._choose();
      // a moment to notice
      this.hold = f === this.foe ? 0.3 : 0.18 + (1 - this.skill) * 0.7;
      this.foe = f;
    }
    o.vent = o.free = o.fire = false;
    o.free = !!T.mount.jam;
    const f = this.foe;
    if (!f) {
      o.pitch = 0.2 + 0.06 * Math.sin(this.t * 0.5);
      o.yaw = 0.5 * Math.sin(this.t * 0.31);
      o.vent = T.heat > 0.35;
      return o;
    }
    const at = T.lead(f, v);
    const miss = (1 - this.skill) * 0.055;
    o.yaw = Math.atan2(-v.x, -v.z) + noise1(this.t * 1.3, 5) * miss;
    o.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)) + noise1(this.t * 1.1, 9) * miss * 0.8;
    o.off = Math.hypot(angleDelta(T.aim.yaw, o.yaw) * Math.cos(o.pitch), T.aim.pitch - o.pitch);
    const wide = Math.atan(((f.seedR || (f.big ? 30 : f.r)) * 0.9) / Math.max(60, at)) + T.slack * 0.6;
    const cool = T.heat < (this.rest ? 0.3 : 0.86);
    this.rest = !cool;
    o.vent = T.heat > 0.8;
    // the lids: be early by as long as the shot takes
    const ready = !f.big || (f.now && f.clock > -at / T.speed - 0.05 && f.clock < f.open - at / T.speed);
    o.fire = cool && ready && o.off < wide && at < (f.big ? 1500 : f.r > 12 ? 1100 : 820);
    return o;
  }
}

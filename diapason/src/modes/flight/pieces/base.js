// What every stretch of a course can do. A piece is built with its leg, entered when the boat reaches it (that is a
// checkpoint), and left when the boat passes its end, but only once it says it is done.
import * as THREE from 'three';
import { HOOP_R } from '../models.js';

const D = new THREE.Vector3();
const H = { yaw: 0, pitch: 0 };

export class Piece {
  /** What a course entry of this kind needs built: { len, path, w, couplers:[{at}], hammers:[at], intake }. */
  static plan() {
    return {};
  }
  constructor(F, p, leg) {
    this.F = F;
    this.p = p;
    this.leg = leg;
    this.hoops = null;
    this.t = 0;
  }
  furnish() {}
  /** first: false when we are back here after a mishap */
  enter() {}
  leave() {}
  update() {}
  dispose() {}
  /** May the boat go on past the end? If not, it is brought round again. */
  get done() {
    return true;
  }
  /** Where to begin, or begin again. */
  start(o) {
    this.leg.lane.at(this.p.z0, o.pos);
    this.leg.lane.heading(this.p.z0 - 30, H);
    o.yaw = H.yaw;
    o.pitch = H.pitch;
    o.speed = 150;
  }
  /** How far the eye has opened: 1 out in the daylight, more in the dark places. */
  get iris() {
    return 1;
  }
  /** Beyond this z the piece counts as missed if it is not done. */
  get missed() {
    return this.p.z1;
  }
  goal() {
    return null;
  }
  pilot() {}
  /** Hoops are the same everywhere. */
  rings() {
    if (!this.hoops) return;
    const { boat } = this.F;
    for (const h of this.hoops) {
      if (h.done || boat.pos.z > h.it.z) continue;
      h.done = true;
      if (h.it.z - boat.pos.z > 60) continue;
      D.set(boat.pos.x - h.it.x, boat.pos.y - h.it.y, 0);
      if (D.length() < HOOP_R * h.it.s) this.F.hoop(h);
      else this.F.hoopMissed(h);
    }
  }
}

// Help for thumbs. On touch and gamepad only, and only if the player wants it: the view drags a little as it passes over
// somebody, and a shot that would just miss them just does not. It never turns the view by itself.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';

const _d = new THREE.Vector3();
const _c = new THREE.Vector3();
const NEAR = 0.075; // radians from the crosshair at which help begins

export class Assist {
  constructor(G) {
    this.G = G;
    this.reset();
  }
  reset() {
    this.who = null;
    this.k = 0; // how close to them we are pointing, 0..1
    this.slow = 1;
    this.wait = 0;
  }
  get wanted() {
    const { settings, input } = this.G;
    return settings.assist && input.device !== 'mouse';
  }
  update(dt, armed, dir) {
    if (!this.wanted || !armed) {
      this.who = null;
      this.k = 0;
      this.slow = damp(this.slow, 1, 12, dt);
      return;
    }
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = 0.05;
      this._look(dir);
    }
    const zoom = this.G.engine.camera.fov / 78;
    this.slow = damp(this.slow, 1 - 0.48 * this.k * clamp(zoom + 0.3), 12, dt);
  }
  /** Who is nearest the crosshair, in sight and in the wrong team? */
  _look(dir) {
    const { G } = this;
    const P = G.player;
    const L = G.level;
    this.who = null;
    this.k = 0;
    if (!L) return;
    const cone = NEAR * clamp(G.engine.camera.fov / 70, 0.12, 1);
    for (const a of L.actors) {
      if (a.down || a.dead || a.ghost || !G.combat.hostile('player', a.team)) continue;
      const c = a.center(_c);
      _d.subVectors(c, P.eye);
      const d = _d.length();
      if (d > 60 || d < 0.5) continue;
      const off = Math.acos(clamp(_d.dot(dir) / d, -1, 1)) - Math.atan((a.radius || 0.35) / d);
      const k = 1 - clamp(off / cone);
      if (k <= this.k || !L.phys.sees(P.eye.x, P.eye.y, P.eye.z, c.x, c.y, c.z)) continue;
      this.k = k;
      this.who = a;
    }
  }
  /** Bend a shot toward them, by less than their own width. */
  bend(dir) {
    const a = this.who;
    if (!a || a.down || this.k <= 0) return dir;
    const P = this.G.player;
    const c = a.center(_c);
    _d.subVectors(c, P.eye).normalize();
    // keep the height the player chose, unless it is off them altogether
    const angle = Math.acos(clamp(_d.dot(dir), -1, 1));
    const most = 0.024 * this.k;
    return dir.lerp(_d, clamp(most / Math.max(angle, 1e-4)) * 0.7).normalize();
  }
}

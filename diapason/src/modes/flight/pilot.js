// Somebody who can fly it: the test pilot, and Achterberg, when you have had enough of a corner and hand it over. Good, not
// perfect: it looks ahead, turns no harder than a hand would, and shoots when it is nearly sure.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';

const D = new THREE.Vector3();
const X = new THREE.Vector3();
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

export class Pilot {
  constructor(F) {
    this.F = F;
    this.to = new THREE.Vector3();
    this.c = { x: 0, y: 0, fire: false, lock: false, boost: false, brake: false, side: 0, use: false };
    this.held = 0;
    this.lost = 0;
  }
  /** Fills this.c: how far to move the aim this step, and what to hold down. */
  think(dt) {
    const { F, c } = this;
    const { boat, shots } = F;
    c.fire = c.lock = c.boost = c.brake = c.use = false;
    c.side = 0;
    const ahead = clamp(boat.speed * 1.15, 90, 300);
    F.ahead(ahead, this.to);
    this.aimed = false;
    // whatever this part of the course asks for comes first
    F.piece?.pilot?.(this, dt);
    // then anything in front that can be shot without leaving the road
    if (!this.aimed && !F.quiet) {
      const t = shots.best;
      if (t && t.vel && t.pos.distanceTo(boat.pos) < 520 && this._clear(shots.leadPos)) this.shootAt(t, shots.leadPos);
    }
    this._avoid();
    D.subVectors(this.to, boat.pos);
    const d = D.length() || 1;
    const yaw = Math.atan2(-D.x, -D.z);
    const pitch = Math.asin(clamp(D.y / d, -1, 1));
    const max = 3.4 * dt;
    const k = 1 - Math.exp(-9 * dt);
    c.x = clamp(wrap(yaw - boat.aimYaw) * k, -max, max);
    c.y = clamp((pitch - boat.aimPitch) * k, -max, max);
    return c;
  }
  /** Aim at something that moves, fire when it is nearly on, and throw a clapper at what is big. */
  shootAt(t, point, o = {}) {
    const { F, c } = this;
    const { boat, shots } = F;
    this.to.copy(point);
    this.aimed = true;
    D.subVectors(point, boat.pos);
    const d = D.length();
    const off = Math.acos(clamp(D.dot(boat.aim) / d, -1, 1));
    if (off < 0.03 + (t.r / d) * 0.9 && d < (o.range || 700)) c.fire = true;
    if (!o.nolock && !t.nolock && shots.rack > 0 && d < 900 && (t.hp > 4 || o.lock)) {
      this.held = shots.lockK >= 1 ? this.held + 1 : 0;
      c.lock = this.held < 4;
    }
  }
  /** Is there a way straight to it, near enough to the lane to come back from? */
  _clear(p) {
    const { boat, solids, leg } = this.F;
    X.subVectors(p, boat.pos);
    const d = X.length();
    X.divideScalar(d);
    if (X.z > -0.35) return false;
    const w = leg.lane.width(boat.pos.z) * 1.5;
    leg.lane.at(boat.pos.z, D);
    if (Math.hypot(boat.pos.x - D.x, boat.pos.y - D.y) > w) return false;
    return solids.free(boat.pos, X, Math.min(d, 260), 7) >= Math.min(d, 260) * 0.95;
  }
  /** Feel for the way through: if the way we want is blocked, try round it, nearest first. */
  _avoid() {
    const { boat, solids } = this.F;
    if (this.blind) return;
    const look = clamp(boat.speed * 1.0, 70, 240);
    D.subVectors(this.to, boat.pos);
    const want = Math.min(D.length(), look);
    D.normalize();
    if (solids.free(boat.pos, D, want, 6) >= want * 0.98) return;
    let best = -1;
    let pick = null;
    for (let i = 0; i < TRY.length; i++) {
      const [a, b] = TRY[i];
      X.copy(D).addScaledVector(boat.right, a).addScaledVector(boat.up, b).normalize();
      const f = solids.free(boat.pos, X, look, 6) - Math.hypot(a, b) * 22;
      if (f > best) {
        best = f;
        pick = TRY[i];
      }
      if (f > look * 0.9) break;
    }
    if (pick) {
      X.copy(D).addScaledVector(boat.right, pick[0]).addScaledVector(boat.up, pick[1]).normalize();
      this.to.copy(boat.pos).addScaledVector(X, look);
    }
    if (best < look * 0.45) this.c.brake = true;
  }
  /** Through the same inputs a person uses. */
  hands(dt, I) {
    const c = this.think(dt);
    I.addLook(-c.x / (I.sens || 1), (-c.y / (I.sens || 1)) * (I.invert ? -1 : 1));
    I.press('fire', c.fire, 'bot');
    I.press('aim', c.lock, 'bot');
    I.press('sprint', c.boost, 'bot');
    I.press('crouch', c.brake, 'bot');
    I.press('use', c.use, 'bot');
    I.vmove.x = c.side;
  }
  let_go(I) {
    for (const a of ['fire', 'aim', 'sprint', 'crouch', 'use']) I.press(a, false, 'bot');
  }
  /** Achterberg's hands: straight to the controls. */
  drive(dt, ctl) {
    const c = this.think(dt);
    this.F.boat.steer(c.x, c.y);
    ctl.fire = c.fire;
    ctl.lock = c.lock;
    ctl.boost = +c.boost;
    ctl.brake = +c.brake;
    ctl.use = c.use;
    ctl.side = c.side;
  }
}
const TRY = [];
for (const r of [0.16, 0.34, 0.6, 1]) for (let i = 0; i < 8; i++) TRY.push([Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r]);
void damp;

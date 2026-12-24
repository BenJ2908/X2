// What every hands-on mode needs: the view taken from the player's head and handed back, and one pointer that works the
// same with a mouse, a finger, a stick or the arrow keys.
import * as THREE from 'three';
import { clamp, smooth } from '../core/util.js';

/** const [done, finish] = promise(); return { done, … } and call finish(result) once. */
export function promise() {
  let ok;
  const p = new Promise((r) => (ok = r));
  return [p, ok];
}

/**
 * The camera, while a mode has it. A mode with player:false owns G.engine.camera; nothing else moves it.
 *   const view = new View(G);
 *   view.to([x,y,z], [lookX,lookY,lookZ], 50, 1.2)      glide there (seconds); resolves on arrival
 *   view.back(0.8)                                       glide back to the player's own eyes; await it before finishing
 *   view.update(dt)                                      every frame, from the mode's update
 * view.sway (0..1) adds a breath of movement; view.nudge.set(x, y) leans the look a little (radians), eased.
 */
export class View {
  constructor(G) {
    const cam = G.engine.camera;
    this.G = G;
    this.a = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov };
    this.b = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov };
    this.now = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov };
    this.t = 1;
    this.sec = 1;
    this.sway = 0.5;
    this.time = 0;
    this.nudge = new THREE.Vector2();
    this.lean = new THREE.Vector2();
    this._m = new THREE.Matrix4();
    this._e = new THREE.Euler(0, 0, 0, 'YXZ');
    this._q = new THREE.Quaternion();
    this._v = new THREE.Vector3();
  }
  to(pos, look, fov = 50, sec = 1) {
    const { a, b, now } = this;
    a.p.copy(now.p);
    a.q.copy(now.q);
    a.f = now.f;
    Array.isArray(pos) ? b.p.fromArray(pos) : b.p.copy(pos);
    if (look.isQuaternion) b.q.copy(look);
    else {
      const l = Array.isArray(look) ? this._v.fromArray(look) : look;
      b.q.setFromRotationMatrix(this._m.lookAt(b.p, l, this.G.engine.camera.up));
    }
    b.f = fov;
    this.t = 0;
    this.sec = Math.max(1e-3, sec);
    this.ok?.();
    return new Promise((ok) => (this.ok = ok));
  }
  back(sec = 0.8) {
    const P = this.G.player;
    this.home = true;
    this._e.set(P.pitch, P.yaw, 0);
    return this.to(P.eye, new THREE.Quaternion().setFromEuler(this._e), this.G.settings.fov || 78, sec);
  }
  update(dt) {
    const { a, b, now, G } = this;
    const cam = G.engine.camera;
    this.time += dt;
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.sec);
      const k = smooth(this.t);
      now.p.lerpVectors(a.p, b.p, k);
      now.q.slerpQuaternions(a.q, b.q, k);
      now.f = a.f + (b.f - a.f) * k;
    }
    this.lean.lerp(this.nudge, 1 - Math.exp(-7 * dt));
    const s = (this.home ? 0 : this.sway) * (G.settings.reduce ? 0 : 1);
    const x = this.lean.y + Math.sin(this.time * 0.83) * 0.0028 * s;
    const y = -this.lean.x + Math.sin(this.time * 0.57 + 1) * 0.0034 * s;
    cam.position.copy(now.p);
    cam.quaternion.copy(now.q).multiply(this._q.setFromEuler(this._e.set(x, y, 0)));
    G.engine.setFov(now.f);
    if (this.t >= 1 && this.ok) {
      const ok = this.ok;
      this.ok = null;
      ok();
    }
  }
}

const STEER = 620; // CSS pixels a second at full stick
const v = new THREE.Vector3();

/**
 * One pointer for every device. Give it the things that can be touched and ask what is under it:
 *   const cur = new Cursor(G);
 *   cur.targets = [{ id:'valve3', at:[x,y,z] | Vector3, r:0.06 (metres), px:30 (at least this many pixels), off:false }, …]
 *   cur.update(dt)       after the view has moved
 *   cur.over             the target under it, or null            cur.hit   the target pressed this frame, or null
 *   cur.down             held                                     cur.held  the target it was pressed on, until let go
 *   cur.dx, cur.dy       movement this frame in CSS pixels        cur.on(plane, out)  where it meets a THREE.Plane
 * Mouse and finger point. The stick steers and is drawn toward targets. Arrow keys and the pad's cross jump from target
 * to target; Use, Enter or the bottom button press. The mode must be lock:false. dispose() when done.
 */
export class Cursor {
  constructor(G, o = {}) {
    this.G = G;
    this.targets = [];
    this.over = this.hit = this.held = null;
    this.down = false;
    this.x = innerWidth / 2;
    this.y = innerHeight / 2;
    this.dx = this.dy = 0;
    this.last = { x: G.input.pointer.x, y: G.input.pointer.y };
    this.ray = new THREE.Ray();
    this.el = document.createElement('i');
    this.el.className = 'cursor';
    this.el.setAttribute('aria-hidden', 'true');
    this.el.style.cssText =
      'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid #f3ead6;border-radius:50%;' +
      'box-shadow:0 0 0 2px #17130f,inset 0 0 0 2px #17130f;pointer-events:none;z-index:40;visibility:hidden';
    document.body.append(this.el);
    G.touch?.layout?.('point');
    this.look = o.cursor || 'pointer';
  }
  /** Where a world point falls on the screen, in CSS pixels, with how many pixels a metre covers there. */
  project(at, out = {}) {
    const cam = this.G.engine.camera;
    Array.isArray(at) ? v.fromArray(at) : v.copy(at);
    const d = v.distanceTo(cam.position);
    v.project(cam);
    out.x = (v.x * 0.5 + 0.5) * innerWidth;
    out.y = (0.5 - v.y * 0.5) * innerHeight;
    out.px = innerHeight / (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.max(0.01, d));
    out.behind = v.z > 1;
    return out;
  }
  _nearest(x, y, slack = 0) {
    let best = null;
    let bs = 1e9;
    for (const t of this.targets) {
      if (t.off) continue;
      const s = this.project(t.at, (t.s ||= {}));
      if (s.behind) continue;
      const r = Math.max(t.px || 26, (t.r || 0) * s.px) + slack;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < r && d / r < bs) {
        bs = d / r;
        best = t;
      }
    }
    return best;
  }
  /** Hop to the next target in a direction. */
  _hop(dx, dy) {
    let best = null;
    let bs = 1e9;
    for (const t of this.targets) {
      if (t.off || t === this.over) continue;
      const s = this.project(t.at, (t.s ||= {}));
      const ax = s.x - this.x;
      const ay = s.y - this.y;
      const along = ax * dx + ay * dy;
      if (s.behind || along < 6) continue;
      const score = along + Math.abs(ax * dy - ay * dx) * 2.2;
      if (score < bs) {
        bs = score;
        best = s;
      }
    }
    if (!best) return;
    this.x = best.x;
    this.y = best.y;
    this.G.audio?.play?.('tick', { vol: 0.4 });
  }
  update(dt) {
    const { G } = this;
    const I = G.input;
    const p = I.pointer;
    const x0 = this.x;
    const y0 = this.y;
    if (p.x !== this.last.x || p.y !== this.last.y) {
      this.last.x = this.x = p.x;
      this.last.y = this.y = p.y;
      this.steered = false;
    }
    const pad = I.device === 'pad';
    const m = I.move;
    if (pad && Math.hypot(m.x, m.y) > 0.01) {
      const slow = this.over && !this.down ? 0.45 : 1; // sticks a little to whatever it is on
      this.x = clamp(this.x + m.x * Math.hypot(m.x, m.y) * STEER * slow * dt, 0, innerWidth);
      this.y = clamp(this.y - m.y * Math.hypot(m.x, m.y) * STEER * slow * dt, 0, innerHeight);
      this.steered = true;
    }
    // on a pad the cross is 'up', 'lamp', 'prev' and 'next' (see PAD in core/input.js)
    const kx = (I.hit(pad ? 'next' : 'sr') ? 1 : 0) - (I.hit(pad ? 'prev' : 'sl') ? 1 : 0);
    const ky = (I.hit(pad ? 'lamp' : 'back') ? 1 : 0) - (I.hit(pad ? 'up' : 'fwd') ? 1 : 0);
    if ((kx || ky) && !this.down) {
      this._hop(kx, ky);
      this.steered = true;
    }
    this.dx = this.x - x0;
    this.dy = this.y - y0;
    const was = this.down;
    this.down = I.down('fire') || I.down('use') || I.down('skip') || (pad && I.down('jump'));
    this.over = this._nearest(this.x, this.y, I.device === 'touch' ? 14 : 0);
    this.hit = null;
    if (this.down && !was) {
      this.hit = this.held = this.over;
      this.pressed = true;
    } else {
      this.pressed = false;
      if (!this.down) this.held = null;
    }
    this.released = was && !this.down;
    const show = this.steered && I.device !== 'touch';
    this.el.style.visibility = show ? 'visible' : 'hidden';
    if (show) this.el.style.transform = `translate(${this.x}px,${this.y}px) scale(${this.over ? 1.35 : 1})`;
    G.engine.canvas.style.cursor = show ? 'none' : this.over ? this.look : 'default';
  }
  /** Where the pointer's line of sight meets a plane, or null. */
  on(plane, out = new THREE.Vector3()) {
    const cam = this.G.engine.camera;
    v.set((this.x / innerWidth) * 2 - 1, 1 - (this.y / innerHeight) * 2, 0.5).unproject(cam);
    this.ray.origin.copy(cam.position);
    this.ray.direction.copy(v).sub(cam.position).normalize();
    return this.ray.intersectPlane(plane, out);
  }
  /** For auto(): put the pointer on a target (or a world point) and hold or let go, the way a hand would. */
  bot(target, press) {
    const s = this.project(target.at || target);
    const p = this.G.input.pointer;
    p.x = s.x;
    p.y = s.y;
    this.G.input.press('fire', !!press, 'bot');
  }
  dispose() {
    this.el.remove();
    this.G.engine.canvas.style.cursor = '';
    this.G.input.press('fire', false, 'bot');
    this.G.touch?.layout?.('walk');
  }
}

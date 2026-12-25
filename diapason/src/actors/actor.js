// Anything that stands on the floor and moves by itself: crew, enemies, machines.
// Subclasses set `this.body` (something with a `root` Object3D and update(dt, actor)) and override think().
import * as THREE from 'three';
import { clamp, damp, dampAngle, angleDelta } from '../core/util.js';
import { rayCapsule } from './combat.js';

let uid = 0;

export class Actor {
  /** o: { x, y, z, yaw, team, name, hp, radius, height, walk, run, group } */
  constructor(G, o = {}) {
    this.G = G;
    this.L = G.level;
    this.id = ++uid;
    this.name = o.name || '';
    this.team = o.team || 'crew';
    this.group = o.group || null;
    this.pos = new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0);
    this.vel = new THREE.Vector3();
    this.home = this.pos.clone();
    this.yaw = this.wantYaw = o.yaw || 0; // yaw 0 looks toward -z, same as the camera
    this.radius = o.radius ?? 0.34;
    this.height = o.height ?? 1.78;
    this.maxHp = this.hp = o.hp ?? 100;
    this.walk = o.walk ?? 1.6;
    this.run = o.run ?? 4.2;
    this.turn = o.turn ?? 9;
    this.accel = o.accel ?? 9;
    this.down = false; // out of the fight
    this.dead = false; // ready to be removed
    this.ghost = false; // cannot be shot
    this.path = null;
    this.pathI = 0;
    this.speed = 0;
    this.pace = 'walk';
    this.look = null; // point the head should follow
    this.body = null;
    this.fly = !!o.fly;
    this.solid = o.solid ?? true;
    this._res = {};
    this._stuck = 0;
    this._upT = 0;
  }

  center(out = new THREE.Vector3()) {
    return out.set(this.pos.x, this.pos.y + this.height * 0.55, this.pos.z);
  }
  /** Where its eyes are. */
  get eye() {
    const e = this._eye || (this._eye = new THREE.Vector3());
    return e.set(this.pos.x, this.pos.y + this.height * 0.92, this.pos.z);
  }
  distTo(p) {
    return Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
  }

  // ---- moving ----------------------------------------------------------------------------
  /** Walk to a point through the nav grid. o: { run, near (stop this close), direct, cost } Returns false if there is no way. */
  goTo(p, o = {}) {
    this.pace = o.run ? 'run' : o.pace || 'walk';
    this.near = o.near ?? 0.35;
    this.goal = { x: p.x, y: p.y ?? this.pos.y, z: p.z };
    if (o.direct || !this.L.nav) {
      this.path = [this.goal];
      this.pathI = 0;
      return true;
    }
    const path = this.L.nav.path(this.pos, this.goal, { cost: o.cost });
    if (!path) {
      this.path = null;
      return false;
    }
    if (path.length > 1) path.shift();
    this.path = path;
    this.pathI = 0;
    this._stuck = 0;
    return true;
  }
  stop() {
    this.path = null;
    this.goal = null;
  }
  get moving() {
    return !!this.path;
  }
  /** Turn to face a point (or a yaw in radians). */
  face(p) {
    this.wantYaw = typeof p === 'number' ? p : Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z));
  }
  facing(p, tol = 0.35) {
    return Math.abs(angleDelta(this.yaw, Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z)))) < tol;
  }

  /** Override: decide what to do. */
  think() {}

  update(dt) {
    if (this.down) {
      this.downT = (this.downT || 0) + dt;
      this._fall(dt);
    } else {
      this.think(dt);
      this._steer(dt);
    }
    if (this.body) {
      this.body.root.position.copy(this.pos);
      this.body.root.rotation.y = this.yaw;
      this.body.update(dt, this);
      this.shine();
    }
  }
  /** Light the body from the baked probes. */
  shine() {
    if (this.body?.u) this.L.light(this.body.u, this.pos.x, this.pos.y + this.height * 0.6, this.pos.z);
  }

  _steer(dt) {
    let wx = 0;
    let wz = 0;
    const top = (this.pace === 'run' ? this.run : this.walk) * (this.slow ?? 1);
    if (this.path) {
      const last = this.pathI >= this.path.length - 1;
      const p = this.path[this.pathI];
      const dx = p.x - this.pos.x;
      const dz = p.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < (last ? this.near : 0.4)) {
        if (last) {
          this.path = null;
          this.onArrive?.();
        } else this.pathI++;
      } else {
        const v = last ? Math.min(top, 0.6 + d * 3.2) : top;
        wx = (dx / d) * v;
        wz = (dz / d) * v;
        if (!this.strafe) this.wantYaw = Math.atan2(-dx, -dz);
        this._stuck = this.speed < 0.25 ? this._stuck + dt : Math.max(0, this._stuck - dt * 2);
        if (this._stuck > 1.2 && this.goal) {
          this._stuck = 0;
          const run = this.pace === 'run';
          if (!this.goTo(this.goal, { run, near: this.near })) this.path = null;
        }
      }
    }
    // keep out of each other's way
    if (this.solid) {
      for (const a of this.L.actors) {
        if (a === this || a.down || !a.solid) continue;
        const dx = this.pos.x - a.pos.x;
        const dz = this.pos.z - a.pos.z;
        const r = this.radius + a.radius + 0.18;
        const d2 = dx * dx + dz * dz;
        if (d2 > r * r || Math.abs(this.pos.y - a.pos.y) > 1.4) continue;
        const d = Math.sqrt(d2) || 0.01;
        const k = ((r - d) / r) * 5;
        wx += (dx / d) * k;
        wz += (dz / d) * k;
      }
      const P = this.G.player;
      if (P?.active) {
        const dx = this.pos.x - P.pos.x;
        const dz = this.pos.z - P.pos.z;
        const r = this.radius + P.radius + 0.1;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r && Math.abs(this.pos.y - P.pos.y) < 1.4) {
          const d = Math.sqrt(d2) || 0.01;
          wx += (dx / d) * (r - d) * 9;
          wz += (dz / d) * (r - d) * 9;
        }
      }
    }
    this.vel.x = damp(this.vel.x, wx, this.accel, dt);
    this.vel.z = damp(this.vel.z, wz, this.accel, dt);
    this.yaw = dampAngle(this.yaw, this.wantYaw, this.turn, dt);
    this._advance(dt);
  }

  /** Move by velocity, slide along walls, stay on the floor. */
  _advance(dt) {
    const L = this.L;
    const ox = this.pos.x;
    const oz = this.pos.z;
    if (this.fly) {
      this.pos.addScaledVector(this.vel, dt);
      this.speed = Math.hypot(this.vel.x, this.vel.z);
      return;
    }
    const v = Math.hypot(this.vel.x, this.vel.z);
    const ride = this._res.on?.vel && this._res.on.on ? this._res.on.vel : null;
    if (ride) {
      this.pos.x += ride[0] * dt;
      this.pos.y += ride[1] * dt;
      this.pos.z += ride[2] * dt;
      L.phys.resolve(this.pos, this.radius, this.height, this._res);
    }
    if (v > 0.02) {
      const n = Math.max(1, Math.ceil((v * dt) / 0.2));
      for (let i = 0; i < n; i++) {
        this.pos.x += (this.vel.x * dt) / n;
        this.pos.z += (this.vel.z * dt) / n;
        L.phys.resolve(this.pos, this.radius, this.height, this._res);
      }
    }
    if (v > 0.02 || !this.grounded) {
      const f = this._kerb(L.phys.floor(this.pos.x, this.pos.z, this.pos.y + 0.55, 30), dt);
      if (f === null) this.grounded = true;
      else if (this.pos.y > f + 0.5) {
        this.vel.y -= 14.5 * dt;
        this.pos.y = Math.max(f, this.pos.y + this.vel.y * dt);
        this.grounded = false;
      } else {
        this.pos.y = damp(this.pos.y, f, 22, dt);
        this.vel.y = 0;
        this.grounded = Math.abs(this.pos.y - f) < 0.01;
      }
    }
    this.speed = Math.hypot(this.pos.x - ox, this.pos.z - oz) / Math.max(dt, 1e-4);
  }
  /** The nav grid walks up anything lower than a knee, so when that is what is in the way, put a foot on it. */
  _kerb(f, dt) {
    const r = this._res;
    if (r.wall && this.path) {
      const k = this.radius + 0.1;
      const g = this.L.phys.floor(this.pos.x - r.wx * k, this.pos.z - r.wz * k, this.pos.y + 0.46, 0.46);
      if (g !== null) {
        this._up = g;
        this._upT = 0.25;
      }
    }
    this._upT -= dt;
    return this._upT > 0 && f !== null ? Math.max(f, this._up) : f;
  }
  _fall(dt) {
    this.vel.x = damp(this.vel.x, 0, 3.4, dt);
    this.vel.z = damp(this.vel.z, 0, 3.4, dt);
    this.grounded = false;
    this._advance(dt);
  }

  // ---- being shot ------------------------------------------------------------------------------
  /** Ray test. Bodies with better shapes provide body.rayHit(actor, o, d, max). */
  rayHit(o, d, max) {
    if (this.body?.rayHit) return this.body.rayHit(this, o, d, max);
    const h = rayCapsule(this.pos, this.radius, this.height, o, d, max);
    if (h) h.part = h.y > this.pos.y + this.height * 0.82 ? 'head' : 'body';
    return h;
  }
  /** hit: { dmg, dir, from, at, kind, by, team, push, part } Returns damage done. */
  hurt(hit) {
    if (this.down || this.dead || this.immortal) return 0;
    let d = hit.dmg;
    if (hit.part === 'head') d *= hit.crit || this.headMul || 2;
    d = this.armor ? this.armor(d, hit) : d;
    if (d <= 0) return 0;
    this.hp -= d;
    if (hit.push && hit.dir) {
      this.vel.x += hit.dir.x * hit.push;
      this.vel.z += hit.dir.z * hit.push;
    }
    this.body?.flinch?.(hit, d);
    this.onHurt?.(hit, d);
    if (this.hp <= 0) this.fall(hit);
    return d;
  }
  /** Knocked out. */
  fall(hit) {
    if (this.down) return;
    this.down = true;
    this.hp = 0;
    this.path = null;
    this.downT = 0;
    this.body?.fall?.(hit, this);
    this.onDown?.(hit);
    if (hit?.by === this.G.player && this.team !== 'crew') this.G.save.data.stats.kills++;
    this.G.events.emit('down', { actor: this, hit });
  }
  /** Leave the world. */
  remove() {
    this.dead = true;
    this.L.dropActor(this);
  }
  dispose() {
    this.body?.dispose?.();
  }
}

/** Is `b` inside a view cone of `a`? */
export function inCone(a, yaw, b, half) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dz) || 1e-6;
  return (dx * -Math.sin(yaw) + dz * -Math.cos(yaw)) / d > Math.cos(half);
}
export const fallOff = (d, near, far) => 1 - clamp((d - near) / (far - near));

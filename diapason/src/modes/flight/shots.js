// Bells, clappers, and what comes the other way. Everything that can be hit is a target: { pos, r, hp, vel, on, kind, hit() }.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';

const SPEED = 980; // of a note from the bow bells, on top of your own
const AMBER = [9, 5.2, 1.7];
const RATE = 0.105;
const RACK = 3;
const D = new THREE.Vector3();
const W = new THREE.Vector3();
const U = new THREE.Vector3();
const X = new THREE.Vector3();

/** Where to aim at t so that a note leaving `from` meets it; both seen from something moving at `base`. */
export function lead(from, base, target, speed, out) {
  U.set(0, 0, 0);
  if (target.vel) U.copy(target.vel);
  if (target.vel || base) U.sub(base || U);
  W.subVectors(target.pos, from);
  const a = U.lengthSq() - speed * speed;
  const b = 2 * W.dot(U);
  const c = W.lengthSq();
  const q = b * b - 4 * a * c;
  let t = Math.sqrt(c) / speed;
  if (q > 0 && Math.abs(a) > 1) {
    const s = Math.sqrt(q);
    const [t1, t2] = [(-b - s) / (2 * a), (-b + s) / (2 * a)];
    const best = Math.min(t1 > 0 ? t1 : 9, t2 > 0 ? t2 : 9);
    if (best < 6) t = best;
  }
  return out.copy(target.pos).addScaledVector(U, t);
}

export class Shots {
  constructor(F) {
    this.F = F;
    this.pool = Array.from({ length: 110 }, () => ({
      on: false,
      us: false,
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      t: 0,
      life: 1,
      dmg: 1,
      c: AMBER,
      size: 0.5,
      passed: false,
      from: null,
    }));
    this.at = 0;
    this.clappers = Array.from({ length: 4 }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, target: null, puff: 0 }));
    F.fx.beams.push((fx) => this._draw(fx));
    this.reset();
  }
  /** How many clappers the rack holds: three, or as many as the level says. */
  get full() {
    return this.F.o.rack || RACK;
  }
  reset() {
    for (const s of this.pool) s.on = false;
    for (const c of this.clappers) c.on = false;
    this.wait = 0;
    this.side = 1;
    this.rack = this.full;
    this.load = 0;
    this.lockK = 0; // 0..1 how far the three rings have closed
    this.locked = null;
    this.want = null; // what the rings are closing on
    this.best = null; // what the lead mark is on
    this.held = false;
    this.leadPos = new THREE.Vector3();
    this.err = 1;
  }
  shoot(p, dir, o) {
    const s = this.pool[(this.at = (this.at + 1) % this.pool.length)];
    s.on = true;
    s.us = !!o.us;
    s.p.copy(p);
    s.v.copy(dir).multiplyScalar(o.speed);
    if (o.base) s.v.add(o.base);
    s.t = 0;
    s.life = o.life ?? 1.25;
    s.dmg = o.dmg ?? 1;
    s.c = o.c || AMBER;
    s.size = o.size ?? 0.55;
    s.passed = false;
    s.from = o.from || null;
    return s;
  }
  /** The thing nearest the aim, near enough to matter. */
  _pick(cone, range, lock) {
    const { boat, targets } = this.F;
    let best = null;
    let bs = cone;
    for (const t of targets) {
      if (!t.on || (lock && t.nolock) || t.quiet) continue;
      lead(boat.pos, boat.vel, t, SPEED, X).sub(boat.pos);
      const d = X.length();
      if (d > (t.range || range)) continue;
      const a = Math.acos(clamp(X.dot(boat.aim) / d, -1, 1)) - (t.r / d) * 0.8;
      if (a < bs) {
        bs = a;
        best = t;
      }
    }
    this.err = bs;
    return best;
  }
  update(dt, ctl) {
    const { F } = this;
    const { boat, G } = F;
    const I = G.input;
    // ---- the bells
    this.best = this._pick(0.34, 900, false);
    if (this.best) lead(boat.pos, boat.vel, this.best, SPEED, this.leadPos);
    this.wait -= dt;
    if (ctl.fire && this.wait <= 0 && !F.quiet) {
      this.wait = Math.max(this.wait + RATE, RATE * 0.5);
      this._bell(I);
    }
    // ---- the clappers: hold to close the rings, let go to throw
    this.load = this.rack < this.full ? this.load + dt : 0;
    if (this.load > (F.diff > 1 ? 5.5 : 4.2)) {
      this.load = 0;
      this.rack++;
      F.snd.one('latch', { vol: 0.5, rate: 1.2 });
    }
    this._lock(dt, ctl);
    this._fly(dt);
  }
  _bell(I) {
    const { F } = this;
    const { boat, G } = F;
    this.side = -this.side;
    X.set(this.side * 1.0, -1.7, -4.9)
      .applyQuaternion(boat.q)
      .add(boat.pos);
    const help = F.helm.arrows > 0 ? 0.06 : ({ mouse: 0.028, pad: 0.06, touch: 0.085 }[I.device] ?? 0.03);
    const on = this.best && this.err < help * (1 + F.mercy * 0.6) * (F.diff === 0 ? 1.5 : 1);
    if (on) D.copy(this.leadPos).sub(X).normalize();
    else D.copy(boat.aim).multiplyScalar(700).add(boat.pos).sub(X).normalize();
    D.x += (Math.random() - 0.5) * 0.005;
    D.y += (Math.random() - 0.5) * 0.005;
    this.shoot(X, D, { us: true, speed: SPEED, base: boat.vel, size: 0.6 });
    F.stats.shots++;
    F.fx.flash(X, 1.6, AMBER, 0.05);
    F.eye.shake(0.1);
    F.cockpit.push?.(this.side * 0.25, 0.4);
    F.snd.one('cutter_fire', { vol: 0.6, pan: this.side * 0.35, rate: 0.96 + Math.random() * 0.08 });
    I.rumble?.(0.1, 0.22, 40);
    G.combat?.noise?.();
  }
  _lock(dt, ctl) {
    const { F } = this;
    const { boat } = F;
    const go = ctl.lock && this.rack > 0 && !F.quiet;
    if (go) {
      const t = this.want?.on && this._still(this.want) ? this.want : this._pick(0.3, 1300, true);
      if (t !== this.want) {
        this.want = t;
        this.lockK = 0;
      }
      if (t) {
        const was = this.lockK;
        this.lockK = Math.min(1, this.lockK + dt / (0.85 - 0.25 * F.mercy));
        for (const [i, k] of [0.33, 0.66, 1].entries())
          if (was < k && this.lockK >= k) F.snd.one(i < 2 ? 'button_ting' : 'lock_on', { vol: 0.75, rate: [1, 1.25, 1][i] });
      }
    } else if (this.held && this.lockK >= 1 && this.want?.on) this._throw(this.want);
    if (!go) {
      this.want = null;
      this.lockK = damp(this.lockK, 0, 14, dt);
    }
    this.held = go;
    void boat;
  }
  _still(t) {
    const { boat } = this.F;
    X.subVectors(t.pos, boat.pos);
    const d = X.length();
    return d < 1400 && X.dot(boat.aim) / d > 0.86;
  }
  _throw(target) {
    const { F } = this;
    const { boat } = F;
    const c = this.clappers.find((q) => !q.on);
    if (!c) return;
    this.rack--;
    c.on = true;
    c.target = target;
    c.t = c.puff = 0;
    c.p.set(0, -2.4, -2).applyQuaternion(boat.q).add(boat.pos);
    c.v.copy(boat.vel).addScaledVector(boat.up, -14).addScaledVector(boat.fwd, 60);
    F.stats.clappers++;
    F.snd.one('clapper_throw', { vol: 0.9 });
    F.eye.shake(0.25);
  }
  _fly(dt) {
    const { F } = this;
    const { boat, targets, solids, fx } = F;
    for (const s of this.pool) {
      if (!s.on) continue;
      s.t += dt;
      if (s.t > s.life) {
        s.on = false;
        continue;
      }
      const l = s.v.length() * dt;
      if (s.us) {
        let hit = null;
        let near = 1;
        for (const t of targets) {
          if (!t.on) continue;
          // both moving: where was the note closest to it during this step?
          W.subVectors(s.p, t.pos);
          U.copy(s.v);
          if (t.vel) U.sub(t.vel);
          U.multiplyScalar(dt);
          const k = clamp(-W.dot(U) / Math.max(U.lengthSq(), 1e-6));
          W.addScaledVector(U, k);
          if (W.lengthSq() < (t.r + 0.8) * (t.r + 0.8) && k <= near) {
            near = k;
            hit = t;
          }
        }
        if (hit) {
          X.copy(s.p).addScaledVector(s.v, dt * near);
          s.on = false;
          F.landed(hit, s.dmg, X);
          continue;
        }
      } else if (this._atUs(s, dt)) continue;
      // walls, felt along the way
      const n = Math.max(1, Math.ceil(l / 11));
      let stop = false;
      for (let i = 0; i < n && !stop; i++) {
        s.p.addScaledVector(s.v, dt / n);
        if (s.p.distanceToSquared(boat.pos) < 1e6 && solids.sdf(s.p.x, s.p.y, s.p.z) < 0.4) stop = true;
      }
      if (stop) {
        s.on = false;
        solids.normal(solids.what || solids.walls, s.p.x, s.p.y, s.p.z, U);
        fx.burst(s.p, U, 3, { speed: 34, size: 0.5, life: 0.35, fall: 20 });
        fx.flash(s.p, 2.4, s.c, 0.07);
      }
    }
    for (const c of this.clappers) if (c.on) this._home(c, dt);
  }
  /** One of theirs. Returns true when it is spent. */
  _atUs(s, dt) {
    const { F } = this;
    const { boat } = F;
    W.subVectors(s.p, boat.pos);
    U.copy(s.v).sub(boat.vel).multiplyScalar(dt);
    const k = clamp(-W.dot(U) / Math.max(U.lengthSq(), 1e-6));
    W.addScaledVector(U, k);
    const d = W.length();
    if (d < 3.6) {
      s.on = false;
      F.struck(s.dmg, s.from?.pos || s.p, 'shot');
      return true;
    }
    if (!s.passed && k < 1 && d < 22) {
      s.passed = true;
      F.snd.one('whiz', { vol: 0.7, pan: clamp(W.dot(boat.right) / 8, -1, 1) });
    }
    return false;
  }
  _home(c, dt) {
    const { F } = this;
    const t = c.target;
    c.t += dt;
    const live = t?.on;
    if (live) {
      lead(c.p, c.v, t, 420, W).sub(c.p).normalize();
      const v = Math.min(c.v.length() + 620 * dt, 640);
      c.v.normalize().lerp(W, 1 - Math.exp(-(2 + c.t * 9) * dt)).normalize().multiplyScalar(v); // prettier-ignore
    }
    c.p.addScaledVector(c.v, dt);
    c.puff -= dt;
    if (c.puff <= 0) {
      c.puff = 0.03;
      F.fx.puff(c.p, U.copy(c.v).multiplyScalar(0.12), { size: 0.7, grow: 4.5, life: 0.8, k: 0.42, c: PALE });
    }
    const gone = live && c.p.distanceTo(t.pos) < t.r + 9;
    if (gone || c.t > 4 || F.solids.sdf(c.p.x, c.p.y, c.p.z) < 0.5) {
      c.on = false;
      F.fx.boom(c.p, 13, live && t.vel ? t.vel : undefined);
      F.snd.at('blast', c.p, { vol: 0.9 });
      if (gone) F.landed(t, 7, c.p, true);
    }
  }
  _draw(fx) {
    for (const s of this.pool) if (s.on) fx._glow(s.p, s.v.x * 0.0085, s.v.y * 0.0085, s.v.z * 0.0085, s.size, s.c[0], s.c[1], s.c[2], 1.3, 0.0022);
    for (const c of this.clappers) if (c.on) fx._glow(c.p, c.v.x * 0.012, c.v.y * 0.012, c.v.z * 0.012, 1.1, 10, 5, 1.6, 1.2, 0.003);
  }
}
const PALE = [0.75, 0.56, 0.42];

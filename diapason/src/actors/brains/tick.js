// TICK. Scuttles in from the side, coils, leaps, and holds on. It weighs nothing and has no manners.
// Clamped on, it drains until it is struck with the key, Ringed, or bored. `leaps` in SKILL limits how many are at it at once.
import * as THREE from 'three';
import { Enemy } from './enemy.js';
import { rnd, chance, until } from './job.js';
import { clamp } from '../../core/util.js';

const FAR = 5.6; // longest leap
const NEAR = 1.5;
const FALL = 14.5;
const DRAIN = 3.4; // each half second
const HOLD = 6; // seconds before it gets bored

const _v = new THREE.Vector3();

export class Tick extends Enemy {
  initTimers() {
    super.initTimers();
    this.air = false; // in the middle of a leap (bodies read this)
    this.latched = false; // clamped on to somebody (bodies read this)
    this.host = null;
    this.leapAt = 0;
    this.side = chance(0.5) ? 1 : -1;
    this.heldFor = 0;
    this.struck = 0;
  }
  *fight() {
    const M = this.mind;
    if (this.fresh) {
      this.fresh = false;
      this.watch = true;
      this.pose('alert');
      this.sound('tick_scuttle', { range: 24 });
      yield rnd(0.35, 0.7) * M.skill.react;
      M.shout(this, this.belief, 12);
    }
    for (;;) {
      yield;
      const b = this.belief;
      if (!this.foe || !b?.known) return this.become('unaware');
      if (this.latched) {
        yield* this.hang();
        continue;
      }
      if (b.ago(M.time) > 6 && this.distTo(b.pos) < 3) b.told(this.foe.pos, M.time, 5);
      if (this.canLeap() && (yield* this.waitTurn(0.12, 'leap'))) yield* this.leap();
      else yield* this.scuttle();
    }
  }
  canLeap() {
    if (!this.see || !this.foe || this.mind.time < this.leapAt) return false;
    const d = this.distTo(this.foe.pos);
    return d > NEAR && d < FAR && Math.abs(this.foe.pos.y - this.pos.y) < 2.2;
  }
  /** Never straight at you: in curves, from side to side. */
  *scuttle() {
    const b = this.belief;
    const nav = this.L.nav;
    const d = this.distTo(b.pos);
    const wait = d < FAR; // close enough: go round until it is its turn
    if (chance(0.3)) this.side = -this.side;
    const a = Math.atan2(this.pos.x - b.pos.x, this.pos.z - b.pos.z) + this.side * (wait ? rnd(0.6, 1.1) : rnd(0.12, 0.5));
    const r = wait ? rnd(3.2, 4.8) : Math.max(3.4, d - rnd(2.6, 4.6));
    const n = nav?.node(b.pos.x + Math.sin(a) * r, b.pos.y, b.pos.z + Math.cos(a) * r, 1.5);
    this.watch = d < 7;
    if (chance(0.5)) this.sound('tick_scuttle', { range: 20, vol: 0.7 });
    const ok = yield* this.go(n || b.pos, { run: true, near: 0.5, sec: 1.4, until: () => this.canLeap() && this.mind.time > this.leapAt + 0.3 });
    if (!ok) yield 0.2;
  }

  // ---- the leap ----------------------------------------------------------------------------------
  *leap() {
    const M = this.mind;
    try {
      this.stop();
      this.watch = true;
      const off = this.foe.isPlayer && !M.onScreen(this.pos);
      const sec = 0.46 * M.skill.windup + (off ? 0.35 : 0);
      this.sound('tick_coil', { range: 30, vol: off ? 1.2 : 1, rate: 0.46 / sec });
      let t = 0;
      yield (dt) => {
        t += dt;
        this.crouch = clamp(t / sec);
        this.tells.glint(this.eye, this.color, 0.14 + 0.2 * this.crouch, 0.4 + this.crouch);
        return t >= sec;
      };
      this.crouch = 0;
      const f = this.foe;
      if (!f || f.down || f.dead) return;
      this._launch(f);
      M.note?.('leap', this);
      yield until(() => !this.air, 2);
      if (this.latched) return;
      this.pose('land');
      this.sound('tick_land', { range: 18 });
      this.watch = false;
      yield rnd(0.65, 0.95); // missed: a good moment to step on it
    } finally {
      this.crouch = 0;
      this.leapAt = M.time + rnd(1.1, 2.2) * M.skill.rest;
      if (!this.latched) M.done(this, 0.2);
    }
  }
  _launch(f) {
    const lead = this.mind.skill.lead * 0.7;
    const y = f.isPlayer ? f.eye.y - 0.35 : f.pos.y + (f.height || 1.7) * 0.7;
    const dx = f.pos.x - this.pos.x;
    const dz = f.pos.z - this.pos.z;
    const d = Math.hypot(dx, dz);
    const sec = clamp(d / 8.6, 0.34, 0.62);
    this.vel.set((dx + (f.vel?.x || 0) * lead * sec) / sec, (y - this.pos.y) / sec + (FALL * sec) / 2, (dz + (f.vel?.z || 0) * lead * sec) / sec);
    this.air = true;
    this.grounded = false;
    this.pose('leap');
    this.sound('tick_leap', { range: 30 });
  }
  _steer(dt) {
    if (this.latched) return;
    if (!this.air) return super._steer(dt);
    this.vel.y -= FALL * dt;
    const n = Math.max(1, Math.ceil((this.vel.length() * dt) / 0.18));
    for (let i = 0; i < n && this.air; i++) {
      this.pos.addScaledVector(this.vel, dt / n);
      const r = this.L.phys.resolve(this.pos, this.radius, this.height, this._res) || this._res;
      if (this._res.wall || r.wall) {
        this.vel.x *= 0.4;
        this.vel.z *= 0.4;
      }
      const f = this.foe;
      if (f && !f.down && !f.dead && !this.missed && this._reaches(f)) {
        this._latch(f);
        return;
      }
      if (this._res.ground && this.vel.y <= 0.1) {
        this.air = this.missed = false;
        this.grounded = true;
        this.vel.set(0, 0, 0);
      }
    }
    if (this.pos.y < this.home.y - 40) this.air = false;
    this.speed = Math.hypot(this.vel.x, this.vel.z);
  }
  _reaches(f) {
    const y = clamp(this.pos.y + 0.2, f.pos.y + 0.3, f.pos.y + (f.height || 1.7) - 0.1);
    return Math.hypot(this.pos.x - f.pos.x, this.pos.y + 0.2 - y, this.pos.z - f.pos.z) < (f.radius || 0.35) + 0.38;
  }

  // ---- holding on ------------------------------------------------------------------------------------
  _latch(f) {
    this.air = false;
    this.latched = true;
    this.host = f;
    this.heldFor = 0;
    this.solid = false;
    this.vel.set(0, 0, 0);
    this.pose('clamp');
    this.sound('tick_clamp', { range: 30 });
    this.mind.note?.('latch', this);
    if (!f.isPlayer) return;
    f.shake(0.45);
    f.kick(-1.2, this.side * 1.4);
    this.G.events.emit('clamped', { actor: this });
    this._tell(true);
  }
  /** What to do about it, for as long as anything holds on. The first two times. */
  _tell(on) {
    const { hud, weapons, level } = this.G;
    if (level.actors.some((a) => a !== this && a.latched && a.host?.isPlayer)) return; // it is up already, and still true
    if (!on) return level.tickTip && hud?.tip?.text === level.tickTip && hud.hint('', 0);
    if ((level.tickHints = (level.tickHints || 0) + 1) > 2) return;
    level.tickTip = `It has hold of you. ${weapons?.cur === 'key' ? '{fire}' : '{melee}'} Strike it${weapons?.ringReady ? ', or {ring} Ring' : ''}.`;
    hud?.hint?.(level.tickTip, HOLD + 1);
  }
  *hang() {
    let next = 0.35;
    yield (dt) => {
      const h = this.host;
      if (!this.latched) return true;
      if (!h || h.dead || h.down || (h.isPlayer && !h.active)) {
        this.shakeOff(null);
        return true;
      }
      this.heldFor += dt;
      if (h.isPlayer && this.G.input?.hit?.('melee')) this.struck = 0.14; // give the key a moment to land by itself
      if (this.struck > 0 && (this.struck -= dt) <= 0) {
        this.shakeOff(h.dir, 14);
        return true;
      }
      if ((next -= dt) <= 0) {
        next = 0.5;
        h.hurt({ dmg: h.isPlayer ? DRAIN : DRAIN * 1.5, kind: 'tick', from: null, by: this, team: this.team, part: 'body', at: this.pos });
        this.sound('tick_drain', { range: 16 });
      }
      if (this.heldFor > HOLD) {
        this.shakeOff(null);
        return true;
      }
      return false;
    };
  }
  /** Off it comes. dir: which way it is thrown. */
  shakeOff(dir, dmg = 0) {
    if (!this.latched) return;
    const h = this.host;
    this._tell(false);
    this.latched = false;
    this.host = null;
    this.struck = 0;
    this.solid = true;
    this.pose('free');
    this.sound('tick_free', { range: 24 });
    if (h) {
      const y = h.pos.y + Math.max(0.4, (h.height || 1.7) * 0.6);
      this.pos.set(h.pos.x, y, h.pos.z);
    }
    if (dir) this.vel.set(dir.x * 6.5, 2.6, dir.z * 6.5);
    else this.vel.set(rnd(-3, 3), 2.4, rnd(-3, 3));
    this.air = this.missed = true; // flying, but not at anybody
    this.grounded = false;
    this.mind.done(this, 1.2);
    this.leapAt = this.mind.time + 2.4;
    if (dmg) super.hurt({ dmg, dir, by: this.G.player, team: 'player', kind: 'key', part: 'body', at: { ...this.pos } });
    if (!this.down) this.stagger(1.3, 'land');
  }
  hurt(hit) {
    if (this.latched && (hit.kind === 'key' || hit.kind === 'ring' || hit.blast)) this.shakeOff(hit.dir || this.G.player.dir);
    return super.hurt(hit);
  }
  /** Rides on the front of whoever it has got. */
  every() {
    if (!this.latched || !this.host) return;
    const h = this.host;
    if (h.isPlayer) {
      const w = Math.sin(this.t * 23) * 0.012;
      const c = Math.cos(h.yaw);
      const s = Math.sin(h.yaw);
      const right = -0.27 + w;
      const p = _v.copy(h.eye).addScaledVector(h.dir, 0.5);
      p.x += c * right;
      p.z -= s * right;
      this.pos.set(p.x, p.y - 0.46 + Math.sin(this.t * 17) * 0.01, p.z);
    } else this.pos.set(h.pos.x - Math.sin(h.yaw) * 0.3, h.pos.y + (h.height || 1.7) * 0.5, h.pos.z - Math.cos(h.yaw) * 0.3);
    this.yaw = this.wantYaw = h.yaw + Math.PI;
    this.speed = 0;
  }
  gone() {
    this._tell(false);
    this.latched = this.air = false;
    this.host = null;
  }
}

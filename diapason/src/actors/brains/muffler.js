// MUFFLER. A heavy suit behind a quilted shield. Walks straight at you, which is the point: you have to move, and then the
// others have you. Its short-range thump throws you across the room. The shield swings aside to fire, and is slow to come back.
//   shield   takes a third of what bullets do, twice what blasts do; three good Rings or a satchel's worth of clappers break it
import { Enemy } from './enemy.js';
import { rnd } from './job.js';
import { PRIO } from './voice.js';
import { angleDelta, clamp } from '../../core/util.js';
import { gust } from './hazards.js';
import { wide } from './squad.js';

const REACH = 6.8;
const HALF = 0.5;

export class Muffler extends Enemy {
  initTimers() {
    super.initTimers();
    this.shield = this.maxShield = this.o.shield ?? this.spec.shield;
    this.guard = true; // shield held in front (bodies read this)
    this.thumpAt = 0;
    this.creaked = 0;
  }
  /** Is the shield between this and whatever hit it? */
  covered(hit) {
    if (this.shield <= 0) return false;
    if (hit.part === 'shield') return true;
    if (!this.guard || this.stunned || this.asleep) return false;
    // bodies with a proper shield answer for bullets themselves; blasts and Rings go by direction
    if (this.body.rayHit && !hit.blast && hit.kind !== 'ring') return false;
    const f = hit.from || hit.by?.pos;
    return !!f && Math.abs(angleDelta(this.yaw, Math.atan2(this.pos.x - f.x, this.pos.z - f.z))) < 1.15;
  }
  armor(d, hit) {
    if (!this.covered(hit)) return d;
    const cost = hit.kind === 'ring' ? Math.max(95, d * 2) : hit.blast ? d * 2 : hit.kind === 'bell' ? d * 1.6 : d * 0.34;
    this.shield -= cost;
    this.body.hitShield?.(hit, clamp(this.shield / this.maxShield));
    this.sound('shield_hit', { range: 30, rate: 0.9 + 0.25 * clamp(this.shield / this.maxShield) });
    if (this.shield <= 0) this._breakShield(hit);
    else if (hit.kind === 'ring') this.stagger(0.9);
    if (this.state !== 'fighting' && this.state !== 'arriving') this._provoked(hit);
    return 0;
  }
  _breakShield(hit) {
    this.shield = 0;
    this.body.breakShield?.(hit);
    this.sound('shield_break', { range: 50 });
    this.G.fx?.burst?.('felt', this.center(), { r: 1.4, dir: hit.dir });
    this.G.fx?.debris?.(this.center(), { n: 14, mat: 'felt', size: 0.16, speed: 4 });
    this.G.events.emit('shield-broken', { actor: this });
    this.mind.note?.('shield', this);
    this.guard = false;
    this.stagger(2.3);
    this.later(0.7, () => this.mind.voice.say(this, 'shield', PRIO.news));
  }

  *fight() {
    const M = this.mind;
    if (this.fresh) {
      this.fresh = false;
      yield* this.react();
    }
    for (;;) {
      yield;
      const b = this.belief;
      if (!this.foe || !b?.known) return this.become(this.wary ? 'searching' : 'unaware');
      this.guard = this.shield > 0;
      this.watch = true;
      const d = this.distTo(b.pos);
      if (this.see && d < REACH * 0.82 && M.time > this.thumpAt) {
        yield* this.thump();
        continue;
      }
      if (this.held && Math.hypot(this.held.x - this.pos.x, this.held.z - this.pos.z) > this.held.r) {
        yield* this.go(this.held, { near: this.held.r * 0.5, gun: true, sec: 4 });
        continue;
      }
      if (this.held || (this.see && d < 3.6)) {
        yield 0.2;
        continue;
      }
      if (b.ago(M.time) > 9 && d < 3) {
        if (this.wary) return this.become('searching');
        b.told(this.foe.pos, M.time, 4);
      }
      // straight at them, shield first; quicker once it has nothing left to hide behind
      this.pace = 'walk';
      yield* this.go(b.pos, {
        near: 3.2,
        gun: this.see || this.shield > 0,
        run: !this.shield || !this.see,
        cost: wide,
        sec: 1.1,
        until: () => this.see && this.dist < 4,
      });
    }
  }
  *thump() {
    const M = this.mind;
    const sec = 0.95 * M.skill.windup;
    try {
      this.stop();
      this.aiming = true;
      this.sound('muffler_wind', { range: 36, rate: 1 / M.skill.windup });
      let t = 0;
      yield (dt) => {
        t += dt;
        const k = clamp(t / sec);
        if (k > 0.55) this.guard = false;
        // the last quarter of a second it can no longer follow you
        this.watch = k < 0.74;
        this.tells.lane(this.pos.x, this.pos.y, this.pos.z, this.yaw, 1.6 + REACH * 0.62, REACH, k, this.color, 0.35 + 0.6 * k);
        this.tells.glint(this.gunPoint(this._g || (this._g = this.pos.clone())), this.color, 0.35 + 0.5 * k, 0.5 + k);
        return t >= sec;
      };
      const n = gust(this, { r: REACH, half: HALF, dmg: 26, push: 9.5, up: 2.4, kind: 'muffler' });
      const p = this.gunPoint(this._g);
      this.sound('shot_muffler', { range: 60 });
      this.G.fx?.muzzle?.(p, { x: -Math.sin(this.yaw), y: 0, z: -Math.cos(this.yaw) }, 'muffler');
      this.G.fx?.ring?.(p, { r: 3.2, color: 0x35d0b4, life: 0.35 });
      this.body.play?.('fire');
      const P = this.G.player;
      if (P.active) P.shake(clamp(0.7 - this.distTo(P.pos) / 26));
      M.note?.('thump', this, n);
      yield 1.15 * M.skill.rest;
    } finally {
      this.lower();
      this.guard = this.shield > 0;
      this.thumpAt = M.time + rnd(1.3, 2.4) * M.skill.rest;
    }
  }
  gone() {
    this.guard = false;
  }
}

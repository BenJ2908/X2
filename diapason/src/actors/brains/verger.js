// VERGER. Station police in long red coats. In numbers they form a line and fire by numbers (line.js); now and then one of
// them draws a baton and runs at you. OFFICER. Stands behind the others and makes them better at it.
import * as THREE from 'three';
import { Soldier } from './soldier.js';
import { rnd } from './job.js';
import { PRIO } from './voice.js';
import { strike, throwCharge } from './hazards.js';

const _p = new THREE.Vector3();
const WHITE = [1, 0.93, 0.78];

export class Verger extends Soldier {
  initTimers() {
    super.initTimers();
    this.rushAt = rnd(5, 9);
    this.lastVolley = 0;
  }
  *special() {
    const M = this.mind;
    if (this.t < this.rushAt || !this.see || this.held || this.order || this.dist < 3.4 || this.dist > (this.spec.rush ?? 12)) return false;
    this.rushAt = this.t + rnd(3, 6);
    if (!(yield* this.waitTurn(0.15, 'rush'))) return false;
    this.rushAt = this.t + rnd(9, 15) * M.skill.rest;
    try {
      yield* this.rush();
    } finally {
      this.slow = 1;
      this.batonUp = false;
      M.done(this, 1.5);
    }
    return true;
  }
  /** Baton up where you can see it, then a run and one good swing. Step aside and he is wide open. */
  *rush() {
    const M = this.mind;
    this.leaveSpot();
    this.crouch = 0;
    this.watch = true;
    this.stop();
    M.note?.('rush', this);
    this.batonUp = true;
    M.voice.say(this, 'rush', PRIO.warning);
    this.sound('baton_out', { range: 40 });
    let t = 0;
    const sec = 0.6 * M.skill.windup;
    yield (dt) => {
      t += dt;
      _p.set(this.pos.x - Math.sin(this.yaw - 1.2) * 0.4, this.pos.y + 2.05, this.pos.z - Math.cos(this.yaw - 1.2) * 0.4);
      this.tells.glint(_p, this.color, 0.4, 0.4 + t);
      return t >= sec;
    };
    this.slow = this.spec.rushPace ?? 1.42;
    const near = yield* this.chase(1.95, 3);
    this.slow = 1;
    if (near) {
      this.pose('melee');
      this.sound('shove_wind', { range: 20 });
      yield 0.24 * M.skill.windup;
      const f = this.foe;
      if (f && !f.down && this.distTo(f.pos) < 2.35 && this.facing(f.pos, 0.75)) {
        strike(this.G, f, { at: this.pos, dmg: 20, push: 6.5, kind: 'melee', by: this, team: this.team });
        this.sound('baton_hit', { range: 26 });
      }
    }
    this.batonUp = false;
    yield 0.95; // out of breath
  }
}

export class Officer extends Verger {
  initTimers() {
    super.initTimers();
    this.commands = true;
    this.sayAt = rnd(2, 4);
    this.flashAt = rnd(4, 8);
    this.flashes = this.spec.flashes ?? 3;
  }
  *special() {
    const M = this.mind;
    const b = this.belief;
    if (this.flashes > 0 && this.t > this.flashAt && this.dist > 5 && this.dist < 19 && b.ago(M.time) < 3) {
      this.flashAt = this.t + rnd(9, 15) * M.skill.rest;
      if (!M.men.some((o) => o !== this && o.throwing)) {
        yield* this.throwFlash();
        return true;
      }
    }
    if (this.t > this.sayAt && M.men.some((o) => o !== this && o.team === this.team && o.foe === this.foe && o.distTo(this.pos) < 24)) {
      this.sayAt = this.t + rnd(7, 11);
      yield* this.command();
      return true;
    }
    return this.o.rush ? yield* super.special() : false;
  }
  /** A pointed glove and a word. Everyone within earshot shoots a little better and gets on with it. */
  *command() {
    const M = this.mind;
    const b = this.belief;
    this.watch = true;
    this.pose('point');
    M.voice.say(this, 'order', PRIO.order);
    this.sound('verger_whistle', { range: 36, vol: 0.7 });
    b.flank = Math.min(b.flank, M.time + 0.4);
    b.push = Math.min(b.push, M.time + 3);
    if (this.foe?.isPlayer) M.prey.settle = Math.min(1, M.prey.settle + 0.18);
    M.note?.('order', this);
    yield 0.7;
  }
  *throwFlash() {
    const M = this.mind;
    const b = this.belief;
    this.throwing = true;
    try {
      this.crouch = 0;
      this.stop();
      this.watch = true;
      M.voice.say(this, 'flash', PRIO.warning);
      this.sound('charge_pull', { range: 34 });
      let t = 0;
      const sec = 0.7 * M.skill.windup;
      yield (dt) => {
        t += dt;
        _p.set(this.pos.x - Math.sin(this.yaw - 0.9) * 0.35, this.pos.y + 1.8, this.pos.z - Math.cos(this.yaw - 0.9) * 0.35);
        this.tells.glint(_p, WHITE, 0.35 + 0.3 * (t / sec), 0.9);
        return t >= sec;
      };
      this.pose('throw');
      yield 0.18;
      this.flashes--;
      // in front of them, where it will be looked at
      const at = { x: b.pos.x + b.facing.x * 2, y: b.pos.y, z: b.pos.z + b.facing.z * 2 };
      throwCharge(this, at, { flash: true, r: 7, fuse: 0.85 * M.skill.windup, color: WHITE, look: 'flash' });
      M.note?.('flash', this);
      yield 0.5;
    } finally {
      this.throwing = false;
    }
  }
}

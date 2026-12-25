// STOPPER. One long shot at a time. A teal line finds you, sways, settles, then goes bright and stops following: that is when
// to move. After every shot it goes somewhere else.
import * as THREE from 'three';
import { Soldier } from './soldier.js';
import { rnd, until } from './job.js';
import { clamp } from '../../core/util.js';
import { HIT } from '../../world/physics.js';

const LOCK = 0.42; // seconds the line holds still before the shot
const _m = new THREE.Vector3();
const _d = new THREE.Vector3();
const _e = new THREE.Vector3();

export class Stopper extends Soldier {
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
      const gone = b.ago(M.time);
      if (this.see && this.dist < 2.7 && M.time > this.shoveAt) yield* this.shove();
      else if (!this.nest || this.nest.bad || this.nest.uses > 0 || (this.see && this.dist < 8 && !this.held)) yield* this.perch();
      else if (gone > 9) {
        if (this.wary) return this.become('searching');
        b.told(this.foe.pos, M.time, 4);
        this.nest.uses++;
      } else yield* this.shoot();
    }
  }
  /** A place with a long view, high up if there is one, and not the place it has just been. */
  *perch() {
    const M = this.mind;
    const b = this.belief;
    const was = this.nest;
    this.leaveSpot();
    yield until(() => M.think(), 0.6);
    const far = this.dist < 9;
    const score = (c) => this.crowd(c) - Math.max(0, c.y - b.pos.y) * 1.5 + (was && Math.hypot(c.x - was.x, c.z - was.z) < 4 ? 14 : 0);
    let s = this.findCover({ reach: this.held ? this.held.r + 4 : 26, score });
    if (!s) {
      const g = M.cover.ground(this, b.eye, { r: far ? 10 : 6, min: this.held ? 4 : 13, max: 45, within: this.held, score: (n) => score(n) });
      s = g && { x: g.x, y: g.y, z: g.z, c: { by: null }, uses: 0, step: null, open: true };
    }
    if (!s) {
      s = { ...this.pos, c: { by: null }, uses: 0, step: null, open: true };
      yield rnd(0.4, 0.9);
    }
    this.takeSpot(s);
    this.crouch = 0;
    this.watch = false;
    yield* this.go(s, { run: true, near: 0.25, sec: 12, until: () => this.see && this.dist < 5 });
    this.watch = true;
    this.crouch = s.open ? 0 : 1;
  }
  *shoot() {
    const M = this.mind;
    const s = this.nest;
    yield rnd(0.5, 1.2) * M.skill.rest;
    if (!(yield* this.waitTurn(4, 'big'))) return;
    try {
      this.crouch = 0;
      if (s.step) yield* this.go(s.step, { gun: true, near: 0.12, sec: 1.1, direct: true });
      this.senseIn = 0;
      yield until(() => this.clear, 0.5);
      if (!this.clear) return;
      if (yield* this.sight()) yield 0.4;
    } finally {
      s.uses++;
      this.lower();
      M.done(this, rnd(1.4, 2.4));
      if (this.sung) this.sung.stop?.(0.1);
      this.sung = null;
    }
    if (s.step && this.nest === s) yield* this.go(s, { gun: true, near: 0.15, sec: 1.1, direct: true });
  }
  /** The line. True if it fired. */
  *sight() {
    const M = this.mind;
    const G = this.G;
    const off = !M.onScreen(this.pos) && this.foe?.isPlayer;
    const sec = this.gun.ready * M.skill.windup + (off ? M.skill.warn : 0);
    const lock = LOCK * Math.max(0.75, M.skill.windup);
    this.aiming = this.watch = true;
    this.sung = this.sound('stopper_aim', { range: 60, vol: off ? 1.2 : 0.9, rate: 1.7 / sec });
    const at = this.belief.eye.clone();
    at.y -= 0.25;
    const w = rnd(0, 6.28);
    let t = 0;
    let lost = 0;
    let beep = false;
    yield (dt) => {
      t += dt;
      const k = clamp(t / sec);
      const live = this.see && this.foe;
      lost = live && this.clear ? 0 : lost + dt;
      if (t < sec) {
        // follows with a lag and a wobble that dies away
        const q = live ? this.foe.eye : this.belief.eye;
        const f = 1 - Math.exp(-(3 + 5 * k) * dt);
        at.x += (q.x - at.x) * f;
        at.y += (q.y - 0.25 - at.y) * f;
        at.z += (q.z - at.z) * f;
      } else if (!beep) {
        beep = true;
        this.watch = false;
        this.sound('stopper_lock', { range: 60 });
      }
      this.gunPoint(_m);
      const sway = Math.pow(1 - k, 1.5) * 1.1;
      _d.set(at.x + Math.sin(t * 3.1 + w) * sway, at.y + Math.sin(t * 4.3 + w * 2) * sway * 0.5, at.z + Math.cos(t * 2.7 + w) * sway).sub(_m);
      const d = _d.length();
      _d.divideScalar(d || 1);
      const h = this.L.phys.ray(_m.x, _m.y, _m.z, _d.x, _d.y, _d.z, 80, HIT.SHOT);
      _e.copy(_m).addScaledVector(_d, h ? h.t : 80);
      const hot = t >= sec ? 1 : 0;
      this.tells.line(_m, _e, this.color, hot ? 0.035 : 0.012 + 0.012 * k, hot ? 1.5 : 0.18 + 0.5 * k * k);
      this.tells.glint(_m, this.color, 0.22 + 0.5 * k + 0.5 * hot, 0.4 + k + hot);
      return t >= sec + lock || lost > 0.9;
    };
    if (lost > 0.9 || t < sec + lock) return false;
    G.combat.fire({
      from: _m,
      dir: _d,
      speed: this.gun.speed,
      dmg: this.gun.dmg,
      team: this.team,
      by: this,
      kind: 'stopper',
      r: 0.06,
      push: 3,
      life: 2,
    });
    G.fx?.muzzle?.(_m, _d, 'stopper');
    this.sound('shot_stopper', { range: 90 });
    this.body.play?.('fire');
    this.shots = (this.shots || 0) + 1;
    M.note?.('shot', this, true);
    return true;
  }
}

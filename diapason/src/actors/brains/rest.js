// THE REST. The Quiet's champion, and a sad thing to have to do. It walks at you and does not stop. Bullets sink into the felt;
// only the five wax seals matter (chest, both shoulders, belly, back). Every so often it opens its arms and lets go of a
// silence that fills the room: be behind something when that arrives.
//
// Level authors: G.events 'boss' { actor, name:'rest', what, seals } with what =
//   start | seal | hush | sheltered | kneel | last | down
// opts: sealHp, hold (keep it near a place), helpers:[marks] + calls:true for ticks after the second and fourth seal
import * as THREE from 'three';
import { Enemy } from './enemy.js';
import { rnd, until } from './job.js';
import { clamp, angleDelta } from '../../core/util.js';
import { COLD } from './tells.js';
import { spill } from './loot.js';
import { shell, shockwave, strike, floorAt, each } from './hazards.js';
import { disband, wide } from './squad.js';

const _q = new THREE.Vector3();
const _p = new THREE.Vector3();

export class Rest extends Enemy {
  initTimers() {
    super.initTimers();
    this.sealHp = this.o.sealHp ?? this.spec.sealHp;
    this.seals = [1, 1, 1, 1, 1].map(() => this.sealHp);
    this.maxHp = this.hp = this.sealHp * 5;
    this.band = []; // the ticks it let go
    this.hushAt = rnd(9, 12);
    this.throwAt = rnd(3, 5);
    this.sweepAt = 0;
    this.slamAt = 0;
  }
  get color() {
    return COLD;
  }
  get left() {
    return this.seals.filter((v) => v > 0).length;
  }
  tell(what, more) {
    this.G.events.emit('boss', { actor: this, name: 'rest', what, seals: this.left, ...more });
    this.mind.note?.(what, this);
  }
  bar() {
    this.G.hud?.boss?.(this.name, this.hp / this.maxHp);
  }

  // ---- being hurt: only the seals count --------------------------------------------------------------------
  armor(d, hit) {
    let i = hit.part?.startsWith?.('seal') ? +hit.part[4] : -1;
    if (i < 0 && (hit.blast || hit.kind === 'ring')) i = this._facing(hit.from || hit.by?.pos);
    if (i < 0 || !(this.seals[i] > 0)) return 0;
    this.struck = i;
    return Math.min(d * (hit.blast ? 0.55 : 1), this.seals[i]);
  }
  weakPoint(out) {
    const i = this._facing(this.G.player.pos);
    return i < 0 ? null : this.body.spot?.(out, `seal${i}`, 0, 0.05, 0) || null;
  }
  /** Which seal a blast from there reaches. */
  _facing(p) {
    const behind = p && Math.abs(angleDelta(this.yaw, Math.atan2(this.pos.x - p.x, this.pos.z - p.z))) > 1.9;
    return (behind ? [4, 1, 2] : [0, 3, 1, 2]).find((i) => this.seals[i] > 0) ?? -1;
  }
  onHurt(hit, d) {
    this.hurtAgo = 0;
    const i = this.struck;
    this.seals[i] -= d;
    this.bar();
    if (this.seals[i] > 0.01) return;
    this.seals[i] = 0;
    this.body.hideSeal?.(i);
    this.sound('seal_break', { range: 90 });
    this.G.freeze?.(0.07);
    this.G.fx?.burst?.('wax', hit.at || this.center(), { r: 1.2, dir: hit.dir });
    this.tell('seal', { seal: i });
    if (this.left === 3 || this.left === 1) spill(this.G, this, ['tea', 'ammo']);
    if (this.hp > 0) this.job.start('kneel', this.kneel());
  }

  // ---- walking at you --------------------------------------------------------------------------------------------
  *fight() {
    if (this.fresh !== null) {
      this.fresh = null;
      this.bar();
      this.tell('start');
      this.watch = true;
      yield 0.8;
    }
    for (;;) {
      yield;
      const b = this.belief;
      const f = this.foe;
      if (!f || !b?.known) {
        yield 0.4;
        continue;
      }
      if (b.ago(this.mind.time) > 5) b.told(f.pos, this.mind.time, 3);
      this.watch = true;
      this.slow = 1 + (5 - this.left) * 0.12;
      const d = this.distTo(b.pos);
      if (this.t > this.hushAt) yield* this.hush();
      else if (d < 5.2 && this.t > this.sweepAt && !this.facing(b.pos, 0.8)) yield* this.sweep();
      else if (d < 5.4 && this.t > this.slamAt && this.facing(b.pos, 0.7)) yield* this.slam();
      else if (d > 9 && this.t > this.throwAt && this.see) yield* this.lobFelt();
      else yield* this.trudge(b, d);
    }
  }
  *trudge(b, d) {
    if (d < 3 || (this.held && Math.hypot(b.pos.x - this.held.x, b.pos.z - this.held.z) > this.held.r + 6)) {
      this.face(b.pos);
      yield 0.3;
      return;
    }
    yield* this.go(b.pos, { near: 2.6, cost: wide, sec: 1.4, until: () => this.distTo(b.pos) < 4.6 || this.t > this.hushAt });
  }
  /** Both fists up, a long look at you, and down. */
  *slam() {
    const M = this.mind;
    this.stop();
    this.body.setPose?.('raise');
    this.sound('rest_raise', { range: 60 });
    const reach = 3.1;
    const up = Math.max(1.1, 1.15 * M.skill.windup);
    let t = 0;
    yield (dt) => {
      t += dt;
      const k = clamp(t / (up + 0.3));
      this.watch = k < 0.8;
      _p.set(this.pos.x - Math.sin(this.yaw) * reach, this.pos.y, this.pos.z - Math.cos(this.yaw) * reach);
      this.tells.target(_p.x, _p.y, _p.z, 2.8, k, this.color, 0.4 + 0.7 * k);
      return t >= up;
    };
    this.body.setPose?.('slam');
    const land = this.body.SLAM_AT ?? 0.32;
    t = 0;
    yield (dt) => {
      t += dt;
      this.tells.target(_p.x, _p.y, _p.z, 2.8, 0.8 + (0.2 * t) / land, this.color, 1.1);
      return t >= land;
    };
    const at = { x: _p.x, y: floorAt(this.L, _p), z: _p.z };
    this.sound('rest_slam', { range: 120 });
    this.G.fx?.burst?.('stamp', at, { r: 3.4 });
    this.G.player.shake(clamp(1.1 - this.dist / 24));
    each(this.G, this.team, this, (f) => {
      if (Math.hypot(f.pos.x - at.x, f.pos.z - at.z) < 2.8 + (f.radius || 0.3))
        strike(this.G, f, { at: this.pos, dmg: 46, push: 9, up: 3.5, by: this, team: this.team });
    });
    shockwave(M, { at, r0: 2.8, speed: 10, max: 14, dmg: 20, push: 6, up: 3, high: 0.8, color: this.color, by: this, team: this.team, kind: 'rest' });
    M.note?.('slam', this);
    this.watch = false;
    yield 1.5 * M.skill.rest; // bent double, seals within reach
    this.slamAt = this.t + rnd(0.8, 1.6);
  }
  /** You went round the side. An arm comes after you. */
  *sweep() {
    const M = this.mind;
    this.stop();
    this.watch = true;
    this.sound('rest_sweep', { range: 50 });
    yield until(() => this.facing(this.belief.pos, 1), 0.5);
    this.body.setPose?.('sweep');
    const land = this.body.SWEEP_AT ?? 0.55;
    let t = 0;
    this.watch = false;
    yield (dt) => {
      t += dt;
      this.tells.edge(this.pos.x, this.pos.y, this.pos.z, 4.6, this.color, 0.4 + t);
      return t >= land;
    };
    each(this.G, this.team, this, (f) => {
      const d = this.distTo(f.pos);
      const off = Math.abs(angleDelta(this.yaw, Math.atan2(this.pos.x - f.pos.x, this.pos.z - f.pos.z)));
      // it goes over anyone lying low
      if (d < 4.7 && off < 1.7 && f.pos.y + (f.height || 1.7) > this.pos.y + 1.25)
        strike(this.G, f, { at: this.pos, dmg: 30, push: 10, up: 2, by: this, team: this.team });
    });
    M.note?.('sweep', this);
    yield 0.95;
    this.sweepAt = this.t + rnd(2, 3.4);
  }
  /** Handfuls of itself. */
  *lobFelt() {
    const M = this.mind;
    this.stop();
    this.watch = true;
    this.sound('rest_tear', { range: 50 });
    yield 0.7 * M.skill.windup;
    const n = 2 + Math.floor((5 - this.left) / 2);
    for (let i = 0; i < n; i++) {
      const b = this.belief;
      this.body.fist?.(_q, i % 2) || _q.copy(this.center());
      const at = { x: b.pos.x + b.vel.x * 0.5 * i + rnd(-0.8, 0.8), y: b.pos.y, z: b.pos.z + b.vel.z * 0.5 * i + rnd(-0.8, 0.8) };
      shell(this, _q.clone(), at, { sec: 1.65 * M.skill.windup, r: 2.6, dmg: 28, push: 6, kind: 'mine', color: this.color });
      this.sound('rest_throw', { range: 60 });
      yield 0.55;
    }
    this.throwAt = this.t + rnd(6, 9) * M.skill.rest;
  }

  /**
   * The silence. It fills everything that is not behind something. When only the seal on its back is left it turns away
   * from you while it gathers itself, and that is your chance.
   */
  *hush() {
    const M = this.mind;
    this.stop();
    this.watch = false;
    this.tell('hush');
    this.sound('rest_draw', { range: 140 });
    this.G.hud?.hint?.('Get behind something', 2.4);
    let t = 0;
    const shy = this.left === 1 && this.seals[4] > 0;
    const draw = 1.5 * M.skill.windup + (shy ? 1.9 : 0);
    const at = HUSH(this.body);
    if (shy && this.belief) this.face(Math.atan2(this.belief.pos.x - this.pos.x, this.belief.pos.z - this.pos.z));
    yield (dt) => {
      t += dt;
      const k = clamp(t / (draw + at));
      if (t >= draw && !this.opened) {
        this.opened = true;
        this.body.setPose?.('hush');
      }
      // rings run in toward it, faster and faster
      const r = 13 * (1 - ((t * (0.7 + k)) % 1));
      this.tells.edge(this.pos.x, this.pos.y, this.pos.z, Math.max(1.5, r), this.color, 0.25 + 0.7 * k);
      this.tells.glint(this.eye, this.color, 0.6 + 1.6 * k, 0.5 + k);
      return t >= draw + at;
    };
    this.opened = false;
    this.sound('rest_hush', { range: 200 });
    this.G.fx?.ring?.(this.pos, { r: 12, color: 0x8fb4ff, life: 0.8 });
    this.G.player.shake(0.4);
    shockwave(M, {
      at: this.pos,
      r0: 1.4,
      speed: 14,
      max: 42,
      dmg: 58,
      push: 8,
      high: 4.2,
      tall: true,
      color: this.color,
      by: this,
      team: this.team,
      kind: 'rest',
      onHit: (f) => f.isPlayer && M.blind(0.5),
      onBlocked: (f) => f.isPlayer && this.tell('sheltered'),
    });
    yield 1.6;
    this.hushAt = this.t + rnd(15, 20) * (this.left < 2 ? 0.5 : this.left < 3 ? 0.75 : 1);
  }
  *kneel() {
    const M = this.mind;
    this.opened = false;
    this.stop();
    this.watch = false;
    this.body.setPose?.('kneel');
    this.tell(this.left === 1 ? 'last' : 'kneel');
    this.sound('rest_kneel', { range: 70 });
    yield 1.2;
    if (this.o.calls && this.left % 2 === 1) this.call();
    yield 1.6 * M.skill.rest;
    this.body.setPose?.('stand');
    this.slamAt = this.t + 0.6;
  }
  call() {
    const marks = this.o.helpers || [];
    for (let i = 0; i < 3; i++) {
      const n = marks.length ? marks[i % marks.length] : this.L.nav?.random(this.pos, 9);
      if (n) this.band.push(this.G.spawnEnemy('tick', typeof n === 'string' ? n : { x: n.x, y: n.y, z: n.z, yaw: 0 }, { group: this.group }));
    }
  }
  onDown(hit) {
    super.onDown(hit);
    this.body.setPose?.('collapse');
    this.G.hud?.boss?.(null);
    disband(this.band);
    this.tell('down');
  }
}
const HUSH = (body) => body.HUSH_AT ?? 1;

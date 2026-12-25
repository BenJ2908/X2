// THE GRAND. An organ that has stood up. It plays at you in shapes you can read, then it has to breathe; while it breathes
// its three wind-chests stand open, and that is the only time anything you do to it matters. It cannot turn while it holds its
// breath, so the belly is for those who stand in front and the flanks are for those who run. Each chest you burst ends a
// movement: it goes down on one knee, sends for Metronomes, and gets up angrier.
//
// Level authors: G.events 'boss' { actor, name:'grand', what, phase, chest } with what =
//   start | inhale | open | shut | burst | kneel | call | rise | last | down      (hang Ambry's lines on these)
// opts: helpers:[marks] where Metronomes come in, calls:false for none, hold: how far it may stray, chestHp
import * as THREE from 'three';
import { Enemy } from './enemy.js';
import { rnd, until, onBeat } from './job.js';
import { clamp, lerp, angleDelta } from '../../core/util.js';
import { HIT } from '../../world/physics.js';
import { BRASS } from './tells.js';
import { spill } from './loot.js';
import { disband } from './squad.js';
import { shockwave, strike, floorAt, each } from './hazards.js';

const _m = new THREE.Vector3();
const _q = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const NOTE = { speed: 14, dmg: 13, r: 0.2 };
const OPEN = [8, 6.6, 5.4]; // seconds the chests stay open, by difficulty
const SIDE = [-1.38, 0, 1.38]; // which way each chest looks: its right flank, straight ahead, its left flank
const HOT = [1, 0.5, 0.16];
const CALLS = [
  [1, 1],
  [1, 1],
  [1, 2],
]; // Metronomes sent for after the first and the second chest, by difficulty
const PIECES = [2, 2, 3]; // how many it plays between two breaths, by movement; one more on the Graveyard shift

/** What it may play in each movement. */
const MOVEMENTS = [
  ['scale', 'chords', 'stamp', 'scale'],
  ['stave', 'scale', 'beam', 'chords', 'stamp'],
  ['beam', 'stave', 'stamps', 'canon', 'scale'],
];

export class Grand extends Enemy {
  initTimers() {
    super.initTimers();
    this.chestHp = this.o.chestHp ?? this.spec.chestHp;
    this.chest = [this.chestHp, this.chestHp, this.chestHp];
    this.maxHp = this.hp = this.chestHp * 3;
    this.open = false;
    this.band = []; // the Metronomes it sent for
    this.movement = 0;
    this.lastPiece = '';
  }
  get color() {
    return BRASS;
  }
  tell(what, more) {
    this.G.events.emit('boss', { actor: this, name: 'grand', what, phase: this.movement + 1, ...more });
    this.mind.note?.(what, this);
  }
  bar() {
    this.G.hud?.boss?.(this.name, this.hp / this.maxHp);
  }

  // ---- being hurt: only the chests count ------------------------------------------------------------
  armor(d, hit) {
    let i = hit.part?.startsWith?.('chest') ? +hit.part[5] : -1;
    if (i < 0 && hit.blast && this.open) i = this._nearest(hit.at || hit.from);
    if (i < 0 || !this.open || this.chest[i] <= 0) {
      if (!hit.blast) this.sound('grand_tink', { range: 50, vol: 0.6 });
      return 0;
    }
    this.struck = i;
    // a chest cannot lose more than it has: what is left over does not count
    return Math.min(d * (hit.blast ? 0.6 : 1), this.chest[i]);
  }
  weakPoint(out) {
    let i = this.open ? this.mark : -1;
    if (this.open && !(this.chest[i] > 0)) i = this.mark = this._nearest(this.G.player.pos); // stay on one until it bursts
    return i < 0 ? null : this.body.spot?.(out, `lung${i}`, 0, 0, -0.3) || null;
  }
  /** Of the chests that are left, the one that looks most toward p. */
  _nearest(p) {
    const yaw = p ? Math.atan2(this.pos.x - p.x, this.pos.z - p.z) : this.yaw;
    let best = -1;
    let least = 9;
    for (let i = 0; i < 3; i++) {
      const off = Math.abs(angleDelta(this.yaw + SIDE[i], yaw));
      if (this.chest[i] <= 0 || off >= least) continue;
      least = off;
      best = i;
    }
    return best;
  }
  onHurt(hit, d) {
    this.hurtAgo = 0;
    const i = this.struck;
    this.chest[i] -= d;
    this.body.hurtChest?.(i);
    this.bar();
    if (this.chest[i] > 0.01 || this.hp <= 0) {
      if (this.hp <= 0) this.body.breakChest?.(i);
      return;
    }
    this.chest[i] = 0;
    this.body.breakChest?.(i);
    this.sound('grand_burst', { range: 90 });
    this.G.freeze?.(0.09);
    this.G.player.shake(0.6);
    this.tell('burst', { chest: i });
    spill(this.G, this, ['tea', 'ammo']);
    this.job.start('kneel', this.kneel());
  }

  // ---- the performance ------------------------------------------------------------------------------------
  *fight() {
    if (this.fresh !== null) {
      this.fresh = null;
      this.bar();
      this.tell('start');
      this.watch = true;
      this.sound('grand_chord', { range: 120 });
      yield 1.2;
    }
    for (;;) {
      const M = this.mind;
      if (!this.foe) {
        yield 0.5;
        continue;
      }
      const n = PIECES[this.movement] + (this.G.save?.data?.difficulty === 2 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        yield* this.approach();
        yield* this[this.choose()]();
        yield rnd(0.5, 0.9) * M.skill.rest;
      }
      yield* this.breathe();
    }
  }
  choose() {
    const l = MOVEMENTS[this.movement];
    const d = this.belief ? this.distTo(this.belief.pos) : 12;
    if (d < 7 && !this.lastPiece.startsWith('stamp')) return (this.lastPiece = this.movement > 1 ? 'stamps' : 'stamp');
    let k = l[Math.floor(Math.random() * l.length)];
    if (k === this.lastPiece) k = l[(l.indexOf(k) + 1) % l.length];
    return (this.lastPiece = k);
  }
  /** A few heavy steps, never far from its post. */
  *approach() {
    const b = this.belief;
    this.watch = true;
    this.aiming = true;
    if (!b?.known) return;
    const d = this.distTo(b.pos);
    const r = this.held?.r ?? 7;
    const c = this.held || this.post;
    const want = clamp(d - 13, -3, 5);
    if (Math.abs(want) > 1.2) {
      let x = this.pos.x + ((b.pos.x - this.pos.x) / d) * want;
      let z = this.pos.z + ((b.pos.z - this.pos.z) / d) * want;
      const o = Math.hypot(x - c.x, z - c.z);
      if (o > r) {
        x = c.x + ((x - c.x) / o) * r;
        z = c.z + ((z - c.z) / o) * r;
      }
      if (Math.hypot(x - this.pos.x, z - this.pos.z) > 1) yield* this.go({ x, y: this.pos.y, z }, { direct: true, gun: true, near: 0.5, sec: 3.2 });
    }
    yield until(() => this.facing(b.pos, 0.35), 1.6);
  }
  mouth(i, out = _m) {
    if (this.body.muzzle) this.body.muzzle(out, i);
    else out.set(this.pos.x, this.pos.y + 3, this.pos.z);
    return out;
  }
  /** One note from trumpet i toward a yaw, falling to chest height by the time it has gone `d` metres. */
  note(i, yaw, d, o = {}) {
    const p = this.mouth(i);
    const y = this.floorY + (o.y ?? 1.1);
    const dir = new THREE.Vector3(-Math.sin(yaw) * d, y - p.y, -Math.cos(yaw) * d).normalize();
    this.G.combat.fire({
      from: p,
      dir,
      speed: o.speed ?? NOTE.speed,
      dmg: o.dmg ?? NOTE.dmg,
      r: NOTE.r,
      team: this.team,
      by: this,
      kind: 'grand',
      look: i,
      push: 2.5,
      life: 6,
    });
    this.body.fire?.(i);
    this.sound('grand_note', { range: 90, vol: 0.8, rate: Math.pow(2, ((i * 2) % 12) / 12) * 0.8 });
    this.shots = (this.shots || 0) + 1;
    this.mind.note?.('shot', this, true);
  }
  /** Where the foe is from trumpet height: { yaw, d }. */
  bearing(lead = 0) {
    const t = this.see && this.foe ? this.foe.pos : this.belief.pos;
    const v = this.see && this.foe?.isPlayer ? this.mind.prey.vel : _q.set(0, 0, 0);
    this.floorY = t.y;
    const d = Math.max(5, this.distTo(t));
    const k = (lead * d) / NOTE.speed;
    return { yaw: Math.atan2(this.pos.x - t.x - v.x * k, this.pos.z - t.z - v.z * k), d };
  }
  /** Trumpets glint in the order they are about to speak. */
  *cue(order, sec) {
    this.body.setPose?.('play');
    this.sound('grand_breath', { range: 80, vol: 0.5, rate: 1.4 });
    let t = 0;
    const T = sec * this.mind.skill.windup;
    yield (dt) => {
      t += dt;
      const k = t / T;
      order.forEach((i, n) => {
        if (k * order.length > n * 0.8) this.tells.glint(this.mouth(i), this.color, 0.5, 0.5 + 0.7 * k);
      });
      return t >= T;
    };
  }
  /** Notes run up the pipes and back down. Walk against them. */
  *scale() {
    const up = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const runs = 2 + (this.movement > 0 ? 1 : 0);
    yield* this.cue(up, 0.85);
    let way = Math.random() < 0.5 ? 1 : -1;
    for (let r = 0; r < runs; r++) {
      const at = this.bearing(this.mind.skill.lead * 0.5);
      for (let i = 0; i < 10; i++) {
        const k = way > 0 ? i : 9 - i;
        this.note(k, at.yaw - (k - 4.5) * 0.115, at.d);
        yield 0.085;
      }
      way = -way;
      yield* onBeat(this.G);
    }
    this.body.setPose?.('stand');
  }
  /** Three at once, on the beat, straight at you. Step aside, step back. */
  *chords() {
    yield* this.cue([1, 4, 8], 0.75);
    const n = 3 + this.movement;
    for (let j = 0; j < n; j++) {
      yield* onBeat(this.G);
      const at = this.bearing(j % 2 ? this.mind.skill.lead : 0);
      const w = 0.85 / at.d;
      for (const [i, o] of [
        [1, -1],
        [4, 0],
        [8, 1],
      ])
        this.note(i, at.yaw - o * w, at.d, { speed: 17 });
      yield 0.05;
    }
    this.body.setPose?.('stand');
  }
  /** Two voices: a slow wide fan with a quick chord through the middle of it. */
  *canon() {
    yield* this.cue([0, 9, 2, 7, 4], 0.9);
    for (let j = 0; j < 3; j++) {
      const at = this.bearing(0);
      for (const o of [-3, -2, -1, 1, 2, 3]) this.note(o < 0 ? o + 4 : o + 5, at.yaw - o * 0.13, at.d, { speed: 10 });
      yield* onBeat(this.G);
      const q = this.bearing(this.mind.skill.lead);
      this.note(4, q.yaw, q.d, { speed: 20 });
      yield* onBeat(this.G);
    }
    this.body.setPose?.('stand');
  }
  /** Three rows of notes across the whole room, with a rest in the bar. Find the rest and stand in it. */
  *stave() {
    yield* this.cue([0, 2, 4, 5, 7, 9], 1.1);
    const walls = 1 + (this.movement > 1 ? 1 : 0) + (this.G.save?.data?.difficulty === 2 ? 1 : 0);
    let rest = null;
    for (let w = 0; w < walls; w++) {
      const at = this.bearing(0);
      const d = Math.max(9, at.d);
      const wide = 7; // notes to either side
      const gap = 1.25;
      // the rest is a few strides from where you are standing, and from the last one
      let k = Math.round((Math.random() < 0.5 ? -1 : 1) * rnd(2, 4));
      if (rest !== null && Math.abs(k - rest) < 2) k = -k;
      rest = k;
      _a.set(this.pos.x - Math.sin(at.yaw) * 2.4, 0, this.pos.z - Math.cos(at.yaw) * 2.4);
      const rx = Math.cos(at.yaw);
      const rz = -Math.sin(at.yaw);
      const dir = new THREE.Vector3(-Math.sin(at.yaw), 0, -Math.cos(at.yaw));
      for (let i = -wide; i <= wide; i++) {
        if (Math.abs(i - k) <= 1) continue;
        for (const y of [0.55, 1.35]) {
          _b.set(_a.x + rx * i * gap, this.floorY + y, _a.z + rz * i * gap);
          if (!this.mind.shotLine(_a.x, this.floorY + 2, _a.z, _b.x, _b.y, _b.z)) continue;
          this.G.combat.fire({
            from: _b,
            dir,
            speed: 8.2,
            dmg: 17,
            r: 0.24,
            team: this.team,
            by: this,
            kind: 'grand',
            look: 'stave',
            push: 4,
            life: 7,
          });
          this.mind.note?.('shot', this, true);
        }
      }
      this.tells.lane(_a.x + rx * k * gap, this.floorY, _a.z + rz * k * gap, at.yaw, 3.2, d + 4, 1, [0.4, 1, 0.8], 0.5);
      this.sound('grand_chord', { range: 120 });
      yield 1.5;
    }
    this.body.setPose?.('stand');
  }
  /** A bar of light right across the room, at the height of a head or of a shin. */
  *beam() {
    const M = this.mind;
    const passes = 1 + (this.movement > 1 ? 1 : 0);
    let way = Math.random() < 0.5 ? 1 : -1;
    for (let p = 0; p < passes; p++) {
      const high = Math.random() < 0.55;
      const half = 0.95;
      const mid = this.bearing(0).yaw;
      const base = this.floorY;
      const sec = 1.15 * M.skill.windup;
      this.body.setPose?.('play');
      this.sound(high ? 'grand_beam_high' : 'grand_beam_low', { range: 120 });
      let t = 0;
      yield (dt) => {
        t += dt;
        const k = clamp(t / sec);
        this._bar(mid - way * half, base, high, 0.02 + 0.03 * k, 0.25 + 0.6 * k * k, false, dt);
        return t >= sec;
      };
      const len = 2.5 * lerp(1, M.skill.windup, 0.6);
      t = 0;
      let hitIn = 0;
      yield (dt) => {
        t += dt;
        hitIn -= dt;
        const k = clamp(t / len);
        if (this._bar(mid + way * half * (2 * k - 1), base, high, 0.17, 1.4, hitIn <= 0, dt)) hitIn = 0.6;
        return t >= len;
      };
      this.G.fx?.beam?.('grand' + this.id, null);
      way = -way;
      yield 0.35;
    }
    this.body.setPose?.('stand');
  }
  /** Draw the bar at one angle; with `live`, hurt whoever it touches. True if it touched anybody. */
  _bar(yaw, base, high, w, alpha, live, dt) {
    const y = base + (high ? 1.45 : 0.42);
    _a.set(this.pos.x - Math.sin(yaw) * 1.7, y, this.pos.z - Math.cos(yaw) * 1.7);
    const h = this.L.phys.ray(_a.x, _a.y, _a.z, -Math.sin(yaw), 0, -Math.cos(yaw), 60, HIT.SHOT);
    const len = h ? h.t : 60;
    _b.set(_a.x - Math.sin(yaw) * len, y, _a.z - Math.cos(yaw) * len);
    this.tells.line(_a, _b, this.color, w, alpha);
    if (alpha > 1) {
      this.tells.line(_a, _b, HOT, w * 2.6, 0.35);
      this.tells.glint(_b, this.color, 1.1, 1);
      this.tells.glint(_a, this.color, 1.4, 1);
      this.G.fx?.beam?.('grand' + this.id, _a, _b, { color: 0xffb84d, w });
    }
    let hit = false;
    if (!live) return hit;
    each(this.G, this.team, this, (t) => {
      const dx = t.pos.x - this.pos.x;
      const dz = t.pos.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > len + 2 || d < 1.6) return;
      const off = Math.abs(angleDelta(yaw, Math.atan2(-dx, -dz))) * d;
      if (off > (t.radius || 0.35) + w + 0.1 + dt * d * 0.4) return;
      if (y < t.pos.y - 0.05 || y > t.pos.y + (t.height || 1.7)) return; // over it or under it
      hit = true;
      strike(this.G, t, { at: this.pos, dmg: 26, push: 5, kind: 'grand', by: this, team: this.team });
    });
    return hit;
  }
  /** One shoe comes down and the floor jumps. So should you. */
  *stamp(foot = Math.random() < 0.5 ? 0 : 1) {
    const M = this.mind;
    this.body.setPose?.('slam');
    this.sound('grand_lift', { range: 70 });
    const sec = this.body.SLAM_AT ?? 0.95;
    let t = 0;
    yield (dt) => {
      t += dt;
      this._foot(foot);
      this.tells.target(_q.x, _q.y, _q.z, 4.2, clamp(t / sec), this.color, 0.4 + 0.6 * (t / sec));
      return t >= sec;
    };
    this._foot(foot);
    const at = { x: _q.x, y: floorAt(this.L, _q), z: _q.z };
    this.sound('grand_step', { range: 120, vol: 1.3 });
    this.G.fx?.burst?.('stamp', at, { r: 4 });
    this.G.player.shake(clamp(1 - this.dist / 30));
    each(this.G, this.team, this, (f) => {
      if (Math.hypot(f.pos.x - at.x, f.pos.z - at.z) < 2.4) strike(this.G, f, { at, dmg: 34, push: 9, up: 4, by: this, team: this.team });
    });
    shockwave(M, {
      at,
      r0: 2.4,
      speed: 11.5,
      max: 19,
      dmg: 24,
      push: 7,
      up: 3.2,
      high: 0.85,
      color: this.color,
      by: this,
      team: this.team,
      kind: 'grand',
    });
    yield 0.75;
  }
  _foot(i) {
    if (this.body.foot) this.body.foot(_q, i);
    else _q.copy(this.pos);
    _q.y = this.pos.y;
    return _q;
  }
  *stamps() {
    yield* this.stamp(0);
    yield* this.stamp(1);
    if (this.G.save?.data?.difficulty === 2) yield* this.stamp(0);
  }

  /** It has to breathe. Everything loose leans toward it, the chests come open, and they stay open. */
  *breathe() {
    const M = this.mind;
    const P = this.G.player;
    const hard = this.G.save?.data?.difficulty ?? 1;
    this.stop();
    this.watch = true;
    this.body.setPose?.('inhale');
    this.sound('grand_breath', { range: 140 });
    this.tell('inhale');
    let t = 0;
    try {
      yield (dt) => {
        t += dt;
        const k = clamp(t / 1.7);
        for (let i = 0; i < 3; i++) if (this.chest[i] > 0) this.body.setChest?.(i, k * k);
        const d = this.distTo(P.pos) || 1;
        const pull = P.active && d < 26 && d > 4 ? 1.9 * Math.sin(Math.PI * k) : 0;
        P.wind.set(((this.pos.x - P.pos.x) / d) * pull, 0, ((this.pos.z - P.pos.z) / d) * pull);
        return t >= 1.7;
      };
      P.wind.set(0, 0, 0);
      this.open = true;
      this.watch = this.aiming = false; // planted: go round the side of it
      this.tell('open');
      this._teach();
      this.body.setPose?.('stand');
      // it holds its breath and plays quietly, one slow note at a time
      const till = M.time + (OPEN[hard] ?? 5.6);
      while (M.time < till) {
        yield 1.15;
        if (this.foe && this.see && M.time < till - 0.6) {
          const at = this.bearing(0);
          this.note(Math.floor(Math.random() * 10), at.yaw + rnd(-0.05, 0.05), at.d, { speed: 11 });
        }
      }
    } finally {
      P.wind.set(0, 0, 0);
      this.open = false;
      for (let i = 0; i < 3; i++) if (this.chest[i] > 0) this.body.setChest?.(i, 0);
    }
    this.sound('grand_shut', { range: 80 });
    this.tell('shut');
    yield 0.5;
  }
  /** For somebody who has not seen what the opening is for. */
  _teach() {
    this.breaths = (this.breaths || 0) + 1;
    if (this.breaths === 2 && this.hp >= this.maxHp) this.G.hud?.hint?.('Shoot its lungs while they are open', 3);
    else if (this.movement && !this.taught) {
      this.taught = true;
      this.G.hud?.hint?.('The other lungs are on its sides', 3);
    }
  }
  /** A chest has burst. */
  *kneel() {
    this.open = false;
    this.G.player.wind.set(0, 0, 0);
    this.G.fx?.beam?.('grand' + this.id, null);
    this.body.setPose?.('kneel');
    this.movement = Math.min(2, this.movement + 1);
    this.tell('kneel');
    this.G.combat.shots.forEach((s) => s.by === this && (s.life = Math.min(s.life, s.age + 0.1)));
    yield 2.2;
    if (this.o.calls !== false) this.call();
    yield 2.2;
    this.body.setPose?.('stand');
    this.sound('grand_rise', { range: 120 });
    this.tell(this.movement === 2 ? 'last' : 'rise');
    yield 1.4;
  }
  /** Metronomes, two of them, from the wings. */
  call() {
    const G = this.G;
    const marks = this.o.helpers || [];
    const ask = CALLS[G.save?.data?.difficulty ?? 1][this.movement - 1];
    const n = Math.min(ask, 4 - this.mind.men.filter((e) => e.kind === 'metronome').length);
    if (n <= 0) return;
    this.tell('call');
    this.sound('metronome_wind', { range: 90 });
    for (let i = 0; i < n; i++) {
      const m = marks[(i + this.movement * 2 - 2) % (marks.length || 1)] || this._wing(i);
      if (m) this.band.push(G.spawnEnemy('metronome', m, { group: this.group, hp: this.o.helperHp ?? 130 }));
    }
  }
  _wing(i) {
    const a = this.yaw + (i ? 1.9 : -1.9);
    const n = this.L.nav?.node(this.pos.x - Math.sin(a) * 7, this.pos.y, this.pos.z - Math.cos(a) * 7, 4);
    return n && { x: n.x, y: n.y, z: n.z, yaw: this.yaw };
  }
  gone() {
    this.G.player.wind?.set(0, 0, 0);
    this.G.fx?.beam?.('grand' + this.id, null);
  }
  onDown(hit) {
    super.onDown(hit);
    this.body.setPose?.('ruin');
    this.G.hud?.boss?.(null);
    disband(this.band);
    this.tell('down');
  }
}

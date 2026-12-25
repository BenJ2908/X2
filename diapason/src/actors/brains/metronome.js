// METRONOME. Fires on the beat and only on the beat, in patterns of two bars that it plays twice, so that by the second time
// you know them. The arm is soft at the ends of its swing, which is when it fires: hit it on the beat, not between.
import * as THREE from 'three';
import { Enemy } from './enemy.js';
import { rnd, until } from './job.js';
import { wide } from './squad.js';

/** Two bars of four. 0 rest, 1 one disc, 2 two either side, 3 a fan of three, 5 a wall of five with a door in it. */
const PATTERNS = [
  [1, 0, 1, 0, 1, 1, 1, 0],
  [1, 1, 0, 1, 1, 0, 1, 0],
  [3, 0, 0, 3, 0, 0, 1, 1],
  [1, 1, 1, 0, 0, 0, 5, 0],
  [2, 0, 1, 0, 2, 0, 1, 0],
  [5, 0, 0, 0, 1, 1, 1, 1],
];
const STEP = 0.105; // angle between neighbours in a fan
const _m = new THREE.Vector3();
const _d = new THREE.Vector3();

export class Metronome extends Enemy {
  initTimers() {
    super.initTimers();
    this.pattern = null;
    this.beat = 0;
    this.times = 0;
    this.woundDown = false;
    this.last = -1;
  }
  /** Is the arm at the end of its swing (or has it stopped altogether)? */
  get soft() {
    return this.woundDown || this.stunned || Math.abs(this.body.swing ?? 1) > 0.78;
  }
  armor(d, hit) {
    if (!this.soft) {
      if (hit.kind !== 'ring' && !hit.blast) this.G.fx?.burst?.('ping', hit.at || this.pos, { r: 0.3 });
      return d * 0.4;
    }
    this.sound('metronome_ping', { range: 40 });
    return d * (hit.part === 'head' || hit.part === 'tank' ? 1.5 : 1.25);
  }
  *fight() {
    const M = this.mind;
    this.body.onTock = (side, n) => this._tock(side, n);
    if (this.fresh) {
      this.fresh = false;
      this.watch = true;
      this.pose('alert');
      yield 0.8 * M.skill.react;
    }
    for (;;) {
      yield;
      const b = this.belief;
      if (!this.foe || !b?.known) return this.become('unaware');
      this.watch = true;
      const d = this.distTo(b.pos);
      const gone = b.ago(M.time);
      if (gone > 2.5 || d > 24) {
        if (gone > 9 && d < 4) b.told(this.foe.pos, M.time, 4);
        if (this.held) yield 0.5;
        else yield* this.go(b.pos, { near: 3, sec: 2, cost: wide, until: () => this.clear && this.dist < 20 });
        continue;
      }
      yield* this.play();
    }
  }
  /** One pattern, twice, then it runs down and has to be wound. */
  *play() {
    const M = this.mind;
    const hard = this.G.save?.data?.difficulty ?? 1;
    let i = Math.floor(Math.random() * Math.min(PATTERNS.length, 3 + hard * 2));
    if (i === this.last) i = (i + 1) % PATTERNS.length;
    this.last = i;
    try {
      this.aiming = true;
      this.pose('alert');
      this.sound('metronome_wind', { range: 40 });
      yield 0.8;
      this.pattern = PATTERNS[i];
      this.beat = -1; // starts on the next beat
      this.times = hard === 2 ? 3 : 2;
      M.note?.('pattern', this, i);
      // it drifts about a little while it plays
      while (this.pattern && !this.down) {
        const n = !this.held && M.cover.ground(this, this.belief.eye, { r: rnd(1.5, 3), min: 8, max: 18 });
        if (n) yield* this.go(n, { gun: true, near: 0.5, sec: 2.2, cost: wide, until: () => !this.pattern });
        else yield until(() => !this.pattern, 1);
        yield;
      }
    } finally {
      this.pattern = null;
    }
    this.aiming = false;
    this.woundDown = true;
    try {
      this.stop();
      yield Math.max(2.2, this.pose('wind') || 0) * Math.min(1.2, M.skill.rest);
    } finally {
      this.woundDown = false;
    }
  }
  _tock(side) {
    if (this.down || this.dead || this.state !== 'fighting') return;
    if (this.dist < 30) this.sound('metronome_tick', { range: 30, rate: side > 0 ? 1 : 0.94 });
    const p = this.pattern;
    if (!p) return;
    this.beat++;
    if (this.beat >= p.length) {
      this.beat = 0;
      if (--this.times <= 0) {
        this.pattern = null;
        return;
      }
    }
    const k = p[this.beat];
    if (k && this.clear && !this.stunned) this._volley(k, side);
    else if (!k) this.tells.glint(this.gunPoint(_m), this.color, 0.25, 0.6);
  }
  _volley(k, side) {
    const G = this.G;
    const M = this.mind;
    const f = this.foe;
    const g = this.gun;
    this.gunPoint(_m);
    const q = f.eye;
    const v = f.isPlayer ? M.prey.vel : f.vel;
    const lead = (M.skill.lead * _m.distanceTo(q)) / g.speed;
    _d.set(q.x + v.x * lead - _m.x, q.y - 0.4 - _m.y, q.z + v.z * lead - _m.z).normalize();
    const yaw = Math.atan2(_d.x, _d.z);
    const flat = Math.hypot(_d.x, _d.z);
    const hole = k === 5 ? (Math.random() < 0.5 ? 1 : 3) : -1; // never the middle one: you have to move
    const from = k === 2 ? [-1.1, 1.1] : k === 1 ? [0] : k === 3 ? [-1.4, 0, 1.4] : [-2, -1, 0, 1, 2];
    from.forEach((o, i) => {
      if (i === hole) return;
      const a = yaw + o * STEP;
      G.combat.fire({
        from: _m,
        dir: new THREE.Vector3(Math.sin(a) * flat, _d.y, Math.cos(a) * flat),
        speed: g.speed,
        dmg: g.dmg,
        team: this.team,
        by: this,
        kind: 'metronome',
        r: 0.1,
        push: 2,
        life: 3,
      });
    });
    this.body.play?.('fire');
    G.fx?.muzzle?.(_m, _d, 'metronome');
    this.sound('shot_metronome', { range: 60, rate: side > 0 ? 1 : 0.94 });
    this.tells.glint(_m, this.color, 0.6, 1.2);
    this.shots = (this.shots || 0) + 1;
    M.note?.('shot', this, true);
  }
  gone() {
    this.pattern = null;
    if (this.body) this.body.onTock = null;
  }
}

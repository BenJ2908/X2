// TIMPANIST. Two mortars on a harness. Walks shells toward where you are standing, one stride at a time, so the place to be is
// where the last one landed. Come close and it stamps. While it winds the mortars it can do neither.
import { Enemy } from './enemy.js';
import { rnd, until } from './job.js';
import { PRIO } from './voice.js';
import { clamp, lerp } from '../../core/util.js';
import { shell, shockwave, floorAt } from './hazards.js';
import { wide } from './squad.js';

const FLIGHT = 1.55;

export class Timpanist extends Enemy {
  initTimers() {
    super.initTimers();
    this.volleyAt = rnd(0.6, 2);
    this.stampAt = 0;
    this.winding = false;
    this.turnBarrel = 0;
  }
  /** Winding, it is wide open; its harness takes the edge off the rest of the time. The springs on its back never like it. */
  armor(d, hit) {
    if (hit.part === 'tank') return d * 2;
    return this.winding ? d * 1.35 : d * 0.8;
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
      const d = this.distTo(b.pos);
      const gone = b.ago(M.time);
      this.watch = true;
      if (this.see && d < 5.2 && this.t > this.stampAt) yield* this.stamp();
      else if (this.t > this.volleyAt && d > 7 && gone < 7) {
        if (yield* this.waitTurn(1.2, 'big')) yield* this.barrage();
      } else yield* this.shift(d, gone);
    }
  }
  /** Keep a gun's length away, without hurry. */
  *shift(d, gone) {
    const M = this.mind;
    const b = this.belief;
    if (this.held) {
      yield 0.4;
      return;
    }
    if (gone > 7) {
      if (this.wary && gone > 12) return this.become('searching');
      if (d < 4) b.told(this.foe.pos, M.time, 5);
      yield* this.go(b.pos, { near: 3, cost: wide, sec: 2.5, until: () => this.see });
      return;
    }
    yield until(() => M.think(), 0.4);
    const n = M.cover.ground(this, b.eye, {
      r: rnd(2.5, 5),
      min: 12,
      max: 24,
      score: (q) => Math.abs(Math.hypot(q.x - b.pos.x, q.z - b.pos.z) - 16) * 0.4,
    });
    if (n) yield* this.go(n, { gun: true, near: 0.6, sec: 2.6, cost: wide, until: () => this.t > this.volleyAt });
    else yield 0.5;
  }

  /** Five in a row, each one nearer. */
  *barrage() {
    const M = this.mind;
    const n = [4, 5, 6][this.G.save?.data?.difficulty ?? 1] ?? 5;
    try {
      this.stop();
      this.aiming = this.watch = true;
      M.note?.('barrage', this);
      M.voice.say(this, 'mortar', PRIO.warning);
      this.sound('timpanist_roll', { range: 70 });
      let t = 0;
      const sec = 1.05 * M.skill.windup;
      yield (dt) => {
        t += dt;
        this.tells.glint(this.barrel(0), this.color, 0.25 + 0.35 * (t / sec), 0.7);
        this.tells.glint(this.barrel(1), this.color, 0.25 + 0.35 * (t / sec), 0.7);
        return t >= sec;
      };
      // from one side, well short, toward the feet
      const b = this.belief;
      const a = Math.atan2(this.pos.x - b.pos.x, this.pos.z - b.pos.z) + rnd(-0.9, 0.9);
      const x0 = b.pos.x + Math.sin(a) * 7.5;
      const z0 = b.pos.z + Math.cos(a) * 7.5;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1);
        const at = { x: lerp(x0, b.pos.x, k) + rnd(-0.4, 0.4), y: b.pos.y, z: lerp(z0, b.pos.z, k) + rnd(-0.4, 0.4) };
        at.y = floorAt(this.L, at);
        this.fire(at);
        yield rnd(0.46, 0.56) * (0.6 + 0.4 * M.skill.windup);
      }
      yield 0.3;
    } finally {
      this.lower();
      this.volleyAt = this.t + rnd(4, 6) * M.skill.rest;
      M.done(this, 1);
    }
    yield* this.wind();
  }
  barrel(i) {
    const p = (this._b ||= [this.pos.clone(), this.pos.clone()])[i];
    if (this.body.muzzle) this.body.muzzle(p, i);
    else {
      const r = this.yaw - Math.PI / 2;
      const s = i ? -0.34 : 0.34;
      p.set(this.pos.x - Math.sin(r) * s, this.pos.y + 1.95, this.pos.z - Math.cos(r) * s);
    }
    return p;
  }
  fire(at) {
    const i = (this.turnBarrel ^= 1);
    const p = this.barrel(i).clone();
    shell(this, p, at, { sec: FLIGHT * lerp(1, this.mind.skill.windup, 0.5), r: 2.7, dmg: 36, push: 7.5 });
    this.G.fx?.muzzle?.(p, { x: 0, y: 1, z: 0 }, 'mortar');
    this.sound('shot_mortar', { range: 80 });
    this.body.play?.('fire');
    this.shots = (this.shots || 0) + 1;
  }
  /** Both hands busy. Now would be good. */
  *wind() {
    this.winding = true;
    try {
      this.sound('reload_mortar', { range: 34 });
      yield Math.max(1.9, this.pose('reload') || 0) * this.mind.skill.rest;
    } finally {
      this.winding = false;
    }
  }
  *stamp() {
    const M = this.mind;
    this.stop();
    this.sound('stamp_wind', { range: 30 });
    this.pose('stamp');
    let t = 0;
    const sec = 0.8 * M.skill.windup;
    yield (dt) => {
      t += dt;
      const k = clamp(t / sec);
      this.crouch = k < 0.7 ? k / 0.7 : 0;
      this.tells.target(this.pos.x, this.pos.y, this.pos.z, 5.5, k, this.color, 0.3 + 0.5 * k);
      return t >= sec;
    };
    this.crouch = 0;
    this.sound('stomp', { range: 50 });
    this.G.fx?.burst?.('stamp', this.pos, { r: 2 });
    this.G.player.shake(clamp(0.8 - this.dist / 16));
    M.note?.('stamp', this);
    shockwave(M, {
      at: this.pos,
      speed: 10,
      max: 6.5,
      dmg: 24,
      push: 8,
      up: 3.4,
      high: 0.7,
      color: this.color,
      by: this,
      team: this.team,
      kind: 'stamp',
    });
    this.stampAt = this.t + rnd(3, 4.5) * M.skill.rest;
    yield 0.8;
  }
}

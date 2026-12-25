// DAMPER. A felt bell on pistons that walks up and stands beside you, and there is no sound any more: no Ring, no music, no
// hearing them come. Bullets sink into it. Before each beat of silence it has to open its eye, and that it does not like.
import { Enemy } from './enemy.js';
import { rnd } from './job.js';
import { clamp, damp } from '../../core/util.js';
import { PRIO } from './voice.js';
import { each, strike } from './hazards.js';
import { wide } from './squad.js';

const RADIUS = 4.5; // nine metres across
const EDGE = [0.3, 0.42, 0.8];

export class Damper extends Enemy {
  initTimers() {
    super.initTimers();
    this.fieldOn = false;
    this.fieldR = this.o.field ?? RADIUS;
    this.fieldK = 0; // 0..1, how far the field has spread
    this.pulseAt = 0;
    this.swell = 0;
  }
  within(p) {
    const r = this.fieldR * this.fieldK;
    return Math.hypot(p.x - this.pos.x, (p.y - this.pos.y - 1) * 0.8, p.z - this.pos.z) < r;
  }
  /** Felt eats two thirds of everything. The eye does not. */
  armor(d, hit) {
    return hit.part === 'head' ? d : d * (hit.blast ? 0.8 : 0.42);
  }
  switchOn(on) {
    if (this.fieldOn === on) return;
    this.fieldOn = on;
    const F = this.mind.fields;
    if (on) F.push(this);
    else if (F.includes(this)) F.splice(F.indexOf(this), 1);
    if (on) this.hum = this.G.audio?.loop?.('damper' + this.id, 'damper_hum', this.pos, { range: 22, vol: 0.9 });
    else {
      this.hum?.stop?.(0.6);
      this.hum = null;
    }
  }
  *fight() {
    const M = this.mind;
    if (this.fresh) {
      this.fresh = false;
      this.watch = true;
      this.pose('alert');
      yield 0.6 * M.skill.react;
    }
    this.switchOn(true);
    this.pulseAt = this.t + rnd(3, 4.5);
    for (;;) {
      yield;
      const b = this.belief;
      if (!this.foe || !b?.known) return this.become('unaware');
      this.watch = true;
      const d = this.distTo(b.pos);
      if (this.t > this.pulseAt && d < this.fieldR * 0.92) {
        yield* this.pulse();
        continue;
      }
      if (b.ago(M.time) > 8 && d < 3) b.told(this.foe.pos, M.time, 4);
      if (this.held || d < this.fieldR * 0.5) yield 0.25;
      else yield* this.go(b.pos, { near: this.fieldR * 0.42, cost: wide, sec: 1.2, until: () => this.distTo(b.pos) < this.fieldR * 0.45 });
    }
  }
  /** Open the eye, draw everything in, let go. */
  *pulse() {
    const M = this.mind;
    try {
      this.stop();
      this.aiming = true;
      this.sound('damper_draw', { range: 30, rate: 1 / M.skill.windup });
      M.note?.('pulse', this);
      let t = 0;
      const sec = 0.85 * M.skill.windup;
      yield (dt) => {
        t += dt;
        this.swell = clamp(t / sec);
        this.tells.glint(this.gunPoint(this._g || (this._g = this.pos.clone())), this.color, 0.4 + 0.5 * this.swell, 0.6);
        return t >= sec;
      };
      const dur = this.pose('pulse') || 1.3;
      yield this.body.PULSE_AT ?? 0.62;
      this.sound('damper_pulse', { range: 50 });
      this.swell = 1.8;
      each(this.G, this.team, this, (f) => {
        if (this.within(f.eye)) strike(this.G, f, { at: this.pos, dmg: 17, push: 4.5, kind: 'damper', by: this, team: this.team });
      });
      if (this.within(this.G.player.eye)) M.blind(0.22);
      yield Math.max(0.2, dur - 0.62) + 1.1 * M.skill.rest; // the eye stays open: now
    } finally {
      this.aiming = false;
      this.pulseAt = this.t + rnd(4.2, 6.5) * M.skill.rest;
    }
  }
  every(dt) {
    this.fieldK = damp(this.fieldK, this.fieldOn && !this.stunned ? 1 : this.fieldOn ? 0.35 : 0, 2.2, dt);
    this.swell = Math.max(0, this.swell - dt * 1.1);
    if (this.fieldK < 0.02) return;
    const r = this.fieldR * this.fieldK * (1 - 0.05 * clamp(this.swell));
    const k = 0.8 + 0.5 * this.swell;
    this.tells.dome(this.pos.x, this.pos.y, this.pos.z, r, EDGE, Math.min(1, this.fieldK * k));
    this.tells.edge(this.pos.x, this.pos.y, this.pos.z, r, EDGE, 0.55 * k);
    this.hum?.set?.({ pos: this.pos, vol: 0.7 + 0.3 * this.swell });
  }
  onHurt(hit, d) {
    super.onHurt(hit, d);
    if (hit.part === 'head' && d > 30) this.stagger(1.2);
  }
  gone() {
    this.switchOn(false);
  }
  *arrive() {
    yield* super.arrive();
    if (this.state === 'fighting') this.mind.voice.say(this, 'damper', PRIO.chatter);
  }
}

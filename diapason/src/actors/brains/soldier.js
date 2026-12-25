// People with rifles. They find cover, lean out, shoot, get down again, move when it stops being cover, and carry out what
// the squad decides (squad.js). Hushes and vergers differ in their numbers, their manners and their `special()` tricks.
import { Enemy, markOf } from './enemy.js';
import { until, rnd, chance } from './job.js';
import { PRIO } from './voice.js';
import { sneaking } from './squad.js';
import { throwCharge, strike } from './hazards.js';
import * as calm from './calm.js';

export class Soldier extends Enemy {
  initTimers() {
    super.initTimers();
    this.nest = null; // the hiding place it has reserved
    this.stay = 3; // how many times it will use it
    this.ran = false; // has fallen back once
    this.shoveAt = 0;
    this.lostAt = 0;
  }

  // ---- places --------------------------------------------------------------------------------
  takeSpot(s) {
    this.leaveSpot();
    this.nest = s;
    s.c.by = this;
  }
  leaveSpot() {
    if (this.nest?.c.by === this) this.nest.c.by = null;
    this.nest = null;
  }
  /** Extra cost of standing at c: room from colleagues, but not too far from a partner. */
  crowd(c) {
    let s = 0;
    for (const o of this.mind.men) {
      if (o === this || o.team !== this.team) continue;
      const q = o.nest || o.pos;
      const d = Math.hypot(q.x - c.x, q.z - c.z);
      if (d < 3.4) s += (3.4 - d) * 2.4;
      if (o === this.buddy && d > 3 && d < 8) s -= 2;
    }
    return s;
  }
  /** Crouched behind something and still in somebody's sights. */
  exposed() {
    return this.crouch > 0.5 && this.see && this.clear;
  }
  /** The first place it hides can be chosen for it, with cover: mark. */
  _firstCover() {
    if (this.led || !this.o.cover) return null;
    this.led = true;
    return this.findCover({ from: markOf(this.G, this.o.cover), reach: 4, min: 3, max: 45, within: null });
  }
  findCover(o = {}) {
    const S = this.spec;
    return this.mind.cover.pick(this, this.belief.eye, {
      reach: this.held ? this.held.r + 8 : 15,
      min: S.near,
      max: S.far,
      want: S.want,
      within: this.held,
      score: (c) => this.crowd(c),
      ...o,
    });
  }

  // ---- the fight, one decision at a time ----------------------------------------------------------
  *fight() {
    if (this.fresh) {
      this.fresh = false;
      yield* this.react();
    }
    for (;;) {
      yield;
      const b = this.belief;
      if (!this.foe || !b?.known) return this.become(this.wary ? 'searching' : 'unaware');
      if (yield* this.special()) continue;
      const gone = b.ago(this.mind.time);
      if (this.order) yield* this.obey();
      else if (this.place) yield* this.drill();
      else if (this.gun.mag && this.mag <= 0) yield* this.reload();
      else if (gone > (this.wary ? 5 : 3.5)) yield* this.hunt(gone);
      else if (!this.ran && !this.held && this.hp < this.maxHp * 0.42) yield* this.fallBack();
      else if (this.see && this.dist < 2.7 && this.mind.time > this.shoveAt) yield* this.shove();
      else if (!this.nest || this.nest.bad || this.nest.uses >= this.stay || this.nest.tooClose) yield* this.settle();
      else yield* this.peek();
    }
  }
  /** Override: something only this kind does. Return true if it did it. */
  // eslint-disable-next-line require-yield
  *special() {
    return false;
  }

  *react() {
    yield* super.react();
    if (this.o.arrest) yield* this.arrest();
    else if (this.wary && !this.mind.alarmed && this.dist > 5) yield* calm.alarm(this);
  }
  /** They would rather you came quietly: guns up, a chance to run, then the bell. */
  *arrest() {
    const M = this.mind;
    const cell = this.foe?.isPlayer ? this.L.custody : null; // somewhere to put you: world/custody.js
    const good = cell?.watch();
    this.G.events.emit('arrest', { actor: this });
    try {
      this.aiming = true;
      if (good) yield until(() => !good() || this.hurtAgo < 0.5, 2.2);
      else yield until(() => this.dist < 3 || this.hurtAgo < 0.5, 2.6 * M.skill.react);
    } finally {
      this.lower();
    }
    if (good?.() && this.hurtAgo > 0.5) {
      M.voice.say(this, 'calm', PRIO.warning);
      void cell.take(this);
      yield 3;
      return;
    }
    if (!M.alarmed && this.dist > 3) yield* calm.alarm(this);
  }

  // ---- cover -------------------------------------------------------------------------------------------
  /** Choose a place and get to it. */
  *settle() {
    const M = this.mind;
    this.leaveSpot();
    this.act = 'think';
    yield until(() => M.think(), 0.6);
    const spot = this._firstCover() || this.findCover();
    if (!spot) return yield* this.skirmish();
    this.takeSpot(spot);
    this.stay = Math.round(rnd(1.6, 4.4));
    M.note?.('cover', this);
    yield* this.dash(spot);
    if (this.nest !== spot) return undefined;
    this.watch = true;
    this.crouch = 1;
    if (this.distTo(spot) > 1) spot.bad = true;
    return undefined;
  }
  /** Get there: gun forward if it is near, otherwise at a run, with a burst on the way if there is anything to shoot at. */
  *dash(p, o = {}) {
    const d = this.distTo(p);
    this.crouch = 0;
    this.watch = d < 5;
    if (d > 3) this.hands.start('snap', this.snap());
    try {
      return yield* this.go(p, { run: d > 2.5, gun: d < 5, near: 0.2, sec: 10, ...o });
    } finally {
      this.hands.stop();
    }
  }
  /** Shooting while the legs carry on. Turns side-on and slows down for it, which is when to hit back. */
  *snap() {
    const M = this.mind;
    const g = this.gun;
    yield rnd(0.05, 0.3);
    while (!g.mag || this.mag > 0) {
      try {
        yield () => {
          if (this.clear && this.dist > 3) return M.ask(this);
          M.done(this, 0); // nothing to shoot at after all: let somebody else
          return false;
        };
        this.strafe = true;
        this.slow = 0.62;
        yield* this.raise(g.ready * 0.9);
        yield* this.burst(Math.round(rnd(g.burst[0] * 0.7, g.burst[1] * 0.8)));
      } finally {
        this.strafe = false;
        this.lower();
        M.done(this, rnd(0.6, 1.2));
      }
      yield rnd(0.2, 0.6);
    }
  }
  /** Down, a breath, up, shoot, down. */
  *peek() {
    const M = this.mind;
    const s = this.nest;
    const b = this.belief;
    this.crouch = 1;
    this.watch = true;
    this.aiming = false;
    s.uses++;
    this.act = 'down';
    const nerve = this.spec.nerve ?? 1;
    yield until(() => this.exposed() || this.order, (rnd(0.3, 1) * M.skill.rest) / nerve + this.pinned * 0.8);
    if (this.exposed()) return yield* this.flanked();
    if (this.dist < this.spec.near * 0.6 && this.see) s.tooClose = true;
    this.act = 'ask';
    yield until(() => M.ask(this) || this.exposed() || this.order || this.place, 2.8);
    if (this.exposed()) return yield* this.flanked();
    if (this.token !== 'gun') return undefined;
    try {
      this.crouch = 0;
      if (s.step) yield* this.go(s.step, { gun: true, near: 0.12, sec: 1.1, direct: true });
      else yield 0.14;
      this.senseIn = 0;
      yield until(() => this.clear, 0.3);
      if (this.clear) yield* this.attack();
      else if (b.ago(M.time) > 6) return undefined;
      else if (chance(0.35)) yield* this.attack({ blind: true });
      else yield* this.overwatch();
    } finally {
      this.lower();
      M.done(this, rnd(0.7, 1.5));
    }
    if (s.step && this.nest === s) yield* this.go(s, { gun: true, near: 0.15, sec: 1.1, direct: true });
    if (this.nest === s) this.crouch = 1;
    return undefined;
  }
  /** Raise, burst, a beat of follow-through. blind: at where the foe was last. */
  *attack(o = {}) {
    const g = this.gun;
    yield* this.raise(o.ready);
    const n = Math.round(rnd(g.burst[0], g.burst[1])) + (o.more || 0);
    yield* this.burst(n, g.gap, { miss: o.blind });
    yield 0.16;
  }
  /** Gun up on the place they went behind. Whoever comes out of it gets a shorter warning than usual. */
  *overwatch() {
    const M = this.mind;
    M.done(this, 0); // somebody else may shoot meanwhile
    this.act = 'hold';
    this.aiming = this.watch = true;
    M.note?.('hold', this);
    yield until(() => (this.clear && M.ask(this)) || this.order, rnd(1.2, 2.8));
    if (this.token === 'gun') yield* this.attack({ ready: this.gun.ready * 0.75 });
  }
  /** Somebody has a clear shot at this hiding place. */
  *flanked() {
    const M = this.mind;
    this.nest.bad = true;
    M.note?.('flanked', this);
    M.voice.say(this, 'flanked', PRIO.chatter);
    // shoot back if that is allowed right now, otherwise just go
    if (chance(0.55) && M.ask(this)) {
      try {
        yield* this.attack({ ready: this.gun.ready * 0.8 });
      } finally {
        this.lower();
        M.done(this, rnd(0.5, 1));
      }
    } else yield 0.12;
  }

  // ---- no cover to be had ----------------------------------------------------------------------------------
  *skirmish() {
    const M = this.mind;
    const b = this.belief;
    const S = this.spec;
    if (!this.see) {
      // come round until there is something to shoot at
      this.watch = this.dist < 14;
      yield* this.go(b.pos, { run: true, near: 3, sec: 3.5, until: () => this.clear && this.dist < S.far });
      return;
    }
    this.watch = true;
    if (M.ask(this) || (yield* this.waitTurn(0.35))) {
      this.crouch = chance(0.45) ? 1 : 0;
      try {
        yield* this.attack();
      } finally {
        this.lower();
        this.crouch = 0;
        M.done(this, rnd(0.8, 1.6));
      }
    }
    yield until(() => M.think(), 0.4);
    const n = M.cover.ground(this, b.eye, { r: rnd(2.5, 5.5), min: S.near, max: S.far, within: this.held, score: (c) => this.crowd(c) });
    if (n) yield* this.go(n, { gun: true, run: true, near: 0.4, sec: 2.4 });
    else yield rnd(0.2, 0.5);
  }
  *reload() {
    const M = this.mind;
    if (this.nest && !this.nest.bad) this.crouch = 1;
    else yield* this.settle();
    this.aiming = false;
    if (chance(0.5)) M.voice.say(this, 'reload', PRIO.news);
    const sec = Math.max(1.2, this.pose('reload') || 1.6);
    this.sound('reload_' + (this.gun.sound || this.gun.kind), { range: 20 });
    yield sec;
    this.mag = this.gun.mag;
  }
  *fallBack() {
    const M = this.mind;
    this.ran = true;
    this.leaveSpot();
    yield until(() => M.think(), 0.4);
    const spot = this.findCover({ reach: 20, min: Math.max(9, this.dist + 1), max: 40, want: this.dist + 8 });
    if (!spot) return;
    M.note?.('back', this);
    M.voice.say(this, 'back', PRIO.news);
    this.takeSpot(spot);
    this.stay = 5;
    yield* this.dash(spot, { sec: 7 });
    this.crouch = 1;
    this.watch = true;
    yield until(() => this.exposed(), rnd(1.2, 2.2));
  }
  /** Too close for a rifle: a push with the butt of it. */
  *shove() {
    const M = this.mind;
    const G = this.G;
    this.crouch = 0;
    this.watch = true;
    this.stop();
    this.pose('melee');
    this.sound('shove_wind', { range: 16 });
    yield 0.4 * M.skill.windup;
    const f = this.foe;
    if (f && !f.down && this.distTo(f.pos) < 2.2 && this.facing(f.pos, 0.8)) {
      strike(G, f, { at: this.pos, dmg: this.spec.shove ?? 13, push: 5, kind: 'melee', by: this, team: this.team });
      this.sound('shove_hit', { range: 20 });
    }
    yield 0.5;
    this.shoveAt = M.time + rnd(1.8, 3);
    if (this.nest) this.nest.bad = true;
  }

  // ---- lost them -----------------------------------------------------------------------------------------------
  /** One goes to look where the foe was last seen; the others keep a gun on the place. */
  *hunt(gone) {
    const M = this.mind;
    const b = this.belief;
    if (gone > 5 && M.time > this.lostAt) {
      this.lostAt = M.time + 14;
      M.voice.say(this, 'lost', PRIO.news);
    }
    const nearer = M.men.some((o) => o !== this && o.team === this.team && o.foe === this.foe && o.hunting && o.distTo(b.pos) < 30);
    if (nearer && gone < 12) {
      // cover the door
      if (!this.nest || this.nest.bad) yield* this.settle();
      this.watch = true;
      yield until(() => this.see || this.order, rnd(0.8, 1.6));
      return;
    }
    this.hunting = true;
    try {
      this.leaveSpot();
      this.crouch = 0;
      this.watch = this.distTo(b.pos) < 9;
      const found = () => this.see;
      yield* this.go(b.pos, { run: this.distTo(b.pos) > 9, gun: this.watch, near: 1.4, sec: 9, until: found });
      if (this.see) return;
      this.watch = false;
      yield* calm.lookAbout(this, 1.1);
      const p = !this.see && M.cover.nook(this, b.pos, 8);
      if (p) {
        try {
          yield* this.go(p, { run: true, near: 0.7, sec: 5, until: found });
        } finally {
          if (p.by === this) p.by = null;
        }
      }
      if (this.see) return;
      if (this.wary) return this.become('searching');
      calm.hunch(this);
    } finally {
      this.hunting = false;
    }
  }

  // ---- orders ------------------------------------------------------------------------------------------------------
  *obey() {
    const o = (this.errand = this.order);
    this.order = null;
    try {
      if (o.type === 'flank') yield* this.goRound(o);
      else if (o.type === 'push') yield* this.press();
      else if (o.type === 'cover') yield* this.coverFire();
      else if (o.type === 'lob') yield* this.toss();
    } finally {
      this.errand = null;
      this.lower();
      this.mind.done(this, rnd(0.5, 1));
    }
  }
  *goRound(o) {
    const M = this.mind;
    this.leaveSpot();
    this.crouch = 0;
    this.watch = false;
    if (!this.alone && this.pose('point')) yield 0.25;
    if (!this.belief) return; // while it was pointing there stopped being anybody to go round (a film, a crane)
    const ok = yield* this.go(o, { run: true, near: 0.6, sec: 15, cost: sneaking(this.belief), until: () => this.see && this.dist < 5 });
    this.watch = true;
    if (!ok) return;
    M.note?.('round', this);
    if ((yield* this.waitTurn(2)) && this.clear) yield* this.attack({ more: 1 });
    this.lower();
  }
  *press() {
    const M = this.mind;
    yield until(() => M.think(), 0.4);
    const spot = this.findCover({ reach: 16, min: 3.5, max: Math.max(6, this.dist - 2.5), want: 6 });
    if (!spot) return;
    this.takeSpot(spot);
    this.stay = 3;
    yield* this.dash(spot);
    this.watch = true;
    if (this.see && (yield* this.waitTurn(0.5))) yield* this.attack();
  }
  /** Keep their head down while a friend moves. Mostly noise, and meant to be. */
  *coverFire() {
    const M = this.mind;
    if (!(yield* this.waitTurn(1.5))) return;
    M.voice.say(this, 'cover', PRIO.news);
    this.crouch = 0;
    if (this.nest?.step) yield* this.go(this.nest.step, { gun: true, near: 0.15, sec: 1, direct: true });
    yield* this.raise();
    yield* this.burst(Math.min(this.mag, 7), this.gun.gap * 1.25, { miss: true });
    if (this.nest) this.crouch = 1;
  }
  /** Something round and polite, over the top of whatever you are behind. */
  *toss() {
    const M = this.mind;
    const at = { ...this.belief.anchor };
    if (this.lobs <= 0) return;
    this.crouch = 0;
    this.stop();
    this.face(at);
    this.sound('charge_pull', { range: 34 });
    this.watch = true;
    const hand = this.eye.clone();
    let t = 0;
    const sec = 0.75 * M.skill.windup;
    yield (dt) => {
      t += dt;
      hand.set(this.pos.x - Math.sin(this.yaw - 0.9) * 0.35, this.pos.y + 1.75, this.pos.z - Math.cos(this.yaw - 0.9) * 0.35);
      this.tells.glint(hand, this.color, 0.3 + 0.3 * (t / sec), 0.8);
      return t >= sec;
    };
    this.pose('throw');
    yield 0.18;
    this.lobs--;
    throwCharge(this, at, { ...this.spec.charge });
    M.note?.('threw', this);
    yield 0.45;
  }

  // ---- in the line (vergers) --------------------------------------------------------------------------------------------
  get line() {
    return this.spec.drilled && !this.held ? this.mind.lines.get(this.group || this.team) : null;
  }
  /** Where the line wants it, or null. */
  get place() {
    return this.line?.slot(this) || null;
  }
  *drill() {
    const l = this.line;
    const s = this.place;
    this.leaveSpot();
    this.watch = true;
    if (this.distTo(s) > 0.55) {
      this.crouch = 0;
      yield* this.dash(s, { near: 0.25, sec: 6, until: () => this.place !== s });
      return;
    }
    this.crouch = l.kneels(this) ? 1 : 0;
    if (!l.shoots(this)) {
      yield 0.1;
      return;
    }
    try {
      yield* this.raise(l.presentFor / this.mind.skill.windup, true);
      yield until(() => l.fires(this), 3);
      yield* this.burst(1, 0, { dmg: this.gun.volley, sure: 1.5 });
      yield 0.3;
    } finally {
      this.lower();
    }
    yield until(() => !l.shoots(this), 1.5);
  }
}

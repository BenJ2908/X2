// Two pieces about one other cutter each.
//   chase    (dissent) Captain Stroud sits sixty metres behind you, exactly as laid down. She can follow anything you do that is
//            in the book. The book has nothing in it about standing on the brake.
//   quarry   (loyal) Obuya is flying. He has never flown. There comes a moment when he is in the middle of the glass, and you
//            may take the shot, or not.
import * as THREE from 'three';
import { clamp, damp } from '../../../core/util.js';
import { makeShip } from '../../../gfx/ships.js';
import { Piece } from './base.js';

const V = new THREE.Vector3();
const W = new THREE.Vector3();
const TAIL = -66;

/** The place in the lane at `a` metres ahead of the boat, `x`, `y` off the middle. */
const slot = (F, a, x, y, out) => {
  const z = F.boat.pos.z - a;
  F.leg.lane.at(z, out);
  out.x += x;
  out.y += y;
  return out;
};

class Duel extends Piece {
  _ship(kind) {
    const { F } = this;
    const s = makeShip(F.G, kind, { outside: true, bd: F.stage.bd, fine: true });
    s.haze(5200);
    s.burn(0.7);
    s.root.visible = false;
    s.root.scale.setScalar(1.5); // a little larger than life, to be worth looking at
    F.stage.scene.add(s.root);
    F.fx.beams.push((this.fires = (fx) => this._fires(fx)));
    return s;
  }
  /** Two engines, bright enough to follow through a city. */
  _fires(fx) {
    if (!this.ship.root.visible) return;
    const k = 0.35 + 0.65 * (this.ship._burnTo ?? 1);
    for (const n of ['exhaustL', 'exhaustR']) {
      if (n === 'exhaustL' && this.loose) continue;
      this.ship.hard[n].getWorldPosition(V);
      fx._glow(V, 0, 0, 0, 2.1 * k, 4.2 * k, 1.9 * k, 0.7 * k, 1.1, 0.004);
    }
  }
  get done() {
    return this.over;
  }
  /** The walls end before the chase does: this far short of the end it goes on from the beginning, through a bank of dust. Early,
   * while nothing is happening; at the last moment, if something is. */
  get round() {
    return this._calm ? 3600 : 450;
  }
  /** When it is over there is nothing to wait for. */
  get exit() {
    return this.over ? 1e9 : this.p.z1;
  }
  dispose() {
    const { beams } = this.F.fx;
    if (beams.includes(this.fires)) beams.splice(beams.indexOf(this.fires), 1);
    this.ship?.dispose();
    this.loose?.removeFromParent();
  }
}

export class Chase extends Duel {
  static plan(o) {
    const w = o.width * 0.12;
    return {
      len: o.len || 6400,
      path: [[0, 40, 0.06], [-w, 90, 0.2], [w * 1.3, 20, 0.34], [w * 0.4, -90, 0.48], [-w * 1.4, -30, 0.62], [0, 60, 0.76], [w, 10, 0.9], [0, 0, 1]],
      w: 40,
    }; // prettier-ignore
  }
  furnish() {
    this.ship = this._ship('vcutter');
    this.over = false;
    this.half = 0;
    this.hp = this.full = 22;
  }
  enter(first) {
    const { F } = this;
    if (this.over) return;
    this.t = 0;
    F.foes.clear();
    this.ship.root.visible = true;
    this.f = F.foes.spawn('verger', {
      body: this.ship,
      a: TAIL - 160,
      hp: 99,
      name: 'Stroud',
      brain: (f, dt) => this._fly(f, dt),
      k: { w: 2.6, pull: 260, r: 5.2, s: 1 },
    });
    this.f.onDown = () => false;
    this.f.hit = (dmg, p, big) => this._hit(dmg, p, big);
    this.st = 'tail';
    this.st_t = 0;
    this.shot = 2.6;
    this.x = this.y = 0;
    this.ready = true;
    if (first) this._hear(F.event('chase', {}));
  }
  leave() {
    this.F.G.hud.prompt?.(null);
  }
  get _calm() {
    return this.st === 'tail' || this.st === 'back';
  }
  /** She does not make mistakes while she is speaking to you: only when that is over can she be tricked into anything. */
  _hear(said) {
    if (!said?.then) return;
    this.ready = false;
    this.waited = 0;
    said.then(() => (this.ready = true));
  }
  _go(st) {
    this.st = st;
    this.st_t = 0;
  }
  _fly(f, dt) {
    const { F } = this;
    const { boat } = F;
    this.t += dt;
    this.st_t += dt;
    F.leg.lane.at(boat.pos.z, V);
    const [bx, by] = [boat.pos.x - V.x, boat.pos.y - V.y];
    let [a, rate] = [TAIL, 110];
    if (this.st === 'tail') {
      // wherever you go, a third of a second later
      this.x = damp(this.x, bx, 3.2, dt);
      this.y = damp(this.y, by + 7, 3.2, dt);
      f.st = 'behind';
      if (!this.ready) {
        a = TAIL - 45;
        this.st_t = 0;
        if (this.again) this._guns(f, dt);
        if ((this.waited += dt) > 18) this.ready = true;
      } else this._guns(f, dt);
      const slow = boat.brake > 0.55 && this.st_t > 1.2 && f.a > TAIL - 25;
      const wild = F.leg.solids.walls && Math.abs(boat.pos.x) > F.leg.width / 2 + 14 && this.st_t > 1.5;
      if (slow || wild) {
        this._go('past');
        F.snd.one('near_miss', { vol: 1.2 });
        F.eye.shake(0.5);
        F.event('overshoot', { n: ++this.half });
      } else if (!this.told && this.t > (F.diff > 1 ? 24 : 13)) {
        this.told = true;
        F.hint('She stays sixty metres behind you. Stand on {crouch}.', 6);
      }
    } else if (this.st === 'past') {
      [a, rate] = [54, 190];
      this.x = damp(this.x, bx * 0.4 + 5, 2, dt);
      this.y = damp(this.y, by * 0.4 + 11, 2, dt);
      if (f.a > 36) this._go('front');
    } else if (this.st === 'front') {
      // correct, even now: long level curves, a signal before each
      a = 54;
      this.x = damp(this.x, Math.sin(this.st_t * 0.75) * 11, 2.2, dt);
      this.y = damp(this.y, Math.cos(this.st_t * 0.6) * 7, 2.2, dt);
      f.st = 'lead';
      if (this.st_t > 7.5 + F.mercy * 4) this._go('back');
    } else if (this.st === 'back') {
      [a, rate] = [TAIL, 130];
      this.x = damp(this.x, this.x > 0 ? 34 : -34, 1.6, dt);
      this.y = damp(this.y, 24, 1.6, dt);
      if (f.a < TAIL + 12) {
        this._go('tail');
        this.told = false;
        this.t = 6;
      }
    } else if (this.st === 'hurt') return this._hurt(f, dt);
    f.a += clamp(a - f.a, -rate * dt, rate * dt);
    F.foes.fly(f, slot(F, f.a, this.x, this.y, W), dt);
    this.ship.burn(this.st === 'past' ? 0.2 : 0.8);
  }
  /** One warning, one pair of shots, exactly two and a half seconds apart. */
  _guns(f, dt) {
    const { F } = this;
    this.shot -= dt;
    if (this.shot < 0.9 && !this.said) {
      this.said = true;
      f.st = 'aim';
      F.warned(f);
    }
    if (this.said && this.shot > 0) f.st = 'aim';
    if (this.shot > 0) return;
    this.said = false;
    this.shot = [3.4, 2.5, 1.9][F.diff];
    f.st = 'shoot';
    f.shots = 0;
    f.wait = 0;
    F.foes._volley(f, dt, 0);
    F.foes._volley(f, dt, 0);
  }
  _hit(dmg, p, big) {
    const { F, f } = this;
    f.flash = 1;
    F.fx.burst(p, null, big ? 14 : 5, { speed: 46, size: 0.55, life: 0.4, with: f.vel });
    F.snd.at('hull_hit', f.pos, { vol: 0.8 });
    if (this.st === 'hurt' || this.st === 'back' || this.st === 'tail') return;
    this.hp -= Math.min(dmg, 4);
    F.G.hud.boss?.('Captain Stroud', clamp(this.hp / this.full));
    // once is luck; she comes back for another look at what you did
    if (this.hp <= this.full / 2 && !this.again) {
      this.again = true;
      this.hp = this.full / 2;
      this._hear(F.event('twice', {}));
      if (this.st === 'front') this._go('back');
      return;
    }
    if (this.hp > 0) return;
    F.G.hud.boss?.(null);
    this._go('hurt');
    f.quiet = true;
    f.on = false;
    const wing = this.ship.shed('engineL', F.stage.scene);
    if (wing) {
      this.loose = wing;
      this.looseV = new THREE.Vector3(-14, 9, 0).add(f.vel);
    }
    F.fx.boom(f.pos, 20, f.vel);
    F.snd.at('metal_crash', f.pos, { vol: 1.2 });
    F.snd.at('blast', f.pos, { vol: 1 });
    F.freeze(0.06);
    F.slow(0.4, 0.5);
    this.x0 = f.pos.x;
    F.event('choice', { who: 'stroud', pos: f.pos });
  }
  /** She has lost a wing and is going, slowly and quite straight, into the wall. */
  _hurt(f, dt) {
    const { F } = this;
    const { boat, G } = F;
    const k = this.st_t;
    const time = 11;
    const side = this.x0 > 0 ? 1 : -1;
    if (this.loose) {
      this.looseV.y -= 26 * dt;
      this.loose.position.addScaledVector(this.looseV, dt);
      this.loose.rotation.x += 3 * dt;
      this.loose.rotation.z += 2.2 * dt;
      if (k > 5) this.loose.visible = false;
    }
    if (Math.random() < dt * 26)
      F.fx.puff(V.set(-2.2, 0, 1).applyQuaternion(f.q).add(f.pos), W.copy(f.vel).multiplyScalar(0.5), {
        size: 1.6,
        grow: 8,
        life: 1.5,
        k: 0.6,
        c: SOOT,
      });
    if (this.saved === undefined) {
      const d = boat.pos.distanceTo(f.pos);
      const can = d < 150 && k > 0.8;
      if (can !== this.can) {
        this.can = can;
        G.hud.prompt?.(can ? 'Throw a line' : null);
      }
      if (!this.asked && k > 1.2) {
        this.asked = true;
        F.hint('Get close and press {use}, or fly on.', 6);
      }
      if (can && G.input.hit('use')) {
        this.saved = true;
        this._answer('saved');
        F.snd.one('clapper_throw');
        F.snd.one('hoist', { vol: 0.8 });
        this.t0 = k;
      } else if (k > time || f.a < -260) {
        this.saved = false;
        this._answer('left');
        F.snd.at('impact_cloth', f.pos, { vol: 1.4 });
      }
    }
    const drift = this.saved ? 1 - clamp((k - this.t0) / 2.2) : 1;
    F.leg.lane.at(boat.pos.z - f.a, V);
    const wall = side * (F.leg.width / 2 - 12) - V.x;
    const go = this.saved ? this.x : THREE.MathUtils.lerp(this.x0 - V.x, wall, clamp(k / time) ** 1.6);
    this.x = this.saved ? damp(this.x, bxOf(F, V) + side * 16, 1.6, dt) : go;
    this.y = damp(this.y, this.saved ? boat.pos.y - V.y - 2 : 4, 1.2, dt);
    f.a = damp(f.a, this.saved ? 34 : this.saved === false ? -300 : 48, this.saved === false ? 0.6 : 0.9, dt);
    F.foes.fly(f, slot(F, f.a, this.x, this.y, W), dt);
    f.roll = Math.sin(k * 2.1) * 0.7 * drift + side * -0.5 * drift;
    this.line = this.saved && k - this.t0 < 5 ? f.pos : null;
    this.ship.burn(0.25);
    if (this.saved !== undefined && !this.end) this.end = k + (this.saved ? 5 : 2.4);
    if (this.end && k > this.end && !this.over) {
      this.over = true;
      f.st = 'gone';
      this.ship.root.visible = false;
      F.score(150);
    }
  }
  _answer(what) {
    const { F } = this;
    F.G.hud.prompt?.(null);
    F.stats.stroud = what;
    F.event(what, { who: 'stroud' });
  }
  update() {
    const { F } = this;
    if (!this.line) return;
    // the line: a few warm links between the two boats
    for (let i = 1; i < 14; i++) {
      V.lerpVectors(F.boat.pos, this.line, i / 14);
      V.y -= Math.sin((i / 14) * Math.PI) * 3 + 1;
      F.fx.spark(V, F.boat.vel, { size: 0.32, c: ROPE, life: 0.045, tail: 0, core: 0.2, drag: 0 });
    }
  }
  goal() {
    if (this.over || !this.f) return null;
    if (this.st === 'hurt') return this.saved === undefined ? { pos: this.f.pos, label: 'Stroud', kind: 'ally' } : null;
    return this.st === 'front' || this.st === 'past' ? { pos: this.f.pos, label: 'Stroud', kind: 'fight' } : null;
  }
  pilot(P) {
    const { F, f } = this;
    if (!f || this.over) return;
    P.quiet = true;
    if (this.st === 'tail') P.c.brake = this.st_t > 2.5;
    else if (this.st === 'front') P.shootAt(f, F.shots.best === f ? F.shots.leadPos : f.pos);
    else if (this.st === 'hurt' && this.saved === undefined && !F.o.leave) {
      P.to.copy(f.pos);
      P.aimed = true;
      P.c.boost = f.a > 90;
      P.c.use = this.can && Math.floor(this.st_t * 4) % 2 === 0 && this.st_t > 2;
    }
  }
}
const bxOf = (F, lane) => F.boat.pos.x - lane.x;

export class Quarry extends Duel {
  static plan(o) {
    const w = o.width * 0.12;
    return {
      len: o.len || 6000,
      path: [[0, 70, 0.05], [w, 40, 0.16], [-w * 1.2, 70, 0.28], [w * 0.8, -20, 0.4], [-w * 0.4, -60, 0.5], [0, -10, 0.62], [0, 0, 1]],
      w: 42,
    }; // prettier-ignore
  }
  furnish() {
    this.ship = this._ship('cutter');
    this.over = false;
  }
  enter(first) {
    const { F } = this;
    if (this.over) return;
    F.foes.clear();
    this.t = 0;
    this.st = 'flee';
    this.sure = false;
    this.hurt = 0;
    this.x = this.y = 0;
    this.ship.root.visible = true;
    this.f = F.foes.spawn('verger', {
      body: this.ship,
      a: 300,
      hp: 99,
      name: 'Obuya',
      brain: (f, dt) => this._fly(f, dt),
      k: { w: 1.7, pull: 170, r: 5, s: 1 },
    });
    this.f.nolock = true;
    this.f.hit = (dmg, p) => this._hit(dmg, p);
    if (!first) return;
    // there may be a good deal to say while he is all over the sky
    const said = F.event('quarry', {});
    this.ready = !said?.then;
    this.least = this.ready ? 15 : 5;
    said?.then?.(() => (this.ready = true));
  }
  get _calm() {
    return this.st === 'flee';
  }
  _fly(f, dt) {
    const { F } = this;
    this.t += dt;
    const t = this.t;
    let a = 92 + 20 * Math.sin(t * 0.4);
    let rate = 26 + 40 * F.boat.boost;
    f.st = 'lead';
    if (this.st === 'flee') {
      // too much, then too much the other way
      const w = 1 + 0.4 * Math.sin(t * 0.31);
      this.x = (Math.sin(t * 1.15) * 22 + Math.sin(t * 2.7) * 9) * w;
      this.y = (Math.sin(t * 0.93 + 1) * 15 + Math.sin(t * 3.1) * 6) * w;
      if (this.ready && t > this.least && f.a < 130) this._line_up();
    } else if (this.st === 'lined') {
      a = 34;
      this.x = damp(this.x, Math.sin(t * 2) * 1.5, 2, dt);
      this.y = damp(this.y, Math.sin(t * 1.7) * 1.2, 2, dt);
      this.wait -= dt;
      if (this.wait <= 0 && !this.asking) this._spare();
    } else if (this.st === 'dust') {
      [a, rate] = [900, 210];
      this.y = damp(this.y, 30, 0.8, dt);
      if (Math.random() < dt * 24) F.fx.puff(W.copy(f.pos), V.copy(f.vel).multiplyScalar(0.7), { size: 14, grow: 26, life: 2.2, k: 0.55, c: DUST });
      if (f.a > 620) this._end();
    } else if (this.st === 'stopped') {
      [a, rate] = [40, 60];
      this.x = damp(this.x, 34, 0.6, dt);
      this.y = damp(this.y, -14, 0.5, dt);
      if (Math.random() < dt * 20) F.fx.puff(W.copy(f.pos), V.copy(f.vel).multiplyScalar(0.6), { size: 1.6, grow: 7, life: 1.6, k: 0.5, c: SOOT });
      if (t - this.t1 > 4.5) this._end();
    }
    f.a += clamp(a - f.a, -rate * dt, rate * dt);
    F.foes.fly(f, slot(F, f.a, this.x, this.y, W), dt);
    if (this.st === 'flee') f.roll += Math.sin(t * 2.3) * 0.03;
    this.ship.burn(this.st === 'stopped' ? 0.02 : 0.9);
  }
  _line_up() {
    const { F } = this;
    this.st = 'lined';
    this.wait = 9;
    // the level may ask it out loud, and answer with a promise of 'shoot' or 'spare'
    const said = F.event('lined', { who: 'obuya', pos: this.f.pos });
    if (!said?.then) return F.hint('{fire} to stop his engine. Or hold your fire.', 6);
    this.asking = true;
    said.then((v) => {
      this.asking = false;
      if (this.st !== 'lined' || F.gone) return;
      if (v === 'spare') return this._spare();
      // said is not done: it is still your finger
      this.wait = 7;
      this.sure = true;
      F.hint('{fire} to stop his engine.', 5);
    });
  }
  _hit(dmg, p) {
    const { F, f } = this;
    f.flash = 1;
    F.fx.burst(p, null, 5, { speed: 46, size: 0.55, life: 0.4, with: f.vel });
    F.snd.at('hull_hit', f.pos, { vol: 0.8 });
    if (this.st === 'stopped' || this.st === 'dust' || this.asking) return;
    this.hurt += dmg;
    if (this.hurt < (this.st === 'lined' ? 3 : 7)) return;
    this.st = 'stopped';
    this.t1 = this.t;
    F.stats.spared = false;
    F.fx.boom(f.pos, 9, f.vel);
    F.snd.at('engine_stop', f.pos, { vol: 1.2 });
    F.event('shot', { who: 'obuya' });
  }
  _spare() {
    const { F } = this;
    this.st = 'dust';
    F.stats.spared = true;
    F.event('spared', { who: 'obuya' });
  }
  _end() {
    this.over = true;
    this.f.st = 'gone';
    this.ship.root.visible = false;
  }
  goal() {
    return this.over || !this.f || this.st === 'dust' ? null : { pos: this.f.pos, label: 'Obuya', kind: 'goal' };
  }
  pilot(P) {
    const { F, f } = this;
    if (!f || this.over) return;
    if (this.st === 'flee') {
      P.to.copy(f.pos).lerp(slot(F, 160, 0, 0, V), 0.6);
      P.c.boost = f.a > 115;
    } else if (this.st === 'lined') {
      P.to.copy(f.pos);
      if (F.o.shoot || this.sure) P.shootAt(f, F.shots.best === f ? F.shots.leadPos : f.pos, { nolock: true });
    }
    P.aimed = true;
  }
}
const SOOT = [0.3, 0.22, 0.18];
const DUST = [1.25, 0.66, 0.38];
const ROPE = [2.4, 1.7, 0.9];

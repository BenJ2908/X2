// Who else is out here. Fighters fly the lane with you, given as a distance ahead (or behind) and a place across it, and are
// pulled there by an engine with limits, so that they lean, overshoot and arrive late like anything else with weight.
//   verger   comes past from behind, weaves in front, breaks when you sit on its tail, lines up behind you, tells you so, fires
//   moth     the same, smaller, quicker and politer; often begins by coming straight at you
//   bomber   goes in a straight line toward something that matters and drops four soft weights on it
import * as THREE from 'three';
import { clamp, damp, lerp } from '../../core/util.js';
import { makeFlock, openAir } from '../../gfx/ships.js';

// nobody else out here is this colour, so that is how you find them
const QUIET = [1.8, 2.5, 6.2];
const KINDS = {
  verger: {
    ship: 'vcutter',
    max: 6,
    hp: 6,
    r: 6.6,
    s: 1.8,
    w: 1.9,
    pull: 150,
    shot: { speed: 460, c: [9, 2, 0.6], dmg: 0.045 },
    burst: 5,
    lamp: [7, 1.4, 0.4],
    tail: 5,
  },
  moth: {
    ship: 'moth',
    max: 12,
    hp: 2,
    r: 5.8,
    s: 2.3,
    w: 2.5,
    pull: 230,
    shot: { speed: 380, c: [1.7, 2.7, 7.4], dmg: 0.028 },
    burst: 3,
    lamp: QUIET,
    rim: [0.34, 0.42, 1.05],
    tail: 5,
  },
  bomber: { ship: 'bomber', max: 6, hp: 15, r: 9.5, s: 1.7, w: 1, pull: 60, lamp: QUIET, rim: [0.34, 0.42, 1.05], tail: 8 },
};
const W = new THREE.Vector3();
const A = new THREE.Vector3();
const D = new THREE.Vector3();
const P = new THREE.Vector3();
const E = new THREE.Euler(0, 0, 0, 'YXZ');
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

export class Foes {
  constructor(F) {
    this.F = F;
    this.flocks = {};
    this.list = [];
    this.chutes = [];
    F.fx.beams.push((fx) => this._lamps(fx));
  }
  _flock(kind) {
    let f = this.flocks[kind];
    if (!f) {
      const k = KINDS[kind];
      f = makeFlock(this.F.G, k.ship, k.max, { outside: true, bd: this.F.stage.bd });
      f.haze(5200);
      openAir(f.u, this.F.stage.sun, 1, 1, 1);
      if (k.rim) f.u.uRim.value.setRGB(...k.rim);
      f.free = Array.from({ length: k.max }, (_, i) => k.max - 1 - i);
      f.group.visible = false;
      this.F.stage.scene.add(f.group);
      this.flocks[kind] = f;
    }
    return f;
  }
  /** Make the models now, so nothing is built or compiled when they arrive. */
  warm(kinds) {
    for (const k of kinds) this._flock(k).group.visible = true;
  }
  get left() {
    let n = 0;
    for (const f of this.list) if (f.st !== 'down' && f.st !== 'gone') n++;
    return n;
  }
  get attackers() {
    let n = 0;
    for (const f of this.list) if (f.st === 'aim' || f.st === 'shoot') n++;
    return n;
  }
  /** o: { how: 'pass'|'swoop', ox, oy, a, hp, body (a makeShip of its own), stay } */
  spawn(kind, o = {}) {
    // the first of a new lot is worth a remark; the rest are only more of them
    if (!o.body && kind !== 'bomber' && !this.left && this.F.time - (this.came ?? -99) > 14) this.F.event('company', { kind });
    this.came = this.F.time;
    const { F } = this;
    const k = { ...KINDS[kind], ...o.k };
    let i = -1;
    if (!o.body) {
      const fl = this._flock(kind);
      if (!fl.free.length) return null;
      i = fl.free.pop();
    }
    const f = {
      kind, k, i, body: o.body || null, on: true, hp: o.hp ?? k.hp, r: k.r, st: o.how || 'pass', t: 0, seed: Math.random() * 9, tail: 0, flash: 0, puff: 0, shots: 0, spin: 0, wait: 0,
      pos: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion(), was: new THREE.Vector3(), roll: 0, a: o.a ?? (o.how === 'swoop' ? 1000 : -170), aTo: 0, ox: o.ox ?? (Math.random() - 0.5) * 60,
      oy: o.oy ?? (Math.random() - 0.3) * 40, x: 0, y: 0, stay: o.stay ?? 0, from: o.from, to: o.to, load: 4, onDown: o.onDown, onDrop: o.onDrop, brain: o.brain || null, name: o.name,
      hit: (dmg, p, big) => this._hit(f, dmg, p, big),
    }; // prettier-ignore
    if (f.from) f.pos.copy(f.from);
    else {
      this._slot(f, W);
      f.pos.copy(W);
    }
    f.was.copy(f.pos);
    f.vel.copy(F.boat.vel);
    if (f.from && f.to) f.vel.subVectors(f.to, f.from).setLength(o.speed || 80);
    f.speed = o.speed || 80;
    this.list.push(f);
    F.targets.push(f);
    return f;
  }
  /** Where in the lane it would like to be. */
  _slot(f, out) {
    const { boat, leg } = this.F;
    const z = boat.pos.z - f.a;
    leg.lane.at(z, out);
    const w = clamp(leg.lane.width(z), 14, 70);
    out.x += clamp(f.x, -w, w);
    out.y += clamp(f.y, -w * 0.8, w * 0.8);
    return out;
  }
  _go(f, st) {
    f.st = st;
    f.t = 0;
  }
  update(dt) {
    const { F } = this;
    for (const f of this.list) {
      f.t += dt;
      f.flash = damp(f.flash, 0, 14, dt);
      // the Quiet leave a line of dark blue fluff behind them: a light is lost against the sky, and this is not
      if (f.k.rim && f.st !== 'gone' && (f.fluff = (f.fluff || 0) - dt) <= 0) {
        f.fluff = f.kind === 'bomber' ? 0.2 : 0.34;
        F.fx.puff(P.copy(f.pos).addScaledVector(f.vel, -0.05), W.copy(f.vel).multiplyScalar(0.12), f.kind === 'bomber' ? WAKE : WISP);
      }
      if (f.st === 'down') this._fall(f, dt);
      else if (f.brain) f.brain(f, dt, this);
      else if (f.kind === 'bomber') this._bomb(f, dt);
      else this._fight(f, dt);
    }
    if (this.list.some((f) => f.st === 'gone')) {
      for (const f of this.list) if (f.st === 'gone') this._free(f);
      this.list = this.list.filter((f) => f.st !== 'gone');
    }
    for (const c of this.chutes) {
      c.t += dt;
      c.it.y -= 7 * dt;
      c.it.x += Math.sin(c.t * 1.3) * 2 * dt;
      c.it.roll = Math.sin(c.t * 1.7) * 0.18;
      c.it.s = clamp(c.t * 3, 0.05, 1.15);
      if (c.t > 14) c.it.on = false;
    }
    void F;
  }
  _free(f) {
    f.on = false;
    if (f.i >= 0) {
      const fl = this.flocks[f.kind];
      fl.hide(f.i);
      fl.free.push(f.i);
    }
    const i = this.F.targets.indexOf(f);
    if (i >= 0) this.F.targets.splice(i, 1);
  }
  // ---- fighters ----------------------------------------------------------------------------------------------------
  _fight(f, dt) {
    const { F } = this;
    const { boat } = F;
    const hard = F.diff;
    const t = F.time + f.seed * 7;
    const w = clamp(F.leg.lane.width(boat.pos.z - Math.max(0, f.a)), 16, 60);
    const wave = f.kind === 'moth' ? 1.5 : 1;
    let [x, y] = [f.ox, f.oy];
    let rate = 120;
    if (f.st === 'pass') {
      f.aTo = 78 + 18 * Math.sin(f.seed);
      rate = 165;
      if (f.a > f.aTo - 14) this._go(f, 'lead');
    } else if (f.st === 'swoop') {
      // straight at you, then round behind
      f.aTo = -110;
      rate = 330;
      x = lerp(f.ox * 0.25, f.ox * 1.4, clamp(1 - f.a / 500));
      if (f.a < 620 && f.a > 180 && !f.shots) this._warn(f);
      if (f.a < 520 && f.a > 150) this._volley(f, dt, 0.16);
      if (f.a < -90) this._go(f, 'behind');
    } else if (f.st === 'lead') {
      const amp = w * (0.5 + 0.12 * hard);
      x = Math.sin(t * 0.8 * wave) * amp + Math.sin(t * 1.9 * wave) * amp * 0.3;
      y = Math.cos(t * 0.63 * wave) * amp * 0.62 + Math.sin(t * 1.4) * 5;
      f.aTo = 70 + 22 * Math.sin(t * 0.37);
      D.subVectors(f.pos, boat.pos).normalize();
      const on = D.dot(boat.fwd) > 0.992;
      f.tail = clamp(f.tail + (on ? dt : -dt * 0.6), 0, 4);
      if (f.tail > 2.3 - hard * 0.35 || f.t > 11 || (f.shook && f.t > 0.9)) {
        f.tail = 0;
        f.shook = false;
        f.ox = (f.x > 0 ? 1 : -1) * w * 1.5;
        f.oy = (Math.random() < 0.7 ? 1 : -1) * w * 0.8;
        this._go(f, 'break');
      }
    } else if (f.st === 'break') {
      f.aTo = -95;
      rate = 150;
      if (f.a < -70) {
        f.ox *= 0.3;
        f.oy *= 0.3;
        this._go(f, 'behind');
      }
    } else if (f.st === 'behind') {
      f.aTo = -88;
      x = Math.sin(t) * 14 + f.ox * 0.4;
      const room = this.attackers < 1 + (hard > 1 ? 1 : 0) + (this.left > 5 ? 1 : 0) && !F.quiet && boat.safe <= 0;
      if (f.t > 0.5 && room) this._warn(f);
      else if (f.t > 3.2) this._pass(f);
    } else if (f.st === 'aim' || f.st === 'shoot') {
      // sits on your line, a little late
      f.aTo = -84;
      F.leg.lane.at(boat.pos.z - f.a, P);
      x = lerp(f.x, boat.pos.x - P.x, 1 - Math.exp(-3 * dt));
      y = lerp(f.y, boat.pos.y - P.y + 5, 1 - Math.exp(-3 * dt));
      if (f.st === 'aim' && f.t > [1.5, 1.1, 0.75][hard]) this._go(f, 'shoot');
      else if (f.st === 'shoot') {
        this._volley(f, dt, 0.14);
        if (f.t > 1.1) this._pass(f);
      }
    }
    f.x = damp(f.x, x, 4, dt);
    f.y = damp(f.y, y, 4, dt);
    f.a += clamp(f.aTo - f.a, -rate * dt, rate * dt);
    this.fly(f, this._slot(f, W), dt);
  }
  _pass(f) {
    f.ox = (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 9);
    f.oy = 4 + Math.random() * 12;
    f.shots = 0;
    if (Math.random() < 0.7) this.F.snd.at('near_miss', f.pos, { vol: 0.9, follow: f.pos });
    this._go(f, 'pass');
  }
  /** Say so first. */
  _warn(f) {
    if (f.st === 'behind') this._go(f, 'aim');
    f.shots = f.shots || 1e-3;
    this.F.warned(f);
  }
  _volley(f, dt, every) {
    const { F } = this;
    f.wait -= dt;
    if (f.wait > 0 || f.shots >= f.k.burst || F.quiet) return;
    f.wait = every;
    f.shots = Math.floor(f.shots) + 1;
    const { boat } = F;
    const s = f.k.shot;
    // where you will be if you do nothing about it
    D.subVectors(boat.pos, f.pos);
    const time = D.length() / s.speed;
    const miss = [15, 8, 4.5][F.diff] * (1 + F.mercy);
    A.copy(boat.vel).sub(f.vel).multiplyScalar(time);
    D.add(A);
    D.x += (Math.random() - 0.5) * miss * 2;
    D.y += (Math.random() - 0.5) * miss * 2;
    D.normalize();
    P.copy(f.pos).addScaledVector(D, f.r);
    F.shots.shoot(P, D, { speed: s.speed, base: f.vel, c: s.c, dmg: s.dmg, size: 0.7, life: 1.5, from: f });
    F.fx.flash(P, 3, s.c, 0.06);
    F.snd.at(f.kind === 'moth' ? 'shot_hush' : 'shot_verger', f.pos, { vol: 0.8, range: 900, ref: 60 });
  }
  /** Pulled toward `to` by an engine with limits, and pointed the way it is going. */
  fly(f, to, dt) {
    const { k } = f;
    D.subVectors(to, f.was).divideScalar(Math.max(dt, 1e-3)); // how fast the place itself is moving
    if (D.lengthSq() > 700 * 700) D.copy(f.vel);
    f.was.copy(to);
    A.subVectors(to, f.pos)
      .multiplyScalar(k.w * k.w)
      .addScaledVector(D.sub(f.vel), 1.8 * k.w);
    const l = A.length();
    if (l > k.pull) A.multiplyScalar(k.pull / l);
    f.vel.addScaledVector(A, dt);
    f.pos.addScaledVector(f.vel, dt);
    this.face(f, A, dt);
  }
  face(f, acc, dt) {
    const v = f.vel.length();
    if (v > 5) {
      const yaw = Math.atan2(-f.vel.x, -f.vel.z);
      const pitch = Math.asin(clamp(f.vel.y / v, -1, 1));
      const side = acc.x * Math.cos(yaw) - acc.z * Math.sin(yaw);
      f.roll = damp(f.roll, clamp(-side / 70, -1.15, 1.15), 5, dt);
      f.yaw = f.yaw === undefined ? yaw : f.yaw + wrap(yaw - f.yaw) * (1 - Math.exp(-9 * dt));
      f.pitch = pitch;
    }
    f.q.setFromEuler(E.set(f.pitch || 0, f.yaw || 0, f.roll));
  }
  // ---- bombers -----------------------------------------------------------------------------------------------------
  _bomb(f, dt) {
    const { F } = this;
    D.subVectors(f.to, f.pos);
    const d = D.length();
    if (f.st !== 'home') {
      f.st = 'run';
      if (d < 46 + f.r) {
        f.wait -= dt;
        f.vel.multiplyScalar(1 - 1.5 * dt);
        if (f.wait <= 0) {
          f.wait = 1.5;
          f.load--;
          f.onDrop?.(f);
          F.snd.at('charge_land', f.pos, { vol: 1 });
          if (f.load <= 0) this._go(f, 'home');
        }
      } else {
        A.copy(D).setLength(f.speed).sub(f.vel);
        f.vel.addScaledVector(A, 1 - Math.exp(-1.2 * dt));
      }
    } else {
      A.set(0, 40, -110).sub(f.vel);
      f.vel.addScaledVector(A, 1 - Math.exp(-0.7 * dt));
      f.quiet = true;
      if (f.t > 7) f.st = 'gone';
    }
    f.pos.addScaledVector(f.vel, dt);
    this.face(f, A, dt);
  }
  // ---- being hit ---------------------------------------------------------------------------------------------------
  _hit(f, dmg, p, big) {
    const { F } = this;
    if (f.st === 'down') return;
    f.hp -= dmg;
    f.flash = 1;
    f.shook = true;
    F.fx.burst(p, null, big ? 14 : 5, { speed: 46, size: 0.55, life: 0.4, with: f.vel });
    F.snd.at('hull_hit', f.pos, { vol: 0.7, gap: 0.05 });
    if (f.hp > 0) return;
    if (f.onDown?.(f) === false) return; // somebody has other plans for it
    this.down(f);
  }
  down(f) {
    const { F } = this;
    this._go(f, 'down');
    f.on = false;
    f.life = 0.7 + Math.random() * 0.7;
    f.spin = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 4);
    F.fx.boom(f.pos, f.r * 1.4, f.vel);
    F.snd.at('blast', f.pos, { vol: 0.8 });
    F.downed(f);
  }
  _fall(f, dt) {
    const { F } = this;
    f.vel.y -= 34 * dt;
    f.vel.multiplyScalar(1 - 0.35 * dt);
    f.pos.addScaledVector(f.vel, dt);
    f.roll += f.spin * dt;
    f.q.setFromEuler(E.set((f.pitch || 0) - f.t * 0.5, (f.yaw || 0) + f.t * f.spin * 0.2, f.roll));
    f.puff -= dt;
    if (f.puff <= 0) {
      f.puff = 0.04;
      F.fx.puff(f.pos, W.copy(f.vel).multiplyScalar(0.3), { size: 2, grow: 9, life: 1.3, k: 0.7, c: SOOT });
      F.fx.burst(f.pos, null, 1, { speed: 20, size: 0.7, life: 0.5, with: f.vel });
    }
    if (f.t > f.life || F.solids.sdf(f.pos.x, f.pos.y, f.pos.z) < 2) {
      F.fx.boom(f.pos, f.r * 2.4, W.copy(f.vel).multiplyScalar(0.5));
      F.snd.at('explosion_far', f.pos, { vol: 1 });
      this.bail(f.pos);
      f.st = 'gone';
    }
  }
  /** Out they get: one parachute each. */
  bail(p) {
    let c = this.chutes.find((q) => !q.it.on);
    if (!c) {
      if (this.chutes.length > 7) return;
      c = { t: 0, it: this.F.herds.add('chute', { on: false }) };
      this.chutes.push(c);
    }
    c.t = 0;
    Object.assign(c.it, { on: true, x: p.x, y: p.y + 4, z: p.z, s: 0.1, yaw: Math.random() * 6 });
  }
  _lamps(fx) {
    for (const f of this.list) {
      if (f.quiet && f.kind !== 'bomber') continue;
      const c = f.k.lamp;
      const e = f.st === 'aim' || f.st === 'shoot' ? 2.4 : 1;
      const s = f.k.s || 1;
      // cutters show two engines, everybody else one lamp
      for (const x of f.kind === 'verger' ? TWO : ONE) {
        P.set(x * s, 0, (x ? 2.9 : f.k.tail * 0.55) * s)
          .applyQuaternion(f.q)
          .add(f.pos);
        fx._glow(P, 0, 0, 0, (x ? 1.5 : 1.8) * s * e, c[0] * e, c[1] * e, c[2] * e, 1, 0.0042);
      }
      // far off: a soft light of their own colour, and where they have just been
      const far = Math.min(1, f.pos.distanceTo(fx.eye) / 700);
      fx._glow(f.pos, 0, 0, 0, f.r * s * 0.9, c[0] * 0.45 * far, c[1] * 0.45 * far, c[2] * 0.45 * far, 0.8 * far, 0.013);
      const v = Math.max(1, f.vel.length());
      const long = f.kind === 'bomber' ? 120 : 70;
      W.copy(f.vel).multiplyScalar(long / v);
      P.copy(f.pos).addScaledVector(W, -0.5);
      fx._glow(P, W.x, W.y, W.z, 1.1 * s, c[0] * 0.16, c[1] * 0.16, c[2] * 0.16, 0, 0.0026);
    }
  }
  draw(dt) {
    for (const [kind, fl] of Object.entries(this.flocks)) {
      let any = false;
      for (const f of this.list) {
        if (f.kind !== kind || f.i < 0 || f.st === 'gone') continue;
        any = true;
        const beat = kind === 'moth' ? 0.24 + 0.5 * Math.sin(this.F.time * 9 + f.seed * 5) : 0.2;
        fl.pose(f.i, f.pos, f.q, beat, f.k.s);
        fl.flash(f.i, f.flash);
      }
      fl.group.visible = any;
      if (any) fl.commit();
    }
    for (const f of this.list) {
      if (!f.body) continue;
      f.body.root.position.copy(f.pos);
      f.body.root.quaternion.copy(f.q);
      f.body.u.uFlash.value.w = f.flash * 0.7;
      f.body.update(dt);
    }
  }
  /** Everybody has somewhere else to be: up, out and away. */
  dismiss() {
    for (const f of this.list) if (f.st !== 'down' && !f.body) f.brain = leave;
  }
  clear() {
    for (const f of this.list) this._free(f);
    this.list.length = 0;
    for (const c of this.chutes) c.it.on = false;
  }
  dispose() {
    this.clear();
    for (const f of Object.values(this.flocks)) f.dispose();
  }
}
const ONE = [0];
const TWO = [-3.2, 3.2];
const SOOT = [0.3, 0.22, 0.18];
const WAKE = { size: 5, grow: 7, life: 1.5, k: 0.62, c: [0.085, 0.095, 0.26] };
const WISP = { size: 2.4, grow: 5, life: 0.9, k: 0.5, c: [0.085, 0.095, 0.26] };
function leave(f, dt, all) {
  f.quiet = true;
  f.st = 'away';
  A.set((f.x > 0 ? 1 : -1) * 90, 150, -120).sub(f.vel);
  f.vel.addScaledVector(A, 1 - Math.exp(-1.3 * dt));
  f.pos.addScaledVector(f.vel, dt);
  all.face(f, A, dt);
  f.leaving = (f.leaving || 0) + dt;
  if (f.leaving > 5) f.st = 'gone';
}

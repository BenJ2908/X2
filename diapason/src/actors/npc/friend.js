// Company in trouble and out of it: walking with the player, being frightened, and fighting on the player's side,
// which means finding something to stand behind, shooting mostly past it, and shouting.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { BARKS } from '../../story/barks.js';
import { Job, chance, rnd, until } from '../brains/job.js';
import { walk } from './chores.js';
import { inDoorway, placeOf, unseen, wings } from './place.js';

const _from = new THREE.Vector3();
const _to = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _muz = new THREE.Vector3();

// ---- walking with somebody ------------------------------------------------------------------------------------------
export class Follower {
  /** o: { near: 2.2 stop this close, far: 7 run when further off, side: 1 | -1 } */
  constructor(n, o = {}) {
    this.n = n;
    this.near = o.near ?? 2.2;
    this.far = o.far ?? 7;
    this.side = o.side ?? (chance(0.5) ? 1 : -1);
    this.t = 0;
    this.noWay = 0;
    this.lost = this.pinned = 0;
    this.off = false; // on the way back to the player's side
  }
  step(dt) {
    const { n } = this;
    const P = n.G.player;
    if (n.asideT > 0) {
      n.asideT -= dt;
      if (n.path) return;
      n.strafe = false;
    }
    if ((this.t -= dt) > 0) return;
    const gone = 0.3 - this.t;
    this.t = 0.3;
    const d = n.distTo(P.pos);
    const up = Math.abs(P.pos.y - n.pos.y);
    n.crouch = P.crouched && d < this.far * 1.6 ? 1 : 0;
    this._lost(gone, d, up);
    if (n.fixed) n.getOff();
    if (!this.off && d < this.near + 1.1 && up < 1.6) return this._stay(P, d);
    const to = this.spot(P);
    const fast = d > this.far || (P.speed > 3.2 && d > this.near + 1);
    n.slow = fast ? 1 : clamp((Math.max(P.speed, 1.35) * 1.12) / n.walk, 0.8, 2);
    if (n.goal && n.path && Math.hypot(n.goal.x - to.x, n.goal.z - to.z) < 0.45) return;
    this.off = n.walkTo(to, { run: fast, near: 0.4 });
    this.noWay = this.off ? 0 : this.noWay + gone;
  }
  /** Beside the player and a little behind, on the side with more room. */
  spot(P) {
    const { n } = this;
    const nav = n.L.nav;
    const go = Math.hypot(P.vel.x, P.vel.z);
    const a = go > 0.7 ? Math.atan2(-P.vel.x, -P.vel.z) : P.yaw;
    for (const s of [this.side, -this.side]) {
      const x = P.pos.x + Math.cos(a) * s * 1.15 + Math.sin(a) * this.near * 0.55;
      const z = P.pos.z - Math.sin(a) * s * 1.15 + Math.cos(a) * this.near * 0.55;
      const k = nav?.node(x, P.pos.y, z, 0.75);
      if (!k || Math.abs(k.y - P.pos.y) > 0.8 || inDoorway(n.L, k.x, k.y, k.z)) continue;
      if (!n.L.phys.sees(P.pos.x, P.pos.y + 1, P.pos.z, k.x, k.y + 1, k.z)) continue;
      this.side = s;
      return k;
    }
    return P.pos;
  }
  _stay(P, d) {
    const { n } = this;
    n.slow = 1;
    this.off = false;
    if (n.path) return;
    if (inDoorway(n.L, n.pos.x, n.pos.y, n.pos.z)) {
      // through or back, but not in it
      const to = this.spot(P);
      if (to !== P.pos) n.walkTo(to, { near: 0.2 });
    } else if (d < 3.2 && n.gl.near > 0.7) n.turnTo(P.pos);
    else if (P.speed < 0.3 && chance(0.05)) n.see(rnd(-1, 1), rnd(-0.1, 0.2), rnd(1, 2.5));
  }
  /** Hopelessly behind, with nobody looking at either end: walk on from the wings. */
  _lost(dt, d, up) {
    const { n } = this;
    const still = Math.hypot(n.pos.x - this.x, n.pos.z - this.z) < 0.06; // walking on the spot against a tea trolley
    this.pinned = still && d > this.far ? this.pinned + dt : 0;
    this.x = n.pos.x;
    this.z = n.pos.z;
    const bad = d > 24 || this.noWay > 2 || this.pinned > 2 || (up > 5 && d > 9);
    this.lost = bad ? this.lost + dt : 0;
    if (this.lost < 1.5 || !unseen(n.G, n.pos)) return;
    const w = wings(n.G, 4, 11);
    if (!w) return;
    n.warp(w, n.G.player.yaw);
    this.lost = this.noWay = 0;
  }
}

// ---- being frightened -----------------------------------------------------------------------------------------------
const over = (n, sec) => {
  let calm = 0;
  return (dt) => {
    calm = n.L.alert === 'red' || n.danger(20) ? 0 : calm + dt;
    return calm > sec;
  };
};
/** What somebody without a gun does when it starts. It ends when it is over, and then they go back to work. */
export function* scare(n) {
  const how = n.o.alert;
  let spot = null;
  yield rnd(0.1, 0.7);
  try {
    n.body.play('alert');
    yield 0.55;
    const foe = n.danger(20);
    if (n.o.shelter) {
      const p = placeOf(n.G, n.o.shelter);
      yield* walk(n, p, { run: true });
      if (p.yaw !== undefined) n.turnTo(p.yaw);
      n.crouch = 1;
      yield over(n, 2);
    } else if (foe && how !== 'duck') {
      spot = n.L.nav?.findCover(n.pos, foe.pos, { min: 2.5, max: 60, reach: 13, who: n });
      if (spot) {
        spot.by = n;
        yield* walk(n, spot, { run: true, near: 0.2 });
      } else if (n.fixed) {
        n.getOff();
        yield () => !n.slide;
      }
      n.crouch = 1;
      const done = over(n, 3);
      yield (dt) => {
        if (chance(dt * 0.5)) n.see(rnd(-1.6, 1.6), rnd(0, 0.3), rnd(0.6, 1.4));
        if (n.follower && n.distTo(n.G.player.pos) > 11) return true;
        return done(dt) || (!n.danger(20) && chance(dt * (n.follower ? 0.5 : 0.12)));
      };
    } else {
      // too far off to be about them: down, a look round, and back to work
      n.see(rnd(-1.2, 1.2), 0.2, 1);
      if (!n.fixed) n.crouch = 1;
      yield rnd(1.1, 2.6);
      if (foe) yield until(() => !n.danger(12), 20);
    }
    n.crouch = 0;
    yield 0.35;
    if (!n.danger(16) && chance(0.35)) yield n.body.play('shrug') || 0;
  } finally {
    n.crouch = 0;
    if (spot) spot.by = null;
  }
}

// ---- fighting badly -------------------------------------------------------------------------------------------------
/** What a gun does in a friend's hands. spread: radians, and most of it is the friend. */
const ARMS = {
  carbine: { gap: 0.16, burst: [3, 5], dmg: 6, spread: 0.052, kind: 'tone', mag: 24 },
  shutter: { gap: 1, burst: [1, 2], dmg: 5, pellets: 6, spread: 0.085, kind: 'scatter', mag: 5 },
  reed: { gap: 1.3, burst: [1, 1], dmg: 20, spread: 0.03, kind: 'reed', mag: 4 },
  verger: { gap: 0.42, burst: [2, 3], dmg: 9, spread: 0.042, kind: 'verger', mag: 12 },
  officer: { gap: 0.5, burst: [1, 3], dmg: 10, spread: 0.036, kind: 'officer', mag: 8 },
};
/** One friend shouts at a time, and not all the time. */
const talked = new WeakMap();

export class Fighter {
  constructor(n, o = {}) {
    this.n = n;
    this.G = n.G;
    this.o = o;
    this.arm = ARMS[n.held] || ARMS[o.gun] || ARMS[n.team === 'verger' ? 'verger' : 'carbine'];
    this.armed = !!ARMS[n.held];
    this.mag = this.arm.mag;
    this.hold = o.hold && o.hold !== true ? placeOf(n.G, o.hold) : null;
    this.radius = o.radius ?? 9;
    this.foe = null;
    this.seek = 0;
    this.spot = null;
    this.rattled = 0;
    this.job = new Job();
  }
  get busy() {
    return this.job.on;
  }
  /** False when there is nobody to fight, so that the NPC can get on with something else. */
  step(dt) {
    const { n } = this;
    this.rattled -= dt;
    if ((this.seek -= dt) <= 0) {
      this.seek = rnd(0.3, 0.5);
      this.foe = this._pick();
    }
    if (!this.job.on) {
      if (!this.foe) return false;
      n.job.stop();
      this.job.start('fight', this._battle());
    }
    if (n.aiming && this.foe) n._level(this.foe);
    this.job.step(dt);
    return this.job.on;
  }
  stop() {
    this.job.stop();
    this._leave();
    this.n.aiming = false;
  }

  _pick() {
    const { n, G } = this;
    const e = n.eye;
    let best = null;
    let bs = 1e9;
    for (const a of n.L.actors) {
      if (a.down || a.dead || a.ghost || !G.combat.hostile(n.team, a.team) || (!a.foe && !this.o.bold)) continue;
      const d = n.distTo(a.pos);
      if (d > 48) continue;
      const seen = n.L.phys.sees(e.x, e.y, e.z, a.pos.x, a.pos.y + a.height * 0.7, a.pos.z);
      if (!seen && d > 24) continue;
      const s = d + (seen ? 0 : 14) - (a === this.foe ? 5 : 0);
      if (s < bs) {
        bs = s;
        best = a;
      }
    }
    return best;
  }
  /** What it stays near: the place it was told to hold, the player if it follows, else its own post. */
  _anchor() {
    const { n } = this;
    return this.hold || (n.follower ? n.G.player.pos : n.place);
  }
  _cover() {
    const { n, foe } = this;
    const by = this._anchor();
    const far = (c) => {
      let s = Math.max(0, Math.hypot(c.x - by.x, c.z - by.z) - this.radius) * 3;
      for (const q of n.L.actors) if (q !== n && q.fighter?.spot && Math.hypot(q.fighter.spot.x - c.x, q.fighter.spot.z - c.z) < 1.6) s += 4;
      return s;
    };
    this._leave();
    const c = n.L.nav?.findCover(n.pos, foe.pos, { min: 5, max: 34, reach: 15, who: n, score: (q) => far(q) + (q.hi ? 2.5 : 0) });
    if (!c) return null;
    c.by = n;
    return (this.spot = c);
  }
  _leave() {
    if (this.spot?.by === this.n) this.spot.by = null;
    this.spot = null;
  }

  *_battle() {
    const { n } = this;
    let quiet = 0;
    n.body.play('idle');
    if (n.fixed) {
      n.getOff();
      yield () => !n.slide;
    }
    this.shout('spot');
    try {
      while (quiet < 2.4) {
        if (!this.foe) {
          n.aiming = false;
          n.crouch = 0;
          quiet += 0.3;
          yield 0.3;
          continue;
        }
        quiet = 0;
        yield* this._takeCover();
        for (let i = Math.round(rnd(2, 4)); i > 0 && this.foe; i--) {
          yield rnd(0.5, 1.8) + Math.max(0, this.rattled);
          if (this.foe) yield* this._peek();
          if (chance(0.22)) this.shout(chance(0.5) ? 'cover' : 'push');
        }
      }
      this.shout(chance(0.6) ? 'cheer' : 'calm');
    } finally {
      n.aiming = false;
      n.crouch = 0;
      this._leave();
    }
  }
  *_takeCover() {
    const { n } = this;
    const c = this._cover();
    n.aiming = false;
    n.crouch = 0;
    if (c && n.distTo(c) > 0.5) {
      if (n.walkTo(c, { run: true, near: 0.25 })) yield until(() => !n.moving, 7);
    } else if (!c) {
      const p = n.L.nav?.random(n.distTo(this._anchor()) > this.radius ? this._anchor() : n.pos, 3.5);
      if (p && n.walkTo(p, { run: true })) yield until(() => !n.moving, 4);
    }
    if (this.foe) n.turnTo(this.foe.pos);
    n.crouch = 1;
  }
  /** Up, bang bang bang, down again. */
  *_peek() {
    const { n, arm } = this;
    n.crouch = 0;
    n.aiming = true;
    yield rnd(0.35, 0.65);
    const back = this.spot;
    if (this.foe && !this._clear()) yield* this._stepOut();
    if (this.foe && this._clear()) {
      for (let k = Math.round(rnd(arm.burst[0], arm.burst[1])); k > 0 && this.foe && this.mag > 0; k--) {
        this._shot();
        yield arm.gap * rnd(0.9, 1.35);
      }
    }
    yield 0.15;
    n.aiming = false;
    n.crouch = 1;
    if (back && n.distTo(back) > 0.5 && n.walkTo(back, { direct: true, near: 0.2, strafe: true })) yield until(() => !n.moving, 1.5);
    n.strafe = false;
    if (this.mag > 0) return;
    if (chance(0.5)) this.shout('reload');
    yield n.body.play('reload') || 1.4;
    this.mag = arm.mag;
  }
  /** From behind something tall: a step to where the foe can be seen. */
  *_stepOut() {
    const { n, foe } = this;
    const { phys, nav } = n.L;
    const a0 = Math.atan2(foe.pos.x - n.pos.x, foe.pos.z - n.pos.z);
    for (const da of [1.3, -1.3, 0.8, -0.8, 1.8, -1.8]) {
      const x = n.pos.x + Math.sin(a0 + da) * 1.05;
      const z = n.pos.z + Math.cos(a0 + da) * 1.05;
      const k = nav?.node(x, n.pos.y, z, 0.4);
      if (!k || !phys.sees(x, n.pos.y + 1.5, z, foe.pos.x, foe.pos.y + foe.height * 0.7, foe.pos.z)) continue;
      n.walkTo({ x, y: k.y, z }, { direct: true, near: 0.15, strafe: true });
      yield until(() => !n.moving, 1.2);
      n.strafe = false;
      return;
    }
  }
  _clear() {
    const e = this.n.eye;
    const p = this.foe.pos;
    return this.n.L.phys.sees(e.x, e.y, e.z, p.x, p.y + this.foe.height * 0.7, p.z);
  }
  _shot() {
    const { n, G, arm } = this;
    this.mag--;
    n.body.muzzle(_muz);
    _from.copy(n.eye);
    this.foe.center(_to);
    _dir.copy(_to).sub(_from).normalize();
    for (let i = 0; i < (arm.pellets || 1); i++) {
      G.combat.shoot({ from: _from, dir: _dir, team: n.team, by: n, dmg: arm.dmg, range: 60, spread: arm.spread, kind: arm.kind, muzzle: _muz });
    }
    n.body.play('fire');
    G.audio?.at?.(`shot_${n.held && ARMS[n.held] ? n.held : 'carbine'}`, _muz, { vol: 0.6 });
  }

  /** Something from story/barks: event names are at the top of that file. */
  shout(event, who = this.n) {
    const { G } = this;
    if (G.time < (talked.get(who.L) || 0) || who.down) return;
    const L = BARKS[who.team === 'verger' ? 'verger' : 'crew']?.[event];
    if (!L?.length) return;
    if (G.talk.bark(who.who, L[Math.floor(Math.random() * L.length)])) talked.set(who.L, G.time + rnd(5, 11));
  }
  hurt() {
    this.rattled = rnd(0.6, 1.6);
    if (chance(0.5)) this.shout('hurt');
  }
  /** Down. A friend who saw it says so. */
  fell() {
    const { n } = this;
    const pal = n.L.actors.find((a) => a !== n && a.fighter && !a.down && a.distTo(n.pos) < 25);
    if (pal) pal.fighter.shout('down');
  }
  rose(helped) {
    this.mag = this.arm.mag;
    this.shout(helped ? 'cheer' : 'wake');
  }
}

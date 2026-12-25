// FIPPLE as company. machines/fipple.js does the acting; this file decides where it hovers and what it thinks of things.
//
// pos is the point on the floor below it, as for everybody else; `lift` is how high above that it floats right now.
// Following, it keeps to one side of the view where it can be seen and is not in the way, drops back when the player runs or
// aims, hides behind the player in a fight and looks round them now and then, and comes out boasting when it is over.
// With nothing else to do it goes to look at things that can be used, and points the way if the player is stuck.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { HIT } from '../../world/physics.js';
import { addUse } from '../../world/script.js';
import { chance, rnd } from '../brains/job.js';
import { Follower } from './friend.js';
import { NPC } from './person.js';
import { placeOf } from './place.js';

const HOVER = 1.3;
const _p = new THREE.Vector3();
const _e = new THREE.Vector3();

/** What it whistles with a mood. The speech code turns the syllables into notes. */
const TOOTS = {
  attention: 'Pip!',
  delight: 'Pip pip peep!',
  alarm: 'Peep! Peep!',
  sulk: 'Poo.',
  bravado: 'Pa pa peep!',
  curious: 'Pip pip?',
  no: 'Poo poo.',
  yes: 'Pip pip.',
  proud: 'Pip pa peep.',
  sad: 'Poo oo.',
  wave: 'Pip peep!',
  point: 'Peep pip!',
  laugh: 'Pip pip pip pip!',
};
const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, few: 3, several: 4, fanfare: 5, slide: 2, sniff: 1, long: 1 };
/** Its lines are stage directions, '[two notes: yes]': whistle about that much. */
function notes(text) {
  const w = text.toLowerCase().match(/[a-z]+/g) || [];
  const n = COUNT[w.find((k) => COUNT[k])] || 2;
  const say = Array(n).fill(w.includes('low') || w.includes('falling') || w.includes('down') ? 'poo' : 'pip');
  return say.join(' ') + (/\?/.test(text) ? '?' : w.includes('fanfare') || /!/.test(text) ? '!' : '.');
}

/** Where it goes, in the player's axes: to the side, ahead, up. */
const POST = {
  show: [1.2, 2.05, 1.4],
  walk: [1.55, 1.5, 1.5],
  run: [1.05, -0.5, 1.6],
  tuck: [0.5, -0.95, 1.5],
  peek: [0.88, 0.45, 1.62],
};

class Tail extends Follower {
  constructor(n, o) {
    super(n, { side: -1, ...o }); // the player's gun is on the right
    this.yaw = n.G.player.yaw;
    this.stance = 'show';
    this.safe = 9;
    this.seenFoe = 0;
    this.peekT = rnd(2, 5);
    this.nose = rnd(5, 9);
    this.still = 0;
    this.visit = null;
    this.known = new WeakSet(); // things it has already been to look at
  }
  step(dt) {
    const { n } = this;
    const P = n.G.player;
    this._mood(dt, P);
    if ((this.t -= dt) > 0) return;
    const gone = 0.16 - this.t;
    this.t = 0.16;
    const d = n.distTo(P.pos);
    this._lost(gone, d, Math.abs(P.pos.y - n.pos.y));
    const v = this._visit(P, gone);
    const q = POST[this.stance];
    if (!v) this._post(P, q);
    n.plane = P.pos.y;
    n.hover = v ? v.up : q[2] - (P.crouched ? 0.45 : 0);
    if (this.stance === 'show' && n.body.mood === 'sleep') n.hover = 1;
    if (n.distTo(_p) < 0.22 && !n.path) return;
    const ok = n.walkTo(_p, { run: true, near: 0.12 });
    this.noWay = ok ? 0 : this.noWay + gone;
  }
  /** The place for this stance, on whichever side there is room. */
  _post(P, q) {
    // turn with the player, but not with every look about
    const off = Math.atan2(Math.sin(P.yaw - this.yaw), Math.cos(P.yaw - this.yaw));
    const slack = P.speed > 1 || q[1] < 1 ? 0.12 : 0.62;
    if (Math.abs(off) > slack) this.yaw += off * 0.45;
    const a = this.yaw;
    const y = P.pos.y + Math.min(q[2], P.height);
    for (const s of [this.side, -this.side]) {
      const dx = Math.cos(a) * q[0] * s - Math.sin(a) * q[1];
      const dz = -Math.sin(a) * q[0] * s - Math.cos(a) * q[1];
      const d = Math.hypot(dx, dz);
      const h = this.n.L.phys.ray(P.pos.x, y, P.pos.z, dx / d, 0, dz / d, d + 0.3, HIT.MOVE);
      const k = h ? (h.t - 0.32) / d : 1;
      _p.set(P.pos.x + dx * clamp(k, 0, 1), P.pos.y, P.pos.z + dz * clamp(k, 0, 1));
      if (k < 0.62) continue;
      this.side = s;
      return;
    }
  }
  _mood(dt, P) {
    const { n } = this;
    if ((this.seenFoe -= dt) <= 0) {
      this.seenFoe = 0.4;
      this.foe = n.danger(24);
    }
    this.safe = this.foe || P.aiming > 0.4 ? 0 : this.safe + dt;
    if (this.foe && !this.fought) {
      this.fought = true;
      n.emote('alarm', 1);
      this.peekT = rnd(2.5, 5);
    }
    const was = this.stance;
    if (this.safe < 1.3) {
      this.peekT -= dt;
      if (this.peekT < -1.5) this.peekT = rnd(4, 9);
      this.stance = this.peekT < 0 ? 'peek' : 'tuck';
      this.visit = null;
      if (this.foe && (this.stance !== was || (n.body.mood === 'calm' && this.stance === 'tuck'))) {
        n.body.emote(this.stance === 'tuck' ? 'hide' : 'attention', this.stance === 'tuck' ? 0 : 1.6);
      }
      this.still = 0;
      return;
    }
    if (this.fought) {
      this.fought = false;
      n.emote(chance(0.6) ? 'bravado' : 'delight');
    } else if (was === 'tuck' && n.body.mood === 'hide') n.body.emote('calm');
    this.stance = P.speed > 4.4 ? 'run' : P.speed > 1 ? 'walk' : 'show';
    this._idle(dt, P);
  }
  /** The player has stopped. Look at things, then point the way, then nod off. */
  _idle(dt, P) {
    const { n } = this;
    if (P.speed > 0.6 || n.talking) {
      if (n.body.mood === 'sleep') n.emote('attention');
      if (P.speed > 0.6) this.still = 0;
      if (P.speed > 3.4) this.visit = null;
      return;
    }
    this.still += dt;
    if (this.still > 45 && !this.visit) {
      if (n.body.mood !== 'sleep') n.body.emote('sleep', 0);
      return;
    }
    if (this.visit || (this.nose -= dt) > 0 || n.G.talk.choice) return;
    this.nose = rnd(7, 13);
    this.visit = (this.still > 13 && this._way(P)) || this._thing(P);
  }
  /** Something near that can be used and that it has not been to yet. */
  _thing(P) {
    const { n } = this;
    for (const u of n.L.uses) {
      if (u.follow || u.off || !u.pos || this.known.has(u) || (u.when && !u.when())) continue;
      const dx = u.pos.x - P.pos.x;
      const dz = u.pos.z - P.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 6.5 || d < 1 || Math.abs(u.pos.y - P.eye.y) > 1.8) continue;
      if (!n.L.phys.sees(P.eye.x, P.eye.y, P.eye.z, u.pos.x - (dx / d) * 0.3, u.pos.y, u.pos.z - (dz / d) * 0.3)) continue;
      this.known.add(u);
      const back = Math.min(0.85, d * 0.5);
      const side = 0.45 * this.side;
      const x = u.pos.x - (dx / d) * back + (dz / d) * side;
      const z = u.pos.z - (dz / d) * back - (dx / d) * side;
      return { x, z, up: clamp(u.pos.y - P.pos.y + 0.12, 0.7, 2.2), at: u.pos, t: 3, mood: 'curious' };
    }
    return null;
  }
  /** A few metres along the way to the current goal, pointing. */
  _way(P) {
    const { n } = this;
    let to = n.G.script?.goal?.at;
    if (typeof to === 'function') to = to();
    if (!to || Math.hypot(to.x - P.pos.x, to.z - P.pos.z) < 5) return null;
    const path = n.L.nav?.path(P.pos, { x: to.x, y: to.y ?? P.pos.y, z: to.z });
    if (!path?.length) return null;
    let q = P.pos;
    for (const k of path) {
      const d = Math.hypot(k.x - P.pos.x, k.z - P.pos.z);
      if (!n.L.phys.sees(P.eye.x, P.eye.y, P.eye.z, k.x, k.y + 1.3, k.z)) break;
      q = k;
      if (d > 3) break;
    }
    const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z);
    if (d < 1) return null;
    const r = Math.min(d, 3) / d;
    const at = { x: to.x, y: (to.y ?? 0) + 1.2, z: to.z };
    return { x: P.pos.x + (q.x - P.pos.x) * r, z: P.pos.z + (q.z - P.pos.z) * r, up: 1.45, at, t: 3.4, mood: 'point' };
  }
  _visit(P, dt) {
    const v = this.visit;
    if (!v) return null;
    const { n } = this;
    _p.set(v.x, P.pos.y, v.z);
    if (n.distTo(_p) < 0.6) {
      if (!v.there) {
        v.there = true;
        n.body.pointAt = v.at;
        n.emote(v.mood);
      }
      v.t -= dt;
    } else v.t -= dt * 0.4;
    if (v.t > 0 && Math.hypot(v.x - P.pos.x, v.z - P.pos.z) < 8) return v;
    n.body.pointAt = null;
    this.visit = null;
    return null;
  }
  /** What it is looking at when it is not looking at the player. */
  eyes(out) {
    const P = this.n.G.player;
    if (this.visit) return out.copy(this.visit.at);
    if (this.foe) return this.foe.center(out);
    return out.copy(P.eye).addScaledVector(P.dir, 7);
  }
}

export class Kettle extends NPC {
  constructor(G, who, mark, o = {}) {
    super(G, who, mark, { walk: 2.6, run: 8.5, accel: 4.6, turn: 5, fly: true, solid: false, doorway: true, ...o });
    this.hover = this.lift = o.hover ?? (o.do === 'sleep' ? 0.3 : HOVER);
    this.rest = this.hover; // height it goes back to
    this.plane = this.pos.y; // level it flies at over a drop
    this.body.hover = this.lift;
    this.tootAt = 0;
    this.back = 0;
    this.pats = 0;
    const on = (type, fn) => this.offs.push(G.events.on(type, fn));
    on('died', () => this.emote('sad', 5));
    on('ring', () => !this.asleep && !this.fright && chance(0.5) && this.emote('attention'));
    if (o.pat !== false) this._pat();
  }
  _follower(o) {
    return new Tail(this, o);
  }
  /** It does not fight. It has opinions. */
  fight(on = true) {
    if (on) this.emote('bravado');
    return this;
  }
  hold() {
    return this;
  }
  emote(name, sec) {
    this.body.emote(name, sec);
    this.toot(TOOTS[name]);
    return this;
  }
  toot(text) {
    if (!text || this.G.time < this.tootAt) return;
    this.tootAt = this.G.time + 0.8;
    this.G.audio?.voice?.(this.who, text, { at: this });
  }
  /**
   * Fly to a point and stay there: a mark (it hovers above it) or { x, y, z } (y is where the kettle itself should be).
   * o: { emote: mood on arrival ('proud', null for none), sec, stay: seconds before it comes back to following (1.5), or true,
   *      through: go through walls and grilles, near } Resolves with true when it is there.
   */
  async sendTo(p, o = {}) {
    const q = placeOf(this.G, p);
    const f = this.L.phys.floor(q.x, q.z, q.y + 0.3, 12);
    const high = typeof p !== 'string' && (f === null || q.y - f > 0.4);
    const was = this.follower || this.after;
    this.follower = null;
    this.after = was;
    const at = { x: q.x, y: high ? (f ?? this.pos.y) : q.y, z: q.z, yaw: q.yaw };
    const there = await this.goToMark(at, { run: true, near: 0.12, ...o, alt: high ? q.y : undefined });
    if (this.gone) return new Promise(() => {});
    if (!there) return false;
    if (o.emote !== null) this.emote(o.emote || 'proud', o.sec);
    this.back = o.stay === true ? 0 : (o.stay ?? 1.5) || 0.01;
    return true;
  }
  set(what, o = {}) {
    this.rest = o.hover ?? (what === 'sleep' ? 0.3 : HOVER);
    this.follower = this.after = null;
    return super.set(what, o);
  }
  follow(on = true, o = {}) {
    super.follow(on, o);
    this.after = null;
    this.back = 0;
    this.hover = this.rest = HOVER;
    return this;
  }

  think(dt) {
    if (this.talking && !this.told1) this.toot(notes(this.G.talk.now?.text || ''));
    this.told1 = this.talking;
    if (this.back > 0 && !this.errand && (this.back -= dt) <= 0 && this.after) {
      this.follower = this.after;
      this.after = null;
      this.hover = this.rest = HOVER;
    }
    const e = this.errand;
    if (e) {
      this.plane = e.p.y;
      this.hover = e.alt !== undefined && this.distTo(e.p) < 5 ? e.alt - this.pos.y : this.rest;
    } else if (!this.follower) {
      this.plane = this.place.y;
      if (this.place.alt !== undefined) this.hover = this.place.alt - this.pos.y;
      else this.hover = this.rest;
    }
    this.through = !!e?.through;
    super.think(dt);
    this._heading();
  }
  _finish(ok) {
    const e = this.errand;
    super._finish(ok);
    if (e && ok) this.place.alt = e.alt;
  }
  /** Has it got up (or down) to where it was sent? */
  _there(e) {
    return e.alt === undefined || Math.abs(this.pos.y + this.lift - e.alt) < 0.22;
  }
  _look(dt) {
    super._look(dt);
    if (!this.look && this.follower) this.look = this.follower.eyes(_e);
  }
  _heading() {
    this.strafe = true;
    const v = Math.hypot(this.vel.x, this.vel.z);
    if (v > 1.7) this.turnTo(Math.atan2(-this.vel.x, -this.vel.z));
    else if (this.look) this.turnTo(this.look);
    else if (this.place.yaw !== undefined && !this.follower) this.turnTo(this.place.yaw);
  }
  /** Nothing scares it as long as nobody sees. With somebody to hide behind, Tail does it. */
  _scared(dt) {
    if (this.follower || this.o.alert === 'stay' || this.asleep) return false;
    if ((this.dangerT -= dt) > 0) return false;
    this.dangerT = 0.7;
    const foe = this.danger(18);
    if (foe && this.body.mood !== 'hide') this.emote('hide', 0);
    else if (!foe && this.body.mood === 'hide') this.emote('bravado');
    if (this.alarmed === 'new') {
      this.alarmed = 'known';
      if (!foe) this.emote('alarm');
    }
    return false;
  }
  _aside() {
    return false;
  }

  // ---- flying -----------------------------------------------------------------------------------------------------
  /** Straight there if nothing is in between, round by the floor if there is, straight anyway if there is no way round. */
  walkTo(p, o = {}) {
    if (this.fixed) {
      this.fixed = false;
      this.body.play('idle');
    }
    const q = { x: p.x, y: p.y ?? this.pos.y, z: p.z };
    if (o.direct || o.through || this._open(q)) return super.walkTo(q, { ...o, direct: true });
    return super.walkTo(q, o) || super.walkTo(q, { ...o, direct: true });
  }
  getOff() {
    this.fixed = false;
    this.body.play('idle');
  }
  footOf(p) {
    return { x: p.x, y: p.y, z: p.z };
  }
  _open(q) {
    const { x, y, z } = this.pos;
    const h = this.lift;
    const dx = q.x - x;
    const dy = q.y + this.hover - (y + h);
    const dz = q.z - z;
    const d = Math.hypot(dx, dy, dz);
    if (d < 0.05) return true;
    const { phys } = this.L;
    for (const low of [0.12, -0.16]) {
      if (phys.ray(x, y + h + low, z, dx / d, dy / d, dz / d, d, HIT.MOVE)) return false;
    }
    return true;
  }
  _advance(dt) {
    const { pos: p, vel: v, L } = this;
    const ox = p.x;
    const oz = p.z;
    this._shy(dt);
    p.x += v.x * dt;
    p.z += v.z * dt;
    if (!this.through) {
      _p.set(p.x, p.y + this.lift - 0.22, p.z);
      L.phys.resolve(_p, 0.25, 0.44, this._res);
      p.x = _p.x;
      p.z = _p.z;
    }
    this._height(dt);
    this.speed = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-4);
  }
  /** Not through the player's face. */
  _shy(dt) {
    const P = this.G.player;
    if (!P.active || Math.abs(this.pos.y - P.pos.y) > 1.6) return;
    const dx = this.pos.x - P.pos.x;
    const dz = this.pos.z - P.pos.z;
    const d = Math.hypot(dx, dz) || 0.01;
    if (d > 0.75) return;
    this.vel.x += (dx / d) * (0.75 - d) * 60 * dt;
    this.vel.z += (dz / d) * (0.75 - d) * 60 * dt;
  }
  /** Keep the right height above the floor, over crates, under beams, and level across a drop. */
  _height(dt) {
    const p = this.pos;
    const { phys } = this.L;
    const f = phys.floor(p.x, p.z, p.y + 0.9, 40);
    let y = f;
    if (f === null || f < Math.min(p.y, this.plane) - 0.9) y = Math.max(f ?? -1e9, this.plane);
    p.y = damp(p.y, y, 6, dt);
    const ahead = 0.18;
    const top = phys.floor(p.x + this.vel.x * ahead, p.z + this.vel.z * ahead, p.y + this.lift + 0.35, this.lift + 0.3);
    let h = Math.max(this.hover, top === null ? 0 : top - p.y + 0.42);
    if (!this.through) {
      const roof = phys.ray(p.x, p.y + 0.5, p.z, 0, 1, 0, h, HIT.MOVE);
      if (roof) h = Math.max(0.4, Math.min(h, 0.5 + roof.t - 0.38));
    }
    this.lift = damp(this.lift, h, 4.5, dt);
    this.body.hover = this.lift;
  }

  // ---- being liked ------------------------------------------------------------------------------------------------
  _pat() {
    this.pat = addUse(this.L, {
      label: () => `Pat ${this.name}`,
      reach: 1.9,
      cone: 0.965,
      follow: () => this.body.head(_e),
      when: () => !this.talk && !this.asleep && !this.errand && !this.chatting && !this.fright && this.body.mood !== 'hide',
      fn: () => {
        this.pats = this.G.time - (this.patAt ?? -99) < 6 ? this.pats + 1 : 1;
        this.patAt = this.G.time;
        this.emote(['delight', 'laugh', 'proud', 'no'][Math.min(3, this.pats - 1)]);
        this.G.audio?.at?.('pat', this.pos, { vol: 0.6 });
      },
    });
  }
  dispose() {
    this.pat?.remove();
    super.dispose();
  }
}

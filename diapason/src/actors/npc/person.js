// Somebody on your side: what they notice, how they walk, sit, talk and take orders. See ../npc.js for how levels use this.
//
// In think(), the first of these that applies has the say: getting up, a walk ordered by the level, a conversation,
// a fight, a scare, following, and last the chore.
import * as THREE from 'three';
import { angleDelta, dampAngle, smooth } from '../../core/util.js';
import { CAST } from '../../story/cast.js';
import { HIT } from '../../world/physics.js';
import { addUse } from '../../world/script.js';
import { Actor } from '../actor.js';
import { makeBody } from '../bodies.js';
import { Job, chance, rnd } from '../brains/job.js';
import { doAt, patrol, stopOf, stroll } from './chores.js';
import { Fighter, Follower, scare } from './friend.js';
import { clearOf, inDoorway, placeOf, sizeOf, unseen } from './place.js';
import { poseTool, toolMesh } from './tools.js';

const VERGERS = new Set(['verger', 'officer', 'timpanist', 'stroud', 'ambry']);
const VOICES = ['clarinet', 'bassoon', 'oboe', 'cornet'];
const HANDS_FREE = new Set(['idle', 'sit', 'lean', 'watch', 'drink']);
const _head = new THREE.Vector3();
const _aim = new THREE.Vector3();

/** People who are not in story/cast.js get an entry while the game runs, so that their lines have a name and a voice. */
function introduce(who, look, o) {
  const c = CAST[who];
  if (c && !c.made) return c;
  const k = [...who].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  return (CAST[who] = {
    made: true,
    name: o.name || (VERGERS.has(look) ? 'Verger' : 'Crew'),
    color: o.color || (VERGERS.has(look) ? '#d9785f' : '#d8ccb2'),
    voice: o.voice || (VERGERS.has(look) ? 'trombone' : VOICES[k % VOICES.length]),
    pitch: o.pitch || 0.84 + (k % 5) * 0.08,
  });
}

export class NPC extends Actor {
  constructor(G, who, mark, o = {}) {
    const look = o.look || who;
    const at = placeOf(G, mark);
    const p = o.doorway ? at : clearOf(G.level, at);
    super(G, {
      ...{ hp: 90, walk: 1.45, run: 4.3, turn: 7, accel: 8, solid: true },
      ...sizeOf(look),
      ...o,
      ...{ x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0, team: o.team || (VERGERS.has(look) ? 'verger' : 'crew') },
    });
    this.who = who;
    this.o = { ...o };
    this.name = o.name || introduce(who, look, o).name;
    this.immortal = true;
    this.ghost = true; // nobody shoots at people who are not fighting
    this.body = makeBody(G, look, { team: this.team, seed: o.seed, scale: o.scale });
    this.body.root.position.copy(this.pos);
    this.body.root.rotation.y = this.yaw;
    this.place = { ...p, yaw: p.yaw || 0 };
    this.chore = o.do || 'idle';
    this.route = o.route ? o.route.map((s) => stopOf(G, s)) : null;
    this.range = o.wander || 0;
    if (o.pace === 'run') this.walk = 3.2;
    else if (o.pace > 0) this.walk = o.pace;
    Object.assign(this, { leg: 0, roam: 0, slow: 1, crouch: 0, aiming: false, settled: false, doing: null });
    Object.assign(this, { fixed: false, slide: null, asleep: false, held: null, carried: null });
    Object.assign(this, { errand: null, chatting: false, follower: null, fighter: null, fright: null });
    Object.assign(this, { asideT: 0, offT: 0, seeT: 0, rising: 0, upAt: 15, greetAt: 0, dangerT: rnd(0, 0.6), deck: null, deckT: 0 });
    this.job = new Job();
    this.gl = { on: 0, rest: rnd(0, 2), check: rnd(0, 0.4), near: 0 }; // glancing at the player
    this.lines = Array.isArray(o.chat) ? [...o.chat] : null;
    this.offs = [G.events.on('alert', (a) => this._alert(a))];
    if (o.held) this.hold(o.held);
    if (o.talk) this.setTalk(o.talk, o);
    if (o.follow) this.follow(true, o.follow === true ? {} : o.follow);
    if (o.fight) this.fight(true, o.fight === true ? {} : o.fight);
  }

  // ---- for levels -------------------------------------------------------------------------------------------------
  /** Say a line in turn with everybody else's. Resolves when it has been read. */
  say(text, o) {
    const S = this.G.script;
    return S && !S.dead ? S.say(this.who, text, o) : this.G.talk.line(this.who, text, o);
  }
  /** Say it in passing, if nobody else is talking. */
  bark(text) {
    return this.G.talk.bark(this.who, text);
  }
  /**
   * Walk to a mark (or { x, y, z, yaw }, or an actor) and stay there. o: { run, near, direct, do: chore once there }
   * Resolves with true on arrival, false if another order came first. Never hangs: somebody who cannot get there is put there.
   */
  goToMark(mark, o = {}) {
    if (this.gone) return Promise.resolve(false);
    this._finish(false);
    this._drop();
    this.crouch = 0;
    return new Promise((ok) => {
      this.errand = { near: 0.35, ...o, p: placeOf(this.G, mark), ok, t: 0, limit: 0, retry: 0, fails: 0 };
    });
  }
  /** Same, without the promise. (Actor plans again by passing its own goal back in, which is not a new order.) */
  goTo(p, o = {}) {
    if (p === this.goal) return super.goTo(p, o);
    this.goToMark(p, o);
    return true;
  }
  /** Go ahead of the player to a mark, waiting whenever they fall behind. Resolves when both are there. */
  lead(mark, o = {}) {
    const p = this.goToMark(mark, o);
    if (this.errand) this.errand.lead = { wait: o.wait ?? 7, back: o.back ?? 4, holding: false, waved: 0 };
    return p;
  }
  /** Walk away and leave the level once out of sight. */
  async leave(mark, o) {
    const there = await this.goToMark(mark, o);
    if (!there || this.gone) return false;
    for (let t = 0; t < 6 && !unseen(this.G, this.pos); t += 0.25) {
      await this.G.script.wait(0.25);
      if (this.gone) return false;
    }
    this.remove();
    return true;
  }
  /** Face a point, an actor or a yaw, and keep facing it. */
  face(p) {
    super.face(p?.pos || p);
    this.place.yaw = this.wantYaw;
  }
  /** Change what it is doing. Somebody who was following stops. o: { at: mark, held, seat, height, wander, route } */
  set(what, o = {}) {
    if (this.follower) this.follow(false);
    Object.assign(this.o, o);
    if (o.at !== undefined) this.place = placeOf(this.G, o.at);
    if (this.place.yaw === undefined) this.place.yaw = this.yaw;
    if (o.held !== undefined) this.hold(o.held);
    this.route = o.route ? o.route.map((s) => stopOf(this.G, s)) : null;
    this.range = o.wander || 0;
    this.chore = what;
    this._drop();
    return this;
  }
  /** Put a gun or a hand prop in its hands (null: nothing). */
  hold(kind) {
    this.held = kind || null;
    this.body.setHeld?.(this.held);
    return this;
  }
  /** Any clip of the body: 'wave', 'salute', 'point', 'nod', 'shrug', 'throw' ... Returns seconds. */
  play(clip, o) {
    return this.body.play(clip, o) || 0;
  }
  /** Fipple's moods; people do the nearest gesture they have. */
  emote(name, sec) {
    if (this.body.emote) this.body.emote(name, sec);
    else this.body.play(name);
    return this;
  }
  /** Keep the eyes on a point, an actor or the player (true); null gives them back. */
  watchFor(p) {
    this.staring = p === true ? this.G.player : p || null;
    return this;
  }
  /** Walk with the player. o: { near, far } metres: when to stop, when to run. */
  follow(on = true, o = {}) {
    this._finish(false);
    this._drop();
    this.follower = on ? this._follower(o) : null;
    if (!on) this.place = this._here();
    this.crouch = 0;
    this.slow = 1;
    return this;
  }
  _follower(o) {
    return new Follower(this, o);
  }
  /**
   * Fight on the player's side: take cover, fire badly, shout. Knocked down now and then, never lost.
   * o: { gun, hold: mark or true (stay about there), radius, bold: shoot at those who have not noticed anybody yet }
   */
  fight(on = true, o = {}) {
    if (this.fighter) this.fighter.stop();
    this.fighter = on ? new Fighter(this, o) : null;
    this.immortal = !on || !!o.immortal;
    this.ghost = !on;
    if (on && !this.fighter.armed) this.hold(o.gun || (this.team === 'verger' ? 'verger' : 'carbine'));
    this._drop();
    return this;
  }
  /**
   * What happens when the player uses "Talk to <name>": a list of lines ('own line' or [who, text, o]), a list of such lists
   * (one conversation each time, the last one again and again), or an async function (npc) => {}. null: nothing to say.
   */
  setTalk(talk, o = {}) {
    this.talk = talk || null;
    this.talkO = { label: o.label, once: !!o.once, reach: o.reach };
    this.told = 0;
    if (!talk || this.use) return this;
    this.use = addUse(this.L, {
      label: () => this.talkO.label || `Talk to ${this.name}`,
      reach: this.talkO.reach || 2.5,
      cone: 0.84,
      follow: () => this.body.head(_head),
      when: () => this.canTalk(),
      fn: () => this._converse(),
    });
    return this;
  }
  canTalk() {
    const T = this.G.talk;
    if (!this.talk || this.chatting || this.down || this.rising > 0 || this.errand || this.fright) return false;
    if (T.choice || (T.now && !T.now.bark) || this.G.cineCam || this.G.player.frozen) return false;
    return !this.fighter?.busy;
  }
  /** Put it somewhere at once: a mark, a point or an actor. That is its place from now on. */
  warp(mark, yaw) {
    const p = placeOf(this.G, mark);
    this._drop();
    this.slide = null;
    this.fixed = false;
    this.pos.set(p.x, p.y, p.z);
    this.vel.set(0, 0, 0);
    this.grounded = false;
    this.yaw = this.wantYaw = yaw ?? p.yaw ?? this.yaw;
    this.place = this._here();
    return this;
  }
  /** Hold its gun on something (a point, an actor, the player with true) without firing; null lowers it. */
  aimAt(target) {
    this.target = target === true ? this.G.player : target || null;
    this.aiming = !!this.target;
    return this;
  }
  /** Turn to a target and point the gun at the middle of it. */
  _level(t) {
    const e = this.eye;
    const p = t.center ? t.center(_aim) : _aim.copy(t.eye || t.pos || t);
    this.turnTo(p);
    this.body.aim?.(Math.atan2(e.x - p.x, e.z - p.z), Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z)));
  }

  // ---- every frame ------------------------------------------------------------------------------------------------
  update(dt) {
    if (this.down && this.downT > this.upAt) this.getUp();
    if (!this.fly) this._ride(dt);
    super.update(dt);
    if (this.carried) poseTool(this.carried, this.carried.name, this.body, this.speed);
    this.born = true;
  }
  think(dt) {
    this._look(dt);
    if (this.rising > 0) {
      this.rising -= dt;
      if (this.rising <= 0) this.ghost = !this.fighter;
      return;
    }
    if (this.slide) return;
    if (this.target) this._level(this.target);
    if (this.errand) return this._run(dt);
    if (this.chatting) return this._listen();
    if (this.fighter?.step(dt)) return;
    if (this._scared(dt)) return;
    if (this._aside(dt)) return;
    if (this.follower) return this.follower.step(dt);
    this._chores(dt);
  }
  /** On a lift: go where the floor goes. Walking finds that out by itself, standing and sitting do not. */
  _ride(dt) {
    if ((this.deckT -= dt) <= 0) {
      this.deckT = 0.4;
      const h = this.L.phys.ray(this.pos.x, this.pos.y + 0.45, this.pos.z, 0, -1, 0, 0.9, HIT.MOVE);
      this.deck = h?.c.vel ? h.c : null;
      if (this.deck && !this.fixed && !this.down) this.pos.y = h.y;
    }
    const c = this.deck;
    if (!c?.on || this._res.on === c) return;
    for (const p of this.settled || this.fixed ? [this.pos, this.place] : [this.pos]) {
      p.x += c.vel[0] * dt;
      p.y += c.vel[1] * dt;
      p.z += c.vel[2] * dt;
    }
  }
  /** Getting on and off seats is a slide, sitting is staying put; the rest is walking. */
  _steer(dt) {
    const s = this.slide;
    if (!s && !this.fixed) return super._steer(dt);
    if (s) {
      const { x, z } = this.pos;
      s.t = Math.min(1, s.t + dt / s.sec);
      const k = smooth(s.t);
      this.pos.set(s.x0 + (s.x - s.x0) * k, s.y0 + (s.y - s.y0) * k, s.z0 + (s.z - s.z0) * k);
      this.vel.set((this.pos.x - x) / dt, 0, (this.pos.z - z) / dt);
      if (s.t >= 1) {
        this.slide = null;
        this.fixed = s.fixed;
        this.vel.set(0, 0, 0);
        if (s.then) this.walkTo(...s.then);
      }
    } else this.vel.set(0, 0, 0);
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.yaw = dampAngle(this.yaw, this.wantYaw, this.turn, dt);
  }

  // ---- walking, as the rest of this file and npc/ do it ------------------------------------------------------------
  get moving() {
    return !!(this.path || this.slide);
  }
  /** Set off, getting up first if need be. False when there is no way. */
  walkTo(p, o = {}) {
    if (this.fixed && !this.slide) this.getOff();
    if (this.slide) {
      this.slide.then = [p, o];
      return true;
    }
    this.strafe = !!o.strafe;
    return super.goTo(p, o);
  }
  turnTo(p) {
    super.face(p?.pos || p);
  }
  /** Move without walking: onto a seat (fixed) or off it. */
  slideTo(p, fixed = false) {
    const { x, y, z } = this.pos;
    const d = Math.hypot(p.x - x, p.z - z);
    this.path = null;
    this.slide = { x0: x, y0: y, z0: z, x: p.x, y: p.y ?? y, z: p.z, t: 0, sec: Math.max(0.05, d / 0.85), fixed, then: null };
  }
  getOff() {
    this.body.play('idle');
    this.fixed = false;
    this.slideTo(this.footOf(this._here()));
  }
  /** Where to stand before sitting down there: the nearest free floor in front of it. */
  footOf(p) {
    const a = p.yaw ?? this.yaw;
    const n = this.L.nav?.node(p.x - Math.sin(a) * 0.55, p.y, p.z - Math.cos(a) * 0.55, 0.8);
    return n && Math.abs(n.y - p.y) < 0.5 ? { x: n.x, y: n.y, z: n.z } : { x: p.x, y: p.y, z: p.z };
  }
  /** Height of whatever there is to sit on at a place, 0 for nothing. */
  seatAt(p) {
    if (this.o.seat) return this.o.seat;
    const y = this.L.phys.floor(p.x, p.z, p.y + 0.8, 0.9);
    return y !== null && y - p.y > 0.25 ? y - p.y : 0;
  }
  /** Tell the body about a seat the level has given a height for. */
  useSeat() {
    if (this.o.seat) this.body.seat = this.o.seat;
  }
  _here() {
    return { x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: this.wantYaw };
  }
  /** Drop whatever is going on; think() picks up what should come next. */
  _drop() {
    this.job.stop();
    this.fright?.stop();
    this.fright = null;
    this.stop();
    this.strafe = false;
    this.asideT = 0;
  }

  // ---- hands ------------------------------------------------------------------------------------------------------
  /** Stop what the hands are doing. Whoever is sitting stays sitting. */
  handsOff() {
    if (this.fixed) this.body.play('nod');
    else this.body.play('idle');
  }
  /** A prop for a moment, unless the level gave it something to hold. */
  prop(kind) {
    if (!this.held) this.body.setHeld?.(kind);
  }
  /** Something bigger than a hand: 'broom', 'crate' or null. */
  tool(kind) {
    if (this.carried) this.carried.removeFromParent();
    this.carried = kind ? toolMesh(this.G, kind, this.body.u) : null;
    if (this.carried) this.body.root.add(this.carried);
    if (kind && this.held) this.body.setHeld?.(null);
    else if (!kind && this.held) this.body.setHeld?.(this.held);
  }

  // ---- the chore --------------------------------------------------------------------------------------------------
  _chores(dt) {
    if (this.asideT > 0) {
      this.asideT -= dt;
      if (this.path) return;
      this.strafe = false;
      if (this.asideT > 0) return;
    }
    if (!this.job.on) this.job.start(this.chore, this._work());
    if (this.settled && !this.moving && !this.fixed) this._mind(dt);
    this.job.step(dt);
  }
  _work() {
    if (this.route) return patrol(this);
    if (this.range && this.chore !== 'sweep') return stroll(this);
    return doAt(this, this.place, this.chore);
  }
  /** Standing at a job: go back if somebody pushed, turn to whoever has stopped to look. */
  _mind(dt) {
    const P = this.G.player.pos;
    const { place } = this;
    if (this.distTo(place) > 0.45 + this.roam) {
      this.offT += dt;
      if (this.offT > 1 && Math.hypot(P.x - place.x, P.z - place.z) > 0.95) {
        this.offT = 0;
        this.job.stop();
        return;
      }
    } else this.offT = 0;
    if (!this.doing?.social || this.o.glance === false || this.target) return;
    if (this.gl.near > 0.8) this.turnTo(P);
    else if (this.gl.near <= 0 && place.yaw !== undefined) this.turnTo(place.yaw);
  }

  /** The player is walking straight at it: a step to the side it is already on. */
  _aside() {
    const P = this.G.player;
    const v = Math.hypot(P.vel.x, P.vel.z);
    if (this.fixed || this.path || v < 0.8 || !P.active) return false;
    const dx = this.pos.x - P.pos.x;
    const dz = this.pos.z - P.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 1.6 || d < 0.05 || Math.abs(this.pos.y - P.pos.y) > 1.4) return false;
    if ((dx * P.vel.x + dz * P.vel.z) / (d * v) < 0.72) return false;
    const nx = -P.vel.z / v;
    const nz = P.vel.x / v;
    const side = nx * dx + nz * dz >= 0 ? 1 : -1;
    for (const s of [side, -side]) {
      const x = this.pos.x + nx * s * 0.85;
      const z = this.pos.z + nz * s * 0.85;
      const n = this.L.nav?.node(x, this.pos.y, z, 0.5);
      if (!n || Math.abs(n.y - this.pos.y) > 0.4 || inDoorway(this.L, x, this.pos.y, z)) continue;
      this.walkTo({ x, y: n.y, z }, { direct: true, near: 0.12, strafe: true });
      this.asideT = rnd(1.4, 2.4);
      return true;
    }
    return false;
  }

  // ---- orders -----------------------------------------------------------------------------------------------------
  _run(dt) {
    const e = this.errand;
    e.t += dt;
    if (e.lead && this._wait(e, dt)) return;
    if (e.limit && e.t > e.limit && (e.t > e.limit + 7 || unseen(this.G, this.pos))) return this._put(e); // also when the way ends short of it
    if (this.moving) return;
    const to = e.do && this._isSeat(e) ? this.footOf(e.p) : e.p;
    // if the player is standing on the spot, a polite distance from them will do
    const P = this.G.player;
    const near = P.active && !e.do && !this.fly && Math.hypot(P.pos.x - to.x, P.pos.z - to.z) < 1.1 ? 1.35 : e.near;
    if (this.distTo(to) < near + 0.35 && Math.abs(this.pos.y - to.y) < 1.2) {
      if (e.p.yaw !== undefined) this.turnTo(e.p.yaw);
      if (!this._there(e) || (e.lead && !this._together(e))) return;
      return this._finish(true);
    }
    if ((e.retry -= dt) > 0) return;
    e.retry = 0.7;
    if (this.walkTo(to, near === e.near ? e : { ...e, near })) {
      if (!e.limit) e.limit = e.t + (this._length() / (e.run ? this.run : this.walk)) * 1.6 + 5;
    } else if (++e.fails > 5 && (unseen(this.G, this.pos) || e.fails > 16)) this._put(e);
  }
  /** (Fipple also has a height to reach.) */
  _there() {
    return true;
  }
  _isSeat(e) {
    return ['sit', 'sleep', 'lean'].includes(e.do) || (e.do === 'type' && this.seatAt(e.p) > 0);
  }
  _length() {
    let d = 0;
    let q = this.pos;
    for (const p of this.path || []) {
      d += Math.hypot(p.x - q.x, p.z - q.z);
      q = p;
    }
    return d;
  }
  /** It could not walk there, so it is there. */
  _put(e) {
    this.warp(e.p);
    this._finish(true);
  }
  _finish(ok) {
    const e = this.errand;
    if (!e) return;
    this.errand = null;
    this.stop();
    if (e.lead) this.slow = 1;
    if (ok) {
      this.place = { ...e.p, yaw: e.p.yaw ?? this.wantYaw };
      this.chore = e.do || 'idle';
      this.route = null;
      this.range = 0;
    }
    e.ok(ok);
  }
  /** Leading: stop and look back when the player has dropped behind. */
  _wait(e, dt) {
    const l = e.lead;
    const P = this.G.player;
    const d = this.distTo(P.pos);
    const ahead = Math.hypot(P.pos.x - e.p.x, P.pos.z - e.p.z) > this.distTo(e.p) + 1.5;
    if (!l.holding && d > l.wait && ahead && !this.slide) {
      l.holding = true;
      l.waved = rnd(0.6, 1.4);
      this.stop();
    } else if (l.holding && (d < l.back || !ahead)) l.holding = false;
    // no use leading from behind
    this.slow = !e.run && d < 4 && P.speed > this.walk ? Math.min(2.6, (P.speed * 1.12) / this.walk) : 1;
    if (!l.holding) return false;
    e.t -= dt; // waiting does not count
    this.turnTo(P.pos);
    if ((l.waved -= dt) < 0) {
      l.waved = rnd(6, 11);
      this.body.play(chance(0.6) ? 'wave' : 'point');
    }
    return true;
  }
  _together(e) {
    const P = this.G.player;
    if (Math.hypot(P.pos.x - e.p.x, P.pos.z - e.p.z) < e.lead.back + 1.5) return true;
    this.turnTo(P.pos);
    return false;
  }

  // ---- company ----------------------------------------------------------------------------------------------------
  async _converse() {
    const { talk, G } = this;
    this.chatting = true;
    this._drop();
    if (this.fixed) this.handsOff();
    try {
      if (typeof talk === 'function') await talk(this);
      else await this._lines(talk);
    } catch (e) {
      if (this.gone) return;
      console.error(`Talk with ${this.who} stopped`, e);
      G.events.emit('script-error', e);
    }
    if (this.gone) return;
    this.chatting = false;
    this.told++;
    if (this.talkO.once && this.talk === talk) this.talk = null;
  }
  async _lines(talk) {
    const many = Array.isArray(talk[0]) && Array.isArray(talk[0][0]);
    const lines = many ? talk[Math.min(this.told, talk.length - 1)] : talk;
    const S = this.G.script;
    for (const l of lines) {
      const [who, text, o] = typeof l === 'string' ? [this.who, l] : l;
      await (S && !S.dead ? S.say(who, text, o) : this.G.talk.line(who, text, o));
      if (this.gone) return;
    }
  }
  _listen() {
    if (this.path) this.stop();
    if (!this.fixed && this.distTo(this.G.player.pos) < 6) this.turnTo(this.G.player.pos);
  }
  get eye() {
    if (!this.born || this.down) return super.eye;
    return this.body.head(this._eye || (this._eye = new THREE.Vector3()));
  }
  /** Look that way for a while: yaw from where it faces, pitch up, seconds. */
  see(yaw, pitch, sec) {
    const a = this.yaw + yaw;
    const p = this._see || (this._see = new THREE.Vector3());
    p.set(this.pos.x - Math.sin(a) * 6, this.pos.y + 1.55 + pitch * 6, this.pos.z - Math.cos(a) * 6);
    this.seeT = sec;
  }
  /** Where the eyes are: whoever is talking, then the player for a moment, then the work. */
  _look(dt) {
    const P = this.G.player;
    const said = this.G.talk.now;
    this.seeT -= dt;
    const glance = this._glance(dt);
    if (this.asleep) this.look = null;
    else if (this.staring) this.look = this.staring.eye || this.staring.pos || this.staring;
    else if (this.chatting || (this.talking && !this.path && this.distTo(P.pos) < 12)) this.look = P.eye;
    else if (said?.actor && said.actor !== this && !this.path && this.distTo(said.actor.pos) < 7) this.look = said.actor.eye;
    else this.look = glance ? P.eye : this.seeT > 0 ? this._see : null;
  }
  _glance(dt) {
    const { gl, G } = this;
    const P = G.player;
    gl.on -= dt;
    gl.rest -= dt;
    if ((gl.check -= dt) > 0) return gl.on > 0;
    gl.check = 0.25;
    const dx = this.pos.x - P.pos.x;
    const dz = this.pos.z - P.pos.z;
    const d = Math.hypot(dx, dz);
    const shown = P.active && d < 5.5 && Math.abs(this.pos.y - P.pos.y) < 2;
    const met = shown && d < 2.2 && (dx * P.dir.x + dz * P.dir.z) / (d || 1) > 0.8;
    gl.near = met ? Math.min(2, gl.near + 0.25) : Math.max(0, gl.near - 0.12);
    if (gl.on > 0) return true;
    if (!shown || this.o.glance === false || (gl.rest > 0 && !met)) return false;
    const off = Math.abs(angleDelta(this.yaw, Math.atan2(dx, dz)));
    if (off > 1.9 && d > 2.4) return false;
    if (!this.L.phys.sees(P.eye.x, P.eye.y, P.eye.z, this.pos.x, this.pos.y + this.height * 0.75, this.pos.z)) return false;
    gl.on = rnd(1.1, 2.4);
    gl.rest = gl.on + rnd(4, 11);
    this._greet();
    return true;
  }
  _greet() {
    if (this.G.time < this.greetAt || this.errand || this.chatting || this.asleep || this.fright || this.fighter?.busy) return;
    this.greetAt = this.G.time + rnd(30, 60);
    if (this.lines?.length && this.bark(this.lines[0])) this.lines.shift();
    else if (HANDS_FREE.has(this.chore) && !this.follower && chance(0.45)) this.body.play(this.team === 'verger' ? 'salute' : 'nod');
  }

  // ---- trouble ----------------------------------------------------------------------------------------------------
  /** The nearest enemy who is after somebody, close enough to worry about. */
  danger(reach = 16) {
    let best = null;
    let bd = reach;
    for (const a of this.L.actors) {
      if (a.down || a.dead || !a.foe || !this.G.combat.hostile(this.team, a.team)) continue;
      const d = this.distTo(a.pos);
      if (d < bd && Math.abs(a.pos.y - this.pos.y) < 5) {
        bd = d;
        best = a;
      }
    }
    return best;
  }
  _alert(a) {
    if (this.o.alert === 'stay' || this.down) return;
    if (a === 'red') this.dangerT = Math.min(this.dangerT, 0);
    this.alarmed = a === 'red' ? 'new' : null;
    if (a === 'amber' && !this.errand && !this.fixed && !this.fighter) {
      this.body.play('alert');
      this.see(rnd(-1.4, 1.4), 0.1, 1.6);
    }
  }
  /** Ducking, running for shelter, sitting it out. True while there is something to be scared of. */
  _scared(dt) {
    if (this.fighter || this.o.alert === 'stay') return false;
    if (!this.fright) {
      if ((this.dangerT -= dt) > 0) return false;
      if (this.follower && this.distTo(this.G.player.pos) > 10) return false; // more frightened of being left
      this.dangerT = rnd(0.5, 0.9);
      const foe = this.danger();
      if (!foe && this.alarmed !== 'new') return false;
      this.alarmed = this.alarmed && 'known';
      this._drop();
      this.fright = new Job();
      this.fright.start('fright', scare(this));
    }
    if (this.fright.step(dt)) return true;
    this.fright = null;
    this.crouch = 0;
    return false;
  }

  hurt(hit) {
    const d = super.hurt(hit);
    if (!d && this.immortal && !this.down && hit.by === this.G.player && hit.kind !== 'ring') this.body.flinch?.(hit, 8);
    return d;
  }
  armor(d) {
    return d * 0.6;
  }
  onHurt() {
    this.fighter?.hurt();
  }
  onDown() {
    this._finish(false);
    this._drop();
    this.fighter?.stop();
    this.fixed = false;
    this.slide = null;
    this.crouch = 0;
    this.aiming = false;
    this.upAt = rnd(12, 20);
    this.fighter?.fell();
    this.help ||= addUse(this.L, {
      label: () => `Help ${this.name} up`,
      hold: 1.1,
      reach: 2.6,
      cone: 0.72,
      thru: true,
      follow: () => _head.set(this.pos.x, this.pos.y + 0.45, this.pos.z),
      when: () => this.down && this.downT > 1.2,
      fn: () => this.getUp(true),
    });
  }
  /** Back on its feet, none the worse. */
  getUp(helped = false) {
    if (!this.down) return;
    this.down = false;
    this.downT = 0;
    this.hp = this.maxHp;
    this.ghost = true;
    this.rising = (this.body.play('getup') || 1) + 0.6;
    this.fighter?.rose(helped);
    this.G.events.emit('got-up', { actor: this, helped });
  }

  remove() {
    this._finish(false);
    super.remove();
  }
  dispose() {
    this.gone = true;
    this.job.stop();
    for (const off of this.offs) off();
    this.use?.remove();
    this.help?.remove();
    this.fighter?.stop();
    super.dispose();
  }
}

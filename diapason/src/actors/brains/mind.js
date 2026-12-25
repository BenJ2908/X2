// What a side knows and agrees on. One Mind per level, made when the first enemy arrives and dropped on a restart.
//
//   beliefs   where each side last knew each foe to be. Everybody acts on these, never on where the foe really is
//   turns     how many may shoot, rush, leap or lob at the player at once; the rest move, cover or talk
//   thinking  one path and one hard thought per frame, so twelve enemies cost no more than four
//   ears      footsteps, shots and shouts, passed to whoever is close enough
import * as THREE from 'three';
import { clamp, lerp, remap } from '../../core/util.js';
import { HIT } from '../../world/physics.js';
import { CoverMap } from './cover.js';
import { Voice, PRIO } from './voice.js';
import { tellsFor } from './tells.js';
import { takeStock } from './squad.js';
import { rnd } from './job.js';

/**
 * How hard the shift is, by save.data.difficulty: Day shift, Swing, Graveyard. (The player also takes 0.55, 0.85 or 1.25 of
 * the damage, see player.js, so this is about how many act at once, how long they wait and how well they aim.)
 */
export const SKILL = [
  {
    guns: 2, // shooting at once
    flankers: 1,
    rushers: 1,
    leaps: 1, // ticks in the air or on your face
    react: 1.6, // multiplies reaction times
    windup: 1.35, // multiplies every telegraph
    rest: 1.55, // multiplies the pause after an attack
    settle: 3.4, // seconds in the open before their aim is as good as it gets
    aim: 0.46, // that best: how many shots are aimed true at close range
    grace: 2.4, // seconds after first contact in which nobody is aimed at truly
    lead: 0.35, // how much of your movement they allow for
    flank: 19, // seconds between tries
    push: 13,
    lob: 24,
    camp: 12, // seconds in one spot before something is thrown at you
    warn: 1.0, // extra warning from anyone you cannot see
  },
  {
    guns: 3,
    flankers: 1,
    rushers: 1,
    leaps: 2,
    react: 1,
    windup: 1,
    rest: 1,
    settle: 2.4,
    aim: 0.68,
    grace: 1.3,
    lead: 0.8,
    flank: 11,
    push: 8,
    lob: 15,
    camp: 7.5,
    warn: 0.75,
  },
  {
    guns: 4,
    flankers: 2,
    rushers: 2,
    leaps: 3,
    react: 0.7,
    windup: 0.8,
    rest: 0.72,
    settle: 1.4,
    aim: 0.85,
    grace: 0.6,
    lead: 1,
    flank: 7,
    push: 5,
    lob: 10,
    camp: 5,
    warn: 0.55,
  },
];
const GAP = { gun: 0.34, rush: 1.6, leap: 0.45, big: 2.4 }; // seconds between two enemies being given the same sort of turn
const FLOOR_MAX = 9; // bodies left lying about before the oldest is cleared away
const ON_SCREEN = Math.cos(0.92);

const _a = new THREE.Vector3();

/** What one side believes about one foe. */
export class Belief {
  constructor(target) {
    this.target = target;
    this.pos = new THREE.Vector3(); // feet
    this.eye = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.facing = new THREE.Vector3(0, 0, -1);
    this.known = false;
    this.seen = -99; // when somebody last saw it
    this.heard = -99;
    this.since = 0; // when it was last lost and found again
    this.anchor = new THREE.Vector3();
    this.still = 0; // seconds it has stayed about there
    this.flank = this.push = this.lob = 0; // earliest time for the next of each
    this.first = -99; // first contact
  }
  saw(now) {
    const t = this.target;
    if (!this.known) this.first = now;
    if (now - this.seen > 3) this.since = now;
    this.pos.copy(t.pos);
    this.eye.copy(t.eye);
    this.vel.copy(t.vel);
    if (t.dir) this.facing.set(t.dir.x, 0, t.dir.z).normalize();
    else this.facing.set(-Math.sin(t.yaw), 0, -Math.cos(t.yaw));
    this.seen = now;
    this.known = true;
  }
  /** Heard, guessed or been told: about here, give or take `err` metres. */
  told(p, now, err = 0) {
    if (!this.known) this.first = now;
    const a = Math.random() * 6.283;
    const r = Math.sqrt(Math.random()) * err;
    this.pos.set(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r);
    this.eye.set(this.pos.x, this.pos.y + (this.target.height || 1.7) * 0.9, this.pos.z);
    this.vel.set(0, 0, 0);
    this.heard = now;
    this.known = true;
  }
  /** Seconds since anybody saw it. */
  ago(now) {
    return now - this.seen;
  }
}

export class Mind {
  constructor(G, L) {
    this.G = G;
    this.L = L;
    this.time = 0;
    this.men = []; // every enemy still on its feet
    this.fallen = [];
    this.nets = new Map(); // team -> Map(target -> Belief)
    this.queue = []; // who is waiting for a path
    this.thoughts = 1;
    this.stockIn = 0.5;
    this.earIn = 0;
    this.turns = { gun: [], rush: [], leap: [], big: [] };
    this.lastTurn = { gun: -9, rush: -9, leap: -9, big: -9 };
    this.lines = new Map(); // verger group -> Line
    /** What anyone watching the player could tell. */
    this.prey = { settle: 0, eyes: 0, winding: false, weak: false, vel: new THREE.Vector3(), hurtAt: -9, shotAt: -9 };
    this.cover = L.coverMap ||= new CoverMap(L);
    this.voice = new Voice(this);
    this.tells = tellsFor(G);
    this.root = this.tells.root;
    this.root.removeFromParent();
    this.fields = []; // dampers that are humming
    this.hazards = []; // see hazards.js
    this.hushed = false; // the player is inside one
    this.duckAt = 0;
    this.dazzle = 0;
    this.alarmed = false;
    this.alarmBy = null; // whoever is running for the bell
    this.shots = G.save?.data?.stats?.shots || 0;
    this.note = null; // tests may set this: note(what, enemy, extra)
    L.mind = this;
    L.add(this);
  }
  get skill() {
    return SKILL[this.G.save?.data?.difficulty ?? 1] || SKILL[1];
  }

  /** Something that goes on by itself: fn(dt) is called every frame until it returns true. */
  hazard(fn) {
    this.hazards.push(fn);
  }

  // ---- who is here -------------------------------------------------------------------------
  join(e) {
    this.men.push(e);
  }
  leave(e) {
    const i = this.men.indexOf(e);
    if (i >= 0) this.men.splice(i, 1);
    this.done(e, 0);
    this.lines.get(e.group || e.team)?.drop(e);
  }
  /** What `team` knows about `target` (made on first asking). */
  belief(team, target) {
    let n = this.nets.get(team);
    if (!n) this.nets.set(team, (n = new Map()));
    let b = n.get(target);
    if (!b) n.set(target, (b = new Belief(target)));
    return b;
  }

  update(dt) {
    this.time += dt;
    this.thoughts = this.men.length > 9 ? 2 : 1;
    this.tells.clear();
    this._watch(dt);
    this._listen(dt);
    this._paths();
    this._deal();
    this._settleBeliefs(dt);
    this.stockIn -= dt;
    if (this.stockIn <= 0) {
      this.stockIn = 0.5;
      takeStock(this);
      this._tidy();
      this._standDown();
    }
    for (const l of this.lines.values()) l.update(dt);
    for (let i = this.hazards.length - 1; i >= 0; i--) if (this.hazards[i](dt)) this.hazards.splice(i, 1);
    this.voice.update();
    this._silence();
    this._dazzle(dt);
  }

  // ---- watching the player --------------------------------------------------------------------
  _watch(dt) {
    const P = this.G.player;
    const p = this.prey;
    let eyes = 0;
    for (const e of this.men) if (e.see && e.foe === P) eyes++;
    p.eyes = eyes;
    p.vel.lerp(P.vel, 1 - Math.exp(-7 * dt));
    // Their aim settles while the player stands in plain sight, less far if the player keeps walking, not at all if they run,
    // and it comes apart when the player is gone.
    const to = eyes ? clamp(1 - Math.hypot(P.vel.x, P.vel.z) / 5.6) : 0;
    p.settle = to > p.settle ? Math.min(to, p.settle + dt / this.skill.settle) : Math.max(to, p.settle - dt * 0.6);
    const W = this.G.weapons;
    p.winding = !!(W?.reloading ?? W?.reload > 0);
    p.weak = P.hp < P.maxHp * 0.34;
  }
  /** Would the player see it if nothing stood between? */
  onScreen(pos) {
    const P = this.G.player;
    const x = pos.x - P.eye.x;
    const y = (pos.y || 0) + 1 - P.eye.y;
    const z = pos.z - P.eye.z;
    const d = Math.hypot(x, y, z) || 1;
    return (x * P.dir.x + y * P.dir.y + z * P.dir.z) / d > ON_SCREEN;
  }
  /** How likely e's next shot is to be aimed true. The rest go past on purpose. */
  aim(e, d) {
    let k;
    if (e.foe?.isPlayer) {
      if (this.time - e.belief.first < this.skill.grace) return 0;
      k = this.skill.aim * lerp(0.4, 1, this.prey.settle) * (d < 8 ? 1 : remap(d, 8, 42, 1, 0.42));
      if (this.G.player.crouched) k *= 0.8;
      if (!this.onScreen(e.pos)) k *= 0.6;
      if (this.handsFull) k *= 0.6;
    } else k = remap(d, 5, 42, 0.5, 0.25);
    if (e.speed > 0.9) k *= 0.7;
    if (e.brave) k *= 1.3;
    return k * (e.spec.aim ?? 1);
  }
  /** Is this one steadier than usual? Near an officer, or inside a silence. */
  bravery(e) {
    for (const o of this.men) {
      if (o.team !== e.team || o === e) continue;
      if (o.commands && o.state === 'fighting' && o.distTo(e.pos) < 10) return true;
      if (o.fieldOn && o.distTo(e.pos) < o.fieldR) return true;
    }
    return false;
  }

  // ---- turns ----------------------------------------------------------------------------------
  /** Both of the player's hands are on a wheel, or something else that takes its time. One at a time, please, and not too carefully. */
  get handsFull() {
    return this.G.player.focus?.hold > 1 && this.G.input.down('use');
  }
  limit(kind) {
    const S = this.skill;
    if (kind === 'rush') return S.rushers;
    if (kind === 'leap') return S.leaps;
    if (kind === 'big') return 1;
    let n = S.guns;
    const b = this.nets.size && this._playerSeenFor();
    if (b < 3.5) n--; // a fight opens slowly
    if (this.prey.weak && this.G.save?.data?.difficulty < 2) n--;
    return this.handsFull ? 1 : Math.max(1, n);
  }
  _playerSeenFor() {
    let first = this.time;
    for (const n of this.nets.values()) {
      const b = n.get(this.G.player);
      if (b?.known) first = Math.min(first, b.first);
    }
    return this.time - first;
  }
  /** Ask every frame until it says yes. Give the turn back with done(). Only the player is protected this way. */
  ask(e, kind = 'gun') {
    if (e.token === kind) return true;
    if (e.token || this.time < e.restUntil) return false;
    if (!e.foe?.isPlayer) {
      e.token = kind;
      e.turnAt = this.time;
      return true;
    }
    e.askAt = this.time;
    e.asks = kind;
    return false;
  }
  /** Take a turn at once if there is room for one (a volley is one decision, not three). more: this many above the limit will do. */
  take(e, kind = 'gun', more = 0) {
    if (e.token) return e.token === kind;
    if (e.foe?.isPlayer) {
      if (this.turns[kind].length >= this.limit(kind) + more) return false;
      this.turns[kind].push(e);
      this.lastTurn[kind] = this.time;
    }
    e.token = kind;
    e.turnAt = this.time;
    return true;
  }
  done(e, rest = 1) {
    if (!e.token) return;
    const l = this.turns[e.token];
    const i = l.indexOf(e);
    if (i >= 0) l.splice(i, 1);
    e.token = null;
    e.restUntil = this.time + rest * this.skill.rest;
  }
  /** Hand out free turns, longest-waiting and best-placed first. */
  _deal() {
    const now = this.time;
    for (const kind in this.turns) {
      const l = this.turns[kind];
      for (const e of l)
        if (e.down || e.dead || now - e.turnAt > 9) {
          this.done(e, 1);
          break;
        }
      if (l.length >= this.limit(kind) || now - this.lastTurn[kind] < GAP[kind]) continue;
      let best = null;
      let bs = -1e9;
      for (const e of this.men) {
        if (e.asks !== kind || e.token || now - e.askAt > 0.12) continue;
        const s = (now - e.restUntil) * 0.8 + (this.onScreen(e.pos) ? 2 : 0) + (e.clear ? 1.5 : 0) - (e.dist || 0) * 0.05;
        if (s > bs) {
          bs = s;
          best = e;
        }
      }
      if (!best) continue;
      best.token = kind;
      best.turnAt = now;
      this.lastTurn[kind] = now;
      l.push(best);
    }
  }

  // ---- thinking in turn --------------------------------------------------------------------------
  /** One hard thought (a cover search, a throw) is allowed per frame: `yield () => mind.think()` before each. */
  think() {
    if (this.thoughts <= 0) return false;
    this.thoughts--;
    return true;
  }
  /** Ask for a path. e.way goes 'wait' -> 'ok' | 'none' within a few frames. */
  request(e, goal, o = {}) {
    e.way = 'wait';
    e.wayTo = { x: goal.x, y: goal.y ?? e.pos.y, z: goal.z };
    e.wayO = o;
    if (e.queued) return;
    e.queued = true;
    this.queue.push(e);
  }
  _paths() {
    let n = this.queue.length > 5 ? 2 : 1;
    while (n > 0 && this.queue.length) {
      const e = this.queue.shift();
      e.queued = false;
      if (e.down || e.dead || e.way !== 'wait') continue;
      e.way = e.goTo(e.wayTo, e.wayO) ? 'ok' : 'none';
      if (!e.wayO.direct) n--;
    }
  }

  // ---- ears ----------------------------------------------------------------------------------------
  _listen(dt) {
    this.earIn -= dt;
    if (this.earIn > 0) return;
    this.earIn = 0.1;
    const G = this.G;
    const P = G.player;
    if (!P.active || P.dead) return;
    const n = G.save?.data?.stats?.shots || 0;
    let r = P.noise || 0;
    let kind = 'step';
    if (n !== this.shots) {
      this.shots = n;
      this.prey.shotAt = this.time;
      r = Math.max(r, G.weapons?.quiet ? 6 : 38);
      kind = 'shot';
      this._underFire(P);
    } else if (r > 16) kind = 'shot'; // whoever made that noise did not do it with their feet
    if (r > 1) this.noise(P.pos, r, P, kind);
  }
  /** Something made a sound that carries r metres in the open. kind: 'step' | 'shot' | 'shout' | 'thud' */
  noise(pos, r, by, kind = 'step') {
    const team = by?.team;
    for (const e of [...this.men]) {
      if (e === by || (team && kind !== 'thud' && !this.G.combat.hostile(e.team, team))) continue;
      const d = Math.hypot(pos.x - e.pos.x, (pos.y - e.pos.y) * 1.5, pos.z - e.pos.z);
      if (d > r) continue;
      let loud = 1 - d / r;
      if (e.state !== 'fighting' && !this.L.phys.sees(pos.x, pos.y + 1.2, pos.z, e.pos.x, e.pos.y + 1.5, e.pos.z)) {
        if (d > r * 0.62) continue; // walls eat the rest
        loud *= 0.6;
      }
      e.hear(pos, by, kind, loud);
    }
  }
  /** Shots going past keep heads down. */
  _underFire(P) {
    for (const e of this.men) {
      if (e.state !== 'fighting' || !e.see) continue;
      _a.set(e.pos.x - P.eye.x, e.pos.y + 1 - P.eye.y, e.pos.z - P.eye.z);
      const d = _a.length();
      if (d > 45) continue;
      const off = Math.sqrt(Math.max(0, 1 - Math.pow(_a.dot(P.dir) / d, 2))) * d;
      if (off < 1.1 && _a.dot(P.dir) > 0) e.pinned = Math.min(1.4, e.pinned + 0.16);
    }
  }
  /** e has seen something: tell the others, by voice, so it takes them a moment. */
  shout(e, b, r = 24) {
    for (const o of this.men) {
      if (o === e || o.team !== e.team || o.state === 'fighting' || o.asleep) continue;
      const d = o.distTo(e.pos);
      if (d > (e.group && o.group === e.group ? r * 1.8 : r)) continue;
      o.callIn = Math.min(o.callIn, rnd(0.35, 0.8) + d * 0.02);
      o.callOf = b;
    }
  }

  /** The same, but all they learn is that something is wrong round here. */
  stirUp(e, r) {
    for (const o of this.men) {
      if (o === e || o.team !== e.team || o.asleep || o.state === 'fighting' || o.state === 'arriving' || o.distTo(e.pos) > r) continue;
      o.aware = Math.max(o.aware, 0.7);
      o._follow(e.lead || e.pos, 8);
      o.become('searching');
    }
  }

  // ---- the alarm ---------------------------------------------------------------------------------------
  /** Nearest call point: marks whose names start with `call`. */
  callPoint(e) {
    if (!this.calls) {
      this.calls = [];
      for (const [n, m] of this.L.marks) if (n.startsWith('call')) this.calls.push(m);
    }
    let best = null;
    let bd = 45;
    for (const m of this.calls) {
      const d = Math.hypot(m.x - e.pos.x, m.z - e.pos.z) + Math.abs(m.y - e.pos.y) * 2;
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    return best;
  }
  /** Bells, red lamps, and everybody on their side comes looking. */
  raiseAlarm(e, at = e.pos) {
    if (this.alarmed) return;
    this.alarmed = true;
    this.wasAlert = this.L.alert;
    this.L.setAlert(this.L.def.alarm || 'red');
    this.G.audio?.at?.('alarm', at, { range: 90 });
    this.G.events.emit('alarm', { actor: e, at });
    this.stirUp(e, 70);
    // nobody sleeps through that, though some take longer over it than others
    for (const o of this.men) if (o.asleep && o.team === e.team && o.distTo(at) < 45) o.later(rnd(1, 3.5), () => o.rouse(at));
  }
  /** Everybody on one side forgets what the trouble was and is back at his post: a scene, or the player has been caught. */
  standDown(team = 'verger') {
    for (const e of [...this.men]) if (e.team === team) e.forget();
    this.nets.delete(team);
    this.alarmBy = null;
    if (!this.alarmed) return;
    this.alarmed = false;
    this.G.events.emit('alarm-over');
  }
  /** When the last of them gives up looking, the lamps go back to how they were. */
  _standDown() {
    if (!this.alarmed || this.L.alert !== 'red') return;
    for (const e of this.men) if (e.state === 'fighting' || e.state === 'searching') return;
    this.alarmed = false;
    this.L.setAlert(this.wasAlert || 'green');
    this.G.events.emit('alarm-over');
  }

  // ---- beliefs ----------------------------------------------------------------------------------------
  _settleBeliefs(dt) {
    const now = this.time;
    for (const net of this.nets.values())
      for (const [t, b] of net) {
        if (t.dead && !t.isPlayer) {
          net.delete(t);
          continue;
        }
        if (!b.known) continue;
        const gone = now - b.seen;
        // for half a second they can guess where someone was heading
        if (gone > 0.25 && gone < 0.75) {
          b.pos.addScaledVector(b.vel, dt);
          b.eye.addScaledVector(b.vel, dt);
        }
        if (Math.hypot(b.pos.x - b.anchor.x, b.pos.z - b.anchor.z) > 2.6) {
          b.anchor.copy(b.pos);
          b.still = 0;
        } else b.still += dt;
      }
  }
  /** Can anybody on this side see it right now? */
  watched(b) {
    return this.time - b.seen < 0.5;
  }

  // ---- losses -------------------------------------------------------------------------------------------
  /** One of ours is down. */
  fell(e) {
    this.leave(e);
    this.fallen.push(e);
    let near = null;
    let nd = 18;
    for (const o of this.men) {
      if (o.team !== e.team) continue;
      const d = o.distTo(e.pos);
      if (o.state === 'fighting' && d < nd && !o.machine) {
        nd = d;
        near = o;
      }
      if (o.buddy === e) {
        o.buddy = null;
        o.shaken = true;
      }
    }
    if (!near) return;
    const alone = !this.men.some((o) => o !== near && o.team === near.team && o.state === 'fighting');
    near.later(alone ? 1.1 : 0.45, () => this.voice.say(near, alone ? 'last' : 'down', PRIO.news));
  }
  /** Too many lying about costs frames. The oldest one nobody is looking at goes; guards on watch may still need to find theirs. */
  _tidy() {
    const l = this.fallen;
    for (let i = l.length - 1; i >= 0; i--) if (l[i].dead) l.splice(i, 1);
    if (l.length <= FLOOR_MAX) return;
    const P = this.G.player;
    const i = l.findIndex((e) => !e.keep && e.downT > 6 && (!this.onScreen(e.pos) || e.pos.distanceTo(P.pos) > 45 || l.length > FLOOR_MAX + 5));
    if (i < 0) return;
    const e = l[i];
    l.splice(i, 1);
    e.remove();
  }

  // ---- things that happen to the player's senses ----------------------------------------------------------
  /** Inside a damper's field there is no Ring and hardly any sound. */
  _silence() {
    const G = this.G;
    const P = G.player;
    let on = false;
    for (const d of this.fields) if (d.fieldOn && P.active && !P.dead && d.within(P.eye)) on = true;
    if (on !== this.hushed) this._hush(on);
    if (on && this.time > this.duckAt) {
      this.duckAt = this.time + 0.3;
      this.G.music?.duck?.(0.88, 0.6);
    }
  }
  _hush(on) {
    const G = this.G;
    this.hushed = on;
    if (G.weapons) G.weapons.canRing = !on;
    if (on) this.mixWas = G.audio?.mixed || 'play';
    G.audio?.mix?.(on ? 'silence' : this.mixWas === 'silence' ? 'play' : this.mixWas);
    G.events.emit('silence', on);
  }
  /** A flash charge went off in the player's face. k 0..1 */
  blind(k) {
    if (k <= 0.02) return;
    this.dazzle = Math.max(this.dazzle, k);
    if (k > 0.35 && !this.hushed) {
      this.G.audio?.mix?.('muffled');
      this.deaf = true;
    }
  }
  _dazzle(dt) {
    if (this.dazzle <= 0) return;
    this.dazzle = Math.max(0, this.dazzle - dt * 0.52);
    const u = this.G.engine?.post?.u?.flash;
    const k = this.G.settings?.reduce ? 0.35 : 1;
    if (u) u.value = Math.pow(this.dazzle, 1.5) * 5 * k;
    if (this.deaf && this.dazzle < 0.25) {
      this.deaf = false;
      if (!this.hushed) this.G.audio?.mix?.('play');
    }
  }

  /** Straight line from a to b that a shot could travel. */
  shotLine(ax, ay, az, bx, by, bz) {
    return this.L.phys.sees(ax, ay, az, bx, by, bz, HIT.SHOT);
  }

  dispose() {
    if (this.hushed) this._hush(false);
    if (this.dazzle > 0) {
      const u = this.G.engine?.post?.u?.flash;
      if (u) u.value = 0;
      if (this.deaf) this.G.audio?.mix?.('play');
    }
    this.hazards.length = 0;
    this.tells.clear();
    this.root.removeFromParent();
    this.gone = true;
    if (this.L.mind === this) this.L.mind = null;
  }
}

/** The mind of the level that is running. */
export function mindOf(G) {
  const L = G.level;
  return L.mind && !L.mind.gone ? L.mind : new Mind(G, L);
}

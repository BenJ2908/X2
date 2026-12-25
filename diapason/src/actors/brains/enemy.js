// What every enemy has in common: eyes and ears, a state of mind, legs, a gun hand and a body that can be hurt.
// What it does with them is one generator at a time (job.js), chosen by state: calm.js for the quiet life, each kind's own
// `*fight()` once it knows about you. Nobody here reads the player's position unless they can see them.
//
// state   arriving | unaware | curious | searching | fighting
// aware   0..1 while it is making up its mind; 'noticed' and 'spotted' go out on G.events
import * as THREE from 'three';
import { Actor } from '../actor.js';
import { makeBody } from '../bodies.js';
import { angleDelta, clamp, damp, dampAngle, lerp, remap } from '../../core/util.js';
import { HIT } from '../../world/physics.js';
import { Job, until, rnd } from './job.js';
import { stray } from './stray.js';
import { mindOf } from './mind.js';
import { PRIO } from './voice.js';
import { TEAL, EMBER } from './tells.js';
import * as calm from './calm.js';
import { drop } from './loot.js';

const _from = new THREE.Vector3();
const _at = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _g = new THREE.Vector3();
const _sh = [0, 1, 2, 3].map(() => new THREE.Vector3());

/** Half angle of the view cone in each state. */
const CONE = { arriving: 1.4, unaware: 1.0, curious: 1.15, searching: 1.3, fighting: 1.95 };
const LAMP = { len: 9.5, half: 0.3, beam: [1, 0.8, 0.5], pool: [1, 0.82, 0.55], bulb: [1, 0.86, 0.6] };

/** A mark by name, or a point as it is. */
export const markOf = (G, m) => {
  if (typeof m !== 'string') return m || null;
  const k = G.level.marks.get(m);
  if (!k) throw new Error(`Enemy: no mark "${m}"`);
  return k;
};

export class Enemy extends Actor {
  /** m: where it belongs. o: options from spawnEnemy. spec: its row in KINDS. */
  constructor(G, kind, m, o, spec) {
    const start = (o.from !== 'breach' && markOf(G, o.from)) || m;
    super(G, {
      x: start.x,
      y: start.y + (o.drop || 0),
      z: start.z,
      yaw: start.yaw,
      team: o.team || spec.team,
      group: o.group,
      name: o.name || spec.name,
      hp: o.hp ?? spec.hp,
      radius: spec.radius,
      height: spec.height,
      walk: spec.walk,
      run: spec.run,
      turn: spec.turn,
      accel: spec.accel,
    });
    this.kind = kind;
    this.o = o;
    this.spec = spec;
    this.gun = spec.gun || null;
    this.who = o.who || undefined;
    this.silent = !!o.silent;
    this.keep = !!o.keep;
    this.tall = this.height;
    this.mind = mindOf(G);
    this.post = { x: m.x, y: m.y, z: m.z, yaw: m.yaw || 0 };
    this.route = o.patrol?.length ? o.patrol.map((p) => this._stop(p)) : null;
    this.held = this._hold(o.hold);
    this.asleep = !!o.asleep;
    /** Came on shift quietly, so it can go back to being quiet. */
    this.wary = !!(this.route || o.beside || o.asleep || o.chat || o.alert === false);
    this.state = 'arriving';
    this.aware = 0;
    this.told = 0;
    this.foe = this.belief = null;
    this.see = this.clear = false;
    this.dist = 99;
    this.job = new Job();
    this.hands = new Job(); // shooting while the legs are busy (soldier.js)
    this.initTimers();
    this.body = makeBody(G, o.look || spec.look || kind, { team: this.team, ...o.body });
    this.body.setHeld?.(spec.held === undefined ? kind : spec.held);
    this.hasLamp = o.lamp ?? (!!this.route && this.team === 'verger');
    this._yawWas = this.yaw;
    this.mind.join(this);
  }
  initTimers() {
    this.t = 0;
    this.since = 0; // when the state last changed
    this.senseIn = Math.random() * 0.2;
    this.strayIn = 1 + Math.random();
    this.foeIn = 0;
    this.hurtAgo = 99;
    this.hurtBy = null;
    this.poise = this.spec.poise ?? 45;
    this.pinned = 0; // shots going past
    this.stunned = false;
    this.brave = false;
    this.callIn = 1e9; // a friend is shouting
    this.callOf = null;
    this.lead = null; // a noise or a glimpse worth a look
    this.leads = 0;
    this.act = ''; // what it is doing this moment, for tests and the arena's plan
    this.token = null; // which sort of turn it holds: 'gun' 'rush' 'leap' 'big'
    this.turnAt = 0;
    this.restUntil = 0;
    this.askAt = -9;
    this.asks = '';
    this.order = null; // from the squad
    this.errand = null; // the order being carried out
    this.way = null; // answer to the last path request
    this.queued = false;
    this.mag = this.gun?.mag ?? 0;
    this.lobs = this.spec.lobs ?? 0;
    this.bursts = 0; // since it last found the foe: the first ones go wide
    this.gaze = 0; // where the head points, relative to the chest
    this.gazeTo = 0;
    this.scan = false; // sweep the head while walking
    this.watch = false; // keep facing the foe
    this.aiming = false;
    this.crouch = 0;
    this.timers = [];
    this.entering = false;
    this.shook = 0;
  }
  /** One place on its round: a mark, or { at: mark, wait, clip }. (A string has an `at` of its own, so look at the type first.) */
  _stop(p) {
    return typeof p === 'object' && p.at ? { ...markOf(this.G, p.at), ...p } : markOf(this.G, p);
  }
  /** Sets off on a round from now on: marks, as for `patrol`. */
  rounds(list) {
    this.route = list.map((p) => this._stop(p));
    this.leg = this.step = undefined;
    if (this.state === 'unaware') this.job.stop();
  }
  _hold(h) {
    if (h === undefined || h === null || h === false) return null;
    if (h === true || typeof h === 'number') return { ...this.post, r: h === true ? 2.5 : h };
    const m = markOf(this.G, h);
    return { x: m.x, y: m.y, z: m.z, r: m.r ?? 4 };
  }
  get tells() {
    return this.mind.tells;
  }
  get color() {
    return this.team === 'verger' ? EMBER : TEAL;
  }

  // ---- every frame ---------------------------------------------------------------------------
  think(dt) {
    this.t += dt;
    this.hurtAgo += dt;
    this.pinned = Math.max(0, this.pinned - dt * 0.7);
    this.shook = Math.max(0, this.shook - dt);
    if (this.poise < (this.spec.poise ?? 45)) this.poise += dt * 14;
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const w = this.timers[i];
      if ((w.t -= dt) > 0) continue;
      this.timers.splice(i, 1);
      w.fn();
    }
    if ((this.strayIn -= dt) <= 0) {
      this.strayIn = 1;
      stray(this);
      if (this.down) return;
    }
    if (this.callIn < 1e8 && (this.callIn -= dt) <= 0) {
      this.callIn = 1e9;
      if (this.callOf?.known) this.heed(this.callOf);
    }
    this.senseIn -= dt;
    if (this.senseIn <= 0) {
      const gap = this.state === 'fighting' ? 0.18 : 0.15;
      this.sense(gap);
      this.senseIn += gap * rnd(0.9, 1.1);
    }
    if (!this.job.step(dt)) this._next();
    this.hands.step(dt);
    this._eyes(dt);
    this.height = this.crouch > 0.5 ? this.tall * 0.64 : this.tall;
    this.every?.(dt);
  }
  /** Do something in a while, unless it is down by then. */
  later(sec, fn) {
    this.timers.push({ t: sec, fn });
  }
  _next() {
    if (this.retired) return;
    if (this.G.player.dead && this.foe?.isPlayer) return this.job.start('relax', calm.relax(this));
    if (this.state === 'arriving') return this.job.start('arrive', this.arrive());
    if (this.state === 'fighting') return this.job.start('fight', this.fight());
    if (this.state === 'searching') return this.job.start('search', calm.search(this));
    if (this.state === 'curious') return this.job.start('curious', calm.curious(this));
    this.job.start('calm', calm.routine(this));
  }

  /** Change state of mind. */
  become(state) {
    if (this.state === state || this.down) return;
    const was = this.state;
    this.state = state;
    this.since = this.t;
    this.mind.done(this, 0);
    this.order = null;
    this.job.stop();
    this.aiming = false;
    if (state !== 'unaware') this.asleep = false;
    if (state === 'fighting') {
      this.fresh = was !== 'arriving';
      this.aware = 1;
      this.bursts = 0;
      this.lead = null;
      this._tell();
    } else if (state === 'unaware') {
      this.aware = 0;
      this.watch = false;
      this.crouch = 0;
      if (was === 'arriving') return; // clocked on, rather than calmed down
      this._tell();
      this.G.events.emit('calmed', { actor: this });
    } else if (state === 'searching') this.aware = was === 'fighting' ? 0.6 : Math.max(this.aware, 0.5);
    this.mind.note?.(state, this);
  }

  // ---- senses -----------------------------------------------------------------------------------
  /** Fight this one and nobody else (null: make up its own mind again). */
  setTarget(t) {
    this.forced = t || null;
    this.foeIn = 0;
    if (!t) return;
    this.foe = t;
    this.belief = this.mind.belief(this.team, t);
    if (!this.belief.known) this.belief.told(t.pos, this.mind.time, 0);
    if (this.state !== 'arriving') this.become('fighting');
  }
  _pickFoe() {
    if (this.forced && !this.forced.down && !this.forced.dead) return this.forced;
    const cur = this.foe;
    const ok = cur && !cur.down && !cur.dead && (cur.isPlayer ? cur.active : !cur.ghost) && this.G.combat.hostile(this.team, cur.team);
    if (ok && this.foeIn > 0) return cur;
    this.foeIn = rnd(0.7, 1.1);
    let best = null;
    let bs = 1e9;
    const weigh = (t) => {
      let s = Math.hypot(t.pos.x - this.pos.x, (t.pos.y - this.pos.y) * 1.5, t.pos.z - this.pos.z) * (t.isPlayer ? 0.72 : 1);
      if (s > 70) return;
      if (t === cur) s -= 3;
      if (t === this.hurtBy && this.hurtAgo < 4) s -= 9;
      if (s < bs + 14 && !this.canSee(t)) s += 14;
      if (s < bs) {
        bs = s;
        best = t;
      }
    };
    const P = this.G.player;
    if (P.active && this.G.combat.hostile(this.team, 'player')) weigh(P);
    for (const a of this.L.actors) if (!a.down && !a.dead && !a.ghost && a !== this && this.G.combat.hostile(this.team, a.team)) weigh(a);
    return best;
  }
  canSee(t) {
    const e = this.eye;
    const q = t.eye;
    const S = this.L.phys;
    return S.sees(e.x, e.y, e.z, q.x, q.y, q.z) || S.sees(e.x, e.y, e.z, t.pos.x, t.pos.y + (t.height || 1.7) * 0.55, t.pos.z);
  }
  sense(dt) {
    const M = this.mind;
    this.foeIn -= dt;
    const f = this._pickFoe();
    if (f !== this.foe) {
      this.foe = f;
      this.belief = f ? M.belief(this.team, f) : null;
      this.see = this.clear = false;
    }
    if (!this.asleep && this.state !== 'arriving' && this.state !== 'fighting') this._lookForFallen();
    if (!f) {
      this.see = this.clear = false;
      if (this.aware > 0 && this.state === 'unaware') this._notice(dt, false, 99, 0);
      return;
    }
    const b = this.belief;
    const e = this.eye;
    const q = f.eye;
    const d = Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z);
    const off = Math.abs(angleDelta(this.yaw + this.gaze, Math.atan2(e.x - q.x, e.z - q.z)));
    this.dist = d;
    const sharp = this.state === 'fighting' || this.state === 'arriving';
    const far = sharp ? 75 : (this.spec.sight ?? 27) * (this.state === 'unaware' ? 1 : 1.2);
    const near = d < 1.5 && !this.asleep && !(f.isPlayer && f.crouched && off > 1.7);
    const see = !this.asleep && d < far && (off < CONE[this.state] || (!sharp && off < 1.65 && d < 9) || near) && this.canSee(f);
    if (sharp) {
      if (see) {
        if (!this.see && M.time - (this.sawAt ?? -99) > 3) this.bursts = 0;
        if (this.state === 'fighting' && b.ago(M.time) > 6 && M.time - b.first > 8) M.voice.say(this, 'again', PRIO.news);
        this.sawAt = M.time;
        b.saw(M.time);
      }
      this.see = see;
      this.clear = see && M.shotLine(e.x, e.y - 0.16, e.z, q.x, q.y - 0.3, q.z);
      return;
    }
    this.clear = false;
    this.see = see;
    if (!this.asleep) this._notice(dt, see, d, off);
  }
  /** How well lit the player is where they stand: dark corners are for hiding in. */
  _light(t) {
    const L = this.L;
    if (!L.probes) return 1;
    L.probes.sample(t.pos.x, t.pos.y + 1, t.pos.z, _sh);
    const power = L.cellAt(t.pos.x, t.pos.y + 1, t.pos.z)?._p ?? 1;
    const lum = (_sh[0].x * 0.3 + _sh[0].y * 0.59 + _sh[0].z * 0.11) * power;
    let k = clamp(0.28 + (lum * 0.72) / (L.def.bright || 0.225), 0.28, 1);
    for (const e of this.mind.men) if (e.hasLamp && !e.asleep && e.lampHits?.(t)) k = 1.25;
    if (t.lamp) k = Math.max(k, 1.3);
    return k;
  }
  _notice(dt, see, d, off) {
    const f = this.foe;
    const hard = [0.7, 1, 1.35][this.G.save?.data?.difficulty ?? 1] ?? 1;
    if (see) {
      let k = 1 / remap(d, 2, 28, 0.3, 3.4); // per second, seen straight ahead in good light
      k *= off < 0.45 ? 1 : remap(off, 0.45, 1.7, 1, 0.22);
      if (f.isPlayer) {
        const v = f.speed || 0;
        k *= (f.crouched ? 0.55 : 1) * (v > 5 ? 1.5 : v < 0.4 ? 0.7 : 1) * this._light(f) * hard;
      }
      if (this.state !== 'unaware') k *= 1.7;
      this.aware = Math.min(1, this.aware + k * dt);
      this.fadeIn = 1.3;
      if (this.aware > 0.2) this._follow(f.pos, 0.6);
    } else if ((this.fadeIn = (this.fadeIn || 0) - dt) < 0) {
      const floor = this.state === 'searching' ? 0.5 : this.state === 'curious' ? 0.25 : 0;
      if (this.aware > floor) this.aware = Math.max(floor, this.aware - dt * 0.16);
    }
    this._tell();
    if (see && this.aware >= 1) this.spot();
    else if (this.aware > 0.4 && this.state === 'unaware') this.become('curious');
  }
  /** Keep the HUD informed of who is getting suspicious. */
  _tell() {
    const v = this.state === 'fighting' ? 1 : this.aware;
    if (Math.abs(v - this.told) < 0.03 && !(v === 0 && this.told > 0)) return;
    this.told = v;
    this.G.events.emit('noticed', { actor: this, level: v });
  }
  _follow(p, err) {
    this.lead ||= { x: 0, y: 0, z: 0 };
    if (Math.hypot(p.x - this.lead.x, p.z - this.lead.z) > 1.2) this.leads++;
    this.lead.x = p.x + (Math.random() - 0.5) * err;
    this.lead.y = p.y;
    this.lead.z = p.z + (Math.random() - 0.5) * err;
  }
  /** That is definitely somebody. */
  spot() {
    if (this.state === 'fighting' || this.down || !this.foe) return;
    this.belief.saw(this.mind.time);
    this.become('fighting');
    this.G.events.emit('spotted', { actor: this, target: this.foe });
  }
  /** A friend called out, or it has been told where to go. */
  heed(b) {
    if (this.down || this.state === 'fighting') return;
    this.foe = b.target;
    this.belief = b;
    this.become('fighting');
    this.fresh = false;
  }
  /** Never mind. Back where it was put, doing what it was doing. */
  forget() {
    if (this.down || this.state === 'arriving') return;
    this.foe = this.belief = this.forced = this.lead = this.task = null;
    this.foeIn = 0;
    this.leads = 0;
    this.leg = undefined;
    this.leaveSpot?.();
    this.stop();
    this.pos.set(this.post.x, this.post.y, this.post.z);
    this.yaw = this.post.yaw;
    this.asleep = !!this.o.asleep && !this.woken;
    if (this.state === 'unaware') this.job.stop();
    else this.become('unaware');
    this.aware = 0;
    this._tell();
  }
  /**
   * A small job for somebody on duty, before going back to the round: { at: mark or point, wait, clip, run, line: text, there(), done() }.
   * Only for the calm; whoever has noticed something drops it. Returns false if it cannot.
   */
  send(task) {
    if (this.state !== 'unaware' || this.asleep || this.down) return false;
    this.task = { ...task, to: this._stop(task.at) };
    this.job.stop();
    return true;
  }
  hear(pos, by, kind, loud) {
    if (this.down || this.state === 'arriving' || this.spec.deaf) return;
    if (this.asleep) {
      this.stir = (this.stir || 0) + loud * { shot: 0.9, shout: 0.6, thud: 0.2, step: 0.035 }[kind];
      if (this.stir > 1) this.rouse(pos);
      return;
    }
    const foe = by && by.team && this.G.combat.hostile(this.team, by.team);
    if (this.state === 'fighting') {
      if (!foe) return;
      const b = this.mind.belief(this.team, by);
      if (b.ago(this.mind.time) > 1.2) b.told(pos, this.mind.time, 0.5 + (1 - loud) * 4);
      return;
    }
    if (kind === 'shot' || kind === 'shout') {
      this.aware = Math.max(this.aware, 0.75);
      this._follow(pos, 2);
      this.become('searching');
    } else {
      this.aware = Math.min(0.92, this.aware + loud * (kind === 'thud' ? 0.6 : 0.17));
      this.fadeIn = 1.6;
      if (this.aware > 0.3) this._follow(pos, 1);
      if (this.aware > 0.4 && this.state === 'unaware') this.become('curious');
    }
    this._tell();
  }
  /** Wake it up. It sits a moment, says something, and goes to look at p. */
  rouse(p) {
    if (!this.asleep || this.down || this.job.name === 'wake') return;
    this._follow(p, 1);
    this.job.start('wake', calm.wake(this));
  }
  /** A colleague asleep on the floor at this time of day. */
  _lookForFallen() {
    if (this.found || this.machine) return;
    for (const a of this.mind.fallen) {
      if (a.team !== this.team || a.foundBy || a.dead) continue;
      const d = this.distTo(a.pos);
      if (d > 13 || Math.abs(a.pos.y - this.pos.y) > 2.5) continue;
      const off = Math.abs(angleDelta(this.yaw + this.gaze, Math.atan2(this.pos.x - a.pos.x, this.pos.z - a.pos.z)));
      const e = this.eye;
      if (off > 1.1 || !this.L.phys.sees(e.x, e.y, e.z, a.pos.x, a.pos.y + 0.35, a.pos.z)) continue;
      a.foundBy = this;
      this.found = a;
      this._follow(a.pos, 1);
      this.become('searching'); // first, so that a rising suspicion does not interrupt it half way
      this.job.start('found', calm.found(this, a));
      return;
    }
  }

  // ---- head, chest and lamp -------------------------------------------------------------------------
  _eyes(dt) {
    const b = this.belief;
    const w = (this._watching ||= new THREE.Vector3());
    if (this.watch && b?.known) {
      if (this.see && this.foe) w.copy(this.foe.eye);
      else w.copy(b.eye);
      this.look = w;
      this.gazeTo = 0;
      if (this.strafe || this.aiming || !this.path) this.face(w);
      if (this.aiming) {
        const e = this.eye;
        const yaw = Math.atan2(e.x - w.x, e.z - w.z);
        const pitch = Math.atan2(w.y - 0.25 - e.y, Math.hypot(w.x - e.x, w.z - e.z));
        const lag = this.gun?.heavy ? 5 : 12;
        this.aimYaw = this.aimed ? dampAngle(this.aimYaw, yaw, lag, dt) : this.yaw;
        this.aimPitch = this.aimed ? damp(this.aimPitch, pitch, lag, dt) : 0;
        this.aimed = true;
        this.body.aim?.(this.aimYaw, this.aimPitch);
      } else this.aimed = false;
    } else {
      this.aimed = false;
      if (this.scan && this.path) this.gazeTo = Math.sin(this.t * 0.75 + this.id) * 0.6;
      const a = this.yaw + this.gaze;
      const e = this.eye;
      w.set(e.x - Math.sin(a) * 6, e.y - 0.5, e.z - Math.cos(a) * 6);
      this.look = this.asleep ? null : w;
    }
    this.gaze = damp(this.gaze, this.gazeTo, 3.2, dt);
    if (this.hasLamp && !this.asleep) this._lamp(dt);
  }
  /** The light each guard carries: a beam you can see and stay out of. */
  _lamp(dt) {
    const l = (this.lampAt ||= { p: new THREE.Vector3(), yaw: this.yaw, pitch: -0.12, d: LAMP.len, n: [0, 1, 0], r: 0, in: 0 });
    const right = this.yaw - Math.PI / 2;
    l.p.set(
      this.pos.x - Math.sin(right) * 0.22 - Math.sin(this.yaw) * 0.26,
      this.pos.y + 1.22,
      this.pos.z - Math.cos(right) * 0.22 - Math.cos(this.yaw) * 0.26,
    );
    let yaw = this.yaw + this.gaze;
    let pitch = -0.13 + Math.sin(this.t * 5.4) * 0.012 * clamp(this.speed);
    if (this.watch && this.look) {
      yaw = Math.atan2(l.p.x - this.look.x, l.p.z - this.look.z);
      pitch = clamp(Math.atan2(this.look.y - 0.4 - l.p.y, this.distTo(this.look)), -0.7, 0.5);
    }
    l.yaw = dampAngle(l.yaw, yaw, 7, dt);
    l.pitch = damp(l.pitch, pitch, 7, dt);
    if ((l.in -= dt) <= 0) {
      l.in = 0.06;
      const c = Math.cos(l.pitch);
      const h = this.L.phys.ray(l.p.x, l.p.y, l.p.z, -Math.sin(l.yaw) * c, Math.sin(l.pitch), -Math.cos(l.yaw) * c, 16, HIT.SIGHT);
      l.hit = h ? { x: h.x, y: h.y, z: h.z, nx: h.nx, ny: h.ny, nz: h.nz, t: h.t } : null;
    }
    const T = this.tells;
    const len = l.hit ? Math.min(LAMP.len, l.hit.t + 0.1) : LAMP.len;
    T.lamp(l.p, l.yaw, l.pitch, len, LAMP.half, LAMP.beam, 0.22);
    if (l.hit)
      T.pool(l.hit.x, l.hit.y, l.hit.z, l.hit.nx, l.hit.ny, l.hit.nz, 0.35 + l.hit.t * Math.tan(LAMP.half), LAMP.pool, remap(l.hit.t, 1, 16, 9, 1.5));
    // looking into the beam dazzles
    const P = this.G.player;
    _g.set(P.eye.x - l.p.x, P.eye.y - l.p.y, P.eye.z - l.p.z);
    const d = _g.length() || 1;
    const on = (-Math.sin(l.yaw) * _g.x - Math.cos(l.yaw) * _g.z) / d;
    if (on > 0.2) T.glint(l.p, LAMP.bulb, 0.16 + 0.75 * Math.pow(clamp(on), 14), 0.35 + 0.9 * Math.pow(clamp(on), 8));
  }
  /** Is t standing in this one's lamplight? */
  lampHits(t) {
    const l = this.lampAt;
    if (!l) return false;
    const x = t.pos.x - l.p.x;
    const z = t.pos.z - l.p.z;
    const d = Math.hypot(x, z);
    return d < LAMP.len + 2 && Math.abs(angleDelta(l.yaw, Math.atan2(-x, -z))) < LAMP.half + 0.12;
  }

  // ---- legs --------------------------------------------------------------------------------------------
  /** Fall, step or walk into the level, then get on with it. */
  *arrive() {
    if (this.o.from === 'breach') yield* this.stepOut();
    if (this.o.drop) {
      this.entering = true;
      this.grounded = false;
      yield until(() => this.grounded, 5);
      this.entering = false;
      this.sound('land_soft', { range: 26 });
      this.G.fx?.burst?.('dust', this.pos, { r: 0.8 });
      this.crouch = 1;
      this.pose('land');
      yield 0.32;
      this.crouch = 0;
    }
    const wake = !this.asleep && (this.o.alert ?? !this.wary);
    if (this.o.from && this.o.from !== 'breach' && wake) {
      // through the door first; after that, whoever sees the foe stops walking and starts fighting
      const { x, z } = this.pos;
      const inside = () => this.see && (this.dist < 8 || (this.dist < 30 && Math.hypot(this.pos.x - x, this.pos.z - z) > 3.5));
      yield* this.go(this.post, { run: this.o.pace !== 'walk', near: 0.8, sec: 25, until: inside });
    }
    if (!wake) return this.become('unaware'); // and strolls to its post, if it is not there yet
    if (!this.foe) this.foe = this._pickFoe();
    if (!this.foe) return this.become('unaware');
    this.belief = this.mind.belief(this.team, this.foe);
    if (!this.belief.known) this.belief.told(this.foe.pos, this.mind.time, 2.5);
    this.become('fighting');
  }
  /** Out of the mouth of a boring head (world/breach.js) and clear of it, so the next one has room. */
  *stepOut() {
    this.entering = true;
    const a = this.yaw + rnd(-0.3, 0.3);
    const d = rnd(3.6, 5);
    yield* this.go(
      { x: this.pos.x - Math.sin(a) * d, y: this.pos.y - 0.6, z: this.pos.z - Math.cos(a) * d },
      { direct: true, run: true, near: 0.4, sec: 3 },
    );
    this.entering = false;
    const n = this.L.nav?.node(this.pos.x, this.pos.y, this.pos.z, 3);
    if (n) this.post = { x: n.x, y: n.y, z: n.z, yaw: this.yaw };
  }
  /**
   * Go there and wait until it has arrived (true) or given up (false).
   * o: { run, near, direct, cost, gun: keep facing the foe, sec: patience, until(): good enough, stop here }
   */
  *go(p, o = {}) {
    const M = this.mind;
    this.act = 'go';
    try {
      this.strafe = !!o.gun;
      if (o.gun) this.watch = true;
      M.request(this, p, { run: o.run, near: o.near, direct: o.direct, cost: o.cost || this.spec.cost });
      yield until(() => this.way !== 'wait', 2);
      if (this.way !== 'ok') return false;
      return yield* this.arriving(o);
    } finally {
      this.strafe = false;
      if (this.way === 'wait') this.way = null;
      if (this.path) this.stop();
    }
  }
  /** The waiting half of go(): also notices when it is getting nowhere. */
  *arriving(o = {}) {
    let left = o.sec ?? 16;
    let clock = 0;
    let stuck = 0;
    let x = this.pos.x;
    let z = this.pos.z;
    let fine = false;
    let early = false;
    yield (dt) => {
      if (!this.path) return (fine = true);
      if (o.until?.()) return (early = true);
      if ((left -= dt) <= 0) return true;
      if ((clock += dt) < 0.7) return false;
      clock = 0;
      if (Math.hypot(this.pos.x - x, this.pos.z - z) < 0.22) stuck++;
      else stuck = 0;
      x = this.pos.x;
      z = this.pos.z;
      if (stuck === 1) this._wriggle();
      return stuck > 2;
    };
    if (stuck > 2) {
      this.mind.note?.('stuck', this, this.goal);
      this._unstick();
    }
    return fine || early;
  }
  /** Something is in the way: lean round it and ask again. */
  _wriggle() {
    const a = this.yaw + (Math.random() < 0.5 ? 1.4 : -1.4);
    this.vel.x -= Math.sin(a) * 1.6;
    this.vel.z -= Math.cos(a) * 1.6;
    if (this.goal) this.mind.request(this, this.goal, { run: this.pace === 'run', near: this.near, cost: this.spec.cost });
  }
  /** Off the edge of the walkable floor: step back onto it. */
  _unstick() {
    const n = this.L.nav?.node(this.pos.x, this.pos.y, this.pos.z, 2.5);
    if (!n || Math.hypot(n.x - this.pos.x, n.z - this.pos.z) < 0.3) return;
    this.pos.x += (n.x - this.pos.x) * 0.6;
    this.pos.z += (n.z - this.pos.z) * 0.6;
  }
  /** Run at the foe until within `reach` or out of time. True if it got there. */
  *chase(reach, sec, o = {}) {
    const M = this.mind;
    let left = sec;
    let ask = 0;
    let x = 1e9;
    let z = 1e9;
    const near = () => this.foe && !this.foe.down && this.distTo(this.foe.pos) < reach && Math.abs(this.foe.pos.y - this.pos.y) < 1.6;
    try {
      this.strafe = !!o.gun;
      yield (dt) => {
        const b = this.belief;
        if (!b || (left -= dt) <= 0 || near()) return true;
        if ((ask -= dt) <= 0 && (!this.path || Math.hypot(b.pos.x - x, b.pos.z - z) > 0.7)) {
          ask = 0.28;
          x = b.pos.x;
          z = b.pos.z;
          M.request(this, b.pos, { run: true, near: reach * 0.7, cost: this.spec.cost, ...o });
        }
        return false;
      };
    } finally {
      this.strafe = false;
      this.stop();
      if (this.way === 'wait') this.way = null;
    }
    return !!near();
  }

  // ---- the first moment ------------------------------------------------------------------------------------
  /** Surprise. The player gets this long before anyone shoots. */
  *react() {
    const M = this.mind;
    this.stop();
    this.watch = true;
    this.pose('alert');
    this.sound('notice', { range: 30 });
    yield rnd(0.16, 0.36) * M.skill.react;
    if (this.o.arrest) M.voice.say(this, 'halt', PRIO.warning);
    else M.voice.say(this, 'spot', PRIO.order);
    M.shout(this, this.belief);
    yield rnd(0.28, 0.6) * M.skill.react;
  }
  /** Ask for a turn for up to `sec` seconds. */
  *waitTurn(sec, kind = 'gun') {
    this.act = 'ask';
    yield until(() => this.mind.ask(this, kind), sec);
    return this.token === kind;
  }

  // ---- the gun hand ---------------------------------------------------------------------------------------
  sound(name, o) {
    return this.G.audio?.at?.(name, this.eye, o);
  }
  pose(clip, o) {
    return this.body.play?.(clip, o) || 0;
  }
  /** End of the barrel, or the eye if the barrel is poking through something. */
  gunPoint(out) {
    const e = this.eye;
    if (this.body.muzzle) this.body.muzzle(out);
    else out.set(e.x - Math.sin(this.yaw) * 0.6, e.y - 0.25, e.z - Math.cos(this.yaw) * 0.6);
    if (!this.mind.shotLine(e.x, e.y, e.z, out.x, out.y, out.z)) out.set(e.x - Math.sin(this.yaw) * 0.2, e.y, e.z - Math.cos(this.yaw) * 0.2);
    return out;
  }
  /**
   * Bring the gun up where everyone can see and hear it. The wait is the player's chance to do something about it, and it is
   * longer when the shooter is somewhere the player is not looking. called: the warning has already been given.
   */
  *raise(sec = this.gun.ready, called = false) {
    this.act = 'raise';
    this.aiming = this.watch = true;
    const M = this.mind;
    let dur = sec * M.skill.windup;
    if (!called && this.foe?.isPlayer && !M.onScreen(this.pos)) {
      dur += M.skill.warn;
      this.sound(this.team === 'verger' ? 'verger_whistle' : 'quiet_warn', { vol: 1.2, range: 44 });
      M.note?.('warned', this);
    }
    this.sound('ready_' + (this.gun.sound || this.gun.kind), { range: 34, rate: 1 / Math.max(0.6, M.skill.windup) });
    let t = 0;
    const size = this.gun.glint ?? 0.3;
    yield (dt) => {
      t += dt;
      const k = clamp(t / dur);
      this.tells.glint(this.gunPoint(_g), this.color, size * (0.25 + 0.75 * k * k), 0.25 + k * 0.9);
      return t >= dur;
    };
  }
  lower() {
    this.aiming = false;
    this.slow = 1;
  }
  /** Fire n shots, `gap` apart. Stops when hit hard or when the foe is long gone. */
  *burst(n, gap = this.gun.gap, o = {}) {
    this.act = 'fire';
    this.bursts++;
    const wide = [3, 1, 0][this.G.save?.data?.difficulty ?? 1] ?? 1;
    for (let i = 0; i < n; i++) {
      if (this.mag <= 0 && this.gun.mag) break;
      const miss = o.miss || (this.foe?.isPlayer && this.bursts === 1 && i < wide);
      this.shot({ ...o, miss, along: n > 1 ? i / (n - 1) : 1 });
      if (i < n - 1) yield gap;
      if (this.shook > 0 && i > 0) break;
    }
  }
  /**
   * One shot at where the foe is, or is believed to be. o: { miss: wide on purpose, along: 0..1 through the burst, dmg, speed, kind,
   * look, r, push, sure: multiplies its aim }. A burst walks on to somebody who keeps going the same way: the first goes behind them, the last does not.
   */
  shot(o = {}) {
    const G = this.G;
    const g = this.gun;
    const b = this.belief;
    if (!b?.known) return null;
    const from = this.gunPoint(_from);
    const live = this.see && this.foe && !this.foe.down;
    if (live) _at.copy(this.foe.eye).y -= 0.32;
    else _at.copy(b.eye).y -= 0.3;
    const d = from.distanceTo(_at);
    const speed = o.speed ?? g.speed;
    const M = this.mind;
    if (live) {
      const v = this.foe.isPlayer ? M.prey.vel : this.foe.vel;
      const lead = (this.foe.isPlayer ? M.skill.lead * lerp(0.45, 1.1, o.along ?? 1) : 0.7) * (d / speed);
      _at.x += v.x * lead;
      _at.z += v.z * lead;
    }
    const sure = !o.miss && Math.random() < M.aim(this, d) * (o.sure || 1);
    if (!sure) this._wide(from, _at, d);
    _dir.subVectors(_at, from).normalize();
    if (g.mag) this.mag--;
    const s = G.combat.fire({
      from,
      dir: _dir,
      speed,
      dmg: o.dmg ?? g.dmg,
      team: this.team,
      by: this,
      kind: o.kind || g.kind,
      look: o.look,
      r: o.r ?? g.r ?? 0.05,
      push: o.push ?? g.push ?? 0.4,
      life: 3.4,
      spread: sure ? 0.006 : 0.012,
      onFly: whiz,
    });
    G.fx?.muzzle?.(from, _dir, g.kind);
    this.sound('shot_' + (g.sound || g.kind), { range: 60, rate: 0.97 + Math.random() * 0.06 });
    this.tells.glint(from, this.color, 0.5, 1.1);
    this.body.play?.('fire');
    this.shots = (this.shots || 0) + 1;
    M.note?.('shot', this, sure);
    return s;
  }
  /** Move the aim off the foe by enough to miss and little enough to be heard going past. */
  _wide(from, at, d) {
    const nx = -(at.z - from.z) / (d || 1);
    const nz = (at.x - from.x) / (d || 1);
    const v = this.foe?.isPlayer ? this.mind.prey.vel : this.foe?.vel;
    // behind someone who is moving, either side of someone who is not
    let side = v && Math.hypot(v.x, v.z) > 1 ? -Math.sign(v.x * nx + v.z * nz) || 1 : Math.random() < 0.5 ? 1 : -1;
    if (Math.random() < 0.15) side = -side;
    const off = rnd(0.62, 1.35) + d * 0.012;
    at.x += nx * side * off;
    at.z += nz * side * off;
    at.y += rnd(-0.35, 0.55);
  }

  /** The place worth hitting right now, written to `out` and returned, or null when anywhere will do (or nothing will). */
  weakPoint() {
    return null;
  }

  // ---- being hurt --------------------------------------------------------------------------------------------
  /** Struck from behind by somebody it did not know was there. */
  _unseen(hit) {
    if (this.state === 'fighting' || this.state === 'arriving' || !this.spec.sleeper) return false;
    if (this.asleep) return true;
    const p = hit.from || hit.by?.pos;
    if (!p || this.aware > 0.95) return false;
    return Math.abs(angleDelta(this.yaw, Math.atan2(this.pos.x - p.x, this.pos.z - p.z))) > 1.25;
  }
  hurt(hit) {
    if (hit.kind === 'key' && this._unseen(hit)) {
      this.G.events.emit('takedown', { actor: this });
      this.softly = true;
      this.stop();
      this.vel.set(0, 0, 0); // caught on the way down, not sent flying
      return super.hurt({ ...hit, dmg: 1e4, part: 'body', push: 0 });
    }
    return super.hurt(hit);
  }
  onHurt(hit, d) {
    this.hurtAgo = 0;
    this.hurtBy = hit.by || null;
    this.shook = 0.22;
    this.pinned = Math.min(1.6, this.pinned + 0.4);
    if (this.hp <= 0) return;
    if (this.state !== 'fighting') this._provoked(hit);
    this.poise -= d;
    if (hit.kind === 'ring') this.stagger(this.spec.ringStun ?? 1.7);
    else if (this.poise <= 0) {
      this.poise = this.spec.poise ?? 45;
      this.stagger(this.spec.stun ?? 0.6);
    }
    if (d > 6) this.mind.voice.say(this, 'hurt', PRIO.chatter);
  }
  _provoked(hit) {
    const by = hit.by;
    if (by && !by.down && by.team && by.team !== this.team) {
      this.foe = by;
      this.belief = this.mind.belief(this.team, by);
      this.belief.told(by.pos, this.mind.time, 1.5);
    } else if (!this.foe) return;
    if (this.entering) return; // half way out of a hole or down from a ceiling: finish that first
    const arriving = this.state === 'arriving';
    this.become('fighting');
    if (!arriving) this.G.events.emit('spotted', { actor: this, target: this.foe });
    this.mind.shout(this, this.belief);
  }
  /** Knocked off its stride. */
  stagger(sec, clip = 'stagger') {
    if (this.down || this.spec.solid) return;
    this.mind.done(this, 0.5);
    this.mind.note?.('stagger', this);
    this.job.start('stagger', this._reel(sec, clip));
  }
  *_reel(sec, clip) {
    try {
      this.act = 'reel';
      this.stunned = true;
      this.aiming = false;
      this.stop();
      this.pose(clip);
      yield sec;
    } finally {
      this.stunned = false;
    }
  }
  onDown(hit) {
    const M = this.mind;
    this.job.stop();
    this.leaveSpot?.();
    this.aiming = this.watch = false;
    this.stunned = false;
    this.see = this.clear = false;
    if (this.told > 0) {
      this.told = 0;
      this.G.events.emit('noticed', { actor: this, level: 0 });
    }
    this.gone?.(hit);
    M.fell(this);
    M.noise(this.pos, this.softly ? 3.5 : 9, this, 'thud');
    this.sound(this.spec.downSound || (this.team === 'verger' ? 'verger_down' : 'suit_down'), { range: 34 });
    if (this.o.drops !== false) drop(this.G, this, hit);
    this.o.onDown?.(this, hit);
  }
  /** Stop fighting without being beaten. Counts as out of it for S.clear; nobody can shoot it any more. */
  retire() {
    this.mind.leave(this);
    this.job.stop();
    this.leaveSpot?.();
    this.gone?.(null);
    this.retired = this.dead = this.keepUpdating = true;
    this.aiming = this.watch = this.see = this.clear = false;
    this.crouch = 0;
    this.ghost = true;
    this.solid = false;
    this.path = null;
    if (this.told > 0) this.G.events.emit('noticed', { actor: this, level: 0 });
  }
  dispose() {
    this.job.stop();
    this.leaveSpot?.();
    this.gone?.(null);
    this.mind.leave(this);
    super.dispose();
  }
}

/** A shot that goes past an ear should be heard doing it. Called by combat for every frame of its flight. */
function whiz(s) {
  if (s.heard) return;
  const P = s.by.G.player;
  if (!P.active || P.dead) return;
  const x = P.eye.x - s.pos.x;
  const y = P.eye.y - s.pos.y;
  const z = P.eye.z - s.pos.z;
  const v = s.vel;
  // wait until it is level with the head
  if (x * v.x + y * v.y + z * v.z > 0) return;
  s.heard = true;
  const d = Math.hypot(x, y, z);
  if (d < 2.6) s.by.G.audio?.at?.('whiz', s.pos, { vol: 1 - d / 3, rate: 0.9 + Math.random() * 0.25 });
}

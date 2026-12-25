// FLIGHT. The cutter, four kilometres of open air between two cities, and Achterberg, who has brought a pie.
//
//   const r = await S.mode('flight', { path: 'dissent', lesson: true, onEvent: (name, info) => … });
//
// ROOM NEEDED: none. The flight has its own sky, its own scenes and its own cockpit, and the level is neither shown nor
// touched while it runs, so it can be started from anywhere, from behind a fade. No marks are needed.
//
// BUILD IT BEHIND THE LOADING CARD. A course takes about a second to build. If the flight starts a beat, call
//   import { prepare } from '../modes/flight.js';   await prepare(G, L, { path: 'dissent' });    // in setup(S, L)
// and S.mode('flight', …) then starts at once. What was prepared stays for as long as the level does, walls, shaders and all,
// and every flight over any part of the same course uses it: prepare the whole of it once, then fly it in pieces with from and
// to. A stretch that has been flown is built afresh the next time (a third of a second). setup() may call prepare at every start.
//
// OPTIONS
//   path      'dissent' | 'loyal'     which course (default: the player's own path, else 'dissent')
//   course    'dissent' | 'loyal' | 'tour' | 'picket', or a list of your own (see flight/course.js and flight/courses.js)
//   from, to  ids of pieces: start at one, stop after another. Built-in ids: drop open coupler1 coupler2 door (dissent)
//             narrows coupler3 coupler4 tram chase (dissent) or quarry (loyal) gate squeeze
//   endless   true for the duty board: the picket round, for ever, with a score (same as course: 'picket')
//   lesson    true: short hints, once each, at the moment they are wanted
//   card      false: the tone card in the dead tram has been taken already
//   help      false: never offer to let Achterberg fly a bit (she offers after three mishaps in one place)
//   hold      true: leave the screen covered at the end (dust between stretches, black inside the intake) for the level to open
//             with S.fade(0, sec). Give this to a flight that is followed by another one: a course cut up with from and to, a
//             beat for each part, then looks like one flight and can be saved in the middle
//   stay      true, together with hold: another part of the same flight follows at once. The picture then goes on, cockpit, dust
//             and all, until that one takes over, so that nothing at all shows where a beat ends (see src/levels/w7/air.js)
//   rack      how many clappers the boat carries: 3
//   hour      what hour it is outside (HOURS in gfx/backdrop/sky.js), if it is not the level's own; prepare() wants it too
//   outside   true: begin with the outside view (the player can change it: {melee}, or Y on a pad)
//   count     { couplers, kept, lost }: how many of each there were before this flight began, for a course flown in pieces
//   onEvent   (name, info) => …       said once for everything worth a line. The mode says nothing itself. Names:
//     hang {}                         on the rail, nose down over the shaft. Return a promise to go on hanging there until it is
//                                     kept: for whatever has to be said first
//     badge {}  drop {}  out {}  fly {}   the reader has said yes; let go; clear of the hull; the engine has caught, the stick is yours
//     piece { id }                    a piece begins, which is also a checkpoint
//     approach { n, how }             a coupler ahead; n already gone; how: clamps tunnel hammer shutters
//     clamp { left }  coupler { n }   a clamp off; the n-th coupler broken
//     dark {}                         after the second coupler: lamps out down one side, trams stopped
//     guard { n, want }  bomber { n } muffled { weight, limit }  kept { n }  lost { n }            the loyal road
//     again { n, how }                flew past a coupler and is being brought round for the n-th time
//     door { pos }                    the safety curtain is down across the Gap, and the way out is on the left (dissent)
//     company { kind }                somebody has come after you: verger or moth (once for each lot of them)
//     tram { pos }  card {}           the old number nine is near; the tone card is aboard
//     chase {}  overshoot { n }  twice {}  choice { who }  saved {}  left {}                       Captain Stroud
//     quarry {}  lined { who }  shot {}  spared {}                                                 Obuya
//               Return a promise from 'chase' or 'twice' and Stroud can only be tricked once it is kept: she does not make
//               mistakes while she is speaking. The same from 'quarry': he does not come into the middle of the glass before.
//               Return nothing from 'lined' and the player answers by firing within nine seconds, or by not firing. Return a
//               promise of 'shoot' or 'spare' to ask the question out loud: while it is open his ship cannot be hurt, and
//               after 'shoot' the player still has to pull the trigger, within seven seconds, or he is away all the same.
//     squeeze { every }  count { in }  now {}  through { n }  shutter {}  in {}                    the hammers, the intake
//               The hammers fall in with whoever is flying: 'count' comes a good kilometre short of the first of them, `in`
//               seconds before they meet, and 'now' as they do, which is the moment to go. (Not on a second try.)
//     fail { why, n, line }           why: paint hammer shutter. line: 0, 1 or 2, never the same twice running
//     hit { why, paint }  near {}  idle {}  good {}  help {}                                       small talk, well spaced out
//     over { score, medal }           picket only
//
// RESOLVES WITH { win, time, score, shots, hits, down, spared (true false null), stroud ('saved' 'left' null), card, couplers
//   (broken), kept, lost, falls, checkpoints, rounds, medal ('gold' 'silver' 'bronze' null) }
//
// CONTROLS  mouse: look to steer, fire, hold aim to lock and let go to throw, W or Shift boost, S or C brake, A and D slide,
//   V outside view. Keyboard alone: arrows steer, Space fires, F locks. Pad: either stick, RT, LT, A boost, B brake, bumpers
//   slide, Y view. Touch: left thumb steers, dragging looks, four buttons.
//
// EXAMPLES
//   await S.mode('flight', { path: 'loyal', to: 'coupler4', onEvent });                  the first half only
//   const { spared } = await S.mode('flight', { path: 'loyal', from: 'quarry', to: 'quarry', onEvent });
//   const r = await S.mode('flight', { endless: true });
//   S.jobDone({ key: 'picket', title: 'Picket', score: r.score, unit: 'points', medal: r.medal });
import * as THREE from 'three';
import { clamp, damp } from '../core/util.js';
import { makeCockpit, makeShip, openAir } from '../gfx/ships.js';
import { skyEnv } from '../gfx/backdrop/sky.js';
import { promise } from './common.js';
import { readCourse } from './flight/course.js';
import { COURSES } from './flight/courses.js';
import { PIECES } from './flight/pieces/index.js';
import { Stage } from './flight/stage.js';
import { Boat } from './flight/boat.js';
import { Helm } from './flight/helm.js';
import { Eye } from './flight/eye.js';
import { Leg } from './flight/leg.js';
import { Fx } from './flight/fx.js';
import { Debris, Herds } from './flight/models.js';
import { Shots } from './flight/shots.js';
import { Foes } from './flight/foes.js';
import { Sight } from './flight/sight.js';
import { Sound } from './flight/sound.js';
import { Pilot } from './flight/pilot.js';

export { COURSES, PIECES };

export const MEDALS = [
  ['gold', 1500],
  ['silver', 600],
  ['bronze', 200],
];
const TICK = [0.6, 1, 1.5]; // how much everything hurts, by difficulty
const POSTS = ['bollardL', 'bollardR'];
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const ready = new WeakMap();
const nextFrame = () => new Promise((ok) => setTimeout(ok, 0));

/** Build a flight now and keep it for as long as the level lasts. S.mode('flight', …) uses it for any part of the same course. */
export async function prepare(G, L, o = {}) {
  const old = ready.get(L);
  if (old?.holds(o)) return old.built;
  if (old) old.scrap();
  const F = new Flight(G, L, o);
  F.kept = true;
  ready.set(L, F);
  const off = G.events.on('state', () => {
    if (G.level === L) return;
    off?.();
    F.scrap();
    if (ready.get(L) === F) ready.delete(L);
  });
  return (F.built = F.build());
}

export async function create(G, L, o = {}) {
  const S = G.script;
  const old = ready.get(L);
  const F = old?.holds(o) ? old : new Flight(G, L, o);
  const turn = (F.turn = (F.turn || 0) + 1);
  await (F.built ||= F.build());
  await F.renew(o);
  // somebody may have left, or begun again, while the walls were going up
  if (F.turn !== turn) return { dispose() {} };
  if (G.script !== S || G.level !== L || F.scrapped) {
    F.dispose();
    return F;
  }
  // the part before this one is still on the screen, flying on through its bank of dust: now it may go
  if (G.mode?.stays) G.mode.dispose();
  F.adopt(o);
  F.begin();
  return F;
}

const nameOf = (G, o) => (typeof o.course === 'string' ? o.course : o.endless ? 'picket' : o.path || G.save?.data?.path || 'dissent');

class Flight {
  constructor(G, L, o) {
    this.G = G;
    this.L = L;
    this.lock = true;
    this.player = false;
    this.hideHands = true;
    this.vm = true; // the cockpit is drawn where the hands usually are
    this.adopt(o);
    const name = (this.course = Array.isArray(o.course) ? o.course : nameOf(G, o));
    this.path = o.path || (name === 'loyal' ? 'loyal' : name === 'dissent' ? 'dissent' : G.save?.data?.path || 'dissent');
    this.endless = name === 'picket';
    const list = Array.isArray(o.course) ? o.course : COURSES[name];
    if (!list) throw new Error(`flight: no course called "${name}"`);
    this.plan = readCourse(list, { path: this.path, from: o.from, to: o.to });
    this.ids = this.plan.flatMap((p) => p.pieces.map((q) => q.id));

    this.targets = []; // everything a shot can hit
    this.time = 0; // never set back: the sounds count on it
    this.stage = new Stage(G, L, o.hour);
    this.fx = new Fx(this);
    this.herds = new Herds(this);
    this.debris = new Debris(this);
    this.boat = new Boat(this);
    this.eye = new Eye(this);
    this.helm = new Helm(this);
    this.cockpit = makeCockpit(G, { env: skyEnv(G) });
    this.stage.inner.add(this.cockpit.root);
    this.hull = makeShip(G, 'cutter', { outside: true, bd: this.stage.bd });
    this.stage.scene.add(this.hull.root);
    this.shots = new Shots(this);
    this.foes = new Foes(this);
    this.sight = new Sight(this);
    this.snd = new Sound(this);
    this.pilot = new Pilot(this);
    this.legs = [];
    this.spent = []; // flown through, and about to be taken down
    this.lit = 1;
  }
  /** Asked by the game when a part is over: is there another one coming at once? Then the picture stays as it is. */
  get stays() {
    return !!this.o.stay && this.over && !this.gone;
  }
  /** A flight about to begin: what it was asked for, and a promise that it will end. */
  adopt(o) {
    this.o = o;
    this.diff = clamp(this.G.save?.data?.difficulty ?? 1, 0, 2);
    [this.done, this.finish] = promise();
    this.gone = this.over = this.ending = false;
  }
  /** Can what has been built here be used for this? */
  holds(o) {
    if (this.scrapped || this.course !== (Array.isArray(o.course) ? o.course : nameOf(this.G, o))) return false;
    return [o.from ?? this.ids[0], o.to ?? this.ids.at(-1)].every((id) => this.ids.includes(id));
  }
  /** The pieces that are wanted this time, and the legs they are in. */
  _wanted({ from, to } = this.o) {
    const all = this.plan.flatMap((p, i) => p.pieces.map((q) => ({ q, leg: this.legs[i] })));
    return all.slice(from ? this.ids.indexOf(from) : 0, (to ? this.ids.indexOf(to) : this.ids.length - 1) + 1);
  }
  /** Stretches that have been flown before are full of holes: put up new ones. The old ones come down when the new part begins:
   * one of them may still be on the screen, and the shaders stay warm that way. */
  async renew(o) {
    const old = [...new Set(this._wanted(o).filter((w) => w.q.inst.flown).map((w) => w.leg))];
    if (!old.length) return;
    for (const l of old) this.legs[this.legs.indexOf(l)] = new Leg(this, l.plan);
    this.spent.push(...old);
    await this.stage.compile();
  }
  /** The slow part: walls, and every shader. */
  async build() {
    for (const p of this.plan) {
      if (this.gone || this.scrapped) return;
      const leg = new Leg(this, p);
      this.legs.push(leg);
      await nextFrame();
    }
    const kinds = this.endless ? ['moth', 'verger'] : this.path === 'loyal' ? ['moth', 'bomber', 'verger'] : ['verger'];
    this.foes.warm(kinds);
    this.herds.warm(['hoop', 'bollardL', 'bollardR', 'chute', 'beam', 'sheet']);
    this.legs[0].show(true);
    this.leg = this.legs[0];
    if (!this.gone && !this.scrapped) await this.stage.compile();
  }

  // ---- beginning, and going on -------------------------------------------------------------------------------------
  begin() {
    const { G } = this;
    this.stage.take();
    this.pieces = this._wanted();
    this.t0 = this.time;
    this.stats = {
      shots: 0, hits: 0, down: 0, clappers: 0, couplers: 0, kept: 0, lost: 0, falls: 0, checkpoints: 0, rounds: 0, score: 0, spared: null, stroud: null, card: false,
      ...this.o.count,
    }; // prettier-ignore
    this.n = -1;
    this.mercy = 0; // 0..1: how much kinder things have become here
    this.tries = 0;
    this.quiet = false; // true while nobody may shoot
    this.busy = null; // a change of scene in progress
    this.engineK = 1;
    this.pace = this.toll = 1;
    this.eye.out = !!this.o.outside;
    this.slowT = 0;
    this.flashV = 0;
    this.said = { hit: this.time - 9, near: this.time - 9, idle: 0, good: this.time - 9 };
    this.dark = this.hunter = null;
    this.hunterT = this.heat = this.holdT = 0;
    this.prompting = this.offered = this.trusted = false;
    this.shownRack = this.shownScore = this.shownMark = this.shownHunter = undefined;
    this.streak = 0;
    this.lastLine = -1;
    this.boat.paint = 1;
    this.shownPaint = -1;
    G.touch?.layout?.('flight', { labels: { sprint: 'Boost', crouch: 'Brake', aim: 'Lock', fire: 'Fire' } });
    G.hud?.reticle?.('none');
    G.hud?.prompt?.(null);
    G.hud?.marker?.('flight', () => this.markPos, this.markAs || { kind: 'goal' });
    G.hud?.marker?.('flight', null);
    if (!this.pieces[0].q.inst.hush) G.music?.set?.('flight');
    this.snd.start();
    // out of whatever the screen was covered with, or out of dust
    const { fade, fadeC } = G.engine.post.u;
    this.stage.veil = 1;
    this.stage.mine = true;
    this.stage.dust(0, 0.7, fade.value > 0.9 && !this.stage.ours(fadeC.value) ? fadeC.value.toArray() : null);
    this._next();
    this.stage.pupil = this.piece?.iris ?? 1;
    this.eye.update(1 / 60);
    this.cockpit.light(this.stage.sun, 1);
    this._picture(1 / 60);
    for (const l of this.spent.splice(0)) l.dispose();
  }
  get piece() {
    return this.pieces[this.n]?.q.inst;
  }
  _next() {
    const from = this.pieces[this.n];
    let n = this.n + 1;
    if (n >= this.pieces.length) {
      if (!this.endless) return this._finish(0.9);
      n = 0;
    }
    const to = this.pieces[n];
    const start = () => {
      from?.q.inst.leave();
      this.n = n;
      to.q.inst.flown = true;
      this.tries = 0;
      this.mercy *= 0.4;
      this.stats.checkpoints++;
      this.boat.paint = Math.min(1, this.boat.paint + (this.endless ? 0.3 / this.toll : 0.35));
      to.q.inst.enter(true);
      this.event('piece', { id: to.q.id });
    };
    if (from && from.leg === to.leg) return start();
    if (!from) {
      this._show(to.leg);
      this._put(to.q.inst);
      return start();
    }
    // out of one stretch and into the next, through a bank of dust
    this.cut({ out: 0.7, in: 0.9, at: () => {
      const { speed } = this.boat;
      this.foes.clear();
      this._show(to.leg);
      this._put(to.q.inst, Math.max(speed, 150));
      start();
    } }); // prettier-ignore
  }
  _show(leg) {
    this.leg?.show(false);
    this.leg = leg;
    leg.show(true);
    this.solids = leg.solids;
  }
  _put(piece, speed) {
    const at = { pos: V, yaw: 0, pitch: 0, speed: 150 };
    piece.start(at);
    this.boat.place(at.pos, at.yaw, at.pitch, speed || at.speed);
    this.shots.reset();
    this.fx.clear();
    this.eye.snap();
  }
  /** Go under the dust, change something, come out again. */
  cut(o) {
    if (this.busy) return;
    this.busy = { ...o, t: 0, st: 0 };
    this.stage.dust(1, o.out, o.c);
  }
  _cutting(dt) {
    const b = this.busy;
    b.t += dt;
    if (b.st === 0 && b.t >= b.out + 0.04) {
      b.st = 1;
      b.t = 0;
      b.at?.();
      this.stage.pupil = this.piece?.iris ?? 1;
      this.stage.dust(0, b.in, b.c);
      if (b.last) return;
    } else if (b.st === 1 && b.t > b.in * 0.35) this.busy = null;
  }
  _finish(sec, c) {
    if (this.ending) return;
    this.ending = true;
    this.quiet = true;
    this.stage.dust(1, sec, c);
    this.endT = sec + 0.1;
  }
  /** Into the dark of the intake. */
  arrive() {
    this.snd.one('metal_crash', { vol: 1 });
    this._finish(0.4, [0, 0, 0]);
  }
  _result() {
    const s = this.stats;
    const medal = this.endless ? MEDALS.find((m) => s.score >= m[1])?.[0] || null : null;
    if (this.endless) this.event('over', { score: Math.round(s.score), medal });
    return { win: true, time: this.time - this.t0, ...s, score: Math.round(s.score), medal };
  }

  // ---- every step ---------------------------------------------------------------------------------------------------
  update(dt) {
    if (this.gone) return;
    if (this.over) {
      // between two parts of the same flight: the dust goes on going past
      this.time += dt;
      this.stage.update(dt);
      return this._picture(dt);
    }
    this.time += dt;
    if (this.slowT > 0) {
      this.slowT -= dt / Math.max(this.G.speed, 0.05);
      if (this.slowT <= 0) this.G.speed = 1;
    }
    if (this.ending) {
      this.endT -= dt;
      if (this.endT <= 0) {
        this.over = true;
        this.finish(this._result());
      }
    }
    const { boat, helm } = this;
    const ctl = helm.read(dt);
    if (this.trusted) this.pilot.drive(dt, ctl);
    if (this.busy || this.ending) this._coast(ctl);
    if (ctl.view && !boat.free) this.eye.out = !this.eye.out;
    if (ctl.boost && !this.wasBoost && !boat.free) {
      this.snd.one('boost', { vol: 0.8, gap: 0.8 });
      this.eye.shake(0.35);
    }
    this.wasBoost = ctl.boost;
    boat.update(dt, ctl);
    const p = this.piece;
    p?.update(dt);
    p?.rings();
    // the piece before this one may still be coming apart behind us
    const old = this.pieces[this.n - 1];
    if (old && old.leg === this.leg) old.q.inst.update(dt);
    this.foes.update(dt);
    this.debris.update(dt);
    this.shots.update(dt, ctl);
    this.leg.update(dt);
    this.fx.update(dt);
    this.stage.update(dt);
    this.snd.update(dt);
    this.eye.update(dt);
    this._picture(dt);
    this._nerve(dt);
    if (this.busy) this._cutting(dt);
    else if (!this.ending) this._progress(dt);
  }
  /** Nobody at the stick for a moment: hold the lane. */
  _coast(ctl) {
    const { boat } = this;
    ctl.fire = ctl.lock = false;
    ctl.boost = ctl.brake = ctl.side = 0;
    boat.safe = Math.max(boat.safe, 0.3);
    if (boat.free) return;
    this.ahead(200, V).sub(boat.pos).normalize();
    boat.steer(clamp(Math.atan2(-V.x, -V.z) - boat.aimYaw, -0.02, 0.02), clamp(Math.asin(V.y) - boat.aimPitch, -0.02, 0.02));
  }
  /** The point on the lane so many metres further on. */
  ahead(d, out) {
    return this.leg.lane.at(this.boat.pos.z - d, out);
  }
  _progress(dt) {
    const p = this.piece;
    const { boat } = this;
    if (!p) return;
    if (boat.paint <= 0) return this.fail('paint');
    if (p.done) {
      this._drop_help();
      if (boat.pos.z < (p.exit ?? p.p.z1)) this._next();
    } else if (p.round && boat.pos.z < p.p.z1 + p.round) {
      // a chase does not end where the walls do: through a bank of dust, and on, with everybody where they were
      this.cut({ out: 0.5, in: 0.6, at: () => this._wrap(p) });
    } else if (boat.pos.z < p.missed) {
      // past it, and it is still there: the dust closes, and we come round again
      this.tries++;
      this.mercy = Math.min(1, this.mercy + 0.16);
      this.event('again', { n: this.tries, how: p.p.how });
      this.cut({ out: 0.45, in: 0.55, at: () => this._round(p) });
    } else this._help(dt);
  }
  _wrap(p) {
    const { boat } = this;
    const { lane } = this.leg;
    lane.at(boat.pos.z, V);
    const [dx, dy, z] = [boat.pos.x - V.x, boat.pos.y - V.y, p.p.z0 - 60];
    lane.at(z, W);
    const d = { x: W.x + dx - boat.pos.x, y: W.y + dy - boat.pos.y, z: z - boat.pos.z };
    boat.pos.x += d.x;
    boat.pos.y += d.y;
    boat.pos.z += d.z;
    for (const f of this.foes.list) f.pos.add(d);
    this.lastZ = z;
    this.shots.reset();
    this.fx.clear();
    this.eye.snap();
  }
  _round(p) {
    const at = { pos: V, yaw: 0, pitch: 0, speed: 170 };
    p.start(at);
    // not all the way back: near enough to be shooting again in a few seconds
    if (p.zc !== undefined) {
      this.leg.lane.at(p.zc + 1050, at.pos);
      this.leg.lane.heading(p.zc + 1000, at);
    }
    this.boat.place(at.pos, at.yaw, at.pitch, 160);
    this.eye.snap();
    p.enter(false);
  }

  // ---- what happens to you ------------------------------------------------------------------------------------------
  _hurt(k, why) {
    const { boat } = this;
    if (this.busy || this.ending || boat.free) return;
    boat.paint = Math.max(0, boat.paint - k * this.toll * TICK[this.diff] * (1 - 0.45 * this.mercy));
    this.said.idle = 0;
    this.streak = 0;
    if (this.time - this.said.hit > 9) {
      this.said.hit = this.time;
      this.event('hit', { why, paint: boat.paint });
    }
  }
  /** One of theirs has found us. */
  struck(dmg, from, why) {
    const { boat, G } = this;
    if (boat.safe > 0 || this.busy) return;
    this._hurt(dmg, why);
    V.subVectors(from, boat.pos);
    G.hud?.hurt?.(Math.atan2(-V.x, -V.z) - boat.yaw, 0.35);
    this.eye.shake(0.45);
    this.cockpit.push(Math.random() - 0.5, 0.8);
    this.snd.one('hull_hit', { vol: 0.9 });
    this.fx.burst(W.copy(boat.pos).addScaledVector(boat.fwd, 5), null, 5, { speed: 26, with: boat.vel, life: 0.35, size: 0.2 });
    G.input.rumble?.(0.5, 0.4, 120);
  }
  scrape(sin, n, what, dt) {
    const { boat } = this;
    this._hurt(dt * (0.16 + sin * 0.5), what?.kind);
    this.eye.shake(dt * 9);
    this.snd.scrape(sin);
    W.copy(boat.pos).addScaledVector(n, -2.6).addScaledVector(boat.fwd, 3.5);
    if (Math.random() < dt * 60)
      this.fx.burst(W, n, 3, { speed: 34, with: V.copy(boat.vel).multiplyScalar(0.55), life: 0.6, size: 0.28, fall: 30, wide: 0.9 });
    this.G.input.rumble?.(0.3, 0.6, 60);
  }
  crash(sin, n, what) {
    const { boat } = this;
    this._hurt(0.15 + sin * 0.3, what?.kind);
    this.eye.shake(1);
    this.freeze(0.05);
    this.cockpit.push(Math.random() - 0.5, 3);
    this.snd.one('metal_crash', { vol: 1.1, rate: 0.8 });
    this.snd.one('hull_hit', { vol: 1 });
    W.copy(boat.pos).addScaledVector(n, -2.5);
    this.fx.burst(W, n, 22, { speed: 52, with: V.copy(boat.vel).multiplyScalar(0.6), life: 0.9, size: 0.4, fall: 34 });
    this.fx.flash(W, 9);
    for (let i = 0; i < 4; i++) this.fx.puff(W, V.copy(n).multiplyScalar(10), { size: 3, grow: 10, life: 1.2 });
    this.G.hud?.hurt?.(null, 0.5);
    this.G.input.rumble?.(1, 0.7, 260);
  }
  /** Through something thin that did not want to let us through. */
  clip(p, cost = 0.1) {
    this._hurt(cost, 'clip');
    this.eye.shake(1.1);
    this.freeze(0.05);
    this.snd.one('metal_crash', { vol: 1.2 });
    this.fx.burst(p, null, 26, { speed: 60, with: V.copy(this.boat.vel).multiplyScalar(0.45), life: 0.6, size: 0.22 });
  }
  /** Out of paint, or flat. Back at the last checkpoint in a little over a second. */
  fail(why) {
    if (this.busy || this.ending || this.boat.free) return;
    const { boat } = this;
    if (this.endless) {
      this._boom();
      return this._finish(1.1, [0.05, 0.03, 0.03]);
    }
    this.stats.falls++;
    this.tries++;
    this.mercy = Math.min(1, this.mercy + 0.25);
    let line = Math.floor(Math.random() * 3);
    if (line === this.lastLine) line = (line + 1) % 3;
    this.lastLine = line;
    this._boom();
    this.slow(0.3, 0.3);
    this.event('fail', { why, n: this.tries, line });
    const p = this.piece;
    this.cut({ out: 0.34, in: 0.55, at: () => {
      boat.paint = Math.max(0.65 + 0.35 * this.mercy, boat.paint);
      this.foes.clear();
      this._put(p);
      boat.safe = 1.6;
      p.enter(false);
    } }); // prettier-ignore
  }
  _boom() {
    const { boat } = this;
    this.fx.boom(W.copy(boat.pos).addScaledVector(boat.fwd, 14), 15, boat.vel);
    this.eye.shake(1.3);
    this.flash(0.06);
    this.snd.one('blast', { vol: 1.1 });
    this.snd.one('explosion_far', { vol: 1 });
    this.G.input.rumble?.(1, 1, 400);
  }
  /** Three times in one place: Achterberg has a suggestion. */
  _help() {
    const { G } = this;
    if (this.o.help === false || this.trusted || this.tries < 3) return;
    const I = G.input;
    if (!this.offered) {
      this.offered = true;
      this.event('help', { n: this.tries });
    }
    if (this.piece.can) return; // the key is wanted for something else just now
    this.holdT = I.down('use') ? (this.holdT || 0) + 1 / 60 : 0;
    G.hud?.prompt?.('Let Achterberg fly this bit', this.holdT > 0 ? clamp(this.holdT / 0.6) : -1);
    this.prompting = true;
    if (this.holdT < 0.6) return;
    this.trusted = true;
    this.mercy = 1;
    G.hud?.prompt?.(null);
    G.hud?.toast?.('Achterberg has the stick', { sec: 3 });
  }
  _drop_help() {
    if (this.prompting) this.G.hud?.prompt?.(null);
    this.prompting = this.offered = this.trusted = false;
  }

  // ---- what you do to others ----------------------------------------------------------------------------------------
  landed(t, dmg, p, big) {
    this.stats.hits++;
    this.said.idle = 0;
    this.sight.hit(big);
    t.hit(dmg * (1 + 0.8 * this.mercy), p, big);
  }
  downed(f) {
    this.stats.down++;
    this.streak++;
    this.score(5, f.pos);
    this.snd.one('verger_down', { vol: 0.5 });
    this.sight.hit(true);
    if (this.streak % 3 === 0) this._say('good', 14);
  }
  /** Somebody is lining up on us: it can be heard, seen in the glass and read off the lamps. */
  warned(f) {
    this.snd.one('lock_warn', { vol: 0.9, gap: 0.4 });
    this.hunter = f;
    this.hunterT = 1.7;
  }
  score(n, at) {
    const k = this.endless ? this.times : 1;
    this.stats.score = Math.max(0, this.stats.score + n * k);
    void at;
  }
  hoop(h) {
    h.it.flash = 1.2;
    this.streak++;
    this.score(10);
    this.boat.paint = Math.min(1, this.boat.paint + 0.06 / this.toll);
    this.snd.hoop(this.streak);
    this.fx.burst(W.set(h.it.x, h.it.y, h.it.z - 20), null, 14, {
      speed: 60,
      with: V.copy(this.boat.vel).multiplyScalar(0.7),
      life: 0.55,
      size: 0.24,
      c: [5, 3.2, 1.4],
    });
    if (this.streak === 5 || this.streak === 12) this._say('good', 10);
  }
  hoopMissed() {
    this.streak = 0;
  }
  /** Flying close and fast is worth something, and it should feel like it. */
  _nerve(dt) {
    const { boat } = this;
    const v = boat.vel.length();
    this.heat = clamp((this.heat || 0) + (boat.nerve * 0.5 + clamp((v - 180) / 80) * 0.12 - 0.075) * dt);
    this.times = 1 + Math.floor((this.heat + Math.min(0.5, this.streak * 0.04)) * 4.4) / 2;
    if (this.endless && !this.busy) this.stats.score += boat.nerve * dt * 3 * this.times;
    if (boat.nerve > 0.62 && !this.wasNear) {
      this.wasNear = true;
      const side = this.solids.sdf(boat.pos.x + boat.right.x * 4, boat.pos.y, boat.pos.z + boat.right.z * 4) < boat.near ? 1 : -1;
      this.snd.one('near_miss', { vol: 0.9, pan: side * 0.7, rate: 1 + Math.random() * 0.2, gap: 0.25 });
      this._say('near', 15);
    } else if (boat.nerve < 0.35) this.wasNear = false;
    // the air says when we go through something
    const { x, y, z } = boat.pos;
    const from = this.lastZ - z < 40 ? this.lastZ : z;
    this.lastZ = z;
    for (const q of this.leg.passes) {
      if (q.z > from || q.z <= z || Math.hypot(q.x - x, q.y - y) > q.r) continue;
      this.snd.pass(0, 0.75);
      this.eye.shake(0.16);
    }
    // the marker posts are only rope and tin, but somebody has to put them back
    for (const name of POSTS)
      for (const i of this.herds.kinds.get(name)?.items || []) {
        if (i.leg !== this.leg || i.hit || Math.abs(i.z - z) > 9) continue;
        if (i.z <= from && i.z > z && Math.abs(i.x - x) < 90) this.snd.pass(i.x > x ? 0.85 : -0.85, 0.3 * (1.1 - Math.abs(i.x - x) / 90));
        if (Math.hypot(i.x - boat.pos.x, i.y - boat.pos.y) > 6.5) continue;
        i.hit = true;
        i.on = false;
        this.score(-2);
        this.snd.one('bell_plate', { vol: 0.8, rate: 1.4 });
        this.fx.burst(W.set(i.x, i.y, i.z), null, 8, { speed: 30, with: V.copy(boat.vel).multiplyScalar(0.4), life: 0.6, size: 0.24 });
      }
    this.said.idle += dt;
    if (this.said.idle > 26 && boat.speed < 100) this._say('idle', 26);
  }
  _say(name, every) {
    if (this.time - (this.said[name] ?? -99) < every && name !== 'idle') return;
    this.said[name] = name === 'idle' ? 0 : this.time;
    this.event(name, {});
  }
  event(name, info) {
    return this.o.onEvent?.(name, info || {});
  }
  hint(text, sec) {
    this.G.hud?.hint?.(text, sec);
  }
  freeze(sec) {
    this.G.freeze?.(sec);
  }
  slow(k, sec) {
    if (this.G.settings.reduce) return;
    this.G.speed = k;
    this.slowT = sec;
  }
  flash(k) {
    if (!this.G.settings.reduce) this.flashV = Math.max(this.flashV, k);
  }
  /** Two couplers gone: the lamps go out down the left-hand side, one district after another, and the trams stop. */
  dim() {
    const { gap } = this.leg;
    this.darkT = 0;
    this.dark = gap;
    for (const t of gap.trams) t.v = 0;
    this.event('dark', {});
  }

  // ---- what you see -------------------------------------------------------------------------------------------------
  _picture(dt) {
    const { G, boat, cockpit, stage, shots } = this;
    if (this.dark) {
      const was = Math.floor(this.darkT / 0.32);
      this.darkT += dt;
      const i = Math.floor(this.darkT / 0.32);
      if (i !== was && i < 9) {
        this.dark.setDistrict(i - 1, false);
        this.snd.one('power_down', { vol: 0.5, pan: -0.7, rate: 1 + i * 0.04 });
      } else if (i >= 9) this.dark = null;
    }
    stage.iris(this.piece?.iris ?? 1, dt);
    // sun or shade: the walls are tall and the light comes and goes
    this.sunT = (this.sunT || 0) - dt;
    if (this.sunT <= 0) {
      this.sunT = 0.09;
      this.litTo = this.solids.free(boat.pos, stage.sun, 620, 1.5) > 600 ? 1 : 0.06;
    }
    this.lit = damp(this.lit, this.litTo, 13, dt);
    openAir(this.hull.u, stage.sun, this.lit, 1, 1);
    cockpit.light(stage.sun, this.lit * (stage.plain ? 1 : 1 - 0.8 * stage.veil), 0.88, 1.5);
    this.hull.root.position.copy(boat.pos).addScaledVector(boat.up, -0.9);
    this.hull.root.quaternion.copy(boat.q);
    this.hull.root.visible = this.eye.k > 0.4;
    this.hull.burn(0.3 + 0.7 * boat.boost);
    this.hull.update(dt);
    if (cockpit.root.visible) this._instruments(dt);
    this.sight.update(dt);
    // the red edge of being shot at from behind
    this.hunterT = Math.max(0, (this.hunterT || 0) - dt);
    if (this.hunter && (this.hunterT <= 0 || !this.hunter.on)) this.hunter = null;
    this.flashV = damp(this.flashV, 0, 6, dt);
    G.engine.post.u.flash.value = this.flashV;
    if (G.player) {
      G.player.yaw = boat.yaw;
      G.player.pitch = boat.pitch;
    }
    this._hud(dt);
    void shots;
  }
  _instruments(dt) {
    const { boat, cockpit: c, helm, shots, leg } = this;
    const half = leg.width / 2;
    c.dial('revs', (this.engineK ? 0.12 : 0) + (boat.speed / 300) * 0.86 * this.engineK);
    c.dial('steam', 0.35 + 0.4 * this.engineK - 0.3 * boat.boost + 0.05 * Math.sin(this.time * 2));
    c.dial('hum', 0.5 + 0.4 * Math.sin(this.time * 0.7) * (1 - Math.min(1, Math.abs(boat.pos.x) / half)));
    c.dial('heat', 0.3 + 0.5 * (1 - boat.paint));
    c.dial('trim', 0.5 + boat.pitch * 0.35);
    c.balance((boat.pos.x / half) * 1.3);
    let side = 0;
    if (this.hunter) side = V.subVectors(this.hunter.pos, boat.pos).dot(boat.right);
    const blink = Math.sin(this.time * 26) > 0 ? 1 : 0;
    c.lamp('left', this.hunter && side <= 4 ? blink : 0);
    c.lamp('right', this.hunter && side >= -4 ? blink : 0);
    const badge = this.piece?.badge ?? 1;
    c.lamp('badge', badge);
    c.lamp('low', boat.paint < 0.4 ? 0.6 + 0.4 * Math.sin(this.time * 5) : 0);
    c.lamp('fire', boat.paint < 0.2 ? blink : 0);
    c.lamp('note', shots.lockK >= 1 ? 1 : shots.lockK * 0.3);
    c.stick(helm.lean, helm.tip, this.helm.ctl.fire);
    c.throttle(boat.brake > 0.4 ? 0.1 : 0.45 + 0.55 * boat.boost);
    c.badge(badge > 0.5 ? 1 : 0);
    // she looks where the trouble is, and ducks when it comes close
    const g = this.hunter || this.shots.best || (this.markOn && { pos: this.markPos });
    let [yaw, pitch] = [Math.sin(this.time * 0.23) * 0.5, 0];
    if (g) {
      V.subVectors(g.pos, boat.pos);
      yaw = clamp(Math.atan2(-V.dot(boat.right), V.dot(boat.fwd)), -1.3, 1.3);
      pitch = clamp(V.dot(boat.up) / Math.max(V.length(), 1), -0.4, 0.4);
    }
    if (boat.nerve > 0.5 || boat.touch > 0) pitch = -0.6;
    c.look(yaw, pitch);
    c.chart(this.piece?.t < 5 && this.n > 0 && !this.hunter ? 1 : 0);
    c.push(-boat.wy * dt * 1.4, boat.push * dt * 6);
    c.update(dt);
  }
  _hud() {
    const { G, boat, shots } = this;
    const H = G.hud;
    if (!H) return;
    const paint = Math.round(boat.paint * 50);
    if (this.piece?.hush && boat.free) return; // hanging on the rail: nothing to read yet
    if (paint !== this.shownPaint) {
      this.shownPaint = paint;
      H.gauge?.('paint', { label: 'Paint', value: boat.paint, warn: boat.paint < 0.3, icon: 'shield' });
    }
    const rack = shots.rack + Math.floor((shots.load / 4.2) * 5) / 5;
    if (rack !== this.shownRack) {
      this.shownRack = rack;
      H.gauge?.('clappers', { label: 'Clappers', value: rack / shots.full, text: String(shots.rack), warn: !shots.rack, icon: 'clapper' });
    }
    if (this.endless) {
      const s = `${Math.floor(this.stats.score)}|${this.times}`;
      if (s !== this.shownScore) {
        this.shownScore = s;
        H.gauge?.('score', {
          label: this.times > 1 ? `Score ×${this.times}` : 'Score',
          value: clamp(((this.times || 1) - 1) / 3),
          text: String(Math.floor(this.stats.score)),
          icon: 'medal',
        });
      }
    }
    // where to go
    const g = !this.busy && !this.ending ? this.piece?.goal() : null;
    this.markOn = !!g;
    // over the thing, not on it, however far away it is
    if (g) (this.markPos ||= new THREE.Vector3()).copy(g.pos).setY(g.pos.y + 9 + g.pos.distanceTo(boat.pos) * 0.085);
    const as = g ? `${g.kind || 'goal'}|${g.label}` : '';
    if (as !== this.shownMark) {
      this.shownMark = as;
      H.marker?.('flight', g ? () => this.markPos : null, g ? { kind: g.kind || 'goal', label: g.label } : undefined);
    }
    const h = this.hunter;
    if (h !== this.shownHunter) {
      this.shownHunter = h;
      H.marker?.('flight-tail', h ? () => h.pos : null, { kind: 'danger' });
    }
  }
  /** Just before the picture is taken. */
  draw() {
    if (this.gone) return;
    const dt = Math.min(0.05, Math.max(0, this.time - (this.drawnAt ?? this.time)));
    this.drawnAt = this.time;
    this.herds.draw();
    this.foes.draw(dt);
    this.fx.draw();
    this.stage.draw();
  }
  auto(dt) {
    if (this.over || this.busy) return this.pilot.let_go(this.G.input);
    this.pilot.hands(dt, this.G.input);
  }

  // ---- the end ------------------------------------------------------------------------------------------------------
  /** The end of one flight. If it was prepared it stays built, for the next one. */
  dispose() {
    if (this.gone) return;
    const { G } = this;
    this.gone = true;
    if (this.stage.was) {
      G.speed = 1;
      G.engine.post.u.flash.value = 0;
      this.pilot.let_go(G.input);
      this.snd.stop();
      const H = G.hud;
      for (const g of ['paint', 'clappers', 'score']) H?.gauge?.(g, null);
      for (const m of ['flight', 'flight-tail']) H?.marker?.(m, null);
      H?.boss?.(null);
      H?.prompt?.(null);
      H?.hint?.(null);
      H?.reticle?.(null);
      this.piece?.leave();
      this.foes.clear();
      this.debris.clear();
      this.fx.clear();
      this.targets.length = 0;
      this.stage.hold = !!this.o.hold && !!this.over;
      this.stage.give();
    }
    if (!this.kept) this.scrap();
    this.finish({ win: false, gone: true });
  }
  scrap() {
    if (this.scrapped) return;
    this.dispose();
    this.scrapped = true;
    this.foes.dispose();
    this.sight.dispose();
    for (const l of [...this.legs, ...this.spent]) l.dispose();
    this.herds.dispose();
    this.hull.dispose();
    this.cockpit.dispose();
    this.fx.dispose();
    this.stage.dispose();
  }
}

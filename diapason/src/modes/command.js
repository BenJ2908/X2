// COMMAND. The plot table on the bridge: four minutes of deciding who gets the wind.
//
//   in setup():   this.plot = placeTable(L, { frame: F.plot.chart });        F = buildBridge(b, L, …), kept from build()
//   in a beat:    const r = await S.mode('command', { lesson: true, onEvent: (what, info) => … });
//
// WHAT HAPPENS
//   Quiet ships cross the chart toward the two tines. Five batteries fire by themselves, as fast as they have wind. Twelve
//   measures of wind are shared between GUNS, SHUTTERS, REPAIR and TRIM on four brass sliders: push one up and another goes down.
//     tap a ship              one more battery on it; two or more count double        tap a battery, then a ship   that battery, that ship
//     tap a dark battery or a hurt district   mend that first                         tap a battery twice          it chooses for itself again
//   Moths put out batteries, bombers put out districts, tenders take hold of a district and drink it, and the big one swallows the
//   wind of whatever it faces. SHUTTERS turn bombers away and blind the guns on that side; 3 shuts one side, 6 both. REPAIR brings
//   lamps back and gets tenders off. TRIM turns her, and every arc with her: two measures are plenty. Lose the Yoke's lamps and
//   the phase starts again, kinder.
//
// OPTIONS
//   phases    ['lesson', 'two', 'let'] (all three, about four minutes), any part of that, or data like PHASES in command/plan.js
//   lesson    true: teach it, one hint at a time; the battle crawls while a hint waits. Default: true on the first try of 'lesson'
//   frame     { x, y, z, ry }: the middle of the table's glass, its near side toward +z turned by ry. plotTable(b, …).chart is one.
//             Not needed when placeTable() was called in setup()
//   onEvent   fn(what, info): everything that happens, with names and numbers. Return true to keep the bridge from saying its own line
//   hard      0, 1 or 2; default: the player's shift
//   helper    who offers to take the table after three failures in one phase ('Obuya')
//   stay      true: do not give the camera back at the end (a scene follows straight away)
//   dark      true: districts that were lost stay dark in the window afterwards
//   skill     0 to 1, how well auto() plays (0.75)
//
// RESULT
//   { win: true, lost: ['Saltbox', …], let: 'Far Mending' or null, stars: 1..3, time (seconds), tries (failures), helped, score }
//
//   stars     3: first try, nobody ever sat in the dark but the one that was let go, and the big one was stopped short of the Yoke
//             2: at most one failure and two districts still dark at the end       1: anything else, or somebody else finished it
//
// EVENTS (see the table in docs/SYSTEMS.md): phase wave latched pried shrugged blind battery_hit battery_out battery_back district_hit
//   district_lost district_back through yoke_hit empty cross choice kept let_go open big_moves big_down down last phase_won won failed
//   again helped, reach { word } (only that battery can hit the big one while it feeds), and glance { sec }: everybody looks up at
//   the window for that long and nothing can be done, so it is a good moment to talk
//
// ROOM. A plotTable of radius 1.25 and nothing taller than the table within 1.4 m of it on the near side. The window should be beyond it.
import * as THREE from 'three';
import { Cursor, View, promise } from './common.js';
import { Battle, BREATH } from './command/battle.js';
import { Cards } from './command/cards.js';
import { Desk, frame } from './command/desk.js';
import { Hand } from './command/hand.js';
import { Outside } from './command/outside.js';
import { Pilot } from './command/pilot.js';
import { Table } from './command/table.js';
import { STEPS, Voice } from './command/words.js';
import { clamp, damp } from '../core/util.js';

const LOUD = { shot: 1, hit: 1 }; // too many of these to be worth telling anybody
const NAMES = ['GUNS', 'SHUTTERS', 'REPAIR', 'TRIM'];
const v = new THREE.Vector3();
const w = new THREE.Vector3();

/** In setup(): the lit chart with the little station on it, so that the table is alive before anybody commands from it. */
export function placeTable(L, o = {}) {
  const f = o.frame || o;
  const T = new Table(L, f);
  T.desk = new Desk(L, T);
  T.cards = new Cards(T.root);
  T.desk.pose(frame(1280, 720).desk);
  T.busy = false;
  const thing = {
    root: T.root,
    update: (dt) => T.busy || T.update(dt),
    dispose() {
      if (T.gone) return;
      T.gone = true;
      T.desk.dispose();
      T.cards.dispose();
      T.dispose();
    },
  };
  T.thing = L.add(thing);
  L.plot = T;
  warm(L, T);
  return T;
}
/** Compile everything while the loading card is up. */
function warm(L, T) {
  const E = L.G.engine;
  if (!E.post?.hdr) return;
  const hid = [T.desk.root, T.cards.q.mesh, T.flags.mesh, T.poles];
  const was = hid.map((o) => o.visible);
  for (const o of hid) o.visible = true;
  const target = E.renderer.getRenderTarget();
  E.renderer.setRenderTarget(E.post.hdr);
  E.renderer.compile(T.root, E.camera, L.scene);
  E.renderer.setRenderTarget(target);
  hid.forEach((o, i) => (o.visible = was[i]));
}

class Command {
  constructor(G, L, o, finish) {
    this.G = G;
    this.L = L;
    this.o = o;
    this.finish = finish;
    const T = L.plot && !L.plot.gone ? L.plot : placeTable(L, { frame: o.frame });
    this.T = T;
    this.desk = T.desk;
    this.cards = T.cards;
    T.busy = true;
    this.b = new Battle({
      phases: o.phases,
      hard: o.hard ?? G.save?.data?.difficulty ?? 1,
      lesson: o.lesson,
      seed: o.seed || `t${Math.round((G.time || 0) * 60)}`,
    });
    this.view = new View(G);
    this.view.sway = 0.35;
    this.cur = new Cursor(G);
    this.voice = new Voice(G);
    this.out = new Outside(L);
    this.state = 'come';
    this.st = 0;
    this.rate = 1;
    this.jolt = 0;
    this.noise = 0;
    this.boom = 0;
    this.picked = null;
    this.pilot = null;
    this.helped = false;
    this.steps = (o.lesson ?? this.b.phases[0]?.name === 'lesson') ? STEPS.slice() : [];
    this.lesson = null;
    this.targets = this._targets();
    this.fit();
    this.place(1.5);
    this.desk.rise = 0; // it comes up once you are leaning over
    G.hud.prompt?.(null);
    // prettier-ignore
    G.audio.need?.([
      'stop', 'stop_push', 'tick', 'lock_on', 'switch', 'turret_fire', 'explosion_far', 'shutter_big', 'power_down', 'power_up',
      'latch', 'clamp_release', 'bell_plate', 'goal', 'goal_done', 'denied', 'glass_note', 'paper', 'card_chime', 'pick', 'quiet_chime',
      'far_guns', 'table_notch', 'counter_push', 'counter_topple', 'big_feed',
    ]);
    this.play('switch', 0.5);
    T.use(this.b, { scale: this.F.scale });
    T.quiet = true;
    T.wake = 1;
  }
  play(name, vol = 0.6, rate = 1) {
    this.G.audio.play?.(name, { vol, rate });
  }
  to(state) {
    this.state = state;
    this.st = 0;
  }

  // ---- the view ----------------------------------------------------------------------------------------------------
  /** Work out where everything goes for this shape of window. */
  fit() {
    this.W = innerWidth;
    this.H = innerHeight;
    this.F = frame(this.W, this.H);
    this.desk.pose(this.F.desk);
    this.T.scale = this.F.scale;
  }
  _world(p, out = new THREE.Vector3()) {
    return this.T.root.localToWorld(out.copy(p));
  }
  /** Lean over the table. */
  place(sec = 0.9) {
    this.T.root.updateMatrixWorld(true);
    this.looking = 'down';
    this.T.quiet = false;
    this.desk.rise = 1;
    return this.view.to(this._world(this.F.pos), this._world(this.F.look), this.F.fov, sec);
  }
  /** Look up at the window for a moment; nothing moves on the table while you do. */
  glance(sec = 2.6) {
    this.looking = 'up';
    this.T.quiet = true;
    this.desk.rise = 0;
    this._let();
    const up = this.F.upright;
    this.view.to(this._world(v.set(0, up ? 1.75 : 1.5, up ? 2.5 : 2.2)), this._world(w.set(0, up ? -0.5 : 0.35, -6)), up ? 74 : 60, 0.9);
    this.emit('glance', { sec });
  }

  // ---- telling people --------------------------------------------------------------------------------------------------
  emit(what, info = {}) {
    if (this.o.onEvent?.(what, info) !== true) this.voice.hear(what, info);
  }
  _events() {
    for (const e of this.b.take()) {
      this.T.tell(e);
      const f = this[`on_${e.what}`];
      if (f) f.call(this, e);
      if (!LOUD[e.what]) this.emit(e.what, e);
    }
  }
  on_shot(e) {
    this.out.flash(e.b.i);
    if (this.boom > 0) return;
    this.boom = 0.09;
    this.play('far_guns', 0.8, 0.9 + 0.1 * (e.b.i % 3));
  }
  on_down(e) {
    this._over(e);
    this.play('explosion_far', 0.55, 1.1);
  }
  on_big_down(e) {
    this._over(e);
    this.play('explosion_far', 1, 0.7);
    this.play('goal_done', 0.7);
    this.jolt = 1;
  }
  _over(e) {
    const c = this.known?.get(e.id);
    if (c) this.T.drop(c, Math.max(1, c.was || 1));
    if (c) this.play('counter_topple', 0.9);
  }
  on_contact(e) {
    (this.known ||= new Map()).set(e.id, e.c);
    e.c.was = e.c.n;
    this.play('counter_push', 0.8);
  }
  on_ship(e) {
    e.c.was = e.c.n;
    this.play('explosion_far', 0.35, 1.4);
  }
  on_wave() {
    this.play('quiet_chime', 0.5);
  }
  on_latched() {
    this.play('big_feed', 0.9);
  }
  on_pried(e) {
    this.play('clamp_release', 0.7);
    this._over(e);
  }
  on_shrugged() {
    this.play('shutter_big', 0.5, 1.3);
  }
  on_district_hit() {
    this.play('power_down', 0.35, 1.3);
    this.jolt = Math.max(this.jolt, 0.25);
  }
  on_district_lost() {
    this.play('power_down', 0.8);
    this.jolt = Math.max(this.jolt, 0.6);
    this.G.input.rumble?.(0.5, 0.3, 200);
  }
  on_district_back() {
    this.play('power_up', 0.6);
  }
  on_battery_hit() {
    this.play('explosion_far', 0.5, 0.9);
    this.jolt = Math.max(this.jolt, 0.25);
  }
  on_battery_out() {
    this.on_battery_hit();
    this.play('power_down', 0.5, 1.2);
  }
  on_battery_back() {
    this.play('power_up', 0.4, 1.3);
  }
  on_lamp() {
    this.play('pick', 0.3, 1.3);
  }
  on_cross() {
    this.play('lock_on', 0.5, 1.2);
  }
  on_yoke_hit() {
    this.play('explosion_far', 1, 0.8);
    this.jolt = 1;
    this.G.input.rumble?.(0.9, 0.6, 320);
  }
  on_choice(e) {
    this.cards.show([this.b.choice.a, this.b.choice.b]);
    this.carded = 0;
    this.play('card_chime', 0.7);
    this._hint(null);
    const how = this.G.input.device === 'touch' ? 'Tap' : 'Pick';
    this.G.hud.hint?.(`It will have one of them. ${how} the one you keep.`, 8);
    void e;
  }
  on_let_go(e) {
    const keep = this.kept;
    this.cards.hide(keep === undefined ? -1 : keep === 0 ? 1 : 0);
    this.kept = undefined;
    this.G.hud.hint?.(null);
    this.play('power_down', 0.9, 0.7);
    this.to('gone');
    this.glance(2.9);
    void e;
  }
  on_kept(e) {
    this.kept = this.asked?.[0] === e.name ? 0 : 1;
  }
  on_phase(e) {
    if (e.index && !e.again) this.play('bell_plate', 0.5);
  }
  on_phase_won(e) {
    if (e.index + 1 >= e.of) return;
    this.to('between');
    this.play('goal', 0.7);
    this.glance(3.2);
    this.out.salute(1.8);
  }
  on_won() {
    this.to('won');
    this.play('goal_done', 0.9);
    this.play('bell_plate', 0.6);
    this._hint(null);
    this.glance(3.4);
    this.out.salute(2.6);
  }
  on_failed() {
    this.to('fail');
    this._let();
    this._hint(null);
    this.cards.hide();
    this.play('power_down', 1, 0.6);
    this.T.wake = 0.12;
  }

  // ---- every frame ---------------------------------------------------------------------------------------------------------
  update(dt) {
    const { b, T, desk, view, cur, G } = this;
    this.st += dt;
    this.boom -= dt;
    if (innerWidth !== this.W || innerHeight !== this.H) {
      this.fit();
      if (this.looking === 'down') this.place(0.25);
    }
    this.jolt = damp(this.jolt, 0, 3.2, dt);
    const k = G.settings.reduce ? 0 : this.jolt * 0.016 * (G.settings.shake ?? 1);
    view.nudge.set(Math.sin(T.t * 71) * k, Math.sin(T.t * 53 + 1) * k);
    view.update(dt);
    // she leans as she turns
    if (!G.settings.reduce && this.state !== 'leave') G.engine.camera.rotateZ((this.lean = damp(this.lean || 0, b.turn.v * 0.22, 3, dt)));
    G.engine.camera.updateMatrixWorld();
    cur.targets = this.state === 'play' ? this._aim() : NONE;
    cur.update(dt);
    this[`_${this.state}`]?.(dt);
    this._events();
    const n = desk.update(dt, b.wind);
    if (n && this.state !== 'come' && (this.noise -= dt) <= 0) {
      this.noise = 0.035;
      this.play('table_notch', 1, 0.9 + 0.05 * b.wind[desk.pull?.k ?? 0]);
      this.G.input.rumble?.(0, 0.16, 26);
    }
    T.picked = this.picked;
    T.hover = this.state === 'play' && !desk.pull ? cur.over?.thing || null : null;
    this.cards.over = b.choice && this.carded > 0.9 && cur.over?.card !== undefined ? cur.over.card : -1;
    if (b.choice) {
      this.cards.left = b.choice.left / BREATH;
      this.carded += dt;
    }
    this.cards.update(dt);
    T.update(dt);
    this.out.update(dt, b, this.H);
    this.voice.update(dt);
  }
  draw() {
    const cam = this.G.engine.camera;
    this.T.draw(cam);
    this.cards.draw(cam, this.T.root, this.F.upright);
  }
  _come() {
    if (this.st > 0.55) this.desk.rise = 1;
    if (this.st > 0.9) this.T.quiet = false;
    if (this.st < 1.5) return;
    // roll call: each battery puts its hand up
    const i = Math.floor((this.st - 1.5) / 0.26);
    if (i !== this.roll && i < 5) {
      this.play('lock_on', 0.35, 0.8 + i * 0.12);
      this.T.hint = this.b.batteries[i];
    }
    this.roll = i;
    if (i < 6) return;
    this.T.hint = null;
    this.to('play');
    this.b.start(0);
  }
  _play(dt) {
    const { b } = this;
    this._teach(dt);
    this._touch(dt);
    if (this.pilot) {
      const a = this.pilot.next(dt * 1.4);
      if (a) this.pilot.apply(a);
    }
    if (b.choice) this.asked = [b.choice.a.name, b.choice.b.name];
    // it is feeding, and only one battery can see it: say what to do about that, once
    const big = b.big;
    if (big?.state === 'open' && !this.advised && big.opened > 4.5 && b.guns(big) < 2 && b.wind[3] < 3) {
      this.advised = true;
      this.emit('reach', { word: b.batteries.find((q) => q.lamps && b.bears(q, big))?.word || null });
    }
    const slow = this.lesson?.step && this.lesson.wait < 16 ? 0.1 : 1;
    this.rate = damp(this.rate, slow * (this.pilot && !b.choice ? 1.5 : 1), 7, dt);
    b.step(dt * this.rate);
  }
  /** The district is dark. Look at it. */
  _gone() {
    this._skip(1);
    if (this.st > 2.9) this._down();
  }
  _between() {
    this._skip(0.8);
    if (this.st < 3.2) return;
    this.b.next();
    this._down();
  }
  _skip(after) {
    if (this.st > after && this.st < 2.4 && this.cur.pressed) this.st = 2.9;
  }
  _down() {
    this.to('play');
    this.place(0.8);
  }
  _fail() {
    if (this.st < 1.25) return;
    if (this.b.ease + 1 >= 3 && !this.asking) return this._offer();
    this._again();
  }
  _again() {
    this.asking = false;
    this.b.retry();
    this.picked = null;
    this.T.wake = 1;
    this.T.use(this.b);
    if (this.looking !== 'down') this.place(0.6);
    this.to('play');
    this.play('switch', 0.6);
    this.emit('again', { tries: this.b.tries });
  }
  /** Somebody offers. Nobody minds. */
  async _offer() {
    this.asking = true;
    this.to('ask');
    const who = this.o.helper || 'Obuya';
    const id = await this.G.talk.choose(`${who} could take the table for a bit.`, [
      { id: 'again', text: 'Once more. I have it.' },
      { id: 'help', text: `Go on, then. Let ${who} have a go.` },
    ]);
    if (this.dead) return;
    if (id === 'help') {
      this.pilot = new Pilot(this.b, { skill: 0.95, seed: 'help' });
      this.helped = true;
      this.b.ease++;
    }
    this._again();
    if (id !== 'help') return;
    this.emit('helped', {});
    this.G.hud.hint?.(`${who} has the table. Touch a slider to take it back.`, 7);
  }
  _won() {
    if (this.st < 3.4 && !(this.st > 1.4 && this.cur.pressed)) return;
    this.desk.rise = 0;
    this.to('leave');
    if (this.o.stay) return this._finish();
    this.view.back(0.9).then(() => this.dead || this._finish());
  }
  _finish() {
    const { b } = this;
    this.finish({
      win: true,
      lost: b.lost,
      let: b.let?.name || null,
      stars: this.helped ? 1 : b.stars,
      time: b.time,
      tries: b.tries,
      helped: this.helped,
      score: 8 - b.lost.length,
    });
  }

  // ---- hands ------------------------------------------------------------------------------------------------------------------
  _targets() {
    const at = () => new THREE.Vector3();
    return {
      knobs: NAMES.map((_, k) => ({ id: `knob${k}`, slider: k, at: this.desk.knob[k], r: 0.05, px: 24 })),
      guns: this.b.batteries.map((q) => ({ id: `b${q.n}`, thing: q, at: at(), r: 0.075, px: 24 })),
      homes: this.b.districts.map((d) => ({ id: `d${d.i}`, thing: d, at: at(), r: 0.07, px: 17 })),
      ships: Array.from({ length: 16 }, (_, i) => ({ id: `c${i}`, thing: null, at: at(), r: 0.1, px: 34 })),
      cards: [0, 1].map((i) => ({ id: `card${i}`, card: i, at: this.cards.at[i], r: 0.1, px: 60 })),
      list: [],
    };
  }
  /** What there is to point at now. */
  _aim() {
    const { targets: Q, b, T } = this;
    const list = Q.list;
    list.length = 0;
    if (b.choice) {
      for (const c of Q.cards) {
        c.r = this.cards.r;
        list.push(c);
      }
      return list;
    }
    for (const q of Q.guns) {
      T.at(q.thing.at.x, q.thing.at.y, 0.04, q.at);
      list.push(q);
    }
    for (const q of Q.homes) {
      T.at(q.thing.at.x, q.thing.at.y, 0.03, q.at);
      q.off = q.thing.gone || (q.thing.lamps >= 3 && !q.thing.tender);
      list.push(q);
    }
    b.contacts.forEach((c, i) => {
      const q = Q.ships[i];
      if (!q) return;
      q.thing = c;
      q.r = c.kind === 'big' ? 0.17 : 0.085 * T.scale;
      T.at(c.x, c.y, 0.03, q.at);
      list.push(q);
    });
    for (const q of Q.knobs) list.push(q);
    return list;
  }
  _touch(dt) {
    const { cur, desk, b, G } = this;
    const I = G.input;
    const on = cur.on(desk.plane, v);
    const k = b.choice ? -1 : desk.at(on);
    desk.over = desk.pull ? desk.pull.k : k;
    if (desk.pull) {
      const p = desk.pull;
      // held with a key or a button: up and down move it a notch at a time
      const pad = I.device === 'pad';
      const up = (I.hit(pad ? 'up' : 'fwd') ? 1 : 0) - (I.hit(pad ? 'lamp' : 'back') ? 1 : 0);
      if (up) p.off += up;
      if (on) p.v = clamp(desk.value(on) + p.off, 0, 12);
      // on the frame it is let go as well: a finger often moves and lifts within one
      const n = Math.round(p.v);
      if (n !== b.wind[p.k]) b.give(p.k, n);
      if (cur.down) return;
      if (cur.steered) {
        const s = cur.project(desk.knob[p.k]);
        [cur.x, cur.y] = [s.x, s.y];
      }
      this._let();
      return;
    }
    const s = I.scroll;
    if (s && k >= 0) {
      b.give(k, b.wind[k] + (s < 0 ? 1 : -1));
      this._mine();
    }
    for (let i = 0; i < 5; i++) if (I.hit(`w${i + 1}`) && !b.choice) this._gun(b.batteries[i]);
    if (!cur.pressed) return;
    if (k >= 0) {
      const at = desk.value(on);
      const near = Math.abs(at - desk.x[k]) < 1.5 || cur.steered;
      desk.pull = { k, v: near ? desk.x[k] : at, off: near ? desk.x[k] - at : 0 };
      this.play('stop_push', 0.5);
      this._mine();
      return;
    }
    if (cur.hit) this._tap(cur.hit);
    else this.picked = null;
    void dt;
  }
  _let() {
    if (!this.desk.pull) return;
    this.desk.pull = null;
    this.play('stop', 0.45, 0.8);
  }
  /** The player has touched something: whoever was helping sits back. */
  _mine() {
    if (!this.pilot) return;
    this.pilot = null;
    this.G.hud.hint?.('Yours again.', 2);
  }
  _tap(t) {
    const { b } = this;
    if (t.card !== undefined) {
      if (!b.choice || this.carded < 0.9) return; // that press was meant for something under the card
      b.keep(t.card ? b.choice.b : b.choice.a);
      this.play('paper', 0.8);
      return;
    }
    const q = t.thing;
    if (!q) return;
    this._mine();
    if (q.type === 'battery') return this._gun(q);
    if (q.type === 'district') return this._first(q);
    if (q.state === 'latched') return this._first(q.goal);
    if (q.kind === 'big' && q.state === 'lane') {
      b.mark(q);
      this.play('denied', 0.5);
      return this.emit('shut_mouth', {});
    }
    if (this.picked) b.order(this.picked, q);
    else if (!b.mark(q)) return this.play('denied', 0.4);
    this.picked = null;
    this.play('lock_on', 0.6);
    this.G.input.rumble?.(0.1, 0.35, 50);
  }
  _gun(q) {
    const { b } = this;
    if (!q.lamps) return this._first(q);
    if (this.picked === q) {
      if (q.order) b.order(q, null);
      this.picked = null;
      return this.play('switch', 0.4, 0.8);
    }
    this.picked = q;
    this.play('switch', 0.5, 1.1);
  }
  _first(q) {
    this.b.first(q);
    this.picked = null;
    this.play('glass_note', 0.4);
  }

  // ---- the first minute ----------------------------------------------------------------------------------------------------------
  _teach(dt) {
    const { b, desk, T } = this;
    if (!this.steps.length || b.choice || this.pilot) return this.lesson && this._hint(null);
    const L = (this.lesson ||= { step: null, thing: null, wait: 0, rest: 0 });
    if (L.step) {
      L.wait += dt;
      const s = L.step;
      const lost = L.thing?.state === 'gone';
      if (s.done(b)) {
        this.steps.splice(this.steps.indexOf(s), 1);
        L.rest = 1.6;
        this.play('pick', 0.5);
        return this._hint(null);
      }
      if (lost) return this._hint(null);
      if (L.wait > L.said + 9 && L.wait < 40) this._say(s);
      return;
    }
    if ((L.rest -= dt) > 0) return;
    for (const s of this.steps) {
      const it = s.when(b);
      if (!it) continue;
      if (s.done(b)) {
        // they have found it out by themselves
        this.steps.splice(this.steps.indexOf(s), 1);
        return;
      }
      L.step = s;
      L.thing = it;
      L.wait = 0;
      desk.hint = s.slider ?? -1;
      T.hint = it;
      this._say(s);
      return;
    }
  }
  _say(s) {
    const L = this.lesson;
    L.said = L.wait;
    const dev = this.G.input.device;
    const drag = (name) =>
      dev === 'pad'
        ? `Hold {jump} on ${name} and push up`
        : this.cur.steered && dev !== 'touch'
          ? `Hold {use} on ${name} and press up`
          : `Drag ${name} up`;
    this.G.hud.hint?.(s.text(this.b, L.thing, drag), 10);
  }
  _hint() {
    this.desk.hint = -1;
    this.T.hint = null;
    if (this.lesson?.step) {
      this.lesson.step = this.lesson.thing = null;
      this.G.hud.hint?.(null);
    }
  }

  dispose() {
    if (this.dead) return;
    this.dead = true;
    const { T, desk, G } = this;
    if (this.lesson?.step || this.b.choice || this.pilot) G.hud.hint?.(null);
    this.cur.dispose();
    this.out.dispose(this.o.dark && this.b.over === 'won');
    desk.pull = null;
    desk.hint = desk.over = -1;
    desk.rise = desk.up = 0;
    desk.root.visible = false;
    this.cards.hide();
    this.cards.up = 0;
    this.cards.q.mesh.visible = false;
    if (T.gone) return;
    T.use(null);
    T.wake = 0.4;
    T.hint = null;
    T.quiet = true;
    T.busy = false;
    T.flags.mesh.visible = T.poles.visible = false;
  }
}
const NONE = [];

export async function create(G, L, o = {}) {
  const [done, finish] = promise();
  const M = new Command(G, L, o, finish);
  let hand = null;
  return {
    done,
    lock: false,
    player: false,
    hideHands: true,
    plain: true,
    game: M,
    update: (dt) => M.update(dt),
    draw: () => M.draw(),
    auto(dt) {
      hand ||= new Hand(M, o.skill ?? 0.75);
      hand.update(dt);
    },
    dispose: () => M.dispose(),
  };
}

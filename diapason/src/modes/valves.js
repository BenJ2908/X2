// VALVES. A wind-chest with its cover open: brass pipes on a green board, each of which turns a quarter when you touch it.
// Lead the wind from the main on the left to the gauges along the top. Light runs through whatever is joined up; an open end
// whistles, steams and costs pressure; a pipe with somebody else's name on it must not be fed. When every needle stands in
// the green the whole cabinet shakes, its pipes sound a chord, and whatever it feeds comes to life.
//
// The mode hangs its own chest, or works on one the level already has. Prefer the second: hang it in setup(), so that it is
// there to be seen (cover shut, light coming through the louvres) before anybody asks for it, and stays there afterwards.
//
//   import { Chest } from '../modes/valves.js';
//   const chest = new Chest(L, { at: [31.6, 0, -30], ry: -Math.PI / 2, size: [5, 4], seed: 'jam', outlets: 2, leaks: 2,
//     labels: ['SHUTTER\nTHREE', 'GALLERY'], others: ['LAVATORIES', 'TEA URN'], title: 'WIND CHEST 3' });
//   await S.use({ at: chest.front, label: 'Open the wind-chest', text: 'Find out what ails Shutter Three' });
//   const r = await S.mode('valves', { cabinet: chest, lesson: true, onDone: () => shutter.to(0, 6) });
//   if (r.perfect) …
//
// ROOM. at is on the floor at the foot of the wall it hangs on, under its middle; ry 0 faces +z, like every prop in the kit. A
// mark works too: put it at the foot of the wall with the yaw of somebody looking at the chest. It is about 1.4 m wide for four
// fittings across and 1.6 m for five, 2.3 m high with pipes up to 0.8 m above that, and 0.32 m deep. Keep 2 m clear in front
// of it (the camera comes closer if there is less) and 0.5 m either side, or the leaves of the cover go through something.
// The chest is solid by itself. Nothing in the mode needs a mark, a zone or a light.
//
// OPTIONS
//   cabinet   a Chest that is there already. It brings its own puzzle, so everything down to `open` is given to the Chest instead
//   at, ry    where to hang one otherwise ([x, y, z] or a mark or its name). Left out: on the wall ahead of the player, or in the air
//   size      [4, 3] fittings across and up. [4, 3] is a lesson, [5, 4] a job, [6, 4] is as much as anybody wants
//   seed      number or string: the same seed always gives the same board. Every board can be solved
//   outlets   1: how many gauges want wind (1 to 3, 4 on a wide one)       labels   their names ('\n' breaks a line)
//   leaks     0: pipes that belong to somebody else and must stay dry       others   theirs
//   rust      0: fittings that will not turn       oneway   0: valves that pass wind only along the arrow
//   cracked   0: split fittings, taped up, that leak if you use them        blanks   0.2 share of spare places left empty
//   clock     seconds allowed, on a real clock on the board (none if left out). Day shift gets more, Graveyard less
//   title     the plate on the cabinet        note   what somebody has scribbled on the tag ('' for none)
//   open      true: the cover stands open from the start        selfLit   false: its lamp fails with the lights of the room
//   lesson    true: explain it, once, and nudge a little sooner
//   onDone    called as the needles go up, a good second before the mode lets go: start the machine it feeds here
//   show      [x, y, z]: glance at that (the machine it feeds) before going back
//   onWrong   (label, n) called when wind reaches somebody else: n is how often that has happened on this board (1, 2, 3, …)
//   onTurn    (n) called for every turn        onLate   (n) called when the clock runs out for the nth time
//   helper    'Fipple': who offers to finish it after a few failures (null: nobody does)
//   leave     true: the player may step back from it unfinished ({crouch}); it can be taken up again where it was left
//   keep      a chest hung by the mode stays on the wall when it is done; false takes it away again
//
// RESOLVES { time, turns, perfect, helped, late, left }
//   time      seconds at the board        turns   quarter turns made       perfect   no wasted turns, never late, no help
//   helped    somebody else finished it   late    times the clock ran out  left      stepped back from it (nothing is solved)
//
// CHEST, for levels: .front (where to put a Use prompt)  .cover(open)  .main(on)  .solved  .names  .others  .dispose()
// Costs about 30 draw calls close to, 6 from the far end of a hall, none when its room is out of sight.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { View, Cursor, promise } from './common.js';
import { Chest } from './valves/chest.js';

export { Chest };

const AHEAD = 44; // the lens we like, in degrees
const _v = new THREE.Vector3();

export async function create(G, L, o = {}) {
  const mine = !o.cabinet;
  const chest = o.cabinet || new Chest(L, { ...o, ...hang(G, L, o) });
  return new Valves(G, L, { ...chest.o, ...o }, chest, mine);
}

/** Where to put a chest nobody has hung. */
function hang(G, L, o) {
  const m = typeof o.at === 'string' ? L.marks.get(o.at) : o.at;
  if (Array.isArray(m)) return { at: m, ry: o.ry || 0 };
  if (m) return { at: [m.x, m.y, m.z], ry: o.ry ?? m.yaw ?? 0 };
  const P = G.player;
  const x = -Math.sin(P.yaw);
  const z = -Math.cos(P.yaw);
  const hit = L.phys.ray(P.pos.x, P.pos.y + 1.2, P.pos.z, x, 0, z, 2.4);
  const d = hit ? hit.t : 2.2;
  return { at: [P.pos.x + x * d, P.pos.y, P.pos.z + z * d], ry: P.yaw };
}

class Valves {
  constructor(G, L, o, chest, mine) {
    this.G = G;
    this.L = L;
    this.o = o;
    this.chest = chest;
    this.mine = mine;
    this.lock = false;
    this.player = false;
    this.hideHands = true;
    this.plain = true; // no compass over the board
    [this.done, this.finish] = promise();
    this.hard = G.save?.data?.difficulty ?? 1;
    this.t = 0; // since the mode began
    this.worked = 0; // since the wind was let in
    this.state = 'in';
    this.idle = 0;
    this.late = 0;
    this.wrong = new Map();
    this.shake = 0;
    this.turns0 = chest.board.turns;
    this.par = chest.board.cells.reduce((n, c) => n + (c.on ? chest.board.off(c.i) : 0), 0);
    this.view = new View(G);
    this.view.sway = 0.35;
    this.cur = new Cursor(G);
    // the way out is a key, and a finger has none
    if (o.leave) G.touch?.layout?.('point', { buttons: ['crouch'], labels: { crouch: 'Step back' } });
    chest.busy = true;
    this._targets();
    this._frame(0.95);
    chest.cover(true);
    chest.on.outlet = (k, fed) => fed && (this.idle = 0);
    chest.on.leak = (k, fed) => fed && this._astray(k);
    chest.on.stiff = () => this._stiff();
    G.hud?.reticle?.('none');
    G.hud?.prompt?.(null); // the words that brought you here
    if (chest.clock) chest.clock.left = 1;
    const allow = [1.35, 1, 0.85][this.hard] ?? 1;
    this.allowed = chest.clock ? (o.clock || 60) * allow : 0;
  }

  // ---- looking --------------------------------------------------------------------------------------------------------
  /** Stand where the whole board fits, whatever the shape of the screen. */
  _frame(sec) {
    const { G, chest: c } = this;
    const D = c.D;
    const a = (this.aspect = innerWidth / innerHeight);
    const H = D.y1 - D.y0 + 0.1;
    const W = D.x1 - D.x0 + 0.03;
    const from = c.point(c.mid, 0.05, D.front + 0.06);
    const out = _v.set(0, 0, 1).transformDirection(c.root.matrixWorld);
    const wall = this.L.phys?.ray(from.x, from.y, from.z, out.x, out.y, out.z, 2.6, 1);
    const room = Math.max(0.9, Math.min(2.05, (wall?.t ?? 9) - 0.2));
    const t = Math.tan((AHEAD * Math.PI) / 360);
    const d = Math.min(room, Math.max(H / 2 / t, W / 2 / (a * t)));
    let f = (Math.atan(Math.max(H / 2 / d, W / 2 / (a * d))) * 360) / Math.PI;
    if (a < 1) f /= 1.25 - a * 0.25; // the engine widens an upright screen by itself
    const mid = (D.y0 + D.y1) / 2 - 0.02;
    const x = c.mid - (this.o.lesson && a > 1.2 ? 0.15 : 0); // the notice that explains it hangs in the top left corner
    this.eye = c.point(x, mid + 0.03, D.front + d);
    this.at = c.point(x, mid, D.front);
    this.lens = f;
    this.dist = d;
    G.engine.camera.updateMatrixWorld();
    return this.view.to(this.eye, this.at, f, sec);
  }
  _targets() {
    const c = this.chest;
    this.spots = c.fits.filter((f) => f.mesh).map((f) => ({ id: 'fit', f, at: c.at(f.i), r: 0.099, px: 18 }));
    const D = c.D;
    const extra = [
      { id: 'frog', at: c.point(c.frog.at[0], c.frog.at[1] + 0.045, c.frog.at[2] + 0.02), r: 0.055, px: 20 },
      { id: 'wheel', at: c.point((D.x0 - D.X) / 2, c.py(c.board.source.cell), 0.12), r: 0.065, px: 20 },
      ...c.dials.map((d) => ({ id: 'dial', d, at: c.point(d.x, d.y, 0.1), r: 0.05, px: 14 })),
    ];
    this.cur.targets = [...this.spots, ...extra];
    this.all = this.cur.targets;
    this.none = [];
    this.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, 0, 1).transformDirection(c.root.matrixWorld),
      c.point(0, 0, 0.08),
    );
  }

  // ---- every frame ----------------------------------------------------------------------------------------------------
  update(dt) {
    this.t += dt;
    if (this.state !== 'out' && this.state !== 'won' && Math.abs(innerWidth / innerHeight - this.aspect) > 0.01) this._frame(0.25);
    this.view.update(dt);
    this._tremble(dt);
    this.G.engine.camera.updateMatrixWorld();
    const play = this.state === 'play' && !this.G.talk?.choice;
    this.cur.targets = play ? this.all : this.none;
    this.cur.update(dt);
    this._hover(play);
    this[`_${this.state}`]?.(dt);
  }
  /** The mode has the camera, so it does its own shaking. */
  _tremble(dt) {
    this.shake = Math.max(0, this.shake - dt * 1.3);
    const s = this.G.settings;
    const k = s.reduce ? 0 : this.shake * this.shake * 0.006 * (s.shake ?? 1);
    if (!k) return;
    const cam = this.G.engine.camera;
    cam.position.x += Math.sin(this.t * 61) * k;
    cam.position.y += Math.sin(this.t * 73 + 2) * k;
  }
  _hover(play) {
    const over = play ? (this.cur.down && this.cur.held) || this.cur.over : null;
    const touch = this.G.input.device === 'touch';
    for (const s of this.spots) {
      const h = over === s && (!touch || this.cur.down) && !s.f.c.rust;
      if (h && !s.f.hover) this.G.audio?.play?.('tick', { vol: 0.1, rate: 1.6 });
      s.f.hover = h;
      if (h) s.f.dirty = true;
    }
    // the frog keeps an eye on you
    if (this.cur.on(this.plane, _v)) {
      this.chest.face.worldToLocal(_v);
      this.chest.watch(_v.x, _v.y);
    }
  }

  /** Coming closer while the cover swings. */
  _in() {
    if (this.t < 0.75) return;
    this.state = 'play';
    this.chest.main(true);
    this.shake = 0.5;
    if (this.o.lesson) this._teach();
    else if (this.o.leave && this.G.input.device !== 'touch') this.G.hud?.hint?.('{crouch} steps back.', 6);
  }
  _teach() {
    const touch = this.G.input.device === 'touch';
    const to = this.chest.names[0].replace(/\n/g, ' ');
    this.G.hud?.hint?.(
      `${touch ? 'Tap a pipe to turn it a quarter.' : 'Point at a pipe. {fire} turns it a quarter.'} Lead the wind to ${sentence(to)}.`,
      9,
    );
  }

  _play(dt) {
    const I = this.G.input;
    const { chest: c, cur } = this;
    if (this.G.talk?.choice) return;
    this.worked += dt;
    this.idle += dt;
    const hit = cur.hit;
    if (hit?.id === 'fit') this._turn(hit.f, 1);
    else if (hit?.id === 'frog') c.tickle();
    else if (hit?.id === 'wheel') this._pump();
    else if (hit?.id === 'dial') {
      hit.d.hand.kick(4);
      c.sound('glass_note', hit.at, { vol: 0.14, rate: 2.4, range: 8 });
    }
    const over = cur.over;
    if (over?.id === 'fit') {
      if (I.hit('aim')) this._turn(over.f, -1);
      else if (I.scroll) this._turn(over.f, I.scroll > 0 ? 1 : -1);
    }
    if (this.o.leave && I.hit('crouch')) return this._go({ left: true });
    this._nudge(dt);
    this._tick(dt);
    // a moment of steady wind before it counts
    this.good = c.board.solved(c.mark) ? (this.good || 0) + dt : 0;
    if (this.good > 0.12) this._win();
    return undefined;
  }
  _turn(f, d) {
    this.idle = 0;
    this.nudged = null;
    if (!this.chest.turn(f.i, d)) return;
    this.o.onTurn?.(this.chest.board.turns - this.turns0);
    if (this.o.lesson && !this.told && this.chest.board.turns - this.turns0 === 3) {
      this.told = true;
      this.G.hud?.hint?.('An open end whistles, and loses pressure. Join every pipe the wind goes through.', 8);
    }
  }
  _stiff() {
    if (this.toldRust) return;
    this.toldRust = true;
    this.G.hud?.hint?.('That one is rusted in. Work round it.', 5);
  }
  /** Leaning on the wheel sends an extra breath down the pipes. It changes nothing and is very pleasant. */
  _pump() {
    const c = this.chest;
    c.wheel.kick(9);
    c.surge = -1;
    c.sound('valve', c.point(-c.D.X - 0.13, c.py(c.board.source.cell), 0.1), { vol: 0.4, rate: 0.8, range: 12 });
  }
  _astray(k) {
    const name = this.chest.others[k].replace(/\n/g, ' ');
    const n = [...this.wrong.values()].reduce((a, b) => a + b, 1);
    this.wrong.set(k, (this.wrong.get(k) || 0) + 1);
    this.o.onWrong?.(name, n);
    this.shake = Math.max(this.shake, 0.3);
    if (this.o.lesson && n === 1 && !this.o.onWrong) this.G.hud?.hint?.(`That is ${sentence(name)}. Not on this job. Turn it away.`, 5);
  }

  /** Stuck: the next piece worth turning begins to rattle in its seat. Sooner on Day shift, hardly at all on Graveyard. */
  _nudge() {
    const wait = (this.o.lesson ? 0.6 : 1) * ([7, 13, 26][this.hard] ?? 13) * (this.late ? 0.6 : 1);
    if (this.idle < wait) return;
    const c = this.chest;
    if (!this.nudged || c.board.right(this.nudged.i)) this.nudged = this._next();
    const f = this.nudged;
    if (!f || (this.nudgeAt || 0) > this.t) return;
    this.nudgeAt = this.t + 1.5;
    f.shake = 0.9;
    f.dirty = true;
    c.sound('impact_metal', c.at(f.i), { vol: 0.14, rate: 2, range: 10 });
    c.point(f.x, f.y, 0.09, _v);
    this.G.fx?.smoke?.(_v, { n: 2, size: 0.05, life: 0.6, rise: 0.1, alpha: 0.3, color: 0xfff1dc });
  }
  /** The first place along the way that is not as it should be. */
  _next() {
    const B = this.chest.board;
    this.order ||= this.chest.answer();
    const i = this.order.find((k) => !B.right(k));
    return i === undefined ? null : this.chest.fits[i];
  }

  // ---- the clock ----------------------------------------------------------------------------------------------------------
  _tick(dt) {
    const k = this.chest.clock;
    if (!k || !this.allowed) return this._offerAnyway();
    const was = k.left;
    k.left = Math.max(0, k.left - dt / this.allowed);
    const sec = this.allowed * k.left;
    const beat = k.left < 0.25 ? 0.5 : 1;
    if (Math.floor(sec / beat) !== Math.floor((this.allowed * was) / beat))
      this.chest.sound(k.left < 0.25 ? 'timer' : 'tick', this.chest.point(k.x, k.y, 0.1), {
        vol: k.left < 0.25 ? 0.5 : 0.16,
        rate: k.left < 0.25 ? 1.2 : 0.8,
        range: 10,
      });
    if (k.left <= 0) this._tooLate();
    return undefined;
  }
  /** The bell goes, the main trips, everything empties. Nothing you have turned is lost. */
  _tooLate() {
    const c = this.chest;
    this.late++;
    this.o.onLate?.(this.late);
    this.state = 'late';
    this.wait = 1.25;
    c.main(false);
    c.sound('bell_plate', c.point(c.clock.x, c.clock.y, 0.1), { vol: 0.8, rate: 1.6, range: 24 });
    this.shake = 0.7;
    this.G.input.rumble?.(0.7, 0.4, 220);
    if (this.late === 1) this.G.hud?.hint?.('Out of time, so the main has tripped. It opens again by itself. Nothing you turned is lost.', 5);
  }
  _late(dt) {
    const c = this.chest;
    c.clock.left = Math.min(1, c.clock.left + dt * 1.1); // wound back by an unseen hand
    if ((this.wait -= dt) > 0) return;
    // the bang has shaken a few of them right
    for (let k = 0; k < this.late; k++) this._settle();
    this.allowed *= 1.3;
    c.clock.left = 1;
    this.idle = 0;
    c.main(true);
    this.state = 'play';
    if (this.late >= 2 && this.late % 2 === 0) this._offer();
  }
  _settle() {
    const f = this._next();
    const B = this.chest.board;
    if (!f) return;
    for (let n = B.off(f.i); n > 0; n--) this.chest.turn(f.i, 1);
    B.turns = Math.max(this.turns0, B.turns);
  }
  /** With no clock there is still such a thing as long enough. */
  _offerAnyway() {
    if (this.offered || this.worked < ([75, 130, 240][this.hard] ?? 130)) return;
    this.offered = true;
    this._offer();
  }
  async _offer() {
    const who = this.o.helper === undefined ? 'Fipple' : this.o.helper;
    if (!who || !this.G.talk?.choose) return;
    const id = await this.G.talk.choose(`${who} would like to have a go.`, [
      { id: 'mine', text: 'I have it' },
      { id: 'help', text: `Let ${who} finish it` },
    ]);
    if (this.gone || this.state !== 'play') return;
    this.idle = 0;
    if (id === 'help') {
      this.helped = true;
      this.state = 'help';
      this.wait = 0.3;
    }
  }
  /** Somebody quicker than you puts it right, piece by piece. */
  _help(dt) {
    const c = this.chest;
    if ((this.wait -= dt) <= 0) {
      const f = this._next();
      this.wait = 0.17;
      if (f && f.seated) c.turn(f.i, 1);
    }
    this.good = c.board.solved(c.mark) ? (this.good || 0) + dt : 0;
    if (this.good > 0.12) this._win();
  }

  // ---- the end -----------------------------------------------------------------------------------------------------------------
  _win() {
    this.state = 'won';
    this.wait = this.o.hold ?? 2.1;
    this.told = true;
    this.G.hud?.hint?.(null);
    this.G.freeze?.(0.05);
    this.chest.rejoice();
    this.shake = 1;
    this.G.input.rumble?.(0.6, 0.6, 400);
    // step back to see the pipes on top of it speak
    const up = this.aspect < 1 ? 0.1 : 0.2;
    const eye = this.eye.clone().addScaledVector(this.plane.normal, Math.min(0.2, 0.14 * this.dist));
    eye.y += up * 0.5;
    const at = this.at.clone();
    at.y += up;
    this.view.to(eye, at, this.lens + 5, 1.1);
  }
  _won(dt) {
    this.wait -= dt;
    if (!this.rang && this.wait < (this.o.hold ?? 2.1) - 0.3) {
      this.rang = true;
      this.o.onDone?.();
    }
    if (this.wait > 0) return;
    if (this.o.show && !this.shown) {
      this.shown = true;
      const p = Array.isArray(this.o.show) ? this.o.show : this.o.show.toArray();
      this.view.to(this.eye, p, 62, 0.7);
      this.wait = 1.7;
      return;
    }
    this._go({});
  }
  /** Hand the camera back, and then the result. */
  async _go(r) {
    this.state = 'out';
    if (r.left && this.chest.clock) this.chest.clock.left = 1;
    await this.view.back(0.7);
    if (this.gone) return;
    const B = this.chest.board;
    const turns = B.turns - this.turns0;
    this.finished = true;
    this.finish({
      time: this.worked,
      turns,
      perfect: !r.left && !this.helped && !this.late && turns <= this.par,
      helped: !!this.helped,
      late: this.late,
      left: !!r.left,
    });
  }

  // ---- for the machine that plays it ------------------------------------------------------------------------------------------------
  /** Follows the wind and puts right whatever comes next, at a person's pace, with the odd slip. */
  auto(dt) {
    if (this.G.talk?.choice || this.state !== 'play') return this.G.input.press('fire', false, 'bot');
    this.busy = (this.busy || 0) - dt;
    const f = this._next();
    if (!f) return this.G.input.press('fire', false, 'bot');
    const spot = this.spots.find((s) => s.f === (this.slip || f));
    const press = this.busy < 0.08 && this.busy > 0;
    this.cur.bot(spot, press);
    if (this.busy <= 0) {
      this.busy = 0.24 + Math.random() * 0.2;
      this.slip = Math.random() < 0.05 ? this.spots[(Math.random() * this.spots.length) | 0].f : null;
      if (this.slip?.c.rust) this.slip = null;
    }
    return undefined;
  }

  dispose() {
    this.gone = true;
    const c = this.chest;
    c.busy = false;
    c.on.outlet = c.on.leak = c.on.stiff = null;
    for (const s of this.spots) {
      s.f.hover = false;
      s.f.dirty = true;
    }
    this.cur.dispose();
    this.G.hud?.reticle?.(null);
    if (!this.finished) {
      // thrown away half way
      this.G.hud?.hint?.(null);
      c.hush();
      if (this.mine) c.dispose();
      else if (!c.solved) c.main(false);
    } else if (this.mine && this.o.keep === false) c.dispose();
    else if (!c.solved) c.main(false);
  }
}

/** NORTH TRUNK to the north trunk; SHUTTER THREE to shutter three. */
function sentence(name) {
  const s = name.toLowerCase();
  return clamp(s.split(' ').length, 1, 9) > 0 ? (/three|four|five|six|seven|eight|nine|one|two|\d/.test(s) ? s : `the ${s}`) : s;
}

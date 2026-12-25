// STRIKE: the desk. A tuning fork taller than a person with a small desk between its tines: two keys, a glass, one drawstop and
// a brass lyre. It is played twice, once when it is beautiful and once when you know.
//
// BEFOREHAND, in the level's setup (S, L):   placeDesk(G, L, frames, { as: 'shut' | 'ready', tea: true })
//   frames: what strikeDesk(b, { live: true }) or buildBridge(b, L, { live: true }).strike gave back. The moving parts then stand on
//   the desk whether anybody is playing or not, and are left as they were found. The mode needs nothing else but floor to stand on.
//   For Watch Five give the backdrop its rock: makeBackdrop(G, L, { view: 'bridge', rock: true }).
//
// WATCH FIVE     await S.mode('strike', { proving: true, partner: 'ambry', lesson: true })   ->  { win: true, score, drops }
//   Turn a key while somebody turns the other and counts, lift the glass, draw the stop, pull the lever. Then forty seconds in
//   which nobody has to do anything. It resolves a second too long after the note has gone. About a minute and a half in all.
//   partner  who counts (a name from src/story/cast.js), or null: then the other key is turned already
//            Have them stand at (1.16, 0, 0.3) in the desk's axes (x along it, y from the top of the steps, z toward the
//            operator), turned to the desk (yaw 0.95), and they put their own hand on the other key; anybody farther off than
//            that is put there at once. With nobody of that name in the level, a white glove on a black sleeve does it, from
//            shoulder: { x, y, z }, default (1.08, 1.4, 0.5)
//   count    the three things that are said, default ['One.', 'Two.', 'Three.']
//   lesson   two short hints, the first time
//   on       { step(name), count(n), again(drops), idle(n) }  names: key glass stop lever charge note over. For the author's lines:
//            idle comes when nobody has touched anything for a while
//
// WATCH EIGHT    const how = await S.mode('strike', { final: true, cards: save.data.tones.length })   ->  'strike' | 'mute' | 'turn'
//   The player walks about freely (player: true) with empty hands, and may take hold of anything: their key and then the lever
//   (strike); the pitch key, down into the yoke (mute); the little door, the cards one by one, and the lyre turned round (turn).
//   With fewer than six cards the door opens on empty slots. Nothing hurries. It resolves at the detent, with the hand still there.
//   jam      'key' (their pitch key, default) or 'pipe' (the B flat, thick end down)
//   text     { few: 'A slot for punched cards. It wants six. You have {n}.' } and the names of the handles, if you want others
//   on       { touch(name), leave(name), card(i), few(n) }
//   then     const show = strikeShow(G, L, how);  for (let t = 0; t < show.sec; t += dt) show.set(t / show.sec);  show.dispose();
//            Call it straight away and it takes the picture over from the hand on the lever without a cut. What it has done outside
//            stays done when it is finished; dispose() half way puts everything back.
//
// strikeShow(G, L, kind, o) -> { set(k), sec, dispose() }   kind: 'proving' 'strike' 'mute' 'turn'. See src/modes/strike/show.js.
import * as THREE from 'three';
import { Cursor, promise } from './common.js';
import { clamp, damp, smooth } from '../core/util.js';
import { placeDesk } from './strike/desk.js';
import { Hands, Lent } from './strike/hand.js';
import { makeHandles, tip } from './strike/handles.js';
import { Eyes } from './strike/look.js';
import { Room } from './strike/room.js';
import { outsideAsBefore, strikeShow } from './strike/show.js';

export { placeDesk, strikeShow };

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const FEW = 'A slot for punched cards. It wants six. You have {n}.';

/** What both visits to the desk have in common: a hand, something in it, and how far it has moved. */
class Work {
  constructor(G, L, o) {
    this.G = G;
    this.L = L;
    this.o = o;
    [this.done, this.ok] = promise();
    this.desk = L.strikeDesk || placeDesk(G, L, o.desk || L.desk, { tea: o.tea !== false });
    this.hands = new Hands(G, L);
    this.h = null; // what is in the player's hand
    this.t = 0;
    this.free = 0; // how long nothing has been touched
    this.over = false;
    this.play = (name, vol = 1, rate = 1, at) => {
      if (!at) return G.audio?.play?.(name, { vol, rate });
      at.getWorldPosition(_a);
      G.audio?.at?.(name, _a, { vol, rate, range: 14 });
    };
    // the long ones take a few seconds to make, and must be there when the lever is
    G.audio?.need?.(o.proving ? ['proving_note', 'glass_answer', 'rock_break'] : ['strike_note', 'fork_stop', 'lamps_fail', 'glass_answer', 'moon_break']);
    G.audio?.need?.(['pawl', 'strain', 'lever_over', 'lid_lift', 'lid_down', 'catch_old', 'jam_touch', 'jam_in', 'hammer_swing', 'pencil', 'pencil_roll']);
    this.all = makeHandles(this);
    this.room = new Room(G, L, this.desk);
  }
  /** Wait for something to be true, in the game's own time. */
  until(test) {
    return new Promise((ok) => (this.waiting = { test, ok }));
  }
  wait(sec) {
    const t = this.t + sec;
    return this.until(() => this.t >= t);
  }
  take(h, sec = 0.34) {
    if (this.h && this.h !== h) this.drop();
    this.h = h;
    this.free = 0;
    this.gripped = false;
    this.hands.take(h.main, h.grips[h.main], sec);
    if (this.eyes.name !== h.stand) this.eyes.stand(h.stand, 0.8);
    this.eyes.settle = true;
    if (!this._thumb()) this.G.hud.prompt(null);
    if (this.hinted) this.G.hud.hint?.(null);
    this.hinted = false;
    this.play('glove_close', 1);
  }
  /** On a touch screen the notice is the button; hiding it under a thumb would let go of it. */
  _thumb() {
    return this.G.input.device === 'touch' && this.G.input.down('use');
  }
  /** Take the hand away. keep: the thing has gone home and the hand may stay where it is. */
  drop(keep) {
    const { h } = this;
    if (!h) return;
    h.pull.drop();
    this.h = null;
    this.gripped = false;
    this.free = 0;
    if (keep) return;
    this.hands.leave('right', 0.45);
    this.hands.leave('left', 0.45);
    this.G.audio?.loop && this._creak(0);
  }
  /** How far the hand moved, as a share of the travel of what it holds. dx, dy: pixels. px, py: where the pointer is, if there is one. */
  _along(dx, dy, px, py) {
    const { h } = this;
    const { x } = h.pull;
    const small = Math.min(innerWidth, innerHeight);
    let d = 0;
    if (dx || dy) {
      const c = this._spot(tip(h, x, _a), (this._s1 ||= {}));
      if (h.spin) {
        const rx = px - c.x;
        const ry = py - c.y;
        const r = Math.hypot(rx, ry);
        d = r > 20 ? (dy * rx - dx * ry) / r / Math.max(r, 46) / Math.PI : (dx + dy) / small;
      } else {
        const e = this._spot(tip(h, Math.min(1, x + 0.35), _b), (this._s2 ||= {}));
        let tx = e.x - c.x;
        let ty = e.y - c.y;
        const l = Math.hypot(tx, ty);
        if (l < 12) [tx, ty] = [0, 1];
        else [tx, ty] = [tx / l, ty / l];
        d = (dx * tx + dy * ty) / Math.max(l / 0.35, small * 0.42);
      }
    }
    // the heavier it is, the further the hand has to go
    return d * (1 - 0.4 * clamp(h.pull.load(x) / 60));
  }
  _spot(p, out) {
    const cam = this.G.engine.camera;
    p.project(cam);
    out.x = (p.x * 0.5 + 0.5) * innerWidth;
    out.y = (0.5 - p.y * 0.5) * innerHeight;
    return out;
  }
  /** One frame of holding: d is what the hand asked for. */
  _work(dt, d) {
    const { h, hands } = this;
    if (h && !this.gripped && hands.there(h.main)) {
      this.gripped = true;
      h.pull.take();
      this.o.on?.touch?.(h.id);
    }
    if (h && this.gripped && !this.showing) {
      h.pull.lean(dt, d);
      if (h.second && h.pull.x > h.second && !hands.sides[h.main === 'right' ? 'left' : 'right'].grip) hands.take(h.main === 'right' ? 'left' : 'right', h.grips[h.main === 'right' ? 'left' : 'right'], 0.42);
      const s = h.pull.strain;
      for (const k in hands.sides) hands.sides[k].shiver = Math.max(0, s - 0.45) * (this.G.settings.reduce ? 0 : 1.6);
      this._creak(s);
    }
    for (const k in this.all) {
      const q = this.all[k];
      if (!q.pull || q.idle) continue;
      if (q.pull.held || q.pull.v || q.pull.x !== q.seen || q.pull.load(q.pull.x)) q.write(q.pull.step(dt));
      q.seen = q.pull.x;
    }
  }
  /** Metal under load, very quietly. */
  _creak(s) {
    const v = s > 0.5 ? (s - 0.5) * 0.24 : 0;
    if (v && !this.creak) this.creak = this.G.audio?.loop?.('strike strain', 'strain', this.desk.center, { vol: 0 });
    this.creak?.set({ vol: v, rate: 0.8 + 0.3 * s });
  }
  _frame(dt) {
    this.desk.apply();
    this.eyes?.update(dt);
    this.hands.update(dt);
    const w = this.waiting;
    if (w && w.test()) {
      this.waiting = null;
      w.ok();
    }
  }
  _aims() {
    for (const k in this.all) {
      const h = this.all[k];
      if (h.on) tip(h, h.pull.x, h.at);
    }
  }
  dispose() {
    this.over = true;
    this.waiting = null;
    this.creak?.stop(0.15);
    this.charge?.stop(0.3);
    this.room.dispose();
    if (!this.lent) this.hands.dispose();
    this.G.hud.prompt(null);
    this.G.hud.hint?.(null);
  }
}

// ---- Watch Five -------------------------------------------------------------------------------------------------------------
class Proving extends Work {
  constructor(G, L, o) {
    super(G, L, o);
    this.lock = false;
    this.player = false;
    this.hideHands = true;
    this.desk.put('shut');
    this.desk.tea?.reset();
    outsideAsBefore(L);
    this.eyes = new Eyes(G, this.desk);
    this.cursor = new Cursor(G);
    this.cursor._hop = this._hop.bind(this, this.cursor._hop.bind(this.cursor));
    for (const h of [this.all.key, this.all.glass, this.all.stop, this.all.lever]) this.cursor.targets.push(Object.assign(h, { off: true }));
    this.c = { n: 0, t: 0, pace: 1, drops: 0, lean: 0, give: o.partner === null }; // give: the other key has been turned, or is about to be
    this.score = 1;
    this.idles = 0;
    if (o.partner !== null) this._partner();
    else this.desk.s.keys[1] = this.desk.s.locks[1] = 1;
    this.run();
  }
  /** Whoever stands beside the desk puts their own hand on the other key; with nobody there, a white glove and a black sleeve do. */
  _partner() {
    const who = Lent.find(this.L, this.o.partner || 'ambry');
    if (who) {
      // within reach of the key, wherever the level left them; close enough is left alone
      const { desk } = this;
      desk.point(1.16, 0, 0.3, _a);
      desk.point(1.16 - Math.sin(0.95), 0, 0.3 - Math.cos(0.95), _b).sub(_a);
      if (Math.hypot(who.pos.x - _a.x, who.pos.z - _a.z) > 0.3) who.warp?.(_a, Math.atan2(-_b.x, -_b.z));
      this.other = new Lent(who.body, desk.keys[1].base);
      return;
    }
    const at = this.o.shoulder || { x: 1.08, y: 1.4, z: 0.5 };
    const p = this.desk.point(at.x, at.y, at.z);
    const h = (this.other = new Hands(this.G, this.L, { dress: true, shoulder: { left: p, right: p } }));
    const base = this.desk.keys[1].base;
    this.theirs = h.grip({
      on: base,
      at: [0, 0, 0.104],
      f: [-0.25, 0.45, -0.86],
      p: [1, 0.1, 0.0],
      pose: 'pinch',
      by: 'pinch',
      left: true,
      bend: (q) => q.premultiply(_q.setFromAxisAngle(_a.set(0, 0, 1).applyQuaternion(base.getWorldQuaternion(_q2)), (0.5 - this.desk.s.keys[1]) * 2)),
    });
  }
  // ---- what happens, in order ------------------------------------------------------------------------------------------------
  async run() {
    const { all, eyes, desk, G, o } = this;
    eyes.stand('keys', 1.4);
    await this.wait(0.5);
    this.other?.take('left', this.theirs, 0.9);
    await this.step(all.key, o.lesson && 'Hold {fire} on the key, and lean on it.');
    await this.wait(0.55);
    this.drop();
    this.other?.leave('left', 0.9);
    this.pop = 1;
    this.play('latch', 0.7, 1.25, desk.cover);
    await this.step(all.glass);
    await this.wait(0.25);
    this.drop();
    await this.step(all.stop);
    this.charge = G.audio?.loop?.('strike charge', 'strike_charge', null, { vol: 0, rate: 0.78 });
    o.on?.step?.('charge');
    await this.wait(0.3);
    this.drop();
    await this.step(all.lever, o.lesson && 'Hold {fire} and pull it toward you. It gets heavier.');
    await this.show();
    await this.leave();
    this.ok({ win: true, score: Math.max(0.4, 1 - 0.12 * this.c.drops), drops: this.c.drops });
  }
  /** Offer one thing, and wait until it has been done. */
  async step(h, hint) {
    this.now = h;
    h.start();
    h.on = true;
    h.off = false;
    this.free = 0;
    this.eyes.stand(h.stand, 1.1);
    this.hint = hint || null;
    this.o.on?.step?.(h.id);
    await this.until(() => h.pull.x > 0.965 && (h !== this.all.key || this.c.give));
    h.pull.set(1);
    h.write(1);
    h.idle = true;
    h.on = false;
    h.off = true;
    this.now = null;
    this.G.hud.prompt(null);
  }
  async show() {
    const { G, L, o } = this;
    this.charge?.stop(1.2);
    this.charge = null;
    this.room.dispose(); // the show has one of its own
    G.hud.letterbox?.(true, false);
    this.showing = strikeShow(G, L, 'proving', { eyes: this.eyes, hands: this.hands });
    this.at = 0;
    o.on?.step?.('note');
    await this.until(() => this.at >= 1);
    o.on?.step?.('over');
    this.showing.dispose();
    this.showing = null;
    this.shown = true;
  }
  /** Everything goes home by itself, and nobody says anything. */
  async leave() {
    this.G.hud.letterbox?.(false);
    this.home = 0.0001;
    this.hands.leave('left', 0.6);
    this.hands.leave('right', 0.7);
    this.h = null;
    this._creak(0);
    await this.eyes.back(1.5);
  }

  // ---- every frame ---------------------------------------------------------------------------------------------------------------
  update(dt) {
    if (this.over) return;
    const { G, cursor, eyes, desk, all, now } = this;
    const I = G.input;
    this.t += dt;
    cursor.update(dt);
    this._look(dt);
    if (cursor.hit?.pull && !this.home) this.take(cursor.hit);
    else if (cursor.pressed && now && (I.device === 'pad' || !I.down('fire'))) this.take(now);
    if (!cursor.down && this.h && this.h === now) this.drop();
    if (this.h || !now) this.free = 0;
    else this.free += dt;
    let d = 0;
    if (this.h && this.h === now) {
      d = this._along(cursor.dx, cursor.dy, cursor.x, cursor.y);
      if (I.device !== 'pad') d -= I.move.y * 0.5 * dt;
    }
    this._work(dt, d);
    if (now === all.key && this.other) this._count(dt);
    this._machine(dt);
    this._words();
    this._aims();
    this._frame(dt);
    if (this.other) this.other.roll = desk.s.keys[1];
    this.other?.update(dt);
    desk.glow(desk.s.locks, 0, all.key.idle ? 1 : 0, dt);
    desk.glow(desk.s.locks, 1, all.key.idle || !this.other ? 1 : 0, dt);
  }
  /** Drag anywhere there is nothing to hold, or use the right stick, to look round: at the window, or at whoever is beside you. */
  _look() {
    const { cursor, eyes, G } = this;
    const I = G.input;
    const rad = (G.engine.camera.fov * Math.PI) / 180 / innerHeight;
    if (cursor.pressed) this.looking = !cursor.hit && I.down('fire') && I.device !== 'pad';
    if (!cursor.down) this.looking = false;
    if (this.looking) eyes.turn(cursor.dx * rad * 1.25, cursor.dy * rad * 1.25);
    if (I.look.x || I.look.y) eyes.turn(-I.look.x, -I.look.y);
    if (I.device === 'mouse' && !cursor.steered) {
      const k = this.h ? 0.25 : 1;
      eyes.nudge.set((cursor.x / innerWidth - 0.5) * 0.2 * k, (0.5 - cursor.y / innerHeight) * 0.12 * k);
    }
    // left alone, the head comes back to what there is to do
    if (eyes.still > (this.showing ? 5 : 7)) eyes.settle = true;
  }
  /** The arrow keys go to the thing to do; with nowhere to go they turn the head. */
  _hop(hop, dx, dy) {
    const { x, y } = this.cursor;
    hop(dx, dy);
    if (this.cursor.x === x && this.cursor.y === y) this.eyes.turn(-dx * 0.16, -dy * 0.1);
  }
  /** One, two, three. Somebody else has the other key, and it has to be together. */
  _count(dt) {
    const { c, all, desk, o } = this;
    const p = all.key.pull;
    const lines = o.count || ['One.', 'Two.', 'Three.'];
    const kind = c.drops >= 3 || this.G.save?.data?.difficulty === 0;
    if (!c.give) {
      p.top = 0.47;
      const lean = (p.held && p.x > 0.45 && p.strain > 0.25) || (c.drops >= 5 && c.n > 0);
      if (lean) {
        c.t += dt * c.pace;
        if (c.n < 3 && c.t >= 0.22 + c.n * 0.98) {
          this.G.talk?.line?.(o.partner || 'ambry', lines[c.n], { quick: true });
          this.play('tick', 0.35, 0.6 + c.n * 0.05, desk.keys[1].base);
          c.n++; // not inside the call: with nobody listening it would never be counted
          o.on?.count?.(c.n);
        }
        if (c.t >= 0.22 + 2 * 0.98 + 0.5) {
          c.give = true;
          p.top = 1;
          p.catches[1].off = true;
          p.load = () => -26; // it was only ever waiting for the other one
          this.play('key_turn', 0.9, 0.92, all.key.base);
          this.play('key_turn', 0.8, 0.86, desk.keys[1].base);
          this.G.input.rumble?.(0.7, 0.5, 130);
        }
      } else if (c.n && !p.held && !c.off) {
        c.off = true; // once for each time it is let go, not once a frame
        c.drops++;
        c.pace *= 1.12;
        if (!kind) c.n = c.t = 0;
        o.on?.again?.(c.drops);
        this.play('click', 0.5, 0.5, desk.keys[1].base);
        if (!kind) c.wait = 1;
      }
      if (p.held) c.off = false;
    }
    const to = c.give ? p.x : c.n ? 0.47 : 0.2 * smooth(p.x * 2);
    c.lean = damp(c.lean, to, c.give ? 24 : 7, dt);
    desk.s.keys[1] = c.lean;
  }
  /** Everything on the desk that moves because something else did. */
  _machine(dt) {
    const { all, desk, room, charge } = this;
    const { s } = desk;
    if (all.key.idle && this.other) s.keys[1] = damp(s.keys[1], 1, 20, dt);
    if (this.pop && !all.glass.idle) {
      // the catch lets go and the glass rises a finger's width
      this.pop = Math.max(0.001, this.pop - dt * 3);
      const x = 0.045 * (1 - this.pop) * (1 + 0.6 * Math.sin((1 - this.pop) * Math.PI));
      if (s.cover < x) s.cover = x;
    }
    if (this.showing) {
      this.at = Math.min(1, this.at + dt / this.showing.sec);
      this.showing.set(this.at);
      return;
    }
    if (this.home) return this._home(dt);
    if (this.shown) return;
    const x = all.lever.pull.x;
    const up = all.stop.idle ? 1 : 0;
    this.up = damp(this.up || 0, up, 1.4, dt);
    charge?.set({ vol: 0.12 * this.up + 0.34 * x, rate: 0.78 + 0.5 * x });
    room.set({ dim: 0.22 * this.up + 0.4 * x, hum: 0.05 * this.up + 0.22 * x, bend: 0, close: 0.3 * x });
  }
  _home(dt) {
    const { s } = this.desk;
    const was = Math.floor(s.lever * 12);
    this.home += dt;
    const k = 1 - smooth(clamp((this.home - 0.15) / 1.1));
    s.lever = Math.min(s.lever, k);
    s.knob = Math.min(s.knob, 1 - smooth(clamp((this.home - 0.5) / 0.5)));
    s.cover = Math.min(s.cover, 1 - smooth(clamp((this.home - 0.45) / 1.0)));
    if (Math.floor(s.lever * 12) !== was) this.play('pawl', 0.4, 1, this.all.lever.base);
    if (s.cover === 0 && !this.shut) {
      this.shut = true;
      this.play('lid_down', 0.7, 1, this.desk.cover);
    }
  }
  _words() {
    const { G, now, cursor, o } = this;
    if (!now || this.h) {
      if (this._thumb() && now) return;
      if (this.told) G.hud.prompt(null);
      this.told = false;
      return;
    }
    if (this.eyes.t > 0.6) {
      G.hud.prompt(o.text?.[now.id] || now.text);
      this.told = true;
      if (this.hint) {
        G.hud.hint(this.hint, 8);
        this.hinted = true;
        this.hint = null;
      }
    }
    void cursor;
    if (this.free > 15 + this.idles * 4) {
      this.free = 0;
      o.on?.idle?.(this.idles);
      this.idles++;
    }
  }
  /** The test pilot: takes hold, drags a little, lets go once by mistake if it is having that sort of day. */
  auto(dt, bot) {
    const { now, cursor, eyes } = this;
    this.bt = (this.bt || 0) + dt;
    if (!now || eyes.t < 0.9) return void cursor.bot(this.desk.center, false);
    const slip = bot?.o?.slips && now === this.all.key && this.c.n === 2 && this.c.drops < bot.o.slips;
    if (slip || this.bt < 0.4) return void cursor.bot(now, false);
    if (this.h) this.G.input.press('fire', true, 'bot');
    else cursor.bot(now, this.free > 0.3);
  }
  dispose() {
    super.dispose();
    this.cursor.dispose();
    this.other?.dispose();
    if (this.showing) this.G.hud.letterbox?.(false);
    this.showing?.dispose();
    if (this.shown) return;
    this.L.strikeDesk?.put('shut');
    this.desk.tea?.reset();
  }
}
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();

// ---- Watch Eight ------------------------------------------------------------------------------------------------------------
class Final extends Work {
  constructor(G, L, o) {
    super(G, L, o);
    this.lock = true;
    this.player = true;
    this.hideHands = true;
    this.cards = clamp(o.cards ?? G.save?.data?.tones?.length ?? 0, 0, 6);
    const { all, desk } = this;
    desk.put('ready');
    outsideAsBefore(L);
    for (const h of [all.glass, all.stop]) {
      h.pull.set(1);
      h.idle = true;
    }
    all.arm(o.jam === 'pipe' ? 'pipe' : 'key');
    all.lever.pull.top = 0.035; // locked, until their own key is turned
    all.lyre.pull.top = 0.035;
    all.card.on = all.lyre.on = false;
    all.key.on = all.lever.on = all.jam.on = all.door.on = true;
    all.lever.pull.onCatch = this._through(all.lever.pull.onCatch, 'over', 'strike');
    all.jam.pull.onCatch = this._through(all.jam.pull.onCatch, 'in', 'mute');
    all.lyre.pull.onCatch = this._through(all.lyre.pull.onCatch, 'over', 'turn');
    all.card.pull.onCatch = () => this._taken();
    this.running = [0, 0, 0, 0, 0, 0];
    G.weapons?.holster?.(true);
    this.uses = ['key', 'lever', 'jam', 'door', 'card', 'lyre'].map((id) => this._use(all[id]));
    this._aims();
    L.uses.push(...this.uses);
    if (desk.last?.hands) desk.last.hands.dispose();
    desk.last = null;
  }
  _use(h) {
    const o = this.o;
    const few = () => this.cards < 6 && h.i >= this.cards;
    // the yoke itself, not the top of what would go into it: otherwise it hides the lever
    const pos = h.id === 'jam' ? h.base.getWorldPosition(new THREE.Vector3()) : h.at;
    return {
      h,
      pos,
      reach: 2.1,
      cone: 0.93,
      thru: true,
      when: () => h.on && !this.h && !this.over,
      locked: () => h.id === 'card' && few(),
      onLocked: () => o.on?.few?.(this.cards),
      label: () => (h.id === 'card' && few() ? (o.text?.few || FEW).replace('{n}', this.cards) : o.text?.[h.id] || h.text),
      fn: () => (this.want = h),
    };
  }
  /** The last detent. Past it there is nothing to take back. */
  _through(sound, id, how) {
    return (c) => {
      sound(c);
      if (c.id === id) this.commit(how);
    };
  }
  commit(how) {
    if (this.how) return;
    this.how = how;
    const { desk, G, eyes, hands } = this;
    const { camera } = G.engine;
    // whoever stages what comes next can have the hands and the head exactly as they are
    desk.last = { p: camera.position.clone(), q: camera.quaternion.clone(), f: eyes.now.f, hands };
    desk.carry({ strike: ['lever', 5], mute: ['jam', 9], turn: ['turn', 3.2] }[how]);
    this.lent = true;
    const P = G.player;
    desk.point(0, 0.02, 0.8, _a);
    P.spawn({ x: _a.x, y: _a.y, z: _a.z, yaw: desk.ry, pitch: 0 });
    this.ok(how);
  }
  _taken() {
    const { card, lyre } = this.all;
    const i = card.i;
    this.running[i] = 0.001;
    this.play('tone_card', 0.9, 1, card.base);
    this.G.music?.card?.(i, { now: true });
    this.G.input.rumble?.(0.15, 0.4, 60);
    this.o.on?.card?.(i);
    card.pull.drop();
    this.h = null;
    this.gripped = false;
    this.free = 0;
    this.hands.leave('right', 0.4);
    if (i === 5) {
      card.on = false;
      lyre.on = true;
      lyre.pull.top = 1;
      this.unlocked = this.t + 1.6;
      return;
    }
    card.i++;
    card.pull.set(0);
    for (const c of card.pull.catches) c.past = false;
    this.again = this.t + 0.7;
  }
  // ---- between walking about and taking hold -------------------------------------------------------------------------------------
  sit(h) {
    const { G } = this;
    if (!this.eyes) {
      this.eyes = new Eyes(G, this.desk);
      this.player = false;
      G.player.active = false;
      G.player.vel?.set?.(0, 0, 0);
    }
    this.away = 0;
    if (h.id === 'card') {
      this.desk.cards[h.i].visible = true;
      if (!h.grips.right) return;
    }
    if (h.id === 'jam') this.desk.jam.visible = true;
    this.take(h, h.id === 'jam' ? 0.6 : 0.34);
  }
  stand() {
    this.away = 0.0001;
    this.o.on?.leave?.(this.last?.id);
    this.hands.leave('right', 0.4);
    this.hands.leave('left', 0.4);
    this.eyes.back(0.65);
  }
  update(dt) {
    if (this.over) return;
    const { G, all, desk } = this;
    const I = G.input;
    this.t += dt;
    if (this.want) {
      this.last = this.want;
      this.want = null;
      this.sit(this.last);
    }
    let d = 0;
    const seen = !this.eyes && G.player.focus;
    if (seen?.h && I.hit('fire') && !seen.locked()) this.want = seen.h;
    if (this.eyes && !this.how) {
      const hold = I.down('use') || I.down('fire');
      const px = innerHeight / ((G.engine.camera.fov * Math.PI) / 180);
      if (this.h && !hold) this.drop();
      if (this.h) {
        d = this._along(I.look.x * px, I.look.y * px, innerWidth / 2, innerHeight / 2) - I.move.y * 0.5 * dt;
        this.away = 0;
      } else if (this.away) {
        if (this.eyes.t >= 1) this._up();
      } else this._idle(dt, hold);
      if (!this.h && this.eyes && (I.look.x || I.look.y)) this.eyes.turn(-I.look.x, -I.look.y);
    }
    if (this.over) return;
    this._work(dt, d);
    this._machine(dt);
    this._aims();
    if (this.eyes) this._words();
    this._frame(dt);
    desk.glow(desk.s.locks, 0, all.key.pull.x > 0.9 ? 1 : 0, dt);
    if (this.away && this.eyes?.t >= 1) this._up();
  }
  /** What the notice says while you are at the desk. */
  _words() {
    const { G, last } = this;
    if (G.input.device !== 'touch') return;
    const can = last?.on && !this.away && !(last === this.all.card && last.i >= this.cards);
    if (this.h ? this._thumb() : can) G.hud.prompt(this.o.text?.[last.id] || last.text);
    else if (!this.h) G.hud.prompt(null);
  }
  /** Standing at the desk with nothing in the hand: take something again, or step away. */
  _idle(dt, hold) {
    const I = this.G.input;
    const { card } = this.all;
    this.free += dt;
    if (this.last === card && card.on && card.i < this.cards && hold && this.t > (this.again || 0)) return this.sit(card);
    if (this.free > 0.15 && (I.hit('use') || I.hit('fire'))) {
      if (this.last.on && !(this.last === card && card.i >= this.cards)) return this.sit(this.last);
    }
    const walk = Math.hypot(I.move.x, I.move.y) > 0.35;
    if ((walk && this.free > 0.12) || this.free > (this.last === card && card.i < this.cards ? 3 : 1.7)) this.stand();
  }
  _up() {
    const { G } = this;
    this.eyes = null;
    this.away = 0;
    this.player = true;
    G.player.active = true;
  }
  _machine(dt) {
    const { all, desk } = this;
    const { s } = desk;
    if (all.key.on && all.key.pull.x > 0.965) {
      all.key.on = false;
      all.key.idle = true;
      s.keys[0] = 1;
      if (this.h === all.key) this.drop();
      all.lever.pull.top = 1;
      this.play('clamp_release', 0.35, 1.3, all.lever.base);
    }
    if (all.door.on && all.door.pull.x > 0.9) {
      all.door.on = false;
      all.card.on = true;
      if (this.h === all.door) this.drop();
      this.last = all.card;
      this.free = -0.8;
    }
    // clockwork takes each card the rest of the way and lights a lamp that has never been lit
    for (let i = 0; i < 6; i++) {
      if (!this.running[i]) continue;
      this.running[i] += dt;
      const t = this.running[i];
      s.cards[i] = Math.max(s.cards[i], 0.3 + 0.7 * smooth(clamp((t - 0.1) / 1.15)));
      desk.glow(s.lamps, i, t > 1 ? 1 : 0, dt, 9);
      if (t > 1 && !this[`lit${i}`]) {
        this[`lit${i}`] = true;
        this.play('switch', 0.5, 1.2 + i * 0.04, all.door.base);
      }
    }
    if (this.unlocked && this.t > this.unlocked) {
      this.unlocked = 0;
      this.play('clamp_release', 0.5, 0.9, all.lyre.base);
    }
    const c = all.card;
    if (this.h !== c && !this.running[c.i] && desk.cards[c.i].visible && !this.hands.sides.right.grip) desk.cards[c.i].visible = false;
    if (this.h !== all.jam && desk.jam.visible && all.jam.pull.x < 0.02 && !this.hands.sides.right.grip) desk.jam.visible = false;
    const x = Math.max(all.lever.pull.x, 0);
    this.room.set({ dim: 0.42 * x + 0.25 * all.lyre.pull.x, hum: 0.2 * x, bend: 0, close: 0.35 * Math.max(x, all.lyre.pull.x, all.jam.pull.x * 0.6) });
  }
  _frame(dt) {
    if (this.eyes || this.hands.mesh.visible) return super._frame(dt);
    this.desk.apply();
  }
  auto(dt, bot) {
    const { G, all } = this;
    const I = G.input;
    if (!this.plan) {
      const ways = ['strike', 'mute', 'turn'];
      const way = ways[bot?.o?.pick?.(ways.map((id) => ({ id, text: id })), 'desk') ?? 0] || 'strike';
      this.plan = { strike: ['key', 'lever'], mute: ['jam'], turn: this.cards < 6 ? ['door', 'card', 'key', 'lever'] : ['door', 'card', 'lyre'] }[way].map((id) => all[id]);
    }
    const isDone = (h) => (h === all.card ? h.i >= Math.min(this.cards, 6) || this.running[5] : h === all.door ? !h.on : h.pull.x > 0.96);
    const h = this.plan.find((q) => !isDone(q));
    if (!h || this.how) return;
    this.bt = (this.bt || 0) + dt;
    if (this.eyes) {
      if (this.h === h || (this.last === h && this.free > 0.2)) I.press('use', !(this.free > 0.2 && this.bt % 0.4 < 0.2), 'bot');
      return;
    }
    const to = this.desk.point(h === all.jam || h === all.lever || h === all.lyre ? 0 : h === all.key ? -0.3 : 0.05, 0.4, h === all.door || h === all.card ? 1.5 : 1.15, (this._to ||= new THREE.Vector3()));
    const far = Math.hypot(to.x - G.player.pos.x, to.z - G.player.pos.z);
    if (far > 0.35) bot.walkTo(to, dt);
    else {
      bot.aimAt(this.uses.find((u) => u.h === h).pos, dt, 7);
      if (G.player.focus?.h === h) I.press('use', this.bt % 0.5 < 0.35, 'bot');
    }
  }
  dispose() {
    super.dispose();
    const { uses } = this.L;
    for (const u of this.uses) {
      const i = uses.indexOf(u);
      if (i >= 0) uses.splice(i, 1);
    }
    if (!this.how) this.L.strikeDesk?.put('ready');
  }
}

export async function create(G, L, o = {}) {
  if (!L.strikeDesk && !(o.desk || L.desk)) throw new Error('strike: no desk. Call placeDesk(G, L, frames) in setup, or pass { desk: frames }');
  const m = o.final ? new Final(G, L, o) : new Proving(G, L, o);
  if (!o.auto) return m;
  const step = m.update.bind(m);
  m.update = (dt) => (m.auto(dt, null), step(dt));
  return m;
}

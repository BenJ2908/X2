// The score, played live. This file is the conductor: it owns the clock, decides when one piece gives way to the next,
// works out how hot a fight is, and keeps `beat` running whether or not anybody can hear it.
//
//   set(state)            cross over to another piece, on the bar or on the beat
//   sting(name), card(i)  something short over the top
//   beat                  { bpm, phase, n, bar, step }, and G.events 'beat-tick' n on every beat
//   ahead('beat' | 'bar') seconds until the next one, for things that need a run-up
//   heat / intensity      how hard the fight is going, 0..1. Set `intensity` to a number to take over, null to give it back
//   duck(amount, sec), noteOn(midi, stop, vel, cents), noteOff(midi, stop), allOff(), prepare(...names), name
//
// The pieces are in score.js and score/. Nothing here makes a sound until G.audio.ctx and G.audio.musicBus exist.
import { compile } from './score/notation.js';
import { Tones, needs } from './score/bank.js';
import { Voices } from './score/voices.js';
import { Deck } from './score/deck.js';
import { STOPS } from './score/tones.js';
import { STATES, STINGS, CARDS, LIKELY, crossing } from './score.js';
import { clamp, damp } from '../core/util.js';

const LEAD = 0.06; // seconds between deciding to play something and hearing it
const ENDINGS = { strike: 'end_strike', mute: 'end_mute', listen: 'end_listen', turn: 'end_listen' };
const zonesOf = (stop) => (STOPS[stop]?.zones || []).map((z) => `${stop}/${z}`);
/** How much each kind of enemy adds to the heat. Anything not listed counts as one. */
const WEIGHT = { tick: 0.45, muffler: 1.7, damper: 1.4, stopper: 1.2, officer: 1.5, timpanist: 1.9, metronome: 1.6, grand: 5, rest: 5 };

export class Music {
  constructor(G) {
    this.G = G;
    this.name = 'silence';
    this.beat = { bpm: 96, phase: 0, n: 0, bar: 0, step: 0 };
    this.heat = 0;
    this.t = 0; // music time: runs on the sound card when there is one, on the game's clock when there is not
    this.shift = 0; // music time minus the sound card's time
    this.live = false;
    this.held = false;
    this.ctx = null;
    this.tones = new Tones();
    this.voices = new Voices(this.tones);
    this.scores = new Map();
    this.decks = [];
    this.deck = null; // the one in charge of the beat
    this.next = null; // the one about to be
    this.shows = []; // notes that want to be seen when they sound
    this.dips = [];
    this.late = []; // long notes whose pipes are still being made
    this.keys = new Map(); // held keys of the practice organ
    this.rooms = new Map();
    this.gain = 1;
    this.stir = 0;
    this.pin = null;
    this.phase = 0; // which movement of the big fight, 1 to 3
    this.winded = false; // the Grand has run out of breath, and so has the organ
    this.waiting = null; // a phrase of the answer that is waiting for somebody to finish talking
    this.todo = ['title', 'calm', 'dead', 'fight', 'tense', 'work', 'hub'];
    this.wait = 0;
    this.visits = {};
    this._watch();
    this._begin('silence', 0);
  }
  _watch() {
    const ev = this.G.events;
    ev.on('state', (s) => {
      this._hold(s.now === 'pause' ? 'pause' : null);
      if (s.now === 'loading' || s.now === 'title') this.allOff();
    });
    ev.on('hit', (h) => this._stoke(h.kill ? 0.14 : 0.045));
    ev.on('down', () => this._stoke(0.05));
    ev.on('boss', (b) => this._boss(b));
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', () => this._hold(document.hidden ? 'hidden' : this.G.state === 'pause' ? 'pause' : null));
  }

  // ---- what to play --------------------------------------------------------------------------------------------------
  _resolve(name) {
    if (name === 'end') {
      // Never guess an ending: one of them holds the answer, and nobody may hear that before its time.
      name = ENDINGS[this.G.save?.data?.ending];
      if (!name) console.warn("music 'end' means the end of the story, and no ending has been reached. Playing calm");
      name ??= 'calm';
    }
    if (name === 'end_turn') name = 'end_listen'; // the script calls that ending 'turn'
    if (STATES[name]) return name;
    if (name) console.warn(`No music called "${name}"`);
    return 'calm';
  }
  _score(name, piece = STATES[name]) {
    let s = this.scores.get(name);
    if (!s) {
      s = compile(piece, name);
      for (const e of s.errors) console.warn(`Score: ${e}`);
      s.needs = needs(s);
      this.scores.set(name, s);
    }
    return s;
  }
  /** Make sure these can start without a wait: states, 'sting/goal', or a whole stop of the organ, 'stop/flute'. */
  prepare(...names) {
    for (const n of names) {
      if (n.startsWith('stop/')) this.tones.want(zonesOf(n.slice(5)));
      const piece = n.startsWith('sting/') ? STINGS[n.slice(6)] : STATES[n];
      if (piece) this.tones.want(this._score(n, piece).needs);
    }
  }

  /** Change the music. o: { now: true } does not wait for the bar; { bar: 25 } starts it there. */
  set(name, o = {}) {
    name = this._resolve(name);
    if (name === this.name) return;
    this.name = name;
    this.phase = 0;
    this.winded = false;
    this.waiting = null;
    if (name === 'strike' && this.G.level?.id === 'w8') this.todo.unshift('end_listen', 'end_mute', 'end_strike');
    if (this.next) this._forgetNext();
    if (this.deck?.name === name && o.bar === undefined) return this.deck.carryOn();
    const score = this._score(name);
    this.tones.want(score.needs, true);
    const how = crossing(this.deck?.piece.kind, score.piece.kind);
    const when = o.now ? this.t + LEAD : this._boundary(how);
    this._bridge(how, when);
    this.deck?.stop(when, how.out);
    this._begin(name, when + (how.gap || 0), how.fade, o.bar);
  }
  /** The musical moment to change on: the next bar or beat, unless that is too long to wait. */
  _boundary({ on, wait }) {
    const soon = this.t + LEAD;
    if (!this.deck || on === 'now' || this.deck.piece.kind === 'none') return soon;
    const early = soon + (on === 'beat' ? 0.12 : 0.05);
    const bar = on === 'bar' ? this.deck.boundary(early, true) : Infinity;
    if (bar - this.t <= wait) return bar;
    const beat = this.deck.boundary(early, false);
    return beat - this.t <= Math.max(wait, 0.9) ? beat : soon;
  }
  _begin(name, at, fade = 0, bar = null) {
    const score = this._score(name);
    const n = (this.visits[name] = (this.visits[name] ?? -1) + 1);
    const doors = score.piece.entries || [0]; // come in somewhere else each time
    const d = new Deck(this, score, { at, fade, bar: bar ?? doors[n % doors.length] });
    this.decks.push(d);
    this.tones.keep = new Set([...(this.deck?.score.needs || []), ...score.needs]);
    if (this.live) d.plug();
    if (!this.deck) this.deck = d;
    else this.next = d;
  }
  _forgetNext() {
    this.decks.splice(this.decks.indexOf(this.next), 1);
    this.next.dispose();
    this.next = null;
  }
  /** What fills the moment between two pieces: a ratchet wound up into the first beat, or wind running out. */
  _bridge(how, at) {
    if (!this.live) return;
    const t = this.when(at);
    const now = this.ctx.currentTime;
    const { voices } = this;
    for (const [stop, v, len] of how.fill || []) {
      const offset = Math.max(0, len - (t - now));
      voices.play({ stop, t: Math.max(now, t - len), offset, v, d: len, out: this.top });
    }
    for (const [stop, v, m = 60] of how.hit || []) voices.play({ stop, m, t, v, d: 3, r: 1.4, out: this.topWet });
    if (how.sag) {
      for (const v of voices.list) {
        if (v.owner !== this.deck || v.drum || v.t0 > t) continue;
        v.src.playbackRate.setTargetAtTime(v.src.playbackRate.value * 0.62, t, 0.55);
      }
    }
  }

  // ---- over the top ------------------------------------------------------------------------------------------------------
  /** A short phrase over whatever is playing: goal secret promote reveal down win card. */
  sting(name) {
    const piece = STINGS[name];
    if (!piece) return void console.warn(`No sting called "${name}"`);
    this._over(`sting/${name}`, piece);
  }
  /**
   * One phrase of the answer, 0..7, thin and distant. A card is a voice first: if somebody starts to speak the phrase waits
   * until they have finished. o: { now: true } plays it at once.
   */
  card(i, o = {}) {
    const k = typeof i === 'string' ? +i.replace(/\D/g, '') - 1 : i;
    const piece = CARDS[k];
    if (!piece) return;
    this.tones.want(this._score(`card/${k}`, piece).needs, true);
    this.waiting = { k, piece, quiet: o.now ? 9 : 0, until: this.t + 90 };
  }
  _card(dt) {
    const w = this.waiting;
    w.quiet = this.G.talk?.now ? 0 : w.quiet + dt;
    if (w.quiet < 1.7 && this.t < w.until) return;
    this.waiting = null;
    this._over(`card/${w.k}`, w.piece);
  }
  _over(key, piece) {
    const score = this._score(key, piece);
    this.tones.want(score.needs, true);
    const beat = this.deck ? this.deck.boundary(this.t + 0.03, false) : Infinity;
    const at = beat - this.t < 0.3 ? beat : this.t + LEAD;
    const d = new Deck(this, score, { at, overlay: true, up: piece.fixed ? 0 : this.deck?.piece.up || 0 });
    this.decks.push(d);
    if (this.live) d.plug();
    this.duck(piece.dip ?? 0.4, score.to + (piece.linger ?? 0));
  }
  /** Lower the music by `amount` (0..1) for `sec` seconds. The deepest one wins. */
  duck(amount = 0.5, sec = 1) {
    this.dips.push({ k: 1 - clamp(amount), until: this.t + sec });
  }

  // ---- the keyboard -----------------------------------------------------------------------------------------------------------
  /** Press a key of a real organ. Stops: flute open principal octave super mixture reed bombarde plenum tutti pedal vox celeste… */
  noteOn(midi, stop = 'principal', vel = 0.8, cents = 0) {
    if (!this.live || this.held || !STOPS[stop]) return false;
    const key = `${stop}/${midi}`;
    if (!this.keys.has(key)) this.keys.set(key, { midi, stop, vel, cents, voice: null });
    this._press(this.keys.get(key));
    this.duck(0.8, 2.5); // whoever else was playing gives way
    return true;
  }
  /** A pipe that has not been made yet speaks as soon as it has, if the key is still down. */
  _press(k) {
    if (!k.voice)
      k.voice = this.voices.play({
        stop: k.stop,
        m: k.midi,
        t: this.ctx.currentTime,
        d: 40,
        v: k.vel * 0.5,
        r: 0.16,
        cents: k.cents,
        out: this.topWet,
      });
  }
  noteOff(midi, stop = 'principal') {
    const key = `${stop}/${midi}`;
    const v = this.keys.get(key)?.voice;
    if (v && this.ctx) this.voices.release(v, this.ctx.currentTime);
    this.keys.delete(key);
  }
  allOff() {
    for (const k of [...this.keys.keys()]) this.noteOff(+k.split('/')[1], k.split('/')[0]);
  }

  // ---- heat --------------------------------------------------------------------------------------------------------------------------
  get intensity() {
    return this.heat;
  }
  set intensity(v) {
    this.pin = v === null || v === undefined ? null : clamp(v);
  }
  _stoke(v) {
    this.stir = Math.min(1, this.stir + v);
  }
  /** The Grand is its own orchestra. When it stops to breathe so does the organ, and only its feet go on. */
  _boss({ name, what, phase }) {
    if (phase) this.phase = phase;
    if (name !== 'grand') return;
    if (['shut', 'rise', 'last'].includes(what)) this.winded = false;
    if (!['inhale', 'kneel', 'down'].includes(what) || this.winded) return;
    this.winded = true;
    if (!this.live) return;
    const now = this.ctx.currentTime;
    for (const v of this.voices.list) if (v.lung) v.t0 > now ? this.voices.cancel(v, now) : this.voices.release(v, now, 0.5);
  }
  /** Who is up, how near, and how much has just happened. */
  _feel(dt) {
    if (this.pin !== null) {
      this.heat = damp(this.heat, this.pin, 6, dt);
      return;
    }
    const { G } = this;
    const P = G.player;
    if (P && G.state === 'play') {
      const body = (P.hp || 0) + (P.shield || 0);
      if (body < (this._body ?? body) - 0.5) this._stoke(0.1);
      this._body = body;
      const shots = G.save?.data?.stats?.shots || 0;
      if (shots > (this._shots ?? shots)) this._stoke(0.012);
      this._shots = shots;
    }
    this.stir *= Math.exp(-dt / 4.5);
    this._look = (this._look || 0) - dt;
    if (this._look <= 0) {
      this._look = 0.25;
      this._threat = this._count();
    }
    const want = this.deck.piece.phases?.[this.phase - 1] ?? clamp(this._threat * 0.74 + this.stir * 0.55);
    this.heat = want > this.heat ? Math.min(want, this.heat + dt * 1.4) : Math.max(want, this.heat - dt * 0.2);
  }
  _count() {
    const { G } = this;
    if (G.state !== 'play' || !G.level?.actors || !G.combat) return 0;
    let s = 0;
    for (const a of G.level.actors) {
      if (a.down || a.dead || a.ghost || a.asleep || !G.combat.hostile('player', a.team)) continue;
      const d = a.distTo?.(G.player.pos) ?? 20;
      s += (WEIGHT[a.kind] || 1) * (d < 14 ? 1 : d < 34 ? 0.75 : 0.4);
    }
    return 1 - Math.exp(-s / 3);
  }

  // ---- the sound card -------------------------------------------------------------------------------------------------------------------
  /** Music time to the sound card's time. */
  when(t) {
    return t - this.shift;
  }
  _open(ctx, bus) {
    this.ctx = this.voices.ctx = ctx;
    const g = (to, v = 1) => {
      const n = ctx.createGain();
      n.gain.value = v;
      n.connect(to);
      return n;
    };
    this.master = g(bus, 0); // pause, tab away
    this.mix = g(this.master); // the pieces; ducked by stings, cards and talk
    this.ducked = [this.mix.gain];
    this.top = g(this.master); // stings, cards, the practice organ
    this.topWet = g(this.top, 0.8);
    this.topWet.connect(this.room('hall', true));
    this.gain = -1;
  }
  /** Way into a reverb, ducked with the pieces or (`top`) not. The echo itself arrives when the worker has made it. */
  room(name, top = false) {
    const { ctx } = this;
    let r = this.rooms.get(name);
    if (!r) {
      const c = ctx.createConvolver();
      c.connect(this.master);
      r = { piece: ctx.createGain(), top: ctx.createGain() };
      r.piece.connect(c);
      r.top.connect(c);
      this.ducked.push(r.piece.gain);
      this.rooms.set(name, r);
      this.tones.room(ctx, name, (b) => (c.buffer = b));
    }
    return top ? r.top : r.piece;
  }
  /** Decide which clock to run on and move music time along. Returns true while the music is moving. */
  _link(dt) {
    const A = this.G.audio;
    const ctx = A?.ctx;
    const live = !!(ctx && A.musicBus && A.live && !this.G.manual);
    if (live && !this.ctx) this._open(ctx, A.musicBus);
    if (live !== this.live) {
      this.live = live;
      if (live) this._wake();
      else this._sleep();
    }
    if (this.held) return false;
    if (live) this.t = Math.max(this.t, ctx.currentTime + this.shift);
    else this.t += dt;
    return true;
  }
  /** Sound is back: line the clocks up and take up the tune where it stands. */
  _wake() {
    this.shift = this.t - this.ctx.currentTime - LEAD;
    this.gain = -1;
    if (!this.heard) this._first();
    for (const d of this.decks) {
      d.plug();
      d.aim(this.t);
      d.chase(this.t);
    }
  }
  /** Nobody has heard a note yet, so there is no reason to join in halfway. */
  _first() {
    this.heard = true;
    const d = this.next || this.deck;
    if (this.next || !d || d.piece.kind !== 'calm' || this.t - d.start < 1) return;
    d.start = this.t;
    d.local0 = 0;
    d.fade = 1.2;
    d.seek(this.t);
  }
  _sleep() {
    this.voices.clear();
    this.keys.clear();
    for (const d of this.decks) d.unplug();
  }
  /** Pause and tab-away: fade down at once, keep the exact place, come back to it. */
  _hold(why) {
    if (!!why === !!this.held) return void (this.held = why || false);
    this.held = why || false;
    if (!this.live) return;
    const now = this.ctx.currentTime;
    if (why) {
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0, now, 0.12);
      this.heldAt = now;
      return;
    }
    this.voices.clear();
    this.keys.clear();
    for (const d of this.decks) d.unplug();
    this._wake();
  }

  /** Seconds until the next beat, or the next 'bar'. Start a swing this long before and it lands with the music. */
  ahead(what = 'beat') {
    return Math.max(0, this.deck.boundary(this.t + 0.01, what === 'bar') - this.t);
  }

  // ---- every frame ---------------------------------------------------------------------------------------------------------------------------
  update(dt) {
    const moving = this._link(dt);
    if (!moving) return this._rest();
    this._feel(dt);
    const look = this._lookAhead(dt);
    for (const d of this.decks) if (d.start < this.t + look) d.write(this.t + look);
    this._ticks(dt);
    this._show();
    this._tidy();
    if (this.waiting) this._card(dt);
    if (this.live) {
      for (const k of this.keys.values()) this._press(k);
      if (this.late.length) this._catchUp();
      this.voices.sweep(this.ctx.currentTime);
      this._levels();
    }
    this._chores(dt);
  }
  /** While held: once it has faded, stop every note so that a paused game costs nothing. */
  _rest() {
    if (this.live && this.heldAt && this.ctx.currentTime > this.heldAt + 0.7) {
      this.voices.clear();
      this.heldAt = 0;
    }
  }
  /** Write further ahead when frames are slow, and a long way ahead while a level loads and may stall the page. */
  _lookAhead(dt) {
    this._dt = Math.max(dt, (this._dt || 0) * 0.98);
    const fight = this.deck?.piece.kind === 'fight';
    const base = this.G.state === 'loading' ? 2.6 : fight ? 0.18 : 0.4;
    return base + Math.min(fight ? 0.5 : 1.2, this._dt * 2.5);
  }
  _ticks(dt) {
    const { beat } = this;
    const now = this.t + Math.min(dt, 0.05) / 2; // half a frame early is as good as half a frame late, on average exact
    for (let guard = 0; guard < 64; guard++) {
      if (this.next && this.next.start <= now) {
        this.deck = this.next;
        this.next = null;
      }
      const tk = this.deck.nextTick() || this._coast();
      if (tk.t > now || (this.next && tk.t > this.next.start - 0.02)) break;
      this._last = { t: tk.t, len: tk.len };
      this.deck.ti++;
      beat.n++;
      beat.bpm = 60 / tk.len;
      beat.bar = tk.bar ?? beat.bar;
      beat.step = tk.step ?? 0;
      if (now - tk.t < 0.5) this.G.events.emit('beat-tick', beat.n);
    }
    if (this._last) beat.phase = clamp((now - this._last.t) / this._last.len, 0, 0.9999);
    this.deck.cues(now, (c) => this.G.events.emit('music-cue', { name: c.what, bar: c.bar, ...c.extra }));
  }
  /** A piece that has finished leaves its last beat going round. */
  _coast() {
    const l = this._last || { t: this.t, len: 0.625 };
    return { t: l.t + l.len, len: l.len };
  }
  _show() {
    if (!this.shows.length) return;
    let k = 0;
    for (const s of this.shows) {
      if (s.t > this.t) this.shows[k++] = s;
      else if (s.t > this.t - 0.3 && s.t < s.deck.until) this.G.events.emit('music-note', s);
    }
    this.shows.length = k;
  }
  _catchUp() {
    const list = this.late;
    this.late = [];
    for (const n of list) {
      const t = Math.max(n.t, this.t + 0.02);
      const left = Math.min(n.t + n.d, n.deck.until) - t;
      if (left > 0.4 && n.deck.strips) n.deck._play(n.stop, n.e, t, left, n.v, 0.2);
    }
  }
  _tidy() {
    let k = 0;
    for (const d of this.decks) {
      if (d.overlay && d.over && d.quiet === Infinity) d.quiet = this.t + (d.piece.tail ?? 3);
      if (d.quiet < this.t && d !== this.deck) d.dispose();
      else this.decks[k++] = d;
    }
    this.decks.length = k;
  }
  _levels() {
    const now = this.ctx.currentTime;
    if (this.gain === -1) {
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(1, now, 0.09);
      this.gain = 1;
      for (const g of this.ducked) g.setValueAtTime(1, now);
    }
    let k = 1; // the desk (audio/mixer.js) already makes room for voices and explosions
    let n = 0;
    for (const d of this.dips) {
      if (d.until <= this.t) continue;
      this.dips[n++] = d;
      k = Math.min(k, d.k);
    }
    this.dips.length = n;
    if (Math.abs(k - this.gain) < 0.004) return;
    for (const g of this.ducked) {
      g.cancelScheduledValues(now);
      g.setTargetAtTime(k, now, k < this.gain ? 0.08 : 0.45);
    }
    this.gain = k;
  }
  /** In quiet moments: read the next piece on the list and order its instruments. */
  _chores(dt) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.2;
    const id = this.G.next?.id ?? this.G.level?.id;
    if (id !== this._id) {
      this._id = id;
      this.todo.unshift(...(LIKELY[id] || []));
      this.todo.push(...Object.keys(STINGS).map((s) => `sting/${s}`));
    }
    const n = this.todo.shift();
    if (n) this.prepare(n);
  }
}

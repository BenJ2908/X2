// One piece of music being played: where it has got to, what it has still to write, and its own small mixing desk.
// Times called `t` are music time (seconds on the Music clock). M.when(t) turns them into the sound card's time.
import { STOPS } from './tones.js';

/** Heat each layer of a fight waits for before it joins in. */
export const LAYERS = [0, 0.34, 0.68];
const CLING = 0.1; // and how far it must fall below that before it leaves again

const after = (list, x, f) => {
  let i = 0;
  while (i < list.length && f(list[i]) < x - 1e-4) i++;
  return i;
};

export class Deck {
  /** score: a compiled piece. o: { at (music time it starts), bar (where in the piece), fade, overlay, up (semitones), level } */
  constructor(M, score, o = {}) {
    this.M = M;
    this.score = score;
    this.piece = score.piece;
    this.name = score.name;
    this.start = o.at;
    this.local0 = score.bar[o.bar || 0] ?? 0;
    this.up = o.up || 0;
    this.fade = o.fade || 0;
    this.level = o.level ?? 1;
    this.overlay = !!o.overlay;
    this.span = score.to - score.from;
    this.until = Infinity; // stops writing here
    this.quiet = Infinity; // and is thrown away here
    this.strips = null;
    this.seats = score.piece.tracks.map((tr) => ({ tr, gate: -1, on: false, here: !tr.who || !!tr.who(M.G) }));
    this.seek(o.at);
  }

  // ---- finding the place ----------------------------------------------------------------------------------------------
  /** Music time of the piece's first bar in a given pass. */
  base(pass) {
    return this.start - this.local0 + pass * this.span;
  }
  /** Which pass, and how many seconds into the piece, at music time t. */
  place(t) {
    const x = Math.max(0, t - this.start) + this.local0;
    if (this.score.once || x < this.score.to - 1e-6) return { pass: 0, x };
    const pass = Math.floor((x - this.score.to + 1e-6) / this.span) + 1;
    return { pass, x: x - pass * this.span };
  }
  /** Set every pointer to music time t. */
  seek(t) {
    const { pass, x } = this.place(t);
    this.tickPass = this.cuePass = pass;
    this.ti = after(this.score.tick, x, (q) => q);
    this.ci = after(this.score.cues, x, (c) => c.t);
    this.aim(t);
  }
  /** Only the notes: write again from here. */
  aim(t) {
    const { pass, x } = this.place(t);
    this.pass = pass;
    this.i = after(this.score.ev, x, (e) => e.t);
  }
  get over() {
    return this.score.once && this.M.t > this.base(0) + this.score.to + 0.02;
  }

  // ---- the beat --------------------------------------------------------------------------------------------------------------
  /** Next beat not yet passed: { t, len, first (of its bar), bar } or null at the end of a piece that does not repeat. */
  nextTick(o = this._tk || (this._tk = {})) {
    const { score } = this;
    const last = score.endBar * score.perBar;
    if (this.ti >= last) {
      if (score.once) return null;
      this.tickPass++;
      this.ti = 0;
      while (score.tick[this.ti] < score.from - 1e-6) this.ti++;
    }
    return this._tick(this.ti, this.tickPass, o);
  }
  _tick(i, pass, o) {
    const { score } = this;
    const next = i + 1 < score.tick.length ? score.tick[i + 1] : score.bar[score.bar.length - 1];
    o.t = this.base(pass) + score.tick[i];
    o.len = next - score.tick[i];
    o.first = i % score.perBar === 0;
    o.bar = Math.floor(i / score.perBar);
    o.step = i % score.perBar;
    return o;
  }
  /** First beat (or first beat of a bar) at or after t. Does not move the pointer. */
  boundary(t, bar) {
    const { score } = this;
    const last = score.endBar * score.perBar;
    const at = this.place(t);
    let { pass } = at;
    let i = 0;
    while (i < last && score.tick[i] < at.x - 1e-4) i++;
    const o = {};
    for (let guard = 0; guard < 400; guard++, i++) {
      if (i >= last) {
        if (score.once) return t;
        pass++;
        i = 0;
        while (score.tick[i] < score.from - 1e-6) i++;
      }
      this._tick(i, pass, o);
      if (o.t >= t - 1e-4 && (!bar || o.first)) return o.t;
    }
    return t;
  }

  // ---- the desk --------------------------------------------------------------------------------------------------------------------
  /** Build this deck's channels on a live context. */
  plug() {
    const { M, piece } = this;
    const { ctx } = M;
    if (this.strips) return;
    const out = ctx.createGain();
    const wet = ctx.createGain();
    const now = ctx.currentTime;
    const t0 = Math.max(now, M.when(this.start));
    const lv = this.level * (piece.level ?? 1);
    for (const g of [out.gain, wet.gain]) {
      if (this.fade > 0.01 && M.t < this.start + this.fade) {
        g.setValueAtTime(0, t0);
        g.linearRampToValueAtTime(lv, t0 + this.fade);
      } else g.setValueAtTime(lv, now);
    }
    out.connect(this.overlay ? M.top : M.mix);
    wet.connect(M.room(piece.room || 'hall', this.overlay));
    this.out = out;
    this.wet = wet;
    this.nodes = [out, wet];
    this.strips = piece.tracks.map((tr) => this._strip(ctx, tr));
  }
  _strip(ctx, tr) {
    const add = (n) => (this.nodes.push(n), n);
    const head = add(ctx.createGain());
    head.gain.value = tr.v ?? 0.5;
    let end = head;
    for (const type of ['lp', 'hp']) {
      if (!tr[type]) continue;
      const f = add(ctx.createBiquadFilter());
      f.type = type === 'lp' ? 'lowpass' : 'highpass';
      f.frequency.value = tr[type];
      f.Q.value = 0.5;
      end = end.connect(f);
    }
    if (tr.pan && ctx.createStereoPanner) {
      const p = add(ctx.createStereoPanner());
      p.pan.value = tr.pan;
      end = end.connect(p);
    }
    if ((tr.dry ?? 1) > 0) {
      const dry = add(ctx.createGain());
      dry.gain.value = tr.dry ?? 1;
      end.connect(dry).connect(this.out);
    }
    const send = add(ctx.createGain());
    send.gain.value = tr.wet ?? this.piece.wet ?? 0.25;
    end.connect(send).connect(this.wet);
    return head;
  }
  /** The sound went away (or came back): forget the desk, keep the place. */
  unplug() {
    if (!this.strips) return;
    for (const n of this.nodes) n.disconnect();
    this.strips = this.nodes = null;
  }

  /** Named places in the piece (a boss reads these to know what is coming). Calls fn(cue, t) for those up to music time t. */
  cues(t, fn) {
    const { cues } = this.score;
    while (cues.length) {
      if (this.ci >= cues.length || cues[this.ci].t >= this.score.to - 1e-6) {
        if (this.score.once) return;
        this.cuePass++;
        this.ci = after(cues, this.score.from, (c) => c.t);
        if (this.ci >= cues.length) return;
      }
      const at = this.base(this.cuePass) + cues[this.ci].t;
      if (at > t) return;
      fn(cues[this.ci++], at);
    }
  }

  // ---- writing ahead -------------------------------------------------------------------------------------------------------------------
  /** Is this track playing at event e? Layers join and leave on a gate (two beats), never in the middle of a run. */
  _in(seat, e, pass) {
    const { tr } = seat;
    if (!seat.here) return false;
    if (tr.lung && this.M.winded) return false;
    if (tr.pass && tr.pass[pass % tr.pass.length] !== 'x') return false;
    const need = tr.heat ?? LAYERS[tr.layer || 0];
    if (!need) return true;
    const gate = Math.floor(e.b / (tr.gate || 2)) + pass * 1e5;
    if (gate !== seat.gate) {
      seat.gate = gate;
      seat.on = this.M.heat >= need - (seat.on ? CLING : 0);
    }
    return seat.on;
  }
  /** Hand every event before music time `to` to the voices. */
  write(to) {
    const { M, score } = this;
    const { ev } = score;
    to = Math.min(to, this.until - 1e-4);
    for (;;) {
      if (this.i >= ev.length || ev[this.i].t >= score.to - 1e-6) {
        if (score.once) return;
        if (this.base(this.pass) + score.to > to) return;
        this.pass++;
        this.i = 0;
        while (this.i < ev.length && ev[this.i].t < score.from - 1e-6) this.i++;
        if (this.i >= ev.length || this.span <= 0) return;
        continue;
      }
      const e = ev[this.i];
      const t = this.base(this.pass) + e.t;
      if (t > to) return;
      this.i++;
      const seat = this.seats[e.k];
      if (!this._in(seat, e, this.pass)) continue;
      if (t < M.t - 0.12) this._missed(e, t);
      else this.sound(e, t, e.d);
    }
  }
  /**
   * The page was asleep when this note was due (building a level can take seconds). Do not pour out everything that was
   * missed, but a pipe that ought to be speaking by now joins in softly. Without this there is silence until the next chord.
   */
  _missed(e, t) {
    const { M } = this;
    const left = Math.min(t + e.d, this.until) - M.t;
    if (left > 0.4 && [].concat(this.seats[e.k].tr.i).every((stop) => STOPS[stop].loop)) this.sound(e, M.t + 0.02, left, 0.15);
  }
  sound(e, t, d, a) {
    const { M } = this;
    const { tr } = this.seats[e.k];
    const m = e.m + this.up;
    if (tr.show) M.shows.push({ deck: this, t, midi: m, vel: e.v, dur: d, stop: Array.isArray(tr.i) ? tr.i[0] : tr.i, part: tr.id || tr.i });
    if (!this.strips) return;
    const v = e.v * (tr.heat || tr.layer ? 0.86 + 0.14 * M.heat : 1);
    const stops = Array.isArray(tr.i) ? tr.i : [tr.i];
    for (const stop of stops) this._play(stop, e, t, d, v, a ?? tr.a);
  }
  /** One pipe. If it is still being made and the note is a long one, come in late rather than not at all. */
  _play(stop, e, t, d, v, a) {
    const { M } = this;
    const { tr } = this.seats[e.k];
    const m = e.m + this.up;
    const got = M.voices.play({ stop, m, t: M.when(t), d, v, out: this.strips[e.k], a, r: tr.r, cents: tr.cents, owner: this, lung: tr.lung });
    if (got === undefined && d > 0.7) M.late.push({ deck: this, stop, e, t, d, v });
  }
  /** Coming back in the middle of a bar: pick up the notes that should be sounding. */
  chase(t) {
    const { pass, x } = this.place(t);
    for (const e of this.score.ev) {
      if (e.t >= x) break;
      const left = e.t + e.d - x;
      if (left > 0.25 && this._in(this.seats[e.k], e, pass)) this.sound(e, t, left, 0.12);
    }
  }
  /** Stop at music time t; what is sounding dies away over r seconds. */
  stop(t, r = 0.5) {
    const { M } = this;
    this.until = t;
    this.quiet = t + r * 1.6 + 0.2;
    if (!this.strips) return;
    const at = M.when(t);
    for (const v of M.voices.list) if (v.owner === this) v.t0 >= at - 1e-3 ? M.voices.cancel(v, at) : M.voices.release(v, at, Math.max(r, v.r));
  }
  /** Changed our mind before it stopped. */
  carryOn() {
    this.aim(Math.max(this.M.t, this.until));
    this.until = this.quiet = Infinity;
  }
  dispose() {
    for (const v of this.M.voices.list) if (v.owner === this) this.M.voices.cancel(v);
    this.unplug();
  }
}

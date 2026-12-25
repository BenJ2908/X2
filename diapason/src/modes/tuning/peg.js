// The key on the peg: how it answers the hands, and what the string makes of it. Numbers only, no picture and no sound.
//
// One notch is one click of the ratchet. Clockwise (to the right) is up. The hands lead, the key follows heavily and comes to
// rest in the notches, and the cable follows the key when it is good and ready.
import { approach, clamp, TAU } from '../../core/util.js';

export const NOTCH = (7.5 * Math.PI) / 180;
const REACH = 5.6; // notches the bar swings to either side before the hands have to go back for more
const LEAD = 2.6; // how far the hands can get ahead of the key
const UP = 12.5; // notches a second, tightening
const DOWN = 5.6; // and letting off: the pawl is in the way
const HOLD = 0.24; // a key held this long starts to run
const LOOK = { mouse: 0.034, touch: 0.042, pad: 0.28 }; // radians of looking that make one notch

export class Peg {
  /** gain: cents to a notch. follow: how quickly the string answers (1/s). */
  constructor(gain, follow = 5.5) {
    this.gain = gain;
    this.follow = follow;
    this.heavy = 1; // more than 1: something is fighting back
    this.pos = 0; // notches the key has been turned
    this.want = 0; // where the hands have got to
    this.vel = 0;
    this.arm = 0; // where the bar stands between two strokes, in notches
    this.lean = 0; // the bar bending under the load
    this.base = 0; // cents the string would be at with the key at 0
    this.cents = 0;
    this.v = 0;
    this.pawl = 0;
    this.way = 1;
    this.rest = 0;
    this.keyT = 0;
    this.swing = null; // { t, sec, from, to } while the hands go back
    this.push = this.free = 0; // see _loose()
    // what happened in the last step, for the ears and the eyes
    this.clicks = 0;
    this.lifted = this.swung = this.moving = false;
  }
  /** Start again somewhere else on the string. */
  set(cents, gain = this.gain) {
    this.gain = gain;
    this.pos = this.want = Math.round(this.pos);
    this.vel = 0;
    this.base = cents - this.pull;
    this.cents = cents;
    this.v = 0;
  }
  /** Cents that the key alone accounts for. */
  get pull() {
    return this.shown * this.gain;
  }
  /** Where the string will be once it has caught up. */
  get goal() {
    return this.base + this.pull;
  }
  /** The key, drawn into its notches. */
  get shown() {
    const n = Math.floor(this.pos);
    const f = this.pos - n;
    return n + f - (0.82 * Math.sin(f * TAU)) / TAU;
  }
  /** How far the bar is turned, in radians, clockwise. */
  get angle() {
    return (this.arm + this.shown - this.pos + this.lean) * NOTCH;
  }

  /** Read the hands: notches asked for in this step. o.lift: up and down count too (a collar on a pipe; down is sharper). */
  ask(I, dt, lift = false) {
    const div = LOOK[I.device] || LOOK.mouse;
    let d;
    if (I.lockRefused && !I.locked && I.device === 'mouse') d = this._loose(I, dt, lift);
    else {
      d = I.look.x / div;
      if (lift) d += (I.look.y * (I.invert ? -1 : 1)) / div;
    }
    let dir = (I.down('sr') ? 1 : 0) - (I.down('sl') ? 1 : 0);
    if (lift && !dir) dir = (I.down('back') ? 1 : 0) - (I.down('fwd') ? 1 : 0);
    if (dir) {
      // one notch for a tap; held, it gathers way
      if (dir !== this.dir) {
        this.dir = dir;
        this.keyT = 0;
        d += dir;
      }
      this.keyT += dt;
      if (this.keyT > HOLD) d += dir * (3.4 + 8.6 * clamp((this.keyT - HOLD) / 1.1)) * dt;
    } else {
      this.dir = 0;
      const x = lift && Math.abs(I.move.y) > Math.abs(I.move.x) ? -I.move.y : I.move.x;
      if (Math.abs(x) > 0.02) d += Math.sign(x) * Math.pow(Math.abs(x), 1.5) * 10.5 * dt;
    }
    if (I.scroll) d -= Math.sign(I.scroll);
    if (I.device === 'pad') {
      d += (I.hit('next') ? 1 : 0) - (I.hit('prev') ? 1 : 0);
      if (lift) d += (I.hit('lamp') ? 1 : 0) - (I.hit('up') ? 1 : 0);
    }
    return d;
  }
  /**
   * A page that refuses to hold the pointer lets it run out of room. So go by where the pointer is. Pushed against the edge it goes
   * on turning, gently; and the way back from the edge is free, as it is with any ratchet.
   */
  _loose(I, dt, lift) {
    const p = I.pointer;
    const w = innerWidth;
    const dx = p.out || this.px === undefined ? 0 : p.x - this.px;
    const dy = p.out || this.py === undefined ? 0 : p.y - this.py;
    // gone from the window: wherever it comes back, that is not a turn of the key
    this.px = p.out ? undefined : p.x;
    this.py = p.out ? undefined : p.y;
    const band = w * 0.1;
    const side = p.out ? 0 : p.x > w - band ? 1 : p.x < band ? -1 : 0;
    if (side && dx * side > 0) this.push = side;
    else if (dx * side < 0) (this.push = 0), (this.free = side);
    if (!side) this.push = 0;
    // free until it has come to rest, or sets off again the other way
    this.still = dx ? 0 : (this.still || 0) + dt;
    if (this.free && (dx * this.free > 0 || this.still > 0.12)) this.free = 0;
    const mine = this.free ? 0 : dx + (lift ? dy : 0);
    const deep = side ? 1 - (side > 0 ? w - p.x : p.x) / band : 0;
    return (mine * 0.0022 * (I.sens || 1)) / LOOK.mouse + this.push * (1.2 + 4 * deep) * dt;
  }
  /** One step. d: what ask() said. */
  step(dt, d) {
    this.clicks = 0;
    this.lifted = this.swung = false;
    const was = this.pos;
    if (Math.abs(d) > 1e-4) {
      this.rest = 0;
      const way = Math.sign(d);
      if (way !== this.way) {
        this.way = way;
        this.want = this.pos + clamp(this.want - this.pos, way > 0 ? 0 : -1, way > 0 ? 1 : 0);
        if (way < 0) {
          this.pawl = 0.13;
          this.lifted = true;
        }
      }
      this.want = clamp(this.want + d, this.pos - LEAD, this.pos + LEAD);
    } else {
      this.rest += dt;
      // let go: settle into the nearest notch
      if (this.rest > 0.07) this.want = approach(this.want, Math.round(this.pos + this.vel * 0.05), 14 * dt);
    }
    if (this.pawl > 0) this.pawl -= dt;
    const e = this.want - this.pos;
    let v = clamp(e * 13, -DOWN / this.heavy, UP / this.heavy);
    if (this.swing || (e < 0 && this.pawl > 0)) v = 0;
    this.vel = approach(this.vel, v, 120 * dt);
    this.pos += this.vel * dt;
    if (Math.abs(this.vel) < 0.4 && Math.abs(this.want - this.pos) < 0.004) this.pos = this.want;
    this.clicks = Math.round(this.pos) - Math.round(was);
    this.moving = Math.abs(this.vel) > 0.25;
    this._stroke(dt, this.pos - was);
    this.lean += (clamp(this.want - this.pos, -1.6, 1.6) * 0.42 - this.lean) * (1 - Math.exp(-16 * dt));
    this._string(dt);
  }
  /** The bar only turns so far; then the hands go back for another pull. */
  _stroke(dt, moved) {
    const s = this.swing;
    if (s) {
      s.t = Math.min(1, s.t + dt / s.sec);
      const k = s.t * s.t * (3 - 2 * s.t);
      this.arm = s.from + (s.to - s.from) * k;
      if (s.t >= 1) this.swing = null;
      return;
    }
    this.arm += moved;
    if (Math.abs(this.arm) > REACH) this._back(-Math.sign(this.arm) * REACH * 0.62, 0.19);
    else if (this.rest > 0.8 && Math.abs(this.arm) > 3.4) this._back(0, 0.42);
  }
  _back(to, sec) {
    this.swing = { t: 0, sec, from: this.arm, to };
    this.swung = true;
  }
  /** The cable is heavy and there is a lot of it: it follows, it does not jump. Easing off, it sticks before it gives. */
  _string(dt) {
    const w = this.follow * (this.goal < this.cents ? 0.72 : 1);
    const n = Math.max(1, Math.ceil(dt * 90));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (w * w * (this.goal - this.cents) - 2 * w * this.v) * h;
      this.cents += this.v * h;
    }
  }
  /** The string has the better of it: throw the key back n notches. */
  kick(n) {
    this.pos -= n;
    this.want = this.pos;
    this.vel = 0;
    this.arm = clamp(this.arm - n, -REACH, REACH);
    this.lean = -1.4;
    this.rest = 0;
    this.swing = null;
  }
}

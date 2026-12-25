// Something heavy that moves under a hand: one number, 0 to 1, with weight, friction, catches and ends.
import { clamp } from '../../core/util.js';

const STEP = 1 / 240;

export class Pull {
  /**
   * o: x         where it starts
   *    grip      how firmly the hand holds on (force per unit of travel); leash: how far ahead of the thing the hand may get
   *    drag      damping under the hand; loose: damping when nobody holds it
   *    load(x)   force back toward 0 (negative pulls it on toward 1)
   *    slip      friction: a smaller force than this does not move it
   *    catches   [{ at, w, f, lock }] hills to be pushed over: f at the top, w wide; lock: it cannot come back over it
   *    rate      travel per second when it is merely held; slow: the share of that a full load takes away
   *    ticks     how many small teeth to count off on the way
   *    top       it can go no further than this for now
   *    onTick(i, v) onCatch(c) onEnd(which, speed)
   */
  constructor(o = {}) {
    this.x = 0;
    this.grip = 300;
    this.leash = 0.2;
    this.drag = 28;
    this.loose = 13;
    this.slip = 1.2;
    this.catches = [];
    this.rate = 0.3;
    this.slow = 0.5;
    this.ticks = 0;
    this.bounce = 0.18;
    this.top = 1;
    Object.assign(this, o);
    this.v = 0;
    this.want = this.x;
    this.held = false;
    this.t = 0;
    this.shy = 0;
    this.strain = 0;
    this.n = Math.floor(this.x * this.ticks);
  }
  load() {
    return 0;
  }
  take() {
    this.held = true;
    this.want = this.x;
    this.t = this.off = 0;
    this.shy = 0;
  }
  drop() {
    this.held = false;
    this.strain = 0;
  }
  set(x) {
    this.x = this.want = x;
    this.v = 0;
    this.n = Math.floor(x * this.ticks);
  }
  /** The hand moved by d along the travel; between movements a steady lean does the work. */
  lean(dt, d) {
    this.t += dt;
    // a hand trembles; it takes a real movement back to stop leaning
    this.off = (this.off || 0) * Math.exp(-6 * dt) + d;
    if (this.off < -0.02) this.shy = 0.5;
    this.shy = Math.max(0, this.shy - dt);
    this.want += d;
    if (this.t > 0.12 && !this.shy) {
      const l = clamp(this.load(this.x) / (this.grip * this.leash));
      this.want += this.rate * (1 - this.slow * l) * dt;
    }
  }
  _hills(x) {
    let f = 0;
    for (const c of this.catches) {
      if (c.off) continue;
      const u = (x - c.at) / c.w;
      if (u > -1 && u <= 0) f -= c.f * (1 + u);
      else if (u > 0 && u < 1) f += c.f * (c.give ?? 0.7) * (1 - u);
    }
    return f;
  }
  step(dt) {
    let left = Math.min(dt, 0.1);
    while (left > 1e-6) {
      const h = Math.min(STEP, left);
      left -= h;
      this.want = clamp(this.want, this.x - this.leash, this.x + this.leash);
      let F = (this.held ? this.grip * (this.want - this.x) : 0) - this.load(this.x) + this._hills(this.x);
      if (Math.abs(this.v) < 0.004 && Math.abs(F) < this.slip) this.v = 0;
      else {
        F -= Math.sign(this.v || F) * this.slip * 0.7;
        this.v += (F - (this.held ? this.drag : this.loose) * this.v) * h;
      }
      const was = this.x;
      this.x += this.v * h;
      for (const c of this.catches) {
        if (!c.off && was < c.at && this.x >= c.at) {
          c.past = true;
          this.onCatch?.(c);
        }
        if (c.lock && c.past && this.x < c.at) {
          this.x = c.at;
          this.v = Math.max(0, this.v);
        }
      }
      this._ends();
    }
    this.strain = this.held ? clamp((this.want - this.x) / this.leash) : 0;
    if (this.ticks) {
      const n = Math.floor(this.x * this.ticks + 1e-6);
      if (n !== this.n) {
        this.onTick?.(n, this.v);
        this.n = n;
      }
    }
    return this.x;
  }
  _ends() {
    const end = this.x <= 0 ? 0 : this.x >= this.top ? 1 : -1;
    if (end < 0) {
      this.at = -1;
      return;
    }
    const speed = Math.abs(this.v);
    this.x = end ? this.top : 0;
    this.v = speed > 0.12 ? -this.v * this.bounce : 0;
    if (this.at !== end) this.onEnd?.(end, speed);
    this.at = end;
  }
}

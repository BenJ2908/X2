// Somebody who can play this. The test pilot uses it (through the pointer), the player may hand the table over to it, and
// tools/command-sim.mjs plays it against the clock. It sees only what is on the table and does one thing at a time.
//
//   const p = new Pilot(battle, { skill: 0.7 });
//   const a = p.next(dt);     null, or { do: 'give', use, n } | { do: 'order', b, c } | { do: 'keep', d }
import { clamp, lerp, makeRng } from '../../core/util.js';
import { LEFT, RIGHT } from './plan.js';

const act = { do: '', use: 0, n: 0, b: null, c: null, d: null };

export class Pilot {
  constructor(battle, o = {}) {
    this.b = battle;
    this.skill = clamp(o.skill ?? 0.7);
    this.rng = makeRng(o.seed || 'pilot');
    this.wait = 1.2;
    this.rest = 0; // before the wind is touched again
    this.fixed = o.fixed || null; // a split of the wind that is never changed, for the simulator
    this.marks = o.marks !== false;
    this.wants = [6, 0, 3, 3];
  }
  next(dt) {
    this.rest -= dt;
    if ((this.wait -= dt) > 0) return null;
    const a = this._decide();
    this.wait = a ? lerp(2.4, 0.8, this.skill) * this.rng.range(0.75, 1.35) : 0.3;
    return a;
  }
  /** Do it at once, without hands. */
  apply(a) {
    const { b } = this;
    if (a.do === 'give') b.give(a.use, a.n);
    else if (a.do === 'order') b.order(a.b, a.c);
    else if (a.do === 'keep') b.keep(a.d);
  }
  _decide() {
    const { b } = this;
    if (b.over) return null;
    if (b.choice) {
      if (b.choice.kept || b.choice.left > 6.5) return null;
      act.do = 'keep';
      act.d = b.choice.a.doors >= b.choice.b.doors ? b.choice.a : b.choice.b;
      return act;
    }
    return (this.fixed ? this._hold() : this._wind()) || (this.marks ? this._mark() : null);
  }
  _hold() {
    for (let i = 0; i < 4; i++) if (this.b.wind[i] < this.fixed[i]) return this._give(i, this.fixed[i]);
    return null;
  }
  _give(i, n) {
    act.do = 'give';
    act.use = i;
    act.n = n;
    this.rest = lerp(4.5, 2, this.skill);
    return act;
  }
  eta(c) {
    return ((1 - c.s) * c.len) / c.speed;
  }
  /** Seconds to spare if the guns on it go on as they are. Negative: it will get there. */
  slack(c) {
    let r = 0;
    let n = 0;
    for (const q of this.b.batteries)
      if (q.target === c && q.rate > 0.02) {
        r += q.rate;
        n++;
      }
    const eta = this.eta(c);
    return r ? eta - c.hp / (r * (n > 1 ? 2 : 1)) : eta - 30;
  }
  /** Seconds to spare if one good gun were put on it now: the same whoever is firing, so the pilot does not dither. */
  urgency(c) {
    return this.eta(c) - c.hp / 1.6;
  }
  /** Where the wind ought to be, then the first slider that is furthest from it. */
  _wind() {
    const { b, skill } = this;
    const w = this.wants;
    const ahead = lerp(3, 5.5, skill);
    let left = 0;
    let right = 0;
    let turn = 0;
    let soon = 99;
    let feeding = false;
    for (const c of b.contacts) if (c.state === 'open') feeding = true;
    for (const c of b.contacts) {
      if (c.state === 'open') {
        if (b.guns(c) < 2) turn = 4;
      }
      if (c.state !== 'lane' || c.kind === 'big') continue;
      const eta = this.eta(c);
      soon = Math.min(soon, eta);
      if (c.kind === 'bombers' && eta < ahead && c.goal.type === 'district' && this.slack(c) < 0.5) {
        const n = Math.min(3, c.goal.lamps);
        // not the side whose guns are holding off the big one, unless the street would go dark for it
        const busy = feeding && b.big && b.batteries.some((q) => q.side === c.goal.side && q.target === b.big) && c.goal.lamps > 1;
        if (busy && skill > 0.3) continue;
        if (c.goal.side === LEFT) left = Math.max(left, n);
        if (c.goal.side === RIGHT) right = Math.max(right, n);
      }
      // turning her is slow, so it is for ships that nobody will ever see otherwise, and it starts early
      if (eta > 3 && eta < lerp(16, 34, skill) && b.unseen(c)) turn = 3;
    }
    let sick = 0;
    for (const q of b.batteries) sick += 3 - q.lamps;
    let held = 0;
    for (const d of b.districts) {
      if (d.tender) held++;
      else if (!d.gone) sick += (3 - d.lamps) * 0.7;
    }
    // wind is worth more all in one place, so it goes where the trouble is and comes back
    w[1] = left + right;
    let free = 12 - w[1];
    w[2] = Math.min(
      free,
      held ? Math.round(lerp(4, feeding ? 5 : 8, skill)) : !sick ? 0 : soon > 13 && !feeding ? Math.round(lerp(3, 8, skill)) : sick > 5 ? 3 : 0,
    );
    free -= w[2];
    w[3] = turn && Math.abs(b.turn.want - b.turn.now) > 0.02 ? Math.min(free, 2) : 0;
    w[0] = free - w[3];
    const now = b.wind;
    // shutters take time to close, so they come first and do not wait
    if (now[1] < w[1]) return this._give(1, w[1]);
    if (this.rest > 0) return null;
    if (now[1] > w[1]) return this._give(1, w[1]);
    let best = -1;
    let bd = 1;
    for (const i of [0, 2, 3]) {
      const d = w[i] - now[i];
      if (d > bd) {
        bd = d;
        best = i;
      }
    }
    return best < 0 ? null : this._give(best, w[best]);
  }
  /** Another gun on whatever will get here first, as long as that does not take one from something worse. */
  _mark() {
    const { b, skill } = this;
    let best = null;
    let gun = null;
    let bs = lerp(8, 16, skill);
    for (const c of b.contacts) {
      if (!b.exposed(c)) continue;
      const s = c.state === 'open' ? 1 : this.urgency(c);
      if (s >= bs) continue;
      let n = 0;
      let free = null;
      for (const q of b.batteries) {
        if (!q.lamps || q.faced || (!b.bears(q, c) && !(c.state === 'open' && !b.guns(c)))) continue;
        if (q.order === c) n++;
        else if (!q.order || !b.bears(q, q.order) || this.urgency(q.order) > s + 5) free = free && free.target === c ? free : q;
      }
      if (n >= 3 || !free) continue;
      bs = s;
      best = c;
      gun = free;
    }
    if (!best) return null;
    act.do = 'order';
    act.b = gun;
    act.c = best;
    return act;
  }
}

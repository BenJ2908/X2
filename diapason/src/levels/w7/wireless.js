// Who speaks when, out there. Things happen faster than people can talk about them, so everything worth saying queues here; what
// has to be said at once pushes in; and small talk is only for when nobody has anything better to say.
import { teller } from '../../story/say.js';

export class Wireless {
  constructor(S) {
    this.S = S;
    this.q = [];
    this.gen = 0;
    this.busy = false;
  }
  /**
   * Say these lines after whatever is being said. Resolves true when they have all been said, false if somebody broke in.
   * o: now (true: at once, and forget what was waiting), within (seconds after which it is not worth saying any more)
   */
  tell(lines, o = {}) {
    if (o.now) this.hush();
    return new Promise((ok) => {
      this.q.push({ lines, ok, by: this.S.time + (o.within ?? 1e9), rest: o.rest });
      this._run();
    });
  }
  /** Nobody says anything for so long (a tone is being played). */
  rest(sec) {
    return this.tell([], { rest: sec });
  }
  /** Whoever is talking stops, and nobody goes on. */
  hush() {
    this.gen++;
    for (const e of this.q) e.ok(false);
    this.q.length = 0;
    if (this.busy) this.S.G.talk.skip();
  }
  async _run() {
    if (this.busy) return;
    this.busy = true;
    const { S } = this;
    while (this.q.length) {
      const e = this.q.shift();
      if (S.time > e.by) {
        e.ok(false);
        continue;
      }
      const { gen } = this;
      if (e.rest) await S.wait(e.rest);
      for (const l of e.lines) {
        if (gen !== this.gen) break;
        await S.say(...l);
      }
      e.ok(gen === this.gen);
    }
    this.busy = false;
  }
  /** Small talk: next line of a list, if there is a silence to put it in. round: begin again when it has all been said. */
  small(list, gap = 12, round = false) {
    const next = teller(this.S, list, gap, round);
    return () => !this.busy && next();
  }
}

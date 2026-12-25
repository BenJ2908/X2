// One behaviour at a time, written as a generator so that it reads in the order it happens.
//   yield 0.4            wait that many seconds
//   yield () => test     wait until it is true (asked every frame, with dt)
//   yield                wait one frame
// Stopping a job runs its `finally` blocks, which is where guns are lowered and turns are given back.

export class Job {
  constructor() {
    this.name = '';
    this.it = null;
    this.left = 0;
    this.test = null;
    this.age = 0;
    this.busy = false; // the generator is on the stack right now
    this.after = null; // what to do when it comes off: [name, generator] or 'stop'
  }
  get on() {
    return !!this.it;
  }
  start(name, it) {
    if (this.busy) {
      if (Array.isArray(this.after)) this.after[1].return?.();
      this.after = [name, it];
      return;
    }
    this.stop();
    this.name = name;
    this.it = it;
    this.left = 0;
    this.test = null;
    this.age = 0;
  }
  stop() {
    if (this.busy) {
      this.after ||= 'stop';
      return;
    }
    const it = this.it;
    this.it = null;
    this.name = '';
    it?.return?.();
  }
  /** Let it run for dt seconds. False when there is nothing (left) to do. */
  step(dt) {
    if (!this.it) return false;
    this.age += dt;
    if (this.test) {
      if (!this.test(dt)) return true;
      if (!this.it) return false; // the test itself was the end of it: a tick struck off a face, and dead of it
      this.test = null;
    } else if ((this.left -= dt) > 0) return true;
    for (let guard = 0; guard < 24; guard++) {
      this.busy = true;
      let r;
      try {
        r = this.it.next();
      } finally {
        this.busy = false;
      }
      const next = this.after;
      if (next) {
        this.after = null;
        if (r.done) this.it = null;
        if (next === 'stop') this.stop();
        else this.start(next[0], next[1]);
        return !!this.it;
      }
      if (r.done) {
        this.it = null;
        this.name = '';
        return false;
      }
      const v = r.value;
      if (typeof v !== 'function') {
        this.left = v || 0;
        return true;
      }
      if (!v(0)) {
        this.test = v;
        return true;
      }
      if (!this.it) return false;
    }
    return true;
  }
}

/** Wait for something, but not for ever. */
export const until = (test, sec) => (dt) => (sec -= dt) <= 0 || test(dt);
export const rnd = (a, b) => a + (b - a) * Math.random();
export const chance = (p) => Math.random() < p;
/** Wait for the music: the next beat, or with `div` the next half (2) or quarter (4) of one. */
export function* onBeat(G, div = 1) {
  const at = () => Math.floor(((G.music?.beat?.n ?? 0) + (G.music?.beat?.phase ?? 0)) * div);
  const n = at();
  yield until(() => at() !== n, 1 / div);
}

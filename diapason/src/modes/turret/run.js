// Reads a script (waves.js) from top to bottom: when things come, when to breathe, and where to go back to.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { Bomber, Drogue, Flock, Mine, Tender, bearing } from './foes.js';
import { LongRest } from './rest.js';
import { survival } from './waves.js';

const v = new THREE.Vector3();
const FADE = 0.42;

export class Run {
  constructor(T, list, endless) {
    this.T = T;
    this.list = endless && !list.length ? survival(1) : list.slice();
    this.endless = endless;
    if (this.list[0]?.wave === undefined) this.list.unshift({ wave: 'wave', breath: 0.6 });
    this.i = 0;
    this.k = 1; // which wave, counting from one
    this.wave = null;
    this.from = 0;
    this.clock = 0;
    this.fails = 0;
    this.gap = 0;
    this.state = 'run';
    this.hold = 0; // promises the level wants kept before the next thing happens
    this.left = {}; // how many of each kind this wave still has
    this.dark = []; // streets that were out already when the wave began
  }
  get waves() {
    return this.list.reduce((n, e) => n + (e.wave !== undefined ? 1 : 0), 0);
  }
  /** Tell the level, and wait if it answers with a promise. */
  tell(name, info) {
    const r = this.T.event(name, info);
    if (!r?.then) return;
    this.hold++;
    const go = () => this.hold--;
    r.then(go, go);
  }
  update(dt) {
    if (this.state === 'fail') return this._fail(dt);
    if (this.state === 'over' || this.state === 'rest' || this.hold) return;
    this.clock += dt;
    for (let n = 0; n < 12; n++) {
      const e = this.list[this.i];
      if (!e) return this._end(dt);
      if (e.wave !== undefined) {
        if (!this._breath(0, e.breath ?? 2, dt)) return;
        this._wave(e);
      } else if (e.gate !== undefined) {
        if (!this._breath(e.gate, e.breath ?? 1, dt)) return;
        this.clock = 0;
      } else {
        if (this.clock < e.t) return;
        this.enter(e);
      }
      this.i++;
      if (this.hold) return; // the level has something to say first
      dt = 0;
    }
  }
  /** Wait until there are only so many left, then a little longer. */
  _breath(n, sec, dt) {
    if (this.T.count() > n) {
      this.gap = 0;
      return false;
    }
    if (n === 0 && this.wave && !this.cleared && this._last()) {
      this.cleared = true;
      this.T.clear(this.wave);
      if (this.hold) return false;
    }
    this.gap += dt;
    if (this.gap < sec * (this.wave ? this.T.grade.pace : 1)) return false;
    this.gap = 0;
    return true;
  }
  /** Is there nothing more to come before the next wave? */
  _last() {
    const e = this.list[this.i];
    return !e || e.wave !== undefined;
  }
  _wave(e) {
    const T = this.T;
    if (this.wave && this.wave !== e) this.k++;
    this.wave = e;
    this.from = this.i;
    this.clock = 0;
    this.cleared = false;
    this._recount();
    this.dark = [...T.lost];
    T.wave(e);
    this.tell('wave', { name: e.wave, n: this.k, left: { ...this.left } });
  }
  enter(e) {
    const T = this.T;
    if (e.say) return this.tell('say', { id: e.say });
    if (e.call) {
      T.glint(bearing(e.from, v), e.n || 1);
      T.event('call', { kind: e.call, n: e.n || 1, az: e.from[0], el: e.from[1] });
      return undefined;
    }
    const n = e.n || 1;
    if (e.kind === 'drogue') T.add(new Drogue(T, e));
    else if (e.kind === 'moth') {
      const f = new Flock(T, e);
      T.flocks.push(f);
      for (const m of f.m) T.add(m);
    } else if (e.kind === 'bomber') for (let i = 0; i < n; i++) T.add(new Bomber(T, e, i));
    else if (e.kind === 'tender') T.add(new Tender(T, e));
    else if (e.kind === 'mine') for (let i = 0; i < n; i++) T.add(new Mine(T, e));
    else if (e.kind === 'rest') T.add(new LongRest(T, e));
    T.event('enter', { kind: e.kind, n });
    return undefined;
  }
  _end(dt) {
    if (!this._breath(0, 1.4, dt)) return;
    if (this.endless) {
      this.list.push(...survival(this.k + 1));
      return;
    }
    if (this.T.o.stay) {
      this.state = 'rest'; // nothing up there, and nobody has asked them to get up
      this.T.event('ready', this.T.result(true));
      return;
    }
    this.state = 'over';
    this.T.end(true);
  }
  /** Something else, for somebody who is still sitting there. */
  more(list) {
    if (list[0]?.wave === undefined) list = [{ wave: 'wave', breath: 0.6 }, ...list];
    this.list.push(...list);
    this.gap = 0;
    if (this.state === 'rest') this.state = 'run';
  }

  // ---- losing it ------------------------------------------------------------------------------------------------
  fail() {
    if (this.state !== 'run') return;
    if (this.endless) {
      this.state = 'over';
      this.T.end(false);
      return;
    }
    this.state = 'fail';
    this.t = 0;
    this.back = false;
    this.fails++;
  }
  _fail(dt) {
    const T = this.T;
    const { fade } = T.G.engine.post.u;
    this.t += dt;
    if (this.t < FADE * 1.6) {
      fade.value = clamp((this.t - FADE * 0.6) / FADE);
      return;
    }
    if (!this.back) {
      this.back = true;
      fade.value = 1;
      T.again();
      this.i = this.from + 1;
      this.clock = this.gap = 0;
      this.cleared = false;
      const w = this.wave;
      this._recount();
      this.tell('retry', { n: this.fails, wave: w.wave });
      if (this.fails >= 3) {
        T.offer = 9;
        T.event('offer', { n: this.fails });
      }
    }
    fade.value = clamp(1 - (this.t - FADE * 1.8) / FADE);
    if (fade.value <= 0) this.state = 'run';
  }
  _recount() {
    this.left = {};
    for (let i = this.from + 1; i < this.list.length && this.list[i].wave === undefined; i++) {
      const w = this.list[i];
      if (w.kind) this.left[w.kind] = (this.left[w.kind] || 0) + (w.kind === 'rest' ? 6 : w.n || 1); // six lids
    }
  }
}

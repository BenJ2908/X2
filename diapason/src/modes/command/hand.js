// The test pilot's hand: does what the Pilot decides, but with the pointer, the way a person would.
import * as THREE from 'three';
import { damp } from '../../core/util.js';
import { Pilot } from './pilot.js';

export class Hand {
  constructor(M, skill = 0.75) {
    this.M = M;
    this.pilot = new Pilot(M.b, { skill, seed: 'hand' });
    this.todo = []; // [where(), pressed, seconds]
    this.t = 0;
    this.at = new THREE.Vector3();
    this.to = new THREE.Vector3();
    this.rest = 0.8;
    this.set = false;
    this.idle = 0;
  }
  _go(where, press, sec) {
    this.todo.push([where, press, sec]);
  }
  _tap(where) {
    this._go(where, false, 0.28);
    this._go(where, true, 0.09);
    this._go(where, false, 0.08);
  }
  _slide(k, n) {
    const { desk } = this.M;
    this._go((o) => desk.spot(k, desk.x[k], o), false, 0.25);
    this._go((o) => desk.spot(k, desk.x[k], o), true, 0.08);
    this._go((o) => desk.spot(k, n, o), true, 0.4);
    this._go((o) => desk.spot(k, n, o), false, 0.1);
  }
  update(dt) {
    const { M } = this;
    // whatever it was doing can wait
    if (M.b.choice && !this.asked) this.todo.length = 0;
    this.asked = !!M.b.choice;
    const step = this.todo[0];
    if (step) {
      step[0](this.to);
      if (!this.set) this.at.copy(this.to);
      this.set = true;
      for (const a of ['x', 'y', 'z']) this.at[a] = damp(this.at[a], this.to[a], 16, dt);
      if (step[2] < 0.12) this.at.copy(this.to);
      M.cur.bot(this.at, step[1]);
      if ((this.t += dt) < step[2]) return;
      this.t = 0;
      this.todo.shift();
      return;
    }
    if (M.state === 'ask') return M.G.talk.choice && M.G.talk.pick(1);
    if (M.state !== 'play' || (this.rest -= dt) > 0) return;
    const L = M.lesson;
    if (L?.step && L.wait > 1.2) {
      const s = L.step;
      this.rest = 0.6;
      this.idle = 0;
      if (s.slider !== undefined) this._slide(s.slider, s.to);
      else {
        const it = L.thing; // it may be gone from the lesson before the finger is down
        this._tap((o) => M.T.at(it.x, it.y, 0.03, o));
      }
      return;
    }
    // somebody new does what the notice says and waits for the next one
    if (M.steps.length && M.b.phase?.name === 'lesson' && (this.idle += dt) < 7) return;
    const a = this.pilot.next(dt);
    if (!a) return;
    if (a.do === 'give') this._slide(a.use, a.n);
    else if (a.do === 'keep') {
      const i = M.b.choice?.a === a.d ? 0 : 1;
      this._tap((o) => o.copy(M.cards.at[i]));
    } else if (a.do === 'order') {
      const { b, c } = a;
      this._tap((o) => M.T.at(b.at.x, b.at.y, 0.04, o));
      this._tap((o) => M.T.at(c.x, c.y, 0.03, o));
    }
  }
}

// The countdown to six o'clock. It is on the HUD from the first step to the desk, where it stops for good.
// It is an honest clock with a kind heart: every part of the shift has its own ten minutes or so, and when they are nearly gone it goes
// more and more slowly instead of running out. Nobody loses this Watch for having looked at something.
import { clamp } from '../../core/util.js';
import { T } from './say.js';

const CALLS = [
  [600, 'clock_10'],
  [300, 'clock_5'],
  [60, 'clock_1'],
];

export class Clock {
  constructor(S, L) {
    this.S = S;
    this.G = S.G;
    this.left = 1500;
    this.floor = 1400;
    this.due = null;
    this.stopped = false;
    L.add(this);
  }
  /** What is left at the start of this part of the shift, and what there will be at least at the end of it. Seconds. */
  window(from, to) {
    // it never jumps in front of somebody who has been quick
    if (this.left > from || !this.begun) this.left = from;
    this.begun = true;
    this.floor = to;
    this.stopped = false;
    this.said = CALLS.filter(([t]) => t >= this.left).length;
    return this;
  }
  /** It has stopped. */
  stop() {
    this.stopped = true;
    this.due = null;
    this.G.hud.timer(null);
  }
  update(dt) {
    if (this.stopped || !this.begun) return;
    const { G } = this;
    const spare = this.left - this.floor;
    this.left = Math.max(this.floor + 0.5, this.left - dt * clamp(spare / 60, 0.06, 1));
    const scene = !!G.cineCam || !!G.mode;
    G.hud.timer(scene ? null : 'THE STRIKE', this.left);
    const c = CALLS[this.said];
    if (c && this.left <= c[0]) {
      this.said++;
      this.due = c[1];
    }
    if (this.due && !scene && !this.hush && !G.talk.now && !G.talk.choice) {
      for (const l of T[this.due]) this.S.say(...l);
      this.due = null;
    }
  }
}

// Fipple, before and after oiling: stuck under a bench, and then nobody's in particular, following you.
import { F } from './map.js';
import { UNDER } from './wayin.js';

export class Fipple {
  constructor(S, L, W) {
    this.S = S;
    this.L = L;
    this.n = S.npc('fipple', { ...UNDER }, { do: 'idle', hover: 0.21, pat: false, doorway: true, alert: 'stay' });
    this.n.emote('hide', 0);
    this.stuck = true;
    W.fip = this.n;
  }
  toot(text) {
    this.n.toot(text);
  }
  /** Somebody has looked under the bench. */
  found() {
    this.n.emote('attention', 0);
    this.n.watchFor(true);
  }
  /** Oiled: out it comes. From here on it goes where you go. */
  free() {
    if (!this.stuck) return;
    this.stuck = false;
    this.n.emote('delight');
    this.n.watchFor(null);
    this.n.follow(true);
  }
}
void F;

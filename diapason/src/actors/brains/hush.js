// HUSH. The backbone of the Quiet: a padded suit with a felted rifle. Works in twos, one moving while the other keeps you busy.
import { Soldier } from './soldier.js';
import { rnd, chance, until } from './job.js';

export class Hush extends Soldier {
  initTimers() {
    super.initTimers();
    this.boundAt = 0;
    this.shaken = false;
  }
  *special() {
    const M = this.mind;
    if (this.shaken) {
      // its partner is on the floor
      this.shaken = false;
      if (!this.ran && !this.held && chance(0.6)) {
        yield* this.fallBack();
        return true;
      }
    }
    const m = this.buddy;
    if (!m || m.down || !m.aiming || this.token || this.order || this.held || M.time < this.boundAt || this.dist < 10) return false;
    this.boundAt = M.time + rnd(4, 8);
    yield until(() => M.think(), 0.3);
    const spot = this.findCover({ reach: 9, min: this.spec.near, max: this.dist - 1.5, want: this.dist - 4 });
    if (!spot) return false;
    this.takeSpot(spot);
    this.stay = 3;
    M.note?.('bound', this);
    yield* this.dash(spot);
    this.crouch = 1;
    this.watch = true;
    return true;
  }
}

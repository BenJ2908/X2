// THE DUEL. One officer against one player, by the book: a salute, then cover, the long way round to your side, a flash or two.
// Nobody is knocked out at the end of it. At a quarter of her health she lowers the gun and says so, and that is that.
// Made by spawnEnemy(G, 'officer', mark, { duel: true, … }); the contract is at the top of ../enemies.js.
import { Officer } from './verger.js';
import { flankSpot } from './squad.js';
import { PRIO } from './voice.js';
import { rnd } from './job.js';

const ENOUGH = 0.25; // of her health is left when she stops

/** What is different about somebody who fights alone and does not mean to be put down. */
export const DUEL = { hp: 480, poise: 120, stun: 0.4, ringStun: 1, near: 7, want: 12, far: 25, nerve: 1.8, sleeper: false };

export class Duel extends Officer {
  initTimers() {
    super.initTimers();
    this.alone = true;
    this.flashes = 2;
    this.flashAt = rnd(9, 14);
    this.roundAt = rnd(6, 9);
    this.remarkAt = rnd(6, 9);
    this.remarks = 0;
    this.yielded = false;
  }
  *fight() {
    if (!this.saluted) yield* this.salute();
    yield* super.fight();
  }
  /** It begins properly. */
  *salute() {
    this.saluted = true;
    this.fresh = false;
    this.stop();
    this.watch = true;
    this.pose('salute');
    yield 1.5;
  }
  *special() {
    const M = this.mind;
    this._remark();
    if (this.t > this.roundAt && this.hurtAgo > 0.5 && this.belief.ago(M.time) < 5) {
      this.roundAt = this.t + rnd(8, 13) * M.skill.rest;
      const b = this.belief;
      this.front = Math.atan2(this.pos.x - b.pos.x, this.pos.z - b.pos.z); // she is the whole front there is
      const to = flankSpot(M, this, b);
      if (to) {
        yield* this.goRound(to);
        return true;
      }
    }
    return yield* super.special();
  }
  /** Now and then, in the order they were written, each of them once. */
  _remark() {
    const l = this.o.barks?.idle;
    if (!l || this.remarks >= l.length || this.t < this.remarkAt) return;
    if (!this.mind.voice.line(this, l[this.remarks])) return;
    this.remarks++;
    this.remarkAt = this.t + rnd(9, 14);
  }

  // ---- the end of it ---------------------------------------------------------------------------------------
  armor(d) {
    return this.yielded ? 0 : Math.min(d, Math.max(0, this.hp - this.maxHp * ENOUGH));
  }
  onHurt(hit, d) {
    super.onHurt(hit, d);
    if (!this.yielded && this.hp <= this.maxHp * ENOUGH + 0.01) this.giveIn();
  }
  giveIn() {
    this.yielded = true;
    // nothing of hers lands after she has said it
    for (const s of this.G.combat.shots) if (s.by === this) s.life = 0;
    this.mind.voice.say(this, 'yield', PRIO.warning);
    this.retire();
    this.face(this.G.player.pos);
    this.pose('shrug');
    this.mind.note?.('yield', this);
    this.G.events.emit('yield', { actor: this });
  }
}

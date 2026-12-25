// THE DUEL. One officer against one player, by the book: a salute, then cover, the long way round to your side, a flash or two.
// It is counted in touches, as in fencing, so it has the same shape whatever you brought: after each touch she says something
// about it, breaks off, and cannot be hurt again until she is somewhere else. Nobody is knocked out at the end of it. After the
// fourth she has a quarter of her health left, lowers the gun and says so, and that is that.
// Made by spawnEnemy(G, 'officer', mark, { duel: true, … }); the contract is at the top of ../enemies.js.
import { Officer } from './verger.js';
import { flankSpot, sneaking } from './squad.js';
import { PRIO } from './voice.js';
import { rnd } from './job.js';

const ENOUGH = 0.25; // of her health is left when she stops
const TOUCHES = 4;
const GUARD = 4; // seconds at most in which she is out of reach after one

/** What is different about somebody who fights alone and does not mean to be put down. */
export const DUEL = { hp: 600, poise: 120, stun: 0.4, ringStun: 1, near: 7, want: 12, far: 25, nerve: 1.8, sleeper: false };

export class Duel extends Officer {
  initTimers() {
    super.initTimers();
    this.alone = true;
    this.flashes = 2;
    this.flashAt = rnd(9, 14);
    this.roundAt = rnd(6, 9);
    this.remarkAt = rnd(6, 9);
    this.remarks = 0;
    this.touches = 0;
    this.guardTill = 0;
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
    this.remarkAt = this.t + rnd(12, 18);
  }

  // ---- touches ---------------------------------------------------------------------------------------------
  armor(d) {
    if (this.yielded || this.t < this.guardTill) return 0;
    return Math.min(d, Math.max(0, this.hp - this._floor(this.touches + 1)));
  }
  /** What her health is after n touches. */
  _floor(n) {
    return this.maxHp * (1 - ((1 - ENOUGH) * n) / TOUCHES);
  }
  onHurt(hit, d) {
    super.onHurt(hit, d);
    if (this.yielded || this.hp > this._floor(this.touches + 1) + 0.01) return;
    if (++this.touches >= TOUCHES) return this.giveIn();
    this.guardTill = this.t + GUARD;
    this.G.events.emit('touch', { actor: this, n: this.touches });
    this.job.start('touch', this.breakOff());
  }
  /** That one counts. She is somewhere else before you have finished being pleased about it. */
  *breakOff() {
    const M = this.mind;
    const b = this.belief;
    this.leaveSpot();
    this.lower();
    this.crouch = 0;
    this.stunned = false;
    this.watch = true;
    this.sound('shield_hit', { range: 30 });
    this.pose('stagger');
    M.note?.('touch', this);
    yield 0.35;
    this.remarkAt = 0;
    this._remark();
    if (this.flashes > 0 && this.dist > 4) yield* this.throwFlash();
    this.front = Math.atan2(this.pos.x - b.pos.x, this.pos.z - b.pos.z);
    const to = this.findCover({ reach: 26, min: 9, max: 32, want: 15 }) || flankSpot(M, this, b);
    this.watch = false;
    if (to) yield* this.go(to, { run: true, near: 0.5, sec: 3.4, cost: sneaking(b) });
    this.watch = true;
    this.guardTill = 0;
    this.roundAt = this.t + rnd(4, 7);
  }

  // ---- the end of it ---------------------------------------------------------------------------------------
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

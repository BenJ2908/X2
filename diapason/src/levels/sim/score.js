// WHAT IT IS ALL WORTH. People knocked out close after one another make a run, and every one in the run counts for more than the last,
// up to eight times over. The clock on a run stands still while the room is moving, so a careful person can carry one all evening.
import { Pops } from './tally.js';

const WORTH = { tick: 50, hush: 100, verger: 120, stopper: 150, officer: 200, muffler: 250, damper: 300, timpanist: 400, metronome: 400, rest: 3000, grand: 4000 }; // prettier-ignore
const NOTES = [1, 9 / 8, 4 / 3, 3 / 2, 5 / 3, 2, 9 / 4, 8 / 3]; // A B D E F#, and up
export const TOP = 8;
const HOLD = 8; // seconds, less 0.4 for every step up
export const count = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ');

export class Score {
  constructor(S, L) {
    this.S = S;
    this.G = L.G;
    Object.assign(this, { points: 0, run: 0, longest: 0, left: 0, stretch: 1, k: 1, downs: 0, heads: 0, clean: 0, still: true, best: null });
    const { stats } = this.G.save.data;
    this.from = { shots: stats?.shots || 0, hits: stats?.hits || 0 };
    this.hp = this.G.player.hp;
    this.pops = new Pops(this.G);
    this.off = [
      this.G.events.on('down', (e) => this.down(e)),
      // working on somebody large is work too
      this.G.events.on('hit', (e) => {
        if (e.actor && this.run && e.hit?.by === this.G.player) this.left = Math.max(this.left, this.hold * 0.45);
      }),
    ];
    this._show();
  }
  /** How many times everything counts just now. */
  get mult() {
    return Math.min(TOP, Math.max(1, this.run));
  }
  get hold() {
    return (HOLD - 0.4 * this.mult) * this.stretch;
  }
  get accuracy() {
    const { stats } = this.G.save.data;
    const shots = (stats?.shots || 0) - this.from.shots;
    return shots ? Math.min(1, ((stats.hits || 0) - this.from.hits) / shots) : 0;
  }
  down({ actor, hit }) {
    const mine = hit?.by === this.G.player;
    if (!WORTH[actor.kind] || (!mine && hit?.by !== this.G.level.crew?.binns)) return;
    this.downs++;
    const head = mine && hit.part === 'head';
    if (head) this.heads++;
    this.run++;
    this.longest = Math.max(this.longest, this.run);
    this.left = this.hold;
    const worth = WORTH[actor.kind] * (head ? 1.5 : 1) * (mine ? 1 : 0.5) * this.mult * this.k;
    this.add(worth);
    const i = Math.min(NOTES.length - 1, this.mult - 1);
    this.G.audio?.play?.('glass_note', { vol: 0.32 + 0.05 * i, rate: NOTES[i] });
    if (this.run === TOP) this.G.audio?.play?.('bell_plate', { vol: 0.5 });
    this.pops.show(`+${count(Math.round(worth / 10) * 10)}`, 1, head);
    if (this.run > 1 && this.run <= TOP) this.pops.show(`x${this.mult}`, -1, this.run === TOP);
  }
  add(v) {
    this.points += Math.round(v / 10) * 10;
    this._show();
  }
  update(dt) {
    const P = this.G.player;
    if (P.hp < this.hp - 0.5) {
      this.scratched = true;
      this.lost = (this.lost || 0) + this.hp - P.hp;
      if (this.run > 1) {
        this.run = Math.max(1, Math.min(this.run, TOP) - 2);
        this.G.audio?.play?.('string_fray', { vol: 0.35 });
        this._show();
      }
    }
    this.hp = P.hp;
    if (!this.run || this.still) return;
    this.left -= dt;
    if (this.left <= 0) {
      if (this.run > 2) this.G.audio?.play?.('mine_off', { vol: 0.35 });
      this.run = 0;
    }
    this._show();
  }
  _show() {
    const { hud } = this.G;
    const on = this.run > 1;
    const bar = on ? Math.ceil((this.left / this.hold) * 24) / 24 : 0;
    const key = `${this.points}/${this.run}/${bar}`;
    if (key === this.shown) return;
    this.shown = key;
    hud.gauge('points', { label: 'Points', text: count(this.points) });
    hud.gauge('run', on ? { label: 'Run', value: Math.max(0, Math.min(1, bar)), text: `x${this.mult}`, warn: bar < 0.3 } : null);
  }
  dispose() {
    for (const f of this.off) f?.();
    this.pops.dispose();
    this.G.hud.gauge('points', null);
    this.G.hud.gauge('run', null);
  }
}

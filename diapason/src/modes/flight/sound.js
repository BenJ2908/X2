// What it sounds like out there: the engine, the air, and the two halves of the station humming one in each ear.
import { clamp, damp, lerp } from '../../core/util.js';

// A B D E F# and up again: every hoop is the next note of the station's own scale
const SCALE = [1, 1.122, 1.335, 1.498, 1.682];
const AIR = { range: 1100, ref: 50, walls: 0 };

export class Sound {
  constructor(F) {
    this.F = F;
    this.A = F.G.audio;
    this.busy = new Map();
    this.k = 0;
    this.l = this.r = 0.3;
    this.A?.need?.([
      'cutter_fire',
      'boost',
      'hull_hit',
      'near_miss',
      'lock_on',
      'lock_warn',
      'coupler_break',
      'hoop',
      'gap_pass',
      'blast',
      'explosion_far',
      'whiz',
      'clapper_throw',
      'metal_crash',
      'goal_done',
    ]);
  }
  start() {
    const A = this.A;
    if (!A) return;
    A.ambience?.({ wind: 0.5 }, 0.8);
    this.engine = A.loop?.('flight-engine', 'engine_cutter', null, { vol: 0, rate: 0.6 });
    this.wind = A.loop?.('flight-wind', 'gap_wind', null, { vol: 0, rate: 1 });
    this.humL = A.loop?.('flight-humL', 'tine_hum', null, { vol: 0, rate: 1, pan: -0.95 });
    this.humR = A.loop?.('flight-humR', 'tine_hum', null, { vol: 0, rate: 1.003, pan: 0.95 });
    this.grind = A.loop?.('flight-scrape', 'hull_scrape', null, { vol: 0, rate: 1 });
    this.grit = this.grinds = 0;
    this.moth = this.fan = null; // only once there is one
  }
  /** Something of ours is against something of theirs, this step. */
  scrape(k) {
    if (this.grinds <= 0) this.one('hull_hit', { vol: 0.5, rate: 1.2, gap: 0.5 });
    this.grinds = 0.1;
    this.grit = Math.max(this.grit, clamp(0.4 + k));
  }
  hoop(streak) {
    const i = Math.max(0, streak - 1) % 10;
    this.one('hoop', { vol: 0.9, rate: SCALE[i % 5] * (i > 4 ? 2 : 1), gap: 0 });
  }
  /** One sound, but never the same one on top of itself. */
  one(name, o = {}) {
    const now = this.F.time;
    const gap = o.gap ?? 0.03;
    if (now - (this.busy.get(name) ?? -9) < gap) return;
    this.busy.set(name, now);
    this.A?.play?.(name, o);
  }
  /** Something large goes by, or we go by it. pan -1 left, 1 right, 0 all round. */
  pass(pan, vol) {
    const s = clamp(this.F.boat.speed / 262);
    this.A?.play?.('gap_pass', { vol: vol * (0.35 + 0.65 * s), pan, rate: 0.7 + 0.45 * s });
  }
  at(name, pos, o = {}) {
    this.A?.at?.(name, pos, { range: 2400, ref: 70, walls: 0, ...o });
  }
  update(dt) {
    const { boat, leg, stage } = this.F;
    const v = boat.vel.length();
    const veil = 1 - stage.veil * 0.6;
    this.k = damp(this.k, 1, 1.5, dt);
    const s = clamp(v / 262, 0, 1.3);
    this.engine?.set({
      vol: (0.34 + 0.3 * boat.boost - 0.12 * boat.brake) * this.k * veil * (this.F.engineK ?? 1),
      rate: lerp(0.62, 1.42, s) + boat.boost * 0.12 - boat.brake * 0.1,
    });
    // near things make the air loud
    this.wind?.set({ vol: (0.1 + 0.55 * s * s + 0.45 * boat.nerve) * this.k * veil, rate: 0.75 + 0.6 * s + 0.3 * boat.nerve });
    // the hum of each tine, louder the nearer it is: the same in both ears is the middle
    const half = (leg?.width || 760) / 2;
    const x = clamp(boat.pos.x / half, -1, 1) * Math.cos(boat.yaw);
    this.l = damp(this.l, clamp(0.5 - x * 0.5) ** 2, 6, dt);
    this.r = damp(this.r, clamp(0.5 + x * 0.5) ** 2, 6, dt);
    this.humL?.set({ vol: this.l * 0.85 * this.k });
    this.humR?.set({ vol: this.r * 0.85 * this.k });
    this.grinds -= dt;
    this.grit = damp(this.grit, this.grinds > 0 ? this.grit : 0, 14, dt);
    this.grind?.set({ vol: this.grit * this.k, rate: 0.85 + 0.35 * s });
    this._others(veil);
  }
  /** The nearest moth, and the fan in the second coupler: each has one loop, which goes to whichever is closest. */
  _others(veil) {
    const { foes, boat, piece } = this.F;
    let near = null;
    let best = 1000;
    for (const f of foes.list) {
      if (f.kind !== 'moth' || f.st === 'gone' || f.st === 'down') continue;
      const d = f.pos.distanceTo(boat.pos);
      if (d < best) [near, best] = [f, d];
    }
    if (near && !this.moth) this.moth = this.A?.loop?.('flight-moth', 'moth_engine', near.pos, { vol: 0, ...AIR });
    this.moth?.set(near ? { vol: 1 * veil, pos: near.pos } : { vol: 0 });
    const fan = piece?.fans?.[0]?.it;
    if (fan && !this.fan) this.fan = this.A?.loop?.('flight-fan', 'fan_chop', fan, { vol: 0, ...AIR });
    this.fan?.set(fan ? { vol: 1.2 * veil, pos: fan } : { vol: 0 });
  }
  stop() {
    for (const l of [this.engine, this.wind, this.humL, this.humR, this.grind, this.moth, this.fan]) l?.stop?.(0.35);
    this.moth = this.fan = null;
    this.A?.ambience?.(null, 0.6);
  }
}

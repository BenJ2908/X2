// What it sounds like out there: the engine, the air, and the two halves of the station humming one in each ear.
import { clamp, damp, lerp } from '../../core/util.js';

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
    this.wind = A.loop?.('flight-wind', 'wind_curtain', null, { vol: 0, rate: 1 });
    this.humL = A.loop?.('flight-humL', 'string_hum', null, { vol: 0, rate: 0.5, pan: -0.95 });
    this.humR = A.loop?.('flight-humR', 'string_hum', null, { vol: 0, rate: 0.5, pan: 0.95 });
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
    this.A?.play?.('near_miss', { vol: vol * (0.35 + 0.65 * s), pan, rate: 0.55 + 0.4 * s + Math.random() * 0.08 });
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
    this.humL?.set({ vol: this.l * 0.75 * this.k, rate: 0.5 });
    this.humR?.set({ vol: this.r * 0.75 * this.k, rate: 0.502 });
  }
  stop() {
    for (const l of [this.engine, this.wind, this.humL, this.humR]) l?.stop?.(0.35);
    this.A?.ambience?.(null, 0.6);
  }
}

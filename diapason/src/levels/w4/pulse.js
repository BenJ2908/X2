// The proving pulse. Every seventy-five seconds the station clears its throat: lamps run down the hull toward you, a tone climbs
// through your boots, and then a wave goes over the plating from one end to the other. Be under something.
import * as THREE from 'three';
import T from '../../story/lines/w4.js';
import { clamp } from '../../core/util.js';
import { teller } from '../../story/say.js';
import { LampRun } from '../../gfx/decks/works.js';
import { Bank } from './bank.js';
import { LEES, LOCK, ground, leeAt, loose, point, sheltered } from './map.js';
import { LENSES } from './place.js';
import { Curtain, bend, lift, rattle } from './slates.js';

export const EVERY = 75;
const LAMPS = 10; // seconds of warning
const SWEEPS = [2.6, 2.2, 1.8, 1.4, 1.1, 0.9]; // ten seconds of lamps, faster and faster
export const FROM = -118;
const TO = 118;
const WIDE = 18; // metres of lamps lit at once
export const FAST = 25; // metres a second
const REACHES = 1.6; // how far into its own sound the wave is when it reaches your ears

export class Pulse {
  constructor(S, L, W) {
    Object.assign(this, { S, L, W, G: L.G, next: null, phase: 'rest', t: 0, front: FROM, count: 0 });
    this.lamps = new LampRun(L, { at: LENSES, dir: [0, 0, 1], width: WIDE, power: 30 });
    this.curtain = new Curtain(L);
    this.bank = new Bank(L);
    this.slow = teller(S, T.pulse_idle, 6);
    this.dir = new THREE.Vector3(0, 0, 1);
    L.add(this);
  }
  /** Start the clock. */
  start(first = EVERY) {
    this.next = first;
  }
  stop() {
    this.next = null;
    if (this.phase === 'lamps') this._rest();
  }
  /** One now, whatever the clock says. o: { lead: seconds of warning (10), big: the last one, sec }. Resolves when it is past. */
  call(o = {}) {
    this.lead = o.lead || LAMPS;
    this.big = !!o.big;
    this.front = FROM;
    this.phase = 'lamps';
    this.t = 0;
    this.sweep = this.lap = -1;
    this.warned = this.told = this.climb = false;
    this.count++;
    this.G.audio?.play?.('pulse_warn');
    if (this.big) this._scatter();
    this._run();
    return this.S.until(() => this.phase === 'rest');
  }
  /** There is a door between you and it now: let it be sec seconds north of z, and stop counting. */
  hurry(z, sec) {
    if (this.phase === 'lamps') {
      this.t = this.lead;
      this._warn();
    }
    this.front = Math.max(this.front, z - FAST * sec);
  }
  update(dt) {
    if (this.G.state !== 'play') return;
    if (this.blown) this._settle(dt);
    if (this.phase === 'rest') {
      if (this.next === null) return;
      this.next -= dt;
      if (this.next <= LAMPS) {
        this.next += EVERY;
        this.call();
      }
      return;
    }
    if (this.next !== null) this.next -= dt;
    this.t += dt;
    if (this.phase === 'lamps') this._warn();
    else this._wave(dt);
    if (this.big && this.phase !== 'rest') this.bank.at(this.off);
  }
  /** Where it is now, in metres on the same line, long before it gets to this end of the hull. */
  get off() {
    return this.phase === 'lamps' ? FROM - FAST * (this.lead - this.t) : this.front;
  }
  // ---- lamps ------------------------------------------------------------------------------------------------------------------
  _warn() {
    const P = this.G.player;
    const left = this.lead - this.t;
    this._run();
    if (!this.warned && left < 7) {
      this.warned = true;
      if (!this.big) this._scatter();
    }
    if (!this.told && left < 4.2 && !sheltered(P.pos)) {
      this.told = true;
      if (this.count > 1 && !this.big && this.W.voice()) this.slow();
    }
    if (left > 0) return;
    this.phase = 'wave';
    this.front = FROM;
    this.heard = false;
    this.caught = new Set();
    this.lamps.run(-1);
    this.L.backdrop.pulse?.(1);
  }
  /** Which sweep it is on, and how far along: the last ten seconds are always the same. */
  _run() {
    const wait = Math.max(0, this.lead - LAMPS);
    let t = Math.max(0, this.t - wait);
    if (!this.climb && this.t >= wait) this.climb = this.G.audio?.play?.('pulse_climb') || true;
    // the last one lights the lamps on the far roofs as well, all the way
    this.L.backdrop.pulse?.(this.big ? clamp(this.t / this.lead, 0.01, 1) : Math.min(1, t / LAMPS));
    // the roof can feel it coming before you can
    rattle((this.big ? 0.007 + 0.02 * (this.t / this.lead) ** 2 : 0) + 0.012 * (t / LAMPS) ** 3, this.t);
    if (this.t < wait) return this._idle();
    this.lamps.o.width = WIDE;
    let i = 0;
    while (i < SWEEPS.length - 1 && t > SWEEPS[i]) t -= SWEEPS[i++];
    if (i !== this.sweep) {
      this.sweep = i;
      this.G.audio?.play?.('pulse_tick', { rate: 1 + i * 0.06, vol: 0.7 + i * 0.06 });
    }
    this.lamps.run(Math.min(0.999, t / SWEEPS[i]));
  }
  /** More than ten seconds to go: they run, but they do not hurry. For the last wave of all every lamp on the hull lights at once first. */
  _idle() {
    const { lamps } = this;
    const t = (this.t - (this.big ? 1.6 : 0)) / 2.5;
    lamps.o.width = t < 0 ? 900 : WIDE;
    lamps.run(t < 0 ? 0.999 : clamp(t % 1, 0.001, 0.999));
    const lap = Math.floor(t);
    if (lap === this.lap || t < 0) return;
    this.lap = lap;
    this.G.audio?.play?.('lamp_run', { vol: 1 });
  }
  _rest() {
    this.phase = 'rest';
    rattle(0, 0);
    this.curtain.show(0);
    this.bank.at(null);
    this.lamps.run(-1);
    this.L.backdrop.pulse?.(0);
    lift(FROM, 0);
  }
  // ---- the wave ---------------------------------------------------------------------------------------------------------------
  /** Where the front is at this x: it is not a ruler. */
  at(x) {
    return this.front + bend(x);
  }
  _wave(dt) {
    const P = this.G.player;
    const was = this.at(P.pos.x);
    this.front += FAST * dt;
    lift(this.front, this.big ? 0.75 : 0.5, this.big ? 22 : 13);
    rattle(this.big ? 0.03 : 0.012, this.t);
    this.curtain.show(this.big ? 9 : 4.5);
    // and the lamps with it
    this.lamps.run(Math.min(0.999, Math.max(0.001, (this.front - this.lamps.lo) / (this.lamps.hi - this.lamps.lo))));
    const now = this.at(P.pos.x);
    if (!this.heard && now > P.pos.z - FAST * REACHES) {
      this.heard = true;
      this.G.audio?.play?.(this._safe(P.pos) ? 'pulse_lee' : 'pulse_wave');
    }
    const d = P.pos.z - now;
    if (d > 0 && d < 40) P.shake(0.018 * (1 - d / 40) ** 2);
    if (was < P.pos.z && now >= P.pos.z) this._over(P);
    this._catch();
    if (this.front > TO) this._rest();
  }
  _over(P) {
    P.shake(this.big ? 0.9 : 0.45);
    if (P.dead || this.W.suit.home || this._safe(P.pos)) return;
    const from = { x: P.pos.x, y: P.pos.y, z: P.pos.z - 4 };
    P.vel.set(P.vel.x * 0.4, 8.2, 4);
    P.wind.set(0, 0, 8.5);
    this.blown = true;
    this.G.fx?.flashScreen?.(0.35);
    // it knocks you about and leaves you standing. All but the last one: there is nowhere to stand in the last one
    const dmg = this.big ? 9999 : Math.min(26, P.hp + P.shield - 4);
    if (!this.gentle) P.hurt({ dmg, from, kind: 'wave' });
    if (!this.big) this.onThrown?.();
  }
  /** In a lee, indoors, off the ground, or on plates that are bolted down. The last one takes the lees as well. */
  _safe(p) {
    if (this.big) return p.z > LOCK.z - 0.2 && Math.abs(p.x) < 4;
    return sheltered(p) || loose(p.x, p.z) < 0.15;
  }
  /** It carries you while you are in the air, and lets go when you land. */
  _settle(dt) {
    const { wind, grounded } = this.G.player;
    wind.multiplyScalar(Math.exp(-dt * (grounded ? 5 : 0.4)));
    if (wind.lengthSq() > 0.04) return;
    wind.set(0, 0, 0);
    this.blown = false;
  }
  /** Anybody else it finds standing about. */
  _catch() {
    for (const e of [...this.L.actors]) {
      if (this.caught.has(e) || e.pos.z > this.at(e.pos.x)) continue;
      this.caught.add(e);
      if (e.team === 'crew' || e.down || e.dead || this._safe(e.pos)) continue;
      const by = this.G.player;
      e.hurt({ dmg: e.spec?.boss ? 60 : 400, dir: this.dir, push: 9, fall: 'fling', blast: true, kind: 'wave', by });
    }
  }
  /** Empties know what the lamps mean. They run for the lees too, and are very polite about it. */
  _scatter() {
    const free = LEES.map((l) => ({ l, n: 0 }));
    for (const e of this.L.actors) {
      if (e.team === 'crew' || e.down || e.dead || !e.job || e.spec?.boss || e.kind === 'stopper' || e.kind === 'damper') continue;
      if (Math.random() < 0.25 && !this.big) continue; // somebody always thinks they have time
      free.sort((a, b) => dist(e, a.l) + a.n * 6 - (dist(e, b.l) + b.n * 6));
      const f = free[0];
      if (dist(e, f.l) > (this.big ? 70 : 34)) continue;
      const [x, , z] = point(f.l[0], f.l[1], f.l[2], [(f.n % 3) * 0.8 - 0.8, 0, 0.1]);
      f.n++;
      e.job.start('lee', this._shelter(e, { x, y: ground(x, z), z }));
    }
  }
  *_shelter(e, p) {
    yield Math.random() * 0.8;
    yield* e.go(p, { run: true, near: 0.5, sec: 9 });
    if (leeAt(e.pos)) e.crouch = 1;
    yield () => this.phase === 'rest' || this.at(e.pos.x) > e.pos.z + 6;
    yield 0.5 + Math.random();
    e.crouch = 0;
  }
}
const dist = (e, l) => Math.hypot(e.pos.x - l[0], e.pos.z - l[1]);

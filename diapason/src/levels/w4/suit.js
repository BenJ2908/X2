// The suit: what you weigh out here, what you breathe, and the line that fetches you back.
import * as THREE from 'three';
import T from '../../story/lines/w4.js';
import { teller } from '../../story/say.js';
import { AIR, DECK, EDGE, LOCK, MAST_AT, RAIL, ground, out } from './map.js';

/** Seconds of air. The posts are never more than half that apart. */
export const FULL = 120;
const LOW = 30;
const LIGHT = 0.35;
const SLOW = 11.5;
const REACH = 2.1; // how near a post you have to stand
const PLATFORM = 3.4; // half the platform of the mast: there the hose reaches everywhere, for nobody up there has time to go for air

export class Suit {
  constructor(S, L, W) {
    Object.assign(this, { S, L, W, G: L.G, on: false, air: FULL, line: true, away: null, free: false });
    this.safe = new THREE.Vector3(0, ground(0, 66) + 0.05, 66);
    this.t = 0;
    this.shown = -1;
    this.low = teller(S, T.plain_air, 12);
    this.pulled = teller(S, T.tether_wrong, 5);
    L.add(this);
  }
  wear(on = true) {
    this.on = on;
    this.air = FULL;
    this.shown = -1;
    if (!on) this.G.hud.gauge('air', null);
  }
  /** Out of the lock, under the sky. */
  get outside() {
    return !this.L.inZone('house', this.G.player.pos);
  }
  update(dt) {
    const P = this.G.player;
    if (this.G.state !== 'play' || P.dead) return;
    const outside = this.outside;
    if (!this.away) P.gravity = outside ? LIGHT : 1;
    // nothing falls very fast out here: you may step off the mast, and everybody should
    if (outside && P.vel.y < -SLOW) P.vel.y = -SLOW;
    if (this.on) this._breathe(dt, P, outside && !this.free);
    this._line(dt, P);
  }
  _breathe(dt, P, spend) {
    const was = this.air;
    const post = this._post(P.pos);
    if (post || !spend) this.air = Math.min(FULL, this.air + dt * (post ? 60 : 24));
    else this.air = Math.max(0, this.air - dt);
    if (post && !this.line) this._rewind();
    if (post && !this.filling && was < FULL - 4) this.G.audio?.play?.('air_fill');
    this.filling = !!post;
    if (was > LOW && this.air <= LOW) this._warn();
    if (!this.air && (this.t -= dt) < 0) {
      this.t = 1;
      P.hurt({ dmg: 8, kind: 'air' });
    }
    const v = Math.round((this.air / FULL) * 100);
    if (v === this.shown) return;
    this.shown = v;
    this.G.hud.gauge('air', { label: 'AIR', value: v / 100, warn: v < 26 });
  }
  _post({ x, y, z }) {
    if (y > DECK - 0.5) return Math.max(Math.abs(x - MAST_AT.x), Math.abs(z - MAST_AT.z)) < PLATFORM;
    return AIR.some((a) => Math.hypot(x - a[0], z - a[1]) < REACH);
  }
  _warn() {
    this.G.audio?.play?.('oxygen_low');
    if (this.W.voice()) this.low();
    const again = () => {
      if (this.air > LOW || this.G.player.dead) return;
      this.G.audio?.play?.('oxygen_low');
      if (this.W.voice()) this.low();
      if (this.air > 2) this.S.wait(this.air > 14 ? 12 : 8).then(again);
    };
    this.S.wait(13).then(again);
  }
  // ---- the line ---------------------------------------------------------------------------------------------------------
  /** Past the last of the plates there is nothing holding you. The line does, once; a post winds it back in. */
  _line(dt, P) {
    if (this.away) return this._adrift(dt, P);
    const k = out(P.pos.x, P.pos.z);
    if (k > EDGE && this.outside) {
      this.away = { t: 0, from: null, dir: new THREE.Vector3(P.pos.x, 0, P.pos.z).normalize() };
      return;
    }
    if (!P.grounded || k > RAIL - 0.02 || (this.tick = (this.tick || 0) - dt) > 0) return;
    this.tick = 0.3;
    this.safe.copy(P.pos);
  }
  _adrift(dt, P) {
    const a = this.away;
    a.t += dt;
    P.gravity = 0;
    if (!a.from) {
      P.vel.x = a.dir.x * 4.5;
      P.vel.z = a.dir.z * 4.5;
      P.vel.y = Math.max(P.vel.y, 1.1);
      P.wind.set(0, 0, 0);
      if (a.t < 1.25) return;
      if (!this.line && !this.G.touring) {
        if (a.t > 3.4) P.hurt({ dmg: 9999, kind: 'fall' });
        return;
      }
      this.line = false;
      a.from = P.pos.clone();
      a.t = 0;
      P.frozen = true;
      P.shake(0.7);
      P.kick(-3.5, 0);
      this.G.audio?.play?.('clamp_release');
      this.G.audio?.play?.('string_pluck', { rate: 0.6 });
      return;
    }
    // home again, over the top
    const k = Math.min(1, a.t / 1.5);
    const e = k * k * (3 - 2 * k);
    P.pos.lerpVectors(a.from, this.safe, e);
    P.pos.y += Math.sin(Math.PI * e) * 2.6;
    P.vel.set(0, 0, 0);
    if (k < 1) return;
    P.frozen = false;
    this.away = null;
    this.G.audio?.play?.('land');
    this.S.wait(0.8).then(() => this.pulled());
  }
  _rewind() {
    this.line = true;
    this.G.audio?.play?.('crank');
  }
  /** Inside, with the door shut behind you. */
  get home() {
    return this.G.player.pos.z > LOCK.z + 1 && !this.outside;
  }
}

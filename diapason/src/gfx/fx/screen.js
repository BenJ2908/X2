// Things that happen to the picture as a whole: a ripple, a flash, a wash of colour. All of it eases, none of it strobes.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';

const RIPPLES = 3;
const FLASH_GAP = 0.34; // no more than three flashes a second

export class Screen {
  constructor(G) {
    this.G = G;
    this.list = Array.from({ length: RIPPLES }, () => ({ t: 1, life: 1, x: 0.5, y: 0.5, k: 0, reach: 1 }));
    this.flash = 0;
    this.sinceFlash = 9;
    this.wash = { t: 1, life: 1, in: 0.1, k: 0, r: 1, g: 1, b: 1 };
    this.base = null;
    this._v = new THREE.Vector3();
    this.split = 0;
  }
  get calm() {
    return !!this.G.settings?.reduce;
  }
  get u() {
    return this.G.engine.post.u;
  }

  /** A ripple across the picture from (x, y), 0..1 with y up. strength 1 is a big one. */
  pulse(x = 0.5, y = 0.5, strength = 0.5, o = {}) {
    if (this.calm || strength < 0.02) return;
    let s = this.list[0];
    for (const q of this.list) if (q.t / q.life > s.t / s.life) s = q;
    if (s.t < s.life && s.k * (1 - s.t / s.life) > strength) return;
    s.t = 0;
    s.life = o.life ?? 0.55;
    s.reach = o.reach ?? 1.25;
    s.x = x;
    s.y = y;
    s.k = Math.min(strength, 1.6);
    this.split = Math.max(this.split, strength * 0.0035);
  }
  /** The same, from a point in the world. Weaker with distance, and nothing if it is behind you. */
  pulseAt(x, y, z, strength, reach = 14) {
    const c = this.G.engine.camera;
    const v = this._v.set(x, y, z);
    const d = v.distanceTo(c.position);
    const k = strength * clamp(1.15 - d / reach);
    if (k < 0.03) return;
    v.applyMatrix4(c.matrixWorldInverse);
    if (v.z > -0.2) {
      if (d < 2.5) this.pulse(0.5, 0.35, k * 0.7);
      return;
    }
    v.applyMatrix4(c.projectionMatrix);
    if (Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6) this.pulse(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, k);
  }
  /** Whiten the picture for a moment. amount 0..1. Returns false if it was refused because the last one was too recent. */
  flashScreen(amount = 0.3) {
    const a = Math.min(amount, this.calm ? 0.05 : 0.8);
    if (this.sinceFlash < FLASH_GAP) return false;
    this.sinceFlash = 0;
    this.flash = Math.max(this.flash, a);
    return true;
  }
  /** Wash the picture with a colour for `sec` seconds: 1,1,1 is no change. fx.tint(null) lets go early. */
  tint(color, amount = 0.5, sec = 1, fadeIn = 0.12) {
    const w = this.wash;
    if (!color) {
      w.t = Math.max(w.t, w.life - 0.3);
      return;
    }
    w.r = color[0];
    w.g = color[1];
    w.b = color[2];
    w.k = amount * (this.calm ? 0.5 : 1);
    w.t = 0;
    w.life = sec;
    w.in = Math.min(fadeIn, sec * 0.4);
    this.base ??= this.u.gain.value.clone();
  }

  update(dt) {
    const u = this.u;
    let best = null;
    let top = 0;
    for (const s of this.list) {
      if (s.t >= s.life) continue;
      s.t += dt;
      const k = Math.min(1, s.t / s.life);
      const e = s.k * (1 - k) * (1 - k);
      if (e > top) {
        top = e;
        best = s;
      }
    }
    if (best) {
      const k = Math.min(1, best.t / best.life);
      u.ring.value.set(best.x, best.y, (1 - Math.pow(1 - k, 1.7)) * best.reach, top);
      this.rippled = true;
    } else if (this.rippled) {
      u.ring.value.w = 0;
      this.rippled = false;
    }
    this.sinceFlash += dt;
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * (0.6 + this.flash * 9));
      u.flash.value = this.flash * this.flash * 1.4 + this.flash * 0.15;
    }
    if (this.split > 0) {
      this.split = Math.max(0, this.split - dt * 0.012);
      u.ca.value = this.split;
    }
    this._wash(dt);
  }
  _wash(dt) {
    if (!this.base) return;
    const w = this.wash;
    const g = this.u.gain.value;
    w.t += dt;
    if (w.t >= w.life) {
      g.copy(this.base);
      this.base = null;
      return;
    }
    const k = w.k * Math.min(1, w.t / w.in) * (1 - Math.pow(Math.max(0, (w.t - w.in) / (w.life - w.in)), 2));
    g.setRGB(this.base.r * (1 + (w.r - 1) * k), this.base.g * (1 + (w.g - 1) * k), this.base.b * (1 + (w.b - 1) * k));
  }
  clear() {
    for (const s of this.list) s.t = s.life;
    const u = this.u;
    u.ring.value.w = 0;
    u.flash.value = 0;
    if (this.split) u.ca.value = 0;
    this.flash = this.split = 0;
    if (this.base) u.gain.value.copy(this.base);
    this.base = null;
  }
}

// Looking down the long reed's telescope: magnification, the slow wander of a heavy gun, and the breath that stills it.
// The wander moves the player's own view, so what the cross-hairs say is where the shot goes.
import { clamp, damp, noise1 } from '../../core/util.js';

const WIDE = Math.tan((39 * Math.PI) / 180);
const AIM_K = 0.52; // player.js already slows the look by this when aiming

export class Scope {
  constructor(W) {
    this.W = W;
    this.on = false;
    this.power = 0; // which of def.fov
    this.breath = 1;
    this.winded = 0;
    this.amp = 0;
    this.x = this.y = 0;
    this.t = 0;
    this.steady = false;
  }
  reset() {
    this.on = this.steady = false;
    this.breath = 1;
    this.winded = this.amp = 0;
    this.x = this.y = 0;
  }
  /** How much slower to look around, on top of what aiming does. */
  get lookK() {
    if (!this.on) return 1;
    const half = (this.W.G.engine.camera.fov * Math.PI) / 360;
    return Math.max(0.1, Math.tan(half) / WIDE / AIM_K);
  }
  update(dt, def) {
    const { W } = this;
    const { G } = W;
    const P = G.player;
    const I = G.input;
    const on = !!def?.scope && P.aiming > 0.82 && W.up;
    if (on !== this.on) {
      this.on = on;
      this.power = 0;
      G.snapCamera?.();
      if (on) G.audio?.play?.('scope');
    }
    if (def) P.zoom = on ? (G.settings.fov || 78) - def.fov[this.power] : def.zoom;
    this.steady = on && I.down('sprint') && this.breath > 0 && this.winded <= 0;
    if (this.steady) this.breath = Math.max(0, this.breath - dt / def.breath);
    else this.breath = Math.min(1, this.breath + dt / 2.6);
    if (this.steady && this.breath <= 0) this.winded = 1.6;
    this.winded = Math.max(0, this.winded - dt);
    this._wander(dt, on, def, P);
  }
  /** Wheel, or next and previous: nearer and wider. */
  step() {
    const { G } = this.W;
    this.power = 1 - this.power;
    G.audio?.play?.('click', { vol: 0.5, rate: this.power ? 0.9 : 1.1 });
  }
  _wander(dt, on, def, P) {
    const { settings } = this.W.G;
    this.t += dt;
    let want = 0;
    if (on) {
      const body = P.crouched ? 0.6 : 1;
      const feet = 1 + clamp((P.speed || 0) / 2) * 1.6;
      const lungs = this.steady ? 0.1 : this.winded > 0 ? 1.7 : 1;
      // radians. About a man's shoulders across at two hundred metres
      want = 0.0034 * def.sway * body * feet * lungs * (settings.reduce ? 0.5 : 1);
    }
    this.amp = damp(this.amp, want, this.steady ? 7 : 3, dt);
    const { t } = this;
    const x = this.amp * (Math.sin(t * 0.83) * 0.8 + noise1(t * 1.4, 21) * 0.7);
    const y = this.amp * (Math.sin(t * 1.61 + 0.7) * 0.6 + noise1(t * 1.2, 33) * 0.6);
    P.yaw += x - this.x;
    P.pitch = clamp(P.pitch + y - this.y, -1.5, 1.5);
    this.x = x;
    this.y = y;
  }
}

// Cutscene camera: eases along a list of keys while the world carries on underneath.
import * as THREE from 'three';
import { clamp, smooth } from '../core/util.js';

const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

export class Cine {
  constructor(G) {
    this.G = G;
    this.run = null;
  }
  reset() {
    if (this.run) this._finish();
    this.held = undefined;
    this.G.cineCam = null; // an ending holds this by hand between its shots
  }
  /**
   * keys: [{ t, pos:[x,y,z], look:[x,y,z], fov, roll, cut }] times in seconds; `cut` jumps instead of gliding.
   * pos/look may also be functions returning {x,y,z}. o: { skip (default true), bars (default true), hold (keep player out after) }
   */
  play(keys, o = {}) {
    if (this.run) this._finish();
    const G = this.G;
    return new Promise((ok) => {
      const P = G.player;
      // a scene that follows a held one hands back what the first one took
      const was = this.held ?? P.active;
      this.held = undefined;
      this.run = { keys, o, t: 0, ok, was };
      P.active = false;
      G.cineCam = this.run;
      G.weapons?.holster?.(true);
      G.hud.letterbox(o.bars !== false, o.skip !== false);
      this._pose();
    });
  }
  /** Jump to the end; lines spoken over the scene are dropped too. */
  skip() {
    const r = this.run;
    if (!r || r.o.skip === false) return;
    this.G.talk.fast = true;
    this.G.talk.skip();
    this._finish();
  }
  _finish() {
    const r = this.run;
    const G = this.G;
    if (!r) return;
    this.run = null;
    G.cineCam = null;
    if (r.o.hold) this.held = r.was;
    else G.player.active = r.was;
    if (G.player.active) G.weapons?.holster?.(false);
    G.hud.letterbox(false);
    r.ok();
  }
  update(dt) {
    const r = this.run;
    if (!r) return;
    r.t += dt;
    // held, and pressed afresh: nobody loses a scene because they were still pressing something when it began
    const I = this.G.input;
    if (I.hit('skip') || !I.down('skip')) r.held = 0;
    else if (r.held !== undefined && (r.held += dt / 0.7) >= 1) return this.skip();
    if (r.t >= r.keys[r.keys.length - 1].t) return this._finish();
    this._pose();
  }
  _pose() {
    const { keys, t } = this.run;
    let i = 0;
    while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
    const a = keys[i];
    const b = keys[Math.min(keys.length - 1, i + 1)];
    const cutB = b.cut || a === b;
    const p0 = a.cut ? a : keys[Math.max(0, i - 1)];
    const p3 = keys[i + 2] && !keys[i + 2].cut ? keys[i + 2] : b;
    let u = clamp((t - a.t) / Math.max(1e-3, b.t - a.t));
    if (keys.length === 2 || (i === 0 && i === keys.length - 2)) u = smooth(u);
    const at = (k, f, q) => {
      const v = k[f];
      const w = typeof v === 'function' ? v() : v;
      return Array.isArray(w) ? w[q] : [w.x, w.y, w.z][q];
    };
    const mix = (f) => [0, 1, 2].map((q) => (cutB ? at(a, f, q) : cr(at(p0, f, q), at(a, f, q), at(b, f, q), at(p3, f, q), u)));
    const cam = this.G.engine.camera;
    const m = this._m || (this._m = new THREE.Matrix4());
    const e = this._e || (this._e = new THREE.Vector3());
    const l = this._l || (this._l = new THREE.Vector3());
    e.fromArray(mix('pos'));
    l.fromArray(mix('look'));
    m.lookAt(e, l, cam.up);
    cam.position.copy(e);
    cam.quaternion.setFromRotationMatrix(m);
    const ra = a.roll || 0;
    const roll = cutB ? ra : ra + ((b.roll || 0) - ra) * u;
    if (roll) cam.rotateZ(roll);
    const fa = a.fov || 50;
    this.G.engine.setFov(cutB ? fa : fa + ((b.fov || fa) - fa) * u);
  }
}

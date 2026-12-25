// Where the player's head is. A View that knows the places to stand at the strike desk, and lets you turn your head at any of them.
import * as THREE from 'three';
import { View } from '../common.js';
import { clamp, damp } from '../../core/util.js';

// In the desk's own axes: [eye], [what it looks at], view angle. The second row is for a phone held upright.
const STANDS = {
  keys: [[[-1.26, 1.62, 0.5], [0.12, 1.12, -0.14], 58], [[-1.36, 1.66, 0.52], [-0.02, 0.98, -0.12], 62]],
  glass: [[[0.12, 1.58, 0.74], [0.02, 1.03, -0.05], 46], [[0.1, 1.64, 0.95], [0.02, 1.03, -0.05], 50]],
  stop: [[[0.05, 1.52, 0.66], [0, 1.05, 0], 42], [[0.05, 1.56, 0.8], [0, 1.05, 0], 46]],
  lever: [[[0, 1.74, 0.74], [0, 1.3, -0.5], 58], [[0, 1.78, 0.86], [0, 1.26, -0.42], 60]],
  tea: [[[-0.2, 1.52, 0.52], [-0.33, 1.05, 0.06], 34], [[-0.24, 1.6, 0.62], [-0.34, 1.05, 0.06], 38]],
  window: [[[0, 1.74, 0.76], [0, 1.84, -12], 48], [[0, 1.74, 0.76], [0, 1.9, -12], 52]],
  moon: [[[0, 1.8, 0.62], [0, 1.74, -12], 12], [[0, 1.8, 0.62], [0, 1.74, -12], 13]],
  far: [[[0, 1.74, 0.62], [0, 1.74, -12], 26], [[0, 1.74, 0.62], [0, 1.74, -12], 30]],
  yoke: [[[0.12, 1.62, 0.62], [0, 1.08, -0.2], 50], [[0.12, 1.68, 0.78], [0, 1.08, -0.2], 54]],
  kneel: [[[0.09, 0.96, 0.98], [0.02, 0.735, 0.14], 38], [[0.09, 1.0, 1.16], [0.02, 0.735, 0.14], 46]],
  whole: [[[0, 1.2, 4.6], [0, 1.27, -12], 50], [[0, 1.2, 5.4], [0, 1.27, -12], 58]],
  lyre: [[[0.02, 1.76, 0.78], [0, 1.34, -0.3], 54], [[0.02, 1.8, 0.9], [0, 1.34, -0.3], 58]],
};
const _q = new THREE.Quaternion();
const _y = new THREE.Vector3(0, 1, 0);
const _x = new THREE.Vector3(1, 0, 0);
const _p = new THREE.Vector3();
const _l = new THREE.Vector3();

export class Eyes extends View {
  constructor(G, desk) {
    super(G);
    this.desk = desk;
    this.fy = this.fp = 0; // how far the head is turned from where the stand looks
    this.name = '';
    this.still = 9;
    this.sway = 0.7;
  }
  /** Go and stand somewhere. Coming back to the same place just straightens the head; somebody who is looking elsewhere is left to it. */
  stand(name, sec = 0.8) {
    this.name = name;
    this.aspect = innerWidth / innerHeight;
    const k = clamp((1.25 - this.aspect) / 0.7);
    const [a, b] = STANDS[name];
    const mix = (i, out) => this.desk.point(a[i][0] + (b[i][0] - a[i][0]) * k, a[i][1] + (b[i][1] - a[i][1]) * k, a[i][2] + (b[i][2] - a[i][2]) * k, out);
    this.settle = this.still > 1.2;
    return this.to(mix(0, _p), mix(1, _l), a[2] + (b[2] - a[2]) * k, sec);
  }
  back(sec) {
    this.settle = true;
    this.name = '';
    return super.back(sec);
  }
  /** Turn the head: radians to the left and up. */
  turn(dy, dp) {
    this.fy = clamp(this.fy + dy, -2.7, 2.7);
    this.fp = clamp(this.fp + dp, -1.2, 1.5);
    this.still = 0;
    this.settle = false;
  }
  update(dt) {
    if (this.name && this.t >= 1 && Math.abs(innerWidth / innerHeight - this.aspect) > 0.04) this.stand(this.name, 0.25);
    super.update(dt);
    this.still += dt;
    if (this.settle) {
      this.fy = damp(this.fy, 0, 5, dt);
      this.fp = damp(this.fp, 0, 5, dt);
      if (Math.abs(this.fy) + Math.abs(this.fp) < 0.002) this.fy = this.fp = 0;
    }
    if (this.fy || this.fp) {
      const c = this.G.engine.camera;
      _l.set(0, 0, -1).applyQuaternion(c.quaternion);
      const pitch = Math.asin(clamp(_l.y, -1, 1));
      const fp = clamp(pitch + this.fp, -1.35, 1.3) - pitch;
      c.quaternion.premultiply(_q.setFromAxisAngle(_y, this.fy)).multiply(_q.setFromAxisAngle(_x, fp));
    }
  }
}

// The muffler's door: a model of its own that the left hand carries. In front while the actor is on guard, aside to shoot.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { damp, lerp } from '../../core/util.js';
import { SHIELD } from '../looks/quiet.js';
import { writeMatrix } from './held.js';
import { Frame, Loose } from './loose.js';
import { turnFrom, turnTo } from './skeleton.js';

const made = [];
const model = (detail) => {
  if (made[detail]) return made[detail];
  const b = new ModelBuilder({ detail });
  SHIELD.build(b);
  return (made[detail] = b.geometry());
};
const HALF = SHIELD.size.map((v) => v / 2);
/** [right, up, forward, yaw to the left, lean back, roll] of its middle. */
const UP = [-0.07, 1.03, 0.5, 0.05, 0.05, 0];
const ASIDE = [-0.62, 0.98, 0.2, 1.15, 0.02, 0.06];
const HANDLE = [0, 0, 0.13];

export class Shield {
  constructor(b) {
    this.b = b;
    this.mesh = new THREE.Mesh(model(b.detail), (b.heldMat ||= b.G.engine.mats.actor(b.u, {})));
    this.mesh.matrixAutoUpdate = false;
    this.mesh.frustumCulled = false;
    b.root.add(this.mesh);
    this.P = new Float32Array(3);
    this.R = new Float32Array(9);
    this.up = 1;
    this.kick = this.kickV = 0;
    this.stray = null;
    this.hand = new Float32Array(3);
    this.grip = { w: 1, R: new Float32Array(9) };
    this.box = { part: 'shield', P: this.P, R: this.R, h: HALF, off: false };
  }
  /** How it was struck: a knock back, harder when it is nearly done for. */
  hit(k) {
    this.kickV += 2.2 + 2.4 * k;
  }
  /** Once per frame, before the arms. */
  place(dt) {
    if (this.stray) return;
    const { b, P, R } = this;
    this.up = damp(this.up, b.actor?.guard === false ? 0 : 1, 9, dt);
    for (let t = dt; t > 0; t -= 0.012) {
      const h = Math.min(t, 0.012);
      this.kickV += (-this.kick * 150 - this.kickV * 15) * h;
      this.kick += this.kickV * h;
    }
    const u = this.up;
    const g = b.gait;
    const bob = g.walk * Math.sin(g.phase * Math.PI * 4) * 0.014;
    const low = b.sk.P[1] - b.hipH;
    P[0] = lerp(ASIDE[0], UP[0], u) + b.sk.P[0];
    P[1] = Math.max(lerp(ASIDE[1], UP[1], u) + low * 0.75 + bob, 0.78);
    P[2] = -lerp(ASIDE[2], UP[2], u) + b.sk.P[2] + this.kick * 0.1;
    turnFrom(
      R,
      0,
      -1,
      -lerp(ASIDE[4], UP[4], u) - this.kick * 0.22,
      lerp(ASIDE[3], UP[3], u) + this.kick * 0.1,
      lerp(ASIDE[5], UP[5], u) + g.walk * 0.03 * Math.sin(g.phase * 6.283),
    );
    // the hand closes round the rope behind it
    const S = b.limbs.L;
    for (let k = 0; k < 3; k++) {
      const o = k * 3;
      this.hand[k] = P[k] + R[o] * (HANDLE[0] - 0.03) + R[o + 1] * HANDLE[1] + R[o + 2] * HANDLE[2];
    }
    turnTo(this.grip.R, 0, R[1] * 0.2 - R[2] * 0.98, R[4] * 0.2 - R[5] * 0.98, R[7] * 0.2 - R[8] * 0.98, R[0], R[3], R[6], S.handRest);
    for (let k = 0; k < 3; k++) this.hand[k] += R[k * 3 + 2] * 0.09;
    writeMatrix(this.mesh.matrix, P, R);
  }
  /** Let go of during a fall, which then owns it. */
  drop(fall) {
    if (this.stray) return;
    this.box.off = true;
    const l = (fall.shield = this._loose(0.1));
    l.push((Math.random() - 0.5) * 0.4, 0.1, -0.5, -0.5 - Math.random() * 0.6, 0, 0);
  }
  /** Shot off the arm: it falls by itself and stays in the world. */
  break(hit) {
    if (this.stray) return;
    const { b } = this;
    this.box.off = true;
    const l = this._loose(0);
    const f = new Frame(b, b.actor);
    const d = hit?.dir;
    const x = d ? f.c * d.x - f.s * d.z : 0;
    const z = d ? f.s * d.x + f.c * d.z : 0.5;
    l.push(x * 0.8 - 0.5, 1.6, z * 0.8, z * 1.5, 1.5, -1.2);
    this.stray = l;
    this.frame = f;
    (b.root.parent || b.root).add(this.mesh);
  }
  _loose(wait) {
    const l = new Loose(HALF, 2, 0.16);
    l.start(...this.P, this.R);
    l.wait = wait;
    return l;
  }
  update(dt) {
    const { stray: l, frame: f } = this;
    if (!l || l.still) return;
    for (let t = Math.min(dt, 0.2); t > 0; t -= 1 / 90) l.step(1 / 90, f);
    // out in the world now
    const { c, s } = f;
    const { R, x } = l;
    for (let k = 0; k < 3; k++) {
      this.R[k] = c * R[k] + s * R[6 + k];
      this.R[3 + k] = R[3 + k];
      this.R[6 + k] = -s * R[k] + c * R[6 + k];
    }
    this.P[0] = f.ox + c * x[0] + s * x[2];
    this.P[1] = f.oy + x[1];
    this.P[2] = f.oz - s * x[0] + c * x[2];
    writeMatrix(this.mesh.matrix, this.P, this.R);
  }
  lie(piece, off) {
    for (let k = 0; k < 3; k++) this.P[k] = piece.x[k] - off[k];
    writeMatrix(this.mesh.matrix, this.P, piece.R);
  }
  dispose() {
    this.mesh.removeFromParent();
  }
}

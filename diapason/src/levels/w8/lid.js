// The lid of the lung: something to stand on that goes up eleven metres and comes down again. What lies on it goes with it: iron, to hold it
// down, and a deckchair, because somebody used to come here to sleep.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { LID, LUNG } from './map.js';

const [X, , Z] = LUNG.at;
const W = LUNG.w + 1.36;
const D = LUNG.d + 1.36;
/** Stacks of iron: x, z from the middle, turn, height. High enough to be behind. */
const IRON = [
  [-3.1, -3.4, 0.05, 1.25],
  [3.3, -2.2, -0.08, 1.25],
  [0.2, 1.6, 0.03, 0.95],
  [-3.4, 3, -0.04, 1.25],
  [3.6, 4.4, 0.1, 0.95],
];

export class Lid {
  constructor(L, lung) {
    this.L = L;
    this.lung = lung;
    this.vel = [0, 0, 0];
    this.top = lung.top + LID;
    const mats = L.G.engine.mats;
    this.u = mats.actorUniforms();
    const b = new ModelBuilder();
    things(b);
    this.mesh = new THREE.Mesh(b.geometry(), mats.actor(this.u, { weave: false }));
    this.root = new THREE.Group();
    this.root.position.set(X, this.top, Z);
    this.root.add(this.mesh);
    const col = (x, y, z, h, surf) =>
      Object.assign(L.phys.addDynamic({ type: 'box', c: [X + x, this.top + y, Z + z], h, surf }), { vel: this.vel, off: y });
    this.cols = [col(0, -0.3, 0, [W / 2, 0.3, D / 2], 'wood'), ...IRON.map(([x, z, , h]) => col(x, h / 2, z, [0.95, h / 2, 0.6], 'metal'))];
    L.add(this);
  }
  /** Is this point on it? */
  on(p) {
    return Math.abs(p.x - X) < W / 2 + 0.2 && Math.abs(p.z - Z) < D / 2 + 0.2 && Math.abs(p.y - this.top) < 1.6;
  }
  update(dt) {
    const y = this.lung.top + LID;
    this.vel[1] = dt > 0 ? (y - this.top) / dt : 0;
    if (y !== this.top) {
      this.top = this.root.position.y = y;
      for (const k of this.cols) {
        k.c[1] = y + k.off;
        this.L.phys.touch(k);
      }
    }
    this.L.light(this.u, X, y + 1, Z);
  }
  dispose() {
    for (const c of this.cols) this.L.phys.remove(c);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

function things(b) {
  for (const [x, z, ry, h] of IRON)
    b.at({ x, z, ry }, () => {
      const n = Math.round(h / 0.42);
      for (let i = 0; i < n; i++)
        b.box('iron', { at: [(i % 2) * 0.06 - 0.03, (i * h) / n, 0], size: [1.9, h / n - 0.02, 1.2], tint: 0x262b2a, bevel: 0.04 });
      b.cyl('steel', { at: [0, h - 0.02, 0], r: 0.05, h: 0.16, seg: 10 });
    });
  // a brass strip round the edge, worn where people step over it
  for (const s of [-1, 1]) {
    b.box('brass', { at: [0, 0, s * (D / 2 - 0.06)], size: [W, 0.02, 0.1], bevel: 0.006 });
    b.box('brass', { at: [s * (W / 2 - 0.06), 0, 0], size: [0.1, 0.02, D - 0.24], bevel: 0.006 });
  }
  deckchair(b);
}
/** With a blanket on it, folded, and a flask beside it. */
function deckchair(b) {
  b.at({ x: -0.4, z: -5.4, ry: 2.6 }, () => {
    for (const s of [-1, 1]) {
      b.at({ x: s * 0.3, y: 0.03, z: 0.45, rx: -0.98 }, () => b.box('walnut', { size: [0.035, 1.3, 0.05], bevel: 0.008 }));
      b.at({ x: s * 0.27, y: 0.03, z: -0.5, rx: 0.86 }, () => b.box('walnut', { size: [0.035, 0.98, 0.05], bevel: 0.008 }));
    }
    b.at({ y: 0.12, z: 0.38, rx: -1.12 }, () => {
      for (let i = 0; i < 5; i++)
        b.box('cloth', { at: [-0.22 + i * 0.11, 0, 0], size: [0.108, 1.16, 0.016], tint: i % 2 ? 'cream' : 'coral', bevel: 0.004 });
    });
    b.box('felt', { at: [0.02, 0.34, 0.1], size: [0.44, 0.1, 0.34], tint: 0x9db8a6, bevel: 0.04 });
    b.cyl('enamel', { at: [0.62, 0, 0.1], r: 0.055, h: 0.26, tint: 'bottle', seg: 14 });
    b.cyl('steel', { at: [0.62, 0.26, 0.1], r: 0.045, h: 0.06, seg: 14 });
  });
}

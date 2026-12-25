// Flap doors across a footbridge, worked by the lung and by nothing else. An `out` flap is blown open when it breathes out and sucked shut
// when it breathes in; the other kind is the other way about.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { clamp, damp } from '../../core/util.js';

const W = 2.1;
const H = 2.3;

export class Flap {
  /** o: { at: [x, y, z] (middle of its foot), ry (its face; a flap opens away from +z), out, lung } */
  constructor(L, o) {
    this.L = L;
    this.o = o;
    this.k = 0;
    const mats = L.G.engine.mats;
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, { weave: false });
    const b = new ModelBuilder();
    // hung from the top, so that zero is shut
    b.box('iron', { at: [0, -0.1, 0], size: [W, 0.1, 0.06], tint: 0x262b2a, bevel: 0.012 });
    b.box('leather', { at: [0, -H + 0.08, 0], size: [W - 0.04, H - 0.18, 0.045], tint: o.out ? 0x8a4a38 : 0x3a6156, bevel: 0.015, seg: 0.6 });
    for (const y of [-0.5, -1.15, -1.8]) b.box('brass', { at: [0, y, 0.026], size: [W - 0.1, 0.05, 0.012], bevel: 0.004 });
    for (const x of [-0.7, 0, 0.7]) b.box('brass', { at: [x, -H + 0.1, 0.03], size: [0.04, H - 0.24, 0.01], bevel: 0.003 });
    this.leaf = new THREE.Mesh(b.geometry(), this.mat);
    this.leaf.position.y = H;
    this.root = new THREE.Group();
    this.root.position.fromArray(o.at);
    this.root.rotation.y = o.ry || 0;
    this.root.add(this.leaf);
    const s = Math.sin(o.ry || 0);
    this.col = L.phys.addDynamic({ type: 'box', c: [o.at[0], o.at[1] + H / 2, o.at[2]], h: Math.abs(s) > 0.5 ? [0.1, H / 2, W / 2] : [W / 2, H / 2, 0.1], surf: 'wood' }); // prettier-ignore
    L.add(this);
  }
  update(dt) {
    const f = this.o.lung.flow * (this.o.out ? -1 : 1);
    const want = clamp((f - 0.12) * 2.4);
    const was = this.k;
    this.k = damp(this.k, want, want > this.k ? 7 : 9, dt);
    this.leaf.rotation.x = this.k * 1.45 + Math.sin(this.L.time * 19) * 0.02 * this.k;
    this.col.on = this.k < 0.45;
    if (was > 0.12 && this.k <= 0.12) this.L.G.audio?.at?.('flap', this.root.position, { vol: 0.8 });
    this.L.light(this.u, this.o.at[0], this.o.at[1] + 1.2, this.o.at[2]);
  }
  dispose() {
    this.L.phys.remove(this.col);
    this.leaf.geometry.dispose();
    this.mat.dispose();
  }
}

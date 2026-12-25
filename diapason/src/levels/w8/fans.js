// Two big fans in the walls of the Bellows, with a warm lamp behind each. Nothing drives them but the lung: they run up as it breathes out,
// coast, and are dragged back the other way as it breathes in. You can read the room's breath from the far end of it by their shadows.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { damp } from '../../core/util.js';
import { P } from './map.js';

const PI = Math.PI;
const R = 2.3;
/** Middle of each fan, and the way it faces. */
const AT = [
  [-19.72, P + 14.4, 141.5, PI / 2],
  [19.72, P + 14.4, 141.5, -PI / 2],
];

/** The part of them that stays where it is. */
export function fanFrames(b) {
  for (const [x, y, z, ry] of AT)
    b.at({ x, y, z, ry }, () => {
      b.torus('iron', { at: [0, 0, 0.06], rot: [PI / 2, 0, 0], r: R + 0.12, tube: 0.16, seg: 28, sides: 7, tint: 'soot' });
      b.glow('cyl', { at: [0, 0, -0.2], rot: [PI / 2, 0, 0], r: R + 0.04, h: 0.02, seg: 28, tint: 0xffc68a, power: 1.5 });
      for (const a of [0.26, 0.26 + PI / 2]) b.box('iron', { at: [0, 0, 0.42], rot: [0, 0, a], size: [R * 2 + 0.3, 0.1, 0.06], tint: 'soot', bevel: 0.01 }); // prettier-ignore
      b.cyl('brass', { at: [0, 0, 0.4], rot: [PI / 2, 0, 0], r: 0.3, h: 0.14, seg: 16 });
      b.light({ at: [0, 0, 1.2], color: 0xffc68a, power: 44, range: 18, size: 0.8 });
    });
}

export class Fans {
  constructor(L, lung) {
    this.L = L;
    this.lung = lung;
    this.speed = 0;
    this.turn = 0;
    const b = new ModelBuilder();
    for (let i = 0; i < 5; i++)
      b.at({ rz: (i / 5) * PI * 2 }, () => b.at({ y: R * 0.56, ry: 0.5 }, () => b.box('steel', { at: [0, -R * 0.4, 0], size: [0.92, R * 0.8, 0.03], bevel: 0.01, tint: 0x3a4442 }))); // prettier-ignore
    b.cyl('iron', { at: [0, 0, -0.1], rot: [PI / 2, 0, 0], r: 0.36, h: 0.2, seg: 14 });
    this.geo = b.geometry();
    this.u = L.G.engine.mats.actorUniforms();
    this.mat = L.G.engine.mats.actor(this.u, { weave: false });
    this.root = new THREE.Group();
    this.blades = AT.map(([x, y, z, ry]) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = ry;
      const m = new THREE.Mesh(this.geo, this.mat);
      m.position.z = 0.16;
      g.add(m);
      this.root.add(g);
      return m;
    });
    L.add(this);
  }
  update(dt) {
    if (dt <= 0) return;
    const want = -this.lung.flow * (this.lung.flow < 0 ? 5.2 : 2.6);
    this.speed = damp(this.speed, want, 0.9, dt);
    this.turn = (this.turn + this.speed * dt) % (PI * 2);
    this.blades.forEach((m, i) => (m.rotation.z = i ? -this.turn : this.turn));
    this.L.light(this.u, 0, P + 14, 141);
  }
  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}

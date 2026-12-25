// What is a long way off is drawn cheaply, and what nobody can see is not drawn. The String Hall is one open room of seventy metres
// with a great deal in it that moves, so this is a third of the picture.
import * as THREE from 'three';
import { Mover } from '../../world/mover.js';

const NEAR = 14; // metres at which a strobe turns into the real one

/** Hang something that moves in the cell it lives in, so that it goes when the cell does. */
export function into(L, cell, ...things) {
  for (const t of things) {
    const r = t?.isObject3D ? t : t?.root || t?.mover?.root || t?.body?.root;
    if (r) L.cells.get(cell).group.add(r);
  }
}

export class Far {
  constructor(L, W) {
    this.L = L;
    this.W = W;
    this.list = [4, 7, 9].map((n) => {
      const real = W.strobes[n].root;
      const sham = new Mover(L, { at: real.position.toArray(), ry: real.rotation.y, build: strobe });
      into(L, n === 4 ? 'hall' : 'north', real, sham);
      return { n, real, sham: sham.root };
    });
    // the long window onto the Gap: the view costs as much as the hall, and is only wanted when the window is in the picture
    this.window = new THREE.Box3(new THREE.Vector3(-15.6, -1, 5), new THREE.Vector3(-14.4, 8, 30));
    L.add(this);
  }
  update() {
    const { L, W } = this;
    const eye = L.G.engine.camera.position;
    for (const { n, real, sham } of this.list) {
      const gone = n === 9 && W.gone;
      const far = eye.distanceToSquared(real.position) > NEAR * NEAR;
      real.visible = !gone && !far;
      sham.visible = !gone && far;
    }
    const br = W.breach;
    br.head.visible = br.rim.visible = br.state !== 'whole' && br.state !== 'sealed';
    if (L._f) L.cells.get('hall').sky = L._f.intersectsBox(this.window);
    L.cells.get('north').sky = br.gone > 0 && br.state !== 'sealed';
  }
}

/** A strobe as it looks from the other side of the hall: a column, a drum with a pale face, a plate and a lamp. */
function strobe(b) {
  b.cyl('enamel', { at: [0.2, 0, -0.42], r: 0.07, h: 1.3, seg: 8, tint: 'cream' });
  b.cyl('iron', { at: [0.2, 0, -0.42], r: 0.2, h: 0.08, seg: 10, tint: 'ink' });
  b.at({ x: 0.2, y: 1.62, z: -0.42, rx: Math.PI / 2 }, () => {
    b.cyl('brass', { at: [0, -0.16, 0], r: 0.37, h: 0.3, seg: 18 });
    b.cyl('enamel', { at: [0, 0.13, 0], r: 0.33, h: 0.03, seg: 18, tint: 'cream' });
    b.cyl('enamel', { at: [0, 0.15, 0], r: 0.09, h: 0.025, seg: 10, tint: 'bottle' });
  });
  b.box('enamel', { at: [0.2, 2.1, -0.42], size: [0.44, 0.15, 0.04], tint: 'bottle', bevel: 0 });
  b.sphere('glowing', { at: [-0.22, 1.98, -0.4], r: 0.06, seg: 8, rings: 5, tint: 0xffe2b0, power: 5 });
}

// What is a long way off is drawn cheaply, and what nobody can see is not drawn. The String Hall is one open room of seventy metres
// with a great deal in it that moves, so this is a third of the picture.
import * as THREE from 'three';
import { shade } from '../../modes/tuning/shapes.js';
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
      return { n, real, sham };
    });
    into(L, 'north', W.breach.shutter);
    // the long window onto the Gap: the view costs as much as the hall. It is only wanted when the window is in the picture, and
    // from across the deck a photograph of it does as well: a city four kilometres off does not move when you do
    this.window = new THREE.Box3(new THREE.Vector3(-15.6, -1, 5), new THREE.Vector3(-14.4, 8, 30));
    this.photo = new Photo(L);
    L.add(this.photo);
    into(L, 'hall', this.photo);
    L.add(this);
  }
  update() {
    const { L, W } = this;
    const eye = L.G.engine.camera.position;
    for (const { n, real, sham } of this.list) {
      const gone = n === 9 && W.gone;
      const far = eye.distanceToSquared(real.position) > NEAR * NEAR;
      real.visible = !gone && !far;
      sham.root.visible = !gone && far;
      if (sham.root.visible) shade(sham.u, 0.42); // as dim as the real one makes itself
    }
    const br = W.breach;
    br.head.visible = br.rim.visible = br.state !== 'whole' && br.state !== 'sealed';
    // the shutter that ends it all hangs open over the hole until the hole is empty
    if (br.shutter) br.shutter.root.visible = br.gone > 0 || br.state === 'sealed';
    const seen = !L._f || L._f.intersectsBox(this.window);
    const live = eye.x < -4 && Math.abs(eye.z - PANE.z) < 14 && eye.y < 9;
    if (seen && !live && !this.photo.taken && W.ride.state === 'off') this.photo.take();
    this.photo.root.visible = this.photo.taken && !live;
    L.cells.get('hall').sky = seen && !this.photo.root.visible;
    L.cells.get('north').sky = br.gone > 0 && br.state !== 'sealed';
  }
}

/** What is in the long window, taken once from the middle of the hall and hung up behind the glass. */
const PANE = { x: -15.42, y: 2.35, z: 17.5, w: 15.6, h: 3.1 };
class Photo {
  constructor(L) {
    this.L = L;
    this.taken = false;
    this.rt = new THREE.WebGLRenderTarget(1024, 208, { type: THREE.HalfFloatType });
    this.root = new THREE.Mesh(
      new THREE.PlaneGeometry(PANE.w, PANE.h),
      new THREE.MeshBasicMaterial({ map: this.rt.texture, fog: false, toneMapped: false }),
    );
    this.root.position.set(PANE.x, PANE.y, PANE.z);
    this.root.rotation.y = Math.PI / 2;
    this.root.visible = false;
  }
  take() {
    const { L } = this;
    const bd = L.backdrop;
    const r = L.G.engine.renderer;
    if (!bd) return;
    this.taken = true;
    // stand in the middle of the hall and look through just this window
    const eye = new THREE.Vector3(0, 3, PANE.z);
    const near = 0.05;
    const k = near / (eye.x - PANE.x);
    const cam = bd.camera.clone();
    cam.position.copy(eye).multiplyScalar(bd.scale).add(bd.origin);
    cam.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const [w, lo, hi] = [(PANE.w / 2) * k, (PANE.y - PANE.h / 2 - eye.y) * k, (PANE.y + PANE.h / 2 - eye.y) * k];
    cam.projectionMatrix.makePerspective(-w, w, hi, lo, near, bd.camera.far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.projectionMatrixAutoUpdate = false;
    cam.updateMatrixWorld(true);
    const was = [r.getRenderTarget(), bd.visible];
    bd.visible = true;
    r.setRenderTarget(this.rt);
    r.clear(true, true, true);
    r.render(bd.scene, cam);
    r.setRenderTarget(was[0]);
    bd.visible = was[1];
  }
  update() {}
  dispose() {
    this.rt.dispose();
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}

/** A strobe as it looks from the other side of the hall: a column, a drum with a pale face, a plate and a lamp. */
function strobe(b) {
  b.cyl('enamel', { at: [0.2, 0, -0.42], r: 0.055, h: 1.3, seg: 8, tint: 'cream' });
  b.cyl('iron', { at: [0.2, 0, -0.42], r: 0.2, h: 0.08, seg: 10, tint: 'ink' });
  b.at({ x: 0.2, y: 1.62, z: -0.42, rx: Math.PI / 2 }, () => {
    b.cyl('brass', { at: [0, -0.16, 0], r: 0.37, h: 0.3, seg: 18 });
    b.cyl('enamel', { at: [0, 0.13, 0], r: 0.33, h: 0.03, seg: 18, tint: 'cream' });
    b.cyl('enamel', { at: [0, 0.15, 0], r: 0.09, h: 0.025, seg: 10, tint: 'bottle' });
  });
  b.box('enamel', { at: [0.2, 2.1, -0.42], size: [0.44, 0.15, 0.04], tint: 'bottle', bevel: 0 });
  b.sphere('glowing', { at: [-0.22, 1.98, -0.4], r: 0.06, seg: 8, rings: 5, tint: 0xffe2b0, power: 5 });
}

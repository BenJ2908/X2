// One photograph from the sun. The station hardly moves, so its shadow is drawn once and kept.
import * as THREE from 'three';
import { SUN } from './sky.js';

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export class SunShadow {
  /** box: THREE.Box3 of what casts and catches. size: texels along the longer side. */
  constructor(renderer, box, size = 2048, sun = SUN) {
    this.r = renderer;
    const f = sun.clone().negate();
    // lay the long axis of the box along the long side of the picture
    const long = new THREE.Vector3(0, 0, -1);
    const right = long.addScaledVector(f, -long.dot(f)).normalize();
    const up = new THREE.Vector3().crossVectors(right, f).normalize();
    const c = new THREE.Vector3();
    let [x0, x1, y0, y1, z0, z1] = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < 8; i++) {
      c.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      const [a, b, d] = [c.dot(right), c.dot(up), c.dot(f)];
      x0 = Math.min(x0, a);
      x1 = Math.max(x1, a);
      y0 = Math.min(y0, b);
      y1 = Math.max(y1, b);
      z0 = Math.min(z0, d);
      z1 = Math.max(z1, d);
    }
    const w = size;
    const h = Math.max(64, Math.round((size * (y1 - y0)) / (x1 - x0) / 32) * 32);
    this.cam = new THREE.OrthographicCamera(x0, x1, y1, y0, 0, z1 - z0 + 2);
    const m = new THREE.Matrix4().makeBasis(right, up, f.clone().negate());
    this.cam.quaternion.setFromRotationMatrix(m);
    this.cam.position.copy(f).multiplyScalar(z0 - 1);
    this.cam.updateMatrixWorld(true);
    this.cam.updateProjectionMatrix();
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    dt.compareFunction = THREE.LessEqualCompare;
    dt.minFilter = dt.magFilter = THREE.LinearFilter;
    // nobody looks at its colours: one byte each will do
    this.rt = new THREE.WebGLRenderTarget(w, h, { depthTexture: dt, generateMipmaps: false, format: THREE.RedFormat });
    this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 4 });
    this.matrix = new THREE.Matrix4().multiplyMatrices(BIAS, this.cam.projectionMatrix).multiply(this.cam.matrixWorldInverse);
  }
  /** Draw `objects` from the sun and hand the picture to the uniforms. */
  take(objects, u) {
    const s = new THREE.Scene();
    s.overrideMaterial = this.mat;
    const home = objects.map((o) => o.parent);
    objects.forEach((o) => s.add(o));
    const was = this.r.getRenderTarget();
    this.r.setRenderTarget(this.rt);
    this.r.clear(true, true, false);
    this.r.render(s, this.cam);
    this.r.setRenderTarget(was);
    objects.forEach((o, i) => home[i]?.add(o));
    u.tShadow.value = this.rt.depthTexture;
    u.uShadowM.value.copy(this.matrix);
    u.uShadowOn.value = 1;
  }
  dispose() {
    this.rt.depthTexture.dispose();
    this.rt.dispose();
    this.mat.dispose();
  }
}

// What the battle looks like through the bridge window: districts going dark along the tines, batteries flashing.
// Works on the backdrop the level already has (makeBackdrop(G, L, { view: 'bridge' })); does nothing if there is none.
import * as THREE from 'three';
import { damp, makeRng } from '../../core/util.js';

const N = 24;
/** Where each battery sits out there, in the backdrop's units (100 m): across, up, along. */
const GUNS = [[-21, 5, -58], [-21, 7, -205], [0, -9, -150], [21, 7, -205], [21, 5, -58]]; // prettier-ignore

export class Outside {
  constructor(L) {
    const B = L.backdrop;
    this.B = B?.setDistrict && B.u?.uDistrict ? B : null;
    if (!this.B) return;
    this.was = [...B.u.uDistrict.value];
    this.now = this.was.slice();
    this.rng = makeRng('window');
    this.next = 0;
    this.life = new Float32Array(N);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      name: 'gunflash',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uPx: { value: 1 } },
      vertexShader:
        'attribute float aL; uniform float uPx; varying float vL; void main(){ vL = aL; vec4 p = modelViewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*p; gl_PointSize = aL < .01 ? 0.0 : clamp(uPx*(2.6 + 3.0*aL)/-p.z, 3.0, 90.0); }',
      fragmentShader:
        'varying float vL; void main(){ vec2 q = gl_PointCoord*2.0 - 1.0; float d = max(0.0, 1.0 - length(q)); gl_FragColor = vec4(vec3(2.6, 1.35, .5)*d*d*d*vL*2.2 + vec3(1.6, 1.5, 1.2)*smoothstep(.8, 1.0, d)*vL, 1.0); }',
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 9;
    (B.scene || L.scene).add(this.points);
  }
  flash(i) {
    if (!this.B) return;
    const k = (this.next = (this.next + 1) % N);
    const [x, y, z] = GUNS[i];
    this.points.geometry.attributes.position.setXYZ(k, x + this.rng.range(-0.6, 0.6), y + this.rng.range(-0.8, 0.8), z + this.rng.range(-5, 5));
    this.life[k] = 1;
  }
  /** b: the battle, or null for everything as it was. */
  update(dt, b, H = 720) {
    const { B } = this;
    if (!B) return;
    for (let i = 0; i < 16; i++) {
      const d = b?.districts[(i >> 3) * 4 + ((i & 7) >> 1)];
      const to = this.was[i] * (d ? d.lamps / 3 : 1);
      const v = damp(this.now[i], to, 2.4, dt);
      if (Math.abs(v - this.now[i]) > 1e-4) B.setDistrict(i, (this.now[i] = v));
    }
    const a = this.points.geometry.attributes;
    let any = 0;
    for (let k = 0; k < N; k++) {
      any += this.life[k] = Math.max(0, this.life[k] - dt * 4.5);
      a.aL.array[k] = this.life[k];
    }
    this.points.visible = any > 0;
    this.points.material.uniforms.uPx.value = H;
    a.aL.needsUpdate = a.position.needsUpdate = true;
  }
  /** dark: leave out the lights of whoever was lost. */
  dispose(dark) {
    if (!this.B) return;
    if (!dark) this.was.forEach((v, i) => this.B.setDistrict(i, v));
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}

// The blue glass. It is let down over the great window for a strike, as a welder lets down a mask, so that nobody on the bridge is dazzled by
// their own work. It goes up again when there is nothing left to do but look.
import * as THREE from 'three';
import { clamp, smooth } from '../../core/util.js';

const Z = -27.35;
const FOOT = -1;
const TOP = 16;
/** What the glass does to what is behind it: twice this, times the light. */
const TINT = [0.3, 0.5, 0.7];

export class StrikeGlass {
  constructor(L) {
    this.L = L;
    this.k = this.want = 0;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uEdge: { value: TOP }, uC: { value: new THREE.Vector3(...TINT) } },
      vertexShader: 'varying float vY; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vY = p.y; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `
        uniform float uEdge; uniform vec3 uC; varying float vY;
        void main() {
          if (vY < uEdge) discard;
          float bar = 1.0 - step(0.22, vY - uEdge); // the lead along the bottom of it
          float lead = max(bar, step(fract(vY / 3.1), 0.018));
          gl_FragColor = vec4(uC * (1.0 - 0.85 * lead), 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.SrcColorFactor,
      blendEquation: THREE.AddEquation,
      fog: false,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(44, TOP - FOOT), this.mat);
    this.mesh.position.set(0, (TOP + FOOT) / 2, Z);
    this.mesh.renderOrder = 1; // the view first, then this, then the panes
    this.root = new THREE.Group();
    this.root.add(this.mesh);
    L.add(this);
  }
  /** Down (1) or up (0), at once. */
  set(k) {
    this.k = this.want = k;
    this._pose();
    return this;
  }
  /** Let it down, or wind it up. */
  move(k) {
    if (this.want === k) return;
    this.want = k;
    this.L.G.audio?.at?.('shutter_big', { x: 0, y: 8, z: -26 }, { range: 90, vol: 0.7, rate: 0.6 });
  }
  _pose() {
    this.mat.uniforms.uEdge.value = TOP - (TOP - FOOT) * smooth(this.k);
    this.mesh.visible = this.k > 0.001;
  }
  update(dt) {
    if (this.k === this.want) return;
    const d = this.want - this.k;
    this.k = clamp(this.k + Math.sign(d) * Math.min(Math.abs(d), dt / 6));
    this._pose();
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

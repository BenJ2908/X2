// What the crane does to the floor below it: a round pool of light from the lamp on the trolley, and in the middle of it the
// shadow of the load, vague while it hangs high, small and sharp and black in the moment before it arrives.
import * as THREE from 'three';
import { silhouette } from './loads.js';

const V = /* glsl */ `
varying vec2 vP;
void main(){ vP = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const F = /* glsl */ `
uniform sampler2D uMap; uniform float uSize, uSoft, uDark, uLit, uGrow, uR;
varying vec2 vP;
void main(){
  float r = length(vP)/uR;
  float edge = smoothstep(.80,.86,r)*(1.0-smoothstep(.9,.97,r));
  float pool = (1.0-smoothstep(.5,.92,r))*uLit*(1.25-.5*r) + edge*uLit*.35;
  float s = texture2D(uMap, vP/(uSize*uGrow)+.5, uSoft).r;
  s = max(s, texture2D(uMap, vP/(uSize*uGrow)+.5, uSoft+1.2).r*.7);
  gl_FragColor = vec4(vec3(1.0,.84,.58)*pool*(1.0-s), s*uDark);
}`;

export class Pool {
  constructor(load, r) {
    this.size = Math.max(load.half[0], load.half[1]) * 2.5;
    const g = new THREE.PlaneGeometry(r * 2.1, r * 2.1).rotateX(-Math.PI / 2);
    this.map = silhouette(load.root, this.size);
    this.u = {
      uMap: { value: this.map },
      uSize: { value: this.size },
      uSoft: { value: 2 },
      uDark: { value: 0.6 },
      uLit: { value: 0.8 },
      uGrow: { value: 1 },
      uR: { value: r },
    };
    // the light multiplies what is there, and so does the shadow
    this.mat = new THREE.ShaderMaterial({
      vertexShader: V,
      fragmentShader: F,
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    this.mat.name = 'crane pool';
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.renderOrder = 2;
    this.mesh.frustumCulled = false;
  }
  /** high: 0 on the floor, 1 as high as it hangs. lit: the lamp. */
  set(x, y, z, yaw, high, lit) {
    this.mesh.position.set(x, y + 0.03, z);
    this.mesh.rotation.y = yaw;
    this.u.uSoft.value = 0.2 + 3.1 * high;
    this.u.uDark.value = 0.94 - 0.14 * high;
    this.u.uGrow.value = 1 + 0.22 * high;
    this.u.uLit.value = lit;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.map.dispose();
    this.mat.dispose();
  }
}

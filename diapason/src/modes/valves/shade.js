// What the pipes do to the green panel behind them: a soft shadow under each arm (the lamp is above), and, once there is wind
// in it, a warm pool of light instead. One draw for all of them.
import * as THREE from 'three';
import { SHAPES } from './board.js';
import { PITCH } from './parts.js';

const V = /* glsl */ `
attribute vec2 aK; attribute float iGlow;
varying vec2 vK; varying float vD, vG;
void main(){
  vK = aK; vD = instanceMatrix[2].z; vG = iGlow;
  vec4 p = instanceMatrix*vec4(position.xy,0.0,1.0);
  p.z = instanceMatrix[3].z;
  gl_Position = projectionMatrix*modelViewMatrix*p;
}`;
const F = /* glsl */ `
uniform vec3 uWarm;
varying vec2 vK; varying float vD, vG;
void main(){
  float ends = smoothstep(-.02,.2,vK.y)*(1.0-smoothstep(.84,1.0,vK.y));
  float a = (1.0-smoothstep(.06,.62,abs(vK.x)))*ends;
  float g = 1.0-abs(vK.x); g *= g*ends*vG;
  gl_FragColor = vec4(uWarm*g, clamp(a*a*vD*(1.0-.5*vG),0.0,1.0));
}`;

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const Q = Math.PI / 2;

export class Shade {
  constructor(chest, B) {
    const w = 0.1;
    const l = PITCH / 2 + 0.012;
    const g = new THREE.BufferGeometry();
    const pos = [];
    const k = [];
    const idx = [];
    const ys = [-0.18, 0.05, 0.4, 0.85, 1];
    const xs = [-1, -0.6, -0.3, 0, 0.3, 0.6, 1];
    const n1 = xs.length;
    for (const y of ys)
      for (const x of xs) {
        pos.push(x * w, y * l, 0);
        k.push(x, Math.max(0, y));
      }
    for (let j = 0; j < ys.length - 1; j++)
      for (let i = 0; i < n1 - 1; i++) {
        const a = j * n1 + i;
        idx.push(a, a + 1, a + n1 + 1, a, a + n1 + 1, a + n1);
      }
    let n = 0;
    this.first = B.cells.map((c) => {
      const at = n;
      for (let s = 0; s < 4; s++) if (SHAPES[c.shape] & (1 << s)) n++;
      return at;
    });
    this.first.push(n);
    this.lit = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n)), 1);
    this.lit.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2));
    g.setAttribute('iGlow', this.lit);
    g.setIndex(idx);
    // premultiplied: the light adds, the shadow takes away
    this.mat = new THREE.ShaderMaterial({
      vertexShader: V,
      fragmentShader: F,
      uniforms: { uWarm: { value: new THREE.Color(0.34, 0.17, 0.05) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.mat.name = 'pipe shade';
    this.mesh = new THREE.InstancedMesh(g, this.mat, Math.max(1, n));
    this.mesh.count = n;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
    chest.face.add(this.mesh);
  }
  /** A fitting has turned to this angle and stands this far off the panel. */
  turn(f, angle, z) {
    let k = this.first[f.i];
    const off = (z - 0.03) * 0.95;
    for (let s = 0; s < 4; s++) {
      if (!(SHAPES[f.c.shape] & (1 << s))) continue;
      _q.setFromEuler(_e.set(0, 0, angle - s * Q));
      // the z scale carries the darkness: fainter as the pipe lifts away
      _m.compose(_p.set(f.x, f.y - off, 0.0062), _q, _s.set(1 + (z - 0.046) * 9, 1, 0.85 - (z - 0.046) * 14));
      this.mesh.setMatrixAt(k++, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** How much light a fitting gives, 0..1 and a bit. */
  glow(i, v) {
    const a = this.lit.array;
    const k = this.first[i];
    if (this.first[i + 1] === k || Math.abs(a[k] - v) < 0.012) return;
    a.fill(v, k, this.first[i + 1]);
    this.lit.needsUpdate = true;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.mat.dispose();
  }
}

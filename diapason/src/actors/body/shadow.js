// The soft dark patch under everybody. Lamps are baked, so without it people would hover. One draw call for the whole level:
// every body rents three patches (two feet and the middle, or three pieces of somebody lying down).
import * as THREE from 'three';

const MAX = 192;
const PER = 3;
const levels = new WeakMap();
let material = null;

function ink() {
  return (material ||= new THREE.ShaderMaterial({
    name: 'people-shadow',
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: /* glsl */ `
attribute float aK;
varying vec3 q;
void main() {
  vec4 p = instanceMatrix * vec4( position, 1.0 );
  vec4 mv = modelViewMatrix * p;
  q = vec3( position.xz, aK * ( 1.0 - smoothstep( 26.0, 40.0, -mv.z ) ) );
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
varying vec3 q;
void main() {
  float d = 1.0 - clamp( dot( q.xy, q.xy ), 0.0, 1.0 );
  gl_FragColor = vec4( 0.0, 0.0, 0.0, d * d * q.z );
}`,
  }));
}

export class Shadows {
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.k = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1);
    g.setAttribute('aK', this.k);
    const m = (this.mesh = new THREE.InstancedMesh(g, ink(), MAX));
    m.name = 'people-shadows';
    m.frustumCulled = false;
    m.renderOrder = 2;
    m.count = 0;
    this.free = [];
    for (let i = MAX - PER; i >= 0; i -= PER) this.free.push(i);
  }
  /** The patches of one level, made when first asked for. */
  static of(L) {
    let s = levels.get(L);
    if (!s) {
      s = new Shadows();
      levels.set(L, s);
      L.scene.add(s.mesh);
    }
    return s;
  }
  rent() {
    const i = this.free.pop();
    if (i === undefined) return -1;
    this.mesh.count = Math.max(this.mesh.count, i + PER);
    return i;
  }
  back(i) {
    if (i < 0) return;
    for (let j = 0; j < PER; j++) this.put(i + j, 0, 0, 0, 0, 0, 0, 0);
    this.free.push(i);
  }
  /** Patch i at a place on the floor, a wide, b deep, turned by yaw, k dark. */
  put(i, x, y, z, a, b, yaw, k) {
    const m = this.mesh.instanceMatrix.array;
    const o = i * 16;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    m[o] = c * a;
    m[o + 1] = 0;
    m[o + 2] = -s * a;
    m[o + 4] = 0;
    m[o + 5] = 1;
    m[o + 6] = 0;
    m[o + 8] = s * b;
    m[o + 9] = 0;
    m[o + 10] = c * b;
    m[o + 12] = x;
    m[o + 13] = y + 0.012;
    m[o + 14] = z;
    m[o + 15] = 1;
    this.k.array[i] = k;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.k.needsUpdate = true;
  }
}

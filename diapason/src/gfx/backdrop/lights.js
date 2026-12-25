// Lamps, beacons, wires, trams and slow traffic: everything out there that is smaller than a pixel but not dimmer.
import * as THREE from 'three';
import { TAU, makeRng } from '../../core/util.js';
import { AIR, BEND } from './citymat.js';

const AMBER = [1, 0.55, 0.2];
const CREAM = [1, 0.8, 0.52];
const RED = [1, 0.12, 0.06];
const GREEN = [0.25, 1, 0.55];
const MINT = [0.6, 1, 0.85];
const WHITE = [1, 0.93, 0.8];
export const LAMP = { AMBER, CREAM, RED, GREEN, MINT, WHITE };

const VERT = /* glsl */ `
attribute vec4 aL; attribute vec4 aM; attribute vec3 aGo;
uniform float uTime, uPx, uGain, uBlur; uniform vec3 uRun; uniform float uDistrict[16]; varying vec4 vC;
${BEND}
${AIR}
void main(){
  // aL: colour and power. aM: size (units), blink rate (0 steady, <0 a slow sweep), phase, district. aGo: where it travels to and back.
  vec3 p = position; float ph = aM.z;
  if (dot(aGo, aGo) > 0.0) p += aGo*fract(uTime*aM.y + ph);
  p = (modelMatrix*vec4(p, 1.0)).xyz*uUnit; vec3 b = bend(p); p = uBlur > .5 && (gl_VertexID & 1) == 1 ? 2.0*p - b : b; // half go each way
  vec4 v = viewMatrix*vec4(p/uUnit, 1.0); float d = max(length(v.xyz)*uUnit, .0001);
  float want = aM.x*projectionMatrix[1][1]*uPx/d, size = clamp(want, 1.7, 46.0);
  float k = min(1.0, want/size); k = mix(k*k, k, .55);
  if (dot(aGo, aGo) == 0.0 && aM.y > 0.0) k *= smoothstep(.80, .84, fract(uTime*aM.y + ph))*smoothstep(1.0, .93, fract(uTime*aM.y + ph)) + .03;
  if (aM.y < 0.0) k *= .25 + .75*pow(max(.5 + .5*sin(uTime*-aM.y*6.2832 + ph*6.2832), 0.0), 6.0);
  float f = exp(-pow(d*uFog*.8, 1.15));
  float run = (p.z - uRun.x)/uRun.y; k *= max(0.0, uGain + uRun.z*7.0*exp(-run*run));
  vC = vec4(aL.rgb*aL.a*k*f*uDistrict[int(aM.w + .5)], size);
  gl_Position = projectionMatrix*v; gl_PointSize = size;
}`;
const FRAG = /* glsl */ `
varying vec4 vC;
void main(){ vec2 q = gl_PointCoord*2.0 - 1.0; float r = dot(q, q), a = exp(-r*3.2)*step(r, 1.0) + .8*exp(-r*18.0)*smoothstep(3.0, 9.0, vC.a);
  gl_FragColor = vec4(vC.rgb*a, 1.0); }`;

/** Collects lamps, then becomes one draw call. */
export class Lamps {
  constructor() {
    this.p = [];
    this.l = [];
    this.m = [];
    this.g = [];
  }
  /** size in units, power in HDR. o: { blink, sweep, phase, district, go:[dx,dy,dz], speed } */
  add(p, color, power, size = 0.06, o = {}) {
    this.p.push(p[0], p[1], p[2]);
    this.l.push(color[0], color[1], color[2], power);
    this.m.push(size, o.go ? o.speed || 0.02 : o.sweep ? -o.sweep : o.blink || 0, o.phase || 0, o.district || 0);
    this.g.push(...(o.go || [0, 0, 0]));
    return this;
  }
  build(u) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(this.l), 4));
    g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(this.m), 4));
    g.setAttribute('aGo', new THREE.BufferAttribute(new Float32Array(this.g), 3));
    const m = new THREE.ShaderMaterial({ name: 'lamps', uniforms: u, vertexShader: VERT, fragmentShader: FRAG, blending: THREE.AdditiveBlending,
      transparent: true, depthWrite: false });
    const o = new THREE.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = 20;
    return o;
  }
}

const WIRE_VERT = /* glsl */ `
attribute vec3 aT; attribute vec2 aW; uniform float uPx; varying float vA; varying vec3 vP;
${BEND}
void main(){
  // a ribbon that turns to face the eye and never gets thinner than a pixel, only fainter
  vec3 p = bend((modelMatrix*vec4(position, 1.0)).xyz*uUnit); vec3 e = p - cameraPosition*uUnit; float d = length(e);
  vec3 s = normalize(cross(aT, e)); float px = d/(projectionMatrix[1][1]*uPx), w = max(aW.y, px*.55); vA = min(1.0, aW.y/w*1.25); p += s*aW.x*w;
    vP = p;
  gl_Position = projectionMatrix*viewMatrix*vec4(p/uUnit, 1.0);
}`;
const WIRE_FRAG = /* glsl */ `
varying float vA; varying vec3 vP; uniform vec3 uCol; uniform float uUnit;
${AIR}
void main(){ vec3 e = vP - cameraPosition*uUnit; float d = length(e);
  gl_FragColor = vec4(throughDust(uCol + skyAt(vec3(0.0,1.0,0.0), 6.0)*.25, e/d, d), vA); }`;

/** Ropes and rails. add(points, radius) then build(). */
export class Wires {
  constructor() {
    this.p = [];
    this.t = [];
    this.w = [];
    this.i = [];
  }
  add(pts, r) {
    const base = this.p.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      for (const s of [-1, 1]) {
        this.p.push(...pts[i]);
        this.t.push(...t);
        this.w.push(s, r);
      }
      if (i) {
        const q = base + i * 2;
        this.i.push(q - 2, q - 1, q + 1, q - 2, q + 1, q);
      }
    }
    return this;
  }
  build(u) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(this.t), 3));
    g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(this.w), 2));
    g.setIndex(this.i);
    const m = new THREE.ShaderMaterial({ name: 'wire', uniforms: { ...u, uCol: { value: new THREE.Color(0.02, 0.011, 0.008) } },
      vertexShader: WIRE_VERT, fragmentShader: WIRE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 10;
    return o;
  }
}

/** A rope between two points that hangs under its own weight. */
export function sag(a, b, drop, n = 20) {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
  }
  return p;
}

/** Slow boats and tugs, as pairs of lamps going about their business. */
export function traffic(lamps, len, n, rng = makeRng('traffic')) {
  for (let i = 0; i < n; i++) {
    const z0 = -rng() * len;
    const lane = Math.floor(rng() * 5);
    const y = [-14.5, -7.5, 0.6, 7.2, 14.8][lane] + rng.range(-1.6, 1.6);
    const x = rng.sign() * rng.range(2.5, 15);
    const dz = rng.sign() * rng.range(60, 180);
    const speed = rng.range(0.0011, 0.0034);
    const ph = rng();
    const go = [rng.range(-3, 3), rng.range(-0.6, 0.6), dz];
    const at = [x, y, z0 - dz / 2];
    lamps.add(at, WHITE, 7, 0.07, { go, speed, phase: ph });
    if (rng() < 0.6) lamps.add([at[0] + 0.1, at[1] + 0.05, at[2] - Math.sign(dz) * 0.3], rng() < 0.5 ? RED : GREEN, 5, 0.05,
      { go, speed, phase: ph });
  }
}
export { TAU };

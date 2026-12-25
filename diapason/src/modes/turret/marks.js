// What the sight shows: a brass bead where the shot has to go, four corners round whatever is being followed, and a tick
// when something is hit out there. Drawn on the glass of the eye, over everything, in one call.
import * as THREE from 'three';

const N = 10;
const VERT = /* glsl */ `
attribute vec4 iA, iB; attribute float iK; varying vec2 vQ; varying vec4 vC; varying float vK, vS; uniform float uPx;
void main(){
  vec4 v = viewMatrix*vec4(cameraPosition + iA.xyz*8.0, 1.0); float px = -v.z/(projectionMatrix[1][1]*uPx), s = max(iA.w*8.0, px*8.0);
  vS = s/px; s += px*3.0; vQ = position.xy*(s/px); vC = iB; vK = iK; v.xy += position.xy*s;
  gl_Position = iB.a <= .004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*v;
}`;
const FRAG = /* glsl */ `
varying vec2 vQ; varying vec4 vC; varying float vK, vS;
float ln(float d, float w){ return 1.0 - smoothstep(w, w + 1.1, abs(d)); }
void main(){
  // everything is in pixels: vS is the radius asked for
  float r = length(vQ), a = 0.0, o = 0.0;
  if (vK < .5){ // bead
    a = max(ln(r - vS, 1.3), 1.0 - smoothstep(1.9, 3.0, r)); o = max(ln(r - vS, 3.1), 1.0 - smoothstep(3.8, 5.2, r));
  } else if (vK < 1.5){ // corners
    vec2 q = abs(vQ); float d = max(q.x, q.y) - vS, k = step(vS*.52, min(q.x, q.y));
    a = ln(d, 1.0)*k; o = ln(d, 2.6)*k;
  } else { // tick
    vec2 q = abs(vQ); float d = abs(q.x - q.y)*.7071; a = (1.0 - smoothstep(1.0, 2.1, d))*step(vS*.38, r)*step(r, vS);
    o = (1.0 - smoothstep(2.2, 3.4, d))*step(vS*.33, r)*step(r, vS + 1.0);
  }
  float al = max(a, o*.78)*vC.a; if (al < .004) discard;
  gl_FragColor = vec4(vC.rgb*a*vC.a, al);
}`;

export class Marks {
  constructor(G, L) {
    this.G = G;
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const add = (name, k) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    this.A = add('iA', 4);
    this.B = add('iB', 4);
    this.K = add('iK', 1);
    g.instanceCount = N;
    this.u = { uPx: { value: 360 } };
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        name: 'gun marks',
        uniforms: this.u,
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.name = 'gun marks';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 60;
    this.ticks = Array.from({ length: 6 }, () => ({ d: new THREE.Vector3(), t: 9, k: 0 }));
    this.next = 0;
    L.scene.add(this.mesh);
  }
  /** kind 0 bead, 1 corners, 2 tick. dir is a unit vector in the level's axes, r radians. */
  set(i, kind, dir, r, cr, cg, cb, a) {
    this.A.setXYZW(i, dir.x, dir.y, dir.z, r);
    this.B.setXYZW(i, cr, cg, cb, a);
    this.K.setX(i, kind);
  }
  off(i) {
    this.B.setW(i, 0);
  }
  /** Something was hit over there. k: 0 hit, 1 finished, 2 swallowed. */
  tick(dir, k) {
    const t = this.ticks[this.next];
    this.next = (this.next + 1) % this.ticks.length;
    t.d.copy(dir);
    t.t = 0;
    t.k = k;
  }
  update(dt) {
    this.u.uPx.value = this.G.engine.cssH / 2 || 360;
    this.ticks.forEach((t, i) => {
      t.t += dt;
      const long = t.k === 1 ? 0.42 : 0.2;
      if (t.t > long) return this.off(4 + i);
      const f = t.t / long;
      if (t.k === 2) return this.set(4 + i, 0, t.d, 0.006 + 0.01 * f, 0.6, 0.62, 0.95, (1 - f) * 0.8);
      return this.set(4 + i, 2, t.d, (t.k ? 0.026 : 0.017) * (0.8 + 0.5 * f), 1.5, t.k ? 0.95 : 1.4, t.k ? 0.4 : 1.2, 1 - f * f);
    });
    this.A.needsUpdate = this.B.needsUpdate = this.K.needsUpdate = true;
  }
  clear() {
    this.B.array.fill(0);
    this.B.needsUpdate = true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.g.dispose();
    this.mesh.material.dispose();
  }
}

// Dust, sparks, tracer and smoke for open air. Three draw calls, whatever happens.
import * as THREE from 'three';

const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
const quads = (n, attrs) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(QUAD, 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const out = {};
  for (const [k, size] of Object.entries(attrs)) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, a);
    out[k] = a;
  }
  g.instanceCount = 0;
  return [g, out];
};

// ---- specks of dust, wrapped round the camera, so that speed can be seen where there is nothing to see it by --------
const DUST_V = /* glsl */ `
attribute vec4 aSeed; uniform vec3 uCam, uVel; uniform float uSpan, uK; varying float vA; varying vec2 vP;
void main(){
  vec3 p = mod(aSeed.xyz*uSpan - uCam, uSpan) - .5*uSpan; float r = length(p);
  vec4 a = viewMatrix*vec4(uCam + p, 1.0); vec3 ax = (viewMatrix*vec4(uVel*(.012 + .012*aSeed.w), 0.0)).xyz;
  vec3 s = normalize(cross(ax, a.xyz) + 1e-5)*(.05 + .07*aSeed.w)*(1.0 + r*.012); vP = position.xy;
  vA = uK*smoothstep(.5*uSpan, .32*uSpan, r)*smoothstep(3.0, 16.0, r)*(.4 + .6*aSeed.w);
  gl_Position = projectionMatrix*vec4(a.xyz + ax*.5*position.y + s*position.x, 1.0);
}`;
const DUST_F = /* glsl */ `
varying float vA; varying vec2 vP; uniform vec3 uCol;
void main(){ float e = (1.0 - vP.x*vP.x)*(1.0 - vP.y*vP.y); gl_FragColor = vec4(uCol*vA*e, 1.0); }`;

// ---- anything that glows: sparks, tracer, flashes ------------------------------------------------------------------
const GLOW_V = /* glsl */ `
attribute vec4 aP; attribute vec4 aV; attribute vec4 aC; varying vec2 vP; varying vec4 vC; varying float vL;
void main(){
  vec4 c = viewMatrix*vec4(aP.xyz, 1.0); vec3 ax = (viewMatrix*vec4(aV.xyz, 0.0)).xyz; float l = length(ax);
  float s = max(aP.w, -c.z*aV.w); vec3 u = l > .01 ? ax/l : vec3(0.0, 1.0, 0.0), r = l > .01 ? normalize(cross(u, c.xyz) + 1e-5) : vec3(1.0, 0.0, 0.0);
  vL = 1.0 + .5*l/s; vP = position.xy; vC = aC; gl_Position = projectionMatrix*vec4(c.xyz + r*position.x*s + u*position.y*(s + .5*l), 1.0);
}`;
const GLOW_F = /* glsl */ `
varying vec2 vP; varying vec4 vC; varying float vL;
void main(){ float y = max(abs(vP.y)*vL - (vL - 1.0), 0.0), d = clamp(1.0 - sqrt(vP.x*vP.x + y*y), 0.0, 1.0);
  gl_FragColor = vec4(vC.rgb*(d*d + vC.a*pow(d, 7.0)*3.0), 1.0); }`;

// ---- smoke ----------------------------------------------------------------------------------------------------------
const PUFF_V = /* glsl */ `
attribute vec4 aP; attribute vec4 aC; attribute vec4 aD; varying vec2 vP; varying vec4 vC; varying vec4 vD;
void main(){
  vec4 c = viewMatrix*vec4(aP.xyz, 1.0); float a = aD.x, s = sin(a), k = cos(a); vP = position.xy; vC = aC; vD = aD;
  c.xy += mat2(k, s, -s, k)*position.xy*aP.w; vD.w = smoothstep(2.0, 14.0, -c.z); gl_Position = projectionMatrix*c;
}`;
const PUFF_F = /* glsl */ `
varying vec2 vP; varying vec4 vC; varying vec4 vD; uniform sampler2D uNoise; uniform vec3 uSunV;
void main(){
  float r2 = dot(vP, vP); if (r2 > 1.0) discard;
  float n = texture2D(uNoise, vP*.28 + vD.y).r*.65 + texture2D(uNoise, vP*.7 - vD.y).g*.35, a = smoothstep(1.0, .1, r2 + (n - .5)*1.5)*smoothstep(1.0, .45, r2);
  float s = sin(vD.x), k = cos(vD.x); vec3 nn = vec3(mat2(k, s, -s, k)*vP, sqrt(1.0 - r2)); float l = .42 + .58*clamp(dot(nn, uSunV)*.6 + .45, 0.0, 1.0);
  gl_FragColor = vec4(vC.rgb*l*(.75 + .5*n), a*vC.a*vD.w);
}`;

const T = new THREE.Vector3();

export class Fx {
  constructor(F) {
    this.F = F;
    const tier = F.G.engine.tier;
    this.group = new THREE.Group();
    const add = (g, m, order) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      this.group.add(mesh);
      return mesh;
    };
    // dust
    const nd = tier.detail ? 420 : 240;
    const [gd, ad] = quads(nd, { aSeed: 4 });
    for (let i = 0; i < nd * 4; i++) ad.aSeed.array[i] = Math.random();
    gd.instanceCount = nd;
    this.dustU = {
      uCam: { value: new THREE.Vector3() },
      uVel: { value: new THREE.Vector3() },
      uSpan: { value: 190 },
      uK: { value: 0 },
      uCol: { value: new THREE.Color(0.95, 0.7, 0.48) },
    };
    const glow = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
    this.dust = add(
      gd,
      new THREE.ShaderMaterial({ vertexShader: DUST_V, fragmentShader: DUST_F, uniforms: this.dustU, side: THREE.DoubleSide, ...glow }),
      20,
    );
    // glow
    this.n = tier.detail ? 520 : 320;
    [this.g, this.ga] = quads(this.n, { aP: 4, aV: 4, aC: 4 });
    add(this.g, new THREE.ShaderMaterial({ vertexShader: GLOW_V, fragmentShader: GLOW_F, side: THREE.DoubleSide, ...glow }), 22);
    this.live = Array.from({ length: this.n }, () => ({
      on: false,
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      r: 1,
      g: 1,
      b: 1,
      core: 0,
      size: 1,
      t: 0,
      life: 1,
      drag: 0,
      fall: 0,
      tail: 0,
    }));
    this.at = 0;
    // smoke
    this.m = tier.detail ? 110 : 64;
    [this.h, this.ha] = quads(this.m, { aP: 4, aC: 4, aD: 4 });
    this.sunV = { value: new THREE.Vector3(0, 1, 0) };
    add(
      this.h,
      new THREE.ShaderMaterial({
        vertexShader: PUFF_V,
        fragmentShader: PUFF_F,
        uniforms: { uNoise: F.G.engine.mats.noise, uSunV: this.sunV },
        transparent: true,
        depthWrite: false,
      }),
      18,
    );
    this.puffs = Array.from({ length: this.m }, () => ({
      on: false,
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      size: 1,
      grow: 1,
      t: 0,
      life: 1,
      a: 0,
      w: 0,
      r: 0.5,
      g: 0.4,
      b: 0.35,
      k: 1,
      seed: 0,
    }));
    this.bt = 0;
    this.beams = []; // things that draw themselves with one glow each, asked every frame: tracer, lamps on foes
    F.stage.scene.add(this.group);
  }
  /** One glowing speck. tail: seconds of its own movement to smear it over. */
  spark(p, v, o) {
    const s = this.live[(this.at = (this.at + 1) % this.n)];
    s.on = true;
    s.p.copy(p);
    s.v.copy(v);
    s.t = 0;
    s.life = o.life ?? 0.6;
    s.size = o.size ?? 0.4;
    s.drag = o.drag ?? 0.6;
    s.fall = o.fall ?? 0;
    s.tail = o.tail ?? 0.03;
    s.core = o.core ?? 1;
    [s.r, s.g, s.b] = o.c || HOT;
    return s;
  }
  /** n sparks in a cone round dir. */
  burst(p, dir, n, o = {}) {
    const wide = o.wide ?? 0.6;
    for (let i = 0; i < n; i++) {
      T.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2 * wide);
      if (dir) T.add(dir);
      T.normalize().multiplyScalar((o.speed ?? 60) * (0.35 + Math.random()));
      if (o.with) T.add(o.with);
      const s = this.spark(p, T, o);
      s.life *= 0.6 + 0.8 * Math.random();
      s.size *= 0.6 + 0.8 * Math.random();
    }
  }
  flash(p, size, c = HOT, life = 0.16) {
    T.set(0, 0, 0);
    this.spark(p, T, { size, c, life, tail: 0, core: 1.4, drag: 0 });
  }
  puff(p, v, o = {}) {
    const s = this.puffs[(this.bt = (this.bt + 1) % this.m)];
    s.on = true;
    s.p.copy(p);
    s.v.copy(v);
    s.t = 0;
    s.life = (o.life ?? 1.6) * (0.75 + 0.5 * Math.random());
    s.size = o.size ?? 4;
    s.grow = o.grow ?? 8;
    s.a = Math.random() * 6.3;
    s.w = (Math.random() - 0.5) * 1.2;
    s.k = o.k ?? 0.6;
    s.seed = Math.random();
    s.hot = o.hot ?? 0; // how brightly it begins
    [s.r, s.g, s.b] = o.c || SMOKE;
    return s;
  }
  /** Something large goes. size: metres. */
  boom(p, size, v = ZERO) {
    this.flash(p, size * 2.1, [2.6, 1.3, 0.5], 0.26);
    this.flash(p, size * 0.8, [7, 4.6, 2.4], 0.14);
    this.burst(p, null, Math.round(12 + size * 0.7), { speed: size * 3.2, size: 0.5 + size * 0.012, life: 0.9, tail: 0.05, fall: 26, with: v });
    for (let i = 0; i < 7 + size * 0.14; i++) {
      T.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(size * 0.9);
      this.puff(B.copy(p).add(T), T.multiplyScalar(0.9).add(v), {
        size: size * 0.32,
        grow: size * 0.55,
        life: 1.7,
        k: 0.8,
        hot: 2.4 + Math.random() * 3,
      });
    }
  }
  update(dt) {
    const { boat, G } = this.F;
    const cam = G.engine.camera;
    this.dustU.uCam.value.copy(cam.position);
    this.dustU.uVel.value.copy(boat.vel);
    this.dustU.uK.value = Math.min(1, Math.max(0, (boat.vel.length() - 40) / 190)) * 0.5;
    this.sunV.value.copy(this.F.stage.sun).transformDirection(cam.matrixWorldInverse);
    for (const s of this.live) {
      if (!s.on) continue;
      s.t += dt;
      if (s.t >= s.life) {
        s.on = false;
        continue;
      }
      s.v.multiplyScalar(Math.max(0, 1 - s.drag * dt));
      s.v.y -= s.fall * dt;
      s.p.addScaledVector(s.v, dt);
    }
    for (const s of this.puffs) {
      if (!s.on) continue;
      s.t += dt;
      if (s.t >= s.life) {
        s.on = false;
        continue;
      }
      s.v.multiplyScalar(Math.max(0, 1 - 1.4 * dt));
      s.p.addScaledVector(s.v, dt);
      s.size += s.grow * dt * (1 - s.t / s.life);
      s.a += s.w * dt;
    }
  }
  _glow(p, vx, vy, vz, size, r, g, b, core, least = 0.0016) {
    const i = this.i;
    if (i >= this.n) return;
    // a fire right in front of the glass must not be the only thing there is to see
    const e = this.eye;
    const d = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z) / Math.max(size, 0.01);
    if (d < 5) {
      const k = Math.max(0, d - 0.35) / 4.65;
      r *= k;
      g *= k;
      b *= k;
    }
    const { aP, aV, aC } = this.ga;
    aP.setXYZW(i, p.x, p.y, p.z, size);
    aV.setXYZW(i, vx, vy, vz, least);
    aC.setXYZW(i, r, g, b, core);
    this.i++;
  }
  /** Called once per picture, after everything has moved. */
  draw() {
    this.i = 0;
    this.eye = this.F.G.engine.camera.position;
    const go = this.F.boat.vel;
    for (const f of this.beams) f(this);
    for (const s of this.live) {
      if (!s.on) continue;
      const k = 1 - s.t / s.life;
      // a streak is what it moves past the eye, not past the walls
      this._glow(s.p, (s.v.x - go.x) * s.tail, (s.v.y - go.y) * s.tail, (s.v.z - go.z) * s.tail, s.size, s.r * k, s.g * k, s.b * k * k, s.core);
    }
    this.g.instanceCount = this.i;
    for (const a of Object.values(this.ga)) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.i * 4);
      a.needsUpdate = true;
    }
    let j = 0;
    const { aP, aC, aD } = this.ha;
    for (const s of this.puffs) {
      if (!s.on) continue;
      const f = s.t / s.life;
      aP.setXYZW(j, s.p.x, s.p.y, s.p.z, s.size);
      const h = s.hot ? s.hot * Math.max(0, 1 - f * 2.6) ** 2 : 0;
      aC.setXYZW(j, s.r + h, s.g + h * 0.46, s.b + h * 0.14, s.k * Math.min(1, f * 14) * (1 - f) * (1 - f * 0.3));
      aD.setXYZW(j, s.a, s.seed, 0, 1);
      j++;
    }
    this.h.instanceCount = j;
    for (const a of Object.values(this.ha)) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, j * 4);
      a.needsUpdate = true;
    }
  }
  clear() {
    for (const s of this.live) s.on = false;
    for (const s of this.puffs) s.on = false;
  }
  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }
}
const HOT = [7, 3.6, 1.2];
const SMOKE = [0.5, 0.36, 0.28];
const ZERO = new THREE.Vector3();
const B = new THREE.Vector3();

// While you fly, the engine draws the flight's own two scenes instead of the level's: the open air (metres, near to nine
// kilometres off) and the cockpit (centimetres). Nothing in the level is touched, and give() puts everything back.
import * as THREE from 'three';
import { makeBackdrop } from '../../gfx/backdrop.js';
import { clamp } from '../../core/util.js';
import { SUN, bakeSky, MOOD, mood } from '../../gfx/backdrop/sky.js';

const LEFT = new THREE.Color(-1, -1, -1); // the dust a held flight left on the screen: ours, not a colour of the level's

// A bank of dust: what one stretch of the Gap goes over into the next behind. It is outside the glass, it has the colour of the
// sky it is in, and it goes past.
const BANK_V = 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BANK_F = /* glsl */ `
precision highp float; precision highp samplerCube;
varying vec2 vQ; uniform sampler2D uNoise; uniform samplerCube tSky; uniform mat3 uToSky; uniform vec3 uFwd, uRight, uUp; uniform vec2 uLens; uniform float uVeil, uT;
${MOOD}
void main(){
  vec2 q = vQ*uLens; vec3 ray = normalize(uFwd + q.x*uRight + q.y*uUp); float r = length(q) + .03, a = atan(q.y, q.x), z = uT + .5/r;
  float n = texture2D(uNoise, vec2(a*.47746, z*.21)).r*.42 + texture2D(uNoise, vec2(a*.95493 + .3, z*.55)).g*.33 + texture2D(uNoise, vec2(a*2.38732, z*.13 + .5)).b*.25;
  n = smoothstep(.22, .78, n); vec3 c = inMood(textureLod(tSky, uToSky*ray, 5.0).rgb);
  c *= mix(vec3(.42,.52,.60), vec3(1.30,1.18,1.06), n); c *= .8 + .5*exp(-r*r*2.4);
  gl_FragColor = vec4(c, smoothstep(n*.55, n*.55 + .45, uVeil));
}`;

export class Stage {
  constructor(G, L, hour) {
    this.G = G;
    this.scene = new THREE.Scene();
    this.scene.name = 'flight';
    this.inner = new THREE.Scene();
    this.inner.name = 'cockpit';
    this.vm = new THREE.PerspectiveCamera(60, 1.7, 0.03, 40);
    this.bd = makeBackdrop(G, L, { view: 'flight', hour });
    this.sun = this.bd.sun;
    this.pupil = 1;
    this.veil = 0; // dust over the glass, 0..1
    this.veilTo = 0;
    this.veilRate = 1;
    this.colour = new THREE.Color(0.55, 0.33, 0.21);
    this.was = null;
    this._bank(G);
  }
  _bank(G) {
    const flat = (v) => new THREE.Vector3(v.x, 0, v.z).normalize();
    const turn = new THREE.Quaternion().setFromUnitVectors(flat(this.sun), flat(SUN));
    const vec = () => ({ value: new THREE.Vector3() });
    this.bankU = {
      uNoise: G.engine.mats.noise, uMood: mood, tSky: bakeSky(G.engine.renderer, G.engine.tier).u, uToSky: { value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(turn)) },
      uFwd: vec(), uRight: vec(), uUp: vec(), uLens: { value: new THREE.Vector2(1, 1) }, uVeil: { value: 0 }, uT: { value: 0 },
    }; // prettier-ignore
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const m = new THREE.ShaderMaterial({ name: 'bank', uniforms: this.bankU, vertexShader: BANK_V, fragmentShader: BANK_F, transparent: true, depthTest: false, depthWrite: false });
    this.bank = new THREE.Mesh(g, m);
    this.bank.frustumCulled = false;
    this.bank.renderOrder = 60;
    this.scene.add(this.bank);
  }
  take() {
    const E = this.G.engine;
    const c = E.camera;
    const P = this.G.player;
    const { fadeC } = E.post.u;
    this.was = {
      scene: E.scene, vmScene: E.vmScene, vmCamera: E.vmCamera, backdrop: E.backdrop, near: c.near, far: c.far, fov: c.fov, yaw: P?.yaw ?? 0, pitch: P?.pitch ?? 0,
      ring: E.post.u.ring?.value.clone(), hurt: E.post.u.hurt?.value ?? 0, vis: this.bd.visible, expo: E.post.u.expo.value, fadeC: fadeC.value.equals(LEFT) ? new THREE.Color(0, 0, 0) : fadeC.value.clone(),
    }; // prettier-ignore
    E.scene = this.scene;
    E.vmScene = this.inner;
    E.vmCamera = this.vm;
    E.backdrop = this.bd;
    c.near = 0.8;
    c.far = 9000;
    this.vm.aspect = c.aspect;
    c.updateProjectionMatrix();
    this.vm.updateProjectionMatrix();
  }
  give() {
    const w = this.was;
    if (!w) return;
    this.was = null;
    const E = this.G.engine;
    const c = E.camera;
    Object.assign(E, { scene: w.scene, vmScene: w.vmScene, vmCamera: w.vmCamera, backdrop: w.backdrop });
    for (const k of [c, w.vmCamera]) k.aspect = this.vm.aspect;
    w.vmCamera.updateProjectionMatrix();
    c.near = w.near;
    c.far = w.far;
    c.fov = w.fov;
    c.updateProjectionMatrix();
    if (w.ring) E.post.u.ring.value.copy(w.ring);
    const P = this.G.player;
    if (P) {
      P.yaw = w.yaw;
      P.pitch = w.pitch;
    }
    // hold: whoever comes next opens the picture
    const { fade, fadeC, expo } = E.post.u;
    expo.value = w.expo;
    fade.value = this.hold ? 1 : 0;
    fadeC.value.copy(this.hold ? this.colour : w.fadeC);
    if (this.hold) LEFT.copy(this.colour);
  }
  /** Is this what a held flight left on the screen? */
  ours(c) {
    return c.equals(LEFT);
  }
  /** Fields of view: the world's may stretch with speed, the cockpit's does not. */
  lens(world, inner) {
    const E = this.G.engine;
    E.setFov(world);
    const a = this.vm.aspect;
    const f = a < 1 ? clamp(inner * (1.25 - a * 0.25), inner, 88) : inner;
    if (Math.abs(this.vm.fov - f) > 0.01) {
      this.vm.fov = f;
      this.vm.updateProjectionMatrix();
    }
  }
  /** The pupil: slow to open in the dark, quick to close in the light. */
  iris(to, dt) {
    if (!this.was) return;
    this.pupil += clamp(to - this.pupil, -dt * 0.75, dt * 0.55);
    this.G.engine.post.u.expo.value = this.was.expo * this.pupil;
  }
  /** Dust over everything, or clear again. */
  dust(to, sec, colour) {
    this.veilTo = to;
    this.veilRate = 1 / Math.max(sec, 0.01);
    this.plain = !!colour; // a flat colour over everything (the dark), or a bank of dust outside the glass
    if (colour) this.colour.setRGB(...colour);
    else this.colour.setRGB(0.55, 0.33, 0.21);
  }
  update(dt) {
    const d = this.veilTo - this.veil;
    this.veil += Math.sign(d) * Math.min(Math.abs(d), this.veilRate * dt);
    this.bankU.uT.value = (this.bankU.uT.value + dt * (this.G.settings?.reduce ? 0.5 : 2.3)) % 100;
    this.bd.update(dt);
  }
  /** Just before the picture: the fade is shared with the script, which may be using it. */
  draw() {
    const u = this.G.engine.post.u;
    const flat = this.plain ? this.veil : 0;
    if (flat > 0 || this.mine) {
      u.fade.value = flat;
      u.fadeC.value.copy(this.colour);
      this.mine = flat > 0;
    }
    this.bank.visible = !this.plain && this.veil > 0;
    if (this.bank.visible) {
      const c = this.G.engine.camera;
      const b = this.bankU;
      c.updateMatrixWorld();
      c.matrixWorld.extractBasis(b.uRight.value, b.uUp.value, b.uFwd.value);
      b.uFwd.value.negate();
      const t = Math.tan((c.fov * Math.PI) / 360);
      b.uLens.value.set(t * c.aspect, t);
      b.uVeil.value = this.veil;
    }
    this.bd.visible = true;
  }
  /** Have every shader ready before the first picture. */
  async compile() {
    const E = this.G.engine;
    const r = E.renderer;
    r.setRenderTarget(E.post.hdr);
    const all = Promise.all([r.compileAsync(this.scene, E.camera), r.compileAsync(this.inner, this.vm), r.compileAsync(this.bd.scene, this.bd.camera)]);
    r.setRenderTarget(null);
    await Promise.race([all.catch(() => {}), new Promise((ok) => setTimeout(ok, 9000))]);
  }
  dispose() {
    this.give();
    this.bank.geometry.dispose();
    this.bank.material.dispose();
    this.bd.dispose();
  }
}

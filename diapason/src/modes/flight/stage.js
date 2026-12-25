// While you fly, the engine draws the flight's own two scenes instead of the level's: the open air (metres, near to nine
// kilometres off) and the cockpit (centimetres). Nothing in the level is touched, and give() puts everything back.
import * as THREE from 'three';
import { makeBackdrop } from '../../gfx/backdrop.js';
import { clamp } from '../../core/util.js';

const LEFT = new THREE.Color(-1, -1, -1); // the dust a held flight left on the screen: ours, not a colour of the level's

export class Stage {
  constructor(G, L) {
    this.G = G;
    this.scene = new THREE.Scene();
    this.scene.name = 'flight';
    this.inner = new THREE.Scene();
    this.inner.name = 'cockpit';
    this.vm = new THREE.PerspectiveCamera(60, 1.7, 0.03, 40);
    this.bd = makeBackdrop(G, L, { view: 'flight' });
    this.sun = this.bd.sun;
    this.pupil = 1;
    this.veil = 0; // dust over the glass, 0..1
    this.veilTo = 0;
    this.veilRate = 1;
    this.colour = new THREE.Color(0.55, 0.33, 0.21);
    this.was = null;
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
    if (colour) this.colour.setRGB(...colour);
  }
  update(dt) {
    const d = this.veilTo - this.veil;
    this.veil += Math.sign(d) * Math.min(Math.abs(d), this.veilRate * dt);
    this.bd.update(dt);
  }
  /** Just before the picture: the fade is shared with the script, which may be using it. */
  draw() {
    const u = this.G.engine.post.u;
    if (this.veil > 0 || this.mine) {
      u.fade.value = this.veil;
      u.fadeC.value.copy(this.colour);
      this.mine = this.veil > 0;
    }
    this.bd.visible = true;
  }
  /** Have every shader ready before the first picture. */
  async compile() {
    const E = this.G.engine;
    const r = E.renderer;
    r.setRenderTarget(E.post.hdr);
    const all = Promise.all([r.compileAsync(this.scene, E.camera), r.compileAsync(this.inner, this.vm)]);
    r.setRenderTarget(null);
    await Promise.race([all.catch(() => {}), new Promise((ok) => setTimeout(ok, 9000))]);
  }
  dispose() {
    this.give();
    this.bd.dispose();
  }
}

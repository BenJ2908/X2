// Renderer shell: quality tiers, three stacked passes (far backdrop, level, held weapon), sharpness that follows the machine.
import * as THREE from 'three';
import { Post } from '../gfx/post.js';
import { MaterialLib } from '../gfx/materials.js';
import { Pace } from './pace.js';
import { clamp } from './util.js';

export const TIERS = {
  low: {
    name: 'low',
    dpr: 1,
    msaa: 0,
    fxaa: true,
    bloom: 3,
    tex: 512,
    surfaces: 22, // so many painted surfaces are kept from one deck to the next (gfx/texgen.js)
    aniso: 2,
    lights: 2,
    particles: 500,
    shadow: 0,
    env: 64,
    rays: 7,
    detail: 0,
    seg: 1.7,
    light: 'low', // which finished light fits: tiers with the same detail and seg share a file (gfx/light.js)
  },
  medium: {
    name: 'medium',
    dpr: 1.5,
    msaa: 0,
    fxaa: true,
    bloom: 4,
    tex: 512,
    surfaces: 28,
    aniso: 4,
    lights: 3,
    particles: 1100,
    shadow: 1024,
    env: 128,
    rays: 10,
    detail: 1,
    seg: 1.1,
    light: 'fine',
  },
  high: {
    name: 'high',
    dpr: 2,
    msaa: 4,
    fxaa: false,
    bloom: 5,
    tex: 1024,
    surfaces: 24,
    aniso: 8,
    lights: 4,
    particles: 2200,
    shadow: 2048,
    env: 128,
    rays: 14,
    detail: 1,
    seg: 1.1,
    light: 'fine',
  },
};
/** Sensible starting tier for this machine. */
export function guessTier() {
  const touch = matchMedia?.('(pointer: coarse)').matches,
    cores = navigator.hardwareConcurrency || 4,
    mem = navigator.deviceMemory || 4;
  if (touch) return cores >= 6 && mem >= 4 ? 'medium' : 'low';
  return cores >= 8 ? 'high' : 'medium';
}

export class Engine {
  constructor(canvas, tierName) {
    this.canvas = canvas;
    this.tier = TIERS[tierName] || TIERS.medium;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.autoClear = false;
    // asking after every shader whether it went well makes the page wait for each one: only where they are being written
    this.renderer.debug.checkShaderErrors = globalThis.checkShaders ?? /^(localhost|127\.)/.test(location.hostname);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = this.tier.shadow > 0;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.mats = new MaterialLib(this.renderer, this.tier);
    this.post = new Post(this.renderer, this.tier);
    this.camera = new THREE.PerspectiveCamera(74, 1, 0.06, 420);
    this.camera.rotation.order = 'YXZ';
    this.baseFov = 74;
    this.scene = new THREE.Scene();
    this.vmScene = new THREE.Scene();
    this.vmCamera = new THREE.PerspectiveCamera(52, 1, 0.01, 10);
    this.vmVisible = false;
    this.backdrop = null; // { scene, camera, scale, origin } drawn first, at its own scale
    this.scale = 1;
    this.adaptive = true;
    this.blind = false; // test runs that never look at the picture: skip what is only for the eye
    this.pace = new Pace(
      (k) => {
        this.scale = k;
        if (k <= 0.8) this.post.plain(); // the samples cost more than anything else here, and are missed less than sharpness
        this.resize();
      },
      () => this.onStrain?.(),
    );
    this.lost = false;
    this.maxPixels = 2.6e6;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true; // main.js puts up the notice
    });
    this.resize();
    this.post.prepare();
  }
  resize() {
    const w = Math.max(2, this.canvas.clientWidth || innerWidth),
      h = Math.max(2, this.canvas.clientHeight || innerHeight);
    // the limit first and the sharpness after it: the other way round, softening does nothing on a 4K or Retina screen
    const dpr = Math.min(devicePixelRatio || 1, this.tier.dpr, Math.sqrt(this.maxPixels / (w * h))) * this.scale;
    const W = Math.max(2, Math.round(w * dpr)),
      H = Math.max(2, Math.round(h * dpr));
    this.cssW = w;
    this.cssH = h;
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(W, H, false);
      this.post.setSize(W, H);
    }
    for (const c of [this.camera, this.vmCamera, this.backdrop?.camera])
      if (c) {
        c.aspect = w / h;
        c.updateProjectionMatrix();
      }
  }
  setFov(f) {
    const a = this.camera.aspect,
      v = a < 1 ? clamp(f * (1.25 - a * 0.25), f, 100) : f;
    if (Math.abs(this.camera.fov - v) > 0.01) {
      this.camera.fov = v;
      this.camera.updateProjectionMatrix();
    }
  }
  /**
   * Have the shaders for these [scene, camera] pairs made, all at once: at the first picture they would be made one after the
   * other, and some drivers take a second over each. Resolves when they are ready, or after a while whatever happens.
   */
  async compile(pairs, patience = 12000) {
    if (this.blind || this.lost) return;
    const r = this.renderer;
    r.setRenderTarget(this.post.hdr);
    const all = pairs.filter(Boolean).map(([s, c]) => {
      const done = r.compileAsync(s, c).catch(() => {});
      this.keep(s);
      return done;
    });
    r.setRenderTarget(null);
    await Promise.race([Promise.all(all), new Promise((ok) => setTimeout(ok, patience))]);
  }
  /**
   * What has been compiled for a scene stays, for most decks are drawn with the same few dozen programs. three lets go of a program when
   * the last material that uses it is thrown away; so one material for each program goes without telling anybody.
   */
  keep(scene) {
    this.kept ??= new Set();
    scene?.traverse((o) => {
      for (const m of [o.material].flat()) {
        const own = m && this.renderer.properties?.get(m).programs; // cache key -> program
        const said = m?._listeners?.dispose;
        if (!own || !said) continue;
        let first = false;
        for (const k of own.keys()) {
          first ||= !this.kept.has(k);
          this.kept.add(k);
        }
        if (first) said.length = 0;
      }
    });
  }
  /** Everything there is to draw at the moment, for compile(). */
  views() {
    const bd = this.backdrop;
    return [[this.scene, this.camera], [this.vmScene, this.vmCamera], bd && [bd.scene, bd.camera]];
  }
  /** One frame took this long: be softer or sharper accordingly (core/pace.js). */
  adapt(ms) {
    if (this.adaptive) this.pace.frame(ms);
  }
  render(target = null) {
    if (this.lost) return;
    const r = this.renderer,
      p = this.post;
    r.info.reset();
    r.setRenderTarget(p.hdr);
    r.clear(true, true, true);
    const bd = this.backdrop;
    if (bd && bd.visible !== false) {
      const c = bd.camera,
        k = bd.scale;
      if (!bd.free) {
        c.quaternion.copy(this.camera.quaternion);
        c.position.copy(this.camera.position).multiplyScalar(k).add(bd.origin);
        if (c.fov !== this.camera.fov || c.aspect !== this.camera.aspect) {
          c.fov = this.camera.fov;
          c.aspect = this.camera.aspect;
          c.updateProjectionMatrix();
        }
      }
      // three gathers the samples up after every render(). Once is enough, after the level, and on small machines it is dear
      const n = p.hdr.samples;
      p.hdr.samples = 0;
      r.render(bd.scene, c);
      p.hdr.samples = n;
      r.clear(false, true, false);
    }
    r.render(this.scene, this.camera);
    if (this.vmVisible) {
      r.clear(false, true, false);
      r.render(this.vmScene, this.vmCamera);
    }
    p.finish(target);
    r.setRenderTarget(null);
  }
}

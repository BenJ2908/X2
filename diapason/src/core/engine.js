// Renderer shell: quality tiers, three stacked passes (far backdrop, level, held weapon), adaptive resolution.
import * as THREE from 'three';
import { Post } from '../gfx/post.js';
import { MaterialLib } from '../gfx/materials.js';
import { clamp } from './util.js';

export const TIERS = {
  low: {
    name: 'low',
    dpr: 1,
    msaa: 0,
    fxaa: true,
    bloom: 3,
    tex: 512,
    aniso: 2,
    lights: 2,
    particles: 500,
    shadow: 0,
    env: 64,
    rays: 7,
    detail: 0,
    seg: 1.7,
  },
  medium: {
    name: 'medium',
    dpr: 1.5,
    msaa: 0,
    fxaa: true,
    bloom: 4,
    tex: 512,
    aniso: 4,
    lights: 3,
    particles: 1100,
    shadow: 1024,
    env: 128,
    rays: 10,
    detail: 1,
    seg: 1.4,
  },
  high: {
    name: 'high',
    dpr: 2,
    msaa: 4,
    fxaa: false,
    bloom: 5,
    tex: 1024,
    aniso: 8,
    lights: 4,
    particles: 2200,
    shadow: 2048,
    env: 128,
    rays: 14,
    detail: 1,
    seg: 1.1,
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
    this._ft = 16;
    this._t = 0; // frames since the last change of scale
    this._wait = 300; // smooth frames before trying a sharper picture; doubles each time that turns out badly
    this._tried = false;
    this.lost = false;
    this.maxPixels = 2.6e6;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true; // main.js puts up the notice
    });
    this.resize();
  }
  resize() {
    const w = Math.max(2, this.canvas.clientWidth || innerWidth),
      h = Math.max(2, this.canvas.clientHeight || innerHeight);
    let dpr = Math.min(devicePixelRatio || 1, this.tier.dpr) * this.scale;
    dpr = Math.min(dpr, Math.sqrt(this.maxPixels / (w * h)));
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
   * Nudge resolution so slow machines stay playable. Softens the picture quickly when frames are late; when they have been
   * on time for a while it tries one step sharper, and waits twice as long before the next try if that was too much.
   */
  adapt(ms) {
    if (!this.adaptive || ms > 250) return; // a long stop is a tab in the background or something loading
    this._ft += (ms - this._ft) * 0.05;
    if (++this._t < 45) return;
    const f = this._ft;
    if (f > 22 && this.scale > 0.5) {
      if (this._tried && this._t < 600) this._wait = Math.min(7200, this._wait * 2);
      this._scaleTo(this.scale - (f > 34 ? 0.2 : 0.1), false);
    } else if (f < 17.8 && this.scale < 1 && this._t > this._wait) this._scaleTo(this.scale + 0.1, true);
  }
  _scaleTo(k, tried) {
    this.scale = Math.round(clamp(k, 0.5, 1) * 100) / 100;
    this._tried = tried;
    this._t = 0;
    this._ft = Math.min(this._ft, 20);
    this.resize();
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
      r.render(bd.scene, c);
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

// three.js without a graphics card: everything but the renderer is real. For tools/dry.mjs, which puts it in the place of 'three'.
export * from '../../vendor/three.module.min.js';
import * as T from '../../vendor/three.module.min.js';
import { anything } from './page.mjs';
export class WebGLRenderer {
  constructor(o = {}) {
    this.domElement = o.canvas || document.createElement('canvas');
    this.info = { memory: { geometries: 0, textures: 0 }, render: { calls: 0, triangles: 0 }, programs: [], reset() {}, autoReset: true };
    this.capabilities = { isWebGL2: true, maxTextureSize: 8192, maxTextures: 16, maxSamples: 4, maxVaryings: 30, precision: 'highp', getMaxAnisotropy: () => 8 };
    this.coordinateSystem = 2000; this.shadowMap = {}; this.extensions = { has: () => true, get: () => null, init() {} }; this.properties = { get: () => ({}) };
    this.state = anything(); this.xr = { enabled: false }; this.w = 960; this.h = 540;
    return new Proxy(this, { get: (t, k) => (k in t ? t[k] : (t[k] = () => undefined)), set: (t, k, v) => ((t[k] = v), true) });
  }
  getContext() { return anything(); }
  getSize(v) { return v.set(this.w, this.h); }
  getDrawingBufferSize(v) { return v.set(this.w, this.h); }
  setSize(w, h) { this.w = w; this.h = h; }
  getPixelRatio() { return 1; }
  getRenderTarget() { return null; }
  getClearColor(c) { return c; }
  getClearAlpha() { return 1; }
  getViewport(v) { return v; }
  readRenderTargetPixels(t, x, y, w, h, b) { b.fill(128); }
  async readRenderTargetPixelsAsync(t, x, y, w, h, b) { b.fill(128); return b; }
  async compileAsync() {}
}
export class PMREMGenerator {
  fromScene() { return new T.WebGLRenderTarget(16, 16); }
  fromCubemap() { return new T.WebGLRenderTarget(16, 16); }
  fromEquirectangular() { return new T.WebGLRenderTarget(16, 16); }
  compileCubemapShader() {} compileEquirectangularShader() {} dispose() {}
}

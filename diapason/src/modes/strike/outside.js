// What is laid over Tacet at the very end: its street lamps, brought near by the bending light, which go out district by district
// from one side to the other; or one window, on the dark side. The moon itself, and its going, are in gfx/backdrop/planets.js.
import * as THREE from 'three';
import { HASH } from '../../gfx/backdrop/citymat.js';
import { SUN, WARP } from '../../gfx/backdrop/sky.js';

// ---- the moon ---------------------------------------------------------------------------------------------------------
const MOON_VERT = /* glsl */ `
uniform vec3 uC, uU, uV; uniform float uWide; varying vec3 vD;
void main(){ vec3 d = uC + (uU*position.x + uV*position.y)*uWide; vD = mat3(modelMatrix)*d; gl_Position = (projectionMatrix*vec4(mat3(viewMatrix)*vD, 1.0)).xyww; }`;
const MOON_FRAG = /* glsl */ `
precision highp float; precision highp int;
uniform samplerCube tSky; uniform vec3 uC, uU, uV, uSun; uniform float uR, uWide, uTime, uLit, uOut, uWhite, uWin; uniform vec2 uWinAt; varying vec3 vD;
${HASH}
${WARP}
// streets: lamps along rings and spokes round the middle of each district, the way towns are laid out there
float lamps(vec2 p, float size, vec4 r, float px){
  float d = length(p), a = atan(p.y, p.x), every = size*.21, id = floor(d/every + .5), on = 0.0;
  float round_ = abs(d - id*every), n = max(3.0, floor(id*7.0)), k = a/6.2832*n + r.y*7.0, cell = floor(k), along = abs(fract(k) - .5)*6.2832*max(d, .001)/n;
  vec4 h = h4(ivec3(int(cell), int(id), int(r.x*4096.0)));
  float w = max(px*.75, size*.018); on = exp(-(round_*round_ + along*along)/(w*w))*step(.22, h.x)*(.4 + h.y)*min(1.0, size*.05/px);
  on += exp(-d*d/(w*w*2.5))*1.6;
  return on*smoothstep(size*1.12, size*.55, d) + .035*smoothstep(size, 0.0, d);
}
void main(){
  vec3 d = warp(normalize(vD)); vec2 q = vec2(dot(d, uU), dot(d, uV))/uR; float rc = length(q), px = max(length(fwidth(q))*.7, 1e-4);
  float disc = smoothstep(1.0 + px, 1.0 - px, rc), h = sqrt(max(1.0 - rc*rc, 0.0)); vec3 n = uU*q.x + uV*q.y - uC*h;
  float night = smoothstep(.32, -.05, dot(n, uSun))*smoothstep(0.0, .35, h);
  // districts
  vec2 g = q*2.35 + 7.0, gi = floor(g); float best = 9.0; vec2 mid = vec2(0.0); vec4 r = vec4(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 c = gi + vec2(x, y); vec4 k = h4(ivec3(ivec2(c), 11)); vec2 m = c + .18 + .64*k.xy; float e = distance(g, m); if (e < best){ best = e; mid = m; r = k; } }
  vec2 m = (mid - 7.0)/2.35; float order = clamp(m.x*.5 + .5, 0.0, 1.0)*.84 + r.z*.13 + .02;
  float on = 1.0 - smoothstep(order - .012, order + .004, uOut*1.02);
  on *= 1.0 - .8*step(order - .035, uOut)*step(uOut, order)*step(.5, fract(uTime*7.0 + r.w)); // one last flicker
  vec3 c = mix(vec3(1.0, .64, .30), vec3(1.0, .88, .66), r.w)*lamps(q - m, .30 + .15*r.w, r, px)*on*night*disc*uLit*3.4;
  c += vec3(1.0, .94, .84)*uWhite*(4.2*exp(-rc*rc*3.4) + .8*exp(-rc*1.9))*smoothstep(uWide/uR, uWide/uR*.35, rc);
  float w = length(q - uWinAt), z = px*1.25; c += vec3(1.0, .74, .40)*uWin*(exp(-w*w/(z*z))*9.0 + .34*exp(-w*w/(z*z*40.0)) + .05*exp(-w*w*22.0));
  gl_FragColor = vec4(c, 0.0);
}`;

/** All numbers 0..1, except lens: how many times nearer the bending light brings it. */
export class Moon {
  constructor(G, L) {
    const bd = (this.bd = L.backdrop);
    const t = (this.t = bd.tacet.u);
    this.was = { R: t.uR.value, ext: t.uExt.value };
    this.u = { tSky: t.tSky, uC: t.uC, uU: t.uU, uV: t.uV, uSun: { value: SUN }, uR: t.uR, uWarp: bd.u.uWarp, uWide: { value: t.uR.value * 3.2 }, uTime: { value: 0 }, uLit: { value: 0 }, uOut: { value: 0 }, uWhite: { value: 0 }, uWin: { value: 0 }, uWinAt: { value: new THREE.Vector2(-0.36, -0.2) } };
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ name: 'moon end', uniforms: this.u, vertexShader: MOON_VERT, fragmentShader: MOON_FRAG, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -79; // straight after the moon itself
    bd.scene.add(this.mesh);
  }
  /** With nothing in it, there is nothing to see. */
  set({ lens = 1, ext = this.was.ext, lit = 0, out = 0, white = 0, win = 0 }) {
    const { u, t, was } = this;
    t.uR.value = was.R * lens;
    t.uExt.value = ext * lens;
    u.uWide.value = was.R * lens * 3.2;
    u.uLit.value = lit;
    u.uOut.value = out;
    u.uWhite.value = white;
    u.uWin.value = win;
    this.mesh.visible = lit > 0 || white > 0 || win > 0;
    // the lamps are behind the girders of the Gap; a glare is in front of everything, or the end of the Gap would cut it square
    this.mesh.renderOrder = white > 0 ? 60 : -79;
    this.mesh.material.depthTest = !(white > 0);
  }
  update(dt) {
    this.u.uTime.value = (this.u.uTime.value + dt) % 600;
  }
  dispose() {
    this.t.uR.value = this.was.R;
    this.t.uExt.value = this.was.ext;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

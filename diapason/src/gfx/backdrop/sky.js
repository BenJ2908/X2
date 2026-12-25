// The dust. A cloud the colour of peach skin and strong tea, marched once into a cube at load,
// then drawn every frame as a few texture reads with a slow drift laid over it.
import * as THREE from 'three';
import { dustVolume } from './noise.js';

/** Direction in the station frame (tines run along -z, y is up): degrees right of straight down the Gap, degrees up. */
export const skyDir = (az, el) => {
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
};
export const SUN = skyDir(28, 20);
export const SUN_COLOR = new THREE.Color(1.0, 0.86, 0.62);

// The hour of the day. The cloud is painted once and is the same for the whole game. A view may let its shadows turn another
// colour while the light in it stays the colour of peach skin: rgb is that colour, as bright as white is, and w how far they
// go. Shared by everything that takes its colour from the dust; whichever outside is about to be drawn sets it.
export const mood = { value: new THREE.Vector4(1, 1, 1, 0) };
/** The hours there are. A level asks for one in its definition, hour: 'dusk', and everything it sees outside follows. */
export const HOURS = {
  day: [1, 1, 1, 0], // peach skin and strong tea: the title and the first days
  haze: [0.5, 1.05, 1.8, 0.45], // mauve
  dusk: [0.5, 1.05, 1.8, 0.75], // slate blue behind gold
  late: [0.8, 0.95, 1.9, 0.75], // violet
  night: [0.32, 0.62, 1.3, 0.92], // deep blue, and only the brightest edges still lit
};
export const MOOD = /* glsl */ `
uniform vec4 uMood;
vec3 inMood(vec3 c){ float l = dot(c, vec3(.30,.59,.11)); return mix(c, l*uMood.rgb, uMood.a*(1.0 - smoothstep(.16, .72, l))); }`;

const DIRS = /* glsl */ `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;

// Pass one: march through the cloud. rgb = light, a = how much of what is behind still shows.
const MARCH = /* glsl */ `
precision highp float; precision highp sampler3D;
uniform sampler3D tN; uniform vec3 uSun; uniform float uSteps;
varying vec3 vD;
const vec3 PEACH = vec3(1.0,.585,.355), TEA = vec3(.42,.150,.052), ROSE = vec3(.60,.205,.175), UMBER = vec3(.150,.056,.044);
const float NEAR = 1.3, FAR = 4.5;
vec3 warp; float macro;
// Banks of dust put where the views want them, and lanes kept clear for the moon and the sun.
float bank(vec3 d, vec3 c, float inner, float outer){ return smoothstep(outer, inner, dot(d, c)); }
float bias(vec3 d){
  float k = 0.0;
  k += .17*bank(d, normalize(vec3(-.52,.50,-.72)), .985, .80);
  k += .13*bank(d, normalize(vec3(.80,.10,-.55)), .98, .84);
  k += .12*bank(d, normalize(vec3(-.93,-.12,-.35)), .97, .80);
  k += .14*bank(d, normalize(vec3(.35,-.25,.90)), .96, .72);
  k -= .16*bank(d, vec3(0.0,0.0,-1.0), 1.0, .93);
  k -= .13*bank(d, uSun, 1.0, .95);
  return k;
}
float cover(float r){ return mix(.66, .475, smoothstep(1.3, 2.5, r)) - .26*smoothstep(3.3, 4.5, r) - macro; }
float shape(vec3 p, float r){
  vec3 q = p + warp;
  float s = texture(tN, q*.215 + .05).r*.66 + texture(tN, q*.66 + .31).r*.34, c = cover(r);
  return smoothstep(c, c + .16, s);
}
float erode(float f, vec3 p){
  float e = texture(tN, p*1.45 + .11).g*1.05 + texture(tN, p*3.6 + .43).g*.50;
  return clamp(f - (1.0 - f)*(1.33 - e), 0.0, 1.0);
}
float hg(float c, float g){ float k = 1.0 + g*g - 2.0*g*c; return (1.0 - g*g)/(k*sqrt(k)); }
void main(){
  vec3 d = normalize(vD);
  float mu = clamp(dot(d, uSun), -1.0, 1.0), toward = .5 + .5*mu;
  macro = bias(d);
  // the side of the cloud away from the sun is a long way from the light
  float lit = mix(.34, 1.0, smoothstep(.0, .78, toward));
  // what shows through the holes: more dust, very far off, itself unevenly lit
  vec4 far = texture(tN, d*.21 + .5), far2 = texture(tN, d*.62 + .2);
  float drift = far.b*.6 + far2.a*.4;
  vec3 back = mix(vec3(.052,.017,.022), vec3(.25,.098,.055),
    smoothstep(.34, .66, drift))*(.45 + .75*toward) + vec3(.70,.36,.17)*(.55*pow(max(mu, 0.0), 9.0) + .13*pow(toward, 3.0));
  float phase = .40 + .20*hg(mu, .58) + .10*hg(mu, -.30);
  vec3 sun = vec3(1.0,.83,.56)*1.75*lit;
  float T = 1.0; vec3 L = vec3(0.0);
  float dt = (FAR - NEAR)/uSteps, t = NEAR + dt*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
  for (float i = 0.0; i < 72.0; i++){
    if (i >= uSteps || T < .02) break;
    vec3 p = d*t;
    vec4 w = texture(tN, p*.095 + vec3(.13,.71,.37));
    warp = (w.baa - .5)*vec3(1.4,1.0,1.4);
    float f = shape(p, t);
    if (f > .004){
      float r = erode(f, p);
      if (r > .003){
        vec3 a1 = p + uSun*.06, a2 = p + uSun*.18, a3 = p + uSun*.44;
        float f1 = shape(a1, t), f2 = shape(a2, t);
        float tau = erode(f1, a1)*.075 + clamp(f2*1.25 - .22, 0.0, 1.0)*.15 + shape(a3, t)*.30 + shape(p + uSun*1.0, t)*.42;
        float sh = exp(-tau*9.5)*.88 + exp(-tau*2.0)*.12;
        vec3 alb = mix(TEA, PEACH, smoothstep(.36,.62, w.b*.55 + w.a*.45));
        vec3 amb = mix(UMBER, ROSE, clamp(.24 + .28*d.y + .40*(1.0 - r), 0.0, 1.0))*mix(.62, 1.0, toward);
        vec3 S = alb*sun*sh*phase + amb*(.26 + .5*alb);
        S = mix(S, vec3(.52,.225,.120)*(.34 + .66*toward), smoothstep(1.7, 5.0, t)*.55);
        float a = 1.0 - exp(-r*dt*9.0);
        L += T*a*S; T *= 1.0 - a;
      }
    }
    t += dt;
  }
  gl_FragColor = vec4(L + T*back, T);
}`;

// Pass two: smooth the grain of pass one, and pull soft shafts out of the gaps around the sun.
const SETTLE = /* glsl */ `
uniform samplerCube tIn; uniform vec3 uSun; uniform float uPx, uRays;
varying vec3 vD;
void main(){
  vec3 d = normalize(vD), u = normalize(cross(d, abs(d.y) < .9 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0))), v = cross(d, u);
  vec4 c = textureCube(tIn, d)*.20;
  for (int i = 0; i < 8; i++){
    float a = float(i)*.7853982 + .39, r = i%2 == 0 ? .75 : 1.3;
    c += textureCube(tIn, d + (u*cos(a) + v*sin(a))*uPx*r)*.10;
  }
  float mu = dot(d, uSun), shaft = 0.0, jit = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
  if (mu > .2 && uRays > 0.0){
    for (int i = 0; i < 20; i++){
      float k = (float(i) + jit)/20.0;
      vec3 q = normalize(mix(d, uSun, k*.94));
      float m = max(dot(q, uSun), 0.0);
      shaft += textureCube(tIn, q).a*pow(m, 40.0)*(1.0 - k*.55);
    }
    c.rgb += vec3(1.0,.70,.42)*shaft/20.0*uRays*smoothstep(.2, .95, mu)*mix(.5, 1.0, c.a);
  }
  gl_FragColor = c;
}`;

// One cube for the whole game, handed out as one shared uniform, so that a sharper one can take its place while a picture
// is up: { texture, size, done, u, lod }.
const sky = { texture: null, size: 0, done: false, u: { value: null }, lod: { value: 3.8 } };
let job = null;

/** Draw a shader on all six walls of a cube, one wall for each step. */
function* paint(renderer, target, frag, uniforms) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms, vertexShader: DIRS,
    fragmentShader: frag });
  const box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), mat);
  const scene = new THREE.Scene();
  scene.add(box);
  const rig = new THREE.CubeCamera(0.1, 10, target);
  rig.coordinateSystem = renderer.coordinateSystem;
  rig.updateCoordinateSystem();
  rig.updateMatrixWorld();
  const mips = target.texture.generateMipmaps;
  for (let i = 0; i < 6; i++) {
    const was = renderer.getRenderTarget();
    target.texture.generateMipmaps = mips && i === 5;
    renderer.setRenderTarget(target, i);
    renderer.render(scene, rig.children[i]);
    renderer.setRenderTarget(was);
    if (i < 5) yield;
  }
  target.texture.generateMipmaps = mips;
  box.geometry.dispose();
  mat.dispose();
}
function* bake(renderer, size, steps) {
  const opts = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, depthBuffer: false };
  const raw = new THREE.WebGLCubeRenderTarget(size, { ...opts, minFilter: THREE.LinearFilter, generateMipmaps: false });
  const rt = new THREE.WebGLCubeRenderTarget(size, { ...opts, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  yield* paint(renderer, raw, MARCH, { tN: { value: dustVolume() }, uSun: { value: SUN }, uSteps: { value: steps } });
  yield;
  yield* paint(renderer, rt, SETTLE, { tIn: { value: raw.texture }, uSun: { value: SUN }, uPx: { value: 2 / size }, uRays: { value: 1.6 } });
  raw.dispose();
  const old = sky.rt;
  Object.assign(sky, { rt, texture: rt.texture, size });
  sky.u.value = rt.texture;
  sky.lod.value = Math.log2(size) - 4.2; // how soft the sky is where dust takes its colour from it
  old?.dispose();
}

/** One wall's worth of work on the sharp sky. True when it is finished. */
export function refineSky(renderer, tier) {
  if (sky.done) return true;
  const low = tier.name === 'low';
  job ||= bake(renderer, low ? 256 : tier.name === 'medium' ? 512 : 768, low ? 34 : 56);
  sky.done = !!job.next().done;
  return sky.done;
}
/** Cube of the dust: rgb light, a how much shows through. Baked once per page and shared by every view. */
export function bakeSky(renderer, tier) {
  while (!refineSky(renderer, tier));
  return sky;
}
/** A soft one in a quarter of the time, for whoever cannot wait. Call refineSky() now and then afterwards. */
export function quickSky(renderer) {
  if (!sky.texture) for (const _ of bake(renderer, 128, 28));
  return sky;
}

let env = null;
/** What polished things out there reflect: the dust, prefiltered. Made the first time a ship asks. */
export function skyEnv(G) {
  if (env) return env;
  const r = G.engine.renderer;
  const was = r.getRenderTarget();
  const p = new THREE.PMREMGenerator(r);
  env = p.fromCubemap(bakeSky(r, G.engine.tier).texture).texture;
  p.dispose();
  r.setRenderTarget(was);
  return env;
}

/** Light goes round the Note in ripples. Everything drawn at infinity looks through this. */
export const WARP = /* glsl */ `
uniform vec4 uWarp;
vec3 warp(vec3 d){
  if (uWarp.x == 0.0) return d;
  float a = acos(clamp(-d.z, -1.0, 1.0)), b = (a - uWarp.y)/uWarp.w, s = sin(a*62.0 - uWarp.z)*exp(-b*b);
  d.xy += d.xy/max(length(d.xy), 1e-3)*s*uWarp.x*smoothstep(0.0, .02, a); return normalize(d);
}`;
const DOME_VERT = /* glsl */ `
varying vec3 vD;
void main(){ vD = (modelMatrix*vec4(position,0.0)).xyz; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*vD, 1.0); gl_Position = p.xyww; }`;
const DOME_FRAG = /* glsl */ `
precision highp sampler3D;
uniform samplerCube tSky; uniform sampler3D tN; uniform vec3 uSun; uniform float uTime;
varying vec3 vD;
${MOOD}
${WARP}
void main(){
  vec3 d = warp(normalize(vD));
  vec4 s = textureCube(tSky, d); vec3 c = inMood(s.rgb), e = abs(d);
  float mu = dot(d, uSun), a = acos(clamp(mu, -1.0, 1.0)), px = length(fwidth(vD))*.5/length(vD);
  // a face of a cube, for things scattered on the sky
  vec2 q = e.x > e.y && e.x > e.z ? d.yz/e.x + 3.0 : e.y > e.z ? d.zx/e.y + 7.0 : d.xy/e.z + 11.0;
  // thin veils sliding over one another, so the cloud is never quite still
  float v1 = texture(tN, d*.9 + vec3(uTime*.0009, 0.0, .3)).r, v2 = texture(tN, d*vec3(1.7,2.6,1.7) - vec3(0.0, uTime*.0013, .1)).g;
  c *= 1.0 + (v1*v2*2.0 - .5)*.20;
  // a few stars where it is thin
  vec2 g = q*46.0, i = floor(g); vec4 r = fract(sin(vec4(dot(i, vec2(127.1,311.7)), dot(i, vec2(269.5,183.3)), dot(i, vec2(419.2,371.9)),
    dot(i, vec2(57.3,97.1))))*43758.5453);
  float w = max(px*46.0, .012), st = exp(-pow(length(g - i - .15 - .7*r.xy)/w, 2.0))*step(.80, r.z)*(.25 + 2.6*pow(r.w, 7.0))*min(1.0,
    .0004/(w*w) + .35);
  c += mix(vec3(1.0,.82,.62), vec3(.86,.92,1.0), r.x)*st*smoothstep(.34, .80, s.a)*2.6;
  float disc = smoothstep(.0135, .0115, a);
  c += vec3(1.0,.88,.66)*(disc*42.0 + .035/(a*a*60.0 + .012)*.5)*mix(.35, 1.0, s.a);
  gl_FragColor = vec4(c, 1.0);
}`;

/** The dome every view draws first. */
export function makeDome(G, quick) {
  const sky = (quick ? quickSky : bakeSky)(G.engine.renderer, G.engine.tier);
  const u = { tSky: sky.u, uMood: mood, uSun: { value: SUN }, uTime: { value: 0 }, tN: { value: dustVolume() }, uWarp: { value: new THREE.Vector4() } };
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.ShaderMaterial({ name: 'dust', side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: u, vertexShader: DOME_VERT,
      fragmentShader: DOME_FRAG }),
  );
  m.frustumCulled = false;
  m.renderOrder = -100;
  return { mesh: m, u, sky };
}

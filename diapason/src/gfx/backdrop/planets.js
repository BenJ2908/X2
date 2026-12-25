// Ottava, the ringed giant, and Tacet, the moon at the end of the Gap.
// Both are drawn as patches of sky: a square turned toward them, with the sphere worked out per pixel.
import * as THREE from 'three';
import { clamp, makeRng, smooth } from '../../core/util.js';
import { dustVolume } from './noise.js';
import { HASH } from './citymat.js';
import { SUN, WARP, MOOD, mood } from './sky.js';

const PATCH_VERT = /* glsl */ `
uniform vec3 uC, uU, uV; uniform float uExt; varying vec3 vD;
void main(){ vec3 d = uC + (uU*position.x + uV*position.y)*uExt; vD = mat3(modelMatrix)*d;
  gl_Position = (projectionMatrix*vec4(mat3(viewMatrix)*vD, 1.0)).xyww; }`;

// ---- the giant's face, painted once ---------------------------------------------------------------
const FACE = /* glsl */ `
precision highp float; precision highp sampler3D;
uniform sampler3D tN; varying vec2 vUv;
vec3 turn(vec3 p, vec3 c, float r, float k){ // stir the weather round a storm
  float d = distance(p, c), a = k*exp(-d*d/(r*r)*2.2); vec3 q = p - c; vec3 t = cross(c, q);
    return c + q*cos(a) + t*sin(a) + c*dot(c, q)*(1.0 - cos(a)); }
void main(){
  float lon = vUv.x*6.2831853, lat = (vUv.y - .5)*3.14159265;
  vec3 p = vec3(cos(lat)*sin(lon), sin(lat), cos(lat)*cos(lon));
  vec3 s1 = normalize(vec3(.30,-.36,.88)), s2 = normalize(vec3(-.55,.30,.78)), s3 = normalize(vec3(-.12,-.55,.82)), s4 = normalize(vec3(.70,.16,.70));
  float d1 = distance(p, s1);
  p = turn(p, s1, .17, 5.0); p = turn(p, s2, .085, -4.2); p = turn(p, s3, .07, 4.0); p = turn(p, s4, .06, -4.0);
  vec4 a = texture(tN, vec3(p.x*.22, p.y*1.1, p.z*.22) + .2), b = texture(tN, vec3(p.x*.7, p.y*3.4, p.z*.7) + .6),
    c = texture(tN, vec3(p.x*1.9, p.y*6.5, p.z*1.9) + .1);
  float y = p.y + (a.b - .5)*.10 + (b.a - .5)*.045 + (c.b - .5)*.022;
  float band = texture(tN, vec3(.37, y*.92, .11)).b*.6 + texture(tN, vec3(.77, y*2.7, .41)).a*.4;
  float fine = texture(tN, vec3(.13, y*7.0, .83)).b;
  const vec3 CREAM = vec3(.98,.86,.66), ROSE = vec3(.80,.42,.34), TEA = vec3(.52,.25,.14), MILK = vec3(1.0,.95,.84), PLUM = vec3(.36,.16,.17);
  vec3 col = mix(TEA, ROSE, smoothstep(.33, .46, band)); col = mix(col, CREAM, smoothstep(.45, .56, band));
    col = mix(col, MILK, smoothstep(.57, .66, band));
  col = mix(col, ROSE, .38*smoothstep(.54, .66, fine)); col *= .82 + .36*b.g*mix(.6, 1.0, c.g);
  float eye = smoothstep(.17, .05, d1); col = mix(col, vec3(.86,.38,.26), eye*.75);
    col = mix(col, MILK, smoothstep(.20, .165, d1)*smoothstep(.13, .165, d1)*.6);
  col = mix(col, PLUM, smoothstep(.72, 1.0, abs(p.y))*.55);
  gl_FragColor = vec4(col, 1.0);
}`;

/** Ring opacity and tint from inside to out: a record with a few tracks missing. */
function ringTexture() {
  const n = 1024;
  const d = new Uint8Array(n * 4);
  const rng = makeRng('ring');
  const lanes = [];
  for (let i = 0; i < 90; i++) lanes.push([rng(), 0.002 + 0.02 * rng() * rng(), rng.range(-0.4, 0.4)]);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    let o = 0.62 + 0.25 * Math.sin(x * 9 + 0.6);
    for (const [c, w, k] of lanes) o += k * Math.exp(-(((x - c) / w) ** 2));
    // the big gap, two thin ones, and soft ends
    for (const [c, w] of [
      [0.585, 0.034],
      [0.86, 0.008],
      [0.3, 0.006],
    ])
      if (Math.abs(x - c) < w) o *= 0.06;
    if (x < 0.17) o *= 0.22 + x;
    o *= Math.min(1, x / 0.02) * Math.min(1, (1 - x) / 0.03);
    if (x > 0.955) o *= 0.45;
    const t = 0.5 + 0.5 * Math.sin(x * 23) * Math.sin(x * 61 + 1);
    d[i * 4] = 255 * (0.93 + 0.07 * t);
    d[i * 4 + 1] = 255 * (0.76 + 0.12 * t);
    d[i * 4 + 2] = 255 * (0.6 + 0.16 * t);
    d[i * 4 + 3] = 255 * Math.max(0, Math.min(0.96, o));
  }
  const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const OTTAVA = /* glsl */ `
precision highp float;
uniform sampler2D tFace, tRing; uniform samplerCube tSky; uniform vec3 uC, uSun, uPole, uE; uniform float uR, uTime, uVeil; varying vec3 vD;
const float R0 = 1.28, R1 = 2.42;
${MOOD}
${WARP}
vec4 ring(float r){ float x = (r - R0)/(R1 - R0); return texture2D(tRing, vec2(x, .5))*step(0.0, x)*step(x, 1.0); }
void main(){
  vec3 d = warp(normalize(vD)), C = uC; float b = dot(d, C), rc = sqrt(max(0.0, 1.0 - b*b)), aa = max(fwidth(rc), 1e-5)*1.2;
  vec4 o = vec4(0.0); float tS = 1e9; vec3 sun = vec3(1.0,.86,.64)*2.5;
  float hit = smoothstep(uR + aa, uR - aa, rc);
  if (hit > 0.0){
    float h = sqrt(max(uR*uR - rc*rc, 0.0)); tS = b - h; vec3 n = normalize(d*tS - C);
    vec3 e2 = cross(uPole, uE); float lat = asin(clamp(dot(n, uPole), -1.0, 1.0)), lon = atan(dot(n, e2), dot(n, uE));
    vec2 uv = vec2(lon/6.2831853 + .5 + uTime*.00035, lat/3.14159265 + .5);
    vec3 face = textureGrad(tFace, uv, dFdx(vec2(lat, lat))*.33, dFdy(vec2(lat, lat))*.33).rgb;
    float nl = dot(n, uSun), day = smoothstep(-.10, .55, nl)*(.35 + .65*max(nl, 0.0));
    float s = -dot(n, uPole)/dot(uSun, uPole), sh = 1.0;
    if (s > 0.0){ vec3 q = n + uSun*s; float r = length(q); sh = 1.0 - ring(r).a*.80; }
    float v = clamp(dot(n, -d), 0.0, 1.0), limb = pow(1.0 - v, 3.0);
    vec3 col = face*sun*day*sh*mix(.62, 1.0, pow(v, .45));
    col += vec3(1.0,.62,.42)*limb*smoothstep(-.25, .5, nl)*.55*sh; // haze standing up off the edge
    col += face*vec3(.105,.040,.042) + vec3(.022,.007,.010); // the dark side is lit by the cloud it sits in
    o = vec4(col, 1.0)*hit;
  }
  float dn = dot(d, uPole);
  if (abs(dn) > 1e-4){
    float t = dot(C, uPole)/dn;
    if (t > 0.0){
      vec3 q = (d*t - C)/uR; float r = length(q); vec4 k = ring(r);
      float along = dot(q, uSun), off = length(q - uSun*along), sh = along < 0.0 ? smoothstep(.965, 1.03, off) : 1.0;
      float fwd = pow(max(dot(d, uSun), 0.0), 5.0);
      vec3 lit = k.rgb*vec3(1.0,.86,.66)*(.92 + 1.5*fwd)*mix(.055, 1.0, sh);
      float a = k.a*smoothstep(0.0, .012, abs(dn) + .004);
      if (t < tS || hit < .5) o = mix(o, vec4(lit, 1.0), a); else o = o + (1.0 - o.a)*vec4(lit, 1.0)*a;
    }
  }
  if (o.a < .002) discard;
  // it stands a little way back in the dust
  vec3 far = inMood(textureLod(tSky, d, 5.6).rgb); float T = 1.0 - uVeil*.34;
  o.rgb = mix(far, o.rgb/max(o.a, 1e-4), T)*o.a;
  gl_FragColor = o;
}`;

const TACET = /* glsl */ `
precision highp float; precision highp int; precision highp sampler3D;
uniform sampler3D tN; uniform samplerCube tSky; uniform vec3 uC, uSun, uPole, uE; uniform float uR, uTime, uScope, uEnd; uniform vec2 uLast;
  varying vec3 vD;
${HASH}
${MOOD}
${WARP}
float sm(float a, float b, float x){ return smoothstep(a, b, x); }
// Towns on Tacet are laid out in rings, like something dropped in a pond.
vec3 towns(vec2 p, float px){
  vec3 c = vec3(0.0); vec2 g = floor(p);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    ivec2 i = ivec2(g) + ivec2(x, y); vec4 r = h4(ivec3(i, 7)); if (r.w < .30) continue;
    vec2 q = p - vec2(i) - r.xy; float d = length(q), size = .16 + .34*r.z, a = atan(q.y, q.x);
    float every = .034, k = d/every, id = floor(k + .5), line = abs(k - id)*every, w = .0035;
    float cov = min(1.0, w*2.0/px), ring = sm(w + px, w, line)*cov,
      spoke = sm(w*1.3 + px, w*1.3, abs(sin(a*floor(3.0 + r.x*5.0) + r.y*6.0))*d)*min(1.0, w*2.6/px);
    float gap = step(.28, h4(ivec3(int(floor(a*5.0*max(id, 1.0)/6.283)), int(id), i.x*31 + i.y)).x);
    float fall = sm(size, size*.15, d), lamp = .55 + .45*step(.5, fract(a*id*9.0));
    c += mix(vec3(1.0,.70,.34), vec3(1.0,.88,.66), r.y)*(ring*gap*lamp + spoke*.8)*fall*1.5 + vec3(1.0,.80,.5)*exp(-d*d*900.0)*1.4;
    c += vec3(1.0,.66,.32)*fall*fall*.05;
  }
  return c;
}
void main(){
  vec3 d = warp(normalize(vD)), C = uC; float b = dot(d, C), rc = sqrt(max(0.0, 1.0 - b*b))/uR, aa = max(fwidth(rc), 1e-5);
  vec3 side = normalize(d - C*b + 1e-6); float toward = dot(side, normalize(uSun - C*dot(uSun, C)));
  // the end of it, for whoever chose that: one ripple, the lamps behind it going out, and then it is not quite there
  float front = uEnd*3.4 - .06, rip = 0.0, loose = sm(.26, .95, uEnd); vec4 w1 = vec4(.5);
  if (uEnd > 0.0){
    w1 = texture(tN, side*rc*.31 + vec3(.3, .1, uTime*.002)); vec4 w2 = texture(tN, side*rc*.95 + .7); w1 = w1*.65 + w2*.35;
    float k = (rc - front)/.07; rip = exp(-k*k)*sm(.0, .03, uEnd)*sm(1.5, 1.0, rc); rc += rip*.05 + (w1.b - .5)*1.1*loose;
  }
  float hit = smoothstep(1.0 + aa + .62*loose, 1.0 - aa - .75*loose, rc);
  vec3 col = vec3(0.0); float a = hit;
  if (hit > 0.0){
    float h = sqrt(max(1.0 - rc*rc, 0.0)); vec3 n = normalize(side*rc - C*h);
    vec3 e2 = cross(uPole, uE), p = vec3(dot(n, uE), dot(n, uPole), dot(n, e2));
    vec4 k1 = texture(tN, p*.42 + .3), k2 = texture(tN, p*1.5 + .7), k3 = texture(tN, p*4.6 + .2);
    float land = k1.b*.55 + k2.a*.3 + k3.b*.15;
    vec3 alb = mix(vec3(.17,.215,.185), vec3(.50,.53,.44), sm(.42, .60, land)); alb = mix(alb, vec3(.70,.70,.60), sm(.60, .72, land + .12*k2.g));
      alb *= .74 + .5*k3.g;
    float nl = dot(n, uSun), day = sm(-.06, .30, nl)*(.3 + .7*max(nl, 0.0));
    float cloud = sm(.52, .78, k2.r*.6 + k1.g*.5); alb = mix(alb, vec3(.84,.84,.76), cloud*.55);
    col = alb*vec3(1.0,.90,.72)*day*2.1;
    col += alb*vec3(.16,.085,.060) + vec3(.016,.012,.012); // earthshine, but from the dust
    if (uScope > .001 && nl < .25){
      vec2 q = vec2(atan(p.z, p.x)*cos(asin(clamp(p.y, -1.0, 1.0)))*3.1, p.y*3.1); float px = max(length(fwidth(p))*3.1*.75, 1e-4);
      float shore = sm(.40, .47, land)*sm(.70, .58, land);
      col += towns(q*1.35, px*1.35)*uScope*sm(.20, -.10, nl)*(.25 + .75*shore)*(1.0 - .5*cloud)*2.6
        *(uEnd > 0.0 ? mix(sm(.05, -.05, front - rc + (k3.b - .5)*.3), sm(.60, .57, uEnd), exp(-dot(q - uLast, q - uLast)*14.0)) : 1.0);
    }
    float limb = pow(1.0 - h, 3.5); col += vec3(.80,.94,.80)*limb*(.10 + 1.5*sm(-.55, .6, nl))*(1.0 - loose); col *= 1.0 + rip*1.3;
    // pale, grey-green, and standing in rings like everything that has been played to
    vec3 smoke = vec3(.50,.53,.42)*(.42 + .50*sm(-.9, .9, toward*min(rc, 1.0)))*(.55 + .9*w1.r); col = mix(col, smoke, sm(.24, .62, uEnd));
    a = hit*mix(1.0, .50*(.74 + .26*cos(rc*11.0)), loose);
  }
  // thin air, seen edge on: brightest toward the sun, but it closes the ring right round the dark side
  float air = exp(-max(rc - 1.0, 0.0)*30.0)*(1.0 - hit)*(1.0 - sm(.20, .46, uEnd + (w1.a - .5)*.3)), w = .16 + 1.35*pow(max(.5 + .5*toward, 0.0), 3.0);
  col = col*a + vec3(.86,.96,.80)*air*w; a = max(a, clamp(air*w, 0.0, 1.0));
  if (a < .003) discard;
  gl_FragColor = vec4(mix(col, inMood(textureLod(tSky, d, 3.0).rgb)*a, .10), a);
}`;

const frame = (c, pole) => {
  const u = new THREE.Vector3().crossVectors(Math.abs(c.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), c).normalize();
  const v = new THREE.Vector3().crossVectors(c, u);
  const e = new THREE.Vector3().crossVectors(pole, c).normalize().cross(pole).negate();
  return { u, v, e };
};
const square = () => new THREE.PlaneGeometry(2, 2);
function patch(name, frag, uniforms, order) {
  const m = new THREE.Mesh(
    square(),
    new THREE.ShaderMaterial({
      name,
      uniforms,
      vertexShader: PATCH_VERT,
      fragmentShader: frag,
      // not marked transparent, so three keeps it in the first pass, behind the station
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = order;
  return m;
}

let face = null;
let rings = null;
function paintFace(renderer, tier) {
  if (face) return face;
  const w = tier.name === 'low' ? 768 : tier.name === 'medium' ? 1280 : 2048;
  face = new THREE.WebGLRenderTarget(w, w / 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false,
    wrapS: THREE.RepeatWrapping });
  const s = new THREE.Scene();
  const q = new THREE.Mesh(
    square(),
    new THREE.ShaderMaterial({
      uniforms: { tN: { value: dustVolume() } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: FACE,
      depthTest: false,
    }),
  );
  q.frustumCulled = false;
  s.add(q);
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(face);
  renderer.render(s, new THREE.Camera());
  renderer.setRenderTarget(was);
  q.geometry.dispose();
  q.material.dispose();
  return face;
}

/** o: { dir: Vector3, size: angular radius in radians, pole: Vector3, veil: 0..1 } */
export function makeOttava(G, sky, o = {}) {
  const c = (o.dir || new THREE.Vector3(-0.18, -0.8, -0.57)).clone().normalize();
  const pole = (o.pole || new THREE.Vector3(0.34, 0.86, 0.38)).clone().normalize();
  const { u, v, e } = frame(c, pole);
  const R = Math.sin(o.size || 0.6);
  rings ||= ringTexture();
  const un = {
    tFace: { value: paintFace(G.engine.renderer, G.engine.tier).texture },
    tRing: { value: rings },
    tSky: sky.u,
    uMood: mood,
    uC: { value: c },
    uU: { value: u },
    uV: { value: v },
    uExt: { value: Math.min(8, (R * 2.45) / Math.sqrt(Math.max(0.02, 1 - Math.min(0.98, R * R * 6)))) },
    uSun: { value: SUN },
    uPole: { value: pole },
    uE: { value: e },
    uR: { value: R },
    uTime: { value: 0 },
    uVeil: { value: o.veil ?? 0.5 },
    uWarp: { value: new THREE.Vector4() },
  };
  return { mesh: patch('ottava', OTTAVA, un, -90), u: un };
}

/** The shader's own dice, so that this side can find a town by name. */
function h4(x, y, z) {
  let n = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801) ^ Math.imul(z, 2798796415);
  n = Math.imul(n, 1597334677);
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  n ^= n >>> 13;
  return [1, 16807, 48271, 69621].map((k) => {
    let r = Math.imul(n, k);
    r = Math.imul(r ^ (r >>> 14), 3266489917);
    return ((r ^ (r >>> 16)) >>> 8) / 16777216;
  });
}
/** The town nearest the middle of the side we see. Its lamps are the last to go. */
function lastTown(c, pole, e) {
  const n = c.clone().negate();
  const p = [n.dot(e), n.dot(pole), n.dot(new THREE.Vector3().crossVectors(pole, e))];
  const at = [Math.atan2(p[2], p[0]) * Math.cos(Math.asin(clamp(p[1], -1, 1))) * 3.1 * 1.35, p[1] * 3.1 * 1.35];
  let best = [9, 0, 0];
  for (let y = -2; y <= 2; y++) {
    for (let x = -2; x <= 2; x++) {
      const i = [Math.floor(at[0]) + x, Math.floor(at[1]) + y];
      const r = h4(i[0], i[1], 7);
      if (r[3] < 0.3) continue;
      const q = [i[0] + r[0], i[1] + r[1]];
      const d = Math.hypot(q[0] - at[0], q[1] - at[1]) - r[2] * 0.4;
      if (d < best[0]) best = [d, q[0] / 1.35, q[1] / 1.35];
    }
  }
  return new THREE.Vector2(best[1], best[2]);
}

/** o: { dir, size (angular radius in radians) } */
export function makeTacet(G, sky, o = {}) {
  const c = (o.dir || new THREE.Vector3(0, 0, -1)).clone().normalize();
  const pole = new THREE.Vector3(0.25, 0.94, 0.2).normalize();
  const { u, v, e } = frame(c, pole);
  const R = Math.sin(o.size || 0.03);
  const un = {
    tN: { value: dustVolume() },
    tSky: sky.u,
    uMood: mood,
    uC: { value: c },
    uU: { value: u },
    uV: { value: v },
    uExt: { value: R * 1.45 },
    uSun: { value: SUN },
    uPole: { value: pole },
    uE: { value: e },
    uR: { value: R },
    uTime: { value: 0 },
    uScope: { value: 0 },
    uEnd: { value: 0 },
    uLast: { value: lastTown(c, pole, e) },
    uWarp: { value: new THREE.Vector4() },
  };
  /** k 0..1. It takes its time, and there is nothing to see afterwards but a paler place in the dust. */
  function end(k) {
    un.uEnd.value = k;
    un.uExt.value = R * (1.45 + 1.6 * smooth(clamp((k - 0.24) / 0.76)));
  }
  return { mesh: patch('tacet', TACET, un, -80), u: un, end };
}

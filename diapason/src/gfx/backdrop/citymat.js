// The skin of the station. One shader draws lit windows, streets, plating, enamel and brass from surface
// coordinates in metres, and keeps its lights crisp at any distance: near by they are windows, further off the
// same light is gathered into fewer, brighter sparks, so a wall fifty kilometres away still glitters.
import * as THREE from 'three';
import { SUN } from './sky.js';

export const DISTRICTS = 16;

export const HASH = /* glsl */ `
vec4 h4(ivec3 i){
  uvec3 q = uvec3(i)*uvec3(1597334677u, 3812015801u, 2798796415u);
  uint n = (q.x ^ q.y ^ q.z)*1597334677u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  uvec4 r = n*uvec4(1u, 16807u, 48271u, 69621u); r ^= r >> 14; r *= 3266489917u; r ^= r >> 16;
  return vec4(r >> 8)*(1.0/16777216.0);
}`;

/** Dust between here and there: the far end of everything takes the colour of the cloud behind it. */
export const AIR = /* glsl */ `
uniform samplerCube tSky; uniform float uFog, uFogLod;
vec3 throughDust(vec3 c, vec3 ray, float dist){
  float f = 1.0 - exp(-pow(dist*uFog, 1.12));
  return mix(c, textureLod(tSky, ray, uFogLod).rgb, f);
}`;

/** The tines bend like a real fork: nothing at the root, most at the tip, always in opposition. */
export const BEND = /* glsl */ `
uniform float uSwing, uLen;
vec3 bend(vec3 p){ float k = clamp(-p.z/uLen, 0.0, 1.0); p.x += clamp(p.x/18.0, -1.0, 1.0)*uSwing*k*k*(3.0 - k)*.5; return p; }`;

const VERT = /* glsl */ `
attribute vec4 aK;
#ifdef BLOCKS
attribute vec4 aB;
#endif
varying vec3 vP, vN; varying vec2 vUv; varying vec4 vK;
${BEND}
void main(){
  vec4 p = vec4(position, 1.0); vec3 n = normal; vUv = uv; vK = aK;
  #ifdef BLOCKS
    // a unit box stretched into a building: its walls are measured in metres
    vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vUv = vec2(abs(normal.x) > .5 ? position.z*s.z : position.x*s.x, abs(normal.y) > .5 ? position.z*s.z : (position.y + .5)*s.y)*100.0 + aB.z*vec2(7919.0, 0.0);
    vK = vec4(abs(normal.y) > .5 ? 0.0 : aB.x, aB.yzw);
    p = instanceMatrix*p; n = mat3(instanceMatrix)*(normal/(s*s));
  #endif
  p = modelMatrix*p; p.xyz = bend(p.xyz);
  vP = p.xyz; vN = normalize(mat3(modelMatrix)*n);
  gl_Position = projectionMatrix*viewMatrix*p;
}`;

const FRAG = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2DShadow;
varying vec3 vP, vN; varying vec2 vUv; varying vec4 vK;
uniform vec3 uSun, uSunC; uniform float uTime, uGain; uniform sampler2D tNoise; uniform sampler2DShadow tShadow; uniform mat4 uShadowM; uniform float uShadowOn;
uniform float uDistrict[${DISTRICTS}];
${HASH}
${AIR}
const vec3 AMBER = vec3(1.0,.56,.20), CREAM = vec3(1.0,.80,.52), MINT = vec3(.55,1.0,.80), CORAL = vec3(1.0,.30,.20);
// how much of a pixel is covered by a stripe, so thin lines fade instead of breaking up
float stripe(float x, float c, float w, float px){ return clamp((min(x + px*.5, c + w) - max(x - px*.5, c - w))/px, 0.0, 1.0); }
float seam(float x, float every, float w, float px){ float f = abs(fract(x/every + .5) - .5)*every; float k = max(px, w); return (1.0 - smoothstep(w*.5, w*.5 + k, f))*min(1.0, w/px*1.6)*smoothstep(.5, .16, px/every); }
vec3 lampColour(float r, float warm){ vec3 c = mix(CREAM, AMBER, smoothstep(.15, .75, fract(r*7.31) + warm)); c = mix(c, MINT, step(.945, r)); return mix(c, CORAL, step(.978, r)); }

/** m: metres on the wall. px: metres per pixel. dens: share of windows lit. */
vec3 windows(vec2 m, vec2 px, vec2 base, float dens, int sd, float warm){
  if (dens < .004) return vec3(0.0);
  vec2 lv = max(vec2(0.0), ceil(log2(px*2.7/base)));
  vec2 cell = base*exp2(lv), g = m/cell, f = fract(g);
  vec4 r = h4(ivec3(ivec2(floor(g)), sd + int(lv.x)*7 + int(lv.y)*131));
  float n = exp2(min(lv.x + lv.y, 10.0)), any = 1.0 - pow(1.0 - min(dens, .97), n), on = step(r.x, any);
  vec3 c = lampColour(r.z, warm);
  if (lv.x + lv.y < .5){
    // close enough to see the glass: a frame, a glazing bar, a blind drawn part way, somebody's lamp lower down
    vec2 e = abs(f - .5), a = px/base; vec2 w = smoothstep(vec2(.30,.33) + a, vec2(.30,.33) - a, e);
    float bar = 1.0 - .75*smoothstep(.02 + a.x, .02, abs(f.x - .5)); float blind = smoothstep(.0, .06, r.w*.75 + .15 - (1.0 - f.y));
    float lampy = .45 + .9*exp(-6.0*length((f - vec2(.3 + .4*r.y, .34))*vec2(1.0,1.3)));
    return c*on*w.x*w.y*bar*mix(1.0, .38, blind)*lampy*(.8 + 2.4*r.y*r.y);
  }
  vec2 q = (f - .5 - (r.yw - .5)*.5*min(lv, 1.0))*cell/(px*.70);
  float spark = exp(-dot(q, q)), gain = dens*.16*cell.x*cell.y/(px.x*px.y*.49*3.1416);
  return c*on*spark*min(gain/any, 40.0)*pow(r.y, 4.0)*5.0*2.2;
}
float sunlight(vec3 p, vec3 n){
  if (uShadowOn < .5) return 1.0;
  vec4 s = uShadowM*vec4(p + n*.10 + uSun*.05, 1.0); vec3 q = s.xyz/s.w;
  if (any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0)))) return 1.0;
  vec2 t = 1.0/vec2(textureSize(tShadow, 0)); float a = 0.0;
  a += texture(tShadow, vec3(q.xy + t*vec2(-.6,-1.1), q.z)); a += texture(tShadow, vec3(q.xy + t*vec2(1.1,-.6), q.z));
  a += texture(tShadow, vec3(q.xy + t*vec2(.6,1.1), q.z)); a += texture(tShadow, vec3(q.xy + t*vec2(-1.1,.6), q.z));
  return a*.25;
}
void main(){
  vec3 eye = vP - cameraPosition; float dist = length(eye); vec3 ray = eye/dist, N = normalize(vN);
  vec2 m = vUv, px = max(fwidth(vUv), vec2(1e-4)); float kind = floor(vK.x + .5), seed = vK.z, H = vK.w;
  int D = int(clamp(vK.y, 0.0, ${DISTRICTS - 1}.0) + .5), sd = int(seed*8191.0);
  float power = uDistrict[D], far = max(px.x, px.y);
  vec4 n0 = texture2D(tNoise, m*.00031 + seed*3.7), n1 = texture2D(tNoise, m*vec2(.0021,.0047) + seed*1.3);
  // quarters and blocks: some busy, some asleep
  vec4 q1 = h4(ivec3(ivec2(floor(m/vec2(610.0,170.0))), sd + 11)), q2 = h4(ivec3(ivec2(floor(m/vec2(97.0,39.0))), sd + 5));
  float busy = mix(.42, q1.x, smoothstep(420.0, 120.0, px.x))*mix(1.0, .25 + 1.5*q2.y*q2.y, smoothstep(70.0, 18.0, px.x));
  vec3 alb = vec3(.13,.052,.034), glow = vec3(0.0); float gloss = .35, metal = 0.0, ao = 1.0;
  const vec3 OXIDE = vec3(.165,.058,.036), BONE = vec3(.66,.58,.45), IRON = vec3(.055,.040,.034), BRASS = vec3(.80,.50,.19), BOTTLE = vec3(.035,.085,.070);
  float seams = seam(m.x, 240.0, 5.0, px.x)*.6 + seam(m.y, 80.0, 4.0, px.y)*.5 + seam(m.x + 13.0*floor(m.y/16.0), 48.0, 1.2, px.x)*.4 + seam(m.y, 16.0, .9, px.y)*.35;
  float streak = smoothstep(.35, .75, n1.r)*.5;
  if (kind == 0.0){ // plating: oxide sheets, with the odd one replaced in bone
    vec4 a = h4(ivec3(ivec2(floor(m/vec2(240.0,80.0))), sd + 3));
    alb = mix(OXIDE, OXIDE*vec3(1.5,1.35,1.25), a.x*smoothstep(260.0, 60.0, px.x)); alb = mix(alb, BONE*.62, step(.93, a.y)*smoothstep(200.0, 60.0, px.x));
    alb *= mix(1.15, .62, streak)*(.75 + .5*n0.g); gloss = .30 + .25*a.z; ao = 1.0 - seams*.55;
    glow += windows(m, px, vec2(6.0,8.0), .016*step(.55, a.w) + .004, sd, .3)*1.1;
  } else if (kind == 1.0){ // a wall people live behind
    vec4 a = h4(ivec3(ivec2(floor(m/vec2(97.0,39.0))), sd + 23));
    alb = mix(OXIDE*.9, BONE*.45, smoothstep(.45, .9, q1.z)*.7); alb = mix(alb, BOTTLE, step(.88, a.x)*.7); alb *= (.55 + .7*n1.g)*mix(1.0, .7, streak);
    ao = 1.0 - seams*.4 - .35*smoothstep(14.0, 0.0, m.y);
    float dens = busy*.62*(1.0 - .6*smoothstep(.55, 1.0, m.y/max(H, 1.0)));
    glow += windows(m, px, vec2(3.7,4.1), dens, sd, (q1.w - .5)*.9);
    // shop fronts along the foot of the wall, and a lamp every forty metres
    glow += mix(AMBER, CREAM, q1.y)*(1.7*stripe(m.y, 3.4, 2.6, px.y)*(.35 + .9*busy));
    glow += CREAM*7.0*stripe(m.y, 9.0, .5, px.y)*mix(stripe(fract(m.x/38.0)*38.0, 19.0, 1.2, px.x), .06, smoothstep(5.0, 16.0, px.x));
  } else if (kind == 2.0){ // a street or a quay, lamplit, with traffic
    alb = mix(IRON*1.4, BONE*.24, .4 + .4*n1.b); float lane = stripe(m.y, H*.5, H*.16, px.y);
    float lamp = exp(-pow(abs(fract(m.x/38.0) - .5)*4.2, 2.0)); lamp = mix(lamp, .42, smoothstep(8.0, 22.0, px.x));
    glow += AMBER*(.36*lamp + .10)*(.5 + busy)*alb*7.0;
    glow += CREAM*9.0*mix(exp(-dot(vec2(fract(m.x/38.0) - .5, m.y/38.0 - .11)*38.0, vec2(fract(m.x/38.0) - .5, m.y/38.0 - .11)*38.0)*.5), .020, smoothstep(2.0, 6.0, far))*step(m.y, 60.0);
    float car = h4(ivec3(int(floor(m.x/21.0 - uTime*1.1)), int(m.y/9.0), sd)).x; glow += lane*mix(vec3(1.0,.9,.7), vec3(1.0,.16,.06), step(H*.5, m.y))*step(.72, car)*1.5*smoothstep(40.0, 9.0, px.x);
  } else if (kind == 3.0){ // bone enamel
    alb = BONE*mix(1.0, .70, streak)*(.84 + .3*n0.r); gloss = .55; ao = 1.0 - seams*.42;
    glow += windows(m, px, vec2(5.2,6.4), .030*step(.4, q1.z) + .006, sd, .1);
  } else if (kind == 4.0){ alb = BRASS*mix(1.0, .45, smoothstep(.45, .8, n1.r)); metal = 1.0; gloss = .62; ao = 1.0 - seams*.25; }
  else if (kind == 5.0){ // machinery in shadow
    alb = IRON*(.7 + .8*n1.g); gloss = .4; ao = 1.0 - seams*.5;
    glow += windows(m, px, vec2(9.0,11.0), .012, sd, .8)*1.6 + CORAL*windows(m + 77.0, px, vec2(31.0,43.0), .02, sd + 1, 1.0).r*1.4;
  } else if (kind == 6.0){ alb = BONE*mix(1.05, .66, streak)*(.8 + .4*n0.r); gloss = .75; metal = .12; ao = 1.0 - seam(m.y, 130.0, 3.0, px.y)*.5; }
  else if (kind == 7.0){ glow += mix(CREAM, AMBER, seed)*H; alb = vec3(.02); }
  else { alb = mix(vec3(.60,.50,.39), vec3(.27,.050,.040), step(.5, seed))*(.72 + .4*n1.g + .25*n0.r); gloss = .0; } // felt, cream over red
  float nl = dot(N, uSun), sun = nl > 0.0 ? nl*sunlight(vP, N) : 0.0;
  sun *= .30 + .70*smoothstep(.30, .62, texture2D(tNoise, vP.xz*.0042 + vec2(uTime*.0004, .3) + vP.y*.002).r);
  vec3 R = reflect(ray, N); float fres = pow(1.0 - max(dot(-ray, N), 0.0), 4.0);
  vec3 amb = textureLod(tSky, N, 6.0).rgb, env = textureLod(tSky, R, mix(6.0, 2.0, gloss)).rgb;
  vec3 c = alb*(1.0 - metal)*(uSunC*sun + amb*1.15*ao);
  vec3 F = mix(vec3(.035), alb, metal); F += (1.0 - F)*fres*gloss*.75;
  float sp = pow(max(dot(R, uSun), 0.0), exp2(3.0 + gloss*6.0))*(.4 + gloss*3.0);
  c += F*(env*ao + uSunC*sun*sp*2.0);
  c += glow*power*uGain;
  c += AMBER*.018*power*ao*uGain; // the city lights itself a little
  gl_FragColor = vec4(throughDust(c, ray, dist), 1.0);
}`;

/** One texel of depth, so the shader is the same whether or not anything has cast a shadow. */
function blankShadow() {
  const t = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  t.compareFunction = THREE.LessEqualCompare;
  t.needsUpdate = true;
  return t;
}

/** Uniforms shared by everything in one backdrop. */
export function cityUniforms(G, sky) {
  return {
    tSky: { value: sky.texture },
    uFogLod: { value: Math.log2(sky.size) - 4.2 },
    uFog: { value: 1 / 430 },
    uSun: { value: SUN },
    uSunC: { value: new THREE.Color(1.0, 0.8, 0.52).multiplyScalar(4.2) },
    uTime: { value: 0 },
    uGain: { value: 1 },
    tNoise: G.engine.mats.noise,
    tShadow: { value: blankShadow() },
    uShadowM: { value: new THREE.Matrix4() },
    uShadowOn: { value: 0 },
    uDistrict: { value: new Array(DISTRICTS).fill(1) },
    uPx: { value: 270 }, // half the picture height in pixels
    uSwing: { value: 0 },
    uLen: { value: 600 },
  };
}
export function cityMaterial(u, o = {}) {
  const m = new THREE.ShaderMaterial({ name: o.blocks ? 'blocks' : 'city', uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: o.side ?? THREE.FrontSide });
  if (o.blocks) m.defines = { BLOCKS: 1 };
  return m;
}

// The skin of the station. One shader draws lit windows, streets, plating, enamel and brass from surface
// coordinates in metres, and keeps its lights crisp at any distance: near by they are windows, further off the
// same light is gathered into fewer, brighter sparks, so a wall fifty kilometres away still glitters.
import * as THREE from 'three';
import { SUN, MOOD, mood } from './sky.js';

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
uniform samplerCube tSky; uniform float uFog, uFogLod; uniform mat3 uToSky;
${MOOD}
vec3 skyAt(vec3 d, float lod){ return inMood(textureLod(tSky, uToSky*d, lod).rgb); }
vec3 throughDust(vec3 c, vec3 ray, float dist){
  float f = 1.0 - exp(-pow(dist*uFog, 1.12));
  return mix(c, skyAt(ray, uFogLod), f);
}`;

/** The tines bend like a real fork: nothing at the root, most at the tip, always in opposition. */
export const BEND = /* glsl */ `
uniform float uSwing, uLen, uUnit;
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
    vUv = vec2(abs(normal.x) > .7 ? position.z*s.z : position.x*s.x, (position.y + .5)*s.y)*100.0 + aB.z*vec2(7919.0, 0.0);
    vK = vec4(normal.y > .1 ? 0.0 : aB.x, aB.yzw);
    p = instanceMatrix*p; n = mat3(instanceMatrix)*(normal/(s*s));
  #endif
  p = modelMatrix*p; vP = bend(p.xyz*uUnit); p.xyz = vP/uUnit;
  vN = normalize(mat3(modelMatrix)*n);
  gl_Position = projectionMatrix*viewMatrix*p;
}`;

const FRAG = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2DShadow;
varying vec3 vP, vN; varying vec2 vUv; varying vec4 vK;
uniform vec3 uSun, uSunC; uniform float uTime, uGain; uniform sampler2D tNoise; uniform sampler2DShadow tShadow; uniform mat4 uShadowM;
  uniform float uShadowOn;
uniform float uDistrict[${DISTRICTS}]; uniform float uShade, uPool, uAmb, uUnit, uSide; uniform vec3 uRun;
${HASH}
${AIR}
const vec3 AMBER = vec3(1.0,.56,.20), CREAM = vec3(1.0,.80,.52), MINT = vec3(.55,1.0,.80), CORAL = vec3(1.0,.30,.20);
// how much of a pixel is covered by a stripe, so thin lines fade instead of breaking up
float stripe(float x, float c, float w, float px){ return clamp((min(x + px*.5, c + w) - max(x - px*.5, c - w))/px, 0.0, 1.0); }
float seam(float x, float every, float w, float px){ float f = abs(fract(x/every + .5) - .5)*every; float k = max(px, w);
  return (1.0 - smoothstep(w*.5, w*.5 + k, f))*min(1.0, w/px*1.6)*smoothstep(.5, .16, px/every); }
#ifdef PAINT
// what the people who live here have done about all that oxide: one in six left it, the rest had some enamel over
const vec3 TEAL = vec3(.30,.93,.88), COOL = vec3(.13,.47,.53);
vec3 coat(float r, vec3 was){ r = fract(r); return r < .17 ? was : r < .55 ? vec3(.25,.42,.34) : r < .74 ? vec3(.60,.55,.43) : r < .90 ? vec3(.030,.115,.085)
  : vec3(.19,.020,.020); }
#endif
vec3 lampColour(float r, float warm){
  #ifdef PAINT
    warm -= .22;
  #endif
  vec3 c = mix(CREAM, AMBER, smoothstep(.15, .75, fract(r*7.31) + warm));
  #ifdef PAINT
    c = mix(c, TEAL, step(.71, r));
  #endif
  c = mix(c, MINT, step(.945, r));
  return mix(c, CORAL, step(.978, r)); }

/** m: metres on the wall. px: metres per pixel. dens: share of windows lit. */
vec3 windows(vec2 m, vec2 px, vec2 base, float dens, int sd, float warm){
  if (dens < .004) return vec3(0.0);
  vec2 lv = max(vec2(0.0), ceil(log2(px*2.05/base)));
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
  // further off: most of a city is faint, and a few lamps carry
  vec2 q = (f - .5 - (r.yw - .5)*.4*min(lv, 1.0))*cell/(px*.62);
  float spark = exp(-dot(q, q)), gain = dens*.16*cell.x*cell.y/(px.x*px.y*.384*3.1416), y4 = r.y*r.y*r.y*r.y;
  return c*on*spark*min(gain/any, 30.0)*(.42 + 5.2*y4*y4)*4.2;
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
  #ifdef GHOST
    // two exposures share the pixels between them, half each
    if ((fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) < .5) == (uSide > 0.0)) discard;
  #endif
  vec3 eye = vP - cameraPosition*uUnit; float dist = length(eye); vec3 ray = eye/dist, N = normalize(vN);
  vec2 m = vUv, px = max(fwidth(vUv), vec2(1e-4)); float kind = floor(vK.x + .5), seed = vK.z, H = vK.w;
  int D = int(clamp(vK.y, 0.0, ${DISTRICTS - 1}.0) + .5), sd = int(seed*8191.0);
  float power = uDistrict[D], far = max(px.x, px.y);
  vec4 n0 = texture2D(tNoise, m*.00031 + seed*3.7), n1 = texture2D(tNoise, m*vec2(.0021,.0047) + seed*1.3);
  // quarters and blocks: some busy, some asleep
  vec4 q1 = h4(ivec3(ivec2(floor(m/vec2(610.0,170.0))), sd + 11)), q2 = h4(ivec3(ivec2(floor(m/vec2(97.0,39.0))), sd + 5));
  float busy = mix(.42, q1.x, smoothstep(420.0, 120.0, px.x))*mix(1.0, .25 + 1.5*q2.y*q2.y, smoothstep(70.0, 18.0, px.x));
  vec3 alb = vec3(.13,.052,.034), glow = vec3(0.0); float gloss = .35, metal = 0.0, ao = 1.0;
  const vec3 OXIDE = vec3(.082,.027,.017), BONE = vec3(.60,.53,.41), IRON = vec3(.040,.029,.025), BRASS = vec3(.86,.56,.22),
    BOTTLE = vec3(.030,.066,.054);
  float seams = seam(m.x, 240.0, 5.0, px.x)*.6 + seam(m.y, 80.0, 4.0, px.y)*.5 + seam(m.x + 13.0*floor(m.y/16.0), 48.0, 1.2, px.x)*.4 + seam(m.y,
    16.0, .9, px.y)*.35;
  float streak = smoothstep(.35, .75, n1.r)*.5;
  if (kind == 0.0){ // plating: oxide sheets in courses, some newer than others; close to, every sheet has its rivets
    vec4 a = h4(ivec3(ivec2(floor(m/vec2(240.0,80.0))), sd + 3)),
      b = h4(ivec3(ivec2(floor(vec2(m.x + 13.0*floor(m.y/16.0), m.y)/vec2(48.0,16.0))), sd + 9));
    float mid = smoothstep(60.0, 12.0, px.x), close = smoothstep(5.0, .8, far);
    alb = OXIDE*mix(1.0, .75 + .8*a.x, smoothstep(260.0, 60.0, px.x))*mix(1.0, .70 + .62*b.x, mid);
      alb = mix(alb, BONE*.26, step(.955, b.y)*mid*.8); alb = mix(alb, IRON*1.3, step(.93, b.z)*mid*.7);
    #ifdef PAINT
      // in courses, each from its own pot, with a line along the top of it
      vec4 pot = h4(ivec3(int(floor(m.y/80.0)), sd, 71));
      alb = mix(alb, coat(pot.x, alb*2.2)*(.40 + .24*b.x), step(.18, a.x)*step(b.y, .95));
      alb = mix(alb, coat(pot.y*.72 + .28, alb)*.6, stripe(fract(m.y/80.0)*80.0, 71.0, 3.4, px.y)*step(.35, pot.z));
    #endif
    float fine = seam(m.x, 12.0, .22, px.x)*.5 + seam(m.y, 5.33, .2, px.y)*.5; vec2 rv = abs(fract(vec2(m.x/1.5, m.y/5.33*2.0)) - .5)*vec2(1.5,2.66);
    fine += (1.0 - smoothstep(.07, .07 + far, length(rv - vec2(0.0, 1.1))))*.6*smoothstep(.4, .08, far);
    vec4 g = texture2D(tNoise, m*.021 + seed); alb *= mix(1.15, .55, streak)*(.75 + .5*n0.g)*mix(1.0, .72 + .56*g.r, close);
      gloss = .26 + .22*a.z*g.g; ao = 1.0 - seams*.6; ao *= 1.0 - fine*.55*close;
    glow += windows(m, px, vec2(6.0,8.0), (.016*step(.55, a.w) + .004)*mix(1.0, .5, close), sd, .3)*1.1;
  } else if (kind == 1.0){ // a shelf of buildings, each with its own width, height and habits; a taller, sleepier row behind
    float y = max(m.y, 0.0), W = 104.0, id = floor(m.x/W), x = fract(m.x/W)*W; vec4 a = h4(ivec3(int(id), sd, 23));
    float cut = W*(.26 + .48*a.x), s2 = step(cut, x), x0 = s2*cut, x1 = mix(cut, W, s2); vec4 b = h4(ivec3(int(id*2.0 + s2), sd, 31));
    float W2 = 67.0, id2 = floor(m.x/W2 + .37); vec4 e = h4(ivec3(int(id2), sd, 37));
    float near = smoothstep(52.0, 15.0, px.x), top = H*(.16 + .74*b.x*mix(b.x, 1.0, .35)), back = H*(.42 + .54*e.x);
    float front = 1.0 - smoothstep(top - px.y*.5, top + px.y*.5, y), rear = 1.0 - smoothstep(back - px.y*.5, back + px.y*.5, y);
    front *= 1.0 - (stripe(x, x0, 1.6, px.x) + stripe(x, x1, 1.6, px.x)); // alleys
    front = mix(1.0 - .75*smoothstep(H*.2, H*.95, y), front, near); rear = mix(.5, rear, near)*(1.0 - front);
    vec3 wall = OXIDE*(.55 + .85*b.y); wall = mix(wall, BONE*.12, step(.86, b.z)); wall = mix(wall, BOTTLE*.7, step(.93, a.z)*step(b.z, .86));
      wall = mix(OXIDE*.95, wall, near);
    #ifdef PAINT
      wall = mix(wall, coat(b.z*7.7, wall*3.0)*(.22 + .30*b.y), smoothstep(90.0, 30.0, px.x));
    #endif
    wall *= mix(1.1, .62, streak)*(.72 + .5*n1.g)*(1.0 - .22*seam(x - x0, 15.0, 3.0, px.x));
    alb = IRON*.35 + wall*front + OXIDE*.32*rear;
    #ifdef PAINT
      alb = vec3(.010,.030,.031) + wall*front + vec3(.018,.048,.046)*rear; // alleys and the row behind stand in the other city's light
    #endif
    alb += BONE*.20*stripe(y, top - 1.4, 1.4, px.y)*near*step(.35, b.w);
    ao = mix(.35, 1.0, front)*mix(.45, 1.0, smoothstep(0.0, 34.0, y))*mix(.35, 1.0, smoothstep(0.0, H*.4, H - y));
    float hood = texture2D(tNoise, m*vec2(.00013,.0002) + seed).r, wake = .12 + smoothstep(.34, .64, hood);
    float dens = wake*(front*mix(.34, .05 + .75*b.w*b.w, near) + rear*(.03 + .22*e.y*e.y));
    glow += windows(m, px, vec2(3.7,4.1), dens, sd, b.y*.8);
    // shop fronts along the foot of the wall, and their light going up it
    float lively = .2 + wake; vec3 shop = mix(AMBER, CREAM, a.y*.6);
    glow += shop*2.0*stripe(y, 3.0, 2.0, px.y)*lively*mix(.62, .2 + .8*step(.3, h4(ivec3(int(floor(m.x/11.0)), sd, 41)).x),
      smoothstep(12.0, 4.0, px.x));
    glow += (min(wall, vec3(.09)) + .01)*AMBER*(3.4*exp(-y/11.0) + .9*exp(-y/40.0))*lively*(.3 + .7*front)*2.2;
  } else if (kind == 2.0){ // a street or a quay, lamplit, with traffic
    alb = mix(IRON*1.4, BONE*.24, .4 + .4*n1.b); float lane = stripe(m.y, H*.5, H*.16, px.y);
    float lamp = exp(-pow(abs(fract(m.x/38.0) - .5)*4.2, 2.0)); lamp = mix(lamp, .42, smoothstep(8.0, 22.0, px.x));
    glow += AMBER*(.36*lamp + .10)*(.5 + busy)*alb*7.0;
    glow += CREAM*9.0*mix(exp(-dot(vec2(fract(m.x/38.0) - .5, m.y/38.0 - .11)*38.0, vec2(fract(m.x/38.0) - .5, m.y/38.0 - .11)*38.0)*.5), .020,
      smoothstep(2.0, 6.0, far))*step(m.y, 60.0);
    float car = h4(ivec3(int(floor(m.x/21.0 - uTime*1.1)), int(m.y/9.0), sd)).x;
      glow += lane*mix(vec3(1.0,.9,.7), vec3(1.0,.16,.06), step(H*.5, m.y))*step(.72, car)*1.5*smoothstep(40.0, 9.0, px.x);
  } else if (kind == 3.0){ // bone enamel
    float close = smoothstep(5.0, .8, far); vec4 g = texture2D(tNoise, m*.021 + seed);
    alb = BONE*mix(1.0, .70, streak)*(.84 + .3*n0.r)*mix(1.0, .80 + .36*g.r, close);
      alb = mix(alb, OXIDE*1.6, smoothstep(.70, .84, g.g*.7 + n1.g*.36)*close*.6); gloss = .55; ao = 1.0 - seams*.42;
    ao *= 1.0 - (seam(m.x, 12.0, .22, px.x)*.5 + seam(m.y, 5.33, .2, px.y)*.5)*.4*close;
    glow += windows(m, px, vec2(5.2,6.4), .030*step(.4, q1.z) + .006, sd, .1);
  } else if (kind == 4.0){ float dull = smoothstep(.45, .8, n1.r*.6 + n0.g*.4); alb = BRASS*mix(1.0, .62, dull); metal = 1.0;
    gloss = .74 - .22*dull; ao = 1.0 - seams*.25; }
  else if (kind == 5.0){ // machinery in shadow
    alb = IRON*(.7 + .8*n1.g); gloss = .4; ao = 1.0 - seams*.5;
    glow += windows(m, px, vec2(9.0,11.0), .012, sd, .8)*1.6 + CORAL*windows(m + 77.0, px, vec2(31.0,43.0), .02, sd + 1, 1.0).r*1.4;
  } else if (kind == 6.0){ // spotted metal, tin and lead, tarnished where the smoke gets at it
    alb = mix(vec3(.62,.56,.47), vec3(.40,.27,.17), smoothstep(.35, .8, n0.r*.5 + n1.g*.5))*mix(1.0, .7, streak); gloss = .78; metal = .82;
      ao = 1.0 - seam(m.y, 130.0, 3.0, px.y)*.5;
    glow += alb*AMBER*1.1*exp(-m.y/120.0); }
  else if (kind == 7.0){ glow += mix(CREAM, AMBER, seed)*H; alb = vec3(.02); }
  else if (kind == 9.0){ // one house: walls to be lived in, a parapet, light at the door
    vec3 wall = mix(OXIDE*(.9 + 1.1*fract(seed*17.0)), BONE*.42, step(.72, fract(seed*7.0)));
    #ifdef PAINT
      wall = coat(seed*7.0, wall*2.0)*.5;
    #endif
    alb = wall*mix(1.1, .7, streak)*(.75 + .4*n1.g);
    ao = mix(.35, 1.0, smoothstep(0.0, 26.0, m.y));
      glow += windows(m, px, vec2(3.7,4.1), .05 + .5*fract(seed*31.0)*fract(seed*31.0), sd, fract(seed*3.0)*.8);
    glow += min(wall, vec3(.25))*AMBER*3.4*exp(-m.y/10.0);
  } else if (kind == 10.0){ // painted ironwork: bone over oxide, worn through on the edges, a lamp here and there
    float worn = smoothstep(.52, .60, n1.r*.6 + n0.g*.5); alb = mix(BONE*.52, OXIDE*1.3, worn)*mix(1.05, .75, streak); gloss = .5;
    #ifdef PAINT
      alb = mix(fract(seed*13.0) < .5 ? BONE*.66 : vec3(.23,.39,.32), OXIDE*1.3, worn*.5)*mix(1.05, .8, streak);
    #endif
      ao = 1.0 - seams*.45;
    glow += windows(m, px, vec2(7.0,9.0), .02, sd, .4);
  }
  else if (kind == 11.0){ // hornbeam and walnut, oiled, in planks as long as streets
    float plank = floor(m.y/46.0), g = texture2D(tNoise, vec2(m.x*.0007 + plank*.37, m.y*.02)).r; vec4 a = h4(ivec3(int(plank), sd, 3));
    alb = mix(vec3(.085,.034,.016), vec3(.30,.135,.056), smoothstep(.25, .75, g*.7 + .3*a.x))*(.7 + .5*a.y); gloss = .55;
      ao = 1.0 - seam(m.y, 46.0, 2.0, px.y)*.6;
    glow += windows(m, px, vec2(6.0,7.0), .022*step(.4, a.z) + .003, sd, .5);
  }
  else { alb = mix(vec3(.60,.50,.39), vec3(.27,.050,.040), step(.5, seed))*(.72 + .4*n1.g + .25*n0.r); gloss = .0;
    #ifdef PAINT
      if (H > .5) { float s = fract(seed*5.0); // somebody's washing
        alb = s < .3 ? vec3(.62,.58,.50) : s < .48 ? vec3(.10,.14,.33) : s < .66 ? vec3(.20,.40,.34) : s < .82 ? vec3(.50,.33,.07) : vec3(.34,.05,.05); }
    #endif
    glow += alb*vec3(1.0,.74,.44)*(.16 + 1.1*exp(-max(m.y, 0.0)/85.0)); } // felt, cream over red, with work lamps under it
  float nl = dot(N, uSun), sun = nl > 0.0 ? nl*sunlight(vP, N) : 0.0;
  // the cloud lets the sun down in pools, and they drift
  sun *= mix(uShade, 1.0, smoothstep(.44, .60, texture2D(tNoise, vP.xz*vec2(.0021,.0036) + vec2(uTime*.0003, uPool) + vP.y*.0026).r));
  vec3 R = reflect(ray, N); float fres = pow(1.0 - clamp(dot(-ray, N), 0.0, 1.0), 4.0);
  vec3 amb = skyAt(N, 6.0), env = skyAt(R, mix(6.0, 2.0, gloss));
  vec3 c = alb*(1.0 - metal)*(uSunC*sun + amb*uAmb*ao);
  #ifdef PAINT
    // whatever is turned from the sun is turned to the other city, and that is green, or whatever colour the hour is
    c += alb*(1.0 - metal)*mix(COOL, uMood.rgb*.36, uMood.a*.85)*(.60 - .40*nl)*ao;
  #endif
  vec3 F = mix(vec3(.035), alb, metal); F += (1.0 - F)*fres*gloss*.75;
  float sp = pow(max(dot(R, uSun), 0.0), exp2(3.0 + gloss*6.0))*(.4 + gloss*3.0);
  c += F*(env*ao + uSunC*sun*sp*2.0);
  // when a signal runs down the station the lights come up as it passes
  float run = (vP.z - uRun.x)/uRun.y; run = uRun.z*exp(-run*run); // written out: pow() of a negative is undefined, and nothing at all on a Mac
  c += glow*power*max(0.0, uGain + run*2.2);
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
    tSky: sky.u,
    uMood: mood,
    uFogLod: sky.lod,
    uFog: { value: 1 / 430 },
    uToSky: { value: new THREE.Matrix3() }, // from the scene's axes to the sky's
    uSun: { value: SUN },
    uSunC: { value: new THREE.Color(1.0, 0.8, 0.52).multiplyScalar(4.2) },
    uTime: { value: 0 },
    uGain: { value: 1 },
    uShade: { value: 0.12 }, // how dark the shadow of a cloud is
    uPool: { value: 0.3 }, // which part of the cloud is overhead
    uAmb: { value: 0.46 },
    tNoise: G.engine.mats.noise,
    tShadow: { value: blankShadow() },
    uShadowM: { value: new THREE.Matrix4() },
    uShadowOn: { value: 0 },
    uDistrict: { value: new Array(DISTRICTS).fill(1) },
    uPx: { value: 270 }, // half the picture height in pixels
    uSwing: { value: 0 },
    uBlur: { value: 0 },
    uRun: { value: new THREE.Vector3(0, 30, 0) }, // a signal running along the tines: where it is, how long, how bright
    uUnit: { value: 1 }, // hundreds of metres in one unit of the scene it is drawn in: 1 here, 0.01 in a level
    uSide: { value: 1 },
    uWarp: { value: new THREE.Vector4() }, // light bending: strength, how far out, phase, width
    uLen: { value: 600 },
  };
}
export function cityMaterial(u, o = {}) {
  const m = new THREE.ShaderMaterial({ name: o.blocks ? 'blocks' : 'city', uniforms: u, vertexShader: VERT, fragmentShader: FRAG,
    side: o.side ?? THREE.FrontSide });
  if (o.blocks) m.defines.BLOCKS = 1;
  if (o.ghost) m.defines.GHOST = 1;
  if (o.paint) m.defines.PAINT = 1; // seen from close by: people's own colours
  return m;
}

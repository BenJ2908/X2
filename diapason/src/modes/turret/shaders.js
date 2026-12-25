// GLSL for everything the gunner sees through the glass. It is drawn in the backdrop's scene, lit by the same sun and the
// same cloud as the station, one unit to a hundred metres.
import { AIR } from '../../gfx/backdrop/citymat.js';

// A second, nearer dust than the one over the station: ships come out of it, and go back into it.
const HAZE = /* glsl */ `
uniform float uReach;
vec3 inDust(vec3 c, vec3 ray, float dist, float more){
  float f = 1.0 - exp(-pow(dist/uReach*more, 2.2));
  return mix(throughDust(c, ray, dist), skyAt(ray, 4.6), f);
}`;

// ---- ships ----------------------------------------------------------------------------------------------------
// iA: flash, fold (0 flying, 1 a dropped umbrella), beat (radians, up positive), seed      iB: glow, sag, gone (0..1), breath
export const SHIP_VERT = /* glsl */ `
attribute vec4 color, aMat, iA, iB; attribute float aPart;
uniform float uHinge, uSpan; uniform vec3 uSize;
varying vec3 vP, vN, vO; varying vec4 vC, vM, vA, vB;
void main(){
  vec3 p = position, n = normal; float k = iA.y;
  if (aPart != 0.0){
    // a wing: turns at the shoulder, and the tip arrives late
    float s = sign(aPart), x = abs(p.x) - uHinge, u = clamp(x/uSpan, 0.0, 1.0);
    float a = iA.z*(.55 + .55*u) + .10*sin(iA.w*7.0 + p.z*.7)*u;
    a = mix(a, -1.75 + .35*sin(iA.w*31.0 + p.z*2.0), k); x *= 1.0 - .30*k;
    float c = cos(a), q = sin(a);
    p.x = s*(uHinge*(1.0 - .4*k) + x*c); p.y += x*q; p.z += .35*k*u*sin(iA.w*13.0 + s);
    n = vec3(n.x*c - s*n.y*q, s*n.x*q + n.y*c, n.z);
  } else {
    // a body: breathes, and when the air goes out of it, droops at both ends and flattens
    vec3 e = p/uSize; p.xy *= 1.0 + iB.w*(1.0 - .6*abs(e.z)); float d = k*.55 + iB.y;
    p.y -= d*e.z*e.z*uSize.z*.38; p.y = mix(p.y, p.y*.62 - .05*uSize.y, min(1.0, d)); p.x *= 1.0 + .14*min(1.0, d);
    p.y -= iB.y*.16*uSize.y*(sin(e.z*9.0 + iA.w*5.0)*.5 + .5)*step(0.0, p.y);
  }
  vO = position; vC = color; vM = aMat; vA = iA; vB = iB;
  vec4 w = modelMatrix*(instanceMatrix*vec4(p, 1.0)); vP = w.xyz;
  vN = normalize(mat3(modelMatrix)*(mat3(instanceMatrix)*n));
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

export const SHIP_FRAG = /* glsl */ `
varying vec3 vP, vN, vO; varying vec4 vC, vM, vA, vB;
uniform vec3 uSun, uSunC; uniform float uAmb, uGrain; uniform sampler2D tNoise;
${AIR}
${HAZE}
void main(){
  vec4 n1 = texture2D(tNoise, vO.xz*uGrain + vO.y*uGrain*.7 + vA.w), n2 = texture2D(tNoise, vO.zy*uGrain*4.3 + vO.x*uGrain*3.1);
  if (vB.z > 0.0 && n1.r*.55 + n2.g*.45 < vB.z) discard;
  vec3 eye = vP - cameraPosition; float dist = length(eye); vec3 ray = eye/dist, N = normalize(vN);
  if (dot(N, ray) > .15) N = -N;
  vec3 alb = vC.rgb*vC.rgb*(.72 + .56*n1.g)*(.88 + .24*n2.r); float soft = step(.9, vM.x);
  float d = dot(N, uSun), lit = mix(max(d, 0.0), smoothstep(-.28, 1.0, d)*.92, soft), rim = pow(1.0 - clamp(dot(-ray, N), 0.0, 1.0), 3.0);
  vec3 amb = skyAt(N, 6.0), R = reflect(ray, N);
  vec3 c = alb*(uSunC*lit*.9 + amb*(uAmb + .30) + amb*rim*soft*1.6);
  // light comes through a wing held against the sun
  c += alb*uSunC*vec3(1.0,.62,.5)*pow(max(dot(ray, uSun), 0.0), 3.0)*.30*soft;
  float gl = 1.0 - vM.x; vec3 F = mix(vec3(.04), alb, vM.y);
  c = mix(c, c*(1.0 - vM.y) + F*(skyAt(R, 3.0)*1.1 + uSunC*pow(max(dot(R, uSun), 0.0), 30.0)*2.0), clamp(gl*1.4, 0.0, 1.0));
  c += alb*vM.z*vB.x + vec3(1.0,.80,.48)*vA.x*(.35 + .65*rim)*2.6;
  // the edge of whatever has gone is singed bright for a moment
  c += vec3(.9,.75,.5)*step(.001, vB.z)*smoothstep(.07, 0.0, n1.r*.55 + n2.g*.45 - vB.z)*.8;
  gl_FragColor = vec4(inDust(c, ray, dist, 1.0), 1.0);
}`;

// ---- bolts ---------------------------------------------------------------------------------------------------------
// One ribbon each, from as far back as the dust still glows to the bright thing at the front.
export const BOLT_VERT = /* glsl */ `
attribute vec3 iFrom, iDir; attribute vec4 iT; // iT: fired, ended, speed, seed
uniform float uNow, uPx, uKeep; varying vec4 vQ; varying float vSeed;
void main(){
  float fly = min(uNow, iT.y) - iT.x, since = max(0.0, uNow - iT.y), L = fly*iT.z, back = min(L, iT.z*uKeep);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (fly <= 0.0 || since > uKeep) return;
  float u = position.x, d = L - back*(1.0 - u);
  vec4 v = modelViewMatrix*vec4(iFrom + iDir*d, 1.0); vec3 t = normalize((modelViewMatrix*vec4(iDir, 0.0)).xyz);
  float px = max(-v.z, .001)/(projectionMatrix[1][1]*uPx), w = max(min(.012, -v.z*.028), px*mix(3.4, 8.0, step(.999, u)));
  vec3 s = cross(t, normalize(v.xyz)); float l = length(s); s = l > 1e-4 ? s/l : vec3(1.0, 0.0, 0.0);
  v.xyz += s*position.y*w + t*w*.6*(u*2.0 - 1.0)*step(since, 0.0);
  vQ = vec4(position.y, (L - d)/iT.z, since, w/px); vSeed = iT.w;
  gl_Position = projectionMatrix*v;
}`;
export const BOLT_FRAG = /* glsl */ `
uniform float uKeep; varying vec4 vQ; varying float vSeed;
void main(){
  float r = abs(vQ.x), age = vQ.y + vQ.z, head = vQ.z > 0.0 ? 0.0 : smoothstep(.060, .004, vQ.y);
  float core = exp(-r*r*26.0), glow = exp(-r*r*5.0)*(1.0 - r);
  vec3 c = vec3(1.0,.94,.80)*head*core*22.0 + vec3(1.0,.56,.20)*head*glow*6.0;
  // where it has been, the dust burns orange and then smokes: it has to show against a bright sky
  float left = max(0.0, 1.0 - age/uKeep), beat = .80 + .20*sin(vQ.y*260.0 + vSeed*6.3);
  float a = left*sqrt(left)*beat*(core*.62 + glow*.22)*min(1.0, vQ.w*.3);
  c += mix(vec3(.50,.17,.10), vec3(2.6,1.0,.34), left*left*left)*a; a = max(a, head*glow*.6);
  gl_FragColor = vec4(c, a);
}`;

// ---- puffs ---------------------------------------------------------------------------------------------------------
// kind 0 lint, 1 hoop (faces along its velocity), 2 star, 3 streak, 4 scrap of cloth, 5 glint (never smaller than a few pixels)
export const PUFF_VERT = /* glsl */ `
attribute vec4 iA, iB, iC, iD; // iA: place, born · iB: velocity, life · iC: colour, power · iD: kind, first size, last size, seed
uniform float uNow, uPx; varying vec2 vQ; varying vec4 vC; varying vec3 vK, vW;
void main(){
  float t = (uNow - iA.w)/iB.w, age = uNow - iA.w; gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (t < 0.0 || t >= 1.0) return;
  float k = iD.x, drag = k < 2.5 && k > 1.5 ? 0.0 : k < 1.5 && k > .5 ? .2 : 1.6;
  vec3 p = iA.xyz + iB.xyz*(drag > 0.0 ? (1.0 - exp(-age*drag))/drag : age); if (k > 2.5 && k < 4.5) p.y -= (k > 3.5 ? 2.2 : 9.0)*age*age;
  float s = mix(iD.y, iD.z, 1.0 - (1.0 - t)*(1.0 - t)); vec4 v = modelViewMatrix*vec4(p, 1.0);
  float px = max(-v.z, .001)/(projectionMatrix[1][1]*uPx), S = .01*s;
  vQ = position.xy; vC = iC; vK = vec3(k, t, iD.w);
  if (k > .5 && k < 1.5){
    vec3 a = normalize((modelViewMatrix*vec4(iB.xyz, 0.0)).xyz), b = normalize(cross(a, abs(a.y) < .9 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0))),
      c = cross(a, b);
    v.xyz += (b*position.x + c*position.y)*max(S, px*3.0); vC.a *= min(1.0, S/px*.3);
  } else if (k > 2.5 && k < 3.5){
    vec3 a = (modelViewMatrix*vec4(iB.xyz, 0.0)).xyz; vec2 q = normalize(a.xy + 1e-5); float w = max(S*.12, px*.8);
    v.xy += q*position.x*S + vec2(-q.y, q.x)*position.y*w;
  } else {
    float r = iD.w*6.28 + (k > 3.5 && k < 4.5 ? age*5.0*(iD.w - .5) : age*.25), c = cos(r), q = sin(r),
      m = k > 4.5 ? px*5.0 : k > 1.5 && k < 2.5 ? px*2.0 : px*1.2;
    vec2 e = position.xy*max(S, m); if (k > 3.5 && k < 4.5) e.y *= cos(age*7.0 + iD.w*20.0);
    v.xy += vec2(e.x*c - e.y*q, e.x*q + e.y*c); if (k < .5) vC.a *= min(1.0, S/px*.6);
  }
  vW = (modelMatrix*vec4(p, 1.0)).xyz; gl_Position = projectionMatrix*v;
}`;
export const PUFF_FRAG = /* glsl */ `
varying vec2 vQ; varying vec4 vC; varying vec3 vK, vW; uniform vec3 uSun, uSunC; uniform float uAmb; uniform sampler2D tNoise;
${AIR}
${HAZE}
void main(){
  float k = vK.x, t = vK.y, r = length(vQ), left = 1.0 - t; vec3 eye = vW - cameraPosition; float dist = length(eye); vec3 ray = eye/dist;
  if (k < .5 || (k > 3.5 && k < 4.5)){
    vec3 lit = vC.rgb*(uSunC*.55 + skyAt(-ray, 6.0)*(uAmb + .5)); float a;
    if (k < .5){
      vec4 n = texture2D(tNoise, vQ*.17 + vK.z*3.0); float b = r + (n.r - .5)*.9 + (n.g - .5)*.35;
      a = smoothstep(1.0, .15, b)*smoothstep(1.0, .8, r)*left*left*vC.a; lit *= .75 + .6*smoothstep(.6, -.4, b);
    } else a = step(max(abs(vQ.x)*.9, abs(vQ.y)*1.3), .8)*min(1.0, left*4.0)*vC.a;
    if (a < .004) discard;
    gl_FragColor = vec4(inDust(lit, ray, dist, 1.0)*a, a); return;
  }
  vec3 c = vC.rgb; float b;
  if (k < 1.5){ float w = .07 + .10*t, e = (r - .86)/w; b = exp(-e*e)*left*left; }
  else if (k < 2.5){ float a = atan(vQ.y, vQ.x);
  b = (exp(-r*r*9.0)*1.6 + pow(max(0.0, 1.0 - r), 2.0)*pow(abs(cos(a*2.0 + vK.z*3.0)), 18.0))*left*left; }
  else if (k < 3.5) b = (1.0 - abs(vQ.x))*exp(-vQ.y*vQ.y*4.0)*left;
  else { float a = max(exp(-abs(vQ.x)*26.0)*exp(-abs(vQ.y)*3.4), exp(-abs(vQ.y)*26.0)*exp(-abs(vQ.x)*3.4));
  b = (a + exp(-r*r*60.0)*2.0)*smoothstep(1.0, .5, r)*sin(t*3.1416)*(.65 + .35*sin(t*47.0 + vK.z*9.0)); }
  gl_FragColor = vec4(c*vC.a*b, 0.0);
}`;

// ---- strings --------------------------------------------------------------------------------------------------------
export const WIRE_VERT = /* glsl */ `
attribute vec3 iFrom, iTo; attribute vec4 iC; // iC: colour, thickness in metres
uniform float uPx; varying vec4 vC; varying vec3 vW;
void main(){
  float u = position.x; vec3 p = mix(iFrom, iTo, u); p.y -= length(iTo - iFrom)*.09*u*(1.0 - u)*4.0*.25;
  vec4 v = modelViewMatrix*vec4(p, 1.0); vec3 t = normalize((modelViewMatrix*vec4(iTo - iFrom, 0.0)).xyz + 1e-6);
  float px = max(-v.z, .001)/(projectionMatrix[1][1]*uPx), w = max(iC.w*.01, px*.7); vec3 s = normalize(cross(t, normalize(v.xyz)) + 1e-6);
  v.xyz += s*position.y*w; vC = vec4(iC.rgb, min(1.0, iC.w*.01/px + .15)); vW = (modelMatrix*vec4(p, 1.0)).xyz;
  gl_Position = projectionMatrix*v;
}`;
export const WIRE_FRAG = /* glsl */ `
varying vec4 vC; varying vec3 vW; uniform vec3 uSunC; uniform float uAmb;
${AIR}
${HAZE}
void main(){
  vec3 eye = vW - cameraPosition; float dist = length(eye); vec3 ray = eye/dist;
  gl_FragColor = vec4(inDust(vC.rgb*(uSunC*.5 + skyAt(-ray, 6.0)*(uAmb + .4)), ray, dist, 1.0)*vC.a, vC.a);
}`;

// ---- streets -------------------------------------------------------------------------------------------------------
// aTag: which street, how far along it, 0 wall 1 window 2 slates 3 somebody asleep, seed
export const STREET_VERT = /* glsl */ `
attribute vec4 aTag; varying vec3 vP, vN, vO; varying vec4 vT;
void main(){
  vO = position; vT = aTag; vec4 w = modelMatrix*vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal);
  gl_Position = projectionMatrix*viewMatrix*w;
}`;
export const STREET_FRAG = /* glsl */ `
varying vec3 vP, vN, vO; varying vec4 vT;
uniform vec3 uSun, uSunC, uLit; uniform float uAmb, uNow; uniform sampler2D tNoise;
${AIR}
${HAZE}
void main(){
  vec3 eye = vP - cameraPosition; float dist = length(eye); vec3 ray = eye/dist, N = normalize(vN);
  float kind = floor(vT.z + .5), n = texture2D(tNoise, vO.xy*.021 + vO.z*.017).g;
  vec3 alb = kind > 1.5 && kind < 2.5 ? vec3(.17,.07,.05) : vec3(.42,.33,.24); alb *= .6 + .8*n;
  vec3 c = alb*(uSunC*max(dot(N, uSun), 0.0)*.9 + skyAt(N, 6.0)*(uAmb + .25));
  if (kind > .5 && kind < 1.5){
    // it goes out from the far end, and each lamp thinks about it first
    float left = vT.x < .5 ? uLit.x : vT.x < 1.5 ? uLit.y : uLit.z, d = left - vT.y*.98 - .01;
    float on = d > .05 ? 1.0 : d > 0.0 ? step(.45, fract(sin(floor(uNow*17.0) + vT.w*91.0)*437.5)) : 0.0;
    c = mix(skyAt(reflect(ray, N), 5.0)*.10, mix(vec3(3.4,1.75,.62), vec3(3.0,2.3,1.3), vT.w)*(.75 + .5*vT.w), on);
  } else if (kind > 2.5) c = skyAt(reflect(ray, N), 5.0)*.12;
  gl_FragColor = vec4(inDust(c, ray, dist, .8), 1.0);
}`;

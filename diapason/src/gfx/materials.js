// Material library. Static level geometry is lit by light baked into vertices (two layers: the
// normal lamps, and the alert lamps), moving things by a small spherical-harmonic probe.
import * as THREE from 'three';
import { TexGen, RECIPES } from './texgen.js';
import { waveUniforms, WAVE_PARS, PLATE_PARS, WAVE_MAIN, PLATE_MAIN } from './fx/surface.js';

const PROPS = {
  // per-material overrides for the static set
  grate: { alphaTest: 0.45, side: THREE.DoubleSide },
  foam: { env: 0 },
  cloth: { env: 0.15 },
  carpet: { env: 0.1 },
  carpet_blue: { env: 0.1 },
  rubber: { env: 0.5 },
  hull: { env: 0.6 },
  terrazzo: { env: 1.7 },
  tile: { env: 1.3 },
  walnut: { env: 1.5 },
  parquet: { env: 1.6 },
  burl: { env: 1.4 },
  gilt: { env: 1.25 },
  brick: { env: 1.2 },
  mosaic: { env: 1.4 },
  mesh: { alphaTest: 0.3, side: THREE.DoubleSide, env: 0.6 },
};

/** Per-cell uniforms shared by every material in that cell. */
export function cellUniforms() {
  return {
    uMain: { value: new THREE.Color(1, 1, 1) },
    uAlert: { value: new THREE.Color(0, 0, 0) },
    uEnvK: { value: 1 },
    uBoxOn: { value: 0 },
    uBoxMin: { value: new THREE.Vector3(-50, -50, -50) },
    uBoxMax: { value: new THREE.Vector3(50, 50, 50) },
    uBoxPos: { value: new THREE.Vector3() },
  };
}

const CH = THREE.ShaderChunk;
const NOISE_GLSL = /* glsl */ `
uniform sampler2D uNoise;
vec4 wnoise(vec3 p, float k){ vec3 q = p*k; return texture2D(uNoise, q.xz + q.y*vec2(.37,.61)); }
`;

const STATIC_VERT_PARS = /* glsl */ `
attribute vec4 aL0; attribute vec4 aL1;
centroid varying vec3 vBk; centroid varying vec4 vBd; centroid varying vec3 vWP; centroid varying vec3 vWN;
`;
const STATIC_VERT = /* glsl */ `
vWP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vWN = mat3( modelMatrix ) * objectNormal;
vBk = aL0.rgb * aL0.rgb * ( aL0.a * 16.0 ); vBd = aL1;
`;
const STATIC_FRAG_PARS = /* glsl */ `
centroid varying vec3 vBk; centroid varying vec4 vBd; centroid varying vec3 vWP; centroid varying vec3 vWN;
uniform vec3 uMain, uAlert, uBoxMin, uBoxMax, uBoxPos; uniform float uEnvK, uBoxOn;
${NOISE_GLSL}
`;
// Room-shaped reflections: bend the lookup so the captured cube lines up with the walls.
const ENV_PARS = CH.envmap_physical_pars_fragment
  .replace(
    'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
    `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
   if ( uBoxOn > 0.5 ) { vec3 inv = 1.0 / mix( vec3(-1.0), vec3(1.0), step( vec3(0.0), reflectVec ) ) / max( abs( reflectVec ), vec3(1e-4) );
     vec3 t1 = ( uBoxMax - vWP ) * inv, t2 = ( uBoxMin - vWP ) * inv; vec3 tm = max( t1, t2 ); float tt = min( min( tm.x, tm.y ), tm.z );
     if ( tt > 0.0 ) reflectVec = normalize( vWP + reflectVec * tt - uBoxPos ); }`,
  )
  .replace(
    // only the specular lookup is box-corrected
    'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );',
    'vec4 envMapColor = vec4(0.0);',
  );

const STATIC_LIGHT = /* glsl */ `
vec3 wn_ = inverseTransformDirection( geometryNormal, viewMatrix );
float dl_ = length( vBd.xyz ); vec3 bk_;
{ float g_ = dot( normalize( vWN ), vBd.xyz ), k_ = dot( wn_, vBd.xyz );
  bk_ = vBk * uMain * clamp( ( 1.0 + k_ * 1.35 ) / max( 0.4, 1.0 + g_ * 1.35 ), 0.0, 2.0 ) + uAlert * vBd.w * 2.0; }
#if defined( RE_IndirectDiffuse )
  irradiance += bk_ * PI;
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  { float lum_ = dot( bk_, vec3( .3, .59, .11 ) ); float occ_ = clamp( .22 + lum_ * 1.7, 0.0, 1.0 );
    radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * occ_ * uEnvK * ( uMain + uAlert * .5 ); }
#endif
if ( dl_ > 0.05 ) { vec3 l_ = normalize( ( viewMatrix * vec4( vBd.xyz, 0.0 ) ).xyz );
  reflectedLight.directSpecular += vBk * uMain * ( PI * dl_ * dl_ * .8 * saturate( dot( geometryNormal, l_ ) ) ) * BRDF_GGX( l_, geometryViewDir, geometryNormal, material ); }
`;

// Edge pixels of thin shapes can land outside their triangle under multisampling and produce garbage; replace it.
const CLEAN = /* glsl */ `
#include <opaque_fragment>
{ vec3 q_ = gl_FragColor.rgb; if ( any( isnan( q_ ) ) || any( isinf( q_ ) ) ) gl_FragColor.rgb = max( bk_, vec3( 0.0 ) ) * diffuseColor.rgb; gl_FragColor.rgb = clamp( gl_FragColor.rgb, 0.0, 400.0 ); }
`;

// A circle cut through a wall by a boring head (world/breach.js). Only cells that declare a breach point pay for this.
//   uHole = centre, radius of the opening (0 = still whole)   uHoleAx = wall normal, floor height
//   uCut = radius of the cut, how far round it has got (0..1 from the top, clockwise), frost (0..1), heat of the seam
const HOLES_GLSL = /* glsl */ `
#ifdef HOLES
uniform vec4 uHole[HOLES], uHoleAx[HOLES], uCut[HOLES];
vec3 holes( inout vec3 alb ) {
  vec3 glow = vec3( 0.0 );
  for ( int i = 0; i < HOLES; i ++ ) {
    if ( uCut[i].x <= 0.0 || vWP.y < uHoleAx[i].w ) continue;
    vec3 n = uHoleAx[i].xyz, d = vWP - uHole[i].xyz; float ax = dot( d, n );
    if ( ax > 0.9 || ax < -1.5 ) continue;
    vec3 q = d - n * ax; float r = length( q ); vec4 w = wnoise( vWP, .23 ); float edge = r + ( w.r - .5 ) * .10;
    if ( edge < uHole[i].w ) discard;
    float a = fract( atan( dot( q, cross( vec3( 0.0, 1.0, 0.0 ), n ) ), q.y ) / 6.2831853 + 1.0 );
    float e = abs( r - uCut[i].x ), fresh = exp( - max( 0.0, uCut[i].y - a ) * 9.0 );
    glow += vec3( .05, .78, .60 ) * step( a, uCut[i].y ) * uCut[i].w * ( smoothstep( .055, .012, e ) * ( 2.0 + 9.0 * fresh ) + exp( - e * 9.0 ) * .35 );
    float frost = uCut[i].z * smoothstep( 1.45, .25, r / uCut[i].x + ( w.g - .5 ) * 1.1 );
    alb = mix( alb, vec3( .33, .46, .46 ), frost * .55 ); glow += vec3( .03, .30, .25 ) * frost * .22;
    if ( uHole[i].w > 0.0 ) alb *= mix( .10, 1.0, smoothstep( .0, .5, edge - uHole[i].w ) );
  }
  return glow;
}
#endif
`;

/** The same circle for lamps, screens and glass, which have no paint to scorch. Static geometry never moves, so position is world position. */
function pierce(mat, cu) {
  if (!cu.uHole) return mat;
  mat.defines = { ...mat.defines, HOLES: cu.uHole.value.length };
  const hook = (s) => {
    s.uniforms.uHole = cu.uHole;
    s.uniforms.uHoleAx = cu.uHoleAx;
    s.vertexShader = s.vertexShader.replace('void main(){', 'varying vec3 vHP; void main(){ vHP = position;').replace('void main() {', 'varying vec3 vHP; void main() { vHP = position;');
    const cut = `for ( int i = 0; i < HOLES; i ++ ) { vec3 d = vHP - uHole[i].xyz; float ax = dot( d, uHoleAx[i].xyz ); if ( abs( ax ) < 0.9 && length( d - uHoleAx[i].xyz * ax ) < uHole[i].w ) discard; }`;
    s.fragmentShader = s.fragmentShader
      .replace('void main(){', `varying vec3 vHP; uniform vec4 uHole[HOLES], uHoleAx[HOLES]; void main(){ ${cut}`)
      .replace('void main() {', `varying vec3 vHP; uniform vec4 uHole[HOLES], uHoleAx[HOLES]; void main() { ${cut}`);
  };
  mat.onBeforeCompile = hook;
  mat.customProgramCacheKey = () => 'pierced';
  return mat;
}

/** Patch a MeshStandardMaterial for baked static geometry. */
function patchStatic(mat, cu, noise, key) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, cu, { uNoise: noise }, waveUniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${STATIC_VERT_PARS}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${STATIC_VERT}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${STATIC_FRAG_PARS}${HOLES_GLSL}${WAVE_PARS}${PLATE_PARS}`)
      .replace('#include <envmap_physical_pars_fragment>', ENV_PARS)
      .replace(
        '#include <color_fragment>',
        `vec4 wn4_ = wnoise( vWP, .11 ), wn5_ = wnoise( vWP, .031 );
        diffuseColor.rgb *= vColor.rgb * vColor.rgb; diffuseColor.rgb *= .86 + .28 * wn4_.r * ( .5 + wn5_.g );
        #ifdef HOLES
        vec3 cutGlow_ = holes( diffuseColor.rgb );
        #endif`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef HOLES\ntotalEmissiveRadiance += cutGlow_;\n#endif')
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughnessFactor * vColor.a * 2.0 * ( .85 + .3 * wn4_.g ), .045, 1.0 );`,
      )
      .replace('#include <lights_physical_fragment>', `${WAVE_MAIN}${PLATE_MAIN}#include <lights_physical_fragment>`)
      .replace('#include <lights_fragment_maps>', STATIC_LIGHT)
      .replace('#include <opaque_fragment>', CLEAN);
  };
  mat.customProgramCacheKey = () => `st|${key}`;
  return mat;
}

const ACTOR_LIGHT = /* glsl */ `
vec3 wn_ = inverseTransformDirection( geometryNormal, viewMatrix );
vec3 bk_ = max( vec3( 0.0 ), uSH[0] + wn_.x * uSH[1] + wn_.y * uSH[2] + wn_.z * uSH[3] );
#if defined( RE_IndirectDiffuse )
  irradiance += bk_ * PI;
#endif
float lum_ = dot( uSH[0], vec3( .3, .59, .11 ) );
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp( .1 + lum_ * 1.5, 0.0, 1.3 );
#endif
{ vec3 d_ = vec3( dot( uSH[1], vec3( .333 ) ), dot( uSH[2], vec3( .333 ) ), dot( uSH[3], vec3( .333 ) ) ); float dl_ = length( d_ );
  if ( dl_ > 1e-3 ) { vec3 l_ = normalize( ( viewMatrix * vec4( d_, 0.0 ) ).xyz ); reflectedLight.directSpecular += uSH[0] * ( PI * saturate( dot( geometryNormal, l_ ) ) ) * BRDF_GGX( l_, geometryViewDir, geometryNormal, material ); } }
{ float f_ = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 3.0 ); reflectedLight.indirectDiffuse += ( uRim + uSH[0] * .35 ) * f_ * ( .4 + .6 * saturate( wn_.y * .5 + .5 ) ); }
`;

/** Material for anything that moves. Expects ModelBuilder geometry (aMat). Each owner gets its own uSH/uRim/uFlash. */
function patchActor(mat, u, noise, key) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uNoise: noise }, waveUniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aMat; varying vec4 vMat; varying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat; vOP = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec4 vMat; varying vec3 vOP; uniform vec3 uSH[4]; uniform vec3 uRim; uniform vec4 uFlash; uniform float uGlow, uDissolve; ${NOISE_GLSL}${WAVE_PARS}`,
      )
      .replace(
        '#include <color_fragment>',
        `vec4 on_ = wnoise( vOP, .9 ), on2_ = wnoise( vOP, 4.0 );
        diffuseColor.rgb *= vColor.rgb * vColor.rgb; diffuseColor.rgb *= .80 + .40 * mix( on_.r, on2_.g, .5 );
        #ifdef DISSOLVE
        if ( uDissolve > 0.0 ) { float k_ = on2_.r * .6 + on_.g * .4; if ( k_ < uDissolve ) discard; }
        #endif`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( vMat.x * ( .72 + .56 * on2_.r ), .045, 1.0 );')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vColor.rgb * vMat.z * uGlow + uFlash.rgb * uFlash.a;')
      .replace('#include <lights_physical_fragment>', `${WAVE_MAIN}#include <lights_physical_fragment>`)
      .replace('#include <lights_fragment_maps>', ACTOR_LIGHT)
      .replace('#include <opaque_fragment>', CLEAN);
    if (mat.userData.weave) {
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'if ( vMat.w > 0.01 ) {\n#include <normal_fragment_maps>\n}');
    }
  };
  mat.customProgramCacheKey = () => `ac|${key}`;
  return mat;
}

export const SCREENS = { scope: 0, bars: 1, text: 2, radar: 3, dial: 4, grid: 5, tuning: 6, plot: 7, static: 8, clock: 9 };
const SCREEN_FRAG = /* glsl */ `
uniform float uTime; uniform vec3 uMain; varying vec2 vUv; varying vec4 vCol; varying vec4 vEx;
float h1(float n){ return fract(sin(n*127.1+vEx.y*3.7)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7))+vEx.y)*43758.5453); }
float ln(float d,float w){ return smoothstep(w,0.0,abs(d)); }
void main(){
  vec2 uv = vUv, p = (uv-.5)*vec2(vEx.z,1.0); int k = int(vEx.x+.5); float t = uTime + vEx.y; float px = fwidth(uv.y)*1.5, v = 0.0, dim = 0.0; vec3 c = vCol.rgb, c2 = mix(c, vec3(1.0,.95,.85), .6), o = vec3(0.0);
  float edge = smoothstep(0.0,.03,uv.x)*smoothstep(1.0,.97,uv.x)*smoothstep(0.0,.03,uv.y)*smoothstep(1.0,.97,uv.y);
  if (k==0){ float a = .22+.06*sin(t*.7); float y = a*sin(uv.x*22.0+t*5.0)*sin(uv.x*PI2)+.10*sin(uv.x*57.0-t*9.0)*sin(uv.x*PI2); v = ln(p.y-y,.012+px)+.35*ln(p.y-y,.06); dim = .10*(ln(fract(uv.x*10.0)-.5,.03)+ln(fract(uv.y*6.0)-.5,.03)); }
  else if (k==1){ float n = floor(8.0+vEx.z*8.0), i = floor(uv.x*n), f = fract(uv.x*n); float hgt = .18+.7*abs(sin(t*(.6+h1(i))+h1(i+9.0)*6.28))*(.5+.5*h1(i+3.0)); float seg = step(.18,fract(uv.y*18.0)); v = step(.16,f)*step(f,.84)*step(uv.y,hgt)*seg; dim = step(.16,f)*step(f,.84)*seg*.07; if (uv.y>.78) c = vec3(1.0,.25,.12); }
  else if (k==2){ float rows = floor(9.0/max(.4,min(1.0,vEx.z*.6))); float r = floor(uv.y*rows+floor(t*.6)), f = fract(uv.y*rows+floor(t*.6)); float len = .25+.65*h1(r); float ch = step(.35,h2(vec2(floor(uv.x*rows*vEx.z*2.2),r))); v = step(.3,f)*step(f,.72)*step(.05,uv.x)*step(uv.x,len)*ch*.8; }
  else if (k==3){ float r = length(p)*2.0, a = atan(p.y,p.x); float sw = fract((a/6.2832)-t*.12); v = smoothstep(.75,1.0,sw)*step(r,.96)*.55; dim = .35*(ln(r-.94,.02)+ln(r-.62,.014)+ln(r-.31,.014))+.12*(ln(p.x,.006)+ln(p.y,.006))*step(r,.94); for(int i=0;i<5;i++){ float fi=float(i); vec2 b = vec2(cos(h1(fi)*6.28+t*.03),sin(h1(fi)*6.28+t*.03))*(.12+.33*h1(fi+5.0)); float hit = fract((atan(b.y,b.x)/6.2832)-t*.12); v += smoothstep(.022,.010,length(p-b))*smoothstep(.2,1.0,hit)*1.5; } }
  else if (k==4||k==9){ float r = length(p)*2.0, a = atan(p.x,p.y); vec3 face = vec3(.80,.74,.60); float tick = 0.0; float an = k==9 ? a/6.2832*12.0 : (a/4.4)*10.0; float at_ = k==9?1.0:step(abs(a),2.25); tick = ln(fract(an+.5)-.5,.045)*step(.72,r)*step(r,.88)*at_; tick = max(tick, ln(fract(an*5.0+.5)-.5,.14)*step(.80,r)*step(r,.88)*at_*.6);
    float ang = k==9 ? -t*.05 : (vEx.w>.0? mix(-2.2,2.2,vEx.w) : -2.2+4.4*(.45+.22*sin(t*.31)+.08*sin(t*2.3)+.02*sin(t*31.0))); vec2 d = vec2(sin(ang),cos(ang)); if(k==9) d = vec2(sin(t*.1047),cos(t*.1047)); float along = dot(p,d), off = abs(p.x*d.y-p.y*d.x); float nd = smoothstep(.016,.006,off*(1.0+along))*step(-.08,along)*step(along,.36); if(k==9){ vec2 e = vec2(sin(t*.0087),cos(t*.0087)); float al=dot(p,e), of=abs(p.x*e.y-p.y*e.x); nd=max(nd,smoothstep(.022,.012,of)*step(-.05,al)*step(al,.24)); }
    float red = k==4 ? step(1.25,a)*step(a,2.2)*step(.74,r)*step(r,.80) : 0.0; o = face*(1.0-.25*r*r); o = mix(o, vec3(.62,.12,.06), red*.9); o = mix(o, vec3(.05,.045,.04), clamp(tick+nd+smoothstep(.09,.07,r),0.0,1.0)); o *= smoothstep(1.0,.985,r)*.42*vCol.a*8.0/1.6; gl_FragColor = vec4(o*max(uMain,vec3(.08)), 1.0); if (r>1.0) discard; return; }
  else if (k==5){ vec2 g = uv*vec2(floor(6.0*vEx.z),6.0); vec2 i = floor(g), f = fract(g); float on = step(.5,h2(i+floor(t*(.15+h2(i+7.0)*.4)))); float b = smoothstep(0.0,.08,f.x-.12)*smoothstep(0.0,.08,.88-f.x)*smoothstep(0.0,.08,f.y-.12)*smoothstep(0.0,.08,.88-f.y); v = b*on; dim = b*.10; float w = h2(i+3.0); if (w>.86) c = vec3(1.0,.22,.10); else if (w>.7) c = vec3(.45,1.0,.80); }
  else if (k==6){ float q = vEx.w; float a = sin(uv.x*30.0+t*3.0), b = sin(uv.x*(30.0+q*6.0)+t*3.3); v = ln(p.y-.16*a,.012+px)+ln(p.y-.16*b,.012+px)*.6; dim = .1*ln(p.y,.01); }
  else if (k==7){ vec2 g = abs(fract(p*8.0)-.5); dim = .10*(ln(g.x-.5,.03)+ln(g.y-.5,.03)); float y = .05*sin(uv.x*9.0+1.0)+.08*sin(uv.x*4.0+t*.1); v = ln(p.y-y,.008+px)+ln(p.x+.2*sin(t*.2),.004+px)*.5; }
  else { v = h2(floor(uv*vec2(160.0*vEx.z,160.0))+floor(t*24.0))*.35; }
  float scan = .88+.12*sin(uv.y*520.0); o = (c2*v+c*dim)*scan + c*.015; o *= edge*vCol.a*16.0*(.94+.06*sin(t*47.0)); o *= .25+.75*max(max(uMain.r,uMain.g),.2);
  gl_FragColor = vec4(o,1.0);
}`;

export class MaterialLib {
  constructor(renderer, tier) {
    this.renderer = renderer;
    this.tier = tier;
    this.gen = new TexGen(renderer, { size: tier.tex, aniso: tier.aniso });
    this.time = { value: 0 };
    this.noise = { value: this._noiseTexture() };
    this.cache = new Map();
    this.fallbackEnv = null;
    this.sharedSH = { value: [new THREE.Vector3(0.6, 0.58, 0.54), new THREE.Vector3(), new THREE.Vector3(0.25, 0.25, 0.25), new THREE.Vector3()] };
  }
  tileOf = (name) => RECIPES[name]?.tile || 1;

  _noiseTexture() {
    const n = 128,
      d = new Uint8Array(n * n * 4),
      rnd = (x, y, s) => {
        let t = Math.imul((x & 1023) * 374761393 + (y & 1023) * 668265263 + s * 982451653, 1274126177);
        t ^= t >>> 15;
        return ((Math.imul(t, 2246822519) >>> 0) % 1000) / 1000;
      };
    const vn = (x, y, per, s) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        f = x - i,
        g = y - j,
        a = f * f * (3 - 2 * f),
        b = g * g * (3 - 2 * g),
        m = (v) => ((v % per) + per) % per;
      const p = rnd(m(i), m(j), s),
        q = rnd(m(i + 1), m(j), s),
        r = rnd(m(i), m(j + 1), s),
        t = rnd(m(i + 1), m(j + 1), s);
      return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
    };
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        for (let c = 0; c < 4; c++) {
          let v = 0,
            a = 0.5,
            per = 4 << (c & 1),
            nrm = 0;
          for (let o = 0; o < 5; o++) {
            v += a * vn((x / n) * per, (y / n) * per, per, c * 17 + o);
            nrm += a;
            a *= 0.55;
            per *= 2;
          }
          d[(y * n + x) * 4 + c] = Math.max(0, Math.min(255, ((v / nrm - 0.5) * 1.7 + 0.5) * 255));
        }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }

  /** Lit static material for one cell. `cu` = that cell's cellUniforms(); `env` = its reflection probe texture. */
  cell(name, cu, env) {
    if (name === 'glow') return pierce(this._glow(cu), cu);
    if (name === 'screen') return pierce(this._screen(cu), cu);
    if (name === 'glass') return pierce(this._glass(cu, env), cu);
    const t = this.gen.get(name),
      p = PROPS[name] || {};
    const m = new THREE.MeshStandardMaterial({
      map: t.map,
      normalMap: t.normalMap,
      roughnessMap: t.ormMap,
      metalnessMap: t.ormMap,
      aoMap: t.ormMap,
      roughness: 1,
      metalness: 1,
      vertexColors: true,
      envMap: env || this.fallbackEnv,
      envMapIntensity: p.env ?? 1,
      side: p.side ?? THREE.FrontSide,
      alphaTest: p.alphaTest || 0,
    });
    m.name = name;
    if (cu.uHole) m.defines = { ...m.defines, HOLES: cu.uHole.value.length };
    return patchStatic(m, cu, this.noise, p.alphaTest ? 'cut' : 'std');
  }
  /** Signs, stencils and posters from a canvas atlas. */
  decal(texture, cu, env) {
    const m = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      roughness: 0.55,
      metalness: 0,
      vertexColors: true,
      envMap: env || this.fallbackEnv,
      envMapIntensity: 0.4,
    });
    m.name = 'decal';
    if (cu.uHole) m.defines = { ...m.defines, HOLES: cu.uHole.value.length };
    return patchStatic(m, cu, this.noise, 'dec');
  }
  _glow(cu) {
    return new THREE.ShaderMaterial({
      name: 'glow',
      uniforms: { uTime: this.time, uMain: cu.uMain, uAlertOn: cu.uAlert },
      vertexShader: `attribute vec4 aEx; attribute vec4 color; varying vec4 vC; varying vec3 vN, vV; uniform float uTime; uniform vec3 uMain, uAlertOn;
      float h(float n){ return fract(sin(n)*43758.5453); }
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalMatrix*normal; vV = -mv.xyz; float a = clamp(max(uAlertOn.r,max(uAlertOn.g,uAlertOn.b)),0.0,1.0); vec3 k = aEx.x < .5 ? uMain : (aEx.x < 1.5 ? vec3(.02 + a*1.4) : vec3(1.0));
        if (aEx.y > 0.0) { float s = floor(uTime*18.0)+aEx.y*31.0; k *= mix(1.0, step(.35,h(s))*(.6+.4*h(s+3.0)), step(.55, h(floor(uTime*1.7)+aEx.y*7.0))); } if (aEx.z > 0.0) k *= .55+.45*sin(uTime*aEx.z*6.2832);
        vC = vec4(color.rgb*color.rgb*color.a*16.0*k, 1.0); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec4 vC; varying vec3 vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vC.rgb*mix(.55,1.0,f), 1.0); }`,
    });
  }
  _screen(cu) {
    return new THREE.ShaderMaterial({
      name: 'screen',
      uniforms: { uTime: this.time, uMain: cu.uMain },
      defines: { PI2: '3.14159265' },
      vertexShader:
        'attribute vec4 aEx; attribute vec4 color; varying vec2 vUv; varying vec4 vCol, vEx; void main(){ vUv = uv; vCol = vec4(color.rgb*color.rgb, color.a); vEx = aEx; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: SCREEN_FRAG,
    });
  }
  _glass(cu, env) {
    const m = new THREE.MeshStandardMaterial({
      color: 0x1a2422,
      transparent: true,
      opacity: 0.16,
      roughness: 0.04,
      metalness: 0.0,
      envMap: env || this.fallbackEnv,
      envMapIntensity: 1.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    m.name = 'glass';
    return m;
  }

  /** Uniform block for one moving object; fill uSH from level.probes. */
  actorUniforms() {
    return {
      uSH: { value: [0, 1, 2, 3].map((i) => this.sharedSH.value[i].clone()) },
      uRim: { value: new THREE.Color(0, 0, 0) },
      uFlash: { value: new THREE.Vector4(1, 0.9, 0.7, 0) },
      uGlow: { value: 1 },
      uDissolve: { value: 0 },
    };
  }
  /** Material for ModelBuilder geometry. Pass your own actorUniforms() if the object needs its own light. */
  actor(u, { dissolve = false, weave = true, env, side } = {}) {
    const cl = weave ? this.gen.get('cloth') : null;
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      metalness: 1,
      envMap: env || this.fallbackEnv,
      envMapIntensity: 1,
      normalMap: cl ? cl.normalMap : null,
      side: side ?? THREE.FrontSide,
    });
    if (cl) m.normalScale.set(0.7, 0.7);
    if (dissolve) m.defines = { ...m.defines, DISSOLVE: 1 };
    m.userData.weave = !!cl;
    m.name = 'actor';
    return patchActor(m, u || this.actorUniforms(), this.noise, `${weave ? 'w' : ''}${dissolve ? 'd' : ''}`);
  }
}

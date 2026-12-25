// Waves you can see crossing the building itself. The station's own materials draw them: a bright crest sweeping over
// every wall and floor, reflections rippling behind it, and brass filings gathering into the figure of the note.
// materials.js includes these pieces; nothing here costs anything while no wave is running.
import * as THREE from 'three';

export const WAVES = 4;
const v4 = () => new THREE.Vector4();

export const waveUniforms = {
  uWaveN: { value: 0 },
  uWaveP: { value: Array.from({ length: WAVES }, v4) }, // centre in the world, radius of the crest
  uWaveC: { value: Array.from({ length: WAVES }, v4) }, // light it brings, half-thickness of the crest
  uWaveK: { value: Array.from({ length: WAVES }, v4) }, // length of the wake, radians per metre in it, push on the surface, shade
  uPlateP: { value: v4() }, // centre of the figure in the world, its radius
  uPlateK: { value: v4() }, // the two numbers of the figure, how much dust, how well it has gathered
  uPlateC: { value: v4() }, // colour of the dust, how far out the note has reached (0..1)
  uPlateW: { value: 1 }, // how the two halves of the note are mixed: this is what bends the lines
};

/** Goes before main(). p, n: position and normal as seen by the camera. */
export const WAVE_PARS = /* glsl */ `
uniform int uWaveN; uniform vec4 uWaveP[${WAVES}], uWaveC[${WAVES}], uWaveK[${WAVES}];
vec3 fxWaves( vec3 p, vec3 albedo, inout vec3 n, inout float shade ) {
  vec3 o = vec3( 0.0 );
  for ( int i = 0; i < ${WAVES}; i++ ) {
    if ( i >= uWaveN ) break;
    vec3 d = p - ( viewMatrix * vec4( uWaveP[i].xyz, 1.0 ) ).xyz;
    float r = length( d ), q = uWaveP[i].w - r, w = uWaveC[i].w, tail = uWaveK[i].x;
    if ( q < -3.0 * w || q > tail ) continue;
    float crest = exp( -q * q / ( w * w ) ), wake = q > 0.0 ? ( 1.0 - q / tail ) * ( 1.0 - q / tail ) : 0.0;
    float c = cos( q * uWaveK[i].y ), c2 = c * c * max( c, 0.0 );
    o += uWaveC[i].rgb * ( crest + c2 * c2 * wake * 0.45 );
    shade *= 1.0 - uWaveK[i].w * max( crest, wake );
    d /= max( r, 0.001 );
    n = normalize( n + ( d - n * dot( d, n ) ) * uWaveK[i].z * ( crest + sin( q * uWaveK[i].y ) * wake ) );
  }
  return o * ( 0.16 + albedo );
}
`;
/** Only for the building: it knows where things are in the world. */
export const PLATE_PARS = /* glsl */ `
uniform vec4 uPlateP, uPlateK, uPlateC; uniform float uPlateW;
float fxPlate( vec3 p, vec3 n, out float grain ) {
  vec2 q = ( p.xz - uPlateP.xz ) / uPlateP.w;
  float r = length( q );
  float up = smoothstep( 0.8, 0.95, n.y ) * smoothstep( 1.6, 0.9, abs( p.y - uPlateP.y ) );
  if ( r > 1.0 || up <= 0.0 ) return 0.0;
  vec2 k = uPlateK.xy * 3.14159;
  vec2 ca = cos( k.x * q ), cb = cos( k.y * q ), sa = sin( k.x * q ), sb = sin( k.y * q );
  float f = ca.x * cb.y + uPlateW * cb.x * ca.y;
  // how far to the nearest still line: dividing by the slope keeps every line as thin as the next
  vec2 slope = vec2( k.x * sa.x * cb.y + uPlateW * k.y * sb.x * ca.y, k.y * ca.x * sb.y + uPlateW * k.x * cb.x * sa.y );
  float away = uPlateP.w * abs( f ) / max( length( slope ), 1.5 ); // in metres
  vec2 g = p.xz * 150.0;
  float far = smoothstep( 0.5, 1.8, fwidth( g.x ) + fwidth( g.y ) );
  vec2 cell = floor( p.xz * 19.0 );
  float clump = fract( sin( dot( cell, vec2( 41.3, 289.1 ) ) ) * 9137.13 );
  float wide = mix( 0.5, 0.034 + 0.006 * uPlateP.w, uPlateK.w );
  float heap = exp( -away * away / ( wide * wide ) ) * up * smoothstep( 1.0, 0.8, r ) * smoothstep( uPlateC.w, uPlateC.w - 0.12, r );
  // a little is always left lying between the lines
  heap = max( heap, 0.10 * up * smoothstep( 1.0, 0.6, r ) * smoothstep( uPlateC.w, uPlateC.w - 0.12, r ) ) * ( 0.62 + 0.45 * clump );
  grain = mix( fract( sin( dot( floor( g ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ), 0.5, far );
  float d = heap * uPlateK.z;
  return mix( smoothstep( grain * 0.9, grain * 0.9 + 0.12, d ), d, far );
}
`;
/** Goes just before the lights are added up; `diffuseColor`, `roughnessFactor`, `metalnessFactor` and `normal` can still change. */
export const WAVE_MAIN = /* glsl */ `
if ( uWaveN > 0 ) {
  float shade_ = 1.0;
  totalEmissiveRadiance += fxWaves( -vViewPosition, diffuseColor.rgb, normal, shade_ );
  diffuseColor.rgb *= shade_;
}
`;
export const PLATE_MAIN = /* glsl */ `
if ( uPlateK.z > 0.0 ) { float g_, d_ = fxPlate( vWP, normalize( vWN ), g_ );
  if ( d_ > 0.0 ) { diffuseColor.rgb = mix( diffuseColor.rgb, uPlateC.rgb * ( 0.3 + g_ * g_ * 1.9 ), d_ );
    roughnessFactor = mix( roughnessFactor, 0.42, d_ ); metalnessFactor = mix( metalnessFactor, 0.35, d_ ); } }
`;

/** Numbers that make handsome Chladni figures: waves one way, waves the other way, and how they are mixed. */
const FIGURES = [
  [2, 5, 0.85],
  [2, 3, -0.7],
  [1, 4, -0.55],
  [2, 4, 0.8],
  [3, 4, 0.6],
  [3, 5, -0.45],
  [2, 5, -0.6],
];

/** Keeps the running waves and hands them to the materials each frame. */
export class Surface {
  constructor() {
    this.u = waveUniforms;
    this.list = Array.from({ length: WAVES }, () => ({
      on: false,
      x: 0,
      y: 0,
      z: 0,
      t: 0,
      life: 1,
      r0: 0,
      r: 1,
      ease: 2,
      c: [1, 1, 1],
      w: 0.1,
      tail: 1,
      k: 20,
      push: 0,
      shade: 0,
    }));
    this.plate = { t: 9, life: 1, r: 1 };
    this.turn = 0;
  }
  /**
   * Send a wave out from a point. o: { r0, r, life, ease (1 even, 2.4 bursts), color, w (crest),
   * tail (wake), waves (crests in the wake), push, shade }
   * delay: seconds before it starts.
   */
  wave(x, y, z, o, delay = 0) {
    let s = this.list[0];
    for (const q of this.list) {
      if (!q.on) {
        s = q;
        break;
      }
      if (q.t / q.life > s.t / s.life) s = q;
    }
    s.on = true;
    s.x = x;
    s.y = y;
    s.z = z;
    s.t = -delay;
    s.r0 = o.r0 || 0;
    s.r = o.r ?? 6;
    s.life = o.life ?? 0.8;
    s.ease = o.ease ?? 2.2;
    s.c = o.color || s.c;
    s.power = o.power ?? 1;
    s.w = o.w ?? 0.09;
    s.tail = o.tail ?? s.r * 0.35;
    s.k = ((o.waves ?? 3) * 6.283) / s.tail;
    s.push = o.push ?? 0.35;
    s.shade = o.shade || 0;
    return s;
  }
  /** Let the dust on the floor gather into a figure of radius r. */
  figure(x, y, z, r, life, color, amount = 1) {
    const [a, b, mix] = FIGURES[this.turn++ % FIGURES.length];
    const p = this.plate;
    p.t = 0;
    p.life = life;
    p.amount = amount;
    this.u.uPlateP.value.set(x, y, z, r);
    this.u.uPlateK.value.set(a, b, 0, 0);
    this.u.uPlateC.value.set(color[0], color[1], color[2], 0);
    this.u.uPlateW.value = mix;
    return p;
  }
  get busy() {
    return this.u.uWaveN.value > 0;
  }
  update(dt) {
    let n = 0;
    const u = this.u;
    for (const s of this.list) {
      if (!s.on) continue;
      s.t += dt;
      if (s.t >= s.life) {
        s.on = false;
        continue;
      }
      if (s.t < 0) continue;
      const k = s.t / s.life;
      const r = s.r0 + (s.r - s.r0) * (1 - Math.pow(1 - k, s.ease));
      const f = Math.pow(1 - k, 1.35) * s.power;
      u.uWaveP.value[n].set(s.x, s.y, s.z, r);
      u.uWaveC.value[n].set(s.c[0] * f, s.c[1] * f, s.c[2] * f, s.w * (1 + k * 1.4));
      u.uWaveK.value[n].set(s.tail * (0.35 + 0.65 * k), s.k, s.push * (1 - k), s.shade * (1 - k));
      n++;
    }
    u.uWaveN.value = n;
    const p = this.plate;
    if (p.t < p.life) {
      p.t += dt;
      const k = Math.min(1, p.t / p.life);
      const K = u.uPlateK.value;
      // arrives with the wave, shakes itself into lines, holds, and is blown away
      u.uPlateC.value.w = 1.12 * (1 - Math.pow(1 - Math.min(1, p.t / 0.55), 2));
      K.w = 1 - Math.exp(-p.t * 9);
      K.z = k >= 1 ? 0 : p.amount * Math.min(1, p.t * 6) * (1 - Math.pow(Math.max(0, (k - 0.45) / 0.55), 1.3));
    }
  }
  clear() {
    for (const s of this.list) s.on = false;
    this.u.uWaveN.value = 0;
    this.u.uPlateK.value.z = 0;
    this.plate.t = this.plate.life;
  }
}

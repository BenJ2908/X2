// Shader pieces shared by the effect draws.
import * as THREE from 'three';

/** Light in the shader is added on top of what is there, or painted over it, or anything between: rgb is already multiplied. */
export const PAINT = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
};

/** uFog: colour and density of the level's fog. uPx: how many metres one pixel covers at a distance of one metre. */
export const COMMON = /* glsl */ `
uniform float uTime, uPx;
uniform vec4 uFog;
#define PI 3.14159265
#define TAU 6.2831853
const vec4 GONE = vec4( 2.0, 2.0, 2.0, 1.0 );
float hash( float n ) { return fract( sin( n * 127.1 ) * 43758.5453 ); }
float hash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float fogAt( float d ) { float f = uFog.w * d; return 1.0 - exp( -f * f ); }
`;

/**
 * Where something thrown is after t seconds. Linear drag k, gravity g.
 * It reaches the floor at time th (worked out once on the processor), hops up to three times, then lies still.
 */
export const TRAVEL = /* glsl */ `
vec3 travel( vec3 p, vec3 v0, float g, float k, float t, float floorY, float th, float hop, out vec3 v, out float rest ) {
  float a = min( t, th );
  float e = exp( -k * a );
  float q = k > 0.001 ? ( 1.0 - e ) / k : a;
  float d = k > 0.001 ? ( a - q ) / k : 0.5 * a * a;
  p += v0 * q;
  p.y -= g * d;
  v = v0 * e;
  v.y -= g * q;
  rest = 0.0;
  if ( t <= th ) return p;
  float u = t - th, vy = -v.y * hop;
  vec2 h = v.xz * ( 0.35 + 0.5 * hop );
  p.y = floorY;
  rest = 1.0;
  for ( int i = 0; i < 3; i++ ) {
    float T = 2.0 * vy / g;
    if ( T < 0.03 ) break;
    if ( u < T ) {
      p.xz += h * u;
      p.y += vy * u - 0.5 * g * u * u;
      v = vec3( h.x, vy - g * u, h.y );
      rest = 0.0;
      break;
    }
    p.xz += h * T;
    u -= T;
    vy *= hop;
    h *= 0.55;
  }
  if ( rest > 0.5 ) v = vec3( 0.0 );
  return p;
}
`;

/** When something thrown from `h` metres above the floor lands: the answer without drag, then a few steps of Newton's method. */
export function landing(h, vy, g, k) {
  if (g <= 0 || h > 60) return 1e6;
  let t = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(h, 0))) / g;
  if (k < 0.01) return t;
  for (let i = 0; i < 4; i++) {
    const e = Math.exp(-k * t);
    const q = (1 - e) / k;
    const y = h + vy * q - (g * (t - q)) / k;
    t = Math.max(0.002, t - y / Math.min(vy * e - g * q, -0.05));
  }
  return t;
}

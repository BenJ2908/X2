// Everything long and thin: bolts, dashes, plucked strings, braided chords, sighting lines, stitches. One instanced draw.
// Each is a flat strip turned toward the camera; `look` decides what the shader paints on it.
import * as THREE from 'three';
import { Pool, quadBase } from './pool.js';
import { COMMON, PAINT } from './glsl.js';

export const LOOK = { bolt: 0, dash: 1, wool: 2, string: 3, braid: 4, sight: 5, chord: 6, beam: 7, stitch: 8, signal: 9, scar: 10, trail: 11 };

const VERT = /* glsl */ `
attribute vec2 corner;
attribute vec4 iA, iB, iC, iD, iE;
varying vec4 vAt;
varying vec3 vFade;
flat varying vec4 vHow, vC1, vC2, vMore;
${COMMON}
void main() {
  float t = uTime - iA.w, life = iB.w;
  if ( t < 0.0 || t >= life ) { gl_Position = GONE; return; }
  int look = int( iC.y + 0.5 );
  vec3 a = iA.xyz, b = iB.xyz;
  float whole = distance( a, b );
  float s0 = 0.0, s1 = whole;
  if ( look == ${LOOK.bolt} ) { // only as much of the path as the bolt has covered
    s1 = min( whole, t * iC.w );
    b = mix( a, b, s1 / max( whole, 0.001 ) );
  }
  a = ( viewMatrix * vec4( a, 1.0 ) ).xyz;
  b = ( viewMatrix * vec4( b, 1.0 ) ).xyz;
  const float NEAR = -0.09;
  if ( a.z > NEAR && b.z > NEAR ) { gl_Position = GONE; return; }
  if ( a.z > NEAR ) { float f = ( NEAR - a.z ) / ( b.z - a.z ); a = mix( a, b, f ); s0 = mix( s0, s1, f ); }
  if ( b.z > NEAR ) { float f = ( NEAR - b.z ) / ( a.z - b.z ); b = mix( b, a, f ); s1 = mix( s1, s0, f ); }
  vec2 dir = b.xy / -b.z - a.xy / -a.z;
  float l = length( dir );
  dir = l > 1e-5 ? dir / l : vec2( 1.0, 0.0 );
  vec3 p = corner.x < 0.0 ? a : b;
  float d = -p.z;
  float w = iC.x, least = d * uPx * 1.6;
  float thin = min( 1.0, w / least );
  w = max( w, least );
  p.xy += ( vec2( -dir.y, dir.x ) * corner.y + dir * corner.x ) * w;
  // for short fat strokes: where we are in the picture plane, so that one coming straight at you is still round
  float seen = l * -0.5 * ( a.z + b.z );
  vAt = vec4( corner.x < 0.0 ? s0 : s1, corner.y, corner.x < 0.0 ? -w : seen + w, w );
  vHow = vec4( iC.y, iC.z, t, t / life );
  vMore = vec4( whole, iC.w, iE.w, seen );
  float near = smoothstep( 0.25, 1.1, d );
  // these differ from end to end, so they must not be flat: a stroke going past your ear would show a seam
  vFade = vec3( thin, mix( near, 1.0, step( 8.0, iC.y ) * step( iC.y, 9.5 ) ), 1.0 - fogAt( d ) );
  vC1 = iD;
  vC2 = vec4( iE.rgb, 1.0 );
  gl_Position = projectionMatrix * vec4( p, 1.0 );
}`;

const FRAG = /* glsl */ `
uniform sampler2D uNoise;
varying vec4 vAt;
varying vec3 vFade;
flat varying vec4 vHow, vC1, vC2, vMore;
#define PI 3.14159265
#define TAU 6.2831853
float line( float d, float w, float px ) { return smoothstep( w + px, w - px, abs( d ) ) * min( 1.0, w / px ); }
float soft( float d, float w ) { d /= w; return exp( -d * d ); }
void main() {
  int look = int( vHow.x + 0.5 );
  float s = vAt.x, y = vAt.y, seed = vHow.y, t = vHow.z, k = vHow.w;
  float whole = vMore.x, more = vMore.y, len = vMore.z;
  float px = max( fwidth( y ) * 0.75, 0.004 );
  float u = s / max( whole, 0.001 );
  vec3 c = vec3( 0.0 );
  float a = 0.0;
  // distance to the axis when the stroke is seen as a capsule, 0 in the middle, 1 at its skin
  float cap = length( vec2( max( max( -vAt.z, vAt.z - vMore.w ), 0.0 ) / vAt.w, y ) );

  if ( look == ${LOOK.bolt} ) {
    // a bright slug, and the air behind it going from a line to a ripple as it settles
    float head = t * more, back = head - s, q = back / more;
    float slug = clamp( 1.0 - back / len, 0.0, 1.0 ) * step( 0.0, back );
    float tip = sqrt( clamp( back / ( len * 0.07 + 0.02 ), 0.0, 1.0 ) ); // blunt, but not cut off
    float body = soft( y, ( 0.10 + 0.16 * slug ) * max( tip, 0.05 ) ) * slug;
    float halo = soft( y, 0.55 ) * slug * slug * 0.30;
    float wave = sin( s * 5.0 - t * 46.0 + seed * 9.0 ) * min( q * 5.5, 0.5 );
    float wake = soft( y - wave, 0.09 + q * 0.9 ) * exp( -q * 21.0 ) * 0.5 * step( 0.0, back ) * smoothstep( 0.0, 0.8, s );
    c = mix( vC1.rgb, vec3( 1.0, 0.96, 0.88 ) * 9.0, soft( y, 0.1 ) * slug ) * ( body + halo ) + vC2.rgb * wake;
    a = clamp( body * 1.4 + wake * 0.8, 0.0, 1.0 );
  } else if ( look == ${LOOK.dash} ) {
    // a lozenge of hot lacquer: a hard dark edge, a red body, one thin shine along it, and no blur
    float e = fwidth( cap ) + 0.02;
    float in_ = smoothstep( 0.70 + e, 0.70 - e, cap );
    float body = smoothstep( 0.58 + e, 0.58 - e, cap );
    float shine = smoothstep( 0.16 + e, 0.0, abs( y + 0.16 ) ) * smoothstep( 0.44, 0.2, cap );
    float along = clamp( vAt.z / max( vMore.w, 0.02 ), 0.0, 1.0 );
    float glow = exp( -cap * cap * 2.6 ) * 0.30 * smoothstep( 1.0, 0.72, cap );
    c = mix( vC2.rgb * 0.10, vC1.rgb * mix( 0.45, 1.0, along ), body ) * in_;
    c += vec3( 1.0, 0.82, 0.6 ) * vC1.r * 1.5 * shine * smoothstep( 0.1, 0.8, along );
    c += vC2.rgb * glow * ( 1.0 - in_ ) * mix( 0.4, 1.0, along );
    a = in_;
  } else if ( look == ${LOOK.wool} ) {
    // a seed of teal light in a wad of dark wool that trails off behind it
    float al = clamp( vAt.z / max( vMore.w, 0.001 ), 0.0, 1.0 );
    vec4 n = texture2D( uNoise, vec2( vAt.z * 1.7 - t * 2.2 + seed, y * 0.32 + seed * 3.1 ) );
    vec4 m = texture2D( uNoise, vec2( vAt.z * 0.5 + seed, y * 0.9 + t * 0.7 ) );
    float fuzz = cap + ( n.r - 0.5 ) * 0.75 + ( m.g - 0.5 ) * 0.4;
    float wool = smoothstep( 0.96, 0.42, fuzz ) * mix( 0.2, 1.0, smoothstep( -0.05, 0.8, al ) ) * smoothstep( 1.0, 0.7, cap );
    float hx = ( vAt.z - vMore.w ) / vAt.w;
    float seedAt = length( vec2( hx * mix( 1.0, 0.5, smoothstep( 0.2, 1.0, vMore.w / vAt.w ) ) + 0.05, y ) );
    // the seed is small, and the wool drinks nearly all of its light
    float core = exp( -seedAt * seedAt * 90.0 ), glow = exp( -seedAt * seedAt * 11.0 );
    float strand = smoothstep( 0.55, 0.8, n.g ) * wool;
    c = vC2.rgb * wool * ( 0.35 + n.g * 0.9 ) + vC1.rgb * ( core * 2.2 + glow * 0.07 + strand * glow * 0.3 );
    c += vec3( 0.75, 1.0, 0.95 ) * core * core * 6.0;
    a = clamp( wool * vC1.a + core, 0.0, 1.0 );
  } else if ( look == ${LOOK.string} ) {
    // a plucked string, photographed several times over
    float loops = max( 3.0, floor( whole / 1.9 ) ), ph = PI * u;
    float amp = exp( -t * 5.5 ) * 0.72 + 0.05 * ( 1.0 - k );
    float ends = smoothstep( 0.0, 1.6, s ) * smoothstep( 0.0, 0.4, whole - s );
    float shape = sin( ph * loops ), second = sin( ph * loops * 2.0 );
    float fade = pow( 1.0 - k, 1.3 ), sum = 0.0;
    for ( int i = 0; i < 5; i++ ) {
      float w = t * 62.0 - float( i ) * 0.62;
      float at = amp * ends * ( shape * cos( w ) * 0.86 + second * cos( w * 2.0 + 1.0 ) * 0.14 );
      sum += line( y - at, 0.020, px ) * ( 1.0 - 0.2 * float( i ) );
    }
    // the blur between, and the still places, where the eye can rest
    float swing = amp * ends * abs( shape );
    float veil = smoothstep( swing * 0.95 + 0.03, swing * 0.5, abs( y ) ) * 0.16 * ends * smoothstep( 0.0, 0.1, swing );
    float node = exp( -shape * shape * 90.0 ) * soft( y, 0.07 ) * ends * 2.0;
    float first = exp( -t * 26.0 ) * soft( y, 0.16 ) * mix( 0.12, 1.0, smoothstep( 0.0, 1.6, s ) );
    c = mix( vC2.rgb, vC1.rgb, clamp( sum, 0.0, 1.0 ) ) * ( sum + veil + node ) * fade + vC1.rgb * first * 1.6;
    a = clamp( sum + veil * 1.4 + node + first, 0.0, 1.0 ) * fade;
  } else if ( look == ${LOOK.braid} ) {
    // three voices wound round each other; they come in one at a time as the chord builds
    float b = more;
    float ends = smoothstep( 0.0, 1.8, s ) * mix( 0.35, 1.0, smoothstep( 0.0, 0.9, whole - s ) );
    float slim = mix( 0.22, 1.0, smoothstep( 0.0, 2.2, s ) ); // a thread at the muzzle, a rope further out
    float amp = mix( 0.12, 0.52, b ) * ends;
    float glow = 0.0;
    for ( int i = 0; i < 3; i++ ) {
      float fi = float( i ), on = i == 0 ? 1.0 : smoothstep( fi * 0.3 - 0.1, fi * 0.3 + 0.16, b );
      float ph = s * ( 3.4 - fi * 0.35 ) - t * ( 13.0 + fi * 2.0 ) + fi * TAU / 3.0;
      float at = amp * sin( ph ), z = 0.5 + 0.5 * cos( ph );
      float th = mix( 0.035, 0.095, b ) * ( 0.65 + 0.5 * z ) * slim;
      float beat = 0.78 + 0.22 * sin( s * 1.9 - t * 31.0 + fi * 2.1 );
      float st = line( y - at, th, px );
      vec3 col = i == 0 ? vC1.rgb : i == 1 ? vC2.rgb : mix( vC1.rgb, vC2.rgb, 0.4 ) * vec3( 1.0, 0.72, 0.62 );
      col = mix( col, vec3( 1.0, 0.96, 0.9 ) * 7.0, line( y - at, th * 0.4, px ) * z * 0.8 );
      float show = on * beat * ( 0.45 + 0.55 * z );
      c = mix( c, col * show, clamp( st * on, 0.0, 1.0 ) * ( z > 0.5 || a < 0.05 ? 1.0 : 0.4 ) );
      a = max( a, st * on );
      glow += soft( y - at, th * 3.0 ) * on * 0.08;
    }
    c += vC2.rgb * glow * ( 0.5 + b ) * slim;
  } else if ( look == ${LOOK.sight} ) {
    // a line that wanders, and steadies, and stops
    float loose = 1.0 - more;
    float at = loose * 0.8 * smoothstep( 0.0, 4.0, s ) * ( 0.62 * sin( s * 0.9 + t * 4.4 + seed ) + 0.38 * sin( s * 2.3 - t * 7.0 ) );
    float dash = mix( smoothstep( 0.35, 0.42, abs( fract( s * 0.9 - t * 1.4 ) - 0.5 ) + 0.22 ), 1.0, smoothstep( 0.55, 0.9, more ) );
    float hair = line( y - at, mix( 0.055, 0.035, more ), px );
    float felt = soft( y - at, 0.26 ) * 0.34;
    c = vC1.rgb * hair * dash * mix( 0.5, 1.5, more * more ) + vC2.rgb * felt * 0.4;
    a = clamp( hair * dash + felt, 0.0, 1.0 ) * 0.9;
  } else if ( look == ${LOOK.chord} ) {
    // a stave of solid bars, struck again and again
    float b = more;
    for ( int i = 0; i < 5; i++ ) {
      float fi = float( i ), at = ( fi - 2.0 ) * 0.43 * mix( 0.3, 1.0, b );
      float run = fract( s * 0.14 - t * ( 1.7 + 0.13 * fi ) + fi * 0.37 );
      float note = smoothstep( 0.0, 0.03, run ) * smoothstep( 0.72, 0.62, run );
      float th = mix( 0.03, 0.085, b );
      // a thin stave line all the way, and solid notes running down it
      float bar = line( y - at, mix( th * 0.35, th, note ), px ), core = line( y - at, th * 0.4, px ) * note;
      float on = mix( 0.45, 1.0, note );
      c += ( mix( vC2.rgb, vC1.rgb, 0.5 + 0.5 * sin( fi * 2.2 ) ) * bar + vec3( 1.0, 0.9, 0.72 ) * 3.0 * core ) * on;
      a = max( a, bar * on );
    }
    c += vC2.rgb * soft( y, 0.8 ) * 0.04 * b;
  } else if ( look == ${LOOK.beam} ) {
    float ripple = 0.86 + 0.14 * sin( s * 7.0 - t * 30.0 );
    float core = soft( y, 0.16 ), halo = soft( y, 0.5 ) * 0.3;
    float left = ( 1.0 - k ) * ( 1.0 - k );
    c = ( vC1.rgb * halo + mix( vC1.rgb, vC1.rgb + 0.3 * max( vC1.r, vC1.g ), core ) * core ) * ripple * left;
    a = core * left;
  } else if ( look == ${LOOK.scar} ) {
    // where a stopper's shot went: a dark woollen line hanging in the air with a cold thread in it, coming apart
    float n = texture2D( uNoise, vec2( s * 0.23 + seed, y * 0.2 + t * 0.12 ) ).r - 0.5;
    float drift = ( n * 1.1 + 0.3 * sin( s * 1.3 + seed ) ) * k;
    float left = 1.0 - k, wide = mix( 0.24, 0.62, k );
    float wool = smoothstep( wide, wide * 0.25, abs( y - drift ) + n * 0.5 * ( 0.3 + k ) ) * left * smoothstep( 1.0, 0.75, abs( y ) );
    float hair = line( y - drift * 0.6, 0.05, px ) * exp( -t * 7.0 );
    c = vC2.rgb * wool + vC1.rgb * ( hair + soft( y, 0.22 ) * 0.35 * exp( -t * 12.0 ) );
    a = clamp( wool * 0.85 + hair, 0.0, 1.0 );
  } else if ( look == ${LOOK.trail} ) {
    // what a heavy shot drags behind it: nothing at the tail, widest at the head
    float on = clamp( u, 0.0, 1.0 ), wide = mix( 0.1, 0.55, on );
    float body = soft( y, wide * 0.4 ), halo = soft( y, wide ) * 0.22 * smoothstep( 1.0, 0.7, abs( y ) );
    c = vC1.rgb * ( body + halo ) * on * on * ( 0.82 + 0.18 * sin( s * 9.0 - t * 34.0 ) );
    a = body * on * on;
  } else if ( look == ${LOOK.stitch} ) {
    // one stitch of glowing thread, pulled tight, then going cold
    float e = fwidth( cap ) + 0.03;
    float in_ = smoothstep( 0.72 + e, 0.72 - e, cap );
    float pull = smoothstep( 0.0, 0.09, t );
    float cool = exp( -max( 0.0, t - len ) * 5.0 );
    float twist = 0.6 + 0.4 * sin( vAt.z * 190.0 / max( 1.0, vAt.w * 40.0 ) + y * 3.0 );
    c = ( vC1.rgb * cool * ( 0.6 + twist ) + vC2.rgb * twist ) * in_ * pull;
    c += vC1.rgb * exp( -cap * cap * 2.6 ) * 0.22 * cool * pull;
    a = in_ * pull;
    float gone = 1.0 - smoothstep( 0.8, 1.0, k );
    c *= gone;
    a *= gone;
  } else {
    // somebody's voice on a wire, going flat
    float live = exp( -t * 3.2 ), m = abs( u - 0.5 ) * 2.0;
    float left = 1.0 - smoothstep( 0.45, 1.0, k );
    float voice = sin( s * 17.0 - t * 21.0 ) * sin( s * 5.3 + t * 7.0 + seed ) + 0.45 * sin( s * 41.0 + t * 33.0 );
    float at = voice * 0.55 * live * smoothstep( 1.0, 0.55, m );
    float ends = smoothstep( left, left - 0.12, m );
    float hair = line( y - at, 0.045, px * ( 1.0 + 4.0 * live ) );
    c = vC1.rgb * ( hair + soft( y - at, 0.2 ) * 0.16 ) * ends * mix( 0.7, 1.6, exp( -t * 7.0 ) );
    a = hair * ends * 0.7;
  }
  a = clamp( a, 0.0, 1.0 ) * vC1.a;
  float show = vFade.x * vFade.y;
  c *= vFade.z;
  if ( a * show < 0.002 && max( c.r, max( c.g, c.b ) ) * show < 0.002 ) discard;
  gl_FragColor = vec4( max( c, vec3( 0.0 ) ) * show, a * show );
}`;

export class Strokes {
  /** rows: strokes that look after themselves. live: strokes that are written afresh every frame (beams, shots). */
  constructor(shared, rows, live) {
    this.pool = new Pool(rows + live, ['iA', 'iB', 'iC', 'iD', 'iE'], live);
    this.live = live;
    this.n = 0;
    this.was = 0;
    const m = new THREE.ShaderMaterial({ name: 'fx-strokes', vertexShader: VERT, fragmentShader: FRAG, uniforms: shared, ...PAINT });
    this.mesh = new THREE.Mesh(this.pool.geometry(quadBase()), m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 24;
    this.now = 0;
  }
  _write(o, a, b, born, life, look, w, c1, c2, op, seed, more, len) {
    const d = this.pool.data;
    d[o] = a.x;
    d[o + 1] = a.y;
    d[o + 2] = a.z;
    d[o + 3] = born;
    d[o + 4] = b.x;
    d[o + 5] = b.y;
    d[o + 6] = b.z;
    d[o + 7] = life;
    d[o + 8] = w;
    d[o + 9] = look;
    d[o + 10] = seed;
    d[o + 11] = more;
    d[o + 12] = c1[0];
    d[o + 13] = c1[1];
    d[o + 14] = c1[2];
    d[o + 15] = op;
    d[o + 16] = c2[0];
    d[o + 17] = c2[1];
    d[o + 18] = c2[2];
    d[o + 19] = len;
  }
  /**
   * A stroke that lives out its life by itself. a, b: its ends. w: half its width in metres, glow included.
   * op: 0 only adds light, 1 covers what is behind it. more: speed of a bolt, settle of a sight. len: length of a bolt.
   */
  put(look, a, b, w, life, c1, c2, op = 1, more = 0, len = 0, delay = 0) {
    const born = this.now + delay;
    const o = this.pool.take(this.now, born + life);
    this._write(o, a, b, born, life, look, w, c1, c2, op, Math.random() * 6.28, more, len);
  }
  /** A stroke for this frame only. age: how long it has been there, for its movement. */
  hold(look, a, b, w, age, c1, c2, op, more, seed) {
    if (this.n >= this.live) return;
    this._write(this.n * this.pool.stride, a, b, this.now - age, 1e6, look, w, c1, c2, op, seed, more, 0);
    this.pool.touch(this.n++);
  }
  update(now, warm) {
    this.now = now;
    for (let i = this.n; i < this.was; i++) {
      this.pool.data[i * this.pool.stride + 7] = 0;
      this.pool.touch(i);
    }
    this.mesh.visible = warm || this.n > 0 || now < this.pool.last;
    this.was = this.n;
    this.n = 0;
    this.pool.flush();
  }
}

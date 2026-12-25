// Rings that lie in a plane: a ping off a wall, the hoops a bolt sheds, ripples, ground markers, plates of standing waves.
import * as THREE from 'three';
import { Pool, quadBase } from './pool.js';
import { COMMON, PAINT } from './glsl.js';

export const RING = { ping: 0, ripples: 1, hoop: 2, target: 3, wobble: 4, plate: 5, thud: 6, slats: 7, gust: 8 };

const VERT = /* glsl */ `
attribute vec2 corner;
attribute vec4 iA, iB, iC, iD, iE;
varying vec2 vP;
flat varying vec4 vHow, vCol, vMore;
${COMMON}
void main() {
  float t = uTime - iA.w, life = iB.w, k = t / life;
  if ( t < 0.0 || k >= 1.0 ) { gl_Position = GONE; return; }
  vec3 n = iB.xyz;
  vec3 u = abs( n.y ) < 0.9 ? normalize( cross( vec3( 0.0, 1.0, 0.0 ), n ) ) : vec3( 1.0, 0.0, 0.0 );
  vec3 v = normalize( cross( n, u ) );
  u = cross( v, n );
  float r = mix( iC.x, iC.y, 1.0 - pow( 1.0 - k, iE.y ) );
  float d = max( 0.05, -( viewMatrix * vec4( iA.xyz, 1.0 ) ).z );
  float w = max( iC.z, d * uPx * 0.75 );
  float reach = r * ( iC.w == ${RING.wobble}.0 ? 1.3 : 1.0 ) + w * 3.5;
  float turn = iE.z * t + iE.w;
  vec2 q = corner * reach;
  vP = q;
  q = mat2( cos( turn ), sin( turn ), -sin( turn ), cos( turn ) ) * q;
  if ( iC.w == ${RING.slats}.0 ) q = corner * reach;
  vec4 mv = viewMatrix * vec4( iA.xyz + u * q.x + v * q.y, 1.0 );
  float at = -mv.z;
  vHow = vec4( iC.w, r, w, k );
  vMore = vec4( iE.x, t, iE.w, iC.y );
  vCol = vec4( iD.rgb * ( 1.0 - fogAt( d ) ), 0.6 + 0.4 * iD.w ) * min( 1.0, iC.z / w * 1.2 );
  vCol *= smoothstep( 0.08, 0.3 + r * 0.25, d );
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uNoise;
varying vec2 vP;
flat varying vec4 vHow, vCol, vMore;
#define PI 3.14159265
#define TAU 6.2831853
float soft( float d, float w ) { d /= w; return exp( -d * d ); }
void main() {
  int look = int( vHow.x + 0.5 );
  float r = length( vP ), th = atan( vP.y, vP.x ), R = vHow.y, w = vHow.z, k = vHow.w, t = vMore.y, seed = vMore.z;
  float left = 1.0 - k;
  vec3 c = vec3( 0.0 );
  float a = 0.0, ink = 0.0; // ink: a soft shadow under the light, so that it reads on a white wall too
  if ( look == ${RING.ping} ) {
    float edge = soft( r - R, w ), inner = smoothstep( R * 0.35, R, r ) * step( r, R ) * 0.10;
    float f = left * left;
    c = vCol.rgb * ( edge + inner + soft( r - R, w * 0.4 ) * 1.2 ) * f;
    a = ( edge + inner ) * f;
    ink = soft( r - R, w * 2.6 ) * f;
  } else if ( look == ${RING.ripples} ) {
    // several waves, the first one tallest, each a little later than the last
    float gap = vMore.w / max( 1.0, vMore.x + 0.6 ), behind = R - r;
    float n = floor( behind / gap + 0.5 );
    float edge = soft( behind - n * gap, w ) * step( -0.4, n ) * step( n, vMore.x - 0.5 );
    float f = left * left * exp( -n * 0.62 ) * smoothstep( 0.0, w * 3.0, r );
    c = vCol.rgb * edge * f;
    a = edge * f;
    ink = soft( behind - n * gap, w * 2.6 ) * step( -0.4, n ) * step( n, vMore.x - 0.5 ) * f;
  } else if ( look == ${RING.hoop} ) {
    // a smoke ring of sound: thick, lit from inside, breaking up as it slows
    float q = ( r - R ) / w;
    float n = texture2D( uNoise, vec2( th / TAU * 2.0 + seed, k * 0.4 + seed ) ).r;
    float body = exp( -q * q * ( 1.0 + k ) ) * smoothstep( k * 1.15 - 0.35, k * 1.15 + 0.12, n + 0.1 );
    c = vCol.rgb * ( body + 1.5 * exp( -q * q * 7.0 ) * body ) * left;
    a = body * left;
    ink = exp( -q * q * 0.35 ) * left * left * 0.6;
  } else if ( look == ${RING.target} ) {
    // where a mortar shell will land. The dashes close in; when they meet the inner ring, move.
    float n = vMore.x, tick = abs( fract( th / TAU * n ) - 0.5 );
    float dash = smoothstep( 0.30, 0.27, tick );
    float outer = smoothstep( w * 1.1, w * 0.7, abs( r - R ) ) * dash;
    float rim = smoothstep( w * 0.7, w * 0.35, abs( r - vMore.w ) );
    float cross_ = smoothstep( w * 0.6, w * 0.3, min( abs( vP.x ), abs( vP.y ) ) );
    cross_ *= smoothstep( vMore.w * 1.25, vMore.w * 1.2, r ) * smoothstep( vMore.w * 0.62, vMore.w * 0.67, r );
    float fill = smoothstep( vMore.w, vMore.w * 0.2, r ) * ( 0.10 + 0.25 * k * k );
    float on = smoothstep( 0.0, 0.08, k );
    float hot = mix( 0.75, 1.7, k * k );
    c = vCol.rgb * ( outer * 1.2 + rim + cross_ + fill * 0.6 ) * hot * on;
    a = clamp( outer + rim + cross_ + fill, 0.0, 1.0 ) * on;
  } else if ( look == ${RING.wobble} ) {
    // a struck bell seen from its mouth: the rim bends into an oval one way, then the other
    float bend = 0.16 * left * cos( t * 38.0 );
    float edge = r - R * ( 1.0 + bend * cos( 2.0 * th ) + bend * 0.4 * cos( 4.0 * th + 1.0 ) );
    float band = soft( edge, w ), second = soft( edge + w * 3.0, w * 0.6 ) * 0.5;
    c = vCol.rgb * ( band + second + soft( edge, w * 0.4 ) * 1.4 ) * left;
    a = ( band + second ) * left;
    ink = soft( edge + w, w * 3.4 ) * left;
  } else if ( look == ${RING.plate} ) {
    // a round plate ringing: the lines are where it stands still
    float n = vMore.x, z = r / max( vMore.w, 0.001 );
    float f = cos( n * th ) * sin( z * PI * 2.4 ) + 0.75 * cos( z * PI * 3.6 );
    float g = fwidth( f ) + 0.05;
    float ln = smoothstep( 0.13 + g, 0.0, abs( f ) );
    float shake = 0.5 + 0.5 * cos( t * 44.0 );
    float body = ln * ( 0.7 + 0.3 * shake ) + ( 1.0 - ln ) * abs( f ) * 0.08 * shake;
    float on = smoothstep( 1.0, 0.86, z ) * smoothstep( R / vMore.w + 0.02, R / vMore.w - 0.1, z ) * left;
    c = vCol.rgb * body * on;
    a = ln * on * 0.8;
  } else if ( look == ${RING.thud} ) {
    // sound landing in felt: a dark swell with a thin cold edge
    float n = texture2D( uNoise, vec2( th / TAU * 3.0 + seed, r * 0.7 ) ).g - 0.5;
    float q = r - R + n * w * 1.4;
    float swell = smoothstep( 0.0, -w * 3.4, q ) * smoothstep( R * 0.15, R, r );
    float edge = soft( q, w * 0.5 );
    c = vCol.rgb * edge * left * left;
    a = clamp( swell * 0.62 + edge * 0.3, 0.0, 1.0 ) * left;
  } else if ( look == ${RING.gust} ) {
    // dust driven along the floor: torn at the front, thin where it has already passed
    vec4 n = texture2D( uNoise, vec2( th / TAU * 4.0 + seed, r * 0.16 - t * 0.5 ) );
    vec4 m = texture2D( uNoise, vP * 0.42 + seed );
    float torn = n.r * 0.6 + m.g * 0.55;
    float q = ( R + ( n.g - 0.5 ) * w * 2.0 - r ) / ( w * 5.0 );
    float body = smoothstep( 0.0, 0.16, q ) * pow( clamp( 1.0 - q, 0.0, 1.0 ), 1.7 );
    body *= smoothstep( 0.34, 0.72, torn + 0.22 * ( 1.0 - q ) );
    c = vCol.rgb * ( 0.55 + 0.9 * m.r * n.r + 0.35 * smoothstep( 0.25, 0.0, q ) ) * body * left;
    a = body * left;
  } else {
    // the slats of the shutter gun, open for a blink
    vec2 p = vP / ( vMore.w * 1.05 );
    float n = vMore.x, i = floor( p.y * n * 0.5 + 0.5 * mod( n, 2.0 ) ), f = fract( p.y * n * 0.5 + 0.5 * mod( n, 2.0 ) ) - 0.5;
    float open = 0.34 * left * left;
    float wide = 0.96 - 0.10 * abs( i ) + k * 0.25;
    float bar = smoothstep( open, open - 0.1, abs( f ) ) * smoothstep( wide, wide - 0.22, abs( p.x ) ) * smoothstep( 1.0, 0.9, abs( p.y ) );
    c = vCol.rgb * bar * ( 0.6 + 1.6 * smoothstep( 0.24, 0.0, abs( f ) ) * smoothstep( 0.9, 0.1, abs( p.x ) ) ) * left;
    a = bar * left;
  }
  a = clamp( a + ink * 0.42, 0.0, 1.0 ) * vCol.a;
  if ( a < 0.002 && max( c.r, max( c.g, c.b ) ) < 0.003 ) discard;
  gl_FragColor = vec4( c, a );
}`;

export class Rings {
  constructor(shared, rows, live) {
    this.pool = new Pool(rows + live, ['iA', 'iB', 'iC', 'iD', 'iE'], live);
    this.live = live;
    this.n = 0;
    this.was = 0;
    const m = new THREE.ShaderMaterial({
      name: 'fx-rings',
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: shared,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -8,
      ...PAINT,
    });
    this.mesh = new THREE.Mesh(this.pool.geometry(quadBase()), m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    this.now = 0;
  }
  _write(o, look, x, y, z, nx, ny, nz, born, life, r0, r1, w, c, op, count, ease, spin, seed) {
    const d = this.pool.data;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = born;
    d[o + 4] = nx;
    d[o + 5] = ny;
    d[o + 6] = nz;
    d[o + 7] = life;
    d[o + 8] = r0;
    d[o + 9] = r1;
    d[o + 10] = w;
    d[o + 11] = look;
    d[o + 12] = c[0];
    d[o + 13] = c[1];
    d[o + 14] = c[2];
    d[o + 15] = op;
    d[o + 16] = count;
    d[o + 17] = ease;
    d[o + 18] = spin;
    d[o + 19] = seed;
  }
  /**
   * A ring in the plane of a normal, growing from r0 to r1. w: thickness in metres. op: 0 adds light, 1 covers.
   * count: waves, ticks or petals, by look. ease: 1 grows evenly, 3 bursts and slows.
   */
  put(look, x, y, z, nx, ny, nz, r0, r1, w, life, c, op = 0.5, count = 3, ease = 2.4, delay = 0, spin = 0) {
    const born = this.now + delay;
    const o = this.pool.take(this.now, born + life);
    this._write(o, look, x, y, z, nx, ny, nz, born, life, r0, r1, w, c, op, count, ease, spin, Math.random() * 6.28);
  }
  /** A ring for this frame only. k: 0..1 how far through its life to draw it. */
  hold(look, x, y, z, nx, ny, nz, r0, r1, w, k, c, op, count, seed = 0) {
    if (this.n >= this.live) return;
    this._write(this.n * this.pool.stride, look, x, y, z, nx, ny, nz, this.now - k * 100, 100, r0, r1, w, c, op, count, 1, 0, seed);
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

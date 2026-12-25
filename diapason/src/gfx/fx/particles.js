// The particle system: camera-facing quads whose whole flight is worked out in the vertex shader from how they were born.
// One buffer, two draws: paint first (smoke, dust, felt, lit by the room), then light (sparks, glints) on top of it.
import * as THREE from 'three';
import { Pool, quadBase } from './pool.js';
import { COMMON, PAINT, TRAVEL, landing } from './glsl.js';
import { COLS, ROWS } from './atlas.js';

const NO_FLOOR = -1e4;

/** What one sort of particle is like. Pairs are ranges. Colours are linear light and may be far above 1. */
export const style = (o) => ({
  cell: 0, // first shape in the atlas
  cells: 1, // how many variants follow it
  life: [0.4, 0.8],
  size: [0.02, 0.02], // half-width in metres, at birth and at the end
  vary: 0.3, // how much sizes differ
  grow: 2, // how early it reaches its final size
  grav: 0,
  drag: 0,
  spin: 0, // radians a second, either way
  stretch: 0, // smeared along its own motion by this many seconds
  hot: [1, 1, 1], // colour at birth
  cool: null, // colour at the end (same as hot if left out)
  alpha: 1,
  add: 1, // 1: light, added to the picture. 0: paint, lit by the room it is in
  fade: [0, 0.4], // fractions of its life: fully there by, starts to go at
  sway: 0, // metres it wanders from side to side
  land: false, // meets the floor
  hop: 0, // and keeps this much of its speed when it does
  jit: 0, // starts up to this far from the point it is given
  haze: false, // dust: made darker in bright rooms and paler in dark ones, or it would not be seen
  ...o,
});

const VERT = /* glsl */ `
attribute vec2 corner;
attribute vec4 iA, iB, iC, iD, iE, iF, iG, iH;
varying vec2 vUv;
varying vec4 vCol, vWay;
varying vec2 vLow;
${COMMON}
${TRAVEL}
void main() {
  float t = uTime - iA.w, life = iB.w, k = t / life;
#ifdef BRIGHT
  bool mine = iE.w > 0.5;
#else
  bool mine = iE.w <= 0.5;
#endif
  if ( !mine || t < 0.0 || k >= 1.0 ) { gl_Position = GONE; return; }
  float seed = iH.w, size, alpha = iD.w, turn = iF.y, heat = 0.0, rest = 0.0;
  vec3 p, v = vec3( 0.0 );
  bool mote = iG.w < 0.0;
  if ( mote ) { // dust that hangs in the air for good and turns over in the light now and then
    float s = uTime * iB.x;
    p = iA.xyz + vec3( sin( s + seed * 50.0 ) + 0.4 * sin( s * 2.7 + seed * 9.0 ), 0.8 * sin( s * 0.7 + seed * 31.0 ),
      cos( s * 0.9 + seed * 77.0 ) ) * iB.y;
    size = iC.x;
    float flip = 0.5 + 0.5 * sin( uTime * ( 0.7 + seed * 1.6 ) + seed * 90.0 );
    alpha *= ( 0.25 + 0.75 * flip * flip * flip ) * smoothstep( 0.0, 1.5, t );
  } else {
    p = travel( iA.xyz, iB.xyz, iC.z, iC.w, t, iG.x, iG.y, iG.w, v, rest );
    float w = iG.z * smoothstep( 0.0, 0.7, t ) * ( 1.0 - rest );
    p += w * vec3( sin( t * ( 2.1 + seed * 1.7 ) + seed * 40.0 ), 0.3 * sin( t * ( 4.2 + seed ) + seed * 17.0 ),
      cos( t * ( 1.7 + seed * 2.1 ) + seed * 73.0 ) );
    size = mix( iC.x, iC.y, 1.0 - pow( 1.0 - k, iH.z ) );
    alpha *= smoothstep( 0.0, max( iH.x, 0.001 ), k ) * ( 1.0 - smoothstep( iH.y, 1.0, k ) );
    turn += iF.z * min( t, iG.y );
    heat = pow( k, 0.6 );
  }
  vec4 mv = viewMatrix * vec4( p, 1.0 );
  float d = -mv.z;
  if ( d < 0.05 ) { gl_Position = GONE; return; }
  // never let one quad fill the view, and never let one vanish between two pixels
  size = min( size, d * 0.55 );
  alpha *= smoothstep( 0.05 + size * 0.3, 0.16 + size * 1.7, d );
  if ( mote ) alpha *= smoothstep( 10.0, 6.5, d );
  float least = d * uPx * 0.8, thin = min( 1.0, size / least );
  size = max( size, least );
  alpha *= iF.w > 0.0 ? max( thin, 0.6 ) : thin * thin; // streaks stay bright however far away they are
  vec2 ax = vec2( cos( turn ), sin( turn ) );
  float len = size;
  if ( iF.w > 0.0 ) {
    vec2 w = ( mat3( viewMatrix ) * v ).xy;
    float s = length( w );
    if ( s > 0.001 ) ax = w / s;
    len += s * iF.w;
  }
  vec2 off = ax * ( corner.x * len - ( len - size ) ) + vec2( -ax.y, ax.x ) * corner.y * size;
  mv.xy += off;
  float cell = iF.x;
  vUv = ( vec2( mod( cell, ${COLS}.0 ), floor( cell / ${COLS}.0 ) ) + 0.5 + corner * 0.496 ) / vec2( ${COLS}.0, ${ROWS}.0 );
  vCol = vec4( mix( iD.rgb, iE.rgb, heat ), alpha );
  vWay = vec4( ax, iE.w, fogAt( d ) );
  // clouds sink softly into the floor; things that land on it keep a clean edge
  vLow = vec2( p.y + dot( viewMatrix[1].xy, off ) - iG.x, iG.y < 1e5 ? 0.01 + size * 0.08 : 0.04 + size * 0.3 );
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec4 uFog;
varying vec2 vUv;
varying vec4 vCol, vWay;
varying vec2 vLow;
void main() {
  vec4 s = texture2D( uAtlas, vUv );
  float a = s.r * vCol.a;
#ifdef BRIGHT
  vec3 c = vCol.rgb * ( 1.0 + s.g * 2.5 ) * ( 1.0 - vWay.w );
#else
  a *= smoothstep( 0.0, 1.0, vLow.x / vLow.y );
  vec2 n = s.ba * 2.0 - 1.0;
  float up = n.x * vWay.y + n.y * vWay.x;
  vec3 c = mix( vCol.rgb * ( 0.22 + 1.05 * smoothstep( -0.55, 0.75, up ) + s.g * 0.7 ), uFog.rgb, vWay.w );
#endif
  if ( a < 0.002 ) discard;
  gl_FragColor = vec4( c * a, a * ( 1.0 - vWay.z ) );
}`;

export class Particles {
  /** shared: uniforms every effect uses. rows: how many can be alive. motes: extra rows for dust that never dies. */
  constructor(shared, rows, motes) {
    this.pool = new Pool(rows + motes, ['iA', 'iB', 'iC', 'iD', 'iE', 'iF', 'iG', 'iH'], motes);
    this.motes = motes;
    const g = this.pool.geometry(quadBase());
    const make = (bright) => {
      const m = new THREE.ShaderMaterial({
        name: bright ? 'fx-light' : 'fx-paint',
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: shared,
        defines: bright ? { BRIGHT: 1 } : {},
        ...PAINT,
      });
      const o = new THREE.Mesh(g, m);
      o.frustumCulled = false;
      o.renderOrder = bright ? 22 : 18;
      return o;
    };
    this.paint = make(false);
    this.light = make(true);
    this.lastPaint = this.lastLight = -1;
    this.now = 0;
    this.k = 1; // how generous to be with counts
    this.air = 1; // see haze
    this.begin(null, NO_FLOOR);
  }

  /** What the next particles have in common: the light they stand in, the floor under them, their scale and any tint. */
  begin(lit, floor, scale = 1) {
    this.lr = lit ? lit.r : 1;
    this.lg = lit ? lit.g : 1;
    this.lb = lit ? lit.b : 1;
    this.floor = floor ?? NO_FLOOR;
    this.scale = scale;
    this.slow = 1;
    this.delay = 0;
    this.tr = this.tg = this.tb = 1;
    this.fr = this.fg = this.fb = 0;
    return this;
  }
  /** Whatever throws the next ones lights them too, at first. c: colour of that light. k: how bright; 0 stops it. */
  glowing(c, k) {
    this.fr = k ? c[0] * k : 0;
    this.fg = k ? c[1] * k : 0;
    this.fb = k ? c[2] * k : 0;
    return this;
  }
  tint(c) {
    if (c) [this.tr, this.tg, this.tb] = c;
    else this.tr = this.tg = this.tb = 1;
    return this;
  }

  /** One particle at a point with a velocity. delay: seconds until it appears. */
  put(s, x, y, z, vx, vy, vz, delay = 0) {
    const now = this.now;
    const pool = this.pool;
    const rnd = Math.random;
    const life = (s.life[0] + (s.life[1] - s.life[0]) * rnd()) * this.slow;
    const born = now + this.delay + delay;
    const o = pool.take(now, born + life);
    const d = pool.data;
    const size = this.scale * (1 + (rnd() * 2 - 1) * s.vary);
    if (s.jit) {
      const j = s.jit * this.scale;
      x += (rnd() * 2 - 1) * j;
      y += (rnd() * 2 - 1) * j;
      z += (rnd() * 2 - 1) * j;
    }
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = born;
    d[o + 4] = vx;
    d[o + 5] = vy;
    d[o + 6] = vz;
    d[o + 7] = life;
    d[o + 8] = s.size[0] * size;
    d[o + 9] = s.size[1] * size;
    d[o + 10] = s.grav;
    d[o + 11] = s.drag;
    const paint = s.add <= 0.5;
    const q = s.haze ? this.air : 1;
    const r = this.tr * (paint ? this.lr * q : 1);
    const g = this.tg * (paint ? this.lg * q : 1);
    const b = this.tb * (paint ? this.lb * q : 1);
    const cool = s.cool || s.hot;
    const lit = paint ? q : 0;
    d[o + 12] = s.hot[0] * (r + this.tr * this.fr * lit);
    d[o + 13] = s.hot[1] * (g + this.tg * this.fg * lit);
    d[o + 14] = s.hot[2] * (b + this.tb * this.fb * lit);
    d[o + 15] = s.alpha;
    d[o + 16] = cool[0] * r;
    d[o + 17] = cool[1] * g;
    d[o + 18] = cool[2] * b;
    d[o + 19] = s.add;
    d[o + 20] = s.cell + (s.cells > 1 ? Math.floor(rnd() * s.cells) : 0);
    d[o + 21] = rnd() * 6.283;
    d[o + 22] = s.spin * (rnd() * 2 - 1);
    d[o + 23] = s.stretch;
    d[o + 24] = this.floor + s.size[0] * size * 0.5;
    d[o + 25] = s.land && this.floor > NO_FLOOR ? landing(y - d[o + 24], vy, s.grav, s.drag) : 1e6;
    d[o + 26] = s.sway;
    d[o + 27] = s.hop;
    d[o + 28] = s.fade[0];
    d[o + 29] = s.fade[1];
    d[o + 30] = s.grow;
    d[o + 31] = rnd();
    if (paint) this.lastPaint = Math.max(this.lastPaint, born + life);
    else this.lastLight = Math.max(this.lastLight, born + life);
  }

  /** Round a wished-for count to a whole number, thinned out on slow machines. */
  count(n) {
    n *= this.k;
    return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
  }

  /** n particles thrown from a point. wide: 0 a straight line, 1 half of everywhere, 3 or more every way. v0..v1: speeds. */
  spray(s, n, x, y, z, dx, dy, dz, wide, v0, v1, delay = 0) {
    for (let i = this.count(n); i > 0; i--) {
      const a = Math.random() * 6.2832;
      const c = Math.random() * 2 - 1;
      const q = Math.sqrt(1 - c * c) * wide;
      let X = dx + Math.cos(a) * q;
      let Y = dy + c * wide;
      let Z = dz + Math.sin(a) * q;
      const l = (v0 + (v1 - v0) * Math.random()) / (Math.hypot(X, Y, Z) || 1);
      X *= l;
      Y *= l;
      Z *= l;
      this.put(s, x, y, z, X, Y, Z, delay);
    }
  }

  /** n particles leaving a circle, straight outward in the plane of `n`. start: radius they begin at. lift: speed along the normal. */
  rim(s, n, x, y, z, nx, ny, nz, start, v0, v1, lift = 0, delay = 0) {
    const m = this.count(n);
    // any two directions at right angles to the normal
    const k = Math.abs(ny) < 0.9 ? 1 / Math.hypot(nx, nz) : 1 / Math.hypot(ny, nz);
    const ux = Math.abs(ny) < 0.9 ? nz * k : 0;
    const uy = Math.abs(ny) < 0.9 ? 0 : -nz * k;
    const uz = Math.abs(ny) < 0.9 ? -nx * k : ny * k;
    const wx = ny * uz - nz * uy;
    const wy = nz * ux - nx * uz;
    const wz = nx * uy - ny * ux;
    const a0 = Math.random() * 6.283;
    for (let i = 0; i < m; i++) {
      const a = a0 + ((i + Math.random() * 0.7) / m) * 6.2832;
      const c = Math.cos(a);
      const q = Math.sin(a);
      const X = ux * c + wx * q;
      const Y = uy * c + wy * q;
      const Z = uz * c + wz * q;
      const v = v0 + (v1 - v0) * Math.random();
      const up = lift * (0.6 + Math.random() * 0.8);
      this.put(s, x + X * start, y + Y * start, z + Z * start, X * v + nx * up, Y * v + ny * up, Z * v + nz * up, delay);
    }
  }

  /** (Re)place one of the motes that live in the first rows. */
  mote(i, x, y, z, size, r, g, b, alpha) {
    const o = i * this.pool.stride;
    const d = this.pool.data;
    d.fill(0, o, o + this.pool.stride);
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = this.now;
    d[o + 4] = 0.16 + Math.random() * 0.2;
    d[o + 5] = 0.2 + Math.random() * 0.4;
    d[o + 7] = 1e7;
    d[o + 8] = size;
    d[o + 12] = d[o + 16] = r;
    d[o + 13] = d[o + 17] = g;
    d[o + 14] = d[o + 18] = b;
    d[o + 15] = alpha;
    d[o + 19] = 1;
    d[o + 24] = NO_FLOOR;
    d[o + 25] = 1e6;
    d[o + 27] = -1;
    d[o + 30] = 1;
    d[o + 31] = Math.random();
    this.pool.touch(i);
  }

  /** Once a frame. dust: are there motes to draw? */
  update(now, dust, warm) {
    this.now = now;
    this.pool.flush();
    this.paint.visible = warm || now < this.lastPaint;
    this.light.visible = warm || dust || now < this.lastLight;
  }
  clear() {
    this.pool.clear();
    this.lastPaint = this.lastLight = -1;
  }
  rewind(sec) {
    this.pool.rewind(sec);
    this.lastPaint -= sec;
    this.lastLight -= sec;
  }
}

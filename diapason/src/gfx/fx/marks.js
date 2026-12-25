// Marks left on surfaces: dents, chips, splits, cracks, felt, and the figure a loud note burns into the paint.
import * as THREE from 'three';
import { Pool, quadBase } from './pool.js';
import { COMMON, PAINT } from './glsl.js';
import { CELL, COLS, ROWS } from './atlas.js';

const VERT = /* glsl */ `
attribute vec2 corner;
attribute vec4 iA, iB, iC, iD, iE;
varying vec2 vUv;
flat varying vec4 vPale, vGlow;
${COMMON}
void main() {
  float t = uTime - iA.w, life = iB.w, k = t / life;
  if ( t < 0.0 || k >= 1.0 ) { gl_Position = GONE; return; }
  vec3 n = iB.xyz;
  vec3 u = abs( n.y ) < 0.9 ? normalize( cross( vec3( 0.0, 1.0, 0.0 ), n ) ) : vec3( 1.0, 0.0, 0.0 );
  vec3 v = cross( n, u );
  float c = cos( iC.z ), s = sin( iC.z );
  vec2 q = mat2( c, s, -s, c ) * corner * iC.x * ( 0.7 + 0.3 * min( 1.0, t * 16.0 ) );
  float d = distance( cameraPosition, iA.xyz );
  vec4 mv = viewMatrix * vec4( iA.xyz + u * q.x + v * q.y + n * ( 0.003 + d * 0.0007 ), 1.0 );
  float cell = iC.y;
  vUv = ( vec2( mod( cell, ${COLS}.0 ), floor( cell / ${COLS}.0 ) ) + 0.5 + corner * 0.496 ) / vec2( ${COLS}.0, ${ROWS}.0 );
  float fog = 1.0 - fogAt( d );
  vPale = vec4( iD.rgb, iD.w * ( 1.0 - smoothstep( 0.72, 1.0, k ) ) * fog );
  vGlow = vec4( iE.rgb * exp( -t * iC.w ) * fog, iE.w );
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv;
flat varying vec4 vPale, vGlow;
void main() {
  vec4 s = texture2D( uAtlas, vUv );
  float a = s.r * vPale.a;
  vec3 c = vPale.rgb * mix( vGlow.a, 1.0, s.g ) * a + vGlow.rgb * s.r * s.r;
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( c, a );
}`;

/** size: half-width in metres. pale: colour of the light parts before the room's light. dark: how much darker the dark parts are. */
export const MARKS = {
  dent: { cell: CELL.dent, size: 0.085, pale: [0.5, 0.47, 0.42], dark: 0.05, alpha: 1 },
  chip: { cell: CELL.pit, size: 0.12, pale: [0.42, 0.36, 0.28], dark: 0.1, alpha: 1 },
  split: { cell: CELL.split, size: 0.12, pale: [0.72, 0.5, 0.27], dark: 0.05, alpha: 1, upright: true },
  crack: { cell: CELL.crack, size: 0.19, pale: [0.95, 1.0, 0.98], dark: 0.5, alpha: 0.85 },
  craze: { cell: CELL.crack, size: 0.17, pale: [0.2, 0.18, 0.16], dark: 0.3, alpha: 0.95 },
  scuff: { cell: CELL.scuff, size: 0.11, pale: [0.09, 0.085, 0.08], dark: 0.2, alpha: 0.8 },
  felt: { cell: CELL.nap, size: 0.11, pale: [0.14, 0.13, 0.31], dark: 0.3, alpha: 1 },
  figure: { cell: CELL.figure, size: 0.3, pale: [0.09, 0.07, 0.05], dark: 0.4, alpha: 0.7 },
  burn: { cell: CELL.burn, size: 0.3, pale: [0.1, 0.085, 0.07], dark: 0.2, alpha: 0.75 },
};

export class Marks {
  constructor(shared, rows) {
    this.pool = new Pool(rows, ['iA', 'iB', 'iC', 'iD', 'iE']);
    const m = new THREE.ShaderMaterial({
      name: 'fx-marks',
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: shared,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -10,
      ...PAINT,
    });
    this.mesh = new THREE.Mesh(this.pool.geometry(quadBase()), m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.now = 0;
  }
  /** kind: a name from MARKS. lit: light on the surface. glow: colour it is still ringing with, cool: how fast that goes. */
  put(kind, x, y, z, nx, ny, nz, lit, scale = 1, glow = null, cool = 5, life = 16, delay = 0) {
    const s = MARKS[kind] || MARKS.dent;
    const born = this.now + delay;
    life *= 0.8 + Math.random() * 0.4;
    const o = this.pool.take(this.now, born + life);
    const d = this.pool.data;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = born;
    d[o + 4] = nx;
    d[o + 5] = ny;
    d[o + 6] = nz;
    d[o + 7] = life;
    d[o + 8] = s.size * scale * (0.8 + Math.random() * 0.45);
    d[o + 9] = s.cell;
    d[o + 10] = s.upright ? (Math.random() - 0.5) * 0.3 : Math.random() * 6.28;
    d[o + 11] = cool;
    d[o + 12] = s.pale[0] * lit.r;
    d[o + 13] = s.pale[1] * lit.g;
    d[o + 14] = s.pale[2] * lit.b;
    d[o + 15] = s.alpha;
    d[o + 16] = glow ? glow[0] : 0;
    d[o + 17] = glow ? glow[1] : 0;
    d[o + 18] = glow ? glow[2] : 0;
    d[o + 19] = s.dark;
  }
  update(now, warm) {
    this.now = now;
    this.mesh.visible = warm || now < this.pool.last;
    this.pool.flush();
  }
}

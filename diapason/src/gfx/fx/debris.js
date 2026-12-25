// Things knocked loose: real shapes that fly, bounce and come to rest, worked out entirely in the vertex shader.
import * as THREE from 'three';
import { Pool } from './pool.js';
import { COMMON, TRAVEL, landing } from './glsl.js';
import { DEBRIS, DEBRIS_ID, SOLID_FRAG, mergeShapes } from './solids.js';

const VERT = /* glsl */ `
attribute vec4 color, aMat;
attribute float aShape;
attribute vec4 iA, iB, iC, iD, iE, iF, iG;
varying vec3 vN, vV, vTint;
varying vec4 vMat;
varying vec2 vUv;
flat varying vec4 vHi, vLo;
${COMMON}
${TRAVEL}
mat3 about( vec3 a, float r ) {
  float c = cos( r ), s = sin( r ), k = 1.0 - c;
  return mat3( c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
    a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
    a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k );
}
void main() {
  float t = uTime - iA.w, life = iB.w, k = t / life;
  if ( abs( aShape - iD.z ) > 0.5 || t < 0.0 || k >= 1.0 ) { gl_Position = GONE; return; }
  float th = iD.y, sway = iG.w, seed = iC.y;
  vec3 v;
  float rest;
  vec3 p = travel( iA.xyz, iB.xyz, iE.w, iF.w, t, iD.x, th, iC.w, v, rest );
  vec3 axis = vec3( cos( iC.x ), 0.0, sin( iC.x ) );
  vec3 q = position;
  float turn;
  if ( sway > 0.0 ) {
    // falls like a leaf: slides one way tipped up, stops, slides back
    float w = 3.1 + 1.3 * fract( seed * 7.3 ), a = t * w + seed, air = smoothstep( 0.0, 0.5, t ) * ( 1.0 - smoothstep( th - 0.12, th, t ) );
    vec3 along = vec3( -axis.z, 0.0, axis.x );
    p += along * sin( a ) * sway * air;
    p.y += ( 1.0 - cos( 2.0 * a ) ) * sway * 0.16 * air;
    turn = air * ( 0.95 * cos( a ) + iC.z * max( 0.0, 0.7 - t ) );
    q.y += air * q.z * q.z * 0.9 * sin( a * 1.3 + 0.7 ) + ( 1.0 - air ) * 0.12 * q.z * q.z;
  } else {
    // tumbles, then settles flat: the last turn is trimmed to a whole number of halves
    float spun = iC.z * min( t, th + 0.35 );
    float flat_ = floor( iC.z * ( th + 0.35 ) / PI + 0.5 ) * PI;
    turn = mix( spun, flat_, smoothstep( th, th + 0.35, t ) );
  }
  float cy = cos( seed ), sy = sin( seed );
  mat3 R = about( axis, turn ) * mat3( cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy );
  float d = distance( cameraPosition, p );
  float size = iD.w * smoothstep( 0.0, 0.03, t ) * ( 1.0 - smoothstep( 0.88, 1.0, k ) ) * smoothstep( 0.12, 0.5, d );
  p += R * ( q * size );
  vN = R * normal;
  vV = cameraPosition - p;
  vTint = color.rgb * color.rgb * iG.rgb;
  vMat = vec4( aMat.xyz, sway > 0.0 && iC.w < -0.5 ? -1.0 : 0.0 );
  vUv = uv;
  vHi = vec4( iE.rgb, fract( seed * 3.7 ) );
  vLo = vec4( iF.rgb, fogAt( d ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
}`;

const kind = (o) => ({
  shapes: ['chunk'],
  tint: [1, 1, 1],
  size: [0.02, 0.04],
  grav: 9.5,
  drag: 0.5,
  hop: 0.36,
  spin: 14,
  sway: 0,
  life: [2.5, 4.5],
  ...o,
});
/** What a material sheds. size is the whole piece in metres. sway makes it flutter. */
export const SHED = {
  metal: kind({ shapes: ['curl', 'flake', 'screw'], tint: [0.7, 0.68, 0.64], size: [0.03, 0.06], hop: 0.42 }),
  brass: kind({ shapes: ['curl', 'cog', 'curl', 'screw'], tint: [1, 0.86, 0.55], size: [0.03, 0.06], hop: 0.45 }),
  enamel: kind({ shapes: ['flake'], tint: [0.8, 0.76, 0.66], size: [0.025, 0.06] }),
  stone: kind({ shapes: ['chunk', 'chunk2', 'flake'], tint: [0.5, 0.45, 0.38], size: [0.02, 0.06], hop: 0.3 }),
  tile: kind({ shapes: ['flake', 'flake', 'chunk2'], tint: [0.85, 0.84, 0.8], size: [0.025, 0.065], hop: 0.32 }),
  wood: kind({ shapes: ['splinter'], tint: [0.56, 0.35, 0.17], size: [0.04, 0.1], hop: 0.25, spin: 18 }),
  glass: kind({ shapes: ['shard'], tint: [0.62, 0.8, 0.76], size: [0.03, 0.1], hop: 0.34, spin: 20 }),
  rubber: kind({ shapes: ['chunk'], tint: [0.05, 0.05, 0.05], size: [0.014, 0.03], hop: 0.5 }),
  foam: kind({ shapes: ['chunk', 'chunk2'], tint: [0.16, 0.16, 0.17], size: [0.02, 0.045], grav: 5, drag: 3, hop: 0.2 }),
  felt: kind({ shapes: ['tuft'], tint: [0.09, 0.085, 0.2], size: [0.04, 0.09], grav: 3, drag: 3.2, hop: 0.05, spin: 5, sway: 0.09 }),
  stuffing: kind({ shapes: ['tuft'], tint: [0.62, 0.58, 0.5], size: [0.04, 0.1], grav: 2.6, drag: 3.4, hop: 0.05, spin: 5, sway: 0.1 }),
  cork: kind({ shapes: ['cork', 'chunk'], tint: [0.5, 0.33, 0.19], size: [0.018, 0.035], grav: 7, hop: 0.5 }),
  button: kind({ shapes: ['button'], tint: [1, 0.86, 0.5], size: [0.034, 0.038], hop: 0.52, spin: 26, life: [5, 7] }),
  machine: kind({ shapes: ['cog', 'spring', 'screw', 'flake', 'cog'], tint: [0.85, 0.72, 0.5], size: [0.04, 0.085], hop: 0.44, life: [4, 7] }),
  lacquer: kind({ shapes: ['flake'], tint: [0.45, 0.07, 0.045], size: [0.02, 0.055], hop: 0.4 }),
  wax: kind({ shapes: ['chunk2', 'flake', 'chunk', 'chunk2'], tint: [0.4, 0.025, 0.02], size: [0.05, 0.15], hop: 0.22, life: [4, 7] }),
  key: kind({ shapes: ['key'], tint: [1, 1, 1], size: [0.1, 0.14], hop: 0.35, life: [5, 8] }),
  paper: kind({ shapes: ['paper'], size: [0.24, 0.27], grav: 3.6, drag: 2.6, hop: -1, spin: 9, sway: 0.24, life: [7, 11] }),
  chad: kind({ shapes: ['chad'], size: [0.022, 0.034], grav: 4.6, drag: 3.6, hop: 0, spin: 14, sway: 0.1, life: [3.5, 6] }),
};

export class Debris {
  constructor(shared, rows) {
    this.pool = new Pool(rows, ['iA', 'iB', 'iC', 'iD', 'iE', 'iF', 'iG'], 0, true);
    const m = new THREE.ShaderMaterial({
      name: 'fx-debris',
      vertexShader: VERT,
      fragmentShader: SOLID_FRAG,
      uniforms: shared,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(this.pool.geometry(mergeShapes(DEBRIS)), m);
    this.mesh.frustumCulled = false;
    this.now = 0;
    this.k = 1;
  }
  /** One piece. s: an entry of SHED. hi, lo: light from above and below. tint: replaces the material's own colour. */
  put(s, x, y, z, vx, vy, vz, floor, hi, lo, scale = 1, tint = null, delay = 0) {
    const rnd = Math.random;
    const life = s.life[0] + (s.life[1] - s.life[0]) * rnd();
    const born = this.now + delay;
    const o = this.pool.take(this.now, born + life);
    const d = this.pool.data;
    const size = (s.size[0] + (s.size[1] - s.size[0]) * rnd()) * scale;
    const c = tint || s.tint;
    const shade = 0.75 + rnd() * 0.4;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = born;
    d[o + 4] = vx;
    d[o + 5] = vy;
    d[o + 6] = vz;
    d[o + 7] = life;
    d[o + 8] = rnd() * 6.283;
    d[o + 9] = rnd() * 6.283;
    d[o + 10] = s.spin * (0.4 + rnd() * 0.8) * (rnd() < 0.5 ? -1 : 1);
    d[o + 11] = s.hop;
    d[o + 12] = floor + 0.004;
    d[o + 13] = floor > -1e3 ? landing(y - floor, vy, s.grav, s.drag) : 1e6;
    d[o + 14] = DEBRIS_ID[s.shapes[Math.floor(rnd() * s.shapes.length)]];
    d[o + 15] = size;
    d[o + 16] = hi.r;
    d[o + 17] = hi.g;
    d[o + 18] = hi.b;
    d[o + 19] = s.grav;
    d[o + 20] = lo.r;
    d[o + 21] = lo.g;
    d[o + 22] = lo.b;
    d[o + 23] = s.drag;
    d[o + 24] = c[0] * shade;
    d[o + 25] = c[1] * shade;
    d[o + 26] = c[2] * shade;
    d[o + 27] = s.sway * (0.6 + rnd() * 0.8);
  }
  update(now, warm) {
    this.now = now;
    this.mesh.visible = warm || now < this.pool.last;
    this.mesh.geometry.instanceCount = Math.max(1, this.pool.used(now));
    this.pool.flush();
  }
}

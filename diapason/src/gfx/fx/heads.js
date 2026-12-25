// The solid front end of moving shots: hoops, discs, shells, bars. Written afresh every frame from G.combat.shots.
import * as THREE from 'three';
import { Pool } from './pool.js';
import { COMMON } from './glsl.js';
import { HEADS, HEADS_ID, SOLID_FRAG, mergeShapes } from './solids.js';

const VERT = /* glsl */ `
attribute vec4 color, aMat;
attribute float aShape;
attribute vec4 iA, iB, iC, iD, iE;
varying vec3 vN, vV, vTint;
varying vec4 vMat;
varying vec2 vUv;
flat varying vec4 vHi, vLo;
${COMMON}
vec3 spin( vec4 q, vec3 v ) { return v + 2.0 * cross( q.xyz, cross( q.xyz, v ) + q.w * v ); }
void main() {
  if ( iA.w <= 0.0 || abs( aShape - iD.w ) > 0.5 ) { gl_Position = GONE; return; }
  vec3 q = position, n = normal;
  if ( iD.w == ${HEADS_ID.hoop}.0 ) { // ringing: the hoop bends into an oval and back
    float a = atan( q.y, q.x ), b = iE.w;
    float k = 1.0 + b * cos( 2.0 * a );
    q.xy *= k;
    q.z += b * 0.8 * sin( 2.0 * a );
    n.xy += vec2( -sin( a ), cos( a ) ) * b * 2.0 * sin( 2.0 * a );
  } else if ( iD.w == ${HEADS_ID.bar}.0 ) q *= vec3( 0.22, 0.13, iE.w ); // notes come in lengths
  vec3 p = iA.xyz + spin( iB, q * iA.w );
  vN = spin( iB, normalize( n ) );
  vV = cameraPosition - p;
  vTint = color.rgb * color.rgb * iC.rgb;
  vMat = vec4( aMat.xy, aMat.z * iC.w, 0.0 );
  vUv = uv;
  vHi = vec4( iD.rgb, 0.0 );
  vLo = vec4( iE.rgb, fogAt( length( vV ) ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
}`;

export class Heads {
  constructor(shared, rows) {
    this.pool = new Pool(rows, ['iA', 'iB', 'iC', 'iD', 'iE']);
    this.rows = rows;
    this.n = 0;
    const m = new THREE.ShaderMaterial({
      name: 'fx-heads',
      vertexShader: VERT,
      fragmentShader: SOLID_FRAG,
      uniforms: shared,
      side: THREE.DoubleSide,
    });
    this.geo = this.pool.geometry(mergeShapes(HEADS));
    this.mesh = new THREE.Mesh(this.geo, m);
    this.mesh.frustumCulled = false;
    this.spans = spansOf(this.geo);
    this.first = 99;
    this.end = -1;
  }
  /** One head for this frame. q: quaternion taking -z to the way it is going. more: wobble of a hoop, length of a bar. */
  hold(name, p, q, size, tint, glow, hi, lo, more = 0) {
    if (this.n >= this.rows) return;
    const o = this.n * this.pool.stride;
    const d = this.pool.data;
    d[o] = p.x;
    d[o + 1] = p.y;
    d[o + 2] = p.z;
    d[o + 3] = size;
    d[o + 4] = q.x;
    d[o + 5] = q.y;
    d[o + 6] = q.z;
    d[o + 7] = q.w;
    d[o + 8] = tint[0];
    d[o + 9] = tint[1];
    d[o + 10] = tint[2];
    d[o + 11] = glow;
    d[o + 12] = hi.r;
    d[o + 13] = hi.g;
    d[o + 14] = hi.b;
    d[o + 15] = HEADS_ID[name];
    d[o + 16] = lo.r;
    d[o + 17] = lo.g;
    d[o + 18] = lo.b;
    d[o + 19] = more;
    this.first = Math.min(this.first, HEADS_ID[name]);
    this.end = Math.max(this.end, HEADS_ID[name]);
    this.pool.touch(this.n++);
  }
  update(warm) {
    this.geo.instanceCount = Math.max(1, this.n);
    if (!this.n) this.pool.data[3] = 0;
    this.mesh.visible = warm || this.n > 0;
    // only the kinds that are in the air: all of them together are nearly four thousand triangles for each shot
    const from = this.n ? this.spans[this.first].from : 0;
    this.geo.setDrawRange(from, (this.n ? this.spans[this.end].to : this.geo.index.count) - from);
    this.first = 99;
    this.end = -1;
    this.n = 0;
    this.pool.flush();
  }
}

/** Where each shape's triangles begin and end in a merged geometry. */
function spansOf(geo) {
  const spans = [];
  for (let i = 0; i < geo.index.count; i++) {
    const id = geo.attributes.aShape.getX(geo.index.getX(i));
    (spans[id] ??= { from: i, to: 0 }).to = i + 1;
  }
  return spans;
}

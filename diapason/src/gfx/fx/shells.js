// The front of a pressure wave in the air: a ball you can only see edge-on, with the figure of the note written on it.
import * as THREE from 'three';
import { Pool } from './pool.js';
import { COMMON, PAINT } from './glsl.js';

const VERT = /* glsl */ `
attribute vec4 iA, iB, iC;
varying vec3 vN, vV;
flat varying vec4 vCol, vHow;
${COMMON}
void main() {
  float t = uTime - iA.w, life = iB.w, k = t / life;
  if ( t < 0.0 || k >= 1.0 ) { gl_Position = GONE; return; }
  float r = mix( iC.x, iC.y, 1.0 - pow( 1.0 - k, iC.z ) );
  vec4 mv = viewMatrix * vec4( iA.xyz + position * r, 1.0 );
  vN = position;
  vV = cameraPosition - ( iA.xyz + position * r );
  vHow = vec4( k, iC.w, r, t );
  float d = distance( cameraPosition, iA.xyz );
  vCol = vec4( iB.rgb * ( 1.0 - fogAt( d ) ), smoothstep( r * 1.0, r * 1.5 + 0.3, d ) );
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
varying vec3 vN, vV;
flat varying vec4 vCol, vHow;
void main() {
  float k = vHow.x, dark = vHow.y;
  vec3 n = normalize( vN );
  float f = 1.0 - min( 1.0, abs( dot( n, normalize( vV ) ) ) ); // two units multiply to a hair over one, and pow() of less than nothing is no number
  // it lets go just before the outline, so nobody can count the corners of the ball
  float edge = smoothstep( 0.0, 0.15, 1.0 - f );
  float rim = pow( f, 5.0 ) * edge, veil = pow( f, 1.6 ) * 0.10 * edge;
  float a = atan( n.z, n.x );
  float figure = cos( 6.0 * a ) * n.y * 2.2 * ( 1.0 - n.y * n.y ) + 0.6 * cos( n.y * 9.0 );
  float ln = smoothstep( 0.10, 0.0, abs( figure ) ) * ( 0.10 + f * 0.35 );
  float left = ( 1.0 - k ) * ( 1.0 - k );
  float body = ( rim * 1.5 + veil + ln * ( 1.0 - smoothstep( 0.0, 0.6, k ) ) ) * left * vCol.a;
  // a wave of silence darkens what it passes instead: nearly black at first, and thickest where you look through most of it
  float shade = dark * ( 0.6 + 0.4 * sqrt( 1.0 - f ) ) * ( 1.0 - k * k ) * ( 1.0 - k * 0.6 ) * vCol.a * edge;
  // squeezed air bends light: bright at the very edge, dark just inside it. One of the two shows against any wall.
  float ink = pow( f, 2.2 ) * ( 1.0 - rim ) * 0.55 * left * vCol.a * edge;
  vec3 c = vCol.rgb * mix( body, rim * left * vCol.a * 2.2, dark );
  gl_FragColor = vec4( c, clamp( max( body * 0.7 + ink, shade ), 0.0, 0.96 ) );
}`;

export class Shells {
  constructor(shared, rows) {
    this.pool = new Pool(rows, ['iA', 'iB', 'iC'], 0, true);
    const m = new THREE.ShaderMaterial({
      name: 'fx-shells',
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: shared,
      side: THREE.FrontSide,
      ...PAINT,
    });
    this.mesh = new THREE.Mesh(this.pool.geometry(new THREE.SphereGeometry(1, 40, 24)), m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 26;
    this.now = 0;
  }
  /** dark: 0 a bright skin, 1 a ball of silence that swallows the light behind it. */
  put(x, y, z, r0, r1, life, c, dark = 0, ease = 2.4, delay = 0) {
    const born = this.now + delay;
    const o = this.pool.take(this.now, born + life);
    const d = this.pool.data;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = born;
    d[o + 4] = c[0];
    d[o + 5] = c[1];
    d[o + 6] = c[2];
    d[o + 7] = life;
    d[o + 8] = r0;
    d[o + 9] = r1;
    d[o + 10] = ease;
    d[o + 11] = dark;
  }
  update(now, warm) {
    this.now = now;
    this.mesh.visible = warm || now < this.pool.last;
    this.mesh.geometry.instanceCount = Math.max(1, this.pool.used(now));
    this.pool.flush();
  }
}

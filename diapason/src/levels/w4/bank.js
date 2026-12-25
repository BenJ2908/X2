// The last wave of all, to be seen from a long way off. It has come the length of the hull, and it pushes a bank of frost and old
// paint in front of it with the sun behind. And over the lock, a light to run to. One thing to draw each, and only in the last beat.
import * as THREE from 'three';
import { LOCK } from './map.js';

const HIGH = 62; // metres, crest over foot
const WIDE = 1100; // metres to either side
const LIMIT = 380; // further off than this it is drawn at this distance, and as big as it looks (the camera sees 420 m)
const ROWS = 9;

const BANK_VERT = /* glsl */ `
uniform float uZ, uTime; varying vec3 vP; varying float vSide;
float hull( vec2 p ) {
  vec2 k = p / vec2( 62.0, 74.0 ); k *= k; k *= k;
  float d = max( 0.0, pow( k.x + k.y, .25 ) - 1.0 ) * 65.0;
  return max( - 24.0, - dot( p, p ) / 3400.0 - d * d / 160.0 );
}
void main() {
  float s = position.x, t = ( position.y * ${ROWS}.0 - 1.0 ) / ${ROWS - 1}.0;
  float x = sign( s ) * pow( abs( s ), 1.7 ) * ${WIDE}.0;
  vSide = 1.0 - smoothstep( .7, 1.0, abs( s ) );
  float high = ${HIGH}.0 * ( .62 + .22 * sin( x * .021 + 1.3 ) + .16 * sin( x * .057 + uTime * .2 ) ) * ( .3 + .7 * vSide );
  float z = uZ + 3.2 * sin( x * .045 ) + 1.4 * sin( x * .13 + 1.0 ) - x * x * .0002 + max( 0.0, t ) * t * high * .25;
  // it is a long way off for most of a minute, and nobody is looking for it
  high *= 1.0 + .8 * smoothstep( 200.0, 1300.0, cameraPosition.z - z );
  vec3 w = vec3( x, hull( vec2( x, z ) ) + t * high, z );
  if ( t < 0.0 ) w.y = - 95.0; // a skirt, for whoever sees over the edge of the hull
  vec3 d = w - cameraPosition;
  float l = length( d );
  if ( l > ${LIMIT}.0 ) w = cameraPosition + d * ( ${LIMIT}.0 / l );
  vP = vec3( x, max( 0.0, t ) * high, max( 0.0, t ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
}`;
const BANK_FRAG = /* glsl */ `
uniform float uTime, uShow; varying vec3 vP; varying float vSide;
float h1( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float n2( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  f *= f * ( 3.0 - 2.0 * f );
  return mix( mix( h1( i ), h1( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h1( i + vec2( 0.0, 1.0 ) ), h1( i + 1.0 ), f.x ), f.y );
}
void main() {
  vec2 q = vP.xy / 17.0;
  float n = n2( q - vec2( 0.0, uTime * .5 ) ) * .55 + n2( q * 2.3 + vec2( 3.7, - uTime ) ) * .3 + n2( q * 5.1 + vec2( 9.1, - uTime * 1.9 ) ) * .15;
  float in_ = 1.0 - vP.z + ( n - .6 ) * .75; // how far inside the crest
  float body = smoothstep( .0, .2, in_ );
  float rim = body * ( 1.0 - smoothstep( .08, .42, in_ ) );
  // dust in its own shadow, the sun coming over the top of it, and the light that gets out from under the plates at its foot
  vec3 c = mix( vec3( .17, .125, .15 ), vec3( .05, .045, .065 ), smoothstep( .1, .8, 1.0 - vP.z ) ) * ( .55 + .9 * n );
  c += vec3( 2.6, 1.4, .55 ) * rim * rim * ( .35 + 1.1 * n );
  c += vec3( 1.9, .72, .18 ) * exp( - vP.y * .2 ) * ( .35 + .65 * n2( vec2( vP.x * .35, uTime * 3.0 ) ) );
  // plates in it, turning over
  vec2 g = vec2( vP.x * .3, vP.y * .3 - uTime * 1.6 ), f = fract( g ) - .5;
  float r = h1( floor( g ) ), a = r * 40.0 + uTime * ( 1.0 + 3.0 * fract( r * 57.0 ) ), turn = sin( a * 2.7 );
  f = vec2( f.x * cos( a ) - f.y * sin( a ), f.x * sin( a ) + f.y * cos( a ) );
  float slate = step( .97, r ) * step( abs( f.x ), .3 ) * step( abs( f.y ), .2 * abs( turn ) + .015 );
  c = mix( c, turn > 0.0 ? vec3( 2.4, 1.6, .8 ) : vec3( .03, .03, .04 ), slate );
  gl_FragColor = vec4( c, body * smoothstep( 0.0, .5, vSide ) * uShow );
}`;

export class Bank {
  constructor(L) {
    const g = new THREE.PlaneGeometry(2, 1, 110, ROWS).translate(0, 0.5, 0);
    this.G = L.G;
    this.u = { uZ: { value: -9999 }, uTime: { value: 0 }, uShow: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      name: 'bank',
      uniforms: this.u,
      vertexShader: BANK_VERT,
      fragmentShader: BANK_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.root = hidden(g, m);
    L.add(this);
  }
  /** z: where the front of it is, however far off; null puts it away. */
  at(z) {
    const on = z !== null;
    this.root.visible = on;
    if (!on) return this.quiet();
    this.u.uZ.value = z;
    // you hear it before you believe it
    const off = Math.max(0, this.G.player.pos.z - z);
    const vol = 0.9 * Math.exp(-off / 420);
    this.roar = this.G.audio?.loop?.('w4:bank', 'gap_wind', null, { vol, rate: 0.55 + 0.35 * vol });
  }
  quiet() {
    this.roar?.stop?.(0.8);
    this.roar = null;
    this.u.uShow.value = 0;
  }
  update(dt) {
    if (!this.root.visible) return;
    this.u.uTime.value += dt;
    this.u.uShow.value = Math.min(1, this.u.uShow.value + dt / 1.5);
  }
  dispose() {
    this.quiet();
    drop(this.root);
  }
}

const TOP = LOCK.F + 4;
const LAMP_VERT = /* glsl */ `
varying vec2 vP;
void main() {
  vec3 foot = vec3( 0.0, ${TOP.toFixed(2)}, ${(LOCK.z + 1.2).toFixed(2)} ), to = cameraPosition - foot;
  vec2 side = normalize( vec2( to.z, - to.x ) + 1e-4 );
  float y = position.y, wide = mix( .8, 4.6, y );
  vP = vec2( position.x, y );
  gl_Position = projectionMatrix * viewMatrix * vec4( foot + vec3( side.x * position.x * wide, y * 70.0, side.y * position.x * wide ), 1.0 );
}`;
const LAMP_FRAG = /* glsl */ `
uniform float uTime, uShow; varying vec2 vP;
void main() {
  float across = exp( - vP.x * vP.x * 5.0 ) * smoothstep( 1.0, .7, abs( vP.x ) );
  float turn = .5 + .5 * pow( .5 + .5 * sin( uTime * 4.4 ), 3.0 );
  float a = across * ( pow( 1.0 - vP.y, 1.4 ) + 3.0 * exp( - vP.y * 60.0 ) ) * turn * uShow;
  gl_FragColor = vec4( vec3( .22, 1.0, .68 ) * a * 1.5, 1.0 );
}`;
/** The lamp over the door of the lock, straight up. From anywhere on the hull there is no doubt which way home is. */
export class DoorLamp {
  constructor(L) {
    const g = new THREE.PlaneGeometry(2, 1, 6, 24).translate(0, 0.5, 0);
    this.u = { uTime: { value: 0 }, uShow: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      name: 'doorlamp',
      uniforms: this.u,
      vertexShader: LAMP_VERT,
      fragmentShader: LAMP_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.root = hidden(g, m);
    this.on = false;
    L.add(this);
  }
  show(on = true) {
    this.on = on;
    if (on) this.root.visible = true;
  }
  update(dt) {
    if (!this.root.visible) return;
    const s = this.u.uShow;
    this.u.uTime.value += dt;
    s.value = Math.min(1, Math.max(0, s.value + (this.on ? dt : -dt)));
    if (!s.value && !this.on) this.root.visible = false;
  }
  dispose() {
    drop(this.root);
  }
}

function hidden(g, m) {
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}
function drop(mesh) {
  mesh.geometry.dispose();
  mesh.material.dispose();
}

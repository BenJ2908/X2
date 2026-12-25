// The light that warns you: the glint on a gun about to fire, sighting lines, rings on the floor where something will
// land, walls of sound rolling outward, the edge of a silence, the lamps guards carry.
//
// Everything here lasts one frame. Whoever wants a warning seen asks for it again every frame, so nothing can be left
// behind by accident. Each sort is one instanced mesh: a whole battle's worth of warnings is seven draw calls at most.
import * as THREE from 'three';

export const TEAL = [0.16, 1.0, 0.82];
export const EMBER = [1.0, 0.3, 0.08];
export const BRASS = [1.0, 0.72, 0.3];
export const COLD = [0.5, 0.72, 1.0];

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _n = new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);

const HEAD = /* glsl */ `
attribute vec4 aC; attribute vec4 aK; varying vec4 vC; varying vec4 vK;
`;

/** A small star that sits just in front of a muzzle. aK: size, turn */
const GLINT = {
  vertexShader: `${HEAD} varying vec2 vP;
  void main(){ vC = aC; vK = aK; vP = position.xy;
    vec4 c = modelViewMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
    c.xyz *= 1.0 - min( .3, .22 / max( .4, -c.z ) );
    float a = cos( aK.y ), b = sin( aK.y );
    c.xy += mat2( a, b, -b, a ) * position.xy * aK.x; gl_Position = projectionMatrix * c; }`,
  fragmentShader: `varying vec2 vP; varying vec4 vC;
  void main(){ float r = dot( vP, vP ); float core = exp( -r * 60.0 );
    float ray = exp( -abs( vP.y ) * 44.0 ) * exp( -abs( vP.x ) * 4.0 ) + .5 * exp( -abs( vP.x ) * 50.0 ) * exp( -abs( vP.y ) * 7.0 );
    float k = ( core * 3.0 + exp( -r * 9.0 ) * .28 + ray * .9 ) * smoothstep( 1.0, .5, r );
    gl_FragColor = vec4( ( vC.rgb + core * .7 ) * k * vC.a, 1.0 ); }`,
};
/** Ribbon that always faces the eye. The ends travel in the first two matrix columns. aK: width, least width per metre of distance */
const LINE = {
  vertexShader: `${HEAD} varying vec2 vP; varying float vL;
  void main(){ vC = aC; vK = aK; vP = position.xy;
    vec4 a = modelViewMatrix * vec4( instanceMatrix[0].xyz, 1.0 ), b = modelViewMatrix * vec4( instanceMatrix[1].xyz, 1.0 );
    vL = distance( a, b ) * position.x; const float N = -.08;
    if ( a.z > N && b.z < N ) a = mix( a, b, ( a.z - N ) / ( a.z - b.z ) ); else if ( b.z > N && a.z < N ) b = mix( b, a, ( b.z - N ) / ( b.z - a.z ) );
    vec2 d = b.xy / -b.z - a.xy / -a.z; d = normalize( d + 1e-6 ); vec4 c = mix( a, b, position.x );
    c.xy += vec2( -d.y, d.x ) * position.y * max( aK.x, aK.y * -c.z ); gl_Position = projectionMatrix * c; if ( a.z > N && b.z > N ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }`,
  fragmentShader: `varying vec2 vP; varying vec4 vC; varying float vL; uniform float uTime;
  void main(){ float y = vP.y * vP.y; float k = exp( -y * 22.0 ) + .22 * exp( -y * 4.0 ) * ( 1.0 - y );
    k *= .82 + .18 * sin( vL * 5.0 - uTime * 40.0 );
    gl_FragColor = vec4( ( vC.rgb + exp( -y * 60.0 ) * .35 ) * k * vC.a, 1.0 ); }`,
};
/** Painted on the floor. aK: progress 0..1, style, half size across in metres, half size along */
const FLOOR = {
  vertexShader: `${HEAD} varying vec2 vP;
  void main(){ vC = aC; vK = aK; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: `varying vec2 vP; varying vec4 vC, vK; uniform float uTime;
  float band( float d, float w ){ return smoothstep( w, w * .35, abs( d ) ); }
  void main(){ float k = 0.0, r = length( vP ), t = vK.x, a = atan( vP.y, vP.x ), px = 1.0 / vK.z;
    if ( vK.y < .5 ) { // something lands here: the inner ring meets the outer one when it does
      if ( r > 1.0 ) discard; float hot = smoothstep( .72, 1.0, t );
      k = band( r - 1.0 + .06 * px, .06 * px ) * 1.3 + band( r - t, .045 * px + .01 ) * 1.1;
      k += step( r, t ) * ( .10 + .16 * hot ) + ( .07 + .10 * hot * ( .5 + .5 * sin( uTime * 40.0 ) ) );
      float tick = step( .82, r ) * step( .5 - .06, abs( fract( a * 4.0 / 3.14159 + .5 ) - .5 ) ); k += tick * .9 * step( r, .94 ); }
    else if ( vK.y < 1.5 ) { // the edge of a field
      if ( r > 1.0 ) discard; float dash = smoothstep( .30, .36, abs( fract( a * 14.0 / 6.28318 + uTime * .05 ) - .5 ) );
      k = band( r - .985, .05 * px ) * ( .35 + .65 * dash ) + smoothstep( .72, 1.0, r ) * .10; }
    else { // a lane: chevrons run along it toward -z
      vec2 q = vP * vK.zw; float side = band( abs( vP.x ) - 1.0 + .05 * px, .05 * px ), run = q.y + abs( q.x ) * .7 + uTime * 5.0;
      float chev = smoothstep( .36, .42, abs( fract( run * .55 ) - .5 ) ); float on = step( vP.y, 1.0 ) * step( 1.0 - 2.0 * t, vP.y );
      k = side * 1.1 + chev * .30 * on + .10 * on + .05; k *= smoothstep( -1.0, -.8, vP.y ); }
    gl_FragColor = vec4( vC.rgb * k * vC.a, 1.0 ); }`,
};
/** A wall of sound going outward. aK: style (0 low band, 1 tall curtain), seed */
const WAVE = {
  vertexShader: `${HEAD} varying vec3 vP;
  void main(){ vC = aC; vK = aK; vP = position; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: `varying vec3 vP; varying vec4 vC, vK; uniform float uTime;
  void main(){ float a = atan( vP.z, vP.x ), h = min( vP.y, 1.0 ); float w = .5 + .5 * sin( a * 23.0 + uTime * 9.0 + vK.y ) * sin( a * 9.0 - uTime * 5.0 );
    float k = pow( 1.0 - h, 2.2 ) * ( .45 + .55 * w ) + smoothstep( .09, .0, h ) * 1.6;
    if ( vK.x > .5 ) k = ( pow( 1.0 - h, 1.2 ) * .30 + smoothstep( .5, .0, abs( fract( h * 5.0 - uTime * 1.7 ) - .5 ) ) * .16 * ( 1.0 - h ) ) * ( .7 + .3 * w ) + smoothstep( .05, .0, h ) * 1.3;
    gl_FragColor = vec4( vC.rgb * k * vC.a, 1.0 ); }`,
};
/** The skin of a silence. Dims what is behind it a little and shines at the rim. */
const DOME = {
  vertexShader: `${HEAD} varying vec3 vN, vV, vP;
  void main(){ vC = aC; vK = aK; vP = position; vec4 c = modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
    vN = normalize( mat3( viewMatrix ) * position ); vV = normalize( -c.xyz ); gl_Position = projectionMatrix * c; }`,
  fragmentShader: `varying vec3 vN, vV, vP; varying vec4 vC; uniform float uTime;
  void main(){ float f = 1.0 - min( 1.0, abs( dot( normalize( vN ), normalize( vV ) ) ) ); float rim = pow( f, 4.0 );
    float seam = smoothstep( .035, .0, abs( fract( atan( vP.z, vP.x ) * 8.0 / 6.28318 ) - .5 ) * ( .25 + length( vP.xz ) ) ) * .35;
    float slow = .5 + .5 * sin( vP.y * 16.0 - uTime * 1.3 ); float low = smoothstep( .22, .0, vP.y );
    float a = clamp( .10 + rim * .55 + seam * ( .15 + f * .5 ) + low * .10, 0.0, .8 ) * vC.a;
    vec3 c = mix( vec3( .035, .04, .085 ), vC.rgb, clamp( rim * ( .55 + .45 * slow ) + seam * .4 + low * .22, 0.0, 1.0 ) );
    gl_FragColor = vec4( c, a ); }`,
};
/** Beam of a hand lamp: apex at the origin, running to -z. aK: tangent of the half angle */
const CONE = {
  vertexShader: `${HEAD} varying vec3 vN, vV; varying float vT; varying vec3 vW;
  void main(){ vC = aC; vK = aK; vT = -position.z; vec4 w = instanceMatrix * vec4( position, 1.0 ); vec4 c = modelViewMatrix * w; vW = w.xyz;
    mat3 R = mat3( normalize( instanceMatrix[0].xyz ), normalize( instanceMatrix[1].xyz ), normalize( instanceMatrix[2].xyz ) );
    vec2 d = normalize( position.xy + 1e-5 ); vN = mat3( viewMatrix ) * R * normalize( vec3( d, aK.x ) ); vV = -c.xyz; gl_Position = projectionMatrix * c; }`,
  fragmentShader: `varying vec3 vN, vV, vW; varying float vT; varying vec4 vC; uniform float uTime;
  void main(){ float e = abs( dot( normalize( vN ), normalize( vV ) ) );
    float dust = .75 + .25 * sin( vW.x * 3.1 + uTime * .4 ) * sin( vW.y * 4.3 - uTime * .3 ) * sin( vW.z * 2.7 + uTime * .5 );
    float k = pow( e, 1.7 ) * pow( max( 1.0 - vT, 0.0 ), 1.6 ) * smoothstep( 0.0, .05, vT ) * dust; gl_FragColor = vec4( vC.rgb * k * vC.a, 1.0 ); }`,
};
/** Where that beam lands. Multiplies what is there, so a dark floor stays the colour it is. */
const POOL = {
  vertexShader: `${HEAD} varying vec2 vP;
  void main(){ vC = aC; vP = position.xz; vec4 c = modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); c.xyz *= .995; gl_Position = projectionMatrix * c; }`,
  fragmentShader: `varying vec2 vP; varying vec4 vC;
  void main(){ float r = length( vP ); if ( r > 1.0 ) discard; float k = smoothstep( 1.0, .55, r ) * ( .55 + .45 * exp( -r * r * 5.0 ) ) + .25 * smoothstep( .08, .0, abs( r - .66 ) );
    gl_FragColor = vec4( vC.rgb * k * vC.a, 1.0 ); }`,
};

function openCone(seg = 26, rings = 7) {
  const pos = [];
  const idx = [];
  for (let j = 0; j <= rings; j++) {
    const t = Math.pow(j / rings, 1.6);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pos.push(Math.cos(a) * t, Math.sin(a) * t, -t);
    }
  }
  const w = seg + 1;
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < seg; i++) idx.push(j * w + i, j * w + i + 1, j * w + w + i, j * w + i + 1, j * w + w + i + 1, j * w + w + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
function ribbon() {
  const g = new THREE.PlaneGeometry(1, 2);
  g.translate(0.5, 0, 0);
  return g;
}

/** One instanced mesh, filled afresh every frame. */
class Batch {
  constructor(root, geo, shader, max, time, o = {}) {
    const mat = new THREE.ShaderMaterial({
      ...shader,
      uniforms: { uTime: time },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      ...o,
    });
    const geom = geo.clone();
    this.k = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.c = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geom.setAttribute('aK', this.k);
    geom.setAttribute('aC', this.c);
    this.mesh = new THREE.InstancedMesh(geom, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    this.max = max;
    this.clear();
    root.add(this.mesh);
  }
  clear() {
    this.n = 0;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }
  add(m, k0, k1, k2, k3, c, alpha) {
    if (this.n >= this.max || alpha <= 0.002) return;
    const i = this.n++;
    this.mesh.setMatrixAt(i, m);
    this.k.setXYZW(i, k0, k1, k2, k3);
    this.c.setXYZW(i, c[0], c[1], c[2], alpha);
    this.mesh.instanceMatrix.needsUpdate = this.k.needsUpdate = this.c.needsUpdate = true;
    this.mesh.count = this.n;
    this.mesh.visible = true;
  }
}

export class Tells {
  constructor(G) {
    const t = (this.time = G.engine.mats.time);
    const r = (this.root = new THREE.Group());
    r.name = 'tells';
    const floor = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const lift = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
    this.glints = new Batch(r, new THREE.PlaneGeometry(2, 2), GLINT, 24, t);
    this.lines = new Batch(r, ribbon(), LINE, 40, t);
    this.floors = new Batch(r, floor, FLOOR, 32, t, lift);
    this.waves = new Batch(r, new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), WAVE, 8, t);
    this.domes = new Batch(r, new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), DOME, 4, t, { blending: THREE.NormalBlending });
    this.cones = new Batch(r, openCone(), CONE, 10, t);
    this.pools = new Batch(r, floor, POOL, 10, t, {
      ...lift,
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.OneFactor,
    });
    this.all = [this.glints, this.lines, this.floors, this.waves, this.domes, this.cones, this.pools];
    this.turn = 0;
  }
  /** Start of a frame. */
  clear() {
    for (const b of this.all) if (b.n) b.clear();
    this.turn = (this.time.value * 3) % (Math.PI * 2);
  }
  /** Star at a muzzle. */
  glint(p, color, size, alpha = 1) {
    _m.makeTranslation(p.x, p.y, p.z);
    this.glints.add(_m, size, this.turn, 0, 0, color, alpha);
  }
  /** Straight line of light between two points. */
  line(a, b, color, w = 0.02, alpha = 1, thin = 0.0011) {
    const e = _m.identity().elements;
    e[0] = a.x;
    e[1] = a.y;
    e[2] = a.z;
    e[4] = b.x;
    e[5] = b.y;
    e[6] = b.z;
    this.lines.add(_m, w, thin, 0, 0, color, alpha);
  }
  _floor(x, y, z, yaw, hw, hl, k, style, color, alpha) {
    _m.compose(_p.set(x, y + 0.03, z), _q.setFromAxisAngle(Y, yaw), _s.set(hw, 1, hl));
    this.floors.add(_m, k, style, hw, hl, color, alpha);
  }
  /** Something lands here when k reaches 1. */
  target(x, y, z, r, k, color, alpha = 1) {
    this._floor(x, y, z, 0, r, r, k, 0, color, alpha);
  }
  /** The edge of an area that is simply there. */
  edge(x, y, z, r, color, alpha = 1) {
    this._floor(x, y, z, 0, r, r, 0, 1, color, alpha);
  }
  /** A strip `len` long and `w` wide leading away from (x, y, z) along `yaw`; k fills it. */
  lane(x, y, z, yaw, w, len, k, color, alpha = 1) {
    const h = len / 2;
    this._floor(x - Math.sin(yaw) * h, y, z - Math.cos(yaw) * h, yaw, w / 2, h, k, 2, color, alpha);
  }
  /** Ring of standing sound, r out from the centre and h tall. tall: the big curtain of a hush wave. */
  wave(x, y, z, r, h, color, alpha = 1, tall = false) {
    _m.makeScale(r, h, r).setPosition(x, y + 0.02, z);
    this.waves.add(_m, tall ? 1 : 0, x * 3.1 + z, 0, 0, color, alpha);
  }
  /** The skin of a silence field. */
  dome(x, y, z, r, color, alpha = 1) {
    _m.makeScale(r, r, r).setPosition(x, y, z);
    this.domes.add(_m, 0, 0, 0, 0, color, alpha);
  }
  /** Hand lamp: a beam from p along (yaw, pitch), `half` radians wide each way. */
  lamp(p, yaw, pitch, len, half, color, alpha = 1) {
    const t = Math.tan(half);
    _q.setFromAxisAngle(Y, yaw).multiply(_q2.setFromAxisAngle(X, pitch));
    _m.compose(p, _q, _s.set(len * t, len * t, len));
    this.cones.add(_m, t, 0, 0, 0, color, alpha);
  }
  /** Where a lamp's beam meets a surface. */
  pool(x, y, z, nx, ny, nz, r, color, alpha = 1) {
    _q.setFromUnitVectors(Y, _n.set(nx, ny, nz));
    _m.compose(_p.set(x + nx * 0.03, y + ny * 0.03, z + nz * 0.03), _q, _s.set(r, 1, r));
    this.pools.add(_m, 0, 0, 0, 0, color, alpha);
  }
}

const kept = new WeakMap();
/** One set per game: shaders are compiled once and the buffers are reused from level to level. */
export function tellsFor(G) {
  let t = kept.get(G);
  if (!t) kept.set(G, (t = new Tells(G)));
  return t;
}

// Fire for the Unison, breath for the Quiet. One open cone per nozzle; the shader does the rest.
import * as THREE from 'three';

const VERT = /* glsl */ `
uniform float uK, uLen; varying vec2 vUv; varying float vF;
void main(){
  vUv = uv; float t = uv.y, l = uLen * ( .25 + .75 * uK );
  float r = mix( 1.0, .16 + .3 * uK, pow( t, .6 ) ) * ( 1.0 + .16 * sin( t * 9.0 ) * uK );
  vec3 p = vec3( position.xy * r, t * l );
  vec4 mv = modelViewMatrix * vec4( p, 1.0 ); vec3 n = normalize( normalMatrix * vec3( position.xy, .25 ) );
  vF = abs( dot( n, normalize( -mv.xyz ) ) ); gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */ `
uniform float uK, uT, uSoft; uniform vec3 uHot, uCool; uniform sampler2D uNoise; varying vec2 vUv; varying float vF;
void main(){
  float t = clamp( vUv.y, 0.0, 1.0 ); vec2 q = vec2( vUv.x * 2.0, t * 1.1 - uT * ( 2.6 - 1.8 * uSoft ) );
  float n = texture2D( uNoise, q ).r * .6 + texture2D( uNoise, q * vec2( 2.0, 1.7 ) + .37 ).g * .4;
  float body = pow( max( vF, 0.0 ), 1.0 + uSoft ) * smoothstep( 0.0, .04, t + .03 ),
    edge = smoothstep( t * 1.15 - .22, t * 1.15 + .25, n * ( 1.2 - .3 * t ) + .06 );
  float a = body * edge * pow( 1.0 - t, 1.3 );
  vec3 c = mix( uCool, uHot, clamp( pow( 1.0 - t, 3.0 ) * vF * 1.5, 0.0, 1.0 ) );
  gl_FragColor = vec4( c * a * ( .15 + uK ), 1.0 );
}`;
let geo = null;

/** o: { hot, cool, soft: 0 flame .. 1 breath }. plume.at(object, [x,y,z], radius, length) hangs one behind a nozzle (+z). */
export function makePlume(G, o = {}) {
  geo ||= new THREE.CylinderGeometry(1, 1, 1, 18, 10, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  const flat = geo;
  const u = {
    uK: { value: 0 },
    uT: G.engine.mats.time,
    uSoft: { value: o.soft || 0 },
    uHot: { value: new THREE.Color(...(o.hot || [8.5, 4.4, 1.4])) },
    uCool: { value: new THREE.Color(...(o.cool || [2.6, 0.72, 0.14])) },
    uNoise: G.engine.mats.noise,
  };
  const mats = [];
  const meshes = [];
  return {
    u,
    at(parent, p, r, len) {
      const m = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: { ...u, uLen: { value: len / r } },
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(flat, m);
      mesh.position.set(...p);
      mesh.scale.setScalar(r);
      mesh.frustumCulled = false;
      mesh.renderOrder = 8;
      mesh.visible = false;
      parent.add(mesh);
      mats.push(m);
      meshes.push(mesh);
      return mesh;
    },
    /** 0 out, .15 pilot light, 1 full. */
    set(k) {
      u.uK.value = k;
      for (const m of meshes) m.visible = k > 0.01;
    },
    dispose() {
      mats.forEach((m) => m.dispose());
    },
  };
}

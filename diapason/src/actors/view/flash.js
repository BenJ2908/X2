// The burst at the end of the barrel, as you see it from behind the gun: one quad, drawn with sums rather than a picture.
import * as THREE from 'three';

const LOOKS = {
  // size in metres, points on the star, how long the points are, ring, colour, seconds
  tone: { size: 0.17, points: 5, long: 0.55, ring: 0.5, color: [1, 0.62, 0.26], life: 0.05 },
  scatter: { size: 0.34, points: 9, long: 0.85, ring: 0.25, color: [1, 0.55, 0.2], life: 0.075 },
  bell: { size: 0.36, points: 3, long: 0.2, ring: 1, color: [1, 0.5, 0.22], life: 0.11 },
  reed: { size: 0.3, points: 4, long: 1, ring: 0.7, color: [1, 0.74, 0.42], life: 0.08 },
  chorus: { size: 0.15, points: 7, long: 0.4, ring: 0.7, color: [1, 0.5, 0.18], life: 0.06 },
};

export class Flash {
  constructor(root) {
    const u = (this.u = {
      uK: { value: 0 },
      uTurn: { value: 0 },
      uShape: { value: new THREE.Vector3(5, 0.5, 0.5) },
      uColor: { value: new THREE.Vector3(1, 0.7, 0.4) },
    });
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader:
          'varying vec2 vP; void main() { vP = position.xy * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
        fragmentShader: /* glsl */ `
          varying vec2 vP; uniform float uK, uTurn; uniform vec3 uShape, uColor;
          void main() {
            float r = length( vP ), a = atan( vP.y, vP.x ) + uTurn;
            float star = pow( abs( cos( a * uShape.x * .5 ) ), 9.0 ) * ( .7 + .3 * sin( a * 3.0 + uTurn * 5.0 ) );
            float reach = mix( .34, .34 + .66 * uShape.y, star );
            float body = smoothstep( reach, reach * .15, r );
            float core = smoothstep( .3, .0, r );
            float w = mix( .1, .04, 1.0 - uK ), q = mix( .28, .9, 1.0 - uK );
            float ring = smoothstep( w, 0.0, abs( r - q ) ) * uShape.z * smoothstep( 1.0, .8, r );
            vec3 c = uColor * ( body * 5.0 * uK + ring * 3.0 * uK ) + vec3( 1.0, .93, .8 ) * core * 9.0 * uK * uK;
            gl_FragColor = vec4( c * smoothstep( 1.0, .85, r ), 1.0 );
          }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.visible = false;
    root.add(this.mesh);
    this.t = 0;
    this.at = new THREE.Vector3();
  }
  start(kind, muzzle, o = {}) {
    const L = LOOKS[kind] || LOOKS.tone;
    this.look = L;
    this.t = this.life = L.life;
    this.size = L.size * (o.size || 1) * (0.85 + Math.random() * 0.3);
    this.at.fromArray(muzzle);
    this.u.uTurn.value = Math.random() * 6.28;
    this.u.uShape.value.set(L.points, L.long, L.ring);
    this.u.uColor.value.fromArray(L.color);
    this.fresh = true;
  }
  update(dt, F, seen = true) {
    if (this.t <= 0 || !seen) {
      this.mesh.visible = false;
      return;
    }
    // always there for the first frame, however long that frame was
    if (!this.fresh) this.t -= dt;
    this.fresh = false;
    this.mesh.visible = this.t > 0;
    this.u.uK.value = Math.max(0, this.t / this.life);
    this.mesh.position.copy(this.at).applyQuaternion(F.q).add(F.pos);
    this.mesh.scale.setScalar(this.size * (1.25 - 0.45 * this.u.uK.value));
  }
}

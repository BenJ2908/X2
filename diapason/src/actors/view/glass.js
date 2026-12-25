// Inside the long reed's telescope. The brass rim and the cross-hairs belong to the HUD; this is the glass itself: the
// dark crescent when your eye is off the axis, a little colour at the edge, a ring of amber as the shot winds up, and a
// thin arc of breath while you hold the thing still.
import * as THREE from 'three';
import { damp } from '../../core/util.js';

export class Glass {
  constructor(root) {
    this.u = {
      uShape: { value: new THREE.Vector2(1.78, 1) },
      uOff: { value: new THREE.Vector2() },
      uCharge: { value: 0 },
      uBreath: { value: 1 },
      uHold: { value: 0 },
      uTime: { value: 0 },
    };
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: 'varying vec2 vP; uniform vec2 uShape; void main() { vP = position.xy * uShape; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
        fragmentShader: /* glsl */ `
          varying vec2 vP; uniform vec2 uOff; uniform float uCharge, uBreath, uHold, uTime;
          const float R = .84;
          float arc( float a, float from, float to ) { return step( from, a ) * step( a, to ); }
          void main() {
            float r = length( vP ) / R;
            if ( r > 1.02 ) discard;
            float shade = smoothstep( .62, 1.05, r ) * .62;
            // the exit pupil slides as the eye moves: a crescent of black on the far side
            float pupil = length( vP / R + uOff );
            shade = max( shade, smoothstep( .84, 1.04, pupil ) * .97 );
            vec3 c = vec3( .010, .016, .013 ) * smoothstep( .2, 1.0, r );
            float a = atan( vP.x, -vP.y ) / 6.28318 + .5; // 0 at the bottom going round
            float w = fwidth( r );
            float ring = smoothstep( .012 + w, .012, abs( r - .872 ) );
            float lit = arc( a, 0.0, uCharge ) * step( .01, uCharge );
            float full = step( .995, uCharge );
            c += vec3( 1.0, .52, .16 ) * ring * lit * ( 1.6 + full * ( 1.6 + sin( uTime * 24.0 ) ) );
            float track = smoothstep( .004 + w, .004, abs( r - .872 ) ) * .35 * step( .01, uCharge );
            shade = max( shade, track );
            float hush = smoothstep( .006 + w, .006, abs( r - .835 ) ) * uHold;
            float d = abs( a - .5 );
            c += vec3( .55, .95, .82 ) * hush * step( d, .16 * uBreath ) * 1.3;
            shade = max( shade, hush * step( d, .16 ) * .5 );
            gl_FragColor = vec4( c, shade );
          }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 9;
    this.mesh.visible = false;
    root.add(this.mesh);
  }
  update(dt, s, vm) {
    const u = this.u;
    this.mesh.visible = !!s.scoped;
    if (!s.scoped) {
      u.uOff.value.set(0.1, -0.5);
      u.uHold.value = 0;
      return;
    }
    const a = vm.cam.aspect;
    u.uShape.value.set(Math.max(1, a), Math.max(1, 1 / a));
    const x = vm.lagX.x * 3.2 + vm.kickY.x * 1.4 + (s.swayX || 0) * 14;
    const y = -vm.lagY.x * 3.2 - vm.kickP.x * 1.6 - (s.swayY || 0) * 14;
    const k = 1 - Math.exp(-dt * 14);
    u.uOff.value.x += (x - u.uOff.value.x) * k;
    u.uOff.value.y += (y - u.uOff.value.y) * k;
    u.uCharge.value = s.charge || 0;
    u.uBreath.value = s.breath ?? 1;
    u.uHold.value = damp(u.uHold.value, s.steady || (s.breath ?? 1) < 0.98 ? 1 : 0, 8, dt);
    u.uTime.value = vm.t;
  }
}

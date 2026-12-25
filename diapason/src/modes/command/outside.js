// What the battle looks like through the bridge window: districts going dark along the tines, batteries flashing.
// Works on the backdrop the level already has (makeBackdrop(G, L, { view: 'bridge' })); does nothing if there is none.
import * as THREE from 'three';
import { damp, makeRng } from '../../core/util.js';

const N = 24;
/** Where each battery sits out there, in the backdrop's units (100 m): across, up, along. */
const GUNS = [[-21, 5, -58], [-21, 7, -205], [0, -9, -150], [21, 7, -205], [21, 5, -58]]; // prettier-ignore

const BIG_VERT = /* glsl */ `varying vec3 vN, vW, vO; void main(){ vO = position; vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;
const BIG_FRAG = /* glsl */ `
uniform float uTime, uK, uFeed; varying vec3 vN, vW, vO;
void main(){
  vec3 see = vW - cameraPosition; float far = length(see); see /= far; vec3 n = normalize(vN);
  float rim = pow(1.0 - min(abs(dot(n, see)), 1.0), 2.6), a = atan(vO.x, vO.z), y = vO.y;
  vec3 c = vec3(.030,.026,.062)*(.6 + .4*n.y) + vec3(.16,.11,.13)*rim; // felt: it gives back nothing but the dust behind it
  float seam = smoothstep(.05, .0, abs(fract(y*3.5) - .5) - .44); c *= 1.0 - .35*seam;
  // three rows of courteous little windows
  float row = floor(y*7.0), u = fract(a*14.0/6.2832*2.0 + row*.37), v = fract(y*7.0); float on = step(abs(row + 1.0), 1.5)*step(.36, u)*step(u, .64)*step(.40, v)*step(v, .60);
  c += vec3(.62,.46,1.5)*on*(1.9 + .5*sin(uTime*2.0 + a*3.0));
  // the mouth is underneath, and it is open when it feeds
  float m = smoothstep(-.62, -.90, y); c += vec3(.75,.42,1.9)*m*uFeed*(1.2 + .5*sin(uTime*7.0 - length(vO.xz)*16.0));
  c = mix(c, vec3(.33,.20,.18), 1.0 - exp(-pow(far*.0016, 1.4)));
  gl_FragColor = vec4(c, uK);
}`;

export class Outside {
  constructor(L) {
    this.G = L.G;
    const B = L.backdrop;
    this.B = B?.setDistrict && B.u?.uDistrict ? B : null;
    if (!this.B) return;
    this.was = [...B.u.uDistrict.value];
    this.now = this.was.slice();
    this.rng = makeRng('window');
    this.next = 0;
    this.life = new Float32Array(N);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      name: 'gunflash',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uPx: { value: 1 } },
      vertexShader:
        'attribute float aL; uniform float uPx; varying float vL; void main(){ vL = aL; vec4 p = modelViewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*p; gl_PointSize = aL < .01 ? 0.0 : clamp(uPx*(2.6 + 3.0*aL)/-p.z, 3.0, 90.0); }',
      fragmentShader:
        'varying float vL; void main(){ vec2 q = gl_PointCoord*2.0 - 1.0; float d = max(0.0, 1.0 - length(q)); gl_FragColor = vec4(vec3(2.6, 1.35, .5)*d*d*d*vL*2.2 + vec3(1.6, 1.5, 1.2)*smoothstep(.8, 1.0, d)*vL, 1.0); }',
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    this.points.renderOrder = 9;
    this.sky = B.scene || L.scene;
    this.sky.add(this.points);
    this.volley = 0;
    // the big one, three kilometres across the shoulders
    const geo = new THREE.SphereGeometry(1, 40, 22);
    const mat = new THREE.ShaderMaterial({
      name: 'bigone',
      transparent: true,
      uniforms: { uTime: { value: 0 }, uK: { value: 0 }, uFeed: { value: 0 } },
      vertexShader: BIG_VERT,
      fragmentShader: BIG_FRAG,
    });
    this.big = new THREE.Mesh(geo, mat);
    this.big.scale.set(17, 9.5, 17);
    this.big.position.set(0, 40, -260);
    this.big.visible = false;
    this.big.renderOrder = 8;
    this.sky.add(this.big);
  }
  /** A ragged round from everybody, for the look of it. */
  salute(sec) {
    this.volley = sec;
  }
  /** It comes in high, and then it sits down on somebody. */
  _big(dt, b) {
    const m = this.big;
    const c = b?.big;
    const here = c && c.state !== 'gone';
    const u = m.material.uniforms;
    u.uK.value = damp(u.uK.value, here ? 1 : 0, here ? 1.6 : 2.4, dt);
    m.visible = u.uK.value > 0.01;
    if (!m.visible) return;
    u.uTime.value += dt;
    u.uFeed.value = damp(u.uFeed.value, here && c.state === 'open' ? 1 : 0, 2, dt);
    const f = here && c.state === 'open' ? c.food : null;
    // over the district it was given: root to tip is 40 to 300 along
    const x = f?.side ? f.side * 15 : 0;
    const y = f?.side ? 19 : 31;
    const z = f?.side ? -(78 + f.k * 22) : -190;
    if (!here) m.position.y += dt * 5;
    else {
      m.position.x = damp(m.position.x, x, 1.5, dt);
      m.position.y = damp(m.position.y, y + Math.sin(u.uTime.value * 0.6) * 0.4, 1.5, dt);
      m.position.z = damp(m.position.z, z, 1.5, dt);
    }
    m.rotation.y += dt * 0.05;
  }
  flash(i) {
    if (!this.B) return;
    const k = (this.next = (this.next + 1) % N);
    const [x, y, z] = GUNS[i];
    this.points.geometry.attributes.position.setXYZ(k, x + this.rng.range(-0.6, 0.6), y + this.rng.range(-0.8, 0.8), z + this.rng.range(-5, 5));
    this.life[k] = 1;
  }
  /** b: the battle, or null for everything as it was. */
  update(dt, b, H = 720) {
    const { B } = this;
    if (!B) return;
    for (let i = 0; i < 16; i++) {
      const d = b?.districts[(i >> 3) * 4 + ((i & 7) >> 1)];
      const to = this.was[i] * (d ? d.lamps / 3 : 1);
      const v = damp(this.now[i], to, 2.4, dt);
      if (Math.abs(v - this.now[i]) > 1e-4) B.setDistrict(i, (this.now[i] = v));
    }
    this._big(dt, b);
    if ((this.volley -= dt) > 0 && this.rng() < dt * 13) this.flash(this.rng.int(0, 4));
    const a = this.points.geometry.attributes;
    const calm = this.G.settings.reduce; // a slow glow in place of a flash
    let any = 0;
    for (let k = 0; k < N; k++) {
      const l = (this.life[k] = Math.max(0, this.life[k] - dt * (calm ? 1.5 : 4.5)));
      any += l;
      a.aL.array[k] = calm ? l * (1 - l) * 1.4 : l;
    }
    this.points.visible = any > 0;
    this.points.material.uniforms.uPx.value = H;
    a.aL.needsUpdate = a.position.needsUpdate = true;
  }
  /** dark: leave out the lights of whoever was lost. */
  dispose(dark) {
    if (!this.B) return;
    if (!dark) this.was.forEach((v, i) => this.B.setDistrict(i, v));
    for (const o of [this.points, this.big]) {
      o.removeFromParent();
      o.geometry.dispose();
      o.material.dispose();
    }
  }
}

// The cupola's glass, and the sheet of moving air that closes the slot the barrels stick out of. One mesh, one call.
// Frost and cracks are drawn into it; it turns with the ring, so they swing past as the gun does.
import * as THREE from 'three';
import { clamp, damp, TAU } from '../../core/util.js';
import { GEO } from './models.js';

const { r: R, y: Y, slot: SLOT, crown } = GEO.dome;
const HITS = 6;
const RIBS = [27, 50, 76, 104, 134, 180].map((d) => (d * Math.PI) / 180);

const VERT = /* glsl */ `
attribute vec3 aG; varying vec3 vP, vG, vE;
void main(){ vP = position; vG = aG; vec4 w = modelMatrix*vec4(position, 1.0); vE = (inverse(modelMatrix)*vec4(cameraPosition, 1.0)).xyz;
gl_Position = projectionMatrix*viewMatrix*w; }`;
const FRAG = /* glsl */ `
varying vec3 vP, vG, vE; // vG: azimuth, elevation, 1 in the slot
uniform float uTime, uFrost, uLight, uShake; uniform vec4 uHit[${HITS}], uCold[${HITS}]; uniform vec3 uBore[2], uSun; uniform vec2 uShot;
uniform sampler2D uNoise;
void main(){
  vec3 E = normalize(vP - vE), N = normalize(vP - vec3(0.0, ${Y.toFixed(2)}, 0.0)); vec3 c = vec3(0.0); float a = 0.0;
  if (vG.z > .5){
    // air, moving fast: nothing to see until something goes through it
    float sh = texture2D(uNoise, vec2(vP.x*.5, vP.y*.06 + uTime*.55)).g, w = .010*smoothstep(.45, .8, sh);
    for (int i = 0; i < 2; i++){
      float t = i == 0 ? uShot.x : uShot.y, d = distance(vP, uBore[i]), p = (d - t*9.0)*3.2, q = (d - .24)*16.0;
      w += exp(-t*5.0)*exp(-p*p)*.34*exp(-d*.55) + exp(-q*q)*(.05 + .35*exp(-t*9.0));
    }
    float edge = smoothstep(.10, 0.0, ${SLOT.toFixed(2)} - abs(vP.x)); w += edge*(.05 + .05*sh);
    c = vec3(1.0,.86,.66)*w*uLight; gl_FragColor = vec4(c, 0.0); return;
  }
  vec2 s = vec2(vG.x*cos(vG.y), vG.y)*${R.toFixed(2)};
  vec4 n1 = texture2D(uNoise, s*.11), n2 = texture2D(uNoise, s*.53 + .2), n3 = texture2D(uNoise, s*2.1);
  // what the glass gives back: the room, faintly, where it is seen edge on, and forty years of cloths
  float f = pow(1.0 - min(abs(dot(E, N)), 1.0), 3.0), smear = smoothstep(.45, .85, texture2D(uNoise, vec2(s.x*.35 + s.y*.2, s.y*.05)).r);
  c += vec3(.50,.36,.22)*f*.35*uLight; a += f*.12; c += vec3(1.0,.82,.56)*pow(max(dot(E, uSun), 0.0), 40.0)*(.10 + .9*smear*n2.g)*.6;
  // frost: from the ribs inward, and out from wherever the cold came in
  float rib = min(abs(abs(vG.x) - ${RIBS[0].toFixed(3)}), min(abs(abs(vG.x) - ${RIBS[1].toFixed(3)}), min(abs(abs(vG.x) - ${RIBS[2].toFixed(3)}),
    min(abs(abs(vG.x) - ${RIBS[3].toFixed(3)}), min(abs(abs(vG.x) - ${RIBS[4].toFixed(3)}), abs(abs(vG.x) - 3.1416))))));
  rib = min(rib*cos(vG.y), abs(vG.y + .03)); rib = min(rib, abs(abs(vP.x) - ${SLOT.toFixed(2)})*.2)*${R.toFixed(2)};
  float creep = uFrost*1.7 - .12 - rib*1.15 + ((n1.r - .5)*1.1 + (n2.g - .5)*.5)*smoothstep(0.0, .25, uFrost), crack = 0.0, white = 0.0;
  for (int i = 0; i < ${HITS}; i++){
    vec4 h = uCold[i]; if (h.z > 0.0){ float d = distance(s, h.xy*vec2(cos(h.y), 1.0)*${R.toFixed(2)});
    creep = max(creep, h.z*1.5 - d*1.1 + ((n1.g - .5)*.9 + (n2.r - .5)*.7)*min(1.0, h.z*2.0)); }
    h = uHit[i]; if (h.z <= 0.0) continue;
    vec2 q = s - h.xy*vec2(cos(h.y), 1.0)*${R.toFixed(2)};
    float d = length(q), px = max(fwidth(d), .0015), an = atan(q.y, q.x)/6.2832, m = 13.0 + floor(h.w*6.0);
    float j = texture2D(uNoise, vec2(d*.6 + h.w, an*2.0)).r - .5, k = an*m + j*1.6*d, id = floor(k), e = abs(fract(k) - .5), far = h.z*(.35
      + 1.1*fract(sin(id*12.99 + h.w*78.2)*4375.5));
    float line = (1.0 - smoothstep(0.0, px*1.6, (.5 - e)*6.2832/m*max(d, .02)))*step(d, far);
    float hoop = 0.0; for (int g = 1; g < 4; g++){ float rr = .13*float(g*g)*.7*h.z + j*.05;
    hoop = max(hoop, (1.0 - smoothstep(0.0, px*1.4, abs(d - rr)))*step(.42, fract(sin(id*3.7 + float(g)*9.1)*91.7))); }
    crack = max(crack, max(line, hoop*.8)*smoothstep(1.5, .1, d)); white = max(white, smoothstep(.09*h.z + .02, 0.0, d + j*.05));
  }
  float fr = smoothstep(0.0, .55, creep), fern = .55 + .45*smoothstep(.30, .02, abs(n3.r - .5)) + .5*(n2.b - .4);
  float ice = fr*(.42 + .5*fern); c += vec3(.66,.80,.84)*ice*(.38 + .5*n2.g)*uLight; a = a + ice*.86*(1.0 - a);
  // a crack is a dark line or a bright one, by how it happens to face
  float cr = min(1.0, crack)*.9; c = c*(1.0 - cr) + mix(vec3(.10,.07,.07), vec3(1.0,.97,.90)*uLight, smoothstep(.40, .60, n2.g))*cr; a = max(a, cr);
  c += vec3(.95,.97,.92)*white*.7*uLight; a = max(a, white*.6);
  gl_FragColor = vec4(c, a);
}`;

function geometry() {
  const pos = [];
  const g3 = [];
  const idx = [];
  const lo = -0.02;
  const put = (x, y, z, az, e, s) => {
    pos.push(x, Y + y, z);
    g3.push(az, e, s);
  };
  // the panes: from one side of the slot round the back to the other
  const nu = 52;
  const nv = 12;
  for (let j = 0; j <= nv; j++) {
    const e = lo + ((crown - lo) * j) / nv;
    const a0 = Math.asin(clamp(SLOT / (R * Math.cos(e)), 0, 1));
    for (let i = 0; i <= nu; i++) {
      const az = a0 + ((TAU - 2 * a0) * i) / nu;
      const w = az > Math.PI ? az - TAU : az;
      put(-Math.sin(az) * Math.cos(e) * R, Math.sin(e) * R, -Math.cos(az) * Math.cos(e) * R, w, e, 0);
    }
  }
  const row = nu + 1;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++)
      idx.push(j * row + i, j * row + i + 1, (j + 1) * row + i + 1, j * row + i, (j + 1) * row + i + 1, (j + 1) * row + i);
  // the slot
  const base = pos.length / 3;
  const m = 16;
  for (let j = 0; j <= m; j++) {
    const e = lo + ((Math.PI / 2 - 0.06 - lo) * j) / m;
    for (const x of [-SLOT, 0, SLOT]) {
      const q = Math.sqrt(R * R - x * x) - 0.02;
      put(x, Math.sin(e) * q, -Math.cos(e) * q, 0, e, 1);
    }
  }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < 2; i++)
      idx.push(base + j * 3 + i, base + j * 3 + i + 1, base + j * 3 + i + 4, base + j * 3 + i, base + j * 3 + i + 4, base + j * 3 + i + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aG', new THREE.Float32BufferAttribute(g3, 3));
  g.setIndex(idx);
  return g;
}

export class Glass {
  constructor(G, sun) {
    const v4 = () => Array.from({ length: HITS }, () => new THREE.Vector4());
    this.u = {
      uTime: { value: 0 },
      uFrost: { value: 0 },
      uLight: { value: 1 },
      uShake: { value: 0 },
      uHit: { value: v4() },
      uCold: { value: v4() },
      uBore: { value: [new THREE.Vector3(), new THREE.Vector3()] },
      uShot: { value: new THREE.Vector2(99, 99) },
      uSun: { value: sun || new THREE.Vector3(0, 1, 0) },
      uNoise: G.engine.mats.noise,
    };
    this.mesh = new THREE.Mesh(
      geometry(),
      new THREE.ShaderMaterial({
        name: 'cupola glass',
        uniforms: this.u,
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.name = 'cupola glass';
    this.mesh.renderOrder = 6;
    this.mesh.frustumCulled = false;
    this.frost = 0; // how much of the cupola is iced over
    this.next = 0;
    this.nextCold = 0;
  }
  /** A star, k metres across, at a bearing from the middle of the dome in the ring's own frame. */
  crack(az, el, k = 1) {
    this.u.uHit.value[this.next].set(az, clamp(el, 0.08, 1.2), k, Math.random());
    this.next = (this.next + 1) % HITS;
  }
  cold(az, el, k = 1) {
    this.u.uCold.value[this.nextCold].set(az, clamp(el, 0.02, 1.2), k, 0);
    this.nextCold = (this.nextCold + 1) % HITS;
  }
  /** Steam, or somebody with a cloth: take off up to k of the ice. */
  thaw(k) {
    this.frost = Math.max(0, this.frost - k);
    for (const h of this.u.uCold.value) h.z = Math.max(0, h.z - k * 1.6);
  }
  /** New panes. */
  mend() {
    for (const h of this.u.uHit.value) h.z = 0;
  }
  get cracks() {
    return this.u.uHit.value.reduce((n, h) => n + (h.z > 0 ? 1 : 0), 0);
  }
  update(dt) {
    const { u } = this;
    u.uTime.value += dt;
    u.uShot.value.x += dt;
    u.uShot.value.y += dt;
    u.uFrost.value = damp(u.uFrost.value, this.frost, 1.6, dt);
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

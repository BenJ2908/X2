// The wind you can see: light moving behind a strip of glass that runs along the front of every pipe.
// One geometry per shape of fitting, drawn as instances. Each instance says how far its light has got.
import * as THREE from 'three';
import { SHAPES } from './board.js';
import { AXIS, PIPE, END } from './parts.js';

const HALF = 0.56; // half the angle the glass covers
const ACROSS = 6;
const LIFT = 0.0009;

const V = /* glsl */ `
attribute vec3 aS; attribute vec4 iWind;
varying float vS, vV, vSeed; varying vec4 vWind; varying vec3 vN, vP;
void main(){
  vWind = iWind; vV = aS.z; vSeed = fract(instanceMatrix[3].x*3.7+instanceMatrix[3].y*5.1);
  // how far along the way of the wind this point lies: in by one arm, out by the others
  vS = aS.x < -.5 ? .5 : aS.x > 3.5 ? aS.y : abs(aS.x-iWind.z) < .5 ? .5-.5*aS.y : .5+.5*aS.y;
  vec4 p = modelViewMatrix*instanceMatrix*vec4(position,1.0);
  vN = normalize(normalMatrix*mat3(instanceMatrix)*normal); vP = p.xyz;
  gl_Position = projectionMatrix*p;
}`;
const F = /* glsl */ `
uniform float uTime, uPress, uSurge, uGain; uniform vec3 uLamp;
varying float vS, vV, vSeed; varying vec4 vWind; varying vec3 vN, vP;
void main(){
  vec3 n = normalize(vN), e = normalize(-vP);
  float a = abs(vV), deep = smoothstep(1.0,.55,a);
  // dark glass with a lamp in it
  vec3 l = normalize(uLamp-vP);
  float sp = pow(max(dot(n,normalize(l+e)),0.0),90.0);
  vec3 c = vec3(.021,.026,.022)*(.35+.65*deep)+vec3(1.0,.86,.62)*sp*.55;
  float f = vWind.x*1.16-.08, t = vWind.y*1.16-.08;
  float lit = (1.0-smoothstep(f-.05,f+.05,vS))*smoothstep(t-.05,t+.05,vS)*step(.001,vWind.x);
  // wisps that run on from one fitting to the next
  float d = vWind.w+vS, q = d*2.6-uTime*(1.7+1.5*uPress);
  float w = .5+.5*sin(q*2.1+vV*.9+1.3*sin(q*.83+vV*1.7));
  float w2 = .5+.5*sin(q*4.7-vV*2.3+1.1*sin(q*2.9));
  float k = .42+.42*w*w+.30*w2*w;
  vec3 warm = mix(vec3(1.0,.34,.07),vec3(1.0,.64,.25),clamp(k*(.55+.55*uPress),0.0,1.0));
  warm = mix(warm,vec3(1.0,.88,.66),pow(deep,3.0)*.42*w);
  float body = (.30+.70*deep*deep)*k*(.72+1.05*uPress);
  float hd = (vS-f)/.085, sg = (d-uSurge)/.9;
  float head = exp(-hd*hd)*step(.001,vWind.x)*step(vWind.x,.999);
  float surge = exp(-sg*sg);
  c += warm*(lit*body*1.9+head*1.5*deep+lit*surge*2.2*deep)*uGain;
  gl_FragColor = vec4(c,1.0);
}`;

/** Glass for a fitting: a band along each arm, and a round window where three or more meet. */
function glass(shape) {
  const pos = [];
  const nor = [];
  const at = [];
  const idx = [];
  const band = (path, arm) => {
    // path(k) for k 0..1 gives [x, y, sideways x, sideways y]; 1 is the open end
    const n = path.n;
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const [x, y, sx, sy] = path(k);
      for (let j = 0; j <= ACROSS; j++) {
        const v = (j / ACROSS) * 2 - 1;
        const t = v * HALF;
        const s = Math.sin(t);
        const c = Math.cos(t);
        const r = PIPE + LIFT;
        pos.push(x + sx * s * r, y + sy * s * r, c * r);
        nor.push(sx * s, sy * s, c);
        at.push(arm, k, v);
      }
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < ACROSS; j++) {
        const a = base + i * (ACROSS + 1) + j;
        const b = a + ACROSS + 1;
        // which way round depends on whether "sideways" lies left or right of the way we are going
        if (path.flip) idx.push(a, b, a + 1, a + 1, b, b + 1);
        else idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
  };
  const side = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];
  const straight = (s, from) => {
    const [dx, dy] = side[s];
    const f = (k) => {
      const d = from + (END - 0.0125 - from) * k;
      return [dx * d, dy * d, dy, -dx];
    };
    f.n = 3;
    return f;
  };
  if (shape === 'pipe') {
    const f = (k) => [0, k, 1, 0];
    f.n = 6;
    band(f, 4);
  } else if (shape === 'elbow') {
    const k0 = 0.052;
    const bendLen = (k0 * Math.PI) / 4;
    const armLen = END - 0.0125 - k0;
    for (const s of [0, 1]) {
      const f = (k) => {
        const d = k * (bendLen + armLen);
        // measured from the middle of the bend outwards
        const q = Math.min(1, d / bendLen);
        const t = Math.PI / 4 + (s === 0 ? -1 : 1) * q * (Math.PI / 4); // 0 at the upper end, 90 degrees at the right-hand end
        const over = Math.max(0, d - bendLen);
        const x = k0 - Math.cos(t) * k0 + (s === 1 ? over : 0);
        const y = k0 - Math.sin(t) * k0 + (s === 0 ? over : 0);
        return [x, y, Math.cos(t), Math.sin(t)];
      };
      f.n = 8;
      f.flip = s === 1;
      band(f, s);
    }
  } else {
    const m = SHAPES[shape];
    const hub = shape !== 'straight';
    for (let s = 0; s < 4; s++) if (m & (1 << s)) band(straight(s, hub ? 0.024 : 0), s);
    if (hub) {
      const base = pos.length / 3;
      const n = 20;
      const r = 0.0242;
      for (const [k, z] of [
        [0, 0.0322],
        [0.55, 0.0314],
        [1, 0.0282],
      ])
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * Math.PI * 2;
          pos.push(Math.cos(a) * r * k, Math.sin(a) * r * k, z);
          nor.push(Math.cos(a) * k * 0.4, Math.sin(a) * k * 0.4, 1);
          at.push(-1, 0, k * 0.9);
        }
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < n; i++) {
          const a = base + j * (n + 1) + i;
          const b = a + n + 1;
          idx.push(a, b, b + 1, a, b + 1, a + 1);
        }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  return g;
}

export class Wind {
  constructor(time) {
    this.u = {
      uTime: time,
      uPress: { value: 0 },
      uSurge: { value: -9 }, // a bright place travelling along, in fittings from the main
      uGain: { value: 1 },
      uLamp: { value: new THREE.Vector3() }, // in view space
    };
    this.mat = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: this.u });
    this.mat.name = 'wind';
    this.sets = [];
  }
  /** n instances of the glass for one shape. Set light with .put(k, fill, tail, from, depth) and place with setMatrixAt. */
  add(shape, n, parent) {
    const g = glass(shape);
    const data = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    data.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iWind', data);
    const m = new THREE.InstancedMesh(g, this.mat, n);
    m.frustumCulled = false;
    m.put = (k, fill, tail, from, depth) => {
      const a = data.array;
      const i = k * 4;
      if (a[i] === fill && a[i + 1] === tail && a[i + 2] === from && a[i + 3] === depth) return;
      a[i] = fill;
      a[i + 1] = tail;
      a[i + 2] = from;
      a[i + 3] = depth;
      data.needsUpdate = true;
    };
    parent.add(m);
    this.sets.push(m);
    return m;
  }
  dispose() {
    for (const m of this.sets) {
      m.geometry.dispose();
      m.dispose();
    }
    this.mat.dispose();
  }
}
export { AXIS };

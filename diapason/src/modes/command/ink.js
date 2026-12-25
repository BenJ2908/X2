// Everything flat that is drawn on the chart: lanes, arcs of fire, chalk rings, sights, flashes. One draw call.
//
//   const ink = new Ink(mats, 380);
//   ink.begin();  ink.line(…); ink.ring(…); ink.fan(…); ink.glow(…); ink.cross(…);  ink.end();      every frame
//
// Coordinates are the chart's: metres, x to the right, y away from you. Colours are linear light; `solid` 1 covers what is
// under it (chalk, enamel), 0 only adds light (lamps, beams).
import * as THREE from 'three';

const N = 16;
const LINE = 0;
const RING = 1;
const GLOW = 2;
const FAN = 3;
const CROSS = 4;

const VERT = /* glsl */ `
attribute vec4 iA, iB, iC, iD; varying vec2 vP, vW; varying vec4 vB, vC, vD; varying float vK;
void main(){
  vec2 q = position.xy*iB.xy; vP = q; vB = iB; vC = iC; vD = iD; vK = iA.w;
  float c = cos(iA.z), s = sin(iA.z); vec2 w = iA.xy + vec2(q.x*c - q.y*s, q.x*s + q.y*c); vW = w;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(w.x, position.z, -w.y, 1.0);
}`;
const FRAG = /* glsl */ `
uniform sampler2D uNoise; varying vec2 vP, vW; varying vec4 vB, vC, vD; varying float vK;
void main(){
  float a = 0.0, px = max(length(vec2(dFdx(vP.x), dFdy(vP.x))), length(vec2(dFdx(vP.y), dFdy(vP.y)))); int k = int(vK + .5);
  if (k == ${LINE}) { // iB.z dash length (0 is solid), iB.w how much of it is ink, iD.x where the dashes have got to
    float e = smoothstep(vB.y, max(0.0, vB.y - px*1.6), abs(vP.y))*smoothstep(vB.x, vB.x - px*1.6, abs(vP.x)); a = e;
    if (vB.z > 0.0) { float f = abs(fract((vP.x + vD.x)/vB.z) - .5)*vB.z, h = vB.z*vB.w*.5; a *= smoothstep(h + px*.7, h - px*.7, f); }
  } else if (k == ${RING}) { // iB.z radius, iB.w half the line, iD.x half the angle drawn (pi is all of it)
    float r = length(vP); a = smoothstep(vB.w + px, vB.w - px*.3, abs(r - vB.z)); if (vD.x < 3.14) a *= step(abs(atan(vP.x, vP.y)), vD.x);
  } else if (k == ${GLOW}) { float r = length(vP)/vB.x; a = max(0.0, 1.0 - r); a *= a; }
  else if (k == ${FAN}) { // iB.z half angle, iB.w reach, iD.x strength of the fill, iD.y hatching
    float r = length(vP), t = atan(-vP.x, vP.y), out_ = abs(t) - vB.z, inA = smoothstep(px/max(r, .02), -px/max(r, .02), out_), inR = smoothstep(vB.w, vB.w - px*2.0, r)*smoothstep(.05, .08, r);
    float edge = smoothstep(px*1.4 + .0012, 0.0, abs(out_*r))*step(out_, .02) + smoothstep(px*1.4 + .0014, 0.0, abs(r - vB.w + .004));
    float tick = smoothstep(px*1.2 + .0006, 0.0, abs(fract(r/.16 + .5) - .5)*.16)*.35;
    a = inR*inA*(vD.x*(.35 + .65*r/vB.w) + tick*vD.x*1.6) + inR*max(inA, step(out_, .02))*edge*min(1.0, vD.x*4.0 + .1);
    if (vD.y > 0.0) a *= mix(1.0, smoothstep(.25, .35, abs(fract((vW.x + vW.y)*26.0) - .5)*2.0), vD.y);
  } else { float d = min(abs(vP.x - vP.y), abs(vP.x + vP.y))*.7071; a = smoothstep(vB.w + px, vB.w - px*.3, d)*step(length(vP), vB.x); }
  if (vD.w > 0.0) { float n = texture2D(uNoise, vW*5.3).r*.6 + texture2D(uNoise, vW*17.0).g*.4; a *= mix(1.0, smoothstep(.22, .5, n), vD.w); } // chalk
  a *= vC.a; if (a < .003) discard;
  gl_FragColor = vec4(vC.rgb*a, a*vD.z);
}`;

export class Ink {
  constructor(mats, max = 380) {
    this.max = max;
    this.n = 0;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.data = new Float32Array(max * N);
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, N);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    for (const [name, o] of [['iA', 0], ['iB', 4], ['iC', 8], ['iD', 12]]) g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buf, 4, o)); // prettier-ignore
    g.instanceCount = 0;
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      name: 'ink',
      uniforms: { uNoise: mats.noise },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendEquation: THREE.AddEquation,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }
  begin() {
    this.n = 0;
  }
  end() {
    this.geo.instanceCount = this.n;
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, this.n * N);
    this.buf.needsUpdate = true;
  }
  _put(x, y, rot, kind, hw, hh, b0, b1, c, a, d0, d1, solid, chalk) {
    if (this.n >= this.max || a <= 0.003) return;
    const d = this.data;
    const i = this.n++ * N;
    d[i] = x;
    d[i + 1] = y;
    d[i + 2] = rot;
    d[i + 3] = kind;
    d[i + 4] = hw;
    d[i + 5] = hh;
    d[i + 6] = b0;
    d[i + 7] = b1;
    d[i + 8] = c[0];
    d[i + 9] = c[1];
    d[i + 10] = c[2];
    d[i + 11] = a;
    d[i + 12] = d0;
    d[i + 13] = d1;
    d[i + 14] = solid;
    d[i + 15] = chalk;
  }
  /** Straight line. dash: length of one dash and its gap in metres; run: how far the dashes have moved along. */
  line(x0, y0, x1, y1, w, c, a = 1, dash = 0, fill = 0.6, run = 0, solid = 0, chalk = 0) {
    const l = Math.hypot(x1 - x0, y1 - y0);
    if (l < 1e-4) return;
    this._put((x0 + x1) / 2, (y0 + y1) / 2, Math.atan2(y1 - y0, x1 - x0), LINE, l / 2, w / 2 + 0.002, dash, fill, c, a, run, 0, solid, chalk);
  }
  /** Circle, or the part of it within `half` radians either side of `at` (0 is straight up the chart, positive left). */
  ring(x, y, r, w, c, a = 1, half = 4, at = 0, solid = 0, chalk = 0) {
    this._put(x, y, at, RING, r + w, r + w, r, w / 2, c, a, half, 0, solid, chalk);
  }
  glow(x, y, r, c, a = 1) {
    this._put(x, y, 0, GLOW, r, r, 0, 0, c, a, 0, 0, 0, 0);
  }
  /** Field of fire: dir and half in radians, reach in metres, fill 0..1, hatch 0..1 when it is blind. */
  fan(x, y, dir, half, reach, c, a, fill, hatch = 0) {
    this._put(x, y, dir, FAN, reach, reach, half, reach, c, a, fill, hatch, 0.7, 0);
  }
  cross(x, y, r, w, c, a = 1, solid = 1, chalk = 1) {
    this._put(x, y, 0, CROSS, r, r, 0, w / 2, c, a, 0, 0, solid, chalk);
  }
  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}

const GLASS_VERT = /* glsl */ `varying vec2 vC; varying vec3 vV, vN; void main(){ vC = vec2(position.x, -position.z); vec4 m = modelViewMatrix*vec4(position, 1.0); vV = -m.xyz; vN = normalMatrix*normal; gl_Position = projectionMatrix*m; }`;
const GLASS_FRAG = /* glsl */ `
uniform float uTime, uWake, uSweep, uAlarm, uTurn; uniform vec2 uYoke; uniform sampler2D uNoise; varying vec2 vC; varying vec3 vV, vN;
float ln(float d, float w, float px){ return smoothstep(w + px, w*.4, abs(d)); }
void main(){
  float r = length(vC), t = atan(-vC.x, vC.y), px = max(length(dFdx(vC)), length(dFdy(vC)));
  // the dust, tea and peach, drifting very slowly under bottle-green glass
  float d1 = texture2D(uNoise, vC*.23 + vec2(uTime*.0021, .3)).r, d2 = texture2D(uNoise, vC*vec2(.61,.9) - vec2(.1, uTime*.0034) + d1*.2).g;
  vec3 c = mix(vec3(.006,.026,.024), vec3(.010,.052,.045), smoothstep(1.1, .0, r)); c += vec3(.105,.046,.020)*smoothstep(.42, .85, d1*.6 + d2*.5)*(.5 + .5*r);
  // engraved rings and bearings, lit from under
  vec3 mint = vec3(.18,.52,.40); float ring = ln(fract(r/.2 + .5)*.2 - .1, .0007, px)*step(.1, r); float spoke = ln(sin(t*6.0)*r/6.0, .0006, px)*step(.2, r)*.6;
  float fine = ln((fract(t*72.0/6.2832) - .5)*r*6.2832/72.0, .0006, px)*step(1.015, r)*step(r, 1.06);
  c += mint*(ring*.40 + spoke*.24 + fine*.7)*(.55 + .45*d2);
  // the plot lamp goes round
  float sw = fract((t + uSweep)/6.2832); c += mint*(pow(sw, 30.0)*.07 + smoothstep(.997, 1.0, sw)*.2)*smoothstep(1.06, .9, r)*smoothstep(.0, .25, r);
  // she stands in her own light
  float home = exp(-dot(vC - uYoke, vC - uYoke)*5.0); c += vec3(.20,.13,.06)*home*.5;
  c = mix(c, c*vec3(2.2,.5,.4) + vec3(.05,.004,.0), uAlarm*.75); c *= uWake;
  c += mint*smoothstep(.006 + px, .0, abs(r - 1.068))*uWake*.9; c *= smoothstep(1.092, 1.075, r)*.9 + .1;
  float f = pow(1.0 - clamp(dot(normalize(vV), normalize(vN)), 0.0, 1.0), 4.0); c += vec3(.30,.18,.12)*f*.5;
  gl_FragColor = vec4(c, 1.0);
}`;
/** The lit glass itself. Returns { mesh, u, dispose }. */
export function chartGlass(mats, r = 1.09) {
  const u = {
    uTime: { value: 0 },
    uWake: { value: 0 },
    uSweep: { value: 0 },
    uAlarm: { value: 0 },
    uTurn: { value: 0 },
    uYoke: { value: new THREE.Vector2(0, -0.35) },
    uNoise: mats.noise,
  };
  const geo = new THREE.CircleGeometry(r, 72).rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ name: 'chart', uniforms: u, vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG });
  const mesh = new THREE.Mesh(geo, mat);
  return {
    mesh,
    u,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

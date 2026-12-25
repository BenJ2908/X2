// THE GREAT SHUTTERS. Louvres sixteen metres long, the light that comes between them, and the pressure curtain that keeps the air in.
import * as THREE from 'three';
import { sign } from '../../kit.js';
import { ModelBuilder } from '../../builder.js';
import { clamp, damp, smooth } from '../../../core/util.js';
import { strut, section, rect, rivets, spaced, pairs, trios } from './common.js';
import { place } from './ironwork.js';
import { floorDrain } from './hangar-props.js';

/** Model. One louvre: a shallow riveted aerofoil on a steel shaft, pivot at the origin, long axis x, standing upright (chord along y).
 *  The +z face is the inside. o: w (16), chord (1.8), t (0.34), tint ('cream'), back ('oxide') */
export function louvreBlade(b, o = {}) {
  const w = o.w || 16;
  const c = o.chord || 1.8;
  const t = o.t || c * 0.19;
  const tint = o.tint || 'cream';
  const L = w - 0.36;
  const half = (v) => t * (0.12 + 0.38 * Math.sin(Math.PI * Math.pow(v, 0.8)));
  const n = 6;
  const pt = (i, s) => [s * half(i / n), c * (i / n - 0.5)];
  // two skins so that the outside can wear another colour
  const skin = (s, col) => {
    const prof = [];
    for (let i = 0; i <= n; i++) prof.push(pt(i, s));
    if (s < 0) prof.reverse();
    b.sweep('enamel', { path: [[-L / 2, 0, 0], [0, 0, 0], [L / 2, 0, 0]], profile: prof, crease: 1, tint: col }); // prettier-ignore
  };
  skin(1, tint);
  skin(-1, o.back || 'oxide');
  for (const e of [-1, 1]) {
    b.extrude('enamel', {
      at: [e > 0 ? L / 2 - 0.02 : -L / 2 - 0.04, 0, 0],
      ry: Math.PI / 2,
      shape: [
        ...Array.from({ length: n + 1 }, (_, i) => pt(i, 1).map((v, k) => v * (k ? 1.02 : 1.35))),
        ...Array.from({ length: n + 1 }, (_, i) => pt(n - i, -1).map((v, k) => v * (k ? 1.02 : 1.35))),
      ],
      d: 0.06,
      tint,
      bevel: 0.01,
    });
    b.at({ x: e * (L / 2), rz: (-e * Math.PI) / 2 }, () =>
      b.lathe('steel', { profile: pairs([0.12, 0, 0.12, 0.06, 0.075, 0.08, 0.075, 0.24, 0, 0.24]), seg: 12 }),
    );
  }
  // ribs on the inside, a brass lip along both edges, rivets where the eye lands
  const m = Math.max(2, Math.round(L / 2));
  for (let i = 1; i < m; i++) {
    const x = -L / 2 + (L * i) / m;
    b.box('enamel', { at: [x, -c * 0.43, half(0.5) * 0.92], size: [0.09, c * 0.86, 0.09], tint, bevel: 0.014 });
  }
  for (const y of [-0.24, 0.24]) b.box('enamel', { at: [0, c * y - 0.05, half(0.5 + y) + 0.012], size: [L - 0.1, 0.1, 0.05], tint, bevel: 0.012 });
  for (const y of [-0.5, 0.5]) b.box('brass', { at: [0, c * y - 0.02, 0], size: [L - 0.06, 0.04, t * 0.3], bevel: 0.01 });
  b.box('rubber', { at: [0, -c * 0.5 - 0.05, -0.01], size: [L - 0.1, 0.05, t * 0.16], bevel: 0.01 });
  if (o.rivets !== false)
    for (const y of [-0.4, 0.4])
      rivets(b, spaced([-L / 2 + 0.2, c * y, half(0.5 + y) + 0.002], [L / 2 - 0.2, c * y, half(0.5 + y) + 0.002], 0.5), [0, 0, 1], {
        tint,
        r: 0.026,
      });
}

/** Static frame for one bay of louvres, set into a wall opening. at = bottom centre of the opening, +z into the room.
 *  o: w (16), h (20), blades (12), pier (1.5: width of the piers either side), n (painted number), tint, dial (true) */
export function louvreFrame(b, o) {
  const w = o.w || 16;
  const h = o.h || 20;
  const n = o.blades || 12;
  const P = o.pier ?? 1.5;
  const tint = o.tint || 'oxide';
  b.at(place(o), () => {
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + P / 2);
      // pier: a plated box with a channel for the shafts
      b.box('enamel', { at: [x, 0, 0.15], size: [P, h + 1.2, 1.5], tint, bevel: 0.05, skip: 'y- y+', seg: 2 });
      b.box('iron', { at: [x, 0, 0.15], size: [P + 0.16, 0.7, 1.66], tint: 'ink', bevel: 0.05, skip: 'y-' });
      for (const e of [-1, 1])
        section(b, 'enamel', [x + e * (P / 2 - 0.14), 0.7, 0.92], [x + e * (P / 2 - 0.14), h + 1.1, 0.92], rect(0.16, 0.05), { tint, seg: 2 });
      const lim = Math.min(h, 7);
      for (const e of [-1, 1])
        rivets(b, spaced([x + e * (P / 2 - 0.14), 0.95, 0.946], [x + e * (P / 2 - 0.14), lim, 0.946], 0.36), [0, 0, 1], { tint, r: 0.03 });
      b.wall({ at: [x, 0, 0.15], size: [P, h + 1.2, 1.5] });
      const ix = s * (w / 2 - 0.02);
      for (let i = 0; i < n; i++) {
        const y = (h * (i + 0.5)) / n;
        b.at({ x: ix, y, rz: (s * Math.PI) / 2 }, () =>
          b.lathe('brass', { profile: pairs([0.26, 0, 0.26, 0.03, 0.2, 0.06, 0.14, 0.07, 0.14, 0.12, 0, 0.12]), seg: 12 }),
        );
      }
      // connecting rod that turns them all together
      if (s > 0) {
        strut(b, 'steel', [ix - 0.2, 0.6, 0.74], [ix - 0.2, h - 0.4, 0.74], { w: 0.12, t: 0.05, up: [0, 0, 1], seg: 2 });
        for (let i = 0; i < n; i++)
          b.lathe('brass', {
            at: [ix - 0.2, (h * (i + 0.5)) / n, 0.76],
            rot: [Math.PI / 2, 0, 0],
            profile: pairs([0.09, 0, 0.09, 0.04, 0.05, 0.07, 0, 0.07]),
            seg: 8,
          });
      }
    }
    // head box and sill
    b.box('enamel', { at: [0, h, 0.15], size: [w, 1.2, 1.36], tint, bevel: 0.05, skip: 'y+', seg: 2 });
    b.wall({ at: [0, h, 0.15], size: [w, 1.2, 1.36], noNav: true });
    b.box('steel', { at: [0, -0.02, 0.15], size: [w, 0.05, 1.5], bevel: 0.012 });
    floorDrain(b, { at: [0, 0, 1.25], size: [w - 0.4, 0.5] });
    if (o.n !== undefined) sign(b, String(o.n), { at: [0, h + 0.14, 0.834], h: 0.92, w: 1.5, style: 'paint', px: 90 });
    if (o.dial !== false) swellDial(b, { at: [w / 2 + P / 2, 2.2, 0.95] });
  });
}
/** The openness of a shutter, in the only units Ambry accepts. Static face; the pointer is swellPointer(). at = bottom centre on a wall. */
export function swellDial(b, o) {
  b.at(place(o), () => {
    b.at({ y: 0.45, rx: Math.PI / 2 }, () => {
      b.lathe('brass', { seg: 28, profile: pairs([0.5, 0, 0.5, 0.05, 0.46, 0.09, 0.43, 0.09, 0.42, 0.05]) });
      b.lathe('enamel', { seg: 28, tint: 'ivory', profile: pairs([0.43, 0.04, 0, 0.04]) });
    });
    ['pp', 'p', 'mp', 'mf', 'f', 'ff'].forEach((t, i) => {
      const a = Math.PI * (1.12 - (1.24 * i) / 5);
      sign(b, t, { at: [Math.cos(a) * 0.31, 0.45 + Math.sin(a) * 0.31 - 0.055, 0.041], h: 0.11, w: 0.16, style: 'paint', fg: '#231a10' });
    });
    sign(b, 'SWELL', { at: [0, 0.17, 0.041], h: 0.09, w: 0.3, style: 'paint', fg: '#6a2a24' });
  });
}
/** Model. Pointer for swellDial: origin at its hub (dial at + [0, 0.45, 0.07]), points along +x at 0. Turn it with rotation.z = 3.52 - 3.9 * open. */
export function swellPointer(b) {
  b.extrude('enamel', {
    shape: pairs([-0.1, -0.02, 0.04, -0.018, 0.34, -0.004, 0.34, 0.004, 0.04, 0.018, -0.1, 0.02]),
    d: 0.01,
    tint: 'ink',
    bevel: 0.002,
  });
  b.at({ rx: Math.PI / 2 }, () => b.lathe('brass', { profile: pairs([0.04, 0, 0.04, 0.015, 0.02, 0.03, 0, 0.03]), seg: 12 }));
}

/** Blade angle for an opening t (0..1): upright when shut, sloping down into the room when open, so that light and eyes get through. */
const blade = (t) => -(0.05 + t * 1.3);
const RAYS_V = /* glsl */ `
attribute vec2 aKind; varying vec3 vQ, vV, vN; varying vec2 vK; void main(){ vQ = position; vK = aKind;
vec4 m = modelViewMatrix*vec4(position,1.0); vV = -m.xyz; vN = normalMatrix*normal; gl_Position = projectionMatrix*m; }`;
const RAYS_F = /* glsl */ `
uniform float uOpen, uLag, uN, uPitch, uTan, uReach, uW, uK, uTime; uniform vec3 uColor; varying vec3 vQ, vV, vN; varying vec2 vK;
float s01(float x){ x = clamp(x,0.0,1.0); return x*x*(3.0-2.0*x); }
float pass(float y, float soft){ if (y < 0.0 || y > uN*uPitch) return 0.0; float i = floor(y/uPitch);
float t = s01(uOpen*(1.0+uLag)-uLag*i/uN); float a = .05+t*1.3;
  float hb = uPitch*.535*abs(cos(a)-sin(a)*uTan); float d = abs(y-(i+.5)*uPitch); return smoothstep(hb-soft, hb+soft, d) * step(.004, t); }
void main(){ float d = vQ.z; float soft = .05+d*.012; float y = vQ.y+d*uTan; float side = smoothstep(uW*.5, uW*.5-.25-d*.03, abs(vQ.x+d*.0));
  float T = pass(y, soft)*side; float far = 1.0-smoothstep(.35,1.0,d/uReach); float k;
if (vK.x < .5) k = T*(.35+.65*far)*vK.y; else { float f = abs(dot(normalize(vN),normalize(vV)));
float n = .75+.25*sin(vQ.y*.7+d*.4+uTime*.13)*sin(d*.23-uTime*.09);
k = T*far*vK.y*smoothstep(.02,.5,f)*smoothstep(.5,4.0,length(vV))*n; }
  gl_FragColor = vec4(uColor*k*uK, 1.0); }`;
/** Stripes of low sun on the floor and in the air behind a bay of louvres; they follow the blades. */
function makeRays(L, o, w, h, n) {
  const tan = Math.tan(o.el ?? 0.6);
  const reach = Math.min(o.reach || 60, h / tan);
  const pos = [];
  const nor = [];
  const kind = [];
  const idx = [];
  const quad = (p, nn, k) => {
    const v = pos.length / 3;
    for (const q of p) {
      pos.push(...q);
      nor.push(...nn);
      kind.push(...k);
    }
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  };
  const y = 0.014;
  quad(trios([-w / 2, y, 0.4, w / 2, y, 0.4, w / 2, y, reach, -w / 2, y, reach]), [0, 1, 0], [0, o.floor ?? 0.34]);
  const m = o.sheets ?? 6;
  for (let i = 0; i < m; i++) {
    const x = w * ((i + 0.5) / m - 0.5);
    quad(trios([x, 0, 0.4, x, 0, reach, x, h, reach, x, h, 0.4]), [1, 0, 0], [1, o.air ?? 0.085]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 2));
  g.setIndex(idx);
  const u = { uOpen: 1, uLag: 0, uN: n, uPitch: h / n, uTan: tan, uReach: reach, uW: w, uK: o.k ?? 1 };
  const uniforms = Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }]));
  uniforms.uTime = L.G.engine.mats.time;
  uniforms.uColor = { value: new THREE.Color(o.color ?? 0xffa873) };
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      name: 'rays',
      uniforms,
      vertexShader: RAYS_V,
      fragmentShader: RAYS_F,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  mesh.renderOrder = 7;
  return mesh;
}

/**
 * One moving bay of louvres. Build it after the level has loaded: new LouvreBay(L, { at, ry, w, h, blades, open }) in the same place as its
 * louvreFrame.
 * set(0..1) at once · to(0..1, seconds) glides and resolves · open (current) · onMove(open) · passes shots and sight when more than a third open.
 * o.rays: { color, k, el (height of the light, radians), reach, floor, air, sheets } stripes of light on the floor and in the air, or false.
 * o.dial: [x, y, z] of a swellDial to hang a pointer on (in the bay's frame).
 */
export class LouvreBay {
  constructor(L, o) {
    const w = (this.w = o.w || 16);
    const h = (this.h = o.h || 20);
    const n = (this.n = o.blades || 12);
    this.L = L;
    this.o = o;
    this.open = this.goal = o.open ?? 1;
    this.rate = 0;
    this.lag = o.lag ?? 0.35; // how far the top blade trails the bottom one
    const mats = L.G.engine.mats;
    this.root = new THREE.Group();
    this.root.position.fromArray(o.at);
    this.root.rotation.y = o.ry || 0;
    this.u = mats.actorUniforms();
    const b = new ModelBuilder();
    louvreBlade(b, { w, chord: (h / n) * 1.07, tint: o.tint, back: o.back });
    this.mesh = new THREE.InstancedMesh(b.geometry(), mats.actor(this.u, { weave: false }), n);
    this.mesh.frustumCulled = false;
    this.root.add(this.mesh);
    if (o.dial) {
      const p = new ModelBuilder();
      swellPointer(p);
      this.pointer = new THREE.Mesh(p.geometry(), this.mesh.material);
      this.pointer.position.set(o.dial[0], o.dial[1] + 0.45, o.dial[2] + 0.06);
      this.root.add(this.pointer);
    }
    if (o.rays !== false) this.root.add((this.rays = makeRays(L, o.rays || {}, w - 0.3, h, n)));
    const c = Math.cos(o.ry || 0);
    const s = Math.sin(o.ry || 0);
    this.col = L.phys.addDynamic({
      type: 'box',
      c: [o.at[0], o.at[1] + h / 2, o.at[2]],
      h: [w / 2, h / 2, 0.24],
      ax: [
        [c, 0, -s],
        [0, 1, 0],
        [s, 0, c],
      ],
      surf: 'metal',
    });
    this._m = new THREE.Object3D();
    this._pose();
    L.add(this);
  }
  set(v) {
    this.open = this.goal = clamp(v);
    this.job?.ok();
    this.job = null;
    this._pose();
    return this;
  }
  to(v, sec = 6) {
    this.job?.ok();
    this.goal = clamp(v);
    return new Promise((ok) => (this.job = { from: this.open, to: this.goal, t: 0, sec: Math.max(0.05, sec), ok }));
  }
  _pose() {
    const k = this.lag;
    for (let i = 0; i < this.n; i++) {
      const t = smooth(clamp(this.open * (1 + k) - (k * i) / this.n));
      this._m.position.set(0, (this.h * (i + 0.5)) / this.n, 0);
      this._m.rotation.x = blade(t);
      this._m.updateMatrix();
      this.mesh.setMatrixAt(i, this._m.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.pointer) this.pointer.rotation.z = 3.52 - 3.9 * this.open;
    const thru = this.open > 0.34;
    this.col.see = thru;
    this.col.noShot = thru;
    if (this.rays) {
      this.rays.material.uniforms.uOpen.value = this.open;
      this.rays.material.uniforms.uLag.value = k;
    }
    this.o.onMove?.(this.open);
  }
  update(dt) {
    const j = this.job;
    if (j && dt > 0) {
      j.t += dt;
      this.open = j.from + (j.to - j.from) * smooth(clamp(j.t / j.sec));
      this._pose();
      if (j.t >= j.sec) {
        this.job = null;
        j.ok();
      }
    }
    const p = this.root.position;
    const f = 2.4;
    this.L.light(this.u, p.x + Math.sin(this.root.rotation.y) * f, p.y + this.h * 0.3, p.z + Math.cos(this.root.rotation.y) * f);
  }
  dispose() {
    this.L.phys.remove(this.col);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.pointer?.geometry.dispose();
    this.rays?.geometry.dispose();
    this.rays?.material.dispose();
  }
}

// ---- pressure curtain ----------------------------------------------------------------------------------------------------
const CURTAIN_V = /* glsl */ `
varying vec2 vU; varying vec3 vP, vN; void main(){ vU = uv; vec4 m = modelViewMatrix*vec4(position,1.0); vP = -m.xyz;
vN = normalMatrix*normal; gl_Position = projectionMatrix*m; }`;
const CURTAIN_F = /* glsl */ `
uniform float uTime, uK; uniform vec2 uSize; uniform vec3 uColor; uniform vec4 uHit; varying vec2 vU; varying vec3 vP, vN;
float w(vec2 p, float t){ return sin(p.x*1.7+t*.9+sin(p.y*.8-t*.5)*1.6)*sin(p.y*2.3-t*.7+sin(p.x*.6+t*.3)*1.9); }
void main(){ vec2 p = (vU-.5)*uSize; float t = uTime; float a = w(p*.55,t)*.5+w(p*1.7+7.0,t*1.6)*.3+w(p*4.1,t*2.4)*.2;
  float line = pow(max(1.0-abs(a),0.0),9.0); float fres = pow(1.0-min(abs(dot(normalize(vN),normalize(vP))),1.0),2.2);
  vec2 e = min(vU,1.0-vU)*uSize; float edge = exp(-min(e.x,e.y)*2.4); float d = length(p-uHit.xy); float ring = exp(-(d-uHit.z)*(d-uHit.z)*3.0)*uHit.w;
  vec3 film = .5+.5*cos(6.283*(vec3(0.0,.33,.67)+a*.35+p.y*.03+fres*.8)); vec3 c = mix(uColor, film, .38);
  float k = .010+line*.055+fres*.12+edge*.42+ring*.9; gl_FragColor = vec4(c*k*uK, 1.0); }`;
/** The shimmer that keeps the air in. Additive, one quad, no collider. new PressureCurtain(L, { at (bottom centre), ry, w, h, color, k }).
 *  touch(x, y) sends a ring out from a point in its own plane; k fades it (0 = off). */
export class PressureCurtain {
  constructor(L, o) {
    const w = o.w || 16;
    const h = o.h || 20;
    this.L = L;
    this.h = h;
    const mat = new THREE.ShaderMaterial({
      name: 'curtain',
      uniforms: {
        uTime: L.G.engine.mats.time,
        uK: { value: o.k ?? 1 },
        uSize: { value: new THREE.Vector2(w, h) },
        uColor: { value: new THREE.Color(o.color ?? 0xffb48a) },
        uHit: { value: new THREE.Vector4(0, 0, 0, 0) },
      },
      vertexShader: CURTAIN_V,
      fragmentShader: CURTAIN_F,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.root = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    this.root.position.set(o.at[0], o.at[1] + h / 2, o.at[2]);
    this.root.rotation.y = o.ry || 0;
    this.root.renderOrder = 9;
    this.k = this.goal = o.k ?? 1;
    L.add(this);
  }
  touch(x, y) {
    this.root.material.uniforms.uHit.value.set(x, y - this.h / 2, 0, 1);
  }
  update(dt) {
    const u = this.root.material.uniforms;
    this.k = damp(this.k, this.goal, 3, dt);
    u.uK.value = this.k;
    const q = u.uHit.value;
    q.z += dt * 7;
    q.w = Math.max(0, q.w - dt * 0.6);
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}

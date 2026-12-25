// Lamps for the working decks, and the haze that hangs under them.
import * as THREE from 'three';
import { TAU } from '../../../core/util.js';
import { toColor } from '../../builder.js';
import { pairs, trios, strut } from './common.js';
import { place } from './ironwork.js';

/** High-bay lamp: enamelled steel shade, white inside, on a long rod. at = mouth of the shade.
 *  o: drop (rod length), r (0.42), tint ('bottle'), color, power (16), range (15), spill (0.25: how much goes up and sideways), angle (1.35: half
 *  the cone, radians), soft (0.45), seg (sides of the
 *  shade), group, flicker, light */
export function highbay(b, o) {
  const r = o.r || 0.42;
  const seg = o.seg || (o.lod ? 10 : b.detail ? 20 : 14);
  const c = o.color || 0xffe2bd;
  const [x, y, z] = o.at;
  b.at([x, y, z], () => {
    b.lathe('enamel', {
      tint: o.tint || 'bottle',
      gloss: 0.8,
      seg,
      crease: 0.9,
      profile: o.seg
        ? pairs([r, 0, r * 0.98, r * 0.18, r * 0.72, r * 0.5, r * 0.28, r * 0.93])
        : pairs([r, 0, r * 1.03, 0.012, r * 0.98, r * 0.18, r * 0.72, r * 0.5, r * 0.34, r * 0.72, r * 0.26, r * 0.95]),
    });
    b.lathe('enamel', {
      tint: 'white',
      gloss: 0.6,
      seg,
      crease: 0.9,
      profile: o.seg
        ? pairs([r * 0.24, r * 0.74, r * 0.68, r * 0.47, r, 0])
        : pairs([r * 0.24, r * 0.74, r * 0.68, r * 0.47, r * 0.94, r * 0.16, r * 0.97, 0.004, r, 0]),
    });
    b.lathe('brass', { seg: o.seg ? 8 : 10, profile: pairs([r * 0.28, r * 0.93, r * 0.28, r * 1.02, r * 0.18, r * 1.2, 0.03, r * 1.3]) });
    b.glow('sphere', {
      at: [0, r * 0.02, 0],
      r: r * 0.36,
      tint: c,
      power: o.glow || 6,
      seg: o.lod || o.seg ? 8 : 12,
      rings: o.seg ? 4 : 6,
      group: o.group,
      flicker: o.flicker,
    });
    if (o.drop) {
      b.cyl('iron', { at: [0, r * 1.28, 0], r: 0.018, h: o.drop - r * 1.28, tint: 'soot', seg: 5, caps: false, vseg: 6 });
      b.lathe('iron', { at: [0, o.drop - 0.06, 0], tint: 'soot', profile: pairs([0.02, 0, 0.09, 0.03, 0.1, 0.06]), seg: 8 });
    }
    if (o.light !== false) {
      const p = o.power ?? 16;
      const range = o.range || 15;
      b.light({
        type: 'spot',
        at: [0, -0.05, 0],
        dir: [0, -1, 0],
        angle: o.angle || 1.35,
        soft: o.soft ?? 0.45,
        color: c,
        power: p,
        range,
        size: r,
        clear: r + 0.3,
        group: o.group || 'main',
      });
      const s = o.spill ?? 0.25;
      if (s) b.light({ at: [0, -0.1, 0], color: c, power: p * s, range: range * 0.7, size: r, clear: r + 0.5, group: o.group || 'main' });
    }
  });
}
/** Swan-neck lamp on a wall. at = plate on the wall; reaches out along +z. o: reach (0.55), r (0.2), shade 'cone' | 'globe', tint, power (6), range
 * (8) */
export function swanLamp(b, o) {
  const reach = o.reach || 0.55;
  const r = o.r || 0.2;
  const c = o.color || 0xffe2bd;
  b.at(place(o), () => {
    b.lathe('brass', { rot: [Math.PI / 2, 0, 0], profile: pairs([0.085, 0, 0.085, 0.012, 0.06, 0.03, 0.03, 0.036]), seg: 12 });
    b.tube('brass', {
      path: trios([0, 0, 0.02, 0, 0.04, reach * 0.35, 0, 0.34, reach * 0.62, 0, 0.36, reach, 0, 0.16, reach]),
      r: 0.015,
      bend: 0.13,
      radial: 7,
    });
    b.at([0, 0.02, reach], () => {
      if (o.shade === 'globe') {
        b.glow('sphere', { at: [0, -r, 0], r, tint: c, power: o.glow || 3.4, seg: 14, rings: 8, group: o.group });
        b.lathe('brass', { profile: pairs([r * 0.62, r * 0.76, r * 0.66, r * 0.86, r * 0.3, r * 1.08, 0.02, r * 1.2]), seg: 12 });
      } else {
        b.lathe('enamel', {
          tint: o.tint || 'bottle',
          seg: 14,
          crease: 0.9,
          profile: pairs([r, -0.02, r * 1.03, -0.01, r * 0.5, r * 0.62, r * 0.2, r * 0.86, 0.016, r * 0.95]),
        });
        b.lathe('enamel', { tint: 'white', seg: 14, crease: 0.9, profile: pairs([0.02, r * 0.7, r * 0.46, r * 0.55, r * 0.96, -0.01, r, -0.02]) });
        b.glow('sphere', { at: [0, r * 0.02, 0], r: r * 0.33, tint: c, power: o.glow || 7, seg: 10, rings: 6, group: o.group });
      }
      if (o.light !== false)
        b.light({ at: [0, -r * 0.6, 0.05], color: c, power: o.power ?? 6, range: o.range || 8, size: r, clear: r + 0.35, group: o.group || 'main' });
    });
  });
}
/** Floor uplight that washes a wall or a rib. at = on the floor, throws along +y leaning toward local +z by `lean`. o: power (14), range (12), r
 * (0.16), color */
export function uplight(b, o) {
  const r = o.r || 0.16;
  const c = o.color || 0xffc98a;
  b.at({ ...place(o), rx: o.lean || 0 }, () => {
    b.lathe('iron', {
      tint: 'soot',
      seg: 14,
      profile: pairs([r * 1.1, 0, r * 1.2, 0.04, r * 1.2, 0.13, r * 1.05, 0.15, r * 0.95, 0.15, r * 0.9, 0.11]),
    });
    b.glow('cyl', { at: [0, 0.085, 0], r: r * 0.92, h: 0.03, tint: c, power: o.glow || 5, seg: 14, caps: 'top', group: o.group });
    if (o.light !== false)
      b.light({
        type: 'spot',
        at: [0, 0.2, 0],
        dir: [0, 1, 0],
        angle: o.angle || 0.75,
        soft: 0.3,
        color: c,
        power: o.power ?? 14,
        range: o.range || 12,
        size: r,
        clear: 0.4,
        group: o.group || 'main',
      });
  });
}
/** Theatre flood on a yoke. at = what it stands on; throws along local +z, tipped up by `tilt` (0.7 rad). o: power (60), range (26), angle (0.5),
 * color, r (0.2), tint, light */
export function floodlight(b, o) {
  const r = o.r || 0.2;
  const c = o.color || 0xffd9a6;
  const tint = o.tint || 'ink';
  b.at(place(o), () => {
    b.lathe('iron', { tint, seg: 12, profile: pairs([r * 1.15, 0, r * 1.15, 0.03, r * 0.5, 0.055, 0.03, 0.06]) });
    strut(b, 'iron', [-r * 1.27, 0.07, 0], [r * 1.27, 0.07, 0], { w: 0.05, t: 0.014, tint });
    for (const s of [-1, 1]) {
      strut(b, 'iron', [s * r * 1.27, 0.07, 0], [s * r * 1.27, r * 2.3, 0], { w: 0.05, t: 0.014, up: [s, 0, 0], tint, caps: true });
      b.lathe('brass', {
        at: [s * r * 1.28, r * 2.1, 0],
        rot: [0, 0, -s * (Math.PI / 2)],
        seg: 8,
        profile: pairs([0.03, 0, 0.03, 0.02, 0.018, 0.03, 0, 0.03]),
      });
    }
    b.at({ y: r * 2.1, rx: -(o.tilt ?? 0.7) }, () => {
      b.lathe('iron', {
        rot: [Math.PI / 2, 0, 0],
        tint,
        seg: 16,
        profile: pairs([
          0,
          -r * 1.15,
          r * 0.5,
          -r * 1.1,
          r * 0.92,
          -r * 0.6,
          r,
          -r * 0.2,
          r,
          r * 0.8,
          r * 1.1,
          r * 0.84,
          r * 1.1,
          r * 0.98,
          r * 0.96,
          r * 0.98,
          r * 0.9,
          r * 0.7,
        ]),
      });
      b.glow('cyl', {
        at: [0, 0, r * 0.68],
        rot: [Math.PI / 2, 0, 0],
        r: r * 0.92,
        h: 0.02,
        tint: c,
        power: o.glow || 5,
        seg: 16,
        caps: 'top',
        group: o.group,
      });
      if (o.light !== false)
        b.light({
          type: 'spot',
          at: [0, 0, r * 1.5],
          dir: [0, 0, 1],
          angle: o.angle || 0.5,
          soft: 0.4,
          color: c,
          power: o.power ?? 60,
          range: o.range || 26,
          size: r,
          clear: 0.7,
          group: o.group || 'main',
        });
    });
  });
}
/** Ring of light round something that passes through a roof or floor. at = centre; faces down. o: r (inner), w (0.12), color, power, range */
export function haloRing(b, o) {
  const r = o.r;
  const w = o.w || 0.12;
  const c = o.color || 0xffdba6;
  b.at(place(o), () => {
    b.glow('lathe', { profile: pairs([r, 0.06, r, 0, r + w, 0, r + w, 0.02]), seg: 28, tint: c, power: o.glow || 5, group: o.group });
    if (o.light !== false)
      b.light({
        type: 'spot',
        at: [0, -0.1, 0],
        dir: [0, -1, 0],
        angle: o.angle || 0.62,
        soft: 0.2,
        color: c,
        power: o.power ?? 30,
        range: o.range || 24,
        size: r,
        clear: r + 1.2,
        noShadow: true,
        group: o.group || 'main',
      });
  });
}

// ---- haze -------------------------------------------------------------------------------------------------------
const HAZE_V = /* glsl */ `
attribute vec4 aHaze; varying vec4 vHaze; varying vec3 vN, vV, vP; varying vec3 vCol; attribute vec3 color;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vHaze = aHaze;
vCol = color; vP = position; gl_Position = projectionMatrix * mv; }`;
const HAZE_F = /* glsl */ `
uniform vec3 uMain; uniform float uTime; varying vec4 vHaze; varying vec3 vN, vV, vP; varying vec3 vCol;
float n3(vec3 p){ return .5 + .25*sin(p.x*1.3+p.y*.7+uTime*.11) + .25*sin(p.z*1.7-p.y*.9-uTime*.07); }
void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float near = smoothstep(.4, 3.0, length(vV));
  float a = f*f * vHaze.x * vHaze.y * near * (.75 + .5*n3(vP)); gl_FragColor = vec4(vCol * uMain * a, 1.0); }`;
/** Visible light: soft cones or curtains hanging in the air, one draw call for the whole list. Call it from build(), inside the cell it belongs to.
 *  list: [{ at:[x,y,z] (mouth), r (0.4), r2 (2), h (6), k (0.1 strength), color, dir:[0,-1,0] }] or { quad:[A,B,C,D] fades from AB to CD } */
export function haze(b, L, list) {
  const pos = [];
  const nor = [];
  const col = [];
  const hz = [];
  const idx = [];
  for (const o of list) {
    const c = toColor(o.color ?? 0xffe2bd);
    const k = o.k ?? 0.1;
    if (o.quad) {
      const base = pos.length / 3;
      const P = o.quad.map((p) => b.world(...p));
      const u = P[1].map((v, i) => v - P[0][i]);
      const v = P[3].map((q, i) => q - P[0][i]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      P.forEach((p, i) => {
        pos.push(...p);
        nor.push(...n);
        col.push(...c);
        hz.push(i < 2 ? 1 : 0, k, 0, 0);
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      continue;
    }
    const r = o.r ?? 0.4;
    const r2 = o.r2 ?? 2;
    const h = o.h ?? 6;
    const d = new THREE.Vector3(...(o.dir || [0, -1, 0])).normalize();
    const a = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize();
    const e = d.clone().cross(a);
    const n = 18;
    const rows = 5;
    const base = pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const R = r + (r2 - r) * t;
      for (let i = 0; i <= n; i++) {
        const g = (TAU * i) / n;
        const x = Math.cos(g);
        const y = Math.sin(g);
        const q = [0, 1, 2].map((m) => a.getComponent(m) * x + e.getComponent(m) * y);
        pos.push(...b.world(...[0, 1, 2].map((m) => o.at[m] + q[m] * R + d.getComponent(m) * h * t)));
        nor.push(...b.worldDir(...q));
        col.push(...c);
        hz.push((1 - t) * (1 - t) * Math.min(1, t * 14 + 0.35), k, 0, 0);
      }
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const v = base + j * (n + 1) + i;
        idx.push(v, v + 1, v + n + 2, v, v + n + 2, v + n + 1);
      }
  }
  if (!L.scene || !idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aHaze', new THREE.Float32BufferAttribute(hz, 4));
  g.setIndex(idx);
  const cell = L.cells.get(b.cell);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      name: 'haze',
      uniforms: { uMain: cell.u.uMain, uTime: L.G.engine.mats.time },
      vertexShader: HAZE_V,
      fragmentShader: HAZE_F,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  m.name = `${b.cell}/haze`;
  m.renderOrder = 8;
  cell.group.add(m);
  return m;
}

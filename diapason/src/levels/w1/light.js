// The light of the String Hall.
//
// It is early over the Gap. The sun comes in at the tall windows on the west side, through old green glass, and stands in the dust
// in long slabs that come down on the east deck. The windows on the east side have only a lamp room behind them, and those are
// warm, and so are the lamps. The strings stand between the two and catch both. An alarm changes none of that: it turns the lamps
// down by a third and adds red, so that whoever has to fight in here can see what they are doing.
import * as THREE from 'three';
import * as W from '../../gfx/decks/works.js';
import { toColor } from '../../gfx/builder.js';
import { damp } from '../../core/util.js';
import { H, STRINGS } from './map.js';

const SKY = 0x9cd9d4; // what comes in from the west
const GLASS = 0xcfefe8; // and the panes it comes through
const SUN = 0xe9f6e6; // and the sun itself
const WARM = 0xffc27a;
const PANE = { y: 10.9, h: 9.6, w: 3 };

/** Middles of the windows, along each wall: between the columns, clear of the two doors high up. */
const WEST = [32.2, 26.9, 20, 15, 8.3, 3.3, -3.3, -8.3, -16.2, -20.8, -25.4, -32.2];
const EAST = [32.2, 28.2, 20, 15, 8.3, 3.3, -3.3, -8.3, -15, -20, -26.7, -31.7];
const ENDS = [-12.2, -7.8, -2.3, 2.3, 7.8, 12.2];

/** Which way the sunbeams go: in from the west, down, and a little toward the landing. */
const BEAM = new THREE.Vector3(0.8, -0.585, 0.16).normalize();
const AWAY = 42; // the sun is this far behind the glass: far enough for its light to stay in bars
/** Windows with a blind part of the way down, and how many of their two bars of sun it takes: a strobe has to be read in the shade. */
const BLIND = { '-20.8': 2, '-8.3': 1 };

/** Halfway between every two. Working out the light takes as long as there are lamps, so wherever nobody can tell, one stands for two. */
const pairs = (list) => list.filter((_, i) => i % 2 === 0).map((a, i) => (a + list[i * 2 + 1]) / 2);

/** Everything that shines, for one half of the hall. s: 1 the south, -1 the north. */
export function daylight(b, s) {
  const mine = (z) => z * s > 0;
  WEST.filter(mine).forEach((z, i) => {
    pane(b, { at: [-15, PANE.y, z], ry: Math.PI / 2, seed: i * 0.21 + 0.1, color: GLASS, glow: 4.8 });
    sun(b, z);
  });
  for (const z of pairs(WEST.filter(mine))) sky(b, [-14.5, 15.6, z], [1, -0.45, 0], SKY, 130);
  EAST.filter(mine).forEach((z, i) => pane(b, { at: [15, PANE.y, z], ry: -Math.PI / 2, seed: i * 0.17 + 0.3, color: WARM, glow: 2.5 }));
  for (const z of pairs(EAST.filter(mine))) {
    sky(b, [14.5, 14.8, z], [-1, -0.5, 0], WARM, 68);
    // the lamps on the west deck burn brighter: nobody has the sun over there
    b.light({ type: 'spot', at: [-10.4, 7.4, z], dir: [0, -1, 0], angle: 1.15, soft: 0.4, color: WARM, power: 54, range: 14, size: 0.3, clear: 0.6 });
  }
  for (const x of ENDS) {
    pane(b, { at: [x, PANE.y, s * 35], ry: s > 0 ? Math.PI : 0, seed: x * 0.13 + 2, color: s > 0 ? WARM : GLASS, glow: s > 0 ? 2.5 : 5 });
  }
  for (const x of pairs(ENDS)) sky(b, [x, 15.2, s * 34.5], [0, -0.5, -s], s > 0 ? WARM : SKY, 72);
  walkLamps(b, s);
  climb(b, mine);
  deep(b, s);
  if (s < 0) endWall(b);
}

const pane = (b, o) => W.archLight(b, { ...o, w: PANE.w, h: PANE.h, light: false });
/** The brightness of two windows as a whole. */
const sky = (b, at, dir, color, power) => b.light({ type: 'rect', at, dir, w: 1.5, h: 1.5, color, power, range: 46, size: 0.4, clear: 0.5 });

/** Two bars of sun, one over the other, as tall as the window they come through. */
function sun(b, z) {
  for (const y of [13.5, 17.9].slice(BLIND[z] || 0)) {
    const at = [-15 - BEAM.x * AWAY, y - BEAM.y * AWAY, z - BEAM.z * AWAY];
    b.light({ type: 'spot', at, dir: BEAM.toArray(), angle: 0.042, soft: 0.6, color: SUN, power: 22500, range: 140, size: 0.3, clear: AWAY + 0.7 });
  }
}

/** A lamp on every column over both walkways, so that the rails and whoever is behind them show. The top walk has the windows as well. */
function walkLamps(b, s) {
  for (const z of [4.4, 13.1, 21.9, 30.6])
    for (const e of [-1, 1])
      for (const y of [5, 10])
        b.at({ x: e * 7.42, y: y + 2.7, z: z * s, ry: (-e * Math.PI) / 2 }, () => {
          b.box('enamel', { at: [0, 0.05, 0.24], size: [0.34, 0.05, 0.46], tint: 'bottle', bevel: 0 });
          b.glow('box', { at: [0, -0.02, 0.27], size: [0.2, 0.06, 0.28], tint: WARM, power: 5 });
          if (y === 5)
            b.light({
              type: 'spot',
              at: [0, -0.06, 0.6],
              dir: [0, -1, 0.3],
              angle: 1.2,
              soft: 0.4,
              color: WARM,
              power: 20,
              range: 10,
              size: 0.15,
              clear: 0.35,
            });
        });
}

/** Light that runs up the strings, cold on one side and warm on the other, so that the eye goes up with it. */
function climb(b, mine) {
  for (const [n, x, z, r] of STRINGS) {
    if (!mine(z)) continue;
    // the three that move take their light from the air round them, and so does the strobe beside each: a little goes a long way
    const k = [4, 7, 9].includes(n) ? 0.14 : 1;
    const d = r + 0.75;
    const line = (dx, dz, color, power) =>
      b.light({
        type: 'tube',
        at: [x + dx * d, -1, z + dz * d],
        to: [x + dx * d, H - 1.5, z + dz * d],
        color,
        power: power * k,
        range: 2.7 + r,
        size: 0.1,
        noShadow: true,
      });
    line(-0.9, r > 0.22 ? -0.1 : 0.4, SKY, 100);
    if (r > 0.22) line(0.6, 0.75, WARM, 60);
  }
}

/** Something warm a long way down in the pit. Nobody has been to see what. */
function deep(b, s) {
  for (const z of [8, 20]) b.light({ at: [0, -15, z * s], color: 0xffa858, power: 100, range: 17, size: 0.5, clear: 1 });
}

/** The outside wall: two lamps under the far gantry that wash it from end to end. */
function endWall(b) {
  for (const x of [-7.5, 0, 7.5]) {
    b.box('iron', { at: [x, 9.1, -29.7], size: [0.5, 0.22, 0.3], tint: 'ink', bevel: 0 });
    b.glow('box', { at: [x, 9.04, -29.86], size: [0.4, 0.07, 0.2], tint: WARM, power: 7 });
    b.light({
      type: 'spot',
      at: [x, 8.9, -30.2],
      dir: [0, -0.8, -0.62],
      angle: 0.95,
      soft: 0.4,
      color: WARM,
      power: 54,
      range: 17,
      size: 0.2,
      clear: 0.6,
    });
  }
}

/** Cones of dust under the lamps on the two decks. */
export const lampDust = (s) =>
  [5.83, 17.5, 29.17].flatMap((z) => [-9.6, 9.6].map((x) => ({ at: [x, 7.5, z * s], r: 0.4, r2: 2.5, h: 6.4, k: 0.11, color: WARM })));

// ---- what stands in the air ------------------------------------------------------------------------------------------------

/** The slabs of light: two sheets to a window, across the hall, soft at the edges and thinner toward the floor. One mesh a half. */
export class Shafts {
  constructor(L) {
    this.L = L;
    this.u = { uK: { value: 0.17 }, uT: { value: 0 }, uC: { value: new THREE.Color(...toColor(SUN)) } };
    const m = new THREE.ShaderMaterial({
      name: 'sun in the dust',
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec2 aS; varying vec2 vS; varying vec3 vP; varying float vD;
        void main() { vS = aS; vP = position; vec4 v = modelViewMatrix * vec4(position, 1.0); vD = length(v.xyz); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `
        uniform float uK, uT; uniform vec3 uC; varying vec2 vS; varying vec3 vP; varying float vD;
        void main() {
          float edge = smoothstep(0.0, 0.07, vS.x) * (1.0 - smoothstep(0.93, 1.0, vS.x));
          float bars = 0.72 + 0.28 * smoothstep(0.03, 0.16, abs(fract(vS.x * 9.0) - 0.5)); // the glazing bars, going all the way down
          float fall = mix(1.0, 0.16, smoothstep(0.0, 1.0, vS.y)) * (1.0 - smoothstep(0.86, 1.0, vS.y));
          float dust = 0.74 + 0.26 * sin(vP.x * 0.6 + vP.y * 0.8 + uT * 0.16) * sin(vP.z * 0.9 - vP.y * 0.5 - uT * 0.11);
          float near = smoothstep(1.5, 9.0, vD) * exp(-vD * 0.012);
          gl_FragColor = vec4(uC * (edge * bars * fall * dust * near * uK), 1.0);
        }`,
    });
    this.mats = [m];
    this.roots = [1, -1].map((s) => {
      const g = new THREE.Mesh(sheets(WEST.filter((z) => z * s > 0)), m);
      g.renderOrder = 4;
      g.frustumCulled = false;
      L.cells.get(s > 0 ? 'hall' : 'north').group.add(g);
      return g;
    });
    L.add(this);
  }
  update(dt) {
    this.u.uT.value += dt;
  }
  dispose() {
    for (const r of this.roots) {
      r.removeFromParent();
      r.geometry.dispose();
    }
    this.mats[0].dispose();
  }
}
function sheets(list) {
  const pos = [];
  const at = [];
  const x0 = -14.7;
  const [y0, y1] = [PANE.y + 0.2, PANE.y + PANE.h - 0.5];
  const N = 8;
  const point = (y, v, z) => {
    // down the beam to the deck, or to the far wall if that comes first
    const l = Math.min((y - 0.05) / -BEAM.y, (14.8 - x0) / BEAM.x) * v;
    pos.push(x0 + BEAM.x * l, y + BEAM.y * l, z + BEAM.z * l);
  };
  for (const zm of list)
    for (const dz of [-0.85, 0.85])
      for (let i = 0; i < N; i++) {
        const [a, c] = [i / N, (i + 1) / N];
        for (const [u, v] of [
          [0, a],
          [1, a],
          [1, c],
          [0, a],
          [1, c],
          [0, c],
        ]) {
          // prettier-ignore
          point(y0 + (y1 - y0) * u, v, zm + dz);
          at.push(u, v);
        }
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(at, 2));
  return g;
}

// ---- and an alarm ----------------------------------------------------------------------------------------------------------

/**
 * How much of the lamps an alarm leaves. The game's own red takes two thirds of the light away, which is right for a corridor;
 * in a hall this size it is the dark that kills you. sun: what stands in the air. fog: what is far off fades into this.
 */
const MOODS = {
  green: { hall: 1, rooms: 1, crib: 1, sun: 0.17, fog: [0.125, 0.145, 0.132] },
  amber: { hall: 1.3, rooms: 1.2, crib: 1.4, sun: 0.15, fog: [0.125, 0.117, 0.095] },
  red: { hall: 2.1, rooms: 1.8, crib: 2.6, sun: 0.13, fog: [0.115, 0.086, 0.073] },
};
const HALVES = ['hall', 'north'];

export class Mood {
  constructor(L, W1) {
    this.L = L;
    this.shafts = W1.shafts;
    this.dip = 0; // something has just happened to the mains: 1 is dark
    L.add(this);
    this.update(10);
  }
  update(dt) {
    const { L } = this;
    const m = MOODS[L.alert] || MOODS.green;
    this.dip = damp(this.dip, 0, 0.9, dt);
    for (const c of L.cells.values()) {
      const k = HALVES.includes(c.name) ? m.hall : c.name === 'crib' ? m.crib : c.name === 'tram' ? 1 : m.rooms;
      c.power = k * (1 - this.dip);
    }
    this.shafts.u.uK.value = damp(this.shafts.u.uK.value, m.sun, 3, dt);
    const f = L.scene.fog?.color;
    if (f) [f.r, f.g, f.b] = [damp(f.r, m.fog[0], 3, dt), damp(f.g, m.fog[1], 3, dt), damp(f.b, m.fog[2], 3, dt)];
  }
}

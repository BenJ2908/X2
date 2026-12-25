// The parts of the strike desk that move, and the things people put on it. Shapes only: desk.js hangs them in the room.
// The lyre, the drawstop, the glass and the little door are the ones in src/gfx/decks/front/strike.js, built finer.
import * as THREE from 'three';
import { RigBuilder, occlude } from '../../gfx/guns/rig.js';
import { GUNS, inPart } from '../../gfx/guns.js';
import { strikeCover, strikeDoor, strikeKnob, strikeLever } from '../../gfx/decks/front/strike.js';
import { makeRng } from '../../core/util.js';

const HALF = Math.PI / 2;
const made = new Map();
/** Geometry shared by every desk there will ever be. cell: how coarsely to work out where it shades itself. */
export function shape(key, build, cell = 0.006) {
  let g = made.get(key);
  if (!g) {
    const b = new RigBuilder({ detail: 1 });
    b.skin = null; // nothing here bends
    build(b);
    g = b.geometry();
    if (cell) occlude(g, { cell, power: 0.8 });
    made.set(key, g);
  }
  return g;
}
/** Give the graphics card its memory back. The shapes themselves stay, and go up again if they are wanted. */
export function release() {
  for (const g of made.values()) g.dispose();
}

export const lever = () => shape('lever', strikeLever, 0.008);
export const knob = () =>
  shape('knob', (b) => {
    strikeKnob(b, { out: 0.03 });
    b.cyl('brass', { at: [0, 0, -0.075], rot: [HALF, 0, 0], r: 0.0122, h: 0.08, seg: 16, bevel: 0.002, gloss: 0.7 }); // what comes out of the board
  });
export const cover = () => shape('cover', (b) => strikeCover(b, { glass: false }), 0);
export const door = () => shape('door', strikeDoor);

/** A key for the locks: a ring with a coloured eye. Origin at the lock face, handle up +z. */
export const key = (tint) =>
  shape(`key ${tint}`, (b) => {
    const up = [HALF, 0, 0];
    b.lathe('brass', { rot: up, seg: 14, crease: 0.7, gloss: 0.8, profile: [[0.0076, -0.022], [0.0076, 0.036], [0.0125, 0.039], [0.0125, 0.0455], [0.0088, 0.05], [0.0088, 0.0555], [0.0135, 0.0595], [0.0135, 0.0635], [0.007, 0.069], [0, 0.0695]] }); // prettier-ignore
    // a pointer, so that you can read which way it is turned
    b.at({ z: 0.0225 }, () => b.extrude('brass', { shape: [[0.008, -0.006], [0.044, -0.004], [0.053, 0], [0.044, 0.004], [0.008, 0.006]], d: 0.0035, bevel: 0.001, gloss: 0.8 }));
    b.torus('brass', { at: [0, 0, 0.101], R: 0.0315, r: 0.0058, seg: 30, tubeSeg: 9, gloss: 0.75 });
    for (const s of [-1, 1]) b.torus('brass', { at: [s * 0.0315, 0, 0.0715], R: 0.009, r: 0.0036, seg: 16, tubeSeg: 7 });
    b.cyl('brass', { at: [0, -0.0045, 0.101], r: 0.0165, h: 0.009, seg: 20, bevel: 0.002, gloss: 0.8 });
    for (const s of [-1, 1]) b.cyl('enamel', { at: [0, s > 0 ? 0.0042 : -0.0058, 0.101], r: 0.0132, h: 0.0016, seg: 18, bevel: 0.0006, tint, gloss: 0.4 });
    for (let i = 0; i < 3; i++) b.at({ z: 0.101, ry: (i * Math.PI * 2) / 3 + HALF }, () => b.box('brass', { at: [0.0225, -0.0025, 0], size: [0.016, 0.005, 0.0042], bevel: 0.001 }));
    b.sphere('brass', { at: [0, -0.0058, 0.1385], r: 0.0058, seg: 10, rings: 7 });
  }, 0.004);

/** What hangs on it, so that nobody takes it home. Origin where it is hung; hangs down -y. */
export const fob = (tint) =>
  shape(`fob ${tint}`, (b) => {
    for (let i = 0; i < 7; i++) b.at({ y: -0.004 - i * 0.0056, ry: i % 2 ? HALF : 0, rx: HALF }, () => b.torus('brass', { R: 0.0027, r: 0.0008, seg: 9, tubeSeg: 5 }));
    b.box('enamel', { at: [0, -0.083, 0], size: [0.022, 0.04, 0.0036], bevel: 0.0014, tint, gloss: 0.45 });
    b.box('brass', { at: [0, -0.0845, 0], size: [0.0245, 0.0425, 0.0022], bevel: 0.0008 });
  }, 0);

/** Tone card number i, flat in x and y, middle at the origin, the way in at +x. Every one is punched differently. */
export const card = (i) =>
  shape(`card ${i}`, (b) => {
    const w = 0.095;
    const h = 0.0625;
    const c = 0.018;
    b.extrude('brass', { at: [0, 0, -0.0015], shape: [[-w, -h], [w - c, -h], [w, -h + c], [w, h], [-w, h]], d: 0.003, bevel: 0.0008, gloss: 0.7 });
    const rng = makeRng(`tone card ${i}`);
    for (let x = 0; x < 9; x++)
      for (let y = 0; y < 5; y++)
        if (rng() < 0.42) for (const s of [0.0012, -0.0018]) b.box('iron', { at: [-0.07 + x * 0.0175, -0.0415 + y * 0.019, s], size: [0.0085, 0.0115, 0.0006], tint: 'ink', bevel: 0 });
  }, 0);

/** The tuner's own pitch key, standing on its handle: the bar at the top, the square foot at the origin. */
export const pitchKey = () =>
  shape('pitch key', (b) => {
    b.at({ y: 0.0995, rx: HALF }, () => {
      GUNS.key.body(b);
      const p = GUNS.key.parts.glow;
      inPart(b, GUNS.key.parts, p, () => p.build(b));
    });
  }, 0.0055);

/** The B flat: a tin organ pipe as long as an arm, thick end down. The foot, which is the thin end, points up. */
export const pipe = () =>
  shape('b flat', (b) => {
    const tin = { tint: 0xc9c5b8, gloss: 0.8, seg: 28, crease: 0.5 };
    b.lathe('steel', { ...tin, profile: [[0.0255, 0.05], [0.0255, 0.0015], [0.0285, 0], [0.0288, 0.004], [0.0282, 0.008], [0.0282, 0.43], [0.0288, 0.434], [0.0288, 0.44], [0.0278, 0.444], [0.0085, 0.6], [0.0095, 0.606], [0.007, 0.614], [0.004, 0.612]] }); // prettier-ignore
    b.lathe('brass', { seg: 24, crease: 0.5, gloss: 0.8, profile: [[0.0284, 0.046], [0.0302, 0.048], [0.0302, 0.066], [0.0284, 0.068]] });
    // the mouth, with its flattened lips
    b.box('iron', { at: [0, 0.411, 0.0252], size: [0.034, 0.011, 0.005], tint: 'ink', bevel: 0 });
    b.at({ y: 0.386, z: 0.0262, rx: -0.045 }, () => b.box('steel', { at: [0, 0, 0], size: [0.034, 0.026, 0.004], tint: 0xd6d2c4, bevel: 0.0014, gloss: 0.6 }));
    b.at({ y: 0.4225, z: 0.0262, rx: 0.06 }, () => b.box('steel', { at: [0, 0, 0], size: [0.034, 0.02, 0.004], tint: 0xd6d2c4, bevel: 0.0014, gloss: 0.6 }));
  }, 0.008);

export const cup = () =>
  shape('cup', (b) => {
    const china = { tint: 0xf4efe2, gloss: 0.45, seg: 28, crease: 0.9 };
    b.lathe('enamel', { ...china, profile: [[0, 0.003], [0.024, 0.003], [0.026, 0], [0.034, 0.004], [0.058, 0.0115], [0.0605, 0.0135], [0.058, 0.0142], [0.034, 0.0075], [0, 0.0065]] });
    b.lathe('enamel', { ...china, profile: [[0, 0.0075], [0.017, 0.0075], [0.0185, 0.0068], [0.0205, 0.0085], [0.0285, 0.022], [0.0352, 0.045], [0.0372, 0.0605], [0.0362, 0.0617], [0.0345, 0.0605], [0.0325, 0.045], [0.0255, 0.0235], [0, 0.018]] });
    b.lathe('enamel', { tint: 'bottle', gloss: 0.4, seg: 28, profile: [[0.0361, 0.052], [0.0366, 0.0545]] });
    const P = [];
    for (let i = 0; i <= 8; i++) {
      const a = -1.35 + (i / 8) * 2.75;
      P.push([0.032 + Math.cos(a) * 0.0185, 0.037 + Math.sin(a) * 0.0165, 0]);
    }
    b.tube('enamel', { path: P, r: 0.0031, radial: 7, bend: 0, caps: true, tint: 0xf4efe2, gloss: 0.45 });
  }, 0.004);
export const TEA = { y: 0.0505, r: 0.0334 };

/** A pencil lying along x, middle at the origin, point at +x. */
export const pencil = (tint) =>
  shape(`pencil ${tint}`, (b) => {
    const turn = { rot: [0, 0, -HALF], crease: 0.3 };
    b.lathe('enamel', { ...turn, tint, gloss: 0.8, seg: 6, profile: [[0.0036, -0.078], [0.0036, 0.062]] });
    b.lathe('walnut', { ...turn, tint: 0xd8b98a, gloss: 2, seg: 8, profile: [[0.0036, 0.062], [0.0012, 0.0775]] });
    b.lathe('iron', { ...turn, tint: 'ink', seg: 8, profile: [[0.0012, 0.0775], [0, 0.0825]] });
    b.lathe('brass', { ...turn, seg: 10, profile: [[0, -0.0885], [0.0036, -0.0885], [0.0039, -0.087], [0.0039, -0.078], [0.003, -0.078]] });
  }, 0);

// ---- engraving ----------------------------------------------------------------------------------------------------
const PRINTS = {
  // [x, y, w, h] in the atlas, paper, ink, text, lines
  play: [0, 0, 256, 96, '#d9caa8', '#3a2a1c', 'PLAY'],
  listen: [256, 0, 256, 96, '#d9caa8', '#1f4a3d', 'LISTEN'],
  unuse: [0, 96, 256, 60, '#cdbb93', '#17130f', 'NOT IN USE'],
  stop: [256, 96, 160, 160, '#d9caa8', '#231d17', 'Unison\n60 km'],
};
let atlas = null;
function print() {
  if (atlas) return atlas;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const [u, v, w, h, paper, ink, text] of Object.values(PRINTS)) {
    x.fillStyle = paper;
    x.fillRect(u, v, w, h);
    x.fillStyle = x.strokeStyle = ink;
    const lines = text.split('\n');
    let size = (h * 0.62) / lines.length;
    x.font = `${size}px Federo`;
    size *= Math.min(1, (w * (lines.length > 1 ? 0.66 : 0.84)) / Math.max(...lines.map((l) => x.measureText(l).width)));
    x.font = `${size}px Federo`;
    x.lineWidth = size * 0.05;
    lines.forEach((l, i) => {
      const y = v + h / 2 + (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.04;
      x.fillText(l, u + w / 2, y);
      x.strokeText(l, u + w / 2, y);
    });
  }
  atlas = new THREE.CanvasTexture(c);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  return atlas;
}
/** The material for engraved faces, lit like everything else on the desk. */
export function printMaterial(mats, u) {
  const m = mats.actor(u, { weave: false });
  m.map = print();
  return m;
}
/** Faces cut from the atlas: [{ id, w, h, r (bend it round a bar of this radius lying along x), disc, at, ry }] as one geometry. */
export function faces(list) {
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (const f of list) {
    const [ax, ay, aw, ah] = PRINTS[f.id];
    const base = pos.length / 3;
    const put = (x, y, z, nx, ny, nz, s, t) => {
      e.set(f.rx || 0, f.ry || 0, 0);
      p.set(x, y, z).applyEuler(e);
      n.set(nx, ny, nz).applyEuler(e);
      pos.push(p.x + f.at[0], p.y + f.at[1], p.z + f.at[2]);
      nor.push(n.x, n.y, n.z);
      uv.push((ax + aw * s) / 512, 1 - (ay + ah * (1 - t)) / 256);
    };
    if (f.disc) {
      put(0, 0, 0, 0, 0, 1, 0.5, 0.5);
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        put(Math.cos(a) * f.disc, Math.sin(a) * f.disc, -0.0012, Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.97, 0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2);
        if (i) idx.push(base, base + i, base + i + 1);
      }
      continue;
    }
    const rows = f.r ? 6 : 1;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const a = f.r ? ((t - 0.5) * f.h) / f.r : 0;
      for (const s of [0, 1])
        if (f.r) put((s - 0.5) * f.w, Math.sin(a) * f.r, Math.cos(a) * f.r, 0, Math.sin(a), Math.cos(a), s, t);
        else put((s - 0.5) * f.w, (t - 0.5) * f.h, 0, 0, 0, 1, s, t);
      if (j) idx.push(base + j * 2 - 2, base + j * 2 - 1, base + j * 2 + 1, base + j * 2 - 2, base + j * 2 + 1, base + j * 2);
    }
  }
  const g = new THREE.BufferGeometry();
  const N = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(N * 4).fill(1), 4));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(Array.from({ length: N * 4 }, (_, i) => (i % 4 ? 0 : 0.24)), 4));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** Panes for the glass cover: they add what they reflect and nothing else. */
export function panes() {
  const [w, d, h, i] = [0.12, 0.25, 0.13, 0.03];
  const C = [[-w, 0, 0], [w, 0, 0], [w, 0, d], [-w, 0, d]];
  const T = [[-w + i, h, i], [w - i, h, i], [w - i, h, d - i], [-w + i, h, d - i]];
  const quads = [0, 1, 2, 3].map((k) => [C[(k + 1) % 4], C[k], T[k], T[(k + 1) % 4]]).concat([T]);
  const pos = [];
  const idx = [];
  quads.forEach((q, k) => {
    for (const p of q) pos.push(...p);
    idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

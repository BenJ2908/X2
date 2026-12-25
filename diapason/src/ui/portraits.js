// Small photographs of whoever is speaking, for the card beside the subtitles.
//   portrait(G, who)      -> a cached 192 x 192 canvas, or null when there is no face to show (the tannoy, "Crew")
//   warmPortraits(G, L)   for G.warmers: takes those of a level's photographs that did not come with the game
//   fetchFaces()          fetches the ones that did: call it early
// Each is the real sculpture, lit like a studio picture and taken once with the game's own renderer. Taking them makes shaders
// and waits for the card, so tools/faces.mjs has done it for everybody in the cast; anybody else is taken on the spot.
import * as THREE from 'three';
import { makeBody } from '../actors/bodies.js';
import { ALSO, LOOKS } from '../actors/looks.js';
import { MACHINES } from '../actors/machines.js';
import { CAST } from '../story/cast.js';
import { COLS, FACES } from './faces-list.js';

const SIZE = 192;
const FINE = 2; // taken at twice the size and shrunk, which is all the smoothing it needs
const FOV = 20;
/** What stands behind them. Anybody else gets the colour of their own subtitles, a little darker. */
const PLATES = {
  dunnock: '#6f8f97',
  pell: '#8fc0aa',
  achterberg: '#2f6a66',
  stroud: '#d9c79c',
  ambry: '#7d3428',
  obuya: '#dca544',
  caesura: '#d6a587',
  verger: '#43525a',
  officer: '#34434c',
  timpanist: '#5a5148',
  hush: '#a9b1de',
  stopper: '#a9b1de',
  muffler: '#a9b1de',
  fipple: '#d9a441',
};
/** Turned a little to one side, by looks: + is their left shoulder away from us. */
const TURN = { achterberg: 0.5, stroud: -0.5, ambry: -0.32, obuya: 0.42, fipple: 0.35 };
/** Nobody's face: these are drawn. */
const DRAWN = { forty: badge, mum: letter, post: letter };

const shots = new Map(); // look and seed, or the name of something drawn -> canvas
let studio = null;

/** The picture of a speaker, by the name they have in story/cast.js, or any look. The same canvas every time. */
export function portrait(G, who) {
  if (DRAWN[who]) return keep(who, () => DRAWN[who](who));
  const [look, seed] = sitter(G, who);
  if (!look) return null;
  const key = `${look}|${seed}`;
  if (FACES[key] === undefined) return keep(key, () => take(G, who, look, seed));
  fetchFaces();
  return sheet === false ? keep(key, () => take(G, who, look, seed)) : sheet && keep(key, () => cut(FACES[key]));
}
let sheet = null; // the photographs that came with the game; false if they did not come after all
let coming = null;
export function fetchFaces() {
  if (coming) return coming;
  const img = new Image();
  img.src = './src/ui/faces.jpg'; // from the page, not from this file: packed copies keep it in the same place
  coming = img.decode().then(() => (sheet = img), () => (sheet = false));
  return coming;
}
function cut(i) {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  c.getContext('2d').drawImage(sheet, (i % COLS) * SIZE, Math.floor(i / COLS) * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE);
  return c;
}
/** For tools/faces.mjs: everybody in the cast who has a face, as [name, look and seed]. */
export const sitters = (G) =>
  Object.keys(CAST)
    .filter((w) => !DRAWN[w] && sitter(G, w)[0])
    .map((w) => [w, sitter(G, w).join('|')]);
/** Photograph a level's speakers in advance. The definition may list them as `speakers`; its `crew` are taken too. */
export function warmPortraits(G, L) {
  const all = new Set([...(L.def.speakers || []), ...(L.def.crew || []).map((c) => (typeof c === 'string' ? c : c.look))]);
  for (const who of all) {
    if (!CAST[who]) continue; // somebody without a name says nothing
    try {
      portrait(G, who);
    } catch (e) {
      console.warn('No portrait for', who, e);
    }
  }
  return [];
}
function keep(key, make) {
  if (!shots.has(key)) shots.set(key, make());
  return shots.get(key);
}
/** Who to sit in front of the camera: whoever goes by that name in the level right now, or the one the cast list means. */
function sitter(G, who) {
  const a = G.level?.actors?.find((p) => p.who === who && p.body?.look?.name);
  if (a) return [a.body.look.name, a.body.look.seed];
  if (LOOKS[who] || MACHINES[who]) return [who, 0];
  return ALSO[who] || [null, 0];
}

// ---- the studio ------------------------------------------------------------------------------------------------------
function open() {
  const n = SIZE * FINE;
  const target = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, generateMipmaps: false });
  target.texture.colorSpace = THREE.SRGBColorSpace; // so the card writes the colours a canvas wants
  const wide = document.createElement('canvas');
  wide.width = wide.height = n;
  const g = wide.getContext('2d');
  studio = { target, wide, g, data: g.createImageData(n, n), scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(FOV, 1, 0.05, 20) };
  studio.scene.matrixWorldAutoUpdate = true;
  return studio;
}
function take(G, who, look, seed) {
  const S = studio || open();
  const body = makeBody(G, look, { seed, shadow: false, team: 'crew' });
  try {
    const at = G.engine.camera.position; // near the player, so that nobody saves effort on a distant figure
    const shot = MACHINES[look] ? poseMachine(body, at) : posePerson(body, at, TURN[look]);
    light(body.u);
    S.scene.add(body.root);
    aim(S.camera, at, shot);
    expose(G.engine.renderer, S);
  } finally {
    S.scene.remove(body.root); // machines do not see to that themselves, and would stand in front of the next sitter
    body.dispose();
  }
  return PLATES[look] ? print(S, PLATES[look]) : print(S, CAST[who]?.color || '#c9b98f', 0.8);
}
/** A stand-in for the actor a body expects to belong to. */
function model(at, yaw) {
  const phys = { floor: () => at.y, ray: () => null };
  return { pos: at.clone(), vel: new THREE.Vector3(), yaw, L: { phys, actors: [] }, pace: 1, crouch: 0 };
}

/** Three quarters on, eyes to the camera. Returns { y, span }: the middle of the picture and its height, in metres. */
function posePerson(body, at, turn = 0.4) {
  const a = model(at, Math.PI + turn);
  body.setHeld(null);
  if (body.shield) body.shield.mesh.visible = false; // or that is all there is to see
  body.root.position.copy(at);
  body.root.rotation.y = a.yaw;
  body.life.blinkIn = 99;
  for (let i = 0; i < 45; i++) {
    body.head(_h);
    a.look = _l.set(at.x, _h.y + 0.02, at.z + 2);
    body.update(1 / 30, a);
  }
  body.skin.geometry = body.look.geometry;
  const top = crown(body) - body.eyeH + 0.02;
  const chin = body.eyeH - body.chinH;
  // the face fills most of it, but a tall hat gets its due
  const span = Math.min(top + chin * 2.5, (chin + 0.12) * 3.4);
  body.head(_h);
  return { x: _h.x - at.x, y: _h.y + top - span / 2, z: _h.z - at.z, span };
}
/** Height of the top of the hat, measured on the sculpture. */
function crown(body) {
  body.skin.geometry.computeBoundingBox();
  return Math.min(body.skin.geometry.boundingBox.max.y, body.eyeH + 0.42);
}
function poseMachine(body, at) {
  const a = model(at, Math.PI + 0.35);
  body.root.position.copy(at);
  body.root.rotation.y = a.yaw;
  a.look = _l.set(at.x, at.y + 0.3, at.z + 2);
  for (let i = 0; i < 30; i++) body.update(1 / 30, a);
  body.root.updateMatrixWorld(true);
  const box = _b.makeEmpty();
  // the solid parts only: not its shadow, its steam or its lamp
  body.root.traverse((o) => o.isMesh && o.visible && o.material.name === 'actor' && box.expandByObject(o, true));
  const span = Math.max(box.max.y - box.min.y, box.max.x - box.min.x) * 1.04;
  return { x: (box.max.x + box.min.x) / 2 - at.x, y: (box.max.y + box.min.y) / 2, z: (box.max.z + box.min.z) / 2 - at.z, span };
}
/** One big soft window, high on the left, and a cooler glow from behind. */
function light(u) {
  const k = [0.62, 0.55, 0.46];
  const dir = [-0.34, 0.3, 0.42];
  const [all, ...axes] = u.uSH.value;
  all.set(...k.map((v) => v * 0.78));
  axes.forEach((v, i) => v.set(...k.map((c) => c * dir[i] * 1.5)));
  u.uRim.value.setRGB(0.3, 0.36, 0.42);
  u.uFlash.value.w = 0;
}
function aim(camera, at, { x, y, z, span }) {
  const d = span / 2 / Math.tan((FOV / 2) * (Math.PI / 180));
  camera.position.set(at.x + x, y + 0.02, at.z + z + d);
  camera.lookAt(at.x + x, y, at.z + z);
  camera.updateMatrixWorld();
}
/** One picture, and everything about the renderer put back as it was. */
function expose(r, S) {
  const target = r.getRenderTarget();
  const { autoClear } = r;
  const shadows = r.shadowMap.autoUpdate;
  const alpha = r.getClearAlpha();
  r.getClearColor(_c);
  r.autoClear = true;
  r.shadowMap.autoUpdate = false;
  r.setClearColor(0x000000, 0);
  r.setRenderTarget(S.target);
  r.render(S.scene, S.camera);
  const n = SIZE * FINE;
  S.buf ??= new Uint8Array(n * n * 4);
  r.readRenderTargetPixels(S.target, 0, 0, n, n, S.buf);
  r.setRenderTarget(target);
  r.setClearColor(_c, alpha);
  r.autoClear = autoClear;
  r.shadowMap.autoUpdate = shadows;
}
/** Shrink it onto its plate. The card hands pictures over upside down. */
function print(S, plate, k = 1) {
  const n = SIZE * FINE;
  for (let y = 0; y < n; y++) S.data.data.set(S.buf.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4);
  S.g.putImageData(S.data, 0, 0);
  const [c, g] = card(plate, k);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(S.wide, 0, 0, SIZE, SIZE);
  return c;
}

// ---- things drawn by hand --------------------------------------------------------------------------------------------
/** A fresh plate of one station colour, a touch lighter behind the head. */
function card(colour, k = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d');
  const s = g.createRadialGradient(SIZE * 0.42, SIZE * 0.4, SIZE * 0.1, SIZE * 0.5, SIZE * 0.5, SIZE * 0.75);
  s.addColorStop(0, shade(colour, 1.12 * k));
  s.addColorStop(1, shade(colour, 0.84 * k));
  g.fillStyle = s;
  g.fillRect(0, 0, SIZE, SIZE);
  return [c, g];
}
function shade(colour, k) {
  const n = parseInt(colour.slice(1), 16);
  const f = (s) => Math.min(255, Math.round(((n >> s) & 255) * k));
  return `rgb(${f(16)},${f(8)},${f(0)})`;
}
/** Forty is never seen. What there is of Forty is an enamel badge on an apron strap. */
function badge() {
  const [c, g] = card('#8a4a2c');
  const m = SIZE / 2;
  const disc = (r, colour) => {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(m, m, r, 0, 7);
    g.fill();
  };
  g.shadowColor = 'rgba(20,10,4,.55)';
  g.shadowBlur = 12;
  g.shadowOffsetY = 5;
  disc(78, '#b98a35');
  g.shadowColor = 'transparent';
  disc(73, '#f3ead6');
  disc(66, '#1f5a43');
  disc(61, '#f3ead6');
  // a tuning fork over the number
  g.strokeStyle = '#1f5a43';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(m - 13, 46);
  g.lineTo(m - 13, 64);
  g.arc(m, 64, 13, Math.PI, 0, true);
  g.lineTo(m + 13, 46);
  g.moveTo(m, 78);
  g.lineTo(m, 90);
  g.stroke();
  g.fillStyle = '#17130f';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `400 40px ${titleFont()}`;
  g.fillText('40-117', m, 114, 104);
  g.fillStyle = '#a33b2a';
  g.font = `800 13px ${titleFont()}`;
  g.fillText('TUNER', m, 139);
  return c;
}
const titleFont = () => getComputedStyle(document.documentElement).getPropertyValue('--title').trim() || 'Georgia, serif';

/** Somebody who writes instead: an envelope, stamped. */
function letter(who) {
  const [c, g] = card(who === 'mum' ? '#c4775a' : '#5f7480');
  const [x, y, w, h] = [26, 50, 140, 96];
  g.save();
  g.translate(SIZE / 2, SIZE / 2);
  g.rotate(-0.07);
  g.translate(-SIZE / 2, -SIZE / 2);
  g.shadowColor = 'rgba(20,10,4,.5)';
  g.shadowBlur = 12;
  g.shadowOffsetY = 5;
  g.fillStyle = '#f0e4c8';
  g.fillRect(x, y, w, h);
  g.shadowColor = 'transparent';
  g.strokeStyle = '#c7b48c';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x, y + 1);
  g.lineTo(x + w / 2, y + h * 0.56);
  g.lineTo(x + w, y + 1);
  g.stroke();
  // the stamp has a tuning fork on it, like everything else out here
  g.fillStyle = '#a33b2a';
  g.fillRect(x + w - 36, y + h - 44, 26, 32);
  g.strokeStyle = '#f0e4c8';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x + w - 28, y + h - 38);
  g.lineTo(x + w - 28, y + h - 31);
  g.arc(x + w - 23, y + h - 31, 5, Math.PI, 0, true);
  g.lineTo(x + w - 18, y + h - 38);
  g.moveTo(x + w - 23, y + h - 26);
  g.lineTo(x + w - 23, y + h - 18);
  g.stroke();
  g.strokeStyle = '#6d5c43';
  g.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(x + 16, y + h - 36 + i * 11);
    g.lineTo(x + [66, 78, 50][i], y + h - 36 + i * 11);
    g.stroke();
  }
  g.restore();
  return c;
}

const _h = new THREE.Vector3();
const _l = new THREE.Vector3();
const _c = new THREE.Color();
const _b = new THREE.Box3();

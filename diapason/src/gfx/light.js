// Light worked out in advance. tools/light.mjs does the sums for every finished deck and leaves the answers in light/, a file
// for each deck and kind of machine. Here they are fetched, checked against the room they are meant for, and unpacked. Whatever
// is missing or does not fit is worked out on the spot, as before (bake.js), which takes most of a minute on a slow machine.
//
// The files are honest PNGs, because that is what every web host will carry, but nobody is meant to look at them: the pixels
// are numbers. They are read straight from the file and not by way of a canvas, which may hand back slightly different ones.
import { LIGHT } from './light-list.js';

export const FORMAT = 1;
export const WIDTH = 2048; // pixels to a row
// how finely things are written down: in steps the eye cannot tell apart, since every step not taken is a smaller file
export const DARK = 0.002; // anything below this is black
export const STEP = Math.log(16 / DARK) / 254; // brightness goes up by 3.6 % at a time, in 255 steps
export const TINT = 31; // share of red, green and blue
export const AIM = 16; // which way the light comes from
export const BELL = 24; // alert lamps
export const LEAN = 25; // for the probes: how one-sided the light is, up to 1.6 to either side

/** The file for a deck, or for one version of it. tier: from core/engine.js; machines that build their walls alike share. */
export const lightName = (level, part, tier) => [level, part, tier.light].filter(Boolean).join(' ').replace(/[^a-z0-9]+/gi, '-');

// ---- does it fit? ------------------------------------------------------------------------------------------
const heap = (a) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * (1 + (i % 89) / 89); // the weights notice things changing places
  return s;
};
const flat = (v, out = []) => {
  if (typeof v === 'number') out.push(v);
  else if (typeof v === 'string') for (let i = 0; i < v.length; i++) out.push(v.charCodeAt(i));
  else if (typeof v === 'boolean') out.push(+v);
  else if (v) for (const x of Array.isArray(v) || ArrayBuffer.isView(v) ? v : Object.values(v)) flat(x, out);
  return out;
};
/**
 * What a room is made of and lit by, in a few hundred numbers: enough to notice that somebody has moved a lamp, and deaf to the
 * last digits of a sine, in which browsers differ. job: as given to runBake().
 */
export function gist({ meshes, lights, occ, bounds, ambient, sky, cell, probeStep }) {
  const things = (list) => [list.length, ...list.reduce((s, o) => (s.push(heap(flat(o))), s), [])];
  return {
    n: meshes.map((m) => m.pos.length / 3),
    pos: meshes.map((m) => heap(m.pos)),
    nor: meshes.map((m) => heap(m.nor) / 32767),
    col: meshes.map((m) => heap(m.col) / 255 + heap(m.alb)),
    lamps: things(lights),
    walls: [occ.length, heap(things(occ))],
    rest: flat([bounds, ambient, sky, cell, probeStep]),
  };
}
// How far each may be out: in all, and for every point. Facing and paint are kept as whole numbers, and where one lies exactly
// half way another browser may round it to the other side.
const ROOM = { pos: [0.02, 0], nor: [0.02, 6e-5], col: [0.05, 1e-4], lamps: [0.004, 0], walls: [0.05, 0], rest: [1e-4, 0] };
/** How a room differs from the one a light was made for, in a word, or '' if it does not. */
export function misfit(a, b) {
  if (a.n.length !== b.n.length) return `${a.n.length} surfaces, now ${b.n.length}`;
  const k = a.n.findIndex((n, i) => n !== b.n[i]);
  if (k >= 0) return `surface ${k} has ${a.n[k]} points, now ${b.n[k]}`;
  for (const [what, [room, each]] of Object.entries(ROOM)) {
    if (a[what].length !== b[what].length) return `${what}: another number of them`;
    const j = a[what].findIndex((v, i) => !(Math.abs(v - b[what][i]) <= room + each * (a.n[i] || 0) + Math.abs(v) * 1e-7));
    if (j >= 0) return `${what} ${j}: ${a[what][j].toFixed(4)}, now ${b[what][j].toFixed(4)}`;
  }
  return '';
}

// ---- fetching ----------------------------------------------------------------------------------------------
const coming = new Map(); // file -> the promise of its bytes
const PATIENCE = 15000; // milliseconds; after that, working it out here is no slower than waiting for it

/** Start fetching a deck's light, so that it is there when somebody walks in. Costs nothing to call twice. */
export function aheadLight(name) {
  const file = LIGHT[name];
  if (!file || typeof DecompressionStream !== 'function') return null;
  if (!coming.has(file)) {
    for (const old of [...coming.keys()].slice(0, -1)) coming.delete(old); // nobody is on the way to three places
    const got = fetch(`./light/${file}.png`).then((r) => (r.ok ? r.arrayBuffer() : null));
    coming.set(file, got.catch(() => null));
  }
  return coming.get(file);
}

/** The finished light for a job, in the form runBake() gives it, or null if there is none that fits. */
export async function findLight(name, job) {
  try {
    const wait = aheadLight(name);
    const file = wait && (await Promise.race([wait, new Promise((ok) => setTimeout(ok, PATIENCE, null))]));
    if (!file) return null;
    coming.delete(LIGHT[name]);
    const { head, rows } = await open(file);
    if (head.v !== FORMAT || misfit(head.gist, gist(job))) return null;
    return unpack(head, rows);
  } catch {
    return null; // whatever is the matter with the file, the lamps can still be lit the slow way
  }
}

// ---- unpacking ---------------------------------------------------------------------------------------------
/** The numbers in a PNG file: what is written at the head of them, and the rest. */
export async function open(file) {
  const v = new DataView(file);
  const parts = [];
  for (let at = 8; at + 12 <= file.byteLength; ) {
    const n = v.getUint32(at);
    if (v.getUint32(at + 4) === 0x49444154) parts.push(new Uint8Array(file, at + 8, n)); // 'IDAT'
    at += 12 + n;
  }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  // every row of pixels begins with a byte about filters
  const h = Math.floor(raw.length / (WIDTH + 1));
  const rows = new Uint8Array(h * WIDTH);
  for (let y = 0; y < h; y++) rows.set(raw.subarray(y * (WIDTH + 1) + 1, (y + 1) * (WIDTH + 1)), y * WIDTH);
  const n = new DataView(rows.buffer).getUint32(0, true);
  return { head: JSON.parse(new TextDecoder().decode(rows.subarray(4, 4 + n))), rows: rows.subarray(4 + n) };
}

/** Each number is written as its difference from the one before. */
const undo = (a) => {
  for (let i = 1; i < a.length; i++) a[i] += a[i - 1];
  return a;
};
const LUM = Float32Array.from({ length: 256 }, (_, i) => (i ? DARK * Math.exp((i - 1) * STEP) : 0));

function unpack({ gist: g, grid }, rows) {
  let at = 0;
  const plane = (Kind, n) => undo(new Kind(rows.buffer, rows.byteOffset + (at += n) - n, n));
  const all = g.n.reduce((s, n) => s + n, 0);
  const lum = plane(Uint8Array, all);
  const rgb = [0, 1, 2].map(() => plane(Uint8Array, all));
  const dir = [0, 1, 2].map(() => plane(Int8Array, all));
  const bell = plane(Uint8Array, all);
  // the way the shader wants it: see the end of bake-core.js
  const reach = Uint8Array.from(LUM, (m) => Math.max(1, Math.ceil((m / 16) * 255)));
  const scale = Float32Array.from(LUM, (m, i) => (Math.sqrt((m * 255) / (16 * reach[i])) * 255) / TINT);
  let i = 0;
  const meshes = g.n.map((n) => {
    const L0 = new Uint8Array(n * 4);
    const L1 = new Int8Array(n * 4);
    for (let o = 0; o < n * 4; o += 4, i++) {
      const s = scale[lum[i]];
      for (let c = 0; c < 3; c++) {
        L0[o + c] = rgb[c][i] * s + 0.5;
        L1[o + c] = Math.round((dir[c][i] * 127) / AIM);
      }
      L0[o + 3] = reach[lum[i]];
      L1[o + 3] = (bell[i] * 127) / BELL + 0.5;
    }
    return { L0, L1 };
  });
  const np = grid.nx * grid.ny * grid.nz;
  const ok = plane(Uint8Array, np);
  const pl = plane(Uint8Array, np);
  const pc = [0, 1, 2].map(() => plane(Uint8Array, np));
  const pd = Array.from({ length: 9 }, () => plane(Int8Array, np));
  const pb = plane(Uint8Array, np);
  const sh = new Float32Array(np * 13);
  for (let j = 0; j < np; j++)
    for (let c = 0; c < 3; c++) {
      const v = LUM[pl[j]] * (pc[c][j] / TINT) ** 2;
      sh[j * 13 + c] = v;
      for (let a = 0; a < 3; a++) sh[j * 13 + 3 + a * 3 + c] = (v * 1.6 * pd[a * 3 + c][j]) / LEAN;
      sh[j * 13 + 12] = LUM[pb[j]];
    }
  return { meshes, probes: { sh, ok: ok.slice(), ...grid } };
}

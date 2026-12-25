// Front end for the baker. Light that came with the game is used if it fits (light.js). Otherwise the job is shared between
// workers, or done on the main thread if the browser refuses them.
import * as THREE from 'three';
import { Baker, mergeRad, probeGrid } from './bake-core.js';
import { findLight } from './light.js';

const SEG = 6000; // vertices per unit of work
let team = null;
let broken = false;

class Hand {
  constructor() {
    this.w = new Worker(new URL('./bake.worker.js', import.meta.url), { type: 'module' });
    this.jobs = new Map();
    this.n = 0;
    this.w.onmessage = (e) => {
      const { id, p, out, err } = e.data;
      const j = this.jobs.get(id);
      if (!j) return;
      if (p !== undefined) return j.tick(p);
      this.jobs.delete(id);
      err ? j.no(new Error(err)) : j.ok(out);
    };
    this.w.onerror = (e) => {
      for (const j of this.jobs.values()) j.no(new Error(e.message || 'worker failed to load'));
      this.jobs.clear();
    };
  }
  ask(op, a, tick = () => {}) {
    return new Promise((ok, no) => {
      this.jobs.set(++this.n, { ok, no, tick });
      this.w.postMessage({ op, id: this.n, a });
    });
  }
}
/** Same interface without a worker. */
class Lone {
  async ask(op, a, tick = () => {}) {
    await new Promise((r) => setTimeout(r, 16));
    if (op === 'open') this.b = new Baker(a.job);
    else if (op === 'direct') return this.b.direct(a.segments, tick);
    else if (op === 'probes') return this.b.probes(a.rad, a.k0, a.k1, tick);
    else return this.b.combine(a.ind, a.ok);
  }
}

/**
 * job: { meshes:[{pos,nor,col,alb}], occ, lights, bounds, rays, ambient, sky, cell, probeStep } -> { meshes:[{L0,L1}], probes }
 * name: which finished light to look for first (lightName() in light.js).
 */
export async function runBake(job, onProgress = () => {}, name = '') {
  const shelf = globalThis.keptBakes; // only in test runs: tools/kept.js, tools/light.mjs
  const ready = shelf?.afresh ? null : await findLight(name, job);
  if (ready) return ready;
  const had = await shelf?.find(job);
  if (had) return had;
  const out = await work(job, onProgress);
  shelf?.keep(job, out);
  return out;
}
/** The sums themselves. job.luck: another number gives another grain (tools/light.mjs averages several). */
export async function work(job, onProgress = () => {}) {
  if (!broken && typeof Worker === 'function') {
    try {
      const verts = job.meshes.reduce((s, m) => s + m.pos.length / 3, 0);
      const want = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1, Math.ceil(verts / 25000)));
      team ||= [];
      while (team.length < want) team.push(new Hand());
      return await share(team.slice(0, want), job, onProgress);
    } catch (e) {
      console.warn('Light bake workers unavailable, baking on the main thread.', e);
      broken = true;
      team = null;
    }
  }
  return share([new Lone()], job, onProgress);
}

async function share(hands, job, onProgress) {
  const { meshes, ...rest } = job;
  const n = hands.length;
  const parts = hands.map(() => []);
  const where = hands.map(() => []);
  const load = hands.map(() => 0);
  const segs = [];
  meshes.forEach((m, mi) => {
    const c = m.pos.length / 3;
    for (let a = 0; a < c; a += SEG) segs.push({ mi, a, b: Math.min(c, a + SEG) });
  });
  for (const s of segs) {
    const h = load.indexOf(Math.min(...load));
    const m = meshes[s.mi];
    load[h] += s.b - s.a;
    parts[h].push({
      pos: m.pos.slice(s.a * 3, s.b * 3),
      nor: m.nor.slice(s.a * 4, s.b * 4),
      col: m.col.slice(s.a * 4, s.b * 4),
      alb: m.alb,
      seed: 1234567 + s.mi * 7919 + s.a + (job.luck || 0) * 104729,
    });
    where[h].push(s);
  }
  const prog = new Array(n).fill(0);
  const tick = (h, from, to) => (p) => {
    prog[h] = p;
    onProgress(from + (to - from) * (prog.reduce((x, y) => x + y, 0) / n));
  };
  await Promise.all(hands.map((h) => h.ask('open', { job: rest })));
  const rads = await Promise.all(hands.map((h, i) => h.ask('direct', { segments: parts[i] }, tick(i, 0.03, 0.65))));
  const rad = mergeRad(rads);
  const g = probeGrid(job);
  prog.fill(0);
  const cut = (i) => Math.round((g.nz * i) / n);
  const got = await Promise.all(
    hands.map((h, i) => (cut(i + 1) > cut(i) ? h.ask('probes', { rad, k0: cut(i), k1: cut(i + 1) }, tick(i, 0.65, 0.92)) : null)),
  );
  const np = g.nx * g.ny * g.nz;
  const sh = new Float32Array(np * 13);
  const ind = new Float32Array(np * 12);
  const ok = new Uint8Array(np);
  for (const r of got) {
    if (!r) continue;
    const o = r.k0 * g.nx * g.ny;
    sh.set(r.sh, o * 13);
    ind.set(r.ind, o * 12);
    ok.set(r.ok, o);
  }
  const out = meshes.map((m) => ({ L0: new Uint8Array((m.pos.length / 3) * 4), L1: new Int8Array((m.pos.length / 3) * 4) }));
  const done = await Promise.all(hands.map((h) => h.ask('combine', { ind, ok })));
  done.forEach((list, i) =>
    list.forEach((r, k) => {
      const s = where[i][k];
      out[s.mi].L0.set(r.L0, s.a * 4);
      out[s.mi].L1.set(r.L1, s.a * 4);
    }),
  );
  onProgress(1);
  return { meshes: out, probes: { sh, ok, ...g } };
}

/** Probe grid lookup for moving things. */
export class Probes {
  constructor(d) {
    Object.assign(this, d);
    this.tmp = new Float32Array(13);
  }
  /** Fill a uSH uniform value (4 Vector3) for a world position; returns the alert light level there. */
  sample(x, y, z, sh) {
    const { nx, ny, nz, step, min, ok, tmp } = this,
      src = this.sh;
    tmp.fill(0);
    const fx = (x - min[0]) / step,
      fy = (y - min[1]) / step,
      fz = (z - min[2]) / step,
      i0 = Math.floor(fx),
      j0 = Math.floor(fy),
      k0 = Math.floor(fz);
    let w = 0;
    for (let q = 0; q < 8; q++) {
      const i = Math.min(nx - 1, Math.max(0, i0 + (q & 1))),
        j = Math.min(ny - 1, Math.max(0, j0 + ((q >> 1) & 1))),
        k = Math.min(nz - 1, Math.max(0, k0 + (q >> 2))),
        id = i + nx * (j + ny * k);
      if (!ok[id]) continue;
      const ww = Math.max(0.001, (1 - Math.min(1, Math.abs(fx - i))) * (1 - Math.min(1, Math.abs(fy - j))) * (1 - Math.min(1, Math.abs(fz - k))));
      w += ww;
      for (let c = 0; c < 13; c++) tmp[c] += src[id * 13 + c] * ww;
    }
    if (w > 0) for (let c = 0; c < 13; c++) tmp[c] /= w;
    else {
      tmp[0] = tmp[1] = tmp[2] = 0.15;
    }
    if (sh) for (let v = 0; v < 4; v++) sh[v].set(tmp[v * 3], tmp[v * 3 + 1], tmp[v * 3 + 2]);
    return tmp[12];
  }
}

export function attachBake(mesh, r) {
  mesh.geometry.setAttribute('aL0', new THREE.BufferAttribute(r.L0, 4, true));
  mesh.geometry.setAttribute('aL1', new THREE.BufferAttribute(r.L1, 4, true));
}

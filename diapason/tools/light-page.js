// The half of tools/light.mjs that runs in the page: catches what a level hands to the baker, and writes the answer down.
import { work } from '../src/gfx/bake.js';
import { AIM, BELL, DARK, FORMAT, LEAN, STEP, TINT, gist, lightName } from '../src/gfx/light.js';

const code = (m) => (m <= DARK ? 0 : Math.min(255, 1 + Math.round(Math.log(m / DARK) / STEP)));
const clamp = (v, k) => Math.max(-k, Math.min(k, v));
/** Runs of like numbers pack better as differences. */
const differ = (a) => {
  for (let i = a.length - 1; i > 0; i--) a[i] -= a[i - 1];
  return new Uint8Array(a.buffer, a.byteOffset, a.length);
};

/** Several bakes of the same room, each with its own luck, averaged: the grain goes and the picture stays. */
export class Average {
  constructor(job) {
    this.job = job;
    this.n = 0;
    this.all = job.meshes.reduce((s, m) => s + m.pos.length / 3, 0);
    this.rgb = new Float32Array(this.all * 3);
    this.dir = new Float32Array(this.all * 3);
    this.bell = new Float32Array(this.all);
  }
  add({ meshes, probes }) {
    this.n++;
    let i = 0;
    for (const { L0, L1 } of meshes)
      for (let o = 0; o < L0.length; o += 4, i++) {
        const reach = (L0[o + 3] / 255) * 16;
        const c = [0, 1, 2].map((k) => (L0[o + k] ? ((L0[o + k] + 0.5) / 255) ** 2 * reach : 0)); // the baker rounds down
        const w = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
        for (let k = 0; k < 3; k++) {
          this.rgb[i * 3 + k] += c[k];
          this.dir[i * 3 + k] += (L1[o + k] / 127) * w;
        }
        this.bell[i] += L1[o + 3] / 127;
      }
    if (!this.probes) this.probes = { ...probes, sh: Float32Array.from(probes.sh) };
    else for (let j = 0; j < probes.sh.length; j++) this.probes.sh[j] += probes.sh[j];
  }
  /** Bytes for the file, before they are pressed. note: anything the tool wants to find in it again. */
  bytes(note) {
    const { all, n } = this;
    const lum = new Uint8Array(all);
    const rgb = [0, 1, 2].map(() => new Uint8Array(all));
    const dir = [0, 1, 2].map(() => new Int8Array(all));
    const bell = new Uint8Array(all);
    for (let i = 0; i < all; i++) {
      const c = [0, 1, 2].map((k) => this.rgb[i * 3 + k] / n);
      const m = Math.max(...c);
      const w = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) * n || 1;
      lum[i] = code(m);
      for (let k = 0; k < 3; k++) {
        // black has no colour and comes from nowhere: whatever went before costs least to write
        rgb[k][i] = lum[i] ? Math.round(Math.sqrt(c[k] / m) * TINT) : i ? rgb[k][i - 1] : TINT;
        dir[k][i] = lum[i] ? Math.round(clamp(this.dir[i * 3 + k] / w, 1) * AIM) : i ? dir[k][i - 1] : 0;
      }
      bell[i] = Math.round((this.bell[i] / n) * BELL);
    }
    const { sh, ok, ...grid } = this.probes;
    const np = ok.length;
    const pl = new Uint8Array(np);
    const pc = [0, 1, 2].map(() => new Uint8Array(np));
    const pd = Array.from({ length: 9 }, () => new Int8Array(np));
    const pb = new Uint8Array(np);
    for (let j = 0; j < np; j++) {
      const c = [0, 1, 2].map((k) => Math.max(0, sh[j * 13 + k] / n));
      const m = Math.max(...c);
      pl[j] = code(m);
      pb[j] = code(sh[j * 13 + 12] / n);
      for (let k = 0; k < 3; k++) {
        pc[k][j] = pl[j] ? Math.round(Math.sqrt(c[k] / m) * TINT) : j ? pc[k][j - 1] : TINT;
        for (let a = 0; a < 3; a++) {
          const lean = pc[k][j] ? sh[j * 13 + 3 + a * 3 + k] / n / c[k] / 1.6 : 0;
          pd[a * 3 + k][j] = pl[j] ? Math.round(clamp(lean, 1) * LEAN) : j ? pd[a * 3 + k][j - 1] : 0;
        }
      }
    }
    const round = (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v);
    const head = new TextEncoder().encode(JSON.stringify({ v: FORMAT, ...note, grid, gist: gist(this.job) }, round));
    const parts = [lum, ...rgb, ...dir, bell, ok.slice(), pl, ...pc, ...pd, pb].map(differ);
    const out = new Uint8Array(4 + head.length + parts.reduce((s, p) => s + p.length, 0));
    new DataView(out.buffer).setUint32(0, head.length, true);
    out.set(head, 4);
    let at = 4 + head.length;
    for (const p of parts) (out.set(p, at), (at += p.length));
    return out;
  }
}

/** For page.evaluate(), which only carries text. */
export function text(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(s);
}

/**
 * One deck after another, built only as far as the moment when the lamps are hung.
 *   ways(wanted)        [{ id, beat, save, visiting }], everything players can come to, or every version of the decks named
 *   build(way)       -> { name, gist, lamps } or { error }
 *   bake(luck, note) -> the last one's light as text, from so many bakes
 */
export class Lamps {
  constructor(G) {
    this.G = G;
    G.manual = G.engine.blind = true;
    G.engine.mats.gen.size = 64;
  }
  ways(wanted) {
    const out = [];
    for (const [id, to] of Object.entries(this.G.levels)) {
      if (wanted.length ? !wanted.includes(id) : to.soon) continue;
      delete to.soon;
      for (const way of to.ways?.() || [{}]) out.push({ id, ...way });
    }
    return out;
  }
  async build({ id, beat = null, save, visiting = false }) {
    const { G } = this;
    const kept = JSON.stringify(G.save.data);
    const r = {};
    const STOP = new Error('that is all that was wanted');
    Object.assign(G.save.data, save);
    G.menus.visiting = visiting;
    globalThis.keptBakes = {
      afresh: true,
      find: async (job) => {
        this.job = job;
        const part = G.levels[id].part?.(beat, G) ?? null;
        Object.assign(r, { name: lightName(id, part, G.engine.tier), gist: gist(job), lamps: job.lights.length });
        throw STOP;
      },
      keep() {},
    };
    try {
      await G.goto(id, beat);
      r.error ||= 'it never hung its lamps';
    } catch (e) {
      if (e !== STOP) r.error = String(e?.stack || e).slice(0, 400);
    }
    G.next?.dispose();
    G._leave();
    G.save.data = JSON.parse(kept);
    G.menus.visiting = false;
    return r;
  }
  async bake(luck, note) {
    const sum = new Average(this.job);
    for (let i = 0; i < luck; i++) sum.add(await work({ ...this.job, luck: i }));
    return text(sum.bytes(note));
  }
}

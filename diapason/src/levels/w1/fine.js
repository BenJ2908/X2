// Small things are only worth drawing when you are near them. While the hall is built, every piece too thin or too small to be
// seen across it is noted down, bay by bay; once the light is baked those pieces are cut out of the big meshes and hung up again
// as small ones that share everything with them, and go when the camera is far off. Half of the triangles in the hall are rivets,
// lattice and the undersides of handrails.
import * as THREE from 'three';

/** Is this piece small? Its three sizes, smallest first, in metres. */
const small = (a, b, c) => c < 0.36 || (b < 0.05 && c < 2.6) || (b < 0.085 && c < 0.9);

export class Fine {
  /** bays: how many slices along z between z0 and z1. near: metres from the middle of a slice at which it is drawn. */
  constructor({ z0, z1, bays, near }) {
    Object.assign(this, { z0, z1, bays, near });
    this.runs = new Map(); // 'cell/material' -> [[first index, how many, bay], ...]
  }
  /** Run a builder function and note what is small in it. */
  watch(b, fn) {
    const { runs, z0, z1, bays } = this;
    const begin = b._begin;
    const end = b._end;
    let now = null;
    b._begin = function (mat, o) {
      const k = begin.call(this, mat, o);
      now = { k, mat, v: k.nv, i: k.ni, m: this.L };
      return k;
    };
    b._end = function () {
      end.call(this);
      if (!now || now.k.ni === now.i) return;
      const { k, mat, v, i, m } = now;
      now = null;
      // its size in its own frame, so that a bar that leans is still a bar
      const lo = [1e9, 1e9, 1e9];
      const hi = [-1e9, -1e9, -1e9];
      let z = 0;
      for (let q = v; q < k.nv; q++) {
        const [x, y, w] = [k.pos[q * 3], k.pos[q * 3 + 1], k.pos[q * 3 + 2]];
        z += w;
        for (let a = 0; a < 3; a++) {
          const d = x * m[a * 4] + y * m[a * 4 + 1] + w * m[a * 4 + 2];
          lo[a] = Math.min(lo[a], d);
          hi[a] = Math.max(hi[a], d);
        }
      }
      const s = hi.map((h, a) => h - lo[a]).sort((p, q) => p - q);
      if (!small(...s)) return;
      const bay = Math.max(0, Math.min(bays - 1, Math.floor(((z / (k.nv - v) - z0) / (z1 - z0)) * bays)));
      const key = `${this.cell}/${mat}`;
      const list = runs.get(key) || runs.set(key, []).get(key);
      const last = list.at(-1);
      if (last && last[2] === bay && last[0] + last[1] === i) last[1] += k.ni - i;
      else list.push([i, k.ni - i, bay]);
    };
    try {
      fn();
    } finally {
      delete b._begin;
      delete b._end;
    }
  }
}

// Noise volumes for the dust. Made once on the CPU and shared by everything outside the windows.
import * as THREE from 'three';
import { makeRng } from '../../core/util.js';

/** One octave of tiling value noise, added into `out` with weight `k`. */
function addValue(out, n, per, k, rng) {
  const g = new Float32Array(per * per * per);
  for (let i = 0; i < g.length; i++) g[i] = rng();
  const i0 = new Int32Array(n);
  const i1 = new Int32Array(n);
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / n) * per;
    const f = x - Math.floor(x);
    i0[i] = Math.floor(x) % per;
    i1[i] = (i0[i] + 1) % per;
    w[i] = f * f * f * (f * (f * 6 - 15) + 10);
  }
  let o = 0;
  for (let z = 0; z < n; z++) {
    const za = i0[z] * per * per;
    const zb = i1[z] * per * per;
    const wz = w[z];
    for (let y = 0; y < n; y++) {
      const ya = i0[y] * per;
      const yb = i1[y] * per;
      const wy = w[y];
      for (let x = 0; x < n; x++) {
        const a = i0[x];
        const b = i1[x];
        const wx = w[x];
        const p = g[za + ya + a] + (g[za + ya + b] - g[za + ya + a]) * wx;
        const q = g[za + yb + a] + (g[za + yb + b] - g[za + yb + a]) * wx;
        const r = g[zb + ya + a] + (g[zb + ya + b] - g[zb + ya + a]) * wx;
        const s = g[zb + yb + a] + (g[zb + yb + b] - g[zb + yb + a]) * wx;
        const u = p + (q - p) * wy;
        const v = r + (s - r) * wy;
        out[o++] += (u + (v - u) * wz) * k;
      }
    }
  }
}

/** One octave of tiling cell noise, upside down so every cell is a round puff. */
function addPuffs(out, n, per, k, rng) {
  const px = new Float32Array(per * per * per);
  const py = new Float32Array(px.length);
  const pz = new Float32Array(px.length);
  for (let i = 0; i < px.length; i++) {
    px[i] = rng();
    py[i] = rng();
    pz[i] = rng();
  }
  let o = 0;
  for (let z = 0; z < n; z++) {
    const fz = (z / n) * per;
    const cz = Math.floor(fz);
    for (let y = 0; y < n; y++) {
      const fy = (y / n) * per;
      const cy = Math.floor(fy);
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * per;
        const cx = Math.floor(fx);
        let best = 1.2;
        for (let dz = -1; dz <= 1; dz++) {
          const gz = ((cz + dz + per) % per) * per * per;
          for (let dy = -1; dy <= 1; dy++) {
            const gy = gz + ((cy + dy + per) % per) * per;
            for (let dx = -1; dx <= 1; dx++) {
              const i = gy + ((cx + dx + per) % per);
              const X = cx + dx + px[i] - fx;
              const Y = cy + dy + py[i] - fy;
              const Z = cz + dz + pz[i] - fz;
              const d = X * X + Y * Y + Z * Z;
              if (d < best) best = d;
            }
          }
        }
        out[o++] += Math.max(0, 1 - Math.sqrt(best)) * k;
      }
    }
  }
}

let shared = null;
/** R: big billowy shapes. G: fine puffs. B, A: two unrelated smooth fields for warping and colour. */
export function dustVolume(n = 48) {
  if (shared) return shared;
  const rng = makeRng('dust');
  const N = n * n * n;
  const smooth = new Float32Array(N);
  const puff = new Float32Array(N);
  const fine = new Float32Array(N);
  const a = new Float32Array(N);
  const b = new Float32Array(N);
  addValue(smooth, n, 3, 0.55, rng);
  addValue(smooth, n, 6, 0.28, rng);
  addValue(smooth, n, 12, 0.17, rng);
  addPuffs(puff, n, 4, 0.62, rng);
  addPuffs(puff, n, 8, 0.38, rng);
  addPuffs(fine, n, 8, 0.6, rng);
  addPuffs(fine, n, 14, 0.4, rng);
  for (const [t, s] of [
    [a, 0],
    [b, 1],
  ]) {
    addValue(t, n, 3 + s, 0.5, rng);
    addValue(t, n, 7 + s, 0.3, rng);
    addValue(t, n, 13 + s, 0.2, rng);
  }
  const d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const s = smooth[i];
    const w = puff[i];
    // smooth noise swollen by puffs: keeps the big drift of one and the cauliflower edge of the other
    const v = (s - (1 - w) * 0.55) / (1 - (1 - w) * 0.55);
    d[i * 4] = Math.max(0, Math.min(255, v * 330 + 20));
    d[i * 4 + 1] = Math.max(0, Math.min(255, fine[i] * 330 - 20));
    d[i * 4 + 2] = a[i] * 255;
    d[i * 4 + 3] = b[i] * 255;
  }
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  shared = t;
  return t;
}

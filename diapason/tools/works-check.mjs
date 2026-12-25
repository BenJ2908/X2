// Bench for the working decks: builds a level in Node (no browser), counts triangles, and looks for the usual mistakes.
//   node tools/works-check.mjs [--mod ../tools/worksroom.js] [--tier low|medium|high] [--props] [--planes] [--cells]
//   --props   cost table for every entry in the module's `samples` list
//   --planes  faces of different materials that share a plane and overlap (they would flicker)
//   --wind    triangles whose winding disagrees with their normals (inside out)
import { bench, TIERS } from './works-bench.mjs';

const a = process.argv.slice(2);
const get = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d);
const has = (k) => a.includes('--' + k);
const { ModelBuilder } = await import('../src/gfx/builder.js');
const tierName = get('tier', 'medium');
const tier = TIERS[tierName];

function check(b) {
  let bad = 0;
  for (const [cn, c] of b.cells)
    for (const [mn, k] of c) {
      for (let i = 0; i < k.nv * 3; i++)
        if (!Number.isFinite(k.pos[i])) {
          bad++;
          console.log(`NaN in ${cn}/${mn} at vertex ${Math.floor(i / 3)}`);
          break;
        }
    }
  return bad;
}

/** Width x height x depth of everything built, in metres. */
function size(b) {
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (const c of b.cells.values())
    for (const k of c.values())
      for (let i = 0; i < k.nv * 3; i++) {
        lo[i % 3] = Math.min(lo[i % 3], k.pos[i]);
        hi[i % 3] = Math.max(hi[i % 3], k.pos[i]);
      }
  return hi.map((v, i) => (v - lo[i]).toFixed(1)).join(' x ');
}

/** Triangles that face the other way from their own normals. */
function wind(b) {
  let total = 0;
  for (const [cn, c] of b.cells)
    for (const [mn, k] of c) {
      if (mn === 'mesh' || mn === 'grate') continue;
      const v = new Float32Array(k.nor.length);
      const scale = k.nor instanceof Float32Array ? 1 : 1 / 32767;
      for (let i = 0; i < v.length; i++) v[i] = k.nor[i] * scale;
      const st = k.nor.length / (k.pos.length / 3);
      let n = 0;
      let at = null;
      for (let i = 0; i < k.ni; i += 3) {
        const q = [0, 1, 2].map((e) => k.idx[i + e]);
        const P = q.map((e) => [k.pos[e * 3], k.pos[e * 3 + 1], k.pos[e * 3 + 2]]);
        const u = P[1].map((x, e) => x - P[0][e]);
        const w = P[2].map((x, e) => x - P[0][e]);
        const g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const l = Math.hypot(...g);
        if (l < 1e-7) continue;
        let d = 0;
        for (const e of q) d += v[e * st] * g[0] + v[e * st + 1] * g[1] + v[e * st + 2] * g[2];
        if (d / l / 3 < -0.15) {
          n++;
          at ||= P[0];
        }
      }
      if (n) console.log(`  inside out: ${cn}/${mn} ${n} of ${k.ni / 3}, first near ${at.map((x) => x.toFixed(2)).join(', ')}`);
      total += n;
    }
  return total;
}

/** Pairs of overlapping triangles from different (material, facing) that lie in one plane. */
function planes(b, limit = 40) {
  const cells = new Map();
  const out = new Map();
  for (const [cn, c] of b.cells)
    for (const [mn, k] of c) {
      if (mn === 'decal') continue;
      for (let i = 0; i < k.ni; i += 3) {
        const p = [0, 1, 2].map((q) => [k.pos[k.idx[i + q] * 3], k.pos[k.idx[i + q] * 3 + 1], k.pos[k.idx[i + q] * 3 + 2]]);
        const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]];
        const v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const l = Math.hypot(...n);
        if (l < 0.0012) continue;
        n[0] /= l;
        n[1] /= l;
        n[2] /= l;
        const d = n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2];
        const ax = Math.abs(n[0]) > 0.7 ? 0 : Math.abs(n[1]) > 0.7 ? 1 : 2;
        const t = { mn, cn, p, n, d, ax, col: k.col[k.idx[i] * 4] * 65536 + k.col[k.idx[i] * 4 + 1] * 256 + k.col[k.idx[i] * 4 + 2] };
        const cx = Math.round((p[0][0] + p[1][0] + p[2][0]) / 3 / 1.5);
        const cy = Math.round((p[0][1] + p[1][1] + p[2][1]) / 3 / 1.5);
        const cz = Math.round((p[0][2] + p[1][2] + p[2][2]) / 3 / 1.5);
        for (const e of [Math.floor(d * 500), Math.floor(d * 500) + 1]) {
          const key = `${n.map((q) => Math.round(q * 60)).join(',')}|${e}`;
          for (let x = -1; x <= 1; x++)
            for (let y = -1; y <= 1; y++)
              for (let z = -1; z <= 1; z++) {
                const l2 = cells.get(`${key}|${cx + x},${cy + y},${cz + z}`);
                if (l2) for (const o of l2) if ((o.mn !== mn || o.col !== t.col) && Math.abs(o.d - d) < 0.0012 && overlap(o, t)) note(out, o, t);
              }
          const home = `${key}|${cx},${cy},${cz}`;
          if (!cells.has(home)) cells.set(home, []);
          cells.get(home).push(t);
        }
      }
    }
  const list = [...out.values()].sort((p, q) => q.n - p.n);
  for (const o of list.slice(0, limit)) console.log(`  ${o.what}  x${o.n}  near ${o.at.map((v) => v.toFixed(2)).join(', ')}`);
  return list.length;
}
const note = (out, o, t) => {
  const c = [0, 1, 2].map((k) => (t.p[0][k] + t.p[1][k] + t.p[2][k]) / 3);
  const what = `${o.mn}/${t.mn} facing ${t.n.map((v) => v.toFixed(1)).join(',')}`;
  const key = `${what}|${c.map((v) => Math.round(v / 2)).join()}`;
  const e = out.get(key);
  if (e) e.n++;
  else out.set(key, { what, n: 1, at: c });
};
/** Do two coplanar triangles overlap by more than a sliver? Separating axes in the dominant plane. */
function overlap(s, t) {
  const [i, j] = [
    [1, 2],
    [2, 0],
    [0, 1],
  ][s.ax];
  const A = s.p.map((q) => [q[i], q[j]]);
  const B = t.p.map((q) => [q[i], q[j]]);
  for (const [P] of [[A], [B]])
    for (let e = 0; e < 3; e++) {
      const q = P[e];
      const r = P[(e + 1) % 3];
      const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
      const n = [(r[1] - q[1]) / l, -(r[0] - q[0]) / l];
      const f = (T) => T.map((v) => v[0] * n[0] + v[1] * n[1]);
      const a1 = f(A);
      const b1 = f(B);
      if (Math.min(...a1) > Math.max(...b1) - 0.004 || Math.min(...b1) > Math.max(...a1) - 0.004) return false;
    }
  return true;
}

const mod = await import(new URL(get('mod', '../tools/worksroom.js'), import.meta.url).href);
let bad = 0;
if (has('props')) {
  const list = mod.samples || mod.default.samples || [];
  for (const [name, fn, o] of list) {
    const model = o === true || o?.model;
    const B = model ? new ModelBuilder({ detail: tier.detail }) : bench(tierName).b;
    if (model) B.signs = null;
    fn(B, bench(tierName).L);
    const s = B.stats();
    bad += check(B);
    if (has('wind') && wind(B)) console.log(`  ^ in ${name}`);
    console.log(`${name.padEnd(34)} ${String(s.tris).padStart(7)} tris ${String(s.verts).padStart(7)} verts ${s.colliders} col ${s.lights} lamps  ${size(B)}`);
  }
} else {
  const { b, L } = bench(tierName);
  const t = performance.now();
  mod.default.build(b, L);
  const s = b.stats();
  console.log(`${mod.default.id || 'level'}: ${s.tris} tris, ${s.verts} verts, ${s.meshes} meshes, ${s.colliders} colliders, ${s.lights} lights, ${b.asked.size} signs, built in ${Math.round(performance.now() - t)} ms`);
  if (has('cells'))
    for (const [cn, c] of b.cells)
      console.log(`  ${cn}: ${[...c].map(([m, k]) => `${m} ${Math.round(k.ni / 3)}`).join(', ')}`);
  bad += check(b);
  if (has('wind')) console.log('inside out:', wind(b));
  if (has('planes')) console.log('shared planes:', planes(b));
}
process.exit(bad ? 1 : 0);

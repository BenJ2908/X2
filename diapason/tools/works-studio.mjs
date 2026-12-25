// Contact sheets of props: measures every entry in a module's `samples`, stands them in lit bays, photographs each one.
//   node tools/works-studio.mjs --mod ../tools/works-strings.js --out dir [--only capstan,drum] [--tier low] [--size 640x480]
// samples: [[name, fn(b, L), { model, az, el, dist, y } ]]   az/el = where the camera stands (radians), y = height to stand the prop at
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bench } from './works-bench.mjs';

const a = process.argv.slice(2);
const get = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d);
const file = get('mod', '../tools/worksroom.js');
const out = get('out', '.');
const only = get('only', '').split(',').filter(Boolean);
const { ModelBuilder } = await import('../src/gfx/builder.js');
const { samples } = await import(new URL(file, import.meta.url).href);
mkdirSync(out, { recursive: true });

const layout = [];
const cams = [];
const names = [];
let x = 0;
let prev = 0;
samples.forEach(([name, fn, o = {}], i) => {
  if (only.length && !only.some((k) => name.includes(k))) return;
  const opt = o === true ? { model: true } : o;
  const { b, L } = bench('low');
  const B = opt.model ? new ModelBuilder({ detail: 0 }) : b;
  fn(B, L);
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (const c of B.cells.values())
    for (const k of c.values())
      for (let v = 0; v < k.nv; v++)
        for (let q = 0; q < 3; q++) {
          lo[q] = Math.min(lo[q], k.pos[v * 3 + q]);
          hi[q] = Math.max(hi[q], k.pos[v * 3 + q]);
        }
  const s = [0, 1, 2].map((q) => hi[q] - lo[q]);
  const y = opt.y ?? (lo[1] < -0.02 ? -lo[1] + 0.15 : 0);
  if (layout.length) x += Math.max(4, prev / 2 + s[0] / 2 + 3.4);
  prev = s[0];
  layout.push([i, +x.toFixed(2), +y.toFixed(2), +s[0].toFixed(2), +s[1].toFixed(2), +s[2].toFixed(2), opt.model ? 1 : 0]);
  const c = [x + (lo[0] + hi[0]) / 2, y + (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const az = opt.az ?? 0.55;
  const el = opt.el ?? 0.22;
  const r = Math.hypot(...s) / 2;
  const d = (r / Math.sin((50 * Math.PI) / 360)) * (opt.dist ?? 0.82) + 0.25;
  const e = [c[0] + Math.sin(az) * Math.cos(el) * d, c[1] + Math.sin(el) * d, c[2] + Math.cos(az) * Math.cos(el) * d];
  cams.push('--cam', `${String(i).padStart(2, '0')}:${e.map((v) => v.toFixed(3)).join(',')},${az.toFixed(4)},${(-el).toFixed(4)},50`);
  names.push([String(i).padStart(2, '0'), name, s.map((v) => v.toFixed(2)).join(' x ')]);
});
writeFileSync(`${out}/names.json`, JSON.stringify(names));
const q = new URLSearchParams({ samples: file, layout: JSON.stringify(layout) });
const shot = fileURLToPath(new URL('shot.mjs', import.meta.url));
const r = spawnSync('node', [shot, '--mod', `../tools/works-studio.js?${q}`, '--out', out, '--tier', get('tier', 'low'), '--size', get('size', '640x480'), '--timeout', '50000', ...cams], { encoding: 'utf8' }); // prettier-ignore
console.log(r.stdout.split('\n').filter((l) => !/GPU stall|^\d\d \{/.test(l)).join('\n'), r.stderr); // prettier-ignore
process.exit(r.status);

// Walks a person through a working-deck test level with the real colliders and the player's own footwork, in Node, and says where they get stuck.
//   node tools/works-walk.mjs --mod ../tools/works-strings.js
// The module exports walks: [[name, [[x, y, z] start, [x, z], …], { low: true for a crouch, speed }], …].
import { bench } from './works-bench.mjs';
import { Physics as Phys } from '../src/world/physics.js';

const a = process.argv.slice(2);
const mod = await import(a[a.indexOf('--mod') + 1]);
const { b, L } = bench('low');
mod.default.build(b, L);
const phys = new Phys();
for (const c of b.colliders) phys.add(c);
for (const c of mod.extra?.() || []) phys.add(c);
phys.ready?.();

/** One stride after another, exactly as src/actors/player.js does it. */
function walk(route, o = {}) {
  const [x, y, z] = route[0];
  const pos = { x, y, z };
  const height = o.low ? 1.12 : 1.78;
  const sp = o.speed || (o.low ? 2.1 : 4.3);
  const r = {};
  const dt = 1 / 60;
  let vy = 0;
  let was = true;
  let high = y;
  for (let i = 1; i < route.length; i++) {
    const [tx, tz] = route[i];
    let t = 0;
    let best = 1e9;
    let stale = 0;
    for (;;) {
      const [dx, dz] = [tx - pos.x, tz - pos.z];
      const d = Math.hypot(dx, dz);
      if (d < 0.12) break;
      if (d < best - 0.01) [best, stale] = [d, 0];
      else stale += dt;
      if (stale > 1.2 || t > 60) return { ok: false, at: i, pos, on: r.on, high };
      t += dt;
      vy = Math.max(-26, vy - 14.5 * dt);
      let ground = false;
      const n = Math.max(1, Math.ceil((Math.hypot(sp, vy) * dt) / 0.18));
      for (let k = 0; k < n; k++) {
        pos.x += ((dx / d) * Math.min(sp, d / dt) * dt) / n;
        pos.z += ((dz / d) * Math.min(sp, d / dt) * dt) / n;
        pos.y += (vy * dt) / n;
        phys.resolve(pos, 0.36, height, r);
        if (r.ground) {
          ground = true;
          if (vy < 0) vy = 0;
        }
        if (was && !ground && vy <= 0.01) {
          const f = phys.floor(pos.x, pos.z, pos.y + 0.3, 0.7);
          if (f !== null && pos.y - f < 0.36 && pos.y - f > -0.3) {
            pos.y = f;
            ground = true;
            vy = 0;
          }
        }
      }
      was = ground;
      high = Math.max(high, pos.y);
      if (pos.y < -40) return { ok: false, at: i, pos, fell: true, high };
    }
  }
  return { ok: true, pos, high };
}
let bad = 0;
for (const [name, route, o] of mod.walks || []) {
  const q = walk(route, o);
  const p = [q.pos.x, q.pos.y, q.pos.z].map((v) => v.toFixed(2)).join(', ');
  if (!q.ok) bad++;
  const c = q.on ? ` against a box at ${q.on.c.map((v) => v.toFixed(2)).join(', ')} half ${(q.on.h || [q.on.r, q.on.hh]).map((v) => v.toFixed(2)).join(', ')}` : '';
  console.log(`${q.ok ? 'ok   ' : 'STUCK'} ${name}: ${q.ok ? 'arrived' : q.fell ? 'fell' : `before point ${q.at}`} at ${p}, highest ${q.high.toFixed(2)}${q.ok ? '' : c}`);
}
process.exit(bad ? 1 : 0);

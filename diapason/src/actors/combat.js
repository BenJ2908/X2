// Everything that hurts anything goes through here: instant shots, moving shots, blasts and rings.
// Visuals and sounds are asked for by name from G.fx and G.audio; this file only decides what got hit.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { HIT } from '../world/physics.js';

const V = () => new THREE.Vector3();
/** Who shoots at whom unless a level says otherwise. */
const DEFAULT_HOSTILE = [
  ['quiet', 'player'],
  ['quiet', 'crew'],
  ['quiet', 'verger'],
];

export class Combat {
  constructor(G) {
    this.G = G;
    this.shots = []; // moving shots, drawn by fx
    this.wars = new Set();
    this.reset();
  }

  reset() {
    this.shots.length = 0;
    this.wars.clear();
    for (const [a, b] of DEFAULT_HOSTILE) this.setHostile(a, b, true);
  }
  setHostile(a, b, on = true) {
    for (const k of [`${a}>${b}`, `${b}>${a}`]) on ? this.wars.add(k) : this.wars.delete(k);
  }
  hostile(a, b) {
    return this.wars.has(`${a}>${b}`);
  }

  /**
   * First thing along a ray. o: { max, team, ignore, mask, actors }
   * With `team`, only things hostile to that team (and scenery) stop the ray.
   * Returns { t, x, y, z, nx, ny, nz, actor?, player?, target?, part?, c?, surf } or null.
   */
  trace(p, d, o = {}) {
    const L = this.G.level;
    const max = o.max ?? 120;
    const w = L.phys.ray(p.x, p.y, p.z, d.x, d.y, d.z, max, o.mask ?? HIT.SHOT);
    let best = w ? w.t : max;
    let hit = w ? { t: w.t, x: w.x, y: w.y, z: w.z, nx: w.nx, ny: w.ny, nz: w.nz, c: w.c, surf: w.c.surf || 'metal', target: w.c.target } : null; // a solid thing may be breakable: see hitTarget
    if (o.actors !== false) {
      for (const a of L.actors) {
        if (a.down || a.dead || a === o.ignore || a.ghost) continue;
        if (o.team && !this.hostile(o.team, a.team)) continue;
        const h = a.rayHit(p, d, best);
        if (h && h.t < best) {
          best = h.t;
          hit = { ...h, actor: a, surf: a.surf || 'cloth' };
        }
      }
      for (const g of L.targets) {
        if (g.off || (o.team && g.team && !this.hostile(o.team, g.team))) continue;
        const h = rayTarget(g, p, d, best);
        if (h && h.t < best) {
          best = h.t;
          hit = { ...h, target: g, surf: g.surf || 'metal' };
        }
      }
      const P = this.G.player;
      if (o.team && this.hostile(o.team, 'player') && P.active && !P.dead && o.ignore !== P) {
        const h = rayCapsule(P.pos, P.radius, P.height, p, d, best);
        if (h && h.t < best) {
          best = h.t;
          hit = { ...h, player: P, part: h.y > P.pos.y + P.height - 0.3 ? 'head' : 'body', surf: 'cloth' };
        }
      }
    }
    if (hit) {
      hit.x = p.x + d.x * best;
      hit.y = p.y + d.y * best;
      hit.z = p.z + d.z * best;
    }
    return hit;
  }

  /**
   * Instant shot. o: { from, dir, team, by, dmg, range, spread (radians), falloff:[near,far,minFraction], kind, push, pierce, muzzle }
   * `muzzle` is where the tracer is drawn from (defaults to `from`). Returns the last hit (or null).
   */
  shoot(o) {
    const d = o.dir.clone();
    if (o.spread) spread(d, o.spread);
    let from = o.from.clone();
    let left = o.range ?? 90;
    let hit = null;
    let n = (o.pierce || 0) + 1;
    let ignore = o.by;
    const end = V();
    while (n-- > 0) {
      hit = this.trace(from, d, { max: left, team: o.team, ignore });
      if (!hit) break;
      end.set(hit.x, hit.y, hit.z);
      const dist = end.distanceTo(o.from);
      let k = 1;
      if (o.falloff) k = 1 - (1 - o.falloff[2]) * clamp((dist - o.falloff[0]) / (o.falloff[1] - o.falloff[0]));
      this.land(hit, { dmg: o.dmg * k, dir: d, by: o.by, team: o.team, kind: o.kind || 'tone', push: o.push || 0, from: o.from, crit: o.crit });
      if (!hit.actor || n <= 0) break;
      ignore = hit.actor;
      from = end.clone().addScaledVector(d, 0.3);
      left -= hit.t + 0.3;
    }
    if (!hit) end.copy(o.from).addScaledVector(d, o.range ?? 90);
    this.G.fx?.tracer?.(o.muzzle || o.from, end, o.kind || 'tone', o.look);
    this._nearMiss(o, d, end);
    return hit;
  }

  /** Let the player hear shots that go past their head. */
  _nearMiss(o, d, end) {
    const P = this.G.player;
    if (o.team === 'player' || !P.active || P.dead) return;
    const ex = P.eye.x - o.from.x;
    const ey = P.eye.y - o.from.y;
    const ez = P.eye.z - o.from.z;
    const t = ex * d.x + ey * d.y + ez * d.z;
    if (t < 1 || t > end.distanceTo(o.from)) return;
    const m = Math.hypot(ex - d.x * t, ey - d.y * t, ez - d.z * t);
    if (m < 1.4) this.G.audio?.at?.('whiz', { x: P.eye.x + (d.x * t - ex), y: P.eye.y, z: P.eye.z + (d.z * t - ez) }, { vol: 1 - m / 1.6 });
  }

  /**
   * Moving shot. o: { from, dir, speed, dmg, team, by, kind, r, gravity, life, bounce, blast:{r,dmg,push}, homing, target, look, onHit(hit,shot), onEnd(shot) }
   * fx draws every entry of `shots` each frame using `kind` and `look`.
   */
  fire(o) {
    const d = o.dir.clone();
    if (o.spread) spread(d, o.spread);
    const s = {
      r: 0.08,
      gravity: 0,
      life: 4,
      bounce: 0,
      kind: 'tone',
      push: 0,
      ...o,
      pos: o.from.clone(),
      prev: o.from.clone(),
      vel: d.multiplyScalar(o.speed || 40),
      age: 0,
      dead: false,
    };
    this.shots.push(s);
    return s;
  }

  update(dt) {
    const L = this.G.level;
    if (!L) return;
    const d = this._d || (this._d = V());
    for (const s of this.shots) {
      s.age += dt;
      if (s.age > s.life) {
        this._end(s, null);
        continue;
      }
      if (s.homing && s.target && !s.target.down && !s.target.dead) {
        const q = s.target.eye || s.target.center?.() || s.target.pos;
        const sp = s.vel.length();
        d.set(q.x - s.pos.x, q.y - s.pos.y, q.z - s.pos.z)
          .normalize()
          .multiplyScalar(sp);
        s.vel.lerp(d, clamp(s.homing * dt)).setLength(sp);
      }
      s.vel.y -= s.gravity * dt;
      s.prev.copy(s.pos);
      const len = s.vel.length() * dt;
      if (len < 1e-6) continue;
      d.copy(s.vel).normalize();
      const hit = this.trace(s.pos, d, { max: len + s.r, team: s.team, ignore: s.by });
      if (!hit) {
        s.pos.addScaledVector(d, len);
        s.onFly?.(s, dt);
        continue;
      }
      s.pos.set(hit.x - d.x * s.r, hit.y - d.y * s.r, hit.z - d.z * s.r);
      if (s.bounce > 0 && !hit.actor && !hit.player && !hit.target) {
        s.bounce--;
        const k = s.vel.x * hit.nx + s.vel.y * hit.ny + s.vel.z * hit.nz;
        s.vel.set(s.vel.x - 2 * k * hit.nx, s.vel.y - 2 * k * hit.ny, s.vel.z - 2 * k * hit.nz).multiplyScalar(s.restitution ?? 0.45);
        s.onBounce?.(hit, s);
        continue;
      }
      this._end(s, hit, d);
    }
    if (this.shots.some((s) => s.dead)) this.shots = this.shots.filter((s) => !s.dead);
  }

  _end(s, hit, d) {
    s.dead = true;
    if (hit) {
      if (s.onHit?.(hit, s) === false) return;
      if (s.dmg) this.land(hit, { dmg: s.dmg, dir: d.clone(), by: s.by, team: s.team, kind: s.kind, push: s.push, from: s.from });
      else this.G.fx?.impact?.(hit, s.kind);
    }
    if (s.blast) this.blast({ at: s.pos, team: s.team, by: s.by, kind: s.kind, ...s.blast });
    s.onEnd?.(s, hit);
  }

  /** Apply a shot that has already found its mark. */
  land(hit, o) {
    const G = this.G;
    const at = { x: hit.x, y: hit.y, z: hit.z };
    const h = { ...o, at, nx: hit.nx, ny: hit.ny, nz: hit.nz, part: hit.part };
    if (hit.actor) {
      const was = hit.actor.down;
      const done = hit.actor.hurt(h);
      if (o.team === 'player' && o.by === G.player) {
        const st = G.save.data.stats;
        st.hits++;
        G.events.emit('hit', { actor: hit.actor, part: hit.part, dmg: done, kill: !was && hit.actor.down });
      }
    } else if (hit.player) hit.player.hurt(h);
    else if (hit.target) hitTarget(G, hit.target, h);
    G.fx?.impact?.(hit, o.kind);
    if (!hit.actor && !hit.player) G.audio?.at?.('impact_' + (hit.surf || 'metal'), at, { vol: 0.7 });
  }

  /** Radial damage. o: { at, r, dmg, team, by, push, kind, quiet, self (fraction applied to the thrower) } */
  blast(o) {
    const G = this.G;
    const L = G.level;
    const at = { x: o.at.x, y: o.at.y, z: o.at.z };
    if (!o.quiet) {
      G.fx?.burst?.(o.kind || 'blast', at, { r: o.r });
      G.audio?.at?.(o.sound || 'blast', at, {});
    }
    const reach = (q, h) => {
      const x = q.x - at.x;
      const y = q.y + h * 0.5 - at.y;
      const z = q.z - at.z;
      const dist = Math.hypot(x, y, z);
      if (dist > o.r) return null;
      if (dist > 0.8 && !L.phys.sees(at.x, at.y + 0.15, at.z, q.x, q.y + h * 0.6, q.z)) return null;
      return { k: 1 - Math.pow(dist / o.r, 1.4), dir: new THREE.Vector3(x, y + 0.6, z).normalize() };
    };
    for (const a of [...L.actors]) {
      if (a.down || a.dead || a.ghost || (o.team && a !== o.by && !this.hostile(o.team, a.team)) || a === o.by) continue;
      const k = reach(a.pos, a.height);
      if (!k) continue;
      a.hurt({
        dmg: o.dmg * k.k,
        dir: k.dir,
        by: o.by,
        team: o.team,
        kind: o.kind || 'blast',
        push: (o.push ?? 6) * k.k,
        from: at,
        at: a.center(),
        part: 'body',
        blast: true,
      });
      if (o.by === G.player) G.events.emit('hit', { actor: a, part: 'body', dmg: o.dmg * k.k, kill: a.down });
    }
    for (const g of [...L.targets]) {
      if (g.off || (o.team && g.team && !this.hostile(o.team, g.team))) continue;
      const q = g.pos;
      if (Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z) < o.r)
        hitTarget(G, g, { dmg: o.dmg * 0.8, kind: o.kind || 'blast', by: o.by, team: o.team, at: q, from: at });
    }
    const P = G.player;
    const mine = o.by === P;
    if (P.active && !P.dead && (mine || !o.team || this.hostile(o.team, 'player'))) {
      const k = reach(P.pos, P.height);
      if (k) {
        P.hurt({ dmg: o.dmg * k.k * (mine ? (o.self ?? 0.35) : 1), from: at, kind: 'blast' });
        P.vel.addScaledVector(k.dir, (o.push ?? 6) * k.k * 0.6);
      }
    }
    const far = Math.hypot(P.pos.x - at.x, P.pos.y - at.y, P.pos.z - at.z);
    if (P.active) P.shake(clamp(1.1 - far / (o.r * 4)) * 0.7);
  }
}

/** Damage a breakable: { pos, r | box:[hx,hy,hz], hp, team, onHit(h,g), onBreak(h,g), surf, off } */
export function hitTarget(G, g, h) {
  if (g.off) return;
  g.onHit?.(h, g);
  if (g.hp === undefined) return;
  g.hp -= h.dmg;
  if (h.by === G.player) G.events.emit('hit', { target: g, dmg: h.dmg, kill: g.hp <= 0 });
  if (g.hp <= 0) {
    g.off = true;
    if (h.by === G.player) G.save.data.stats.breaks = (G.save.data.stats.breaks || 0) + 1;
    g.onBreak?.(h, g);
  }
}

/** Scatter a unit vector inside a cone. */
export function spread(d, a) {
  const r = Math.sqrt(Math.random()) * a;
  const t = Math.random() * 6.2832;
  const ux = Math.abs(d.y) < 0.95 ? 0 : 1;
  const uy = 1 - ux;
  const rx = uy * d.z;
  const ry = -ux * d.z;
  const rz = ux * d.y - uy * d.x;
  const l = Math.hypot(rx, ry, rz) || 1;
  const X = rx / l;
  const Y = ry / l;
  const Z = rz / l;
  const vx = d.y * Z - d.z * Y;
  const vy = d.z * X - d.x * Z;
  const vz = d.x * Y - d.y * X;
  const c = Math.cos(t) * r;
  const s = Math.sin(t) * r;
  d.x += X * c + vx * s;
  d.y += Y * c + vy * s;
  d.z += Z * c + vz * s;
  return d.normalize();
}

/** Ray against an upright capsule standing on `pos`. */
export function rayCapsule(pos, r, h, o, d, max) {
  const x = o.x - pos.x;
  const z = o.z - pos.z;
  const a = d.x * d.x + d.z * d.z;
  const b = x * d.x + z * d.z;
  const c = x * x + z * z - r * r;
  let t = -1;
  if (a > 1e-9) {
    const D = b * b - a * c;
    if (D < 0) return null;
    t = (-b - Math.sqrt(D)) / a;
    if (t < 0) t = c < 0 ? 0 : -1;
  } else if (c < 0) t = 0;
  if (t < 0 || t > max) return null;
  let y = o.y + d.y * t - pos.y;
  if (y < 0 || y > h) {
    if (Math.abs(d.y) < 1e-6) return null;
    const cap = y > h ? h : 0;
    const t2 = (pos.y + cap - o.y) / d.y;
    if (t2 < 0 || t2 > max) return null;
    const px = x + d.x * t2;
    const pz = z + d.z * t2;
    if (px * px + pz * pz > r * r) return null;
    t = t2;
    y = cap;
    return { t, x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t, nx: 0, ny: cap ? 1 : -1, nz: 0 };
  }
  const nx = (x + d.x * t) / r;
  const nz = (z + d.z * t) / r;
  return { t, x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t, nx, ny: 0, nz };
}

/** Ray against a sphere. */
export function raySphere(cx, cy, cz, r, o, d, max) {
  const x = o.x - cx;
  const y = o.y - cy;
  const z = o.z - cz;
  const b = x * d.x + y * d.y + z * d.z;
  const c = x * x + y * y + z * z - r * r;
  const D = b * b - c;
  if (D < 0) return null;
  let t = -b - Math.sqrt(D);
  if (t < 0) t = c < 0 ? 0 : -1;
  if (t < 0 || t > max) return null;
  return { t, x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t, nx: (x + d.x * t) / r, ny: (y + d.y * t) / r, nz: (z + d.z * t) / r };
}

function rayTarget(g, o, d, max) {
  if (!g.box) return raySphere(g.pos.x, g.pos.y, g.pos.z, g.r || 0.4, o, d, max);
  let t0 = 0;
  let t1 = max;
  let n = [0, 0, 0];
  const O = [o.x - g.pos.x, o.y - g.pos.y, o.z - g.pos.z];
  const D = [d.x, d.y, d.z];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(D[i]) < 1e-8) {
      if (Math.abs(O[i]) > g.box[i]) return null;
      continue;
    }
    let a = (-g.box[i] - O[i]) / D[i];
    let b = (g.box[i] - O[i]) / D[i];
    let s = -1;
    if (a > b) {
      [a, b] = [b, a];
      s = 1;
    }
    if (a > t0) {
      t0 = a;
      n = [0, 0, 0];
      n[i] = s;
    }
    t1 = Math.min(t1, b);
    if (t0 > t1) return null;
  }
  return { t: t0, x: o.x + d.x * t0, y: o.y + d.y * t0, z: o.z + d.z * t0, nx: n[0], ny: n[1], nz: n[2] };
}

// Things that hurt without being a bullet: thrown charges, mortar shells, shock waves, cones of air, flashes.
// Each shows where it is going to be before it is there. They live in the mind (mind.hazard) and outlast whoever made them.
import * as THREE from 'three';
import { clamp, remap, angleDelta } from '../../core/util.js';
import { HIT } from '../../world/physics.js';
import { TEAL, EMBER } from './tells.js';

const _from = new THREE.Vector3();
const _dir = new THREE.Vector3();

const colorOf = (e) => (e.team === 'verger' || e.team === 'station' ? EMBER : TEAL);
const gap = (at, p) => Math.hypot(p.x - at.x, p.z - at.z);

/** Everyone who may be hurt by `by`: fn(target, isPlayer). */
export function each(G, team, by, fn) {
  const P = G.player;
  if (P.active && !P.dead && G.combat.hostile(team, 'player')) fn(P, true);
  for (const a of [...G.level.actors]) if (a !== by && !a.down && !a.dead && !a.ghost && G.combat.hostile(team, a.team)) fn(a, false);
}
/** Hurt and shove one target, away from `at`. up: metres a second off the floor. */
export function strike(G, t, o) {
  const x = t.pos.x - o.at.x;
  const z = t.pos.z - o.at.z;
  const d = Math.hypot(x, z) || 1;
  const dir = new THREE.Vector3(x / d, 0.15, z / d);
  t.hurt({
    dmg: o.dmg,
    dir,
    from: { x: o.at.x, y: o.at.y + 1, z: o.at.z },
    at: t.center?.() || t.eye.clone(),
    kind: o.kind || 'blast',
    by: o.by,
    team: o.team,
    push: o.push || 0,
    part: 'body',
  });
  if (!t.isPlayer) return;
  t.vel.x += (x / d) * (o.push || 0);
  t.vel.z += (z / d) * (o.push || 0);
  if (o.up) {
    t.vel.y = Math.max(t.vel.y, o.up);
    t.grounded = false;
  }
  t.shake(clamp(o.dmg / 40, 0.15, 0.8));
}

/** The floor under a point, looking down from a little above it. */
export function floorAt(L, p, up = 1.2) {
  const h = L.phys.ray(p.x, p.y + up, p.z, 0, -1, 0, 12, HIT.MOVE);
  return h ? h.y : p.y;
}

/**
 * Send something in an arc from `from` to `at`, landing after `sec` seconds and staying under the ceiling.
 * o: options for combat.fire on top of that. Returns the shot.
 */
export function lob(e, from, at, sec, o = {}) {
  const L = e.L;
  let top = 20;
  for (const k of [0.25, 0.5, 0.75]) {
    const x = from.x + (at.x - from.x) * k;
    const z = from.z + (at.z - from.z) * k;
    const h = L.phys.ray(x, from.y + 0.1, z, 0, 1, 0, 20, HIT.SHOT);
    if (h) top = Math.min(top, h.t - 0.25);
  }
  const g = Math.max(2.5, Math.min(13, (8 * Math.max(0.3, top)) / (sec * sec)));
  _dir.set((at.x - from.x) / sec, (at.y - from.y) / sec + (g * sec) / 2, (at.z - from.z) / sec);
  const speed = _dir.length();
  return e.G.combat.fire({ from, dir: _dir.divideScalar(speed), speed, gravity: g, team: e.team, by: e, dmg: 0, life: sec + 1.5, ...o });
}

/** A thrown charge: a bounce, a beep that hurries up, then the bang. o: { r, dmg, push, sec, fuse, flash, kind } */
export function throwCharge(e, at, o = {}) {
  const M = e.mind;
  const G = e.G;
  const y = floorAt(e.L, at);
  const to = { x: at.x, y: y + 0.1, z: at.z };
  _from.copy(e.eye);
  _from.x -= Math.sin(e.yaw - 0.9) * 0.35;
  _from.z -= Math.cos(e.yaw - 0.9) * 0.35;
  const sec = o.sec ?? clamp(_from.distanceTo(to) / 11, 0.75, 1.5);
  const fuse = o.fuse ?? 1.15 * M.skill.windup;
  const r = o.r ?? 3.4;
  const shot = lob(e, _from, to, sec, {
    kind: o.kind || 'mine',
    look: o.look,
    r: 0.09,
    bounce: 99,
    restitution: 0.3,
    life: sec + fuse,
    onBounce: (hit, s) => {
      s.vel.multiplyScalar(0.6);
      if (!s.landed) G.audio?.at?.('charge_land', s.pos, { range: 26 });
      s.landed = true;
    },
    onEnd: (s) => {
      if (o.flash) flash(M, s.pos, r, e);
      else G.combat.blast({ at: s.pos, r, dmg: o.dmg ?? 40, push: o.push ?? 7, team: e.team, by: e, kind: o.kind || 'mine' });
    },
  });
  const color = o.color || colorOf(e);
  let beep = 0;
  M.hazard((dt) => {
    if (shot.dead) return true;
    const k = clamp(shot.age / shot.life);
    const p = shot.landed ? shot.pos : to;
    M.tells.target(p.x, y, p.z, o.flash ? 1.2 : r, k, color, 0.45 + k * 0.6);
    beep -= dt;
    M.tells.glint(shot.pos, color, 0.22 + (beep > 0.05 ? 0 : 0.3), 0.7);
    if (beep <= 0) {
      beep = 0.34 - 0.24 * k;
      G.audio?.at?.('charge_beep', shot.pos, { range: 26, rate: 0.9 + k * 0.5 });
    }
    return false;
  });
  return shot;
}

/** Whiteness and ringing ears, worst if you were looking at it. Shuts the eyes of anyone else hostile who is near. */
export function flash(M, at, r, by) {
  const G = M.G;
  const P = G.player;
  G.fx?.burst?.('flash', at, { r: 2.4 });
  G.audio?.at?.('flash_bang', at, { range: 60 });
  G.level.flash?.(at.x, at.y + 0.3, at.z, 0xfff2dd, 260, r * 2.4, 0.3);
  each(G, by.team, by, (t, me) => {
    const d = Math.hypot(t.eye.x - at.x, t.eye.y - at.y, t.eye.z - at.z);
    if (d > r * 1.7 || !M.shotLine(at.x, at.y + 0.2, at.z, t.eye.x, t.eye.y, t.eye.z)) return;
    const near = 1 - clamp((d - r * 0.4) / (r * 1.3));
    if (!me) return t.stagger ? t.stagger(1.2 * near + 0.4) : t.hurt({ dmg: 6, by, team: by.team, kind: 'blast', part: 'body', from: at });
    const on = ((at.x - P.eye.x) * P.dir.x + (at.y - P.eye.y) * P.dir.y + (at.z - P.eye.z) * P.dir.z) / (d || 1);
    M.blind(near * remap(on, -0.3, 0.6, 0.22, 1));
    P.hurt({ dmg: 5 * near, from: at, kind: 'blast' });
  });
}

/** One mortar shell with its ring on the floor. o: { sec, r, dmg, push, kind } */
export function shell(e, from, at, o = {}) {
  const M = e.mind;
  const y = floorAt(e.L, at);
  const r = o.r ?? 2.6;
  const sec = o.sec ?? 1.6;
  const to = { x: at.x, y: y + 0.06, z: at.z };
  const s = lob(e, from, to, sec, {
    kind: o.kind || 'mortar',
    r: 0.12,
    target: { pos: to },
    blast: { r, dmg: o.dmg ?? 34, push: o.push ?? 7 },
  });
  let sung = false;
  M.hazard(() => {
    if (s.dead) return true;
    const k = clamp(s.age / sec);
    M.tells.target(to.x, y, to.z, r, k, o.color || colorOf(e), 0.5 + 0.7 * k);
    if (!sung && k > 0.45) {
      sung = true;
      e.G.audio?.at?.('mortar_fall', to, { range: 40 });
    }
    return false;
  });
  return s;
}

/**
 * A ring of sound rolling out from a point.
 * o: { at, speed, max, dmg, push, up, high (metres of it: jump over that), tall (a curtain: get behind something), r0, color, by, team, kind }
 */
export function shockwave(M, o) {
  const G = M.G;
  const at = { x: o.at.x, y: o.at.y, z: o.at.z };
  const high = o.high ?? 0.75;
  const done = new Set();
  let r = o.r0 ?? 0.8;
  M.hazard((dt) => {
    const was = r;
    r += o.speed * dt;
    const k = 1 - r / o.max;
    M.tells.wave(at.x, at.y, at.z, r, o.tall ? high : high * (0.5 + 0.5 * k), o.color || TEAL, 0.35 + 0.8 * k, !!o.tall);
    each(G, o.team, o.by, (t) => {
      if (done.has(t)) return;
      const d = gap(at, t.pos);
      if (d > r + 0.1 || d < was - 0.45) return;
      const y = t.pos.y - at.y;
      if (y > high || y < -1.6) return;
      done.add(t);
      if (o.tall && !M.shotLine(at.x, at.y + 1.4, at.z, t.pos.x, t.pos.y + 0.7, t.pos.z)) {
        o.onBlocked?.(t);
        return;
      }
      strike(G, t, { ...o, at, dmg: o.dmg * (0.55 + 0.45 * k), push: (o.push ?? 6) * (0.5 + 0.5 * k) });
      o.onHit?.(t);
    });
    return r >= o.max;
  });
}

/** A cone of air from e, straight away. o: { r, half, dmg, push, up, kind } Returns how many it caught. */
export function gust(e, o) {
  const G = e.G;
  let n = 0;
  each(G, e.team, e, (t) => {
    const d = gap(e.pos, t.pos);
    if (d > o.r + (t.radius || 0.3) || Math.abs(t.pos.y - e.pos.y) > 2.2) return;
    const off = Math.abs(angleDelta(e.yaw, Math.atan2(e.pos.x - t.pos.x, e.pos.z - t.pos.z)));
    if (off > o.half + 0.4 / Math.max(0.6, d)) return;
    if (!e.mind.shotLine(e.pos.x, e.pos.y + 1.2, e.pos.z, t.pos.x, t.pos.y + 1, t.pos.z)) return;
    const k = 1 - clamp((d - o.r * 0.35) / (o.r * 0.85)) * 0.65;
    strike(G, t, { at: e.pos, dmg: o.dmg * k, push: o.push * k, up: (o.up || 0) * k, kind: o.kind || 'blast', by: e, team: e.team });
    n++;
  });
  return n;
}

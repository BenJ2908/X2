// The pitch key as an argument. Called at the instant the swing lands, not when the button goes down.
import * as THREE from 'three';
import { clamp } from '../../core/util.js';

const _d = new THREE.Vector3();
const _p = new THREE.Vector3();
/**
 * Where the head of the key passes: yaw and pitch from the middle, the middle first so that it wins a tie.
 * The last few reach down, for sleepers slumped over their desks and for things that crawl.
 */
const SWEEP = [
  [0, 0], [0.16, 0], [-0.16, 0], [0, -0.22], [0.34, -0.04], [-0.34, -0.04], [0, 0.18], [0.5, -0.08], [-0.5, -0.08],
  [0, -0.42], [0.22, -0.36], [-0.22, -0.36], [0, -0.66], [0.3, -0.62], [-0.3, -0.62], [0, -0.95],
]; // prettier-ignore

/** Step into someone who is just out of reach. */
export function lunge(G) {
  const P = G.player;
  const L = G.level;
  if (!L || !P.grounded || P.crouched) return;
  let best = null;
  let near = 3.6;
  for (const a of L.actors) {
    if (a.down || a.dead || a.ghost || !G.combat.hostile('player', a.team)) continue;
    _d.subVectors(a.pos, P.pos);
    const d = Math.hypot(_d.x, _d.z);
    if (d > near || d < 1.1 || Math.abs(_d.y) > 1.2) continue;
    if ((_d.x * P.dir.x + _d.z * P.dir.z) / d < 0.9) continue;
    near = d;
    best = { x: _d.x / d, z: _d.z / d, d };
  }
  if (!best) return;
  const v = clamp((best.d - 1.0) * 5.2, 0, 8.5);
  P.vel.x += best.x * v;
  P.vel.z += best.z * v;
}

/** Find what the swing meets and hit it. Returns 'actor', 'thing', 'wall' or null. */
export function strike(G, def) {
  const P = G.player;
  let hit = null;
  for (const [y, p] of SWEEP) {
    const h = G.combat.trace(P.eye, turned(P, y, p), { max: def.reach, team: 'player' });
    if (!h) continue;
    // people before furniture, the middle of the swing before its ends
    if (!hit || (h.actor && !hit.actor) || (h.target && !hit.actor && !hit.target)) hit = { ...h, dir: _d.clone() };
    if (hit.actor) break;
  }
  if (!hit) return null;
  const back = hit.actor && behind(hit.actor, P);
  const st = G.save.data.stats;
  const hits = st.hits;
  G.combat.land(hit, {
    dmg: def.dmg * (back ? 2.6 : 1), // an officer is 115
    dir: hit.dir,
    by: P,
    team: 'player',
    kind: 'key',
    push: 4.6,
    from: P.eye.clone(),
    crit: 1.35,
  });
  st.hits = hits; // aim is counted for guns
  const at = _p.set(hit.x, hit.y, hit.z);
  if (hit.actor || hit.target) {
    G.audio?.play?.('melee_hit');
    G.freeze?.(hit.actor?.down ? 0.1 : 0.07);
    P.kick(-0.5, 0.35);
    P.shake(0.12);
  } else {
    G.audio?.play?.('melee_hit', { vol: 0.62, rate: 1.12 });
    G.fx?.sparks?.(at, { x: hit.nx, y: hit.ny, z: hit.nz }, 9);
    G.freeze?.(0.03);
    P.kick(0.35, -0.3);
    P.noise = Math.max(P.noise, 11);
  }
  return hit.actor ? 'actor' : hit.target ? 'thing' : 'wall';
}
function turned(P, yaw, pitch) {
  const y = P.yaw + yaw;
  const p = clamp(P.pitch + pitch, -1.5, 1.5);
  return _d.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
}
/** Are we looking at its back? */
function behind(a, P) {
  const x = a.pos.x - P.pos.x;
  const z = a.pos.z - P.pos.z;
  const l = Math.hypot(x, z) || 1;
  return (-Math.sin(a.yaw) * x - Math.cos(a.yaw) * z) / l > 0.45;
}

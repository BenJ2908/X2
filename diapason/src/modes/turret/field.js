// What happens in the sky: things fly, bolts go out to meet them, and the sight works out where to point.
// T is the Turret (../turret.js). Nothing here allocates while the gun is working.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { DEG } from './models.js';

const V = () => new THREE.Vector3();
const [e, m, p, d, at, best, vel] = [V(), V(), V(), V(), V(), V(), V()];
const REACH = 2500; // metres a bolt is worth following
const WHITE = [1, 0.95, 0.85];

/** Where a target has got to and how fast it is going: for the Long Rest, the lid that matters. */
function aimed(f, dt, pos, v) {
  if (!f.big) {
    pos.copy(f.pos);
    v.copy(f.pos).sub(f.was).divideScalar(dt);
    if (v.lengthSq() > 160000 || !dt) v.copy(f.vel);
    return;
  }
  const l = f.now || f.lids.find((k) => k.hp > 0) || f.lids[0];
  pos.copy(l.pos);
  v.copy(l.pos).sub(l.was).divideScalar(dt || 1);
  if (v.lengthSq() > 40000) v.set(0, 0, 0);
}

/** Where to look to hit it: `out` is from the eye to where it will be. Returns how far the shot has to go. */
export function lead(T, f, out) {
  aimed(f, T.dt, p, vel);
  T.mount.muzzle(0, m).add(T.mount.muzzle(1, e)).multiplyScalar(0.5);
  let far = p.distanceTo(m);
  for (let i = 0; i < 4; i++) far = d.copy(p).addScaledVector(vel, far / T.speed).distanceTo(m);
  out.copy(d).sub(T.mount.eye(e));
  return far;
}

/** Choose what the sight follows: whatever is nearest to the middle of it, and stay with it for a moment. */
export function follow(T) {
  T.look(best);
  let top = Math.cos(15 * DEG);
  let pick = null;
  T.mount.eye(e);
  for (const f of T.foes) {
    if (!f.alive || (!f.mark && !(f.big && f.now))) continue;
    d.copy(f.big ? f.now.pos : f.pos).sub(e).normalize();
    // things in a dive are worth more than things in a dither
    const c = d.dot(best) + (f === T.track ? 0.012 : 0) + f.threat * 0.004;
    if (c <= top) continue;
    top = c;
    pick = f;
  }
  T.track = pick;
  if (!pick) return;
  const mark = T.mark;
  mark.far = lead(T, pick, mark.to);
  mark.at.copy(pick.big ? pick.now.pos : pick.pos).sub(T.mount.eye(e));
  mark.size = Math.max(0.013, ((pick.big ? 52 : pick.r) * 1.25) / mark.at.length());
}

/** What this bolt met on its way through this frame, if anything: [foe, 'hit' | 'swallow', lid]. */
const met = [null, null, null];
function meets(T, b) {
  met[0] = null;
  let near = Infinity;
  const slack = Math.tan(T.slack * DEG) * b.run;
  for (const f of T.foes) {
    if (!f.alive) continue;
    const r = f.big ? f.strike(b, slack, at) : f.meets(b, slack, at);
    if (!r) continue;
    const far = at.distanceToSquared(b.was);
    if (far >= near) continue;
    near = far;
    met[0] = f;
    met[1] = r === 'swallow' ? r : 'hit';
    met[2] = f.big && r !== 'swallow' ? r : null;
    best.copy(at);
  }
  return met[0];
}

function land(T, b) {
  const [f, how, lid] = met;
  T.sky.spend(b, best);
  if (how === 'swallow') return T.swallowed(f, best);
  T.dry = 0;
  T.hits++;
  if (lid) return T.lidHit(f, lid, best, f.wound(lid, best));
  return f.take(best, b) ? T.down(f, best, b) : T.struck(f, best);
}

export function fly(T, dt) {
  for (let i = T.flocks.length; i--; ) if (!T.flocks[i].update(dt)) T.flocks.splice(i, 1);
  // things may add to the list while it is being read (darts, mutes): those start next frame
  const n = T.foes.length;
  for (let i = 0; i < n; i++) T.foes[i].update(dt);
  for (const b of T.sky.bolts) {
    if (!b.on) continue;
    b.was.copy(b.at);
    b.run += b.speed * dt;
    b.at.copy(b.from).addScaledVector(b.dir, b.run);
    if (meets(T, b)) land(T, b);
    else if (b.run > REACH) {
      T.sky.spend(b);
      T.wide(b);
    }
  }
  let k = 0;
  for (const f of T.foes) {
    if (f.away) f.leave?.();
    else {
      T.foes[k++] = f;
      f.draw();
    }
  }
  T.foes.length = k;
}

/** The bead and the corners. Nothing at all on Graveyard, which is the point of Graveyard. */
export function marks(T, dt) {
  const M = T.marks;
  const f = T.track;
  const mk = T.mark;
  mk.k = damp(mk.k, f && !T.leaving ? 1 : 0, f ? 11 : 8, dt);
  if (f) {
    // a new target: the bead slides over to it rather than jumping
    const j = f === mk.foe ? 30 : 13;
    mk.foe = f;
    mk.bead.lerp(d.copy(mk.to).normalize(), 1 - Math.exp(-j * dt)).normalize();
    mk.box.lerp(d.copy(mk.at).normalize(), 1 - Math.exp(-j * 1.4 * dt)).normalize();
    mk.r = damp(mk.r, mk.size, 14, dt);
  }
  const g = T.grade;
  const near = clamp(1.2 - (mk.far - 900) / 900, 0.35, 1);
  T.toLevelDir(mk.bead, d);
  const on = T.onto ? 1 : 0;
  if (mk.k > 0.02 && g.lead) M.set(0, 0, d, 0.0085, 1.0 + on * 0.5, 0.74 + on * 0.5, 0.3 + on * 0.6, mk.k * g.lead * near);
  else M.off(0);
  T.toLevelDir(mk.box, d);
  if (mk.k > 0.02 && g.box) M.set(1, 1, d, mk.r * (1.5 - 0.5 * mk.k), ...WHITE, mk.k * g.box * 0.7);
  else M.off(1);
  M.update(dt);
}

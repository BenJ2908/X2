// Nobody gets lost. A fight ends when the last of them is down, so there must never be one that nobody can get at: thrown over a rail
// and still alive under the painted floor of a pit, let down on top of a ceiling, blown on to a ledge. Whoever falls out of the
// world is out of it. Whoever has come to rest where nothing leads, and can do nothing from there, finds its own way back on to
// the floor, out of sight. Asked once a second by every enemy (enemy.js).
import { clamp } from '../../core/util.js';

const PATIENCE = { hands: 5, gun: 10 }; // seconds of being no use to anybody; those with a gun may be waiting for a shot

/** Which floor a point belongs to (nav.js numbers those that hang together), or 0 where there is none. */
function floorAt(L, p) {
  const n = L.nav?.node(p.x, p.y, p.z, 1.5);
  return n && Math.abs(n.y - p.y) < 1.1 && Math.hypot(n.x - p.x, n.z - p.z) < 1.6 ? n.c : 0;
}

export function stray(e) {
  const { L, G } = e;
  const P = G.player;
  if (e.pos.y < (L.def.killY ?? -30)) {
    e.latched = false;
    e.hp = 0;
    e.fall({ dmg: 0, kind: 'fall' });
    return;
  }
  const busy = e.entering || e.latched || e.air || e.asleep || e.spec.boss || e.fly || e.keep;
  if (busy || (e.state !== 'fighting' && e.state !== 'searching') || !P.active || P.dead) return void (e.lostFor = 0);
  const mine = floorAt(L, e.pos);
  const theirs = P.grounded ? floorAt(L, P.pos) : 0;
  if (!theirs) return; // in a chair, on a lift, in the air: ask again
  e.homeFloor ??= floorAt(L, e.post);
  // put on a perch by the level, with a gun: that is its place. Anything that only has its hands is no use on one
  const placed = !!e.gun && mine && mine === e.homeFloor && !e.o.drop;
  const c = e.center();
  const seen = L.phys.sees(P.eye.x, P.eye.y, P.eye.z, c.x, c.y, c.z);
  e.lostFor = mine === theirs || placed || e.see || seen ? 0 : (e.lostFor || 0) + 1;
  if (e.lostFor > (e.gun ? PATIENCE.gun : PATIENCE.hands) && bring(e, theirs)) e.lostFor = 0;
}

/** On to the player's floor, where they are not looking, as near as may be to where it was. */
function bring(e, floor) {
  const { L, G } = e;
  const P = G.player;
  let best = null;
  let bs = 1e9;
  for (let i = 0; i < 60; i++) {
    const n = L.nav.random(P.pos, 20);
    if (!n || n.c !== floor || (L.nav.blocks.size && L.nav._blocked(n.id))) continue;
    const d = Math.hypot(n.x - P.pos.x, n.z - P.pos.z);
    if (d < 5) continue;
    const sees = L.phys.sees(P.eye.x, P.eye.y, P.eye.z, n.x, n.y + e.height * 0.6, n.z);
    const behind = (n.x - P.pos.x) * P.dir.x + (n.z - P.pos.z) * P.dir.z < -0.2 * d;
    const s = (sees ? (behind ? 25 : 80) : 0) + clamp(9 - d, 0, 9) * 4 + Math.hypot(n.x - e.pos.x, n.y - e.pos.y, n.z - e.pos.z);
    if (s < bs) [bs, best] = [s, n];
  }
  if (!best) return false;
  e.stop();
  e.job.stop();
  e.leaveSpot?.();
  e.pos.set(best.x, best.y, best.z);
  e.vel.set(0, 0, 0);
  e.grounded = true;
  e.post = { ...e.post, x: best.x, y: best.y, z: best.z };
  e.homeFloor = floor;
  e.belief?.told(P.pos, e.mind.time, 2);
  e.mind.note?.('brought back', e);
  return true;
}

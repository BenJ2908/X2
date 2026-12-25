// The plan. Twice a second each side takes stock of a fight and gives at most one order: go round, press, or throw something.
// Whoever gets the order says so first. A plan you can hear is a plan you can beat.
import { angleDelta, clamp } from '../../core/util.js';
import { PRIO } from './voice.js';
import { Line } from './line.js';

/** Look at every fight that is going on. */
export function takeStock(M) {
  for (const [team, net] of M.nets)
    for (const [target, b] of net) {
      if (!b.known || target.down || (target.isPlayer && target.dead)) continue;
      const men = M.men.filter((e) => e.team === team && e.foe === target && e.state === 'fighting');
      if (!men.length) continue;
      pairUp(men);
      for (const e of men) e.brave = M.bravery(e);
      drill(M, team, men, b);
      if (target.isPlayer) order(M, men, b);
    }
}

/** Hushes work in twos: one moves while the other keeps you busy. */
function pairUp(men) {
  for (const e of men) {
    if (!e.spec.pairs || e.buddy) continue;
    let best = null;
    let bd = 16;
    for (const o of men) {
      if (o === e || !o.spec.pairs || o.buddy) continue;
      const d = e.distTo(o.pos);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    if (!best) continue;
    e.buddy = best;
    best.buddy = e;
  }
}

/** Vergers in numbers fall in. */
function drill(M, team, men, b) {
  const groups = new Map();
  for (const e of men) {
    if (!e.spec.drilled || e.held) continue;
    const g = e.group || team;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(e);
  }
  for (const [g, l] of groups) {
    let line = M.lines.get(g);
    if (!line && l.length >= 3) M.lines.set(g, (line = new Line(M, b)));
    line?.muster(l, b);
  }
}

function order(M, men, b) {
  const S = M.skill;
  const now = M.time;
  const gone = b.ago(now);
  if (now - b.first < 3) return;
  const busy = men.filter((e) => e.order || e.errand).length;
  const free = men.filter((e) => e.spec.soldier && !e.order && !e.errand && !e.held && !e.stunned && e.token === null);
  if (!free.length) return;
  const p = M.prey;

  // 1. Dug in: say so, then throw something at it.
  if (now > b.lob && b.still > S.camp && gone < 14 && (gone > 1.2 || p.settle > 0.9)) {
    const e = free.find((x) => x.lobs > 0 && x.dist > 6 && x.dist < 24);
    if (e) {
      b.lob = now + S.lob;
      give(M, e, { type: 'lob' });
      return;
    }
  }
  // 2. Somebody goes round, as long as somebody else keeps the front.
  if (now > b.flank && men.length >= 2 && busy < S.flankers && (b.still > 2.2 || gone > 1.5)) {
    const e = pickFlanker(M, free, b);
    const to = e && flankSpot(M, e, b);
    b.flank = now + (to ? S.flank : 2.5);
    if (to) {
      give(M, e, { type: 'flank', ...to });
      const mate = e.buddy && free.includes(e.buddy) ? e.buddy : free.find((x) => x !== e);
      if (mate && !mate.order) mate.order = { type: 'cover' };
      return;
    }
  }
  // 3. The player is winding a gun, hiding or hurt: close up.
  const open = p.winding || p.weak || (gone > 3.5 && gone < 12);
  if (now > b.push && open && busy < S.flankers + 1) {
    let e = null;
    for (const x of free) if (x.dist > 7 && (!e || x.dist < e.dist)) e = x;
    b.push = now + (e ? S.push : 2);
    if (e) give(M, e, { type: 'push' });
  }
}

function give(M, e, o) {
  e.order = o;
  M.note?.(o.type, e);
  M.voice.say(e, o.type === 'lob' ? 'throw' : o.type, o.type === 'lob' ? PRIO.warning : PRIO.order);
}

/** The one already farthest round, or failing that the one the player is looking at least. */
function pickFlanker(M, free, b) {
  let x = 0;
  let z = 0;
  let n = 0;
  for (const e of M.men) {
    if (e.foe !== b.target || e.state !== 'fighting') continue;
    x += e.pos.x;
    z += e.pos.z;
    n++;
  }
  const front = Math.atan2(x / n - b.pos.x, z / n - b.pos.z);
  let best = null;
  let bs = 0;
  for (const e of free) {
    if (e.spec.flanks === false || e.hp < e.maxHp * 0.4 || e.dist > 40) continue;
    const a = Math.abs(angleDelta(front, Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z)));
    const s = 0.4 + a + (M.onScreen(e.pos) ? 0 : 0.5) + Math.random() * 0.5;
    if (s > bs) {
      bs = s;
      best = e;
      best.front = front;
    }
  }
  return best;
}

/** A place to shoot from, well round to one side of the way the player is being kept busy. */
export function flankSpot(M, e, b) {
  const nav = M.L.nav;
  if (!nav) return null;
  const mine = angleDelta(e.front, Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z));
  const first = Math.abs(mine) < 0.15 ? (Math.random() < 0.5 ? 1 : -1) : Math.sign(mine);
  const me = nav.node(e.pos.x, e.pos.y, e.pos.z, 2);
  let best = null;
  let bs = 1e9;
  for (const side of [first, -first])
    for (const turn of [1.5, 1.95, 1.15, 2.4])
      for (const r of [9, 12.5, 6.5]) {
        const a = e.front + side * turn;
        const x = b.pos.x + Math.sin(a) * r;
        const z = b.pos.z + Math.cos(a) * r;
        const n = nav.node(x, b.pos.y, z, 1.4);
        if (!n || !me || n.c !== me.c) continue;
        const go = Math.hypot(n.x - e.pos.x, n.z - e.pos.z);
        const s = go * 0.35 + Math.abs(turn - 1.6) * 3 + Math.abs(r - 9) * 0.3 + (side === first ? 0 : 3) + clamp(n.n.length < 8 ? 0 : 1);
        if (s >= bs || go < 4) continue;
        if (!M.shotLine(n.x, n.y + 1.4, n.z, b.eye.x, b.eye.y - 0.2, b.eye.z)) continue;
        bs = s;
        best = { x: n.x, y: n.y, z: n.z, side };
      }
  return best;
}

/** Path cost for someone who would rather not be seen: wide of the foe, and out from in front of them. */
export function sneaking(b) {
  const { x, z } = b.pos;
  const fx = b.facing.x;
  const fz = b.facing.z;
  return (n) => {
    const dx = n.x - x;
    const dz = n.z - z;
    const d = Math.hypot(dx, dz) || 1;
    return (d < 7 ? (7 - d) * 0.45 : 0) + ((dx * fx + dz * fz) / d > 0.55 && d < 26 ? 0.8 : 0);
  };
}
/** Path cost for something wide: keep off the walls. */
export const wide = (n) => (n.n.length < 8 ? 1.8 : 0);

/** The one who sent for them has fallen: they run down, one after another. */
export function disband(list) {
  let sec = 0.5;
  for (const e of list) {
    if (e.down || e.dead) continue;
    e.later(sec, () => e.down || e.hurt({ dmg: 1e4, kind: 'end', from: e.pos, at: e.center(), dir: { x: 0, y: 0, z: 0 } }));
    sec += 0.45;
  }
}

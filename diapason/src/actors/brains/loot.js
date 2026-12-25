// What the fallen leave behind. The pickups themselves belong to actors/pickups.js; this only decides who leaves what.
// More of whatever the player is short of, so a bad run of luck does not last.
import { dropPickup } from '../pickups.js';

/** Chance of leaving anything, and the odds of each thing: [ammo, tea, clapper]. */
const TABLE = {
  hush: [0.5, 5, 2, 0.6],
  verger: [0.5, 5, 2, 0.6],
  officer: [1, 3, 3, 3],
  muffler: [1, 5, 4, 2],
  stopper: [0.7, 6, 2, 0.4],
  tick: [0.12, 4, 2, 0],
  damper: [1, 4, 4, 1],
  timpanist: [1, 3, 3, 4],
  metronome: [1, 5, 4, 1],
};

/** Called once when an enemy goes down. */
export function drop(G, e) {
  const t = TABLE[e.kind];
  if (!t || Math.random() > t[0]) return;
  const P = G.player;
  const hurt = P.hp / P.maxHp;
  const odds = [t[1], t[2] * (hurt < 0.4 ? 3.5 : hurt < 0.75 ? 1.6 : hurt > 0.98 ? 0.2 : 1), t[3]];
  let r = Math.random() * (odds[0] + odds[1] + odds[2]);
  const kind = (r -= odds[0]) < 0 ? 'ammo' : r - odds[1] < 0 ? 'tea' : 'clapper';
  dropPickup(G, e.pos, kind);
}

/** What falls out of something big when a part of it breaks: on the floor before it, toward the player. */
export function spill(G, e, kinds) {
  const p = G.player.pos;
  const out = Math.min(Math.hypot(p.x - e.pos.x, p.z - e.pos.z) * 0.6, (e.radius || 1) + 3);
  const yaw = Math.atan2(e.pos.x - p.x, e.pos.z - p.z);
  kinds.forEach((kind, i) => {
    const a = yaw + (i - (kinds.length - 1) / 2) * 0.5;
    dropPickup(G, { x: e.pos.x - Math.sin(a) * out, y: e.pos.y, z: e.pos.z - Math.cos(a) * out }, kind);
  });
}

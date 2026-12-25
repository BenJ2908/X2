// The people on your side, and the kettle. A level says who, where and what they are up to; these files keep them at it,
// make them look up when you come by, get out of your way, talk when asked, follow, take cover and fight badly.
//
//   S.npc('dunnock', 'desk', { do: 'type', talk: [['dunnock', 'You are late.'], ['forty', 'I am new.']] })
//
// npc/person.js the person, npc/chores.js the work, npc/friend.js following, fighting and being frightened,
// npc/kettle.js Fipple, npc/place.js where to stand, npc/tools.js the broom and the crate.
import { makeBody } from './bodies.js';
import { Kettle } from './npc/kettle.js';
import { NPC } from './npc/person.js';

export { Kettle, NPC };

/** Put somebody in the level. mark: a mark's name, { x, y, z, yaw } or [x, y, z, yaw]. The options are in docs/SYSTEMS.md. */
export function spawnNPC(G, who, mark, o = {}) {
  const Kind = (o.look || who) === 'fipple' ? Kettle : NPC;
  return G.level.addActor(new Kind(G, who, mark, o));
}

/** For G.warmers: the people a level says will turn up later (`crew: ['fipple', 'caesura']` in its definition). */
export function warmNPCs(G, L) {
  return (L.def.crew || []).map((who) => makeBody(G, typeof who === 'string' ? who : who.look, {}).root);
}

// STAND-IN. Crew members who stand about, walk and talk.
import { Actor } from './actor.js';
import { Body } from './body.js';
class NPC extends Actor {
  constructor(G, who, m, o) {
    super(G, { ...m, team: 'crew', ...o });
    this.who = who;
    this.immortal = true;
    this.body = new Body(G, o.look || who, { team: 'crew' });
  }
}
export function spawnNPC(G, who, mark, o = {}) {
  return G.level.addActor(new NPC(G, who, mark, o));
}

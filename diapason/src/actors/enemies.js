// STAND-IN. Enemy kinds and their behaviour.
import * as THREE from 'three';
import { Actor } from './actor.js';
import { makeBody } from './bodies.js';
class Enemy extends Actor {
  constructor(G, kind, m, o) {
    super(G, { ...m, team: 'quiet', hp: 60, run: 3.6, ...o });
    this.kind = kind;
    this.body = makeBody(G, kind, { team: this.team });
    this.t = Math.random();
  }
  think(dt) {
    const P = this.G.player;
    const d = this.distTo(P.pos);
    const e = this.eye;
    const see = P.active && !P.dead && d < 40 && this.L.phys.sees(e.x, e.y, e.z, P.eye.x, P.eye.y, P.eye.z);
    this.t -= dt;
    if (see) {
      if (d < 14) this.stop();
      this.face(P.pos);
    }
    if (this.t > 0) return;
    this.t = 1.1;
    if (see) {
      const dir = new THREE.Vector3().subVectors(P.eye, e).normalize();
      this.G.combat.fire({ from: e.clone(), dir, speed: 30, dmg: 9, team: this.team, by: this, spread: 0.04 });
    }
    if (!see || d > 14) this.goTo(P.pos, { run: true });
  }
}
export function spawnEnemy(G, kind, mark, o = {}) {
  return G.level.addActor(new Enemy(G, kind, mark, o));
}

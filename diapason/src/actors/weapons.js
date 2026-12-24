// STAND-IN. What the player carries and how it fires.
import * as THREE from 'three';
export class Weapons {
  constructor(G) {
    this.G = G;
    this.visible = false;
    this.cur = 'carbine';
    this.cool = 0;
    this.up = false;
  }
  enter() {}
  give(name) {
    this.cur = name;
  }
  holster(on) {
    this.up = !on;
  }
  snapshot() {
    return { cur: this.cur };
  }
  restore(k) {
    this.cur = k.cur;
  }
  update(dt) {
    const { G } = this;
    this.cool -= dt;
    const P = G.player;
    P.aiming += ((G.input.down('aim') && this.up ? 1 : 0) - P.aiming) * Math.min(1, dt * 12);
    if (!this.up || !P.active || P.dead || P.frozen || this.cool > 0 || !G.input.down('fire')) return;
    this.cool = 0.12;
    const m = P.muzzle(new THREE.Vector3());
    G.combat.shoot({ from: P.eye.clone(), muzzle: m, dir: P.dir.clone(), by: P, team: 'player', dmg: 22, spread: 0.01, push: 1 });
    P.kick(0.4, (Math.random() - 0.5) * 0.3);
  }
}

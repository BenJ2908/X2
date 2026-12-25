// The picket round, flown until there is no paint left: hoops are worth ten, raiders five, bollards nothing, less a little.
// Everything counts for more the closer and the faster you fly, and every stretch brings more company than the last.
import * as THREE from 'three';
import { makeRng } from '../../../core/util.js';
import { Piece } from './base.js';

const P = new THREE.Vector3();
const H = { yaw: 0, pitch: 0 };
const N = 13;

export class Patrol extends Piece {
  static plan(o) {
    return { len: o.len || 6000, w: 42 };
  }
  furnish() {
    this.pool = Array.from({ length: N }, () => ({ it: this.F.herds.add('hoop', { leg: this.leg }), done: false }));
    this.hoops = this.pool;
  }
  enter(first) {
    const { F, p, leg } = this;
    const { stats } = F;
    if (first) stats.rounds++;
    const n = stats.rounds;
    // it never stops getting faster, or less forgiving
    F.pace = 1 + Math.min(0.5, (n - 1) * 0.055);
    F.toll = 1 + Math.min(3, (n - 1) * 0.2);
    const rng = makeRng(`patrol${n}`);
    this.waves = [];
    // hoops wander off the lane, and get smaller, as the night goes on
    this.pool.forEach((h, i) => {
      const s = 350 + ((p.len - 500) * (i + rng.range(0, 0.4))) / N;
      const z = p.z0 - s;
      leg.lane.at(z, P);
      leg.lane.heading(z, H);
      const w = leg.lane.width(z) * Math.min(1.5, 0.35 + n * 0.16);
      const a = rng() * 6.283;
      Object.assign(h.it, {
        x: P.x + Math.cos(a) * w * rng(),
        y: P.y + Math.sin(a) * w * 0.8 * rng(),
        z,
        yaw: H.yaw,
        pitch: H.pitch,
        s: Math.max(0.68, 1.12 - n * 0.05),
        on: true,
        flash: 0,
      });
      h.done = F.boat.pos.z < z;
    });
    const waves = Math.min(6, 2 + n);
    for (let i = 0; i < waves; i++) {
      const verger = n > 1 && rng() < 0.35;
      this.waves.push({
        at: 250 + ((p.len - 1100) * (i + rng.range(0, 0.5))) / waves,
        kind: verger ? 'verger' : 'moth',
        n: verger ? Math.min(3, 1 + (n >> 2)) : Math.min(9, 3 + n),
        next: 0,
        sent: 0,
      });
    }
  }
  update(dt) {
    const { F, p } = this;
    const s = p.z0 - F.boat.pos.z;
    for (const w of this.waves) {
      if (s < w.at || w.sent >= w.n) continue;
      w.next -= dt;
      if (w.next > 0) continue;
      w.next = 0.22;
      // moths come at you in a ring
      const a = (w.sent / w.n) * Math.PI * 2;
      F.foes.spawn(
        w.kind,
        w.kind === 'moth'
          ? { how: 'swoop', a: 980, ox: Math.cos(a) * 34, oy: Math.sin(a) * 26 }
          : { how: 'pass', ox: (w.sent % 2 ? -1 : 1) * 16, oy: 9 },
      );
      w.sent++;
    }
  }
  pilot(P2) {
    const { boat } = this.F;
    const h = this.hoops.find((q) => !q.done && q.it.z < boat.pos.z - 12);
    if (!h || boat.pos.z - h.it.z > 520) return;
    // line up on the next hoop early, and shoot only when that does not spoil it
    if (boat.pos.z - h.it.z < 330) {
      P2.to.set(h.it.x, h.it.y, h.it.z);
      P2.aimed = true;
    }
  }
}

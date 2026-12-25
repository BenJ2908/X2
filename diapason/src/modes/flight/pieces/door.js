// "Left, please." The safety curtain has been let down right across the Gap, and there is a door in it, on the left.
import * as THREE from 'three';
import { K, LAMP } from '../leg.js';
import { Piece } from './base.js';

const AT = 1150; // the curtain, this far into the piece
const HALF = [44, 32];

export class Door extends Piece {
  static plan(o) {
    const x = Math.round(o.width * -0.28);
    const len = 1700;
    return { len, w: 34, path: [[0, 20, 0], [0, 10, 0.3], [x, -36, 0.6], [x, -36, 0.74], [x * 0.4, 0, 1]] }; // prettier-ignore
  }
  furnish() {
    const { leg, p } = this;
    const { geo: g, rng } = leg;
    const z = p.z0 - AT;
    const [x, y] = [Math.round(leg.width * -0.28), -36];
    const half = leg.width / 2 + 130;
    this.at = new THREE.Vector3(x, y, z);
    // corrugated iron, one lath above the other, all but the doorway
    const slab = (x0, x1, y0, y1, k, bump) => g.paint(k, 0, rng(), 0).box([(x0 + x1) / 2, (y0 + y1) / 2, z + bump], [x1 - x0, y1 - y0, 8]);
    for (let b = -470; b < 470; b += 23.5) {
      const t = b + 23.5;
      const k = Math.round((b + 470) / 23.5);
      const paint = k % 9 === 4 ? K.felt : k % 9 === 7 ? K.brass : K.plate;
      const bump = k % 2 ? 0 : 3.5;
      if (t <= y - HALF[1] || b >= y + HALF[1]) slab(-half, half, b, t, paint, bump);
      else {
        slab(-half, x - HALF[0], b, t, paint, bump);
        slab(x + HALF[0], half, b, t, paint, bump);
      }
    }
    // up and down edges of the doorway exactly where the frame is
    for (const s of [-1, 1]) {
      g.paint(K.brass, 0, rng(), 0).box([x + s * (HALF[0] + 3), y, z + 6], [8, HALF[1] * 2 + 14, 16]);
      g.box([x, y + s * (HALF[1] + 3), z + 6], [HALF[0] * 2 + 14, 8, 16]);
      g.paint(K.felt, 1, rng(), 0).box([x + s * (HALF[0] + 13), y, z + 7], [12, HALF[1] * 2 + 50, 9]);
      g.box([x, y + s * (HALF[1] + 13), z + 7], [HALF[0] * 2 + 50, 12, 9]);
    }
    const top = [y + HALF[1], 470];
    const low = [-470, y - HALF[1]];
    for (const [a, b] of [top, low]) leg.box([0, (a + b) / 2, z], [half, (b - a) / 2, 6], 'curtain');
    leg.box([(-half + x - HALF[0]) / 2, y, z], [(x - HALF[0] + half) / 2, HALF[1], 6], 'curtain');
    leg.box([(half + x + HALF[0]) / 2, y, z], [(half - x - HALF[0]) / 2, HALF[1], 6], 'curtain');
    // the way out is lit, as the by-laws require
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) leg.lamp([x + (i / 4.5 - 1) * HALF[0], y + s * (HALF[1] + 3), z + 16], LAMP.GREEN, 13, 3);
    for (let i = 1; i < 7; i++) for (const s of [-1, 1]) leg.lamp([x + s * (HALF[0] + 3), y + (i / 3.5 - 1) * HALF[1], z + 16], LAMP.GREEN, 13, 3);
    for (let i = 0; i < 26; i++)
      for (const yy of [-410, -200, 120, 330]) leg.lamp([-half + (i + 0.5) * ((half * 2) / 26), yy, z + 9], i % 4 ? LAMP.AMBER : LAMP.RED, 6, 2.6);
    leg.passes.push({ x, y, z, r: 60 });
    this.said = false;
  }
  enter(first) {
    this.t = 0;
    if (first) this.said = false;
  }
  update(dt) {
    const { F, p } = this;
    this.t += dt;
    if (!this.said && F.boat.pos.z < p.z0 - 150) {
      this.said = true;
      F.event('door', { pos: this.at });
    }
  }
  get iris() {
    return this.F.boat.pos.z > this.at.z - 30 ? 1.35 : 1;
  }
  goal() {
    const z = this.F.boat.pos.z;
    return z < this.p.z0 - 150 && z > this.at.z ? { pos: this.at, label: 'Way out', kind: 'goal' } : null;
  }
}

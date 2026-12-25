// The private lift. It does not go anywhere: the floors go past it, in a slot in each wall, and the needle over the door agrees with them.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { Live, seat } from './live.js';
import { LIFT, Y } from './map.js';

const GAP = 0.62; // metres between the lamps going by
const MID = { x: 0, y: Y + 1.2, z: (LIFT.z[0] + LIFT.z[1]) / 2 };

export class Car extends Live {
  constructor(S, L, F) {
    super(L, [0, Y + 1.6, MID.z]);
    this.S = S;
    this.speed = 0;
    this.want = 0;
    this.k = 0.02; // 0 at the Pedal, 1 at the Console
    this.kTo = 0.02;
    this.run = 0;
    this.needle = this.part((b) => {
      b.box('iron', { at: [0, 0.07, 0], size: [0.011, 0.17, 0.006], tint: 'ink', bevel: 0.002 });
      b.cyl('brass', { rot: [Math.PI / 2, 0, 0], r: 0.02, h: 0.012, seg: 10 });
    }, F.dial);
    this.base = this.needle.quaternion.clone();
    this.bars = F.slots.map((f) => {
      const g = new THREE.Group();
      seat(g, f);
      this.root.add(g);
      return [0, 1].map(() => {
        const m = this.part((b) => b.box('glowing', { at: [0, 0, 0], size: [f.w, 0.07, 0.004], tint: 0xffd9a0, power: 5, bevel: 0 }), null, g);
        return { m, h: f.h };
      });
    });
    this.q = new THREE.Quaternion();
    this.ax = new THREE.Vector3(0, 0, 1);
  }
  /** Set off. The doors have shut already. */
  start() {
    const { S } = this;
    S.sound('lift_start', MID);
    S.shake(0.2);
    this.want = 1;
    this.loop = this.G.audio?.loop?.('w5:lift', 'lift_run', MID, { vol: 0.75, range: 14 });
  }
  /** The needle makes for this floor, slowly. */
  to(k) {
    this.kTo = k;
  }
  slow() {
    this.want = 0.34;
    this.kTo = 0.97;
  }
  async stop() {
    const { S } = this;
    this.want = 0;
    this.kTo = 1;
    await S.until(() => this.speed < 0.05);
    this.loop?.stop?.(0.4);
    S.sound('lift_stop', MID);
    S.shake(0.22);
    await S.wait(0.7);
    S.sound('lift_bell', { x: 0, y: Y + 2.4, z: LIFT.z[0] });
  }
  /** Already up, for a restart or a visitor. */
  there() {
    this.want = this.speed = 0;
    this.k = this.kTo = 1;
    this.loop?.stop?.(0.1);
  }
  move(dt) {
    this.speed = damp(this.speed, this.want, 1.1, dt);
    this.k = clamp(damp(this.k, this.kTo, 0.16 + (this.want < 0.5 ? 0.5 : 0), dt));
    this.run += this.speed * dt * 2.3;
    const a = -(this.k - 0.5) * 2.3 + Math.sin(this.run * 5) * 0.02 * this.speed;
    this.needle.quaternion.copy(this.base).multiply(this.q.setFromAxisAngle(this.ax, a));
    let near = 1;
    this.bars.forEach((pair) =>
      pair.forEach(({ m, h }, i) => {
        // it comes in at the top, goes down and is gone: thin at both ends because it is behind an edge there
        const y = h / 2 - (((this.run + i * GAP) % (GAP * 2)) / (GAP * 2)) * h;
        m.position.y = y;
        m.scale.y = Math.max(0.01, clamp((h / 2 - Math.abs(y)) / 0.05));
        m.visible = this.speed > 0.02;
        if (i === 0) near = Math.min(near, Math.abs(y) / (h / 2));
      }),
    );
    if (this.speed > 0.03) this.L.setPower('lift', 1 - 0.16 * this.speed + 0.24 * this.speed * (1 - near));
    else if (!this.even) this.L.setPower('lift', 1);
    this.even = this.speed <= 0.03;
  }
  end() {
    this.loop?.stop?.(0.1);
  }
}

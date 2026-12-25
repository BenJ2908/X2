// The tender: a stitched whale the size of a house. It comes in through the curtain very slowly, says good evening, and puts its chin
// on the deck. Its insides are a padded room with people sitting in it, waiting their turn.
import { makeShip } from '../../gfx/ships.js';
import { clamp, damp, lerp } from '../../core/util.js';
import { WHALE } from './map.js';

const HINGE = { y: -1.3, z: 2.9 }; // of the ramp, in from its middle (it faces +z here)
const TIP = { y: -3.32, z: 7.9 };
const OUT = -78;

export class Whale {
  constructor(L) {
    this.L = L;
    this.G = L.G;
    this.ship = makeShip(L.G, 'tender', { plume: true });
    this.root = this.ship.root;
    this.root.rotation.y = Math.PI;
    this.pos = this.root.position.set(WHALE.x, WHALE.y, OUT);
    this.root.visible = false;
    this.state = 'away';
    this.t = 0;
    this.cols = [];
    this.nod = { x: 0, v: 0 };
    this.press = this.squash = 0; // how hard something is leaning on its nose, and what that has done to it
    L.add(this);
  }
  /** Bring it in, nose first. Resolves when it has stopped. */
  arrive(sec = 13) {
    this.root.visible = true;
    this.state = 'in';
    this.t = 0;
    this.sec = sec;
    this.ship.burn(0.35);
    this.hum = this.G.audio?.loop?.('w2:whale', 'damper_hum', this.pos, { vol: 0.7, range: 90 });
    return new Promise((ok) => (this.ok = ok));
  }
  dock() {
    this.root.visible = true;
    this.state = 'docked';
    this.pos.set(WHALE.x, WHALE.y, WHALE.z);
    this.ship.burn(0.06);
    this._solid();
    return this;
  }
  /** Chin down. now: it is down already. */
  ramp(now) {
    this.down = now ? 1 : 0.001;
    this.falling = !now;
    if (now) this.ship.ramp(1);
    this._ramp();
  }
  _box(c, h, ax, surf = 'felt') {
    const { x, y, z } = this.pos;
    this.cols.push(this.L.phys.addDynamic({ type: 'box', c: [x + c[0], y + c[1], z + c[2]], h, ax, surf }));
  }
  _solid() {
    this._box([0, 0.25, -3.9], [2.35, 2.25, 3]);
    this._box([0, 0.9, -8.4], [0.7, 0.5, 1.7]);
    for (const s of [-1, 1]) this._box([s * 2.55, 0.5, 3.6], [0.22, 2, 4.5]);
    this._box([0, 2.55, 3.6], [2.6, 0.18, 4.6]);
    this._box([0, -1.5, 1], [2, 0.18, 1.95]);
    this.chin = this.L.phys.addDynamic({ type: 'box', c: [this.pos.x, this.pos.y - 1.4, this.pos.z + 5.6], h: [2, 0.7, 2.7], surf: 'felt' });
  }
  /** Something to walk on, from the floor of the hold to its lip and from the lip to the deck. */
  _ramp() {
    this.L.phys.remove(this.chin);
    const slope = (y0, z0, y1, z1, w) => {
      const l = Math.hypot(y1 - y0, z1 - z0);
      const [dy, dz] = [(y1 - y0) / l, (z1 - z0) / l];
      this._box([0, (y0 + y1) / 2 - 0.12 * dz, (z0 + z1) / 2 + 0.12 * dy], [w, 0.12, l / 2 + 0.06], [[1, 0, 0], [0, dz, -dy], [0, dy, dz]], 'wood'); // prettier-ignore
    };
    slope(HINGE.y, HINGE.z, TIP.y, TIP.z, 1.6);
    slope(TIP.y, TIP.z, -this.pos.y - 0.02, TIP.z + 0.9, 1.5);
  }
  /** Something has gone off in it. */
  shiver() {
    this.nod.v += 0.5;
  }
  /** Points inside it, for somebody to be standing at when they get up to go. */
  seat(i) {
    const { x, y, z } = this.pos;
    return { x: x + ((i % 3) - 1) * 0.95, y: y + HINGE.y + 0.02, z: z + 1.5 - Math.floor(i / 3) * 1.1, yaw: Math.PI };
  }
  get nose() {
    return this.pos.z + 9.2;
  }
  /** Where the nose is with somebody leaning on it. */
  get bow() {
    return this.pos.z + 9.2 * (1 - this.squash);
  }
  /** Out it goes, tail first, pushed. v: how fast, m/s. */
  shove(v) {
    if (this.state !== 'out') {
      this.state = 'out';
      this.solid = false;
      for (const c of this.cols) this.L.phys.remove(c);
      this.cols.length = 0;
      this.G.audio?.at?.('breach_drag', this.pos, { vol: 1, range: 90 });
    }
    this.v = v;
  }
  update(dt) {
    const { pos, ship, L } = this;
    if (!this.root.visible) return;
    this.t += dt;
    if (this.state === 'in' && dt > 0) {
      const k = clamp(this.t / this.sec);
      pos.z = lerp(OUT, WHALE.z, 1 - Math.pow(1 - k, 2.4));
      if (k >= 1) {
        this.dock();
        this.hum?.set?.({ vol: 0.3 });
        this.ok?.();
      }
    } else if (this.state === 'out') {
      pos.z -= this.v * dt;
      this.v = damp(this.v, 5, 0.5, dt);
      if (pos.z < -115) this.gone();
    }
    if (this.falling && dt > 0) {
      this.down = Math.min(1, this.down + dt * (0.6 + this.down * 3.4));
      ship.ramp(this.down);
      if (this.down >= 1) {
        this.falling = false;
        this.nod.v = -0.5;
        this.G.audio?.at?.('breach_slam', { x: pos.x, y: 0.3, z: pos.z + TIP.z }, { vol: 0.8, range: 70 });
        this.G.fx?.burst?.('dust', { x: pos.x, y: 0.1, z: pos.z + TIP.z + 0.4 }, { r: 2.6 });
        if (!this.G.settings.reduce) this.G.player.shake(0.25);
      }
    }
    this.squash = damp(this.squash, this.press * 0.17, this.press ? 7 : 3, dt);
    const q = this.squash;
    this.root.scale.set(1 + q * 0.5, 1 + q * 0.35, 1 - q);
    // it breathes
    const n = this.nod;
    n.v += (-n.x * 26 - n.v * 3) * dt;
    n.x += n.v * dt;
    const far = this.state === 'docked' ? 0.3 : 1;
    pos.y = WHALE.y + Math.sin(this.t * 0.7) * 0.05 * far;
    this.root.rotation.x = n.x * 0.1 + Math.sin(this.t * 0.5) * 0.012 * far;
    this.root.rotation.z = Math.sin(this.t * 0.37) * 0.02 * far;
    L.light(ship.u, pos.x + 3, pos.y, Math.max(-46, pos.z + 9));
    ship.update(dt);
  }
  gone() {
    this.root.visible = false;
    this.state = 'away';
    this.hum?.stop?.(1);
    this.hum = null;
  }
  dispose() {
    this.hum?.stop?.(0.2);
    this.ship.dispose();
  }
}

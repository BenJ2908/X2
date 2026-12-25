// Cutters on their rails like coats, and hers: over the hole in the floor to begin with, and in the throat of the intake to end with.
import * as THREE from 'three';
import { makeShip } from '../../gfx/ships.js';
import { Mover } from '../../world/mover.js';
import { Spring } from '../../core/util.js';
import { addUse } from '../../world/script.js';
import { COUNTER, DOCK_Y, HANG, HERS, INTAKE, RAILS, RAIL_Y, STEP, WRECK } from './map.js';

const UPV = { x: 0, y: 1, z: 0 };

/** Seven that nobody is using. */
export class Coats {
  constructor(L) {
    this.L = L;
    this.root = new THREE.Group();
    this.list = [];
    for (const r of RAILS)
      for (const x of r.x) {
        const s = makeShip(L.G, 'cutter', { crew: false, fine: false, plume: false });
        s.root.position.set(x, RAIL_Y - HANG, r.z);
        this.root.add(s.root);
        this.list.push({ s, phase: x + r.z, swing: new Spring(5, 0.5, 0) });
        L.light(s.u, x, RAIL_Y - HANG - 1.5, r.z);
      }
    this.n = 0;
    this.t = 0;
    L.add(this);
  }
  rock(k = 1) {
    this.list.forEach((c, i) => c.swing.kick(k * (i % 2 ? 0.16 : -0.13)));
  }
  update(dt) {
    this.t += dt;
    for (const c of this.list) c.s.root.rotation.z = c.swing.step(dt) + Math.sin(this.t * 0.5 + c.phase) * 0.006;
    const c = this.list[this.n++ % this.list.length];
    const p = c.s.root.position;
    this.L.light(c.s.u, p.x, p.y - 1.5, p.z);
  }
  dispose() {
    for (const c of this.list) c.s.dispose();
  }
}

export class Hers {
  constructor(L) {
    this.L = L;
    this.ship = makeShip(L.G, 'cutter', { crew: true, fine: true, plume: false });
    this.root = this.ship.root;
    this.root.position.set(HERS.x, HERS.y, HERS.z);
    this.crew(false);
    this.cols = [];
    this.roll = new Spring(7, 1.1, 0);
    this.state = 'hung';
    this.t = 0;
    this.spit = 0;
    L.add(this);
  }
  /** Is she in the front seat? */
  crew(on) {
    this.ship.parts.crew.visible = on;
  }
  /** Somebody has climbed in, or something has hit it. */
  rock(k = 0.2) {
    this.roll.kick(k);
  }
  /** Where it stops. Loyally it is put down neatly on its chocks; otherwise it is on its side, and one engine came in separately. */
  land(neat) {
    this.crew(false);
    this.state = neat ? 'down' : 'wreck';
    this.ship.burn(0);
    const p = this.root.position;
    // something to walk round
    const [s, c] = [Math.sin(neat ? 0.06 : 0.5), Math.cos(neat ? 0.06 : 0.5)];
    const hard = (at, h) => this.cols.push(this.L.phys.addDynamic({ type: 'box', c: at, h, ax: [[c, 0, -s], [0, 1, 0], [s, 0, c]], surf: 'metal' })); // prettier-ignore
    hard([WRECK.x, INTAKE.y + 1.6, WRECK.z], [neat ? 1.5 : 2, 1.6, 4.6]);
    if (neat) for (const e of [-2.3, 2.3]) hard([WRECK.x + e * c, INTAKE.y + 1.8, WRECK.z + 1.4 - e * s], [0.9, 1, 2.2]);
    else hard([WRECK.x + 4.4, INTAKE.y + 0.9, WRECK.z + 6.6], [1.1, 0.9, 1.1]);
    if (neat) {
      p.set(WRECK.x, INTAKE.y + 1.86, WRECK.z);
      this.root.rotation.set(0, 0.06, 0);
      return;
    }
    p.set(WRECK.x, INTAKE.y + 1.72, WRECK.z);
    this.root.rotation.set(0.07, 0.5, 1.22, 'YXZ');
    const e = (this.engine = this.ship.shed('engineL', this.L.scene));
    if (!e) return;
    e.position.set(WRECK.x + 4.4, INTAKE.y + 0.9, WRECK.z + 6.6);
    e.rotation.set(0.2, 1.9, 0.5);
  }
  update(dt) {
    const { L, ship, root } = this;
    const { G } = L;
    this.t += dt;
    if (this.state === 'hung') root.rotation.z = this.roll.step(dt) + Math.sin(this.t * 0.6) * 0.008;
    const p = root.position;
    L.light(ship.u, p.x, p.y + (this.state === 'hung' ? -1 : 0.6), p.z);
    if (this.state === 'wreck' && dt > 0) {
      // something is still coming out of it, and a wire has not been told
      if (Math.random() < dt * 7) G.fx?.smoke?.({ x: p.x + 1.4, y: p.y + 0.8, z: p.z + 2.4 }, 0.8, 0x8a8078);
      if ((this.spit -= dt) <= 0) {
        this.spit = 0.5 + Math.random() * 2.4;
        const at = { x: p.x - 0.9, y: p.y - 0.2, z: p.z + 2.6 };
        G.fx?.sparks?.(at, UPV, 9, 0xffc070);
        L.flash(at.x, at.y + 0.5, at.z + 0.6, 0xffb060, 12, 8, 0.12);
        G.audio?.at?.('spark_zap', at, { vol: 0.3, range: 14 });
      }
    }
    ship.update(dt);
  }
  dispose() {
    this.ship.dispose();
    this.engine?.removeFromParent();
    for (const c of this.cols) this.L.phys.remove(c);
  }
}

/** What people climb into a cutter from: tall for getting out of one, low for sitting on afterwards. */
export function step(L, h) {
  return new Mover(L, {
    at: [STEP.x, INTAKE.y, STEP.z],
    ry: 0.24,
    cols: [{ c: [0, h / 2, 0], h: [0.43, h / 2, 0.31], surf: 'wood' }],
    build: (b) => {
      b.box('enamel', { at: [0, 0, 0], size: [0.8, h - 0.05, 0.56], tint: 'mustard', bevel: 0.02 });
      b.box('walnut', { at: [0, h - 0.05, 0], size: [0.88, 0.05, 0.64], bevel: 0.012 });
    },
  });
}

/** A pair of gloves, for laying down. */
export function gloves(L, at) {
  return new Mover(L, {
    at,
    build: (b) => {
      for (const s of [-1, 1]) {
        b.box('leather', { at: [s * 0.07, 0, 0], size: [0.1, 0.035, 0.14], tint: 'oxblood', bevel: 0.014, ry: s * 0.12 });
        b.box('leather', { at: [s * 0.075, 0, 0.12], size: [0.12, 0.03, 0.12], tint: 'oxblood', bevel: 0.012, ry: s * 0.12 });
        for (let i = 0; i < 4; i++)
          b.box('leather', { at: [s * 0.07 + (i - 1.5) * 0.026, 0, -0.1], size: [0.022, 0.024, 0.09], tint: 'oxblood', bevel: 0.009 });
      }
    },
  });
}

/** One clapper that is not on anybody's list, for whoever looks on the dock. The boat takes it as well as its own three. */
function spare(S, L) {
  const at = { x: -10, y: DOCK_Y, z: 2.4 };
  const box = new Mover(L, {
    at: [at.x, at.y, at.z],
    build: (b) => {
      b.box('enamel', { at: [0, 0, 0], size: [0.62, 0.3, 0.4], tint: 'mustard', bevel: 0.02 });
      b.box('walnut', { at: [0, 0.3, 0], size: [0.56, 0.02, 0.34], tint: 0x3a2a20 });
      b.cyl('steel', { at: [-0.2, 0.36, 0], rot: [0, 0, -Math.PI / 2], r: 0.05, h: 0.3, seg: 14 });
      b.sphere('brass', { at: [0.14, 0.38, 0], r: 0.12, seg: 18, rings: 12 });
    },
  });
  addUse(L, {
    pos: { x: at.x, y: at.y + 0.4, z: at.z },
    label: 'Take the spare clapper',
    reach: 2.4,
    cone: 0.5,
    once: true,
    fn() {
      S.sound('pickup', at, { vol: 1 });
      box.root.visible = false;
      S.flag('clapper7', true);
      S.toast('One more clapper for the boat', { icon: 'clapper', sec: 4 });
    },
  });
}

/** Wicks's bell. It is there to be rung, and somebody is. */
function bell(S, L) {
  const at = { x: COUNTER.x - 0.2, y: 1.12, z: COUNTER.z - 1.5 };
  addUse(L, { pos: at, label: 'Ring the bell', reach: 2, cone: 0.5, fn: () => S.sound('button_ting', at, { vol: 1.2, rate: 0.9 }) });
}

export function hang(S, L) {
  const W = (L.w7 = { S, L });
  W.coats = new Coats(L);
  W.hers = new Hers(L);
  bell(S, L);
  if (!S.G.touring && !S.G.side) spare(S, L);
  return W;
}

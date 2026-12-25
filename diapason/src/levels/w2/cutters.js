// Cutters on their rails, like coats. All of them hang still, except one that is about to be dropped (that one is the crane's) and
// one that is Achterberg's, which is held by three clamps and a notice about engines.
import * as THREE from 'three';
import { makeShip } from '../../gfx/ships.js';
import { ModelBuilder } from '../../gfx/builder.js';
import { pairs } from '../../gfx/decks/works/common.js';
import { damp, Spring } from '../../core/util.js';
import { COATS } from './deck.js';
import { EAST, HERS, RAIL_Y, WEST } from './map.js';

const DROP = 3.55; // from the rail down to the middle of a cutter

/** The two rows along the walls. */
export class Coats {
  constructor(L) {
    this.L = L;
    this.root = new THREE.Group();
    this.list = [];
    const row = (x, zs, ry) =>
      zs.forEach((z, i) => {
        const s = makeShip(L.G, 'cutter', { crew: false, fine: false, plume: false });
        s.root.position.set(x, RAIL_Y - DROP, z);
        s.root.rotation.y = ry;
        this.root.add(s.root);
        this.list.push({ s, phase: i * 1.7 + x, swing: new Spring(5, 0.5, 0) });
      });
    row(WEST, COATS.west, -Math.PI / 2);
    row(EAST, COATS.east, Math.PI / 2);
    this.n = 0;
    this.t = 0;
    for (const c of this.list) this._light(c);
    L.add(this);
  }
  _light(c) {
    const p = c.s.root.position;
    this.L.light(c.s.u, p.x, p.y - 1.5, p.z);
  }
  /** Something large has happened near by. */
  rock(k = 1) {
    this.list.forEach((c, i) => c.swing.kick(k * (i % 2 ? 0.16 : -0.13)));
  }
  update(dt) {
    this.t += dt;
    for (const c of this.list) {
      const a = c.swing.step(dt) + Math.sin(this.t * 0.5 + c.phase) * 0.006;
      c.s.root.rotation.z = a;
    }
    this._light(this.list[this.n++ % this.list.length]);
  }
  dispose() {
    for (const c of this.list) c.s.dispose();
  }
}

// ---- hers -----------------------------------------------------------------------------------------------------------------
const CLAMPS = [-2.6, 0.2, 3]; // along the cutter
const HANG = HERS.rail - 0.24 - HERS.y;

function clampShape(b) {
  // two jaws round the rail, a shank down to the cutter's back, and a red lamp that is on when it should not be
  for (const s of [-1, 1]) {
    b.box('enamel', { at: [s * 0.2, -0.34, 0], size: [0.12, 0.62, 0.34], tint: 'mustard', bevel: 0.03 });
    b.box('steel', { at: [s * 0.11, 0.14, 0], size: [0.14, 0.12, 0.3], bevel: 0.02 });
  }
  b.box('enamel', { at: [0, -0.62, 0], size: [0.56, 0.3, 0.42], tint: 'oxide', bevel: 0.04 });
  b.cyl('steel', { at: [0, -HANG + 0.95, 0], r: 0.07, h: HANG - 1.5, seg: 10 });
  b.at({ y: -0.47, z: 0.24, rx: Math.PI / 2 }, () => b.lathe('brass', { profile: pairs([0.15, 0, 0.15, 0.04, 0.1, 0.07, 0, 0.07]), seg: 16 }));
  b.box('iron', { at: [0, -HANG + 0.86, 0], size: [0.5, 0.14, 0.3], tint: 'soot', bevel: 0.03 });
}
function lampShape(b) {
  for (const s of [-1, 1]) b.sphere('glowing', { at: [s * 0.3, -0.6, 0], r: 0.13, tint: 0xff3b22, power: 14, seg: 12, rings: 8 });
}
let shapes = null;
const shape = () => {
  if (shapes) return shapes;
  const make = (fn) => {
    const b = new ModelBuilder();
    fn(b);
    return b.geometry();
  };
  return (shapes = { clamp: make(clampShape), lamp: make(lampShape) });
};

const FLOOR = 2.1; // how high it is when it stands on its own wheels

export class Hers {
  constructor(L) {
    this.L = L;
    this.G = L.G;
    this.ship = makeShip(L.G, 'cutter', { crew: true, fine: true });
    this.root = this.ship.root;
    this.pos = this.root.position.set(HERS.x, HERS.y, HERS.z);
    this.ship.parts.crew.visible = false;
    this.tilt = new Spring(16, 2.2, 0); // nose up or down
    this.roll = new Spring(9, 1.4, 0);
    this.sag = new Spring(30, 5, 0);
    this.state = 'hung';
    this.u = L.G.engine.mats.actorUniforms();
    this.mat = L.G.engine.mats.actor(this.u, {});
    this.lampU = L.G.engine.mats.actorUniforms();
    this.lampMat = L.G.engine.mats.actor(this.lampU, {});
    const s = shape();
    this.clamps = CLAMPS.map((z, i) => {
      const g = new THREE.Group();
      g.position.set(HERS.x, HERS.rail - 0.24, HERS.z + z);
      const lamp = new THREE.Mesh(s.lamp, this.lampMat);
      g.add(new THREE.Mesh(s.clamp, this.mat), lamp);
      L.scene.add(g);
      return { i, g, lamp, on: true, at: { x: g.position.x, y: g.position.y - 0.47, z: g.position.z }, v: new THREE.Vector3(), spin: 0 };
    });
    this.lampU.uGlow.value = 0;
    this.light = 0;
    this.t = 0;
    this._pose();
    L.add(this);
  }
  /** She has got in. */
  board() {
    this.ship.parts.crew.visible = true;
  }
  /** Engine lit, on the rail, against the notice. onKnock(n): one of the clamps has gone. */
  start(onKnock) {
    this.board();
    this.state = 'lit';
    this.lampU.uGlow.value = 1;
    this.ship.burn(0.7);
    this.loop = this.G.audio?.loop?.('w2:cutter', 'engine_cutter', this.pos, { vol: 0.9, range: 120 });
    this.G.audio?.at?.('engine_start', this.pos, { vol: 1, range: 120 });
    this.left = 3;
    for (const c of this.clamps) {
      c.target = this.L.addTarget({
        pos: c.at, r: 0.62, hp: 34, team: 'quiet', surf: 'metal',
        onHit: () => this._ping(c),
        onBreak: () => {
          this._knock(c);
          onKnock(3 - this.left, c);
        },
      }); // prettier-ignore
    }
  }
  _ping(c) {
    c.shake = 0.2;
    this.G.fx?.sparks?.(c.at, UPV, 8, 0xffc070);
  }
  _knock(c, quiet) {
    if (!c.on) return;
    c.on = false;
    this.left--;
    c.lamp.visible = false;
    c.v.set((Math.random() - 0.5) * 4, 3, 2 + Math.random() * 2);
    if (c.target) c.target.off = true;
    if (quiet) return (c.g.visible = false);
    const { G } = this;
    G.audio?.at?.('clamp_release', c.at, { vol: 1, range: 110 });
    G.audio?.at?.('coupler_break', c.at, { vol: 0.9, range: 110 });
    G.fx?.burst?.('machine_break', c.at, { r: 1.2 });
    this.L.flash(c.at.x, c.at.y, c.at.z, 0xffb060, 40, 14, 0.2);
    this.sag.kick(-1.6);
    this.roll.kick(c.i === 1 ? 0.5 : -0.4);
  }
  /** Let go of the rail and get on with it. Resolves when the bow meets something at world z `stop`. */
  dash(stop) {
    this.state = 'dash';
    this.stop = stop;
    this.v = 6;
    this.ship.burn(1);
    this.G.audio?.at?.('boost', this.pos, { vol: 1, range: 160 });
    this.loop?.set?.({ rate: 1.5, vol: 1 });
    return new Promise((ok) => (this.ok = ok));
  }
  /** Engine off, and there is nothing holding it up. */
  settle() {
    this.state = 'settle';
    this.fall = 0;
    this.ship.burn(0);
    this.loop?.stop?.(0.4);
    this.loop = null;
  }
  /** For `skip`: it is over there now, on its wheels, and nobody is in it. */
  park() {
    for (const c of this.clamps) c.g.visible = c.on = false;
    this.state = 'parked';
    this.pos.set(HERS.x, FLOOR, -41.9);
    this.root.rotation.set(0, 0, 0);
    this.ship.burn(0);
    this.loop?.stop?.(1);
    this.loop = null;
    this._solid();
  }
  /** Down on the deck it is as solid as anything else. */
  _solid() {
    const { x, y, z } = this.pos;
    const box = (c, h) => this.L.phys.addDynamic({ type: 'box', c: [x + c[0], y + c[1], z + c[2]], h, surf: 'metal' });
    this.cols = [box([0, -0.2, -0.9], [1.45, 1.4, 4.2]), ...[-3.2, 3.2].map((s) => box([s, -0.5, 0.6], [0.75, 1.2, 1.8]))];
  }
  _pose() {
    this.root.rotation.set(this.tilt.x, 0, this.roll.x);
  }
  update(dt) {
    const { pos, ship, L, G } = this;
    this.t += dt;
    if (dt > 0) this._move(dt);
    for (const c of this.clamps) this._clamp(c, dt);
    const near = Math.max(-45, pos.z);
    L.light(ship.u, pos.x, pos.y - 1, near);
    L.light(this.u, HERS.x, HERS.rail - 1, HERS.z);
    // the engine lights the deck under it, in gasps
    if (this.state === 'lit' || this.state === 'dash' || this.state === 'lean') {
      if ((this.light -= dt) <= 0) {
        this.light = 0.07;
        const k = this.state === 'lit' ? 2 : 3;
        for (const s of [-1, 1]) L.flash(pos.x + s * 3.2, pos.y - 0.4, pos.z + 4.6, 0xffa45a, 26 * k * (0.8 + Math.random() * 0.4), 24, 0.14);
      }
      if (this.state === 'lit' && Math.random() < dt * 16) {
        const s = Math.random() < 0.5 ? -1 : 1;
        G.fx?.smoke?.({ x: pos.x + s * 3.2, y: pos.y, z: pos.z + 7 }, 0.9, 0x6a5a50);
      }
    }
    ship.update(dt);
  }
  _move(dt) {
    const { pos } = this;
    const lit = this.state === 'lit';
    if (this.state === 'hung' || lit) {
      const on = this.clamps.map((c) => c.on);
      const front = on[0] || (on[1] && !on[2]);
      const back = on[2] || (on[1] && !on[0]);
      this.tilt.to = lit ? (front && back ? 0.02 : front ? 0.16 : -0.2) : 0;
      this.tilt.step(dt);
      this.roll.to = 0;
      this.roll.step(dt);
      this.sag.step(dt);
      const buzz = lit ? 0.012 : 0;
      pos.y = HERS.y + this.sag.x * 0.12 + (Math.random() - 0.5) * buzz * 2 - (this.clamps[0].on && this.clamps[2].on ? 0 : 0.3);
      pos.x = HERS.x + (Math.random() - 0.5) * buzz;
      pos.z = HERS.z + (lit ? -0.12 : 0) + (Math.random() - 0.5) * buzz * 2;
      this._pose();
      this.root.rotation.z += Math.sin(this.t * 0.6) * 0.006;
      return;
    }
    if (this.state === 'settle') {
      this.fall += 11 * dt;
      pos.y -= this.fall * dt;
      this.tilt.to = 0;
      this.tilt.step(dt);
      this._pose();
      if (pos.y > FLOOR) return;
      pos.y = FLOOR;
      this.state = 'parked';
      this.root.rotation.set(0, 0, 0);
      this._solid();
      this.G.audio?.at?.('machine_down', pos, { vol: 0.9, range: 110 });
      this.G.fx?.burst?.('dust', { x: pos.x, y: 0.1, z: pos.z }, { r: 4 });
      return;
    }
    if (this.state !== 'dash') return;
    this.v = Math.min(30, this.v + dt * 17);
    const bow = pos.z - 5.4 - this.v * dt;
    pos.z -= this.v * dt;
    pos.y = damp(pos.y, 4.15, 1.5, dt);
    this.tilt.to = -0.09;
    this.tilt.step(dt);
    this.roll.to = 0;
    this.roll.step(dt);
    this._pose();
    if (bow > this.stop) return;
    pos.z = this.stop + 5.4;
    this.ok?.();
  }
  _clamp(c, dt) {
    if (c.on) {
      c.shake = Math.max(0, (c.shake || 0) - dt);
      c.g.position.x = HERS.x + (Math.random() - 0.5) * c.shake * 0.25;
      return;
    }
    if (!c.g.visible || dt <= 0) return;
    c.v.y -= 14 * dt;
    c.g.position.addScaledVector(c.v, dt);
    c.spin += dt * 5;
    c.g.rotation.set(c.spin, 0, c.spin * 0.7);
    if (c.g.position.y < 0.6) {
      c.g.visible = false;
      this.G.audio?.at?.('metal_crash', { x: c.g.position.x, y: 0.2, z: c.g.position.z }, { vol: 0.7, range: 60, rate: 1.3 });
      this.G.fx?.burst?.('dust', { x: c.g.position.x, y: 0.1, z: c.g.position.z }, { r: 1.2 });
    }
  }
  dispose() {
    this.loop?.stop?.(0.2);
    for (const c of this.cols || []) this.L.phys.remove(c);
    for (const c of this.clamps) c.g.removeFromParent();
    this.mat.dispose();
    this.lampMat.dispose();
    this.ship.dispose();
  }
}
const UPV = new THREE.Vector3(0, -1, 0);

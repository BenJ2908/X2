// Limpet mines. They unscrew. Then you are holding a ticking felt pudding, and you throw it: away, not down.
import * as THREE from 'three';
import * as D from '../../gfx/decks/works.js';
import { addUse } from '../../world/script.js';
import { clamp } from '../../core/util.js';
import { MINES, ground, lean } from './map.js';
import { Part } from './part.js';

const HELD = 14; // seconds it will put up with being carried
const AWAY = 5; // and with being thrown
const FAST = 21;
const v = new THREE.Vector3();
const inHand = new THREE.Matrix4().compose(
  new THREE.Vector3(0.02, -0.44, -0.86),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0.35, 0.06)),
  new THREE.Vector3(1, 1, 1),
);

class Mine {
  constructor(L, W, i) {
    Object.assign(this, { L, W, G: L.G, i, state: 'stuck', t: 0, k: 0, beep: 0 });
    const [x, z, ry] = MINES[i];
    const q = lean(x, z, new THREE.Quaternion());
    this.part = new Part(L, (b) => D.limpetMine(b, { wheel: false, lit: 5 }), { at: [x, ground(x, z), z], q, ry });
    this.wheel = new THREE.Mesh(...this._wheel());
    this.wheel.position.set(0, 0.37, 0);
    this.part.root.add(this.wheel);
    this.pos = this.part.pos;
    this.at = { x, y: ground(x, z) + 0.45, z };
    this.use = addUse(L, {
      pos: this.at,
      label: 'Unscrew the mine',
      hold: 2.2,
      keep: true,
      reach: 2.6,
      cone: 0.62,
      when: () => this.state === 'stuck' && !W.carrying,
      onHold: (k) => this.turn(k),
      fn: () => this.lift(),
    });
    // the same picture whether it is on the hull or in your hands: in hand it goes wherever the camera goes, exactly
    for (const m of [this.part.mesh, this.wheel]) m.onBeforeRender = (r, s, cam) => this.state === 'held' && this._hold(m, cam);
    L.add(this);
  }
  _wheel() {
    const p = new Part(this.L, D.limpetWheel, { at: [this.L.id ? 0 : 0, -50, 0] });
    this.L.remove(p);
    p.root.removeFromParent();
    return [p.mesh.geometry, this.part.mesh.material];
  }
  _hold(m, cam) {
    m.matrixWorld.multiplyMatrices(cam.matrixWorld, inHand);
    if (m === this.wheel) m.matrixWorld.multiply(this.wheel.matrix);
  }
  turn(k) {
    if (k > this.k && Math.floor(k * 7) !== Math.floor(this.k * 7)) this.G.audio?.at?.('crank', this.pos, { vol: 0.7, rate: 1.25 });
    this.k = k;
    this.wheel.rotation.y = -k * Math.PI * 6;
    this.wheel.position.y = 0.37 + k * 0.1;
    this.G.player.shake(0.004);
  }
  /** Off the hull and into your arms. */
  lift() {
    this.state = 'held';
    this.t = HELD;
    this.use.off = true;
    this.W.carrying = this;
    this.G.weapons.stow(true);
    this.G.audio?.play?.('mine_off');
    this.G.player.kick(1.5, 0);
    for (const m of [this.part.mesh, this.wheel]) {
      m.frustumCulled = false;
      m.castShadow = false;
    }
    this.throwing = addUse(this.L, {
      follow: () => v.copy(this.G.player.eye).add(this.G.player.dir),
      label: 'Throw it',
      cone: -1,
      thru: true,
      fn: () => this.throw(),
    });
    this.onLift?.();
  }
  throw() {
    if (this.state !== 'held') return;
    const P = this.G.player;
    this.throwing.remove();
    this.W.carrying = null;
    this.state = 'thrown';
    this.t = AWAY;
    this.pos.copy(P.eye).addScaledVector(P.dir, 0.9);
    this.pos.y -= 0.35;
    this.vel = P.dir.clone().multiplyScalar(FAST);
    this.vel.y = Math.max(this.vel.y + 2.2, -FAST);
    this.spin = new THREE.Vector3(3.1, 1.2, 0.6);
    this.part.root.quaternion.copy(this.G.engine.camera.quaternion);
    for (const m of [this.part.mesh, this.wheel]) m.frustumCulled = true;
    this.G.audio?.play?.('clapper_throw');
    P.kick(-2.4, 0);
    this.G.weapons.stow(false);
    this.onThrow?.();
  }
  update(dt) {
    if (this.state === 'gone') return;
    const { G } = this;
    const P = G.player;
    this.t -= dt;
    this.beep -= dt;
    if (this.state === 'held') {
      this.pos.copy(P.eye);
      if (G.input.hit('fire')) return this.throw();
      if (this.beep < 0) {
        G.audio?.play?.('mine_tick', { rate: 1 + 0.4 * (1 - this.t / HELD) });
        this.beep = clamp(this.t / HELD, 0.12, 1) * 0.8;
      }
    } else if (this.state === 'thrown') this._fly(dt, P);
    else if (this.beep < 0) {
      this.beep = 1.3;
      if (this.pos.distanceTo(P.pos) < 14) G.audio?.at?.('mine_tick', this.pos, { vol: 0.5, range: 14 });
    }
    if (this.state !== 'stuck' && this.t <= 0) this.burst();
  }
  _fly(dt, P) {
    const { root } = this.part;
    this.pos.addScaledVector(this.vel, dt);
    root.rotateX(this.spin.x * dt);
    root.rotateY(this.spin.y * dt);
    // off the plating again if it was thrown at the plating
    const g = ground(this.pos.x, this.pos.z) + 0.2;
    if (this.pos.y < g && this.vel.y < 0) {
      this.pos.y = g;
      this.vel.y *= -0.55;
      this.G.audio?.at?.('land_soft', this.pos, { range: 30 });
    }
    if (this.beep < 0 && this.pos.distanceTo(P.pos) < 30) {
      this.beep = 0.3;
      this.G.audio?.at?.('mine_tick', this.pos, { vol: 0.8, range: 30 });
    }
  }
  /** It does not make a noise. */
  burst() {
    const { G } = this;
    const P = G.player;
    if (this.state === 'held') {
      this.throwing.remove();
      this.W.carrying = null;
      G.weapons.stow(false);
      this.pos.copy(P.eye).addScaledVector(P.dir, 0.7);
    }
    const d = this.pos.distanceTo(P.pos);
    this.state = 'gone';
    this.part.show(false);
    G.fx?.burst?.('mine', this.pos, { r: 13 });
    this.L.flash(this.pos.x, this.pos.y, this.pos.z, 0xbff6ea, 90, 60, 0.5);
    if (d < 15) {
      const away = v.copy(P.pos).sub(this.pos).setY(0).normalize();
      P.vel.addScaledVector(away, 9);
      P.vel.y += 6;
      P.shake(0.7);
      P.hurt({ dmg: Math.min(62, 75 * (1 - d / 17)), from: this.pos.clone(), kind: 'blast' });
    }
    for (const a of [...this.L.actors]) {
      const e = a.pos.distanceTo(this.pos);
      if (e > 11 || a.down || a.team === 'crew') continue;
      const dir = a.pos.clone().sub(this.pos).setY(0).normalize();
      a.hurt({ dmg: 160 * (1 - e / 13), dir, push: 8, fall: 'fling', blast: true, kind: 'blast', by: P });
    }
    this.onGone?.(d);
  }
  /** Gone before the player came: an earlier beat dealt with it. */
  clear() {
    if (this.state === 'gone') return;
    this.throwing?.remove();
    this.use.off = true;
    this.state = 'gone';
    this.part.show(false);
  }
  dispose() {
    this.wheel.geometry.dispose();
  }
}

export class Mines {
  constructor(S, L, W) {
    Object.assign(this, { S, W, list: MINES.map((_, i) => new Mine(L, W, i)) });
  }
  get left() {
    return this.list.filter((m) => m.state !== 'gone');
  }
  clear(...n) {
    for (const i of n) this.list[i].clear();
  }
  /** One mine, from finding it to seeing it go. o: { text, note }. Resolves with how far away it went off. */
  async deal(i, o = {}) {
    const { S } = this;
    const m = this.list[i];
    const P = S.G.player;
    const ahead = () => ({ x: P.eye.x - Math.sin(P.yaw) * 1.2, y: P.eye.y + 0.55, z: P.eye.z - Math.cos(P.yaw) * 1.2 });
    const goal = () => {
      if (m.state === 'stuck') S.objective(o.text, () => m.at, { kind: 'use', up: 0.9, note: o.note });
      else S.objective('Throw it away from the station.', ahead, { kind: 'use' });
      if (m.state !== 'stuck') S.G.hud.marker('goal', null);
    };
    goal();
    await S.until(() => m.state !== 'stuck');
    if (m.state === 'held') {
      goal();
      S.hint('{fire} Throw it', 6);
    }
    await S.until(() => m.state === 'thrown' || m.state === 'gone');
    S.done();
    S.hint('', 0);
    await S.until(() => m.state === 'gone');
    return m.pos.distanceTo(P.pos);
  }
}

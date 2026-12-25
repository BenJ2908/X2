// The Long Rest: nine hundred metres of bell tower on its side, padded, coming out of the dust and taking the sound with it.
// Six lids open and shut in an order that can be learned. A lamp warms a second before each one, which is about how long a
// shot takes to get there.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../../core/util.js';
import { makeShip } from '../../gfx/ships.js';
import { Foe, Mine, bearing } from './foes.js';

const V = () => new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0);
const [a, b, c] = [V(), V(), V()];
const [q0, q1, q2] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const HAZE = 2700; // metres of dust it takes to lose something this size
const TELL = 1.15;

/** Built once, ahead of time, because it is a lot of felt. */
export function makeRest(G, sky) {
  const u = sky.bd.u;
  const ship = makeShip(G, 'rest', { outside: true, fine: false, bd: { toSky: u.uToSky.value, sun: u.uSun.value } });
  ship.haze(HAZE * sky.bd.scale);
  ship.root.visible = false;
  sky.root.add(ship.root);
  return ship;
}

export class LongRest extends Foe {
  constructor(T, e) {
    super(T, 'rest');
    this.ship = T.rest;
    this.root = this.ship.root;
    this.ship.busy = true;
    this.root.visible = true;
    this.root.scale.setScalar(1);
    this.from = bearing(e.from);
    this.at = bearing(e.at);
    this.order = e.order || [2, 5, 1, 4, 6, 3];
    this.open = (e.open || 2.6) * T.lid;
    this.full = Math.max(3, Math.round((e.hp || 7) * T.tough));
    this.points = 600;
    this.mark = false;
    this.big = true;
    this.state = 'come';
    this.arrive = e.arrive || 17;
    this.lids = this.ship.gardens.map((g, i) => {
      g.dead = false;
      g.to = g.k = 0;
      return { g, i, hp: this.full, pos: V(), was: V(), lamp: 0 };
    });
    this.lamps = 1;
    this.step = -1; // which place in the order
    this.clock = 0;
    this.balls = 6;
    this.list = 0;
    this._pose(0);
    this.was.copy(this.pos);
  }
  get left() {
    return this.lids.reduce((n, l) => n + (l.hp > 0 ? 1 : 0), 0);
  }
  /** The lid that is open, or about to be. */
  get now() {
    const l = this.lids[this.order[this.step] - 1];
    return this.state === 'breathe' && l && l.hp > 0 ? l : null;
  }
  _pose(dt) {
    const k = smooth(clamp(this.t / this.arrive));
    const e = 1 - Math.pow(1 - clamp(this.t / this.arrive), 2.4);
    this.pos.lerpVectors(this.from, this.at, e);
    // bow on until it is well out of the dust, then broadside, gardens toward the gun
    a.copy(this.pos).setY(0).normalize();
    const side = Math.atan2(-a.x, -a.z) - Math.PI / 2;
    q0.setFromAxisAngle(Y, side + Math.PI / 2 + Math.PI - 0.5);
    q1.setFromAxisAngle(Y, side);
    this.q.slerpQuaternions(q0, q1, smooth(clamp((k - 0.3) / 0.7)));
    // it never quite holds still
    this.pos.y += Math.sin(this.t * 0.23) * 14;
    this.pos.addScaledVector(b.set(0, 0, -1).applyQuaternion(this.q), Math.sin(this.t * 0.11) * 40 * k);
    q2.setFromAxisAngle(b.set(0, 0, 1), Math.sin(this.t * 0.31) * 0.03);
    this.q.multiply(q2);
  }
  update(dt) {
    const T = this.T;
    this.t += dt;
    this.was.copy(this.pos);
    for (const l of this.lids) l.was.copy(l.pos);
    if (this.state === 'go') this._go(dt);
    else this._pose(dt);
    if (this.state === 'come') {
      if (!this.seen && this.t > this.arrive * 0.2) {
        this.seen = true;
        T.event('rest', { phase: 'appear' });
      }
      if (!this.quiet && this.t > this.arrive * 0.52) {
        this.quiet = true;
        T.hush(true);
        T.event('rest', { phase: 'silence' });
      }
      if (this.t > this.arrive) {
        this.state = 'breathe';
        this._next();
        T.event('rest', { phase: 'breathe', order: this.order });
      }
    } else if (this.state === 'breathe') this._breathe(dt);
    this.root.position.copy(this.pos);
    this.root.quaternion.copy(this.q);
    this.ship.update(dt);
    this.root.updateMatrixWorld(true);
    for (const l of this.lids) {
      l.pos
        .set(l.g.root.position.x, l.g.root.position.y, l.g.root.position.z)
        .multiply(this.root.scale)
        .applyQuaternion(this.q)
        .add(this.pos);
      if (!l.g.dead) l.g.u.uGlow.value = 0.35 + l.lamp;
      if (l.fresh === undefined) l.was.copy(l.pos);
      l.fresh = false;
    }
  }
  _next() {
    for (let i = 0; i < 6; i++) {
      this.step = (this.step + 1) % 6;
      if (this.lids[this.order[this.step] - 1].hp > 0) break;
    }
    this.clock = -TELL;
  }
  _breathe(dt) {
    const T = this.T;
    const l = this.lids[this.order[this.step] - 1];
    this.clock += dt;
    if (l.hp > 0) {
      l.lamp = this.clock < 0 ? 5 * smooth(1 + this.clock / TELL) : damp(l.lamp, this.clock < this.open ? 3 : 0, 5, dt);
      if (this.clock < 0 && !l.told) {
        l.told = true;
        T.sound('rest_hush', l.pos, { vol: 0.5 });
        T.event('rest', { phase: 'tell', n: this.order[this.step] });
      }
      l.g.open(this.clock > -0.12 && this.clock < this.open ? 1 : 0);
    }
    if (this.clock > this.open + 0.75 || l.hp <= 0) {
      l.told = false;
      l.lamp = 0;
      this._next();
    }
    // it sheds felt, as anything that old would
    if ((this.balls -= dt) <= 0) {
      this.balls = 7.5 * T.pace;
      if (T.count('mine') < 4) {
        a.set(40, -20, -250).applyQuaternion(this.q).add(this.pos);
        const m = new Mine(T, { speed: 46 }, a.lerp(b.set(0, 6, 0), 0.35));
        T.add(m);
      }
    }
  }
  /** Lids that are open can be hurt. Everything else about it swallows. */
  strike(bolt, slack, at) {
    if (this.state !== 'breathe') return null;
    for (const l of this.lids) {
      a.copy(bolt.was).sub(l.pos);
      b.copy(bolt.at).sub(bolt.was);
      const k = clamp(-a.dot(b) / (b.lengthSq() || 1));
      if (a.addScaledVector(b, k).length() > 47 + slack) continue;
      at.copy(bolt.was).addScaledVector(b, k);
      return l.hp > 0 && l.g.k > 0.3 ? l : 'swallow';
    }
    // the hull, as a long round bar
    a.copy(bolt.at).sub(this.pos).applyQuaternion(q0.copy(this.q).invert());
    c.copy(bolt.was).sub(this.pos).applyQuaternion(q0);
    if (Math.sign(c.x - 50) !== Math.sign(a.x - 50) && Math.abs(a.y) < 62 && a.z > -430 && a.z < 460) {
      at.copy(bolt.at);
      return 'swallow';
    }
    return null;
  }
  /** One bolt into an open lid. Returns true if that was its last. */
  wound(l, at) {
    l.hp--;
    l.g.flash(1);
    this.burst(at, 3.4, 0.4, 0.62, 0.6);
    if (l.hp > 0) return false;
    l.g.kill();
    l.lamp = 0;
    for (let i = 0; i < 5; i++)
      this.burst(
        a
          .copy(l.pos)
          .add(b.set(this.T.rng() - 0.5, this.T.rng() - 0.5, this.T.rng() - 0.5).multiplyScalar(60))
          .clone(),
        5,
      );
    for (let i = 0; i < 4; i++)
      this.T.sky.puff(
        1,
        l.pos,
        this.pos.x * -0.004,
        this.pos.y * -0.004,
        this.pos.z * -0.004,
        1.2 + i * 0.4,
        20,
        150 + i * 60,
        1,
        0.8,
        0.5,
        0.8,
      );
    this.list += 0.022;
    if (this.left) return true;
    this.state = 'go';
    this.out = 0;
    this.away0 = this.pos.clone();
    this.q0 = this.q.clone();
    return true;
  }
  /** It does not explode. It lets its breath go, turns round, and leaves. */
  _go(dt) {
    const T = this.T;
    this.out += dt;
    const t = this.out;
    const k = smooth(clamp((t - 2) / 9));
    this.lamps = damp(this.lamps, 0, 0.55, dt);
    this.ship.lamps(this.lamps * (0.8 + 0.2 * Math.sin(t * 13)));
    this.root.scale.set(1, lerp(1, 0.74, smooth(clamp(t / 5))), lerp(1, 0.95, smooth(clamp(t / 6))));
    const turn = q1.setFromAxisAngle(Y, -1.35 * smooth(clamp((t - 1.5) / 9)));
    this.q
      .copy(this.q0)
      .premultiply(turn)
      .multiply(q2.setFromAxisAngle(b.set(0, 0, 1), -0.16 * smooth(clamp(t / 5))));
    b.set(0, 0, -1).applyQuaternion(this.q);
    this.pos
      .copy(this.away0)
      .addScaledVector(b, 260 * k * k)
      .addScaledVector(a.copy(this.away0).setY(0).normalize(), 2700 * Math.pow(clamp((t - 2.5) / 13), 1.7));
    this.pos.y += 160 * k * k;
    if (!this.told && t > 0.35) {
      this.told = true;
      T.hush(false);
      T.event('rest', { phase: 'done' });
    }
    if (t > 11 && !this.passed) {
      this.passed = true;
      this.alive = false;
      T.event('rest', { phase: 'gone' });
    }
    if (t > 15.5) this.away = true;
  }
  draw() {}
  /** Put it back in its box. */
  leave() {
    this.ship.busy = false;
    this.root.visible = false;
    this.ship.lamps(1);
    this.root.scale.setScalar(1);
  }
}

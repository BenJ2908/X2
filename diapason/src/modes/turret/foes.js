// Everything the gunner is allowed to shoot at. Nobody is inside any of it: what is hit sags, folds and drifts away.
// Places are in the gun-house's own frame (see sky.js). T is the Turret: see turret.js for what it offers.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth, TAU } from '../../core/util.js';
import { DEG } from './models.js';
import { STREETS } from './waves.js';

const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const ZERO = V();
const [d1, d2, d3, a0, a1] = [V(), V(), V(), V(), V()];
const [q1, q2, m1] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Matrix4()];

/** A place from a bearing [azimuth, elevation, metres]: degrees, positive to the left and up. */
export function bearing([az, el, r], out = V()) {
  const c = Math.cos(el * DEG) * r;
  return out.set(-Math.sin(az * DEG) * c, 3.5 + Math.sin(el * DEG) * r, -Math.cos(az * DEG) * c);
}

export class Foe {
  constructor(T, kind) {
    this.T = T;
    this.kind = kind;
    this.fleet = T.sky.fleets.get(kind);
    this.pos = V();
    this.was = V();
    this.vel = V();
    this.q = new THREE.Quaternion();
    this.scale = 1;
    this.r = 10; // how big it is to a bolt
    this.hp = this.full = 1;
    this.points = 100;
    this.t = this.flash = this.fold = this.sag = this.gone = 0;
    this.beat = this.breath = 0;
    this.glow = 1;
    this.seed = T.rng();
    this.alive = true; // still worth shooting at
    this.away = false; // to be forgotten
    this.mark = true; // may be picked out by the sight
    this.threat = 0; // how much it wants dealing with, for the gunner who helps
  }
  /** Head for a point at a speed; turn is how briskly. Returns how far off it is. */
  steer(to, speed, turn, dt) {
    d1.copy(to).sub(this.pos);
    const d = d1.length() || 1;
    this.vel.lerp(d1.multiplyScalar(speed / d), 1 - Math.exp(-turn * dt));
    this.pos.addScaledVector(this.vel, dt);
    return d;
  }
  /** Look where it is going, leaning into the turn. */
  face(k, dt, roll = 0) {
    if (this.vel.lengthSq() < 0.01) return;
    m1.lookAt(ZERO, this.vel, UP);
    q1.setFromRotationMatrix(m1);
    if (roll) q1.multiply(q2.setFromAxisAngle(Z, roll));
    this.q.slerp(q1, 1 - Math.exp(-k * dt));
  }
  /** How near a bolt came this frame, both of them moving. Leaves the place in `at`. */
  near(b, at) {
    a0.copy(b.was).sub(this.was);
    a1.copy(b.at).sub(this.pos).sub(a0);
    const k = clamp(-a0.dot(a1) / (a1.lengthSq() || 1));
    a0.addScaledVector(a1, k);
    at.copy(b.was).lerp(b.at, k);
    return a0.length();
  }
  /** What a bolt does to it: 'hit', 'swallow' or null. */
  meets(b, slack, at) {
    return this.near(b, at) < this.r + slack ? 'hit' : null;
  }
  /** One bolt's worth. Returns true if that finished it. */
  take(at, b) {
    this.flash = 1;
    this.hp--;
    this.hurt?.(at, b);
    if (this.hp > 0) return false;
    this.alive = this.mark = false;
    this.dead = 0;
    this.spin = d1
      .set(this.T.rng() - 0.5, this.T.rng() - 0.5, this.T.rng() - 0.5)
      .normalize()
      .clone();
    this.whirl = 1.5 + this.T.rng() * 2.5;
    this.fell?.(at, b);
    return true;
  }
  /** Going down: folded, turning over, and dissolving into lint. */
  sink(dt, { fall = 16, drag = 0.7, sec = 3.4, quick = 4 } = {}) {
    this.dead += dt;
    this.fold = damp(this.fold, 1, quick, dt);
    this.glow = damp(this.glow, 0, 3, dt);
    this.vel.multiplyScalar(Math.exp(-drag * dt));
    this.vel.y -= fall * dt;
    this.pos.addScaledVector(this.vel, dt);
    this.q.premultiply(q1.setFromAxisAngle(this.spin, this.whirl * dt));
    this.gone = clamp((this.dead - sec * 0.55) / (sec * 0.45));
    if (this.dead > sec || this.pos.y < -160) this.away = true;
  }
  update(dt) {
    this.t += dt;
    this.was.copy(this.pos);
    this.flash = Math.max(0, this.flash - dt * 7);
    if (this.dead === undefined) this.fly(dt);
    else this.sink(dt);
  }
  draw() {
    this.fleet?.put(this.pos, this.q, this.scale, this.flash, this.fold, this.beat, this.seed, this.glow, this.sag, this.gone, this.breath);
  }
  /** Lint, scraps of cloth and a small bright star. */
  burst(at, k, r = 0.42, g = 0.4, b = 0.66) {
    const S = this.T.sky;
    const R = this.T.rng;
    S.puff(2, at, 0, 0, 0, 0.22, 5 * k, 15 * k, 1, 0.86, 0.6, 5);
    for (let i = 0; i < 4; i++)
      S.puff(
        0,
        at,
        (R() - 0.5) * 18 * k + this.vel.x * 0.4,
        (R() - 0.3) * 14 * k + this.vel.y * 0.4,
        (R() - 0.5) * 18 * k + this.vel.z * 0.4,
        0.9 + R() * 0.9,
        3 * k,
        13 * k,
        r,
        g,
        b,
        0.8,
      );
    for (let i = 0; i < 5; i++)
      S.puff(
        4,
        at,
        (R() - 0.5) * 44 * k,
        (R() - 0.2) * 36 * k,
        (R() - 0.5) * 44 * k,
        0.9 + R() * 0.8,
        1.1 * k,
        0.8 * k,
        r * 1.3,
        g * 1.3,
        b * 1.3,
        1,
      );
  }
}

// ---- drogue ------------------------------------------------------------------------------------------------------
/** Striped canvas on a hundred and fifty metres of string, behind a tug that does not look round. */
export class Drogue extends Foe {
  constructor(T, e) {
    super(T, 'drogue');
    this.a = bearing(e.from);
    this.b = bearing(e.to);
    this.len = this.a.distanceTo(this.b);
    this.rate = (e.speed * 2 * T.fly) / (Math.PI * this.len);
    this.s = 0.13;
    this.scale = 3.3;
    this.r = 6.5;
    this.hp = this.full = e.hp || 3;
    this.tug = new Foe(T, 'tug');
    this.tug.scale = 2.6;
    this.rope = V();
    this._go(0, true);
    this.was.copy(this.pos);
  }
  _go(dt, now) {
    this.s += this.rate * dt;
    const g = this.tug;
    const at = (s, out) => out.lerpVectors(this.a, this.b, 0.5 - 0.5 * Math.cos(Math.PI * s));
    const lag = 150 / this.len;
    at(this.s + lag * 0.9, d2);
    g.vel
      .copy(d2)
      .sub(g.pos)
      .multiplyScalar(dt ? 1 / dt : 1);
    g.pos.copy(d2);
    if (now) g.vel.copy(this.b).sub(this.a);
    g.face(now ? 1e3 : 2.4, dt || 1, 0);
    if (!this.alive) return;
    at(this.s, d3);
    d3.y -= 9 + Math.sin(this.t * 1.3 + this.seed * 9) * 5;
    d3.x += Math.sin(this.t * 0.9) * 4;
    this.vel
      .copy(d3)
      .sub(this.pos)
      .multiplyScalar(dt ? 1 / dt : 0);
    this.pos.copy(d3);
    if (now) this.vel.copy(g.vel);
    this.face(now ? 1e3 : 3, dt || 1, Math.sin(this.t * 2) * 0.2);
  }
  fly(dt) {
    const legs = Math.floor(this.s);
    this._go(dt);
    if (Math.floor(this.s) > legs) this.T.event('again', { kind: 'drogue' });
    this.breath = 0.05 * Math.sin(this.t * 7);
    this.sag = 0;
  }
  hurt(at) {
    this.burst(at, 0.8, 0.8, 0.24, 0.13);
  }
  fell(at) {
    this.burst(at, 1.5, 0.8, 0.62, 0.42);
    this.limp = 0;
  }
  update(dt) {
    super.update(dt);
    if (this.alive) return;
    this._go(dt);
    this.limp += dt;
    this.away = this.limp > 4.5;
    this.tug.gone = clamp((this.limp - 3.2) / 1.2);
  }
  sink(dt) {
    super.sink(dt, { fall: 14, sec: 3.2, quick: 3, drag: 0.9 });
    this.away = false;
  }
  draw() {
    if (this.gone < 1) super.draw();
    this.tug.draw();
    const S = this.T.sky;
    d1.set(0, 0, -15).applyQuaternion(this.q).add(this.pos);
    d2.set(0, 0, 11).applyQuaternion(this.tug.q).add(this.tug.pos);
    if (!this.alive)
      d1.copy(d2)
        .addScaledVector(this.tug.vel, -Math.max(0.1, 1.4 - this.limp * 0.3))
        .setY(d2.y - this.limp * 40);
    S.wire(d2, d1, 0.35, 0.85, 0.75, 0.55);
  }
}

// ---- moths ---------------------------------------------------------------------------------------------------------
/** Keeps a flock in the air and sends a few of them down at a time. */
export class Flock {
  constructor(T, e) {
    this.T = T;
    this.at = bearing(e.at);
    this.pack = (e.pack || 1) + T.grade.more;
    this.every = (e.every || 3) * T.pace;
    this.side = e.side || 0;
    this.clock = 1.2;
    this.t = 0;
    this.r = V().set(-this.at.z, 0, this.at.x).normalize(); // across the line of sight
    const from = bearing(e.from);
    this.m = Array.from({ length: e.n }, (_, i) => new Moth(T, this, from, i, e.n));
  }
  /** Where moth i would like to be: a slow knot in the air, tied differently for each. */
  post(m, out) {
    const p = m.phase + this.t * m.pace;
    const k = Math.sin(this.t * 0.19) * 60;
    return out
      .copy(this.at)
      .addScaledVector(this.r, Math.cos(p) * m.wide + k)
      .addScaledVector(UP, Math.sin(p * 2 + m.seed) * 30 + Math.sin(this.t * 0.9 + m.seed * 20) * 9)
      .addScaledVector(d3.copy(this.at).normalize(), Math.sin(p) * 70);
  }
  update(dt) {
    this.t += dt;
    const here = this.m.filter((m) => m.alive);
    this.m = here;
    this.clock -= dt * (here.length <= this.pack ? 1.35 : 1);
    if (this.clock > 0) return here.length > 0;
    const ready = here.filter((m) => m.state === 'mill');
    if (!ready.length) return here.length > 0;
    this.clock = this.every * (0.9 + this.T.rng() * 0.3);
    const side = this.side || (this.T.rng() < 0.5 ? -1 : 1);
    ready.slice(0, this.pack).forEach((m, i) => m.peel(side, i * 0.42));
    return true;
  }
}

/** Felt wings, one glass eye. Dithers beautifully until it makes up its mind. */
export class Moth extends Foe {
  constructor(T, flock, from, i, n) {
    super(T, 'moth');
    this.flock = flock;
    this.phase = (i / n) * TAU;
    this.pace = 0.42 + T.rng() * 0.2;
    this.wide = 80 + T.rng() * 70;
    this.scale = 2.7;
    this.r = 9.5;
    this.state = 'come';
    this.lag = i * 0.34;
    this.pos
      .copy(from)
      .addScaledVector(flock.r, (T.rng() - 0.5) * 320)
      .addScaledVector(UP, (T.rng() - 0.5) * 200);
    this.vel.copy(flock.at).sub(this.pos).normalize().multiplyScalar(200);
    this.face(1e3, 1);
    this.was.copy(this.pos);
    this.wing = T.rng() * 6;
    this.goal = V();
  }
  peel(side, late) {
    this.state = 'peel';
    this.wait = late;
    this.dive = 0;
    this.side = side;
    this.loosed = 0;
    this.threat = 1;
    this.T.event('peel', { side });
  }
  fly(dt) {
    const T = this.T;
    const fly = T.fly;
    let beat = 9;
    let roll = 0;
    if (this.state === 'come') {
      // never straight in: each of them has its own idea of the way
      this.flock.post(this, this.goal);
      const off = clamp(this.pos.distanceTo(this.goal) / 900) * 230;
      this.goal
        .addScaledVector(this.flock.r, Math.sin(this.t * 1.7 + this.seed * 20) * off)
        .addScaledVector(UP, Math.cos(this.t * 1.3 + this.seed * 31) * off * 0.5);
      const d = this.steer(this.goal, clamp((this.pos.distanceTo(this.goal) - 60) * 0.9, 90, 330), 2, dt);
      if (d < 90) this.state = 'mill';
    } else if (this.state === 'mill') {
      this.threat = 0.2;
      this.flock.post(this, this.goal);
      const j = this.t * 2.3 + this.seed * 40;
      this.goal.y += Math.sin(j * 1.7) * 14;
      this.goal.addScaledVector(this.flock.r, Math.sin(j) * 16);
      this.steer(this.goal, clamp(this.pos.distanceTo(this.goal) * 1.3, 24, 92) * fly, 2.6, dt);
    } else if (this.state === 'peel') {
      // up on one wing, and over
      if ((this.wait -= dt) > 0) return this.steer(this.flock.post(this, this.goal), 60, 2, dt);
      if (!this.dive) {
        T.sound('whiz', this.pos, { vol: 0.8, rate: 0.5 });
        T.sky.puff(5, this.pos, 0, 0, 0, 0.5, 10, 14, 0.5, 1, 0.9, 5);
      }
      this.dive += dt;
      this.goal
        .copy(this.pos)
        .addScaledVector(UP, 90)
        .addScaledVector(this.flock.r, -this.side * 70);
      this.steer(this.goal, 74 * fly, 3.4, dt);
      roll = this.side * 1.4 * smooth(this.dive / 0.5);
      beat = 3;
      if (this.dive > 0.72) {
        this.state = 'dive';
        this.dive = 0;
      }
    } else if (this.state === 'dive') {
      this.dive += dt;
      // past the glass on one side, a little above it
      this.goal.set(-this.side * 44, 22 + this.seed * 26, 6);
      const d = this.steer(this.goal, lerp(96, 172, smooth(this.dive / 1.6)) * fly, 2.3, dt);
      beat = 0;
      this.glow = damp(this.glow, 2.6, 4, dt);
      // one on the way in, and one more from close to if nobody has minded the first
      if (this.loosed < 2 && d < (this.loosed ? 120 : 250)) {
        this.loosed++;
        T.add(new Dart(T, this));
      }
      if (d < 46) {
        this.state = 'away';
        this.dive = 0;
        this.threat = 0;
        this.glow = 1;
        T.pass(this);
      }
    } else {
      this.dive += dt;
      this.goal.set(-this.side * 420, 210, 260);
      if (this.dive > 1.6) this.flock.post(this, this.goal);
      this.steer(this.goal, 165 * fly, this.dive < 1.6 ? 1.1 : 1.5, dt);
      beat = 13;
      if (this.dive > 3 && this.pos.distanceTo(this.goal) < 150) this.state = 'mill';
    }
    // the wing beat: folded in a dive, otherwise never quite regular
    this.wing += dt * beat * (0.8 + 0.4 * this.seed);
    const w = beat ? 0.18 + 0.62 * Math.sin(this.wing) : 0.86 + 0.05 * Math.sin(this.t * 40);
    this.beat = damp(this.beat, w, beat ? 26 : 7, dt);
    d2.copy(this.vel).normalize();
    roll += clamp(d2.dot(this.flock.r) * 0.5, -0.6, 0.6);
    this.face(this.state === 'dive' ? 9 : 4.5, dt, -roll);
    return undefined;
  }
  fell(at) {
    this.burst(at, 1.05);
    this.points = this.state === 'dive' ? 150 : 100;
    this.kill = this.state;
  }
}

/** What a moth lets go of: a felt plug with a cold middle. */
export class Dart extends Foe {
  constructor(T, moth) {
    super(T, 'dart');
    this.fleet = T.sky.fleets.get('mine');
    this.pos.copy(moth.pos);
    this.was.copy(this.pos);
    this.to = V().set((T.rng() - 0.5) * 5 - moth.side * 2, 4.5 + T.rng() * 2, -2);
    this.scale = 1.7;
    this.r = 3;
    this.points = 40;
    this.mark = false;
    this.glow = 1.6;
    this.late = 0;
    this.minor = true; // does not count toward an empty sky, or a streak
  }
  fly(dt) {
    const d = this.steer(this.to, 205 * this.T.fly, 30, dt);
    this.q.setFromUnitVectors(Z, d1.copy(this.vel).normalize().negate());
    if ((this.late -= dt) <= 0) {
      this.late = 0.045;
      this.T.sky.puff(0, this.pos, 0, 0, 0, 0.6, 1.4, 3.4, 0.36, 0.62, 0.62, 0.6);
    }
    if (d < 11 || this.t > 3) {
      this.away = true;
      this.T.harm('dart', this.pos, 0.1);
    }
  }
  fell(at) {
    this.burst(at, 0.5);
  }
}

// ---- bombers ----------------------------------------------------------------------------------------------------------
/** Three bolsters and a mattress, in a line, in no hurry, and thirty metres across. */
export class Bomber extends Foe {
  constructor(T, e, i) {
    super(T, 'bomber');
    this.a = bearing(e.from);
    this.b = bearing(e.to);
    this.run = V().copy(this.b).sub(this.a);
    this.len = this.run.length();
    this.run.normalize();
    this.speed = (e.speed || 90) * T.fly;
    this.at = -i * 135;
    this.off = (i & 1 ? 1 : -1) * (i ? 42 : 0);
    this.scale = 4.2;
    this.r = 17;
    this.hp = this.full = e.hp || 7;
    this.points = 300;
    this.load = 2;
    this.threat = 0.5;
    this.vel.copy(this.run).multiplyScalar(this.speed);
    this._put();
    this.was.copy(this.pos);
    this.face(1e3, 1);
  }
  _put() {
    d2.set(-this.run.z, 0, this.run.x).normalize();
    this.pos.copy(this.a).addScaledVector(this.run, this.at).addScaledVector(d2, this.off);
    this.pos.y += Math.sin(this.t * 0.5 + this.seed * 9) * 7;
  }
  fly(dt) {
    const near = this.pos.dot(this.vel) / this.speed; // metres short of the closest it will come
    this.at += this.speed * dt;
    this._put();
    this.face(2, dt, Math.sin(this.t * 0.6) * 0.06);
    this.breath = 0.03 * Math.sin(this.t * 1.4);
    if (this.load && near > -430 + (2 - this.load) * 190) {
      this.load--;
      this.T.add(new Mute(this.T, this));
    }
    this.gone = clamp((this.at - this.len) / 260);
    if (this.gone >= 1) {
      this.away = true;
      this.T.event('through', { kind: 'bomber' });
    }
  }
  hurt(at) {
    this.burst(at, 1.1);
    this.sag = 0.35 * (1 - this.hp / this.full);
  }
  fell(at) {
    this.burst(at, 2.4);
    this.burst(this.pos, 2);
  }
  sink(dt) {
    super.sink(dt, { fall: 11, sec: 4.4, quick: 1.8, drag: 0.35 });
  }
}
/** For a trumpet a kilometre long. It would very much like to be put in yours. */
export class Mute extends Foe {
  constructor(T, from) {
    super(T, 'mute');
    this.pos.copy(from.pos);
    this.was.copy(this.pos);
    this.vel.copy(from.vel);
    this.to = V().set((T.rng() - 0.5) * 6, 7, -1);
    this.scale = 7;
    this.r = 7;
    this.hp = this.full = 2;
    this.points = 80;
    this.threat = 0.9;
    this.glow = 2;
  }
  fly(dt) {
    const d = this.steer(this.to, lerp(70, 190, clamp(this.t / 5)) * this.T.fly, 0.9 + this.t * 0.4, dt);
    this.face(3, dt, this.t * 1.2);
    if (d < 13 || this.t > 22) {
      this.away = true;
      this.T.harm('mute', this.pos, 0.12);
    }
  }
  hurt(at) {
    this.burst(at, 0.6);
  }
  fell(at) {
    this.burst(at, 1.1);
  }
}

// ---- tenders ----------------------------------------------------------------------------------------------------------------
/** A padded whale that has not come for you. It wants a street, and it drinks the wind out of it. */
export class Tender extends Foe {
  constructor(T, e) {
    super(T, 'tender');
    this.street = STREETS[e.to];
    this.id = e.to;
    this.post = bearing(this.street.at);
    this.pos.copy(bearing(e.from));
    this.was.copy(this.pos);
    this.speed = (e.speed || 60) * T.fly;
    this.scale = 5;
    this.r = 17;
    this.hp = this.full = Math.round((e.hp || 30) * T.tough);
    this.points = 500;
    this.threat = 0.75;
    this.vel.copy(this.post).sub(this.pos).normalize().multiplyScalar(this.speed);
    this.face(1e3, 1);
    this.lit = 1;
    this.smoke = 0;
    this.side = this.street.at[0] < 0 ? -1 : 1;
  }
  meets(b, slack, at) {
    // three balls in a row do for a whale
    d3.set(0, 0, 1).applyQuaternion(this.q);
    for (const k of [0, -28, 25]) {
      this.pos.addScaledVector(d3, k);
      this.was.addScaledVector(d3, k);
      const d = this.near(b, at);
      this.pos.addScaledVector(d3, -k);
      this.was.addScaledVector(d3, -k);
      if (d < (k > 0 ? 11 : 16) + slack) return 'hit';
    }
    return null;
  }
  fly(dt) {
    const T = this.T;
    this.breath = 0.035 * Math.sin(this.t * 1.1);
    if (this.fed !== undefined) return this._leave(dt);
    if (this.latched) return this._drink(dt);
    const d = this.pos.distanceTo(this.post);
    this.steer(this.post, this.speed * clamp(d / 160, 0.12, 1), 0.8, dt);
    this.face(1.4, dt, Math.sin(this.t * 0.7) * 0.07);
    if (!this.warned && d < 900) {
      this.warned = true;
      T.event('near', { street: this.id, name: this.street.name, district: this.street.i });
    }
    if (d < 26) {
      this.latched = true;
      T.event('latch', { street: this.id, name: this.street.name, district: this.street.i });
      T.sound('latch', this.pos, { vol: 0.9, rate: 0.5 });
    }
    return undefined;
  }
  _drink(dt) {
    const T = this.T;
    this.vel.set(0, 0, 0);
    this.pos.lerp(this.post, 1 - Math.exp(-2 * dt));
    // side on, like a cow at a trough
    m1.lookAt(ZERO, d1.set(this.post.z, 0, -this.post.x), UP);
    this.q.slerp(q1.setFromRotationMatrix(m1), 1 - Math.exp(-1.1 * dt));
    if ((this.sip = (this.sip || 0) - dt) <= 0) {
      this.sip = 0.14;
      d2.set((T.rng() - 0.5) * 46, -26, 0)
        .applyQuaternion(this.q)
        .add(this.pos);
      T.sky.puff(5, d2, (this.pos.x - d2.x) * 0.8, 24, (this.pos.z - d2.z) * 0.8, 0.9, 5, 3, 1, 0.75, 0.35, 3);
    }
    this.breath = 0.09 * Math.sin(this.t * 3);
    this.glow = 1.6 + Math.sin(this.t * 6) * 0.5;
    this.lit = Math.max(0, this.lit - dt / T.drink);
    T.light(this.street.i, this.lit);
    if (this.lit > 0) return;
    this.fed = 0;
    T.dark(this);
  }
  _leave(dt) {
    this.fed += dt;
    d2.set(-this.side * 200, 260, -2600).add(this.post);
    this.steer(d2, Math.min(110, 12 + this.fed * 16), 0.5, dt);
    this.face(0.8, dt);
    this.mark = this.fed < 3;
    this.gone = clamp((this.fed - 7) / 2);
    if (this.gone >= 1) this.away = true;
  }
  hurt(at) {
    this.burst(at, 0.9);
    this.sag = 0.42 * (1 - this.hp / this.full);
    this.smoke = this.hp / this.full;
  }
  fell() {
    for (let i = -1; i < 2; i++)
      this.burst(
        d2
          .set(0, i * 4, i * 22)
          .applyQuaternion(this.q)
          .add(this.pos)
          .clone(),
        2.3,
      );
    this.whirl = 0.35;
    if (this.lit < 1 && this.fed === undefined) this.T.relight(this.street.i, this.lit);
  }
  sink(dt) {
    super.sink(dt, { fall: 7, sec: 6, quick: 1.1, drag: 0.4 });
  }
  draw() {
    super.draw();
    if (!this.alive || !this.latched || this.fed !== undefined) return;
    for (const k of [-30, -6, 20]) {
      d1.set(0, -8, k).applyQuaternion(this.q).add(this.pos);
      d2.set(0, -30, k * 1.35)
        .applyQuaternion(this.q)
        .add(this.pos);
      this.T.sky.wire(d1, d2, 1.1, 0.45, 0.42, 0.62);
    }
  }
  update(dt) {
    super.update(dt);
    if (!this.alive || this.hp > this.full * 0.6) return;
    if ((this.late = (this.late || 0) - dt) > 0) return;
    this.late = 0.16;
    this.T.sky.puff(0, this.pos, 0, 6, 0, 2.6, 7, 26, 0.3, 0.29, 0.44, 0.5);
  }
}

// ---- mines ------------------------------------------------------------------------------------------------------------------
/** Wool, wound round a light. It swallows whatever you give it, unless you give it to the light. */
export class Mine extends Foe {
  constructor(T, e, at) {
    super(T, 'mine');
    if (at) this.pos.copy(at);
    else {
      const s = e.spread || [20, 6, 80];
      this.pos.copy(
        bearing([e.from[0] + (T.rng() - 0.5) * 2 * s[0], e.from[1] + (T.rng() - 0.5) * 2 * s[1], e.from[2] + (T.rng() - 0.5) * 2 * s[2]]),
      );
    }
    this.was.copy(this.pos);
    this.speed = (e.speed || 15) * T.fly;
    this.scale = 7.4;
    this.r = 8.5;
    this.seedR = 2.1;
    this.points = 80;
    this.threat = 0.35;
    this.to = V().set((T.rng() - 0.5) * 6, 6, 0);
    this.gone = 1;
    this.glow = 1.2;
  }
  meets(b, slack, at) {
    const d = this.near(b, at);
    if (d < this.seedR + slack * 0.42) return 'hit';
    return d < this.r ? 'swallow' : null;
  }
  fly(dt) {
    this.gone = Math.max(0, this.gone - dt * 0.7);
    const d = this.pos.distanceTo(this.to);
    this.steer(this.to, this.speed, 0.6, dt);
    this.pos.y += Math.sin(this.t * 0.8 + this.seed * 9) * dt * 2.2;
    // the light always looks at you
    m1.lookAt(ZERO, d1.copy(this.pos).negate(), UP);
    this.q.setFromRotationMatrix(m1).multiply(q2.setFromAxisAngle(Z, this.t * 0.25 + this.seed * 6));
    this.breath = 0.05 * Math.sin(this.t * 2 + this.seed * 6);
    this.threat = 0.35 + 0.6 * clamp(1 - d / 300);
    if (d < 17) {
      this.away = true;
      this.T.harm('mine', this.pos, 0.1);
      this.burst(this.pos, 1.6);
    }
  }
  fell() {
    this.burst(this.pos, 1.7);
    for (let i = 0; i < 3; i++)
      this.T.sky.puff(
        1,
        this.pos,
        this.pos.x * 0.004,
        this.pos.y * 0.004,
        this.pos.z * 0.004,
        0.8 + i * 0.25,
        4,
        34 + i * 16,
        0.5,
        1,
        0.9,
        1.2,
      );
  }
  sink(dt) {
    super.sink(dt, { fall: 5, sec: 1.5, quick: 5, drag: 1 });
  }
}

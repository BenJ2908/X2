// What is always going on: dust hanging in the light, pipes that hiss, joints that drip, panels that spit,
// and what comes off the ceiling when the whole station shakes.
import { P, C, glow } from './looks.js';
import { SHED } from './debris.js';
import { RING } from './rings.js';
import { pour } from './bursts.js';

const REACH = 9; // motes live this close to the camera
const PER_FRAME = 7;

export class Motes {
  constructor(fx, n) {
    this.fx = fx;
    this.n = n;
    this.pos = new Float32Array(n * 3).fill(1e6);
    this.i = 0;
    this.on = false;
  }
  enter(L) {
    this.density = L.def?.dust ?? 1;
    this.on = this.density > 0 && this.n > 0;
    this.live = Math.min(this.n, Math.round(this.n * 0.55 * this.density));
    this.pos.fill(1e6);
    this.fresh = 40; // fill the air quickly at first
  }
  /** Move a few of them each frame: those left behind go somewhere the camera can see. */
  update(cam) {
    if (!this.on) return;
    const { pos } = this;
    let budget = this.fresh > 0 ? 60 : PER_FRAME;
    if (this.fresh > 0) this.fresh--;
    for (let k = 0; k < 40 && budget > 0; k++) {
      const i = this.i;
      this.i = (this.i + 1) % this.live;
      const x = pos[i * 3] - cam.x;
      const y = pos[i * 3 + 1] - cam.y;
      const z = pos[i * 3 + 2] - cam.z;
      if (x * x + y * y + z * z < REACH * REACH) continue;
      budget--;
      this._place(i, cam);
    }
  }
  _place(i, cam) {
    const { fx, pos } = this;
    const a = Math.random() * 6.283;
    const r = REACH * Math.cbrt(0.004 + Math.random() * 0.9);
    const c = Math.random() * 1.7 - 0.85;
    const q = Math.sqrt(1 - c * c);
    const x = cam.x + Math.cos(a) * q * r;
    const y = cam.y + c * r * 0.6 + 0.4;
    const z = cam.z + Math.sin(a) * q * r;
    const L = fx.L;
    const cell = L.cellAt(x, y, z);
    if (!cell || cell.outside) return;
    const b = cell.box;
    if (b && (x < b[0] || x > b[3] || y < b[1] + 0.1 || y > b[4] || z < b[2] || z > b[5])) return;
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    fx.sample(x, y, z);
    const l = fx.mid;
    const big = Math.random() < 0.12;
    const s = big ? 0.007 + Math.random() * 0.005 : 0.0028 + Math.random() * 0.003;
    fx.p.mote(i, x, y, z, s, l.r * 1.9 + 0.02, l.g * 1.75 + 0.018, l.b * 1.5 + 0.014, big ? 0.55 : 0.85);
  }
}

const rnd = (a, b) => a + (b - a) * Math.random();
/** Things that go on until told to stop. Each gets (fx, e, dt) every frame while it is near enough to matter. */
const EMIT = {
  steam(fx, e, dt) {
    let n = due(e, dt, e.rate ?? 17);
    if (!n) return;
    fx.at(e.x, e.y, e.z);
    fx.p.scale = e.size;
    const v = 3.2 * Math.sqrt(e.size) * (0.85 + 0.25 * Math.sin(e.t * 9));
    for (; n > 0; n--) {
      fx.p.spray(P.steam, 1, e.x, e.y, e.z, e.dx, e.dy, e.dz, 0.13, v, v * 1.5);
      if (Math.random() < 0.3)
        fx.p.spray(
          P.wisp,
          1,
          e.x + e.dx * 0.5 * e.size,
          e.y + e.dy * 0.5 * e.size,
          e.z + e.dz * 0.5 * e.size,
          e.dx,
          e.dy,
          e.dz,
          0.4,
          v * 0.3,
          v * 0.6,
        );
    }
  },
  smoke(fx, e, dt) {
    let n = due(e, dt, e.rate ?? 6);
    if (!n) return;
    fx.at(e.x, e.y, e.z);
    fx.p.scale = e.size;
    fx.p.tint(e.color);
    for (; n > 0; n--) fx.p.spray(P.smoke, 1, e.x, e.y, e.z, e.dx, e.dy, e.dz, 0.4, 0.4, 0.9);
  },
  drip(fx, e, dt) {
    if ((e.wait -= dt) > 0) return;
    e.wait = rnd(0.4, 1.6) / (e.rate ?? 0.6);
    fx.at(e.x, e.y, e.z);
    if (fx.floor < -1e3) return;
    const h = Math.max(0.05, e.y - fx.floor);
    const t = Math.sqrt((2 * h) / P.drop.grav);
    fx.p.slow = 1; // it falls, and the floor answers when it gets there
    DROP.life[0] = DROP.life[1] = t;
    fx.p.put(DROP, e.x, e.y, e.z, 0, 0, 0);
    fx.r.put(
      RING.ripples,
      e.x,
      fx.floor + 0.006,
      e.z,
      0,
      1,
      0,
      0.01,
      0.3 * e.size,
      0.015,
      0.75,
      [0.1 + fx.hi.r, 0.14 + fx.hi.g * 1.1, 0.14 + fx.hi.b * 1.2],
      0.9,
      2,
      1.8,
      t,
    );
    fx.p.delay = t;
    fx.p.spray(DROPLET, 4, e.x, fx.floor + 0.01, e.z, 0, 1, 0, 0.7, 0.5, 1.2);
    fx.say('drip', e.x, fx.floor, e.z, 0.25, 0.2);
  },
  dust(fx, e, dt) {
    let n = due(e, dt, e.rate ?? 9);
    if (!n) return;
    fx.at(e.x, e.y - 0.05, e.z);
    for (; n > 0; n--) {
      const s = e.size;
      fx.p.put(P.fall, e.x + rnd(-s, s), e.y - 0.03, e.z + rnd(-s, s), 0, rnd(-0.4, 0), 0);
      if (Math.random() < 0.15) fx.p.put(P.veil, e.x + rnd(-s, s), e.y - 0.1, e.z + rnd(-s, s), 0, -0.3, 0);
    }
  },
  sparks(fx, e, dt) {
    if ((e.wait -= dt) > 0) return;
    // two or three quick spits, then a pause
    e.left = e.left > 0 ? e.left - 1 : Math.floor(rnd(1, 4));
    e.wait = e.left > 0 ? rnd(0.05, 0.13) : rnd(0.35, 1.65) / (e.rate ?? 0.6);
    fx.at(e.x, e.y, e.z);
    fx.p.scale = e.size * 1.3;
    fx.p.tint(e.color);
    fx.p.spray(P.zap, rnd(6, 14), e.x, e.y, e.z, e.dx, e.dy + 0.25, e.dz, 0.7, 1.4, 6);
    fx.p.put(P.flash, e.x, e.y, e.z, 0, 0, 0);
    fx.p.tint(null);
    if (Math.random() < 0.3) fx.p.spray(P.smoke, 1, e.x, e.y, e.z, 0, 1, 0, 0.3, 0.3, 0.7);
    fx.light(e.x + e.dx * 0.2, e.y + e.dy * 0.2, e.z + e.dz * 0.2, 0xb8ccff, 1.6 * e.size, 4, 0.06);
    fx.say('spark_zap', e.x, e.y, e.z, 0.4, 0.12);
  },
  felt(fx, e, dt) {
    let n = due(e, dt, e.rate ?? 4);
    if (!n) return;
    fx.at(e.x, e.y, e.z);
    for (; n > 0; n--) {
      const s = e.size;
      fx.p.put(P.lint, e.x + rnd(-s, s), e.y + rnd(-s, s), e.z + rnd(-s, s) * 0.2, e.dx * rnd(0.2, 1), e.dy * rnd(0.2, 1), e.dz * rnd(0.2, 1));
      if (Math.random() < 0.3) fx.p.put(P.soul, e.x + rnd(-s, s), e.y + rnd(-s, s), e.z, e.dx * 0.4, e.dy * 0.4 + 0.2, e.dz * 0.4);
    }
  },
  paper(fx, e, dt) {
    let n = due(e, dt, e.rate ?? 2.4);
    for (; n > 0; n--) fx.shed(SHED.paper, 1, e.x, e.y, e.z, e.dx, e.dy + 0.4, e.dz, 0.5, 2, 3.6, 0, true);
  },
  notes(fx, e, dt) {
    // sound leaking out of something that is too loud: hoops, one after another
    if ((e.wait -= dt) > 0) return;
    e.wait = 1 / (e.rate ?? 3);
    const c = (e.glow ??= glow(e.color || C.brass, 1.6));
    for (let i = 0; i < 3; i++) {
      const s = 0.12 + i * 0.3 * e.size;
      fx.r.put(
        RING.hoop,
        e.x + e.dx * s,
        e.y + e.dy * s,
        e.z + e.dz * s,
        e.dx,
        e.dy,
        e.dz,
        0.05 * e.size,
        (0.16 + i * 0.1) * e.size,
        0.02,
        0.6,
        c,
        0.2,
        0,
        1.8,
        i * 0.12,
      );
    }
  },
};
EMIT.gas = EMIT.steam;
EMIT.leak = EMIT.drip;
const DROP = { ...P.drop, life: [1, 1], land: false };
const DROPLET = { ...P.drop, life: [0.25, 0.4], size: [0.006, 0.006], land: true, stretch: 0 };

/** How many are due this frame at `rate` a second. */
function due(e, dt, rate) {
  e.owed += dt * rate * e.fxk;
  const n = Math.floor(e.owed);
  e.owed -= n;
  return Math.min(n, 6);
}

export class Ambient {
  constructor(fx, motes) {
    this.fx = fx;
    this.motes = new Motes(fx, motes);
    this.list = [];
    this.shaking = 0;
    this.shake = 0;
    this.owed = 0;
  }
  /** Start something. rate: how many a second. sec: stop by itself after this long. Returns a handle with stop(). */
  start(kind, pos, dir, o = {}) {
    const l = dir ? Math.hypot(dir.x, dir.y, dir.z) || 1 : 1;
    const e = {
      kind,
      run: EMIT[kind] || EMIT.steam,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      dx: dir ? dir.x / l : 0,
      dy: dir ? dir.y / l : 1,
      dz: dir ? dir.z / l : 0,
      rate: o.rate, // each kind has its own idea of how many, if nobody says
      sec: o.sec ?? Infinity,
      size: o.size ?? 1,
      color: o.color || null,
      reach: o.reach ?? 26,
      t: Math.random() * 9,
      owed: Math.random(),
      // things that come in ones start at odd moments, but never after they were meant to have stopped
      wait: Math.random() * Math.min(1.5, (o.sec ?? 9) * 0.1),
      left: 0,
      fxk: this.fx.p.k > 0.5 ? 1 : 0.6,
      stop: () => {
        const i = this.list.indexOf(e);
        if (i >= 0) this.list.splice(i, 1);
      },
      /** Follow something that moves. */
      move(p, d) {
        e.x = p.x;
        e.y = p.y;
        e.z = p.z;
        if (d) {
          e.dx = d.x;
          e.dy = d.y;
          e.dz = d.z;
        }
      },
    };
    this.list.push(e);
    return e;
  }
  /** The station takes a knock. strength 0..1: dust comes off the ceiling round the camera for a second or two. */
  quake(strength) {
    this.shake = Math.max(this.shaking > 0 ? this.shake : 0, strength);
    this.shaking = Math.max(this.shaking, 0.5 + strength * 1.5);
  }
  update(dt) {
    const cam = this.fx.camera.position;
    this.motes.update(cam);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.t += dt;
      if ((e.sec -= dt) < 0) {
        this.list.splice(i, 1);
        continue;
      }
      const x = e.x - cam.x;
      const y = e.y - cam.y;
      const z = e.z - cam.z;
      if (x * x + y * y + z * z < e.reach * e.reach) e.run(this.fx, e, dt);
    }
    if (this.shaking > 0) this._shake(dt, cam);
  }
  _shake(dt, cam) {
    const { fx } = this;
    this.shaking -= dt;
    this.owed += dt * 16 * this.shake * fx.p.k;
    const m = fx.camera.matrixWorld.elements;
    const ahead = Math.atan2(-m[10], -m[8]);
    while (this.owed > 1) {
      this.owed--;
      const a = ahead + (Math.random() < 0.75 ? rnd(-0.75, 0.75) : rnd(-3.1, 3.1)); // mostly where you are looking
      const r = 1.6 + 9 * Math.random();
      const x = cam.x + Math.cos(a) * r;
      const z = cam.z + Math.sin(a) * r;
      const hit = fx.L.phys.ray(x, cam.y, z, 0, 1, 0, 14, 2);
      if (!hit || hit.t < 0.3) continue;
      fx.at(x, hit.y - 0.1, z);
      pour(fx.p, x, hit.y, z);
      if (Math.random() < 0.4) fx.p.put(P.veil, x, hit.y - 0.15, z, 0, -0.4, 0, 0.1);
      if (Math.random() < 0.25 * this.shake) fx.shed(SHED.stone, 1, x, hit.y - 0.04, z, 0, -1, 0, 0.3, 0.1, 0.5);
      if (fx.floor > -1e3 && Math.random() < 0.5) fx.p.put(P.leap, x + rnd(-1, 1), fx.floor + 0.02, z + rnd(-1, 1), 0, rnd(0.6, 1.4) * this.shake, 0);
    }
  }
  clear() {
    this.list.length = 0;
    this.shaking = 0;
    this.motes.pos.fill(1e6);
    this.motes.fresh = 40;
  }
}

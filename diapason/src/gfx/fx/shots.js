// Shots on their way: the line an instant shot leaves, the thing a slow one is, held beams, and what the muzzle does.
import * as THREE from 'three';
import { P, C, glow, kindOf } from './looks.js';
import { RING } from './rings.js';
import { LOOK } from './strokes.js';

const FORWARD = new THREE.Vector3(0, 0, -1);
const d = new THREE.Vector3();
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const q = new THREE.Quaternion();
const spin = new THREE.Quaternion();
const PLAIN = {};
const WHITE = [1, 1, 1];

/** A look can be just the name of another kind, or { id, ... }. */
const lookOf = (l) => (typeof l === 'string' ? l : l?.id);

/** Little hoops of sound shed along a path, each when the bolt gets there. */
function hoops(fx, from, len, speed, gap, r, life, col, first) {
  const n = Math.min(7, Math.floor((len - first) / gap) + 1);
  for (let i = 0; i < n; i++) {
    const s = first + i * gap;
    fx.r.put(
      RING.hoop,
      from.x + d.x * s,
      from.y + d.y * s,
      from.z + d.z * s,
      d.x,
      d.y,
      d.z,
      r * 0.2,
      r * (0.8 + Math.random() * 0.4),
      0.012,
      life,
      col,
      0.15,
      0,
      2.6,
      s / speed,
    );
  }
}
const HOOP = glow(C.brass, 1.7);
const HOOP_WHITE = glow(C.white, 2.2);
const HOOP_SOFT = glow(C.white, 1.3);
const HOOP_BIG = glow(C.brass, 2.6);

/** What an instant shot leaves behind. fx, from, to, how long it is, its KIND, the caller's look */
const TRACERS = {
  tone(fx, from, to, len, k, o) {
    const v = 230;
    fx.s.put(LOOK.bolt, from, to, 0.05 * (o.width || 1), len / v + 0.2, o.color ? glow(o.color, 5) : k.main, k.second, 0.5, v, 1.7);
    hoops(fx, from, len, v, 1.7, 0.09 * (o.width || 1), 0.26, HOOP, 1.5);
  },
  scatter(fx, from, to, len, k) {
    const v = 170;
    fx.s.put(LOOK.bolt, from, to, 0.026, Math.min(len, 16) / v + 0.1, k.main, k.second, 0.4, v, 0.5);
    if (Math.random() < 0.3) hoops(fx, from, Math.min(len, 3), v, 3, 0.05, 0.18, HOOP, 1.1);
  },
  reed(fx, from, to, len, k) {
    fx.s.put(LOOK.string, from, to, 0.17, 0.5, k.main, k.second, 0.75);
    hoops(fx, from, len, 900, 2.6, 0.12, 0.4, HOOP_WHITE, 1.4);
    // it shakes the dust out of the air along the way
    fx.p.begin(null, -1e4);
    const n = fx.p.count(Math.min(14, len * 0.7));
    for (let i = 0; i < n; i++) {
      const s = 1 + ((i + Math.random()) / n) * (len - 1);
      fx.p.put(
        P.glint,
        from.x + d.x * s,
        from.y + d.y * s,
        from.z + d.z * s,
        (Math.random() - 0.5) * 0.9,
        (Math.random() - 0.4) * 0.9,
        (Math.random() - 0.5) * 0.9,
        0.03,
      );
    }
  },
  chorus(fx, from, to, len, k, o) {
    beam(fx, 'chorus', from, to, { kind: 'chorus', build: o.build ?? 1, hold: 0.13 });
  },
  key() {}, // the arm is the tracer
  ring() {},
  turret(fx, from, to, len, k) {
    const v = 260;
    fx.s.put(LOOK.bolt, from, to, 0.13, len / v + 0.26, k.main, k.second, 0.6, v, 4);
    hoops(fx, from, len, v, 5, 0.42, 0.4, HOOP_BIG, 3);
  },
  hush(fx, from, to, len, k) {
    // felt does not hurry: a few dark tufts along the line, and a teal thread that is gone at once
    const v = 90;
    fx.s.put(LOOK.bolt, from, to, 0.03, len / v + 0.1, k.main, k.second, 0.2, v, 0.6);
    trailPuffs(fx, from, len, v, 1.6, 0.8);
  },
  stopper(fx, from, to, len, k) {
    fx.s.put(LOOK.scar, from, to, 0.13, 1.1, k.main, k.second, 1);
    fx.s.put(LOOK.bolt, from, to, 0.05, len / 300 + 0.2, k.main, k.second, 0.6, 300, 3);
    trailPuffs(fx, from, len, 300, 1.1, 1.2);
  },
  verger(fx, from, to, len, k) {
    const v = 150;
    fx.s.put(LOOK.bolt, from, to, 0.036, len / v + 0.08, k.main, k.second, 0.8, v, 0.9);
  },
  grand(fx, from, to) {
    beam(fx, 'grand', from, to, { kind: 'grand', build: 1, hold: 0.14 });
  },
};
TRACERS.officer = TRACERS.metronome = TRACERS.mortar = TRACERS.verger;
TRACERS.bell = TRACERS.clapper = TRACERS.turret;
TRACERS.tick = TRACERS.mine = TRACERS.hush;

function trailPuffs(fx, from, len, speed, gap, size) {
  fx.at(from.x + d.x, from.y + d.y, from.z + d.z);
  fx.p.scale = size;
  const n = Math.min(12, fx.p.count(len / gap));
  for (let i = 0; i < n; i++) {
    const s = 0.7 + ((i + Math.random() * 0.8) / n) * (len - 0.7);
    fx.p.put(P.hushpuff, from.x + d.x * s, from.y + d.y * s, from.z + d.z * s, d.x * 0.7, d.y * 0.7 + 0.1, d.z * 0.7, s / speed);
  }
}

export function tracer(fx, from, to, name, look) {
  d.set(to.x - from.x, to.y - from.y, to.z - from.z);
  const len = d.length();
  if (len < 0.05) return;
  d.divideScalar(len);
  const make = TRACERS[lookOf(look)] || TRACERS[name] || TRACERS.tone;
  make(fx, from, to, len, kindOf(name), look || PLAIN);
}

// ---- held beams ------------------------------------------------------------------------------------------
const BEAMS = {
  chorus: { look: LOOK.braid, w: 0.1, c1: [5.4, 3.5, 1.4], c2: [4.6, 1.5, 0.5] },
  grand: { look: LOOK.chord, w: 0.45, c1: [4.6, 2.2, 0.6], c2: [3.2, 0.62, 0.12] },
  sight: { look: LOOK.sight, w: 0.075, c1: glow(C.teal, 2.6), c2: [0.06, 0.07, 0.16] },
  plain: { look: LOOK.beam, w: 0.07, c1: glow(C.brass, 2.4), c2: glow(C.brass, 1) },
};
BEAMS.stopper = BEAMS.sight;
BEAMS.verger = BEAMS.officer = { look: LOOK.beam, w: 0.045, c1: [2.8, 0.4, 0.08], c2: [2, 0.2, 0.05] };
BEAMS.hush = { look: LOOK.beam, w: 0.09, c1: glow(C.teal, 1.6), c2: C.wool };

/** Which look a beam gets: the one asked for, or the one its id begins with ('grand12' is a grand one). */
function beamKind(id, name) {
  if (BEAMS[name]) return BEAMS[name];
  for (const k in BEAMS) if (typeof id === 'string' && id.startsWith(k)) return BEAMS[k];
  return BEAMS.plain;
}
/** Show or move a beam; it stays until beam(id, null), or for `hold` seconds after the last call if that is given. */
export function beam(fx, id, from, to, o = PLAIN) {
  let s = null;
  for (const q of fx.beams) if (q.id === id) s = q;
  if (!from) {
    if (s) s.until = Math.min(s.until, fx.now + 0.02);
    return;
  }
  if (!s) {
    s = { id, from: new THREE.Vector3(), to: new THREE.Vector3(), age: 0, seed: Math.random() * 9, gone: 1, c1: null, color: null, kind: null };
    s.kind = beamKind(id, o.kind);
    fx.beams.push(s);
  }
  if (o.kind && BEAMS[o.kind]) s.kind = BEAMS[o.kind];
  s.from.copy(from);
  s.to.copy(to);
  if (s.color !== o.color) s.c1 = null;
  s.color = o.color;
  s.c1 ??= o.color ? glow(o.color, 2.4) : s.kind.c1;
  s.w = o.w || s.kind.w;
  s.build = o.settle ?? o.build ?? 1;
  s.until = o.hold ? fx.now + o.hold : Infinity;
}
function drawBeams(fx, dt) {
  for (let i = fx.beams.length - 1; i >= 0; i--) {
    const s = fx.beams[i];
    s.age += dt;
    const on = fx.now < s.until;
    s.gone = on ? Math.max(0, s.gone - dt * 14) : s.gone + dt * 9;
    if (!on && s.gone >= 1) {
      fx.beams.splice(i, 1);
      continue;
    }
    const left = 1 - s.gone;
    fx.s.hold(s.kind.look, s.from, s.to, s.w * (0.4 + 0.6 * left), s.age, s.c1, s.kind.c2, left, s.build, s.seed);
  }
}

// ---- shots that take their time ---------------------------------------------------------------------------
/** Everything drawn for one moving shot this frame. s: the shot. m: what fx remembers about it. */
const SHOTS = {
  bell(fx, s, m, dt) {
    const size = 0.15 * (s.look?.scale || 1);
    fx.h.hold('hoop', s.pos, facing(m, 0.6 * Math.sin(s.age * 9)), size, WHITE, 1, fx.hi, fx.lo, 0.24 * Math.cos(s.age * 46));
    a.copy(s.pos).addScaledVector(d, -Math.min(1.5, m.gone));
    fx.s.hold(LOOK.trail, a, s.pos, 0.075, s.age, [1.5, 0.55, 0.14], C.brass, 0.3, 0, 0);
    if (every(m, 1.15)) fx.r.put(RING.wobble, s.pos.x, s.pos.y, s.pos.z, d.x, d.y, d.z, size, size * 2.4, 0.018, 0.38, [4, 1.7, 0.5], 0.35, 0, 1.8);
    if (chance(fx, dt, 16)) fx.p.put(P.glint, s.pos.x, s.pos.y, s.pos.z, rand(0.7), rand(0.7), rand(0.7));
  },
  clapper(fx, s, m, dt) {
    spin.setFromAxisAngle(m.axis, s.age * 11);
    fx.h.hold('clapper', s.pos, spin.multiply(facing(m, 0)), 0.17, WHITE, 1, fx.hi, fx.lo);
    a.copy(s.pos).addScaledVector(d, -Math.min(0.6, m.gone));
    fx.s.hold(LOOK.trail, a, s.pos, 0.09, s.age, [1.4, 0.7, 0.18], C.brass, 0.2, 0, 0);
    // it ticks faster as it gets ready
    const left = Math.max(0, s.life - s.age);
    if (every(m, 0, 0.09 + left * 0.16)) fx.r.put(RING.ping, s.pos.x, s.pos.y, s.pos.z, 0, 1, 0, 0.08, 0.5, 0.014, 0.22, [4, 2.3, 0.8], 0.4, 0, 2.2);
    if (chance(fx, dt, 12)) fx.p.put(P.glint, s.pos.x, s.pos.y, s.pos.z, rand(0.5), rand(0.5), rand(0.5));
  },
  hush(fx, s, m) {
    const w = 0.15 * (s.look?.scale || 1);
    a.copy(s.pos).addScaledVector(d, -Math.min(0.72, m.gone));
    fx.s.hold(LOOK.wool, a, s.pos, w, s.age, fx.tealHot, WAD, 0.96, 0, m.seed);
    if (every(m, 0.7)) {
      fx.p.scale = 0.55;
      fx.p.put(P.hushpuff, a.x, a.y, a.z, d.x * 1.2 + rand(0.2), d.y * 1.2 + rand(0.2), d.z * 1.2 + rand(0.2));
      if (Math.random() < 0.35 * fx.p.k) fx.p.put(P.lint, a.x, a.y, a.z, rand(0.5), rand(0.5), rand(0.5));
    }
  },
  stopper(fx, s, m, dt) {
    // a needle of silence, and the line it draws stays in the air behind it
    a.copy(s.pos).addScaledVector(d, -Math.min(1.7, m.gone));
    fx.s.hold(LOOK.wool, a, s.pos, 0.11, s.age, fx.tealHot, WAD, 1, 0, m.seed);
    if (m.gone > 0.1) fx.s.put(LOOK.scar, m.last, s.pos, 0.13, 1.1, SCAR, WAD, 1);
    if (every(m, 4)) fx.r.put(RING.thud, s.pos.x, s.pos.y, s.pos.z, d.x, d.y, d.z, 0.05, 0.42, 0.05, 0.6, [0.2, 1.5, 1.25], 0.8, 0, 2.2);
    if (chance(fx, dt, 40)) fx.p.put(P.lint, s.pos.x, s.pos.y, s.pos.z, rand(0.6), rand(0.6), rand(0.6));
  },
  mine(fx, s, m, dt) {
    const size = Math.min(0.42, Math.max(0.12, s.r * 1.5)) * (s.look?.scale || 1) * (1 + 0.05 * Math.sin(s.age * 5));
    const beat = Math.pow(0.5 + 0.5 * Math.sin(s.age * 5.4), 6);
    b.copy(s.pos);
    b.y += Math.sin(s.age * 1.7 + m.seed) * 0.06;
    fx.h.hold('pod', b, facing(m, Math.sin(s.age * 0.9 + m.seed) * 0.35), size, WHITE, 0.35 + beat * 1.6, fx.hi, fx.lo);
    if (every(m, 0, 1.16)) fx.r.put(RING.thud, b.x, b.y, b.z, d.x, d.y, d.z, size * 0.9, size * 3, 0.03, 0.8, [0.2, 1.5, 1.25], 0.7, 0, 1.6);
    if (chance(fx, dt, 5)) {
      fx.at(b.x, b.y, b.z);
      fx.p.put(P.lint, b.x, b.y - size * 0.6, b.z, rand(0.3), -0.1, rand(0.3));
    }
  },
  verger(fx, s, m) {
    dash(fx, s, m, 0.95, 0.052, kindOf(s.kind));
  },
  officer(fx, s, m) {
    dash(fx, s, m, 1.3, 0.062, kindOf(s.kind));
    if (every(m, 2.6)) fx.r.put(RING.ping, s.pos.x, s.pos.y, s.pos.z, d.x, d.y, d.z, 0.03, 0.15, 0.01, 0.16, [2.6, 0.5, 0.1], 0.5, 0, 2);
  },
  mortar(fx, s, m, dt) {
    spin.setFromAxisAngle(FORWARD, s.age * 5);
    fx.h.hold('shell', s.pos, facing(m, 0).multiply(spin), 0.2 * (s.look?.scale || 1), WHITE, 1, fx.hi, fx.lo);
    a.copy(s.pos).addScaledVector(d, -Math.min(1.1, m.gone));
    fx.s.hold(LOOK.trail, a, s.pos, 0.13, s.age, [2, 0.28, 0.05], C.red, 0.9, 0, 0);
    if (chance(fx, dt, 26)) fx.p.put(P.ember, a.x, a.y, a.z, rand(0.4), rand(0.4), rand(0.4));
    if (every(m, 0.9)) {
      fx.at(s.pos.x, s.pos.y, s.pos.z);
      fx.p.scale = 0.55;
      fx.p.put(P.smoke, a.x, a.y, a.z, rand(0.2), 0.1, rand(0.2));
    }
    if (!s.target) marker(fx, s, m, dt); // whoever lobs one at a known spot marks the spot themselves
  },
  flash(fx, s, m) {
    // a little lacquered canister, blinking white, faster and faster
    const left = Math.max(0, s.life - s.age);
    spin.setFromAxisAngle(m.axis, m.gone * 3);
    const blink = Math.sin(s.age * (9 + 14 / (0.3 + left))) > 0.4 ? 2.4 : 0.1;
    fx.h.hold('shell', s.pos, spin, 0.1, WHITE, blink, fx.hi, fx.lo);
    if (every(m, 0, 0.1 + left * 0.18)) fx.r.put(RING.ping, s.pos.x, s.pos.y, s.pos.z, 0, 1, 0, 0.05, 0.4, 0.012, 0.2, [4, 3.8, 3.4], 0.4, 0, 2.2);
  },
  metronome(fx, s, m) {
    // flat and spinning, and it wobbles like a coin
    spin.setFromAxisAngle(UP, s.age * 27);
    q.setFromAxisAngle(m.axis, 0.2 + 0.1 * Math.sin(s.age * 13)).multiply(spin);
    fx.h.hold('disc', s.pos, q, 0.23 * (s.look?.scale || 1), WHITE, 1, fx.hi, fx.lo);
    if (every(m, 0.55)) fx.r.put(RING.ping, s.pos.x, s.pos.y, s.pos.z, 0.12, 0.98, 0.1, 0.2, 0.33, 0.01, 0.16, [2, 0.34, 0.07], 0.45, 0, 1.4);
  },
  grand(fx, s, m, dt) {
    const w = s.look?.width || 1;
    const long = s.look?.length || 1;
    fx.h.hold('bar', s.pos, facing(m, 0), 0.62 * w, s.look?.color || GRAND, 1, fx.hi, fx.lo, 0.6 * long);
    a.copy(s.pos).addScaledVector(d, -(0.5 + 0.6 * long) * w - Math.min(1, m.gone));
    fx.s.hold(LOOK.trail, a, s.pos, 0.24 * w, s.age, [2.4, 0.92, 0.24], C.ember, 0.2, 0, 0);
    if (chance(fx, dt, 9)) fx.p.put(P.note, a.x, a.y, a.z, d.x * 2, d.y * 2, d.z * 2);
  },
  turret(fx, s, m) {
    fx.h.hold('slug', s.pos, facing(m, s.age * 20), 0.2, WHITE, 1, fx.hi, fx.lo);
    a.copy(s.pos).addScaledVector(d, -Math.min(3, m.gone));
    fx.s.hold(LOOK.trail, a, s.pos, 0.17, s.age, [4, 2.3, 0.8], C.brass, 0.3, 0, 0);
    if (every(m, 3.4)) fx.r.put(RING.hoop, s.pos.x, s.pos.y, s.pos.z, d.x, d.y, d.z, 0.08, 0.4, 0.03, 0.36, HOOP_BIG, 0.2, 0, 2.4);
  },
  tone(fx, s, m) {
    dash(fx, s, m, 0.8, 0.05, kindOf('tone'));
    if (every(m, 1.7)) fx.r.put(RING.hoop, s.pos.x, s.pos.y, s.pos.z, d.x, d.y, d.z, 0.02, 0.09, 0.012, 0.26, HOOP, 0.15, 0, 2.6);
  },
};
SHOTS.tick = SHOTS.hush;
SHOTS.key = SHOTS.ring = SHOTS.reed = SHOTS.scatter = SHOTS.chorus = SHOTS.tone;
const UP = new THREE.Vector3(0, 1, 0);
const GRAND = [1.25, 0.92, 0.66];
const WAD = [0.022, 0.02, 0.055];
const SCAR = glow(C.teal, 3);
const rand = (n) => (Math.random() * 2 - 1) * n;

function dash(fx, s, m, len, w, k) {
  const l = Math.min(len * (s.look?.scale || 1), m.gone + 0.05);
  a.copy(s.pos).addScaledVector(d, -l);
  fx.s.hold(LOOK.dash, a, s.pos, w * (s.look?.scale || 1), s.age, k.main, k.second, 1, 0, m.seed);
}
/** True each time the shot has gone `dist` metres (or `sec` seconds) since the last time. */
function every(m, dist, sec = 0) {
  if (sec ? m.t - m.markT < sec : m.gone - m.mark < dist) return false;
  m.mark = m.gone;
  m.markT = m.t;
  return true;
}
const chance = (fx, dt, perSec) => Math.random() < dt * perSec * fx.p.k;
/** Points a head the way the shot is going, rolled a little. */
function facing(m, roll) {
  m.q.setFromUnitVectors(FORWARD, d);
  if (roll) m.q.multiply(spin2.setFromAxisAngle(FORWARD, roll));
  return m.q;
}
const spin2 = new THREE.Quaternion();

/** Where a lobbed shot will come down: follow the arc once, when it is first seen, and paint the place. */
function marker(fx, s, m, dt) {
  if (m.land === undefined) m.land = predict(fx, s);
  const l = m.land;
  if (!l) return;
  l.left -= dt;
  const k = Math.min(1, Math.max(0, 1 - l.left / l.time));
  const r = s.blast?.r || 3;
  fx.r.hold(
    RING.target,
    l.x + l.nx * 0.03,
    l.y + l.ny * 0.03,
    l.z + l.nz * 0.03,
    l.nx,
    l.ny,
    l.nz,
    r,
    r * 0.16,
    0.05 + r * 0.008,
    k,
    TARGET,
    0.8,
    24,
  );
}
const TARGET = [2.8, 0.34, 0.07];
function predict(fx, s) {
  const phys = fx.L?.phys;
  if (!phys || !s.gravity) return null;
  const step = 0.07;
  a.copy(s.pos);
  b.copy(s.vel);
  for (let t = 0; t < s.life - s.age; t += step) {
    b.y -= s.gravity * step;
    const v = b.length();
    const hit = phys.ray(a.x, a.y, a.z, b.x / v, b.y / v, b.z / v, v * step, 2);
    if (hit) {
      const time = Math.max(0.2, t + hit.t / v);
      return { x: hit.x, y: hit.y, z: hit.z, nx: hit.nx, ny: hit.ny, nz: hit.nz, time, left: time };
    }
    a.addScaledVector(b, step);
  }
  return null;
}

/** Nothing that can hurt you is ever quite lost in the dark. */
function atLeast(c, k) {
  c.r = Math.max(c.r, k);
  c.g = Math.max(c.g, k * 0.9);
  c.b = Math.max(c.b, k * 0.8);
}
/** Draw every shot in the air. */
export function drawShots(fx, dt) {
  const shots = fx.G.combat?.shots;
  if (shots) {
    for (const s of shots) {
      if (s.dead) continue;
      const m = (s.fx ??= newShot(s));
      const v = s.vel.length();
      if (v > 0.01) d.copy(s.vel).divideScalar(v);
      else d.copy(FORWARD);
      m.t = s.age;
      m.gone = m.from.distanceTo(s.pos) < m.gone ? m.gone + v * dt : m.from.distanceTo(s.pos);
      fx.dim(s.pos.x, s.pos.y, s.pos.z);
      atLeast(fx.hi, 0.17);
      atLeast(fx.lo, 0.07);
      (SHOTS[lookOf(s.look)] || SHOTS[s.kind] || SHOTS.tone)(fx, s, m, dt);
      m.last.copy(s.pos);
    }
  }
  drawBeams(fx, dt);
}
function newShot(s) {
  const axis = new THREE.Vector3(Math.random() - 0.5, 0.2, Math.random() - 0.5).normalize();
  return { from: s.pos.clone(), last: s.pos.clone(), gone: 0, mark: 0, markT: 0, t: 0, seed: Math.random() * 6.28, q: new THREE.Quaternion(), axis };
}

// ---- muzzles ------------------------------------------------------------------------------------------------
/** The first instant of a shot, at the end of the barrel. Includes its own light. */
const MUZZLES = {
  tone(fx, x, y, z) {
    puffAt(fx, x, y, z, 0.6);
    fx.r.put(RING.hoop, x + d.x * 0.08, y + d.y * 0.08, z + d.z * 0.08, d.x, d.y, d.z, 0.012, 0.06, 0.005, 0.12, HOOP_SOFT, 0.1, 0, 2.8);
    fx.r.put(RING.hoop, x + d.x * 0.45, y + d.y * 0.45, z + d.z * 0.45, d.x, d.y, d.z, 0.015, 0.07, 0.008, 0.18, HOOP, 0.1, 0, 2.6, 0.015);
    fx.light(x, y, z, 0xffc070, 2.2, 5, 0.06);
  },
  scatter(fx, x, y, z) {
    puffAt(fx, x, y, z, 1.1);
    fx.r.put(RING.slats, x + d.x * 0.12, y + d.y * 0.12, z + d.z * 0.12, d.x, d.y, d.z, 0.06, 0.13, 0.012, 0.1, [4, 2.5, 1], 0.3, 6, 2);
    fx.p.spray(P.splash, 7, x, y, z, d.x, d.y, d.z, 0.4, 5, 13);
    fx.p.spray(P.puffet, 3, x, y, z, d.x, d.y, d.z, 0.35, 1.5, 4);
    fx.light(x, y, z, 0xffd090, 4, 7, 0.08);
  },
  reed(fx, x, y, z) {
    puffAt(fx, x, y, z, 0.8);
    fx.r.put(RING.ping, x + d.x * 0.1, y + d.y * 0.1, z + d.z * 0.1, d.x, d.y, d.z, 0.012, 0.13, 0.005, 0.22, HOOP_BIG, 0.2, 0, 3);
    fx.p.spray(P.glint, 5, x, y, z, d.x, d.y + 0.2, d.z, 0.5, 1, 4);
    fx.light(x, y, z, 0xffe0b0, 3.4, 7, 0.09);
  },
  bell(fx, x, y, z) {
    puffAt(fx, x, y, z, 0.9);
    fx.r.put(RING.wobble, x + d.x * 0.12, y + d.y * 0.12, z + d.z * 0.12, d.x, d.y, d.z, 0.05, 0.17, 0.01, 0.26, [4.4, 1.8, 0.5], 0.3, 0, 2.4);
    fx.p.spray(P.puffet, 3, x, y, z, d.x, d.y, d.z, 0.5, 1, 3);
    fx.light(x, y, z, 0xff9a50, 3, 6, 0.1);
  },
  chorus(fx, x, y, z) {
    if (Math.random() < 0.5) fx.p.put(P.glint, x, y, z, d.x * 2 + rand(0.5), d.y * 2 + rand(0.5), d.z * 2 + rand(0.5));
    fx.light(x, y, z, 0xffa050, 1.6, 4, 0.12);
  },
  turret(fx, x, y, z) {
    puffAt(fx, x, y, z, 2.6);
    fx.r.put(RING.wobble, x, y, z, d.x, d.y, d.z, 0.08, 0.42, 0.02, 0.2, HOOP_BIG, 0.3, 0, 2.6);
    fx.p.spray(P.splash, 6, x, y, z, d.x, d.y, d.z, 0.5, 8, 18);
    fx.p.spray(P.steam, 3, x, y, z, d.x, d.y, d.z, 0.7, 2, 5);
    fx.light(x, y, z, 0xffd8a0, 6, 12, 0.08);
  },
  ring(fx, x, y, z) {
    fx.r.put(RING.wobble, x, y, z, d.x, d.y, d.z, 0.03, 0.18, 0.008, 0.22, HOOP_BIG, 0.3, 0, 2.4);
  },
  key() {},
  hush(fx, x, y, z) {
    fx.p.scale = 0.8;
    fx.p.spray(P.hushpuff, 3, x, y, z, d.x, d.y, d.z, 0.5, 0.8, 2.6);
    fx.p.spray(P.seed, 2, x, y, z, d.x, d.y, d.z, 0.6, 1, 3);
    fx.r.put(RING.thud, x + d.x * 0.05, y + d.y * 0.05, z + d.z * 0.05, d.x, d.y, d.z, 0.04, 0.22, 0.03, 0.26, [0.15, 1.2, 1], 0.9, 0, 2.6);
    fx.light(x, y, z, 0x35e0c4, 1.6, 4, 0.07);
  },
  muffler(fx, x, y, z) {
    // a wall of wool: puffs in a wide cone, and three dark rings going out ahead of them
    fx.p.scale = 1.5;
    fx.p.spray(P.hushroll, 7, x, y, z, d.x, d.y, d.z, 0.5, 5, 13);
    fx.p.spray(P.hushpuff, 9, x, y, z, d.x, d.y, d.z, 0.55, 5, 15);
    fx.p.spray(P.lint, 9, x, y, z, d.x, d.y + 0.05, d.z, 0.5, 4, 12);
    fx.p.spray(P.seed, 8, x, y, z, d.x, d.y, d.z, 0.5, 5, 14);
    for (let i = 0; i < 3; i++) {
      const s = 0.2 + i * 1.3;
      fx.r.put(
        RING.thud,
        x + d.x * s,
        y + d.y * s,
        z + d.z * s,
        d.x,
        d.y,
        d.z,
        0.1 + i * 0.2,
        0.9 + i * 0.7,
        0.12,
        0.42,
        [0.2, 1.8, 1.5],
        0.9,
        0,
        2.4,
        i * 0.06,
      );
    }
    fx.light(x, y, z, 0x35e0c4, 5, 9, 0.12);
    fx.screen.pulseAt(x + d.x, y, z + d.z, 0.4, 9);
  },
  stopper(fx, x, y, z) {
    fx.p.scale = 1.3;
    fx.p.spray(P.hushpuff, 6, x, y, z, d.x, d.y, d.z, 0.6, 1, 4);
    fx.p.spray(P.seed, 5, x, y, z, d.x, d.y, d.z, 0.5, 2, 6);
    fx.r.put(RING.thud, x + d.x * 0.05, y + d.y * 0.05, z + d.z * 0.05, d.x, d.y, d.z, 0.06, 0.55, 0.06, 0.4, [0.2, 1.8, 1.5], 1, 0, 2.6);
    fx.light(x, y, z, 0x35e0c4, 3, 7, 0.1);
  },
  verger(fx, x, y, z) {
    fx.p.tint(REDDER);
    puffAt(fx, x, y, z, 0.75);
    fx.p.tint(null);
    fx.p.spray(P.redspark, 3, x, y, z, d.x, d.y, d.z, 0.5, 4, 9);
    fx.r.put(RING.ping, x + d.x * 0.06, y + d.y * 0.06, z + d.z * 0.06, d.x, d.y, d.z, 0.03, 0.17, 0.014, 0.13, [3.2, 0.5, 0.1], 0.7, 0, 3);
    fx.light(x, y, z, 0xff5a28, 2.2, 5, 0.06);
  },
  mortar(fx, x, y, z) {
    fx.p.tint(REDDER);
    puffAt(fx, x, y, z, 1.8);
    fx.p.tint(null);
    fx.p.spray(P.smoke, 5, x, y, z, d.x, d.y, d.z, 0.4, 1.5, 4);
    fx.p.spray(P.redspark, 6, x, y, z, d.x, d.y, d.z, 0.6, 3, 8);
    fx.r.put(RING.hoop, x + d.x * 0.1, y + d.y * 0.1, z + d.z * 0.1, d.x, d.y, d.z, 0.1, 0.6, 0.08, 0.5, [2.4, 0.34, 0.07], 0.6, 0, 2.4);
    fx.light(x, y, z, 0xff5a28, 4, 8, 0.1);
  },
  grand(fx, x, y, z) {
    puffAt(fx, x, y, z, 2);
    fx.r.put(RING.slats, x, y, z, d.x, d.y, d.z, 0.3, 0.9, 0.03, 0.2, [6, 2.6, 0.8], 0.6, 8, 2);
    fx.light(x, y, z, 0xff9a50, 5, 12, 0.1);
  },
};
MUZZLES.officer = MUZZLES.metronome = MUZZLES.verger;
MUZZLES.clapper = MUZZLES.ring;
MUZZLES.tick = MUZZLES.mine = MUZZLES.hush;
const REDDER = [1, 0.42, 0.22];
function puffAt(fx, x, y, z, size) {
  const was = fx.p.scale;
  fx.p.scale = size;
  fx.p.put(P.flash, x + d.x * 0.04, y + d.y * 0.04, z + d.z * 0.04, d.x * 2, d.y * 2, d.z * 2);
  fx.p.scale = was;
}
export function muzzle(fx, pos, dir, name) {
  d.copy(dir).normalize();
  fx.at(pos.x, pos.y, pos.z);
  (MUZZLES[name] || MUZZLES.tone)(fx, pos.x, pos.y, pos.z);
}

// Bigger events, each with its own little choreography: what happens first, what answers it, what is still falling
// a second later. Called as BURSTS[name](fx, x, y, z, r, o), o: { r, color, dir, normal, life, n, quiet }.
import { P, C, glow } from './looks.js';
import { SHED } from './debris.js';
import { RING } from './rings.js';
import { LOOK } from './strokes.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + (b - a) * Math.random();
const A = { x: 0, y: 0, z: 0 };
const B = { x: 0, y: 0, z: 0 };
const to = (o, x, y, z) => {
  o.x = x;
  o.y = y;
  o.z = z;
  return o;
};

/** When a front that eases out to R over T seconds passes radius r. */
const passes = (R, T, ease, r) => T * (1 - Math.pow(Math.max(0, 1 - r / R), 1 / ease));

/**
 * The floor answers: dust and filings leap up as the front goes by, then drop back. Nothing leaps on the far side of a wall.
 * n: how many. up: how hard. styles: which particles, taken in turn.
 */
function leapUp(fx, x, y, z, R, T, ease, n, up, styles) {
  if (fx.floor < y - R * 0.8 || fx.floor < -1e3) return;
  const { p } = fx;
  const far = fx.reach(x, y, z, R);
  const f = fx.floor + 0.02;
  const m = p.count(n);
  for (let i = 0; i < m; i++) {
    const a = ((i + Math.random()) / m) * TAU * 3; // three turns, so near and far are mixed all the way round
    const r = R * Math.sqrt(rnd(0.02, 1));
    const c = Math.cos(a);
    const s = Math.sin(a);
    if (r > far[Math.floor((((a % TAU) + TAU) % TAU) / (TAU / far.length)) % far.length]) continue;
    const k = up * (1.15 - (0.75 * r) / R);
    p.put(styles[i % styles.length], x + c * r, f, z + s * r, c * k * 0.5, k * rnd(0.7, 1.25), s * k * 0.5, passes(R, T, ease, r));
  }
}
/** Rolling dust pushed outward along the floor. */
function skirt(fx, x, y, z, R, n, speed, style = P.roll, delay = 0) {
  if (fx.floor < y - R || fx.floor < -1e3) return;
  fx.p.rim(style, n, x, fx.floor + 0.12, z, 0, 1, 0, R * 0.12, speed * 0.55, speed, speed * 0.12, delay);
}
/** The dust that never leaves the floor, driven out flat to R. */
function gust(fx, x, y, z, R, life, ease = 2.4, op = 0.85, delay = 0) {
  if (fx.floor < y - R * 0.8 || fx.floor < -1e3) return;
  const q = fx.air;
  const { mid } = fx;
  const { p } = fx;
  GUST[0] = C.dust[0] * q * (mid.r + p.fr * 0.5);
  GUST[1] = C.dust[1] * q * (mid.g + p.fg * 0.5);
  GUST[2] = C.dust[2] * q * (mid.b + p.fb * 0.5);
  fx.r.put(RING.gust, x, fx.floor + 0.035, z, 0, 1, 0, R * 0.08, R, 0.07 + R * 0.05, life, GUST, op, 0, ease, delay);
}
const GUST = [0, 0, 0];
/** What goes up in the middle: a ragged crown of dust thrown out and up, and a column behind it that hangs. */
function crown(fx, x, y, z, r, n, style = P.dust) {
  const { p } = fx;
  const v = 1.4 + r * 0.9;
  p.rim(style, n, x, y, z, 0, 1, 0, 0.08, v * 0.45, v * 0.75, v * 1.2);
  p.spray(style === P.dust ? P.roll : style, n * 0.4, x, y, z, 0, 1, 0, 0.35, v * 0.5, v * 1.1, 0.02);
}
const LIT = [1, 0.8, 0.55];
const RED_LIT = [1, 0.45, 0.25];
/** Ring on the floor, if the floor is near enough to care. */
function floorRing(fx, look, x, y, z, R, w, life, col, op, count, ease, delay = 0) {
  if (fx.floor < y - R * 0.8 || fx.floor < -1e3) return;
  fx.r.put(look, x, fx.floor + 0.02, z, 0, 1, 0, R * 0.06, R, w, life, col, op, count, ease, delay);
}
const BRASS_WAVE = { color: glow(C.brass, 1.5), w: 0.09, tail: 1.6, waves: 4, push: 0.5, ease: 2.4 };
const BRONZE_WAVE = { color: glow(C.bronze, 1.5), w: 0.08, tail: 2.4, waves: 6, push: 0.6, ease: 1.9 };
const RED_WAVE = { color: glow(C.red, 1.3), w: 0.06, tail: 0.5, waves: 1, push: 0.3, ease: 2.6 };
const DARK_WAVE = { color: glow(C.teal, 0.6), w: 0.12, tail: 1.7, waves: 0, push: 0.15, ease: 2.2, shade: 0.8 };
const STAMP_WAVE = { color: [0.1, 0.08, 0.06], w: 0.1, tail: 1.4, waves: 3, push: 0.45, ease: 2.2, shade: 0.35 };
const FILINGS = [0.76, 0.42, 0.13];
const WAX_CRUMB = [0.9, 0.09, 0.07];

const wave = (fx, base, x, y, z, r, life, delay = 0, power = 1) => {
  base.r = r;
  base.life = life;
  base.tail = Math.min(r * 0.4, 2.4);
  base.power = power;
  fx.surface.wave(x, y, z, base, delay);
};

/** One thin stream of dust off a ceiling. It pours for a third of a second and hangs together most of the way down. */
export function pour(p, x, y, z, t = 0) {
  const v = rnd(0.2, 1);
  for (let j = 0; j < 4; j++) {
    p.put(P.pour, x + rnd(-0.03, 0.03), y - 0.04, z + rnd(-0.03, 0.03), 0, -v, 0, t + j * 0.09);
    p.put(P.fall, x + rnd(-0.06, 0.06), y - 0.03, z + rnd(-0.06, 0.06), 0, -v * 1.3, 0, t + j * 0.09);
  }
}

export const BURSTS = {
  /** Sound let go all at once. */
  blast(fx, x, y, z, r, o) {
    const { p } = fx;
    const c = o.color || C.white;
    p.scale = Math.min(2.2, 0.55 + r * 0.22);
    p.tint(o.color ? glow(o.color, 1) : null);
    p.put(P.flash, x, y, z, 0, 0, 0);
    p.put(P.flash, x, y, z, 0, 0, 0, 0.03);
    p.spray(P.splash, 10, x, y, z, 0, 0.2, 0, 3, 6, 15);
    p.spray(P.spark, 16, x, y, z, 0, 0.5, 0, 2, 2.5, 7);
    p.tint(null);
    fx.w.put(x, y, z, r * 0.05, r, 0.44, glow(c, 2.8));
    floorRing(fx, RING.ripples, x, y, z, r * 1.1, 0.045 + r * 0.014, 0.62, glow(c, 2.6), 0.5, 3, 2.4);
    wave(fx, BRASS_WAVE, x, y, z, r * 1.25, 0.62);
    p.glowing(LIT, 0.35);
    gust(fx, x, y, z, r * 1.15, 0.8);
    leapUp(fx, x, y, z, r, 0.5, 2.4, 48, 2.5, [P.leap, P.leap, P.grit]);
    skirt(fx, x, y, z, r, 11, r * 2.6);
    crown(fx, x, y, z, r, 8);
    fx.shed(SHED.stone, 7, x, y, z, 0, 0.8, 0, 1.2, 2.5, 6);
    fx.punch(x, y, z, r, 0.7, 0xffd9a8);
  },

  /** A bell's clapper, let go in a crowded room: one enormous clang. Bronze hoops at three tilts, and the floor draws the note. */
  clapper(fx, x, y, z, r) {
    const { p } = fx;
    const { r: rings } = fx;
    p.scale = Math.min(2.2, 0.6 + r * 0.22);
    p.put(P.flash, x, y, z, 0, 0, 0);
    p.put(P.flash, x, y, z, 0, 0, 0, 0.03);
    for (let i = 0; i < 3; i++) {
      const a = rnd(0, TAU);
      const t = rnd(0.35, 0.85);
      rings.put(
        RING.wobble,
        x,
        y,
        z,
        Math.cos(a) * t,
        0.8,
        Math.sin(a) * t,
        r * 0.05,
        r * (0.42 + i * 0.16),
        0.03 + r * 0.006,
        0.42 + i * 0.12,
        glow(C.bronze, 5 - i),
        0.5,
        0,
        2.6,
        i * 0.05,
      );
    }
    fx.w.put(x, y, z, r * 0.05, r, 0.46, glow(C.brass, 2.4));
    floorRing(fx, RING.ripples, x, y, z, r * 1.15, 0.04 + r * 0.011, 0.75, glow(C.brass, 3), 0.5, 5, 2.2);
    wave(fx, BRASS_WAVE, x, y, z, r * 1.5, 0.8);
    fx.figure(x, y, z, r * 0.8, 2.6, FILINGS);
    p.glowing(LIT, 0.4);
    gust(fx, x, y, z, r * 1.1, 0.9);
    leapUp(fx, x, y, z, r, 0.5, 2.4, 60, 2.8, [P.leap, P.glint, P.leap]);
    crown(fx, x, y, z, r, 7);
    p.spray(P.splash, 12, x, y, z, 0, 0.2, 0, 3, 7, 16);
    p.spray(P.spark, 20, x, y, z, 0, 0.6, 0, 2, 3, 8);
    p.spray(P.glint, 16, x, y, z, 0, 0.8, 0, 1.5, 1.5, 5);
    skirt(fx, x, y, z, r, 6, r * 2.2);
    fx.shed(SHED.brass, 4, x, y, z, 0, 1, 0, 1, 2, 5);
    fx.punch(x, y, z, r, 0.85, 0xffc070);
  },

  /** The bell-caster's shot breaks into waves that cross the floor and climb the walls. */
  bell(fx, x, y, z, r, o) {
    const { p } = fx;
    const n = o.normal || o.dir;
    const nx = n ? n.x : 0;
    const ny = n ? n.y : 1;
    const nz = n ? n.z : 0;
    p.scale = Math.min(2, 0.55 + r * 0.22);
    p.put(P.flash, x, y, z, 0, 0, 0);
    for (let i = 0; i < 3; i++) {
      const s = r * (0.34 + i * 0.2);
      fx.r.put(
        RING.wobble,
        x + nx * 0.05,
        y + ny * 0.05,
        z + nz * 0.05,
        nx,
        ny,
        nz,
        0.08,
        s,
        0.032 + r * 0.004,
        0.36 + i * 0.12,
        glow(C.bronze, 5.5 - i * 1.4),
        0.5,
        0,
        2.3,
        i * 0.075,
      );
    }
    fx.w.put(x, y, z, r * 0.05, r * 0.9, 0.4, glow(C.bronze, 1.9));
    fx.w.put(x, y, z, r * 0.05, r * 0.7, 0.42, glow(C.bronze, 1), 0, 2.2, 0.12);
    floorRing(fx, RING.ripples, x, y, z, r * 1.2, 0.035 + r * 0.011, 0.95, glow(C.bronze, 3), 0.7, 6, 1.9);
    wave(fx, BRONZE_WAVE, x, y, z, r * 2, 1.15);
    if (r > 1.4) fx.figure(x, y, z, r * 0.72, 2, FILINGS);
    p.glowing(LIT, 0.25);
    gust(fx, x, y, z, r, 0.8, 1.9, 0.6);
    leapUp(fx, x, y, z, r, 0.6, 1.9, 40, 2.2, [P.leap, P.glint, P.leap]);
    p.rim(P.puffet, 8, x, y, z, nx, ny, nz, 0.1, r * 1.1, r * 1.6, 1);
    p.spray(P.spark, 9, x, y, z, nx, ny + 0.3, nz, 1.4, 2, 6);
    p.spray(P.glint, 10, x, y, z, nx, ny + 0.5, nz, 1.3, 1.5, 4.5);
    p.spray(P.bubble, 8, x, y, z, nx, ny, nz, 1.8, 1.5, 4);
    fx.punch(x, y, z, r, 0.55, 0xff9a4a);
  },

  /** Verger artillery: a lacquered crack, hard-edged and gone. */
  mortar(fx, x, y, z, r) {
    const { p } = fx;
    p.scale = Math.min(2.2, 0.6 + r * 0.2);
    p.tint([1, 0.5, 0.3]);
    p.put(P.flash, x, y, z, 0, 0, 0);
    p.put(P.flash, x, y, z, 0, 0, 0, 0.03);
    p.tint(null);
    const f = Math.max(fx.floor, y - r);
    p.rim(P.redspark, 22, x, y, z, 0, 1, 0, 0.1, r * 3.4, r * 4.4, 0.7);
    p.spray(P.redspark, 14, x, y, z, 0, 1, 0, 1.1, 3, 9);
    p.spray(P.ember, 7, x, y, z, 0, 1, 0, 1.4, 1, 3.4);
    fx.r.put(RING.ping, x, f + 0.03, z, 0, 1, 0, r * 0.1, r, 0.05 + r * 0.012, 0.32, [3, 0.36, 0.07], 1, 0, 3.4);
    fx.r.put(RING.ping, x, f + 0.03, z, 0, 1, 0, r * 0.05, r * 0.66, 0.03, 0.42, [2.4, 0.6, 0.1], 0.8, 0, 2.6, 0.05);
    fx.w.put(x, y, z, r * 0.05, r * 0.85, 0.28, [2.2, 0.26, 0.05], 0, 3);
    wave(fx, RED_WAVE, x, y, z, r * 1.1, 0.34);
    p.glowing(RED_LIT, 0.35);
    gust(fx, x, y, z, r * 1.2, 0.7, 3.2, 1);
    leapUp(fx, x, y, z, r, 0.28, 3.2, 36, 3, [P.grit, P.leap]);
    skirt(fx, x, y, z, r, 10, r * 2.4, P.roll, 0.03);
    crown(fx, x, y, z, r, 8);
    p.spray(P.smoke, 5, x, y + 0.1, z, 0, 1, 0, 0.5, 1, 3);
    fx.shed(SHED.lacquer, 7, x, y, z, 0, 1, 0, 1, 3, 7);
    fx.shed(SHED.stone, 5, x, y, z, 0, 1, 0, 0.9, 2, 5.5);
    fx.markDown('burn', x, z, r * 0.34, glow(C.red, 0.8), 2.2);
    fx.punch(x, y, z, r, 0.6, 0xff6a30);
  },

  /** A Quiet mine: it breathes in, and then there is a hole in the sound of the room. */
  mine(fx, x, y, z, r) {
    const { p } = fx;
    p.scale = Math.min(2, 0.55 + r * 0.2);
    const PULL = 0.17;
    const m = p.count(16);
    for (let i = 0; i < m; i++) {
      const a = rnd(0, TAU);
      const c = rnd(-1, 1);
      const q = Math.sqrt(1 - c * c);
      const s = r * rnd(0.35, 0.62);
      const v = -s / (PULL * 0.72);
      p.put(PULLED, x + Math.cos(a) * q * s, y + c * s, z + Math.sin(a) * q * s, Math.cos(a) * q * v, c * v, Math.sin(a) * q * v);
    }
    fx.w.put(x, y, z, r * 0.55, 0.08, PULL, glow(C.teal, 1.4), 0.35, 0.5);
    fx.w.put(x, y, z, 0.08, r, 0.62, glow(C.teal, 1.7), 0.96, 2.8, PULL);
    fx.w.put(x, y, z, 0.05, r * 0.6, 0.5, glow(C.teal, 0.6), 0.75, 2, PULL + 0.1);
    floorRing(fx, RING.thud, x, y, z, r * 1.05, 0.1 + r * 0.02, 0.8, glow(C.teal, 2.2), 1, 0, 2.6, PULL);
    wave(fx, DARK_WAVE, x, y, z, r * 1.5, 0.8, PULL);
    p.delay = PULL;
    p.spray(P.hushroll, 9, x, y, z, 0, 0.25, 0, 1.4, 1.4, 4.4);
    p.spray(P.hushpuff, 9, x, y, z, 0, 0.3, 0, 1.6, 2, 6);
    p.spray(P.lint, 16, x, y, z, 0, 0.6, 0, 1.5, 2, 6);
    p.spray(P.seed, 12, x, y, z, 0, 0.3, 0, 2, 2, 7);
    leapUp(fx, x, y, z, r, 0.5, 2.6, 10, 1.1, [P.lint]);
    p.delay = 0;
    fx.shed(SHED.felt, 6, x, y, z, 0, 0.8, 0, 1.1, 2, 5, PULL);
    fx.punch(x, y, z, r, 0.45, 0x2fd8bc, PULL);
  },

  /** A held note breaks: a lattice of brass lines around you snaps, and the pieces ring as they drop. */
  shield_break(fx, x, y, z, r, o) {
    const { p } = fx;
    const c = o.color || C.brass;
    fx.w.put(x, y, z, r * 0.8, r * 1.5, 0.3, glow(c, 3));
    const m = p.count(22);
    for (let i = 0; i < m; i++) {
      const u = 1 - (2 * (i + 0.5)) / m;
      const a = i * 2.39996;
      const q = Math.sqrt(1 - u * u);
      const X = Math.cos(a) * q;
      const Z = Math.sin(a) * q;
      p.put(P.note, x + X * r * 0.8, y + u * r * 0.8, z + Z * r * 0.8, X * rnd(1.5, 4.5), u * 3 + 0.8, Z * rnd(1.5, 4.5));
      if (i % 2) p.put(P.glint, x + X * r * 0.8, y + u * r * 0.8, z + Z * r * 0.8, X * 2, u * 2 + 1.4, Z * 2);
    }
    fx.r.put(RING.wobble, x, y, z, 0, 1, 0, r * 0.7, r * 1.7, 0.03, 0.42, glow(c, 4), 0.4, 0, 2.4);
    fx.r.put(RING.wobble, x, y, z, 0.7, 0.4, 0.2, r * 0.7, r * 1.5, 0.02, 0.36, glow(c, 3), 0.3, 0, 2.4, 0.04);
    fx.punch(x, y, z, 1.6, 0.35, 0xffd090);
  },

  /** A clockwork tick going off underfoot. Small, quick, a bit ridiculous. */
  tick_pop(fx, x, y, z, r) {
    const { p } = fx;
    p.scale = 0.6 + r * 0.2;
    p.tint([0.25, 1, 0.85]);
    p.put(P.flash, x, y, z, 0, 0, 0);
    p.tint(null);
    fx.w.put(x, y, z, 0.05, r * 0.75, 0.3, glow(C.teal, 2), 0.7, 3);
    floorRing(fx, RING.thud, x, y, z, r, 0.07, 0.5, glow(C.teal, 2), 1, 0, 3);
    p.spray(P.hushpuff, 6, x, y, z, 0, 0.5, 0, 1.2, 1.2, 3.6);
    p.spray(P.lint, 7, x, y, z, 0, 0.9, 0, 1, 1.4, 4);
    p.spray(P.seed, 6, x, y, z, 0, 0.5, 0, 1.5, 1.5, 4.5);
    p.spray(P.splash, 5, x, y, z, 0, 0.4, 0, 2, 4, 9);
    fx.shed(SHED.machine, 3, x, y, z, 0, 1.2, 0, 0.7, 2, 4.4, 0, true);
    fx.punch(x, y, z, r, 0.22, 0x3fe6c8);
  },

  /** An empty's breath leaving. Nobody was in there, but something still sighs. */
  suit_down(fx, x, y, z, r, o) {
    const { p } = fx;
    p.scale = 1;
    const d = o.dir;
    const dx = d ? d.x * 0.4 : 0;
    const dz = d ? d.z * 0.4 : 0;
    // the seam goes first
    p.spray(P.fluff, 7, x, y, z, dx, 0.7, dz, 0.8, 0.8, 2.4);
    p.spray(P.lint, 4, x, y, z, dx, 0.5, dz, 0.9, 0.8, 2);
    // then a long breath, quick at the start and thinning out
    const m = p.count(15);
    for (let i = 0; i < m; i++) {
      const t = Math.pow(i / m, 1.6) * 1.25;
      const k = 1 - t / 1.9;
      p.put(
        P.soul,
        x + rnd(-0.06, 0.06),
        y + 0.1,
        z + rnd(-0.06, 0.06),
        dx * 0.8 + rnd(-0.18, 0.18),
        1.5 * k + rnd(0, 0.2),
        dz * 0.8 + rnd(-0.18, 0.18),
        t,
      );
    }
    // and a voice on a wire that goes flat
    const c = fx.camera.matrixWorld.elements;
    const w = 0.62;
    fx.s.put(
      LOOK.signal,
      to(A, x - c[0] * w, y + 0.62, z - c[2] * w),
      to(B, x + c[0] * w, y + 0.62, z + c[2] * w),
      0.2,
      1.75,
      glow(C.teal, 2.4),
      C.teal,
      0.8,
      0,
      0,
      0.12,
    );
  },

  /** Something with wheels in it stops for good. */
  machine_break(fx, x, y, z, r) {
    const { p } = fx;
    p.scale = Math.min(1.8, 0.6 + r * 0.3);
    p.put(P.flash, x, y, z, 0, 0, 0);
    p.spray(P.splash, 8, x, y, z, 0, 0.3, 0, 2, 4, 11);
    p.spray(P.spark, 18, x, y, z, 0, 0.7, 0, 1.4, 2, 6.5);
    p.spray(P.spark, 8, x, y, z, 0, 0.9, 0, 0.9, 1.5, 4, 0.16);
    p.spray(P.zap, 6, x, y, z, 0, 0.7, 0, 1.2, 1.5, 4, 0.3);
    fx.r.put(RING.wobble, x, y, z, rnd(-0.5, 0.5), 1, rnd(-0.5, 0.5), 0.06, r * 0.9, 0.03, 0.4, glow(C.brass, 4), 0.4, 0, 2.6);
    fx.shed(SHED.machine, 9, x, y, z, 0, 1, 0, 0.9, 2, 5.5, 0, true);
    fx.shed(SHED.metal, 5, x, y, z, 0, 0.8, 0, 1.1, 2, 5);
    // it boils over: three jets, one after the other
    for (let i = 0; i < 3; i++) {
      const a = rnd(0, TAU);
      for (let j = 0; j < 3; j++) p.spray(P.steam, 3, x, y, z, Math.cos(a) * 0.8, 0.7, Math.sin(a) * 0.8, 0.1, 3.5, 6, i * 0.11 + j * 0.05);
    }
    p.spray(P.smoke, 7, x, y, z, 0, 1, 0, 0.6, 0.5, 1.8, 0.06);
    floorRing(fx, RING.ripples, x, y, z, r * 1.3, 0.035, 0.5, glow(C.brass, 1.8), 0.3, 2, 2.4);
    fx.punch(x, y, z, r, 0.4, 0xffc080);
  },

  /** Somebody lands, or something heavy is put down: dust pushed out from under it. */
  dust(fx, x, y, z, r, o) {
    fx.p.scale = r < 0.4 ? r * 1.6 : 0.55 + r * 0.25; // down to a puff off a valve seat
    fx.p.tint(o.color ? o.color.map((c, i) => c / C.dust[i]) : null);
    gust(fx, x, y + 0.1, z, r * 1.5, 0.6, 2.6, 0.8);
    skirt(fx, x, y + 0.1, z, r, 9, 1.8 + r * 2, P.dust);
    leapUp(fx, x, y + 0.1, z, r * 1.2, 0.22, 2.4, 10, 1.3, [P.leap, P.grit]);
    fx.p.tint(null);
  },

  /** A quilted shield gives up: the felt comes off it in one slow, ridiculous cloud. dir: which way it was pushed. */
  felt(fx, x, y, z, r, o) {
    const { p } = fx;
    const d = o.dir || UP;
    p.scale = 0.7 + r * 0.3;
    p.spray(P.hushroll, 8, x, y, z, d.x, d.y + 0.2, d.z, 1.1, 1.2, 3.6);
    p.spray(P.lint, 22, x, y, z, d.x, d.y + 0.5, d.z, 1.3, 1.4, 5);
    p.spray(P.fluff, 9, x, y, z, d.x, d.y + 0.5, d.z, 1.2, 1.2, 4);
    p.spray(P.thread, 7, x, y, z, d.x, d.y + 0.4, d.z, 1.2, 1.2, 3.6);
    p.spray(P.seed, 8, x, y, z, d.x, d.y + 0.2, d.z, 1.4, 1.4, 4.4);
    fx.shed(SHED.felt, 8, x, y, z, d.x, d.y + 0.6, d.z, 1, 1.5, 4.4);
    fx.w.put(x, y, z, r * 0.2, r, 0.36, glow(C.teal, 1.8), 0.5, 2.8);
    fx.r.put(RING.thud, x, y, z, d.x, d.y, d.z, r * 0.2, r * 1.1, 0.1, 0.5, glow(C.teal, 1.8), 1, 0, 2.6);
    fx.punch(x, y, z, r, 0.3, 0x3fe6c8);
  },

  /** A flash charge: every pitch at once. All white, all gone. */
  flash(fx, x, y, z, r) {
    const { p } = fx;
    const calm = fx.screen.calm;
    p.scale = calm ? 1 : 2;
    p.put(P.flash, x, y, z, 0, 0, 0);
    if (!calm) p.put(P.flash, x, y, z, 0, 0, 0, 0.03);
    p.tint([1, 1.4, 2]);
    p.spray(P.splash, 26, x, y, z, 0, 0.2, 0, 3, 8, 22);
    p.spray(P.spark, 10, x, y, z, 0, 0.5, 0, 2, 3, 8);
    p.tint(null);
    fx.w.put(x, y, z, r * 0.05, r * 1.3, 0.3, [3, 2.9, 2.7], 0, 3);
    floorRing(fx, RING.ping, x, y, z, r * 1.6, 0.05, 0.3, [5, 4.8, 4.4], 0.5, 0, 3);
    leapUp(fx, x, y, z, r, 0.26, 3, 14, 1.8, [P.leap]);
    fx.shed(SHED.lacquer, 5, x, y, z, 0, 0.7, 0, 1.2, 2, 5);
    fx.screen.pulseAt(x, y, z, 0.6, r * 5);
  },

  /** Fifty years of dust coming off the top of something. r: how wide. */
  dust_fall(fx, x, y, z, r, o) {
    const { p } = fx;
    const m = p.count(o.n || 4 + r * 4);
    for (let i = 0; i < m; i++) {
      const a = rnd(0, TAU);
      const q = r * Math.sqrt(Math.random());
      const X = x + Math.cos(a) * q;
      const Z = z + Math.sin(a) * q;
      const t = i ? Math.random() * 0.7 : 0;
      pour(p, X, y, Z, t);
      if (i % 3 === 0) p.put(P.veil, X, y - 0.1, Z, rnd(-0.1, 0.1), -0.3, rnd(-0.1, 0.1), t);
    }
    fx.shed(SHED.stone, 1 + r, x, y - 0.05, z, 0, -1, 0, 0.4, 0.2, 0.8, 0.1);
    if (fx.floor > -1e3 && y - fx.floor < 9) skirt(fx, x, fx.floor + 0.3, z, r, 3 + r * 2, 0.9, P.roll, 0.55 + (y - fx.floor) * 0.09);
  },

  /** A joint lets go. */
  steam_burst(fx, x, y, z, r, o) {
    const { p } = fx;
    const d = o.dir || UP;
    p.scale = Math.min(2, 0.7 + r * 0.3);
    // a hard cone first, then it loses its breath
    for (let i = 0; i < 6; i++) p.spray(P.steam, 5, x, y, z, d.x, d.y, d.z, 0.2 + i * 0.02, (7 - i * 0.7) * r, (10 - i) * r, i * 0.035);
    for (let i = 0; i < 4; i++) p.spray(P.steam, 3, x, y, z, d.x, d.y, d.z, 0.3, (3.4 - i * 0.6) * r, (5.5 - i) * r, 0.22 + i * 0.07);
    p.spray(P.wisp, 8, x, y, z, d.x, d.y + 0.3, d.z, 0.5, 1 * r, 3 * r, 0.25);
    p.spray(P.spray, 6, x, y, z, d.x, d.y, d.z, 0.4, 3, 6);
    fx.r.put(RING.hoop, x + d.x * 0.1, y + d.y * 0.1, z + d.z * 0.1, d.x, d.y, d.z, 0.04, 0.45 * r, 0.05, 0.35, [1.4, 1.35, 1.25], 0.3, 0, 2.2);
  },

  /** Somebody has upset Accounts. */
  paper(fx, x, y, z, r, o) {
    const d = o.dir || UP;
    const n = o.n || 9;
    fx.shed(SHED.paper, n, x, y, z, d.x, d.y + 0.7, d.z, 0.8, 2.4 * r, 5.2 * r, 0, true, 0.3 * r);
    fx.shed(SHED.chad, n * 1.6, x, y, z, d.x, d.y + 0.5, d.z, 1, 1.5, 4);
    fx.p.spray(P.puffet, 4, x, y, z, d.x, d.y, d.z, 0.8, 0.6, 2);
  },

  /** A pane goes. dir: the way it was pushed. r: half its size. */
  glass(fx, x, y, z, r, o) {
    const { p } = fx;
    const d = o.dir || UP;
    const m = p.count(16 + r * 10);
    // two directions across the pane
    const h = Math.hypot(d.x, d.z);
    const ux = h > 0.01 ? -d.z / h : 1;
    const uz = h > 0.01 ? d.x / h : 0;
    for (let i = 0; i < m; i++) {
      const a = rnd(-r, r);
      const b = rnd(-r, r);
      const X = x + ux * a;
      const Y = y + (h > 0.01 ? b : 0);
      const Z = z + uz * a + (h > 0.01 ? 0 : b);
      const v = rnd(0.5, 3.2);
      p.put(P.spray, X, Y, Z, d.x * v + rnd(-0.6, 0.6), d.y * v + rnd(-0.2, 1.2), d.z * v + rnd(-0.6, 0.6));
      if (i % 3) fx.shed(SHED.glass, 1, X, Y, Z, d.x, d.y + 0.2, d.z, 0.5, 0.4, 3, 0, i % 3 === 1);
    }
    p.spray(P.splash, 8, x, y, z, d.x, d.y, d.z, 1, 3, 8);
    fx.r.put(RING.ping, x, y, z, d.x, d.y, d.z, 0.05, r * 1.2, 0.012, 0.22, glow(C.glass, 3), 0.3, 0, 2.6);
    fx.r.put(RING.ping, x, y, z, d.x, d.y, d.z, 0.05, r * 0.7, 0.007, 0.34, glow(C.glass, 1.6), 0.2, 0, 2, 0.05);
  },

  /** The bits punched out of ten thousand cards, thrown by people who have been saving them up. */
  confetti(fx, x, y, z, r, o) {
    const d = o.dir || UP;
    const n = fx.d.k * (o.n || 50 + r * 20);
    fx.at(x, y, z);
    for (let i = 0; i < n; i++) {
      const c = o.color || PARTY[i % PARTY.length];
      const a = rnd(0, TAU);
      const w = Math.sqrt(Math.random()) * 0.55;
      const v = rnd(3.4, 7.5) * Math.sqrt(r);
      CHAD.tint = c;
      fx.d.put(
        CHAD,
        x,
        y,
        z,
        (d.x + Math.cos(a) * w) * v,
        (d.y + rnd(-0.1, 0.5) * w) * v,
        (d.z + Math.sin(a) * w) * v,
        fx.floor,
        fx.hi,
        fx.lo,
        1,
        null,
        rnd(0, 0.06),
      );
    }
    fx.p.spray(P.chaff, 16, x, y, z, d.x, d.y, d.z, 0.6, 3, 6);
    fx.p.spray(P.puffet, 3, x, y, z, d.x, d.y, d.z, 0.5, 1, 2);
  },

  /** The tuning key, brought down on something. A clean, round, satisfying note. */
  key_hit(fx, x, y, z, r, o) {
    const { p } = fx;
    const n = o.normal || o.dir || UP;
    p.scale = 1.15;
    p.put(P.flash, x + n.x * 0.05, y + n.y * 0.05, z + n.z * 0.05, 0, 0, 0);
    for (let i = 0; i < 3; i++)
      fx.r.put(
        RING.wobble,
        x + n.x * 0.03,
        y + n.y * 0.03,
        z + n.z * 0.03,
        n.x,
        n.y,
        n.z,
        0.03,
        (0.3 + i * 0.22) * r,
        0.02 - i * 0.004,
        0.3 + i * 0.1,
        glow(C.brass, 5 - i * 1.4),
        0.5,
        0,
        2.6,
        i * 0.05,
      );
    p.spray(P.note, 7, x, y, z, n.x, n.y, n.z, 1.4, 3, 6);
    p.spray(P.splash, 7, x, y, z, n.x, n.y, n.z, 1, 4, 10);
    p.spray(P.spark, 9, x, y, z, n.x, n.y + 0.2, n.z, 0.9, 2, 5.5);
    fx.light(x + n.x * 0.3, y + n.y * 0.3, z + n.z * 0.3, 0xffd090, 3, 4, 0.1);
    fx.screen.pulseAt(x, y, z, 0.35, 5);
  },

  /**
   * The Quiet bore through a wall: a seam stitches itself round, glowing, and the circle goes dark.
   * o: { r (radius), normal or dir (out of the wall), life (seconds to go all the way round) }
   */
  spawn_cut(fx, x, y, z, r, o) {
    const { p } = fx;
    const n = o.normal || o.dir || TOWARD;
    const T = o.life ?? 1.4;
    const flat = Math.abs(n.y) > 0.9;
    const l = Math.hypot(n.x, n.z) || 1;
    // u runs along the wall, v up it (or across the floor)
    const ux = flat ? 1 : n.z / l;
    const uz = flat ? 0 : -n.x / l;
    const vy = flat ? 0 : 1;
    const vz = flat ? 1 : 0;
    const X = x + n.x * 0.03;
    const Y = y + n.y * 0.03;
    const Z = z + n.z * 0.03;
    const COUNT = Math.round(Math.min(46, 15 * r + 8));
    const hold = T + 0.35;
    for (let i = 0; i < COUNT; i++) {
      const k = i / COUNT;
      const a = Math.PI / 2 - k * TAU;
      const t = T * k;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const lean = i % 2 ? 0.05 : -0.05;
      const len = 0.1 + 0.02 * (i % 3);
      const c0 = Math.cos(a + lean / r);
      const s0 = Math.sin(a + lean / r);
      const c1 = Math.cos(a - lean / r);
      const s1 = Math.sin(a - lean / r);
      to(A, X + ux * c0 * (r - len), Y + vy * s0 * (r - len), Z + (uz * c0 + vz * s0) * (r - len));
      to(B, X + ux * c1 * (r + len), Y + vy * s1 * (r + len), Z + (uz * c1 + vz * s1) * (r + len));
      fx.s.put(LOOK.stitch, A, B, 0.026, hold - t + 0.7, glow(C.teal, 4.5), [0.05, 0.05, 0.12], 1, 0, hold - t, t);
      // the bright end of the thread, shedding as it goes
      const px = X + ux * c * r;
      const py = Y + vy * s * r;
      const pz = Z + (uz * c + vz * s) * r;
      p.put(P.seed, px, py, pz, n.x * 0.6 + rnd(-0.4, 0.4), n.y * 0.6 + rnd(-0.6, 0.2), n.z * 0.6 + rnd(-0.4, 0.4), t);
      if (i % 2 === 0) p.put(P.lint, px, py, pz, n.x * rnd(0.3, 1.2), rnd(-0.2, 0.5), n.z * rnd(0.3, 1.2), t);
    }
    fx.r.put(RING.thud, X, Y, Z, n.x, n.y, n.z, r * 0.2, r * 1.02, 0.1, T * 1.25, glow(C.teal, 1.2), 1, 0, 1.2);
    // and through it comes
    p.delay = hold;
    p.spray(P.hushroll, 9, x, y, z, n.x, n.y, n.z, 0.7, 1.5, 4.5);
    p.spray(P.hushpuff, 7, x, y, z, n.x, n.y, n.z, 0.9, 2, 5);
    p.spray(P.lint, 14, x, y, z, n.x, n.y + 0.2, n.z, 0.9, 1.5, 5);
    p.delay = 0;
    fx.r.put(RING.thud, X, Y, Z, n.x, n.y, n.z, r * 0.7, r * 1.7, 0.12, 0.7, glow(C.teal, 2), 1, 0, 2.6, hold);
    fx.shed(SHED.felt, 4, x, y, z, n.x, n.y + 0.2, n.z, 0.7, 1.5, 4, hold);
    fx.shed(SHED.enamel, 5, x, y, z, n.x, n.y, n.z, 0.8, 1, 4, hold);
    wave(fx, DARK_WAVE, x, y, z, r * 3, 0.7, hold);
  },

  /** A string lets go. dir: which way it ran. r: half its length. */
  string_snap(fx, x, y, z, r, o) {
    const { p } = fx;
    const d = o.dir || UP;
    const l = r * 0.5;
    p.scale = 1.2;
    p.put(P.flash, x, y, z, 0, 0, 0);
    for (const s of [-1, 1]) {
      to(A, x, y, z);
      to(B, x + d.x * r * s, y + d.y * r * s, z + d.z * r * s);
      fx.s.put(LOOK.string, A, B, 0.16, 0.5, glow(C.white, 3.6), glow(C.brass, 2), 0.8);
      p.spray(P.spark, 7, x, y, z, d.x * s, d.y * s, d.z * s, 0.5, 4, 11);
      p.spray(P.glint, 5, x + d.x * l * s, y + d.y * l * s, z + d.z * l * s, 0, 0.5, 0, 1, 0.6, 2.4);
    }
    fx.r.put(RING.wobble, x, y, z, d.x, d.y, d.z, 0.04, 0.9, 0.03, 0.4, glow(C.white, 4), 0.4, 0, 2.6);
    fx.r.put(RING.wobble, x, y, z, d.x, d.y, d.z, 0.04, 1.5, 0.02, 0.55, glow(C.brass, 3), 0.3, 0, 2.2, 0.06);
    p.spray(P.leap, 6, x, y, z, 0, 0.3, 0, 1.5, 0.5, 1.8);
    fx.shed(SHED.brass, 4, x, y, z, 0, 0.6, 0, 1, 2, 5);
    wave(fx, BRASS_WAVE, x, y, z, Math.max(5, r), 0.8, 0, 0.7);
    fx.punch(x, y, z, 2.5, 0.5, 0xffe0b0);
  },

  /** The push of the Ring: a ball of pressure, and the whole room answers it. */
  ring(fx, x, y, z, r, o) {
    const { p } = fx;
    const c = o.color || C.white;
    const T = o.life ?? 0.1 + r * 0.045; // keeps step with the wave that does the work, 34 metres a second
    p.scale = 1.1;
    fx.w.put(x, y, z, 0.3, r, T, glow(c, 2.6), 0, 3);
    fx.w.put(x, y, z, 0.2, r * 0.8, T, glow(C.brass, 0.7), 0, 2.6, 0.09);
    floorRing(fx, RING.ripples, x, y, z, r, 0.05 + r * 0.005, T * 1.25, glow(C.brass, 3.4), 0.5, 4, 3);
    fx.r.put(RING.wobble, x, y, z, 0, 1, 0, 0.3, r * 0.96, 0.05, T, glow(c, 3), 0.3, 0, 3);
    wave(fx, BRASS_WAVE, x, y, z, r * 1.6, T * 1.7);
    fx.figure(x, y, z, Math.min(r * 0.62, 4.6), 2.8, FILINGS);
    p.glowing(LIT, 0.4);
    gust(fx, x, y, z, r, T * 1.4, 3);
    leapUp(fx, x, y, z, r, T, 3, 110, 3, [P.leap, P.leap, P.glint, P.leap, P.grit]);
    p.rim(P.note, 16, x, y - 0.2, z, 0, 1, 0, 0.5, r * 2.2, r * 3, 0.4);
    skirt(fx, x, y, z, r, 16, r * 2.1);
    fx.punch(x, y, z, r, 1, 0xffe2b4);
  },

  /** A great weight comes down. No light in it at all: the floor does everything. */
  stamp(fx, x, y, z, r) {
    const { p } = fx;
    p.scale = Math.min(2, 0.7 + r * 0.22);
    floorRing(fx, RING.thud, x, y + 0.2, z, r * 1.25, 0.08 + r * 0.025, 0.5, [0.3, 0.24, 0.17], 1, 0, 3);
    wave(fx, STAMP_WAVE, x, y, z, r * 2.2, 0.55);
    fx.figure(x, y + 0.1, z, r * 0.7, 1.8, FILINGS);
    gust(fx, x, y + 0.2, z, r * 1.7, 0.9, 2.6, 1);
    leapUp(fx, x, y + 0.2, z, r * 1.5, 0.4, 2.4, 50, 2.9, [P.leap, P.grit, P.leap]);
    skirt(fx, x, y + 0.1, z, r, 14, r * 2.8);
    skirt(fx, x, y + 0.1, z, r, 7, r * 1.4, P.dust, 0.05);
    fx.shed(SHED.stone, 9, x, y + 0.1, z, 0, 1, 0, 0.9, 2, 5.5);
    fx.markDown('craze', x, z, r * 0.42, null, 0);
    fx.screen.pulseAt(x, y, z, 0.5, r * 4 + 4);
  },

  /** A wax seal as big as a dinner plate cracks across and lets go. */
  wax(fx, x, y, z, r, o) {
    const { p } = fx;
    const d = o.dir || o.normal || UP;
    p.scale = 0.8 + r * 0.3;
    p.tint([1, 0.5, 0.3]);
    p.put(P.flash, x, y, z, 0, 0, 0);
    p.tint(null);
    for (let i = 0; i < 2; i++)
      fx.r.put(
        RING.wobble,
        x,
        y,
        z,
        d.x,
        d.y + 0.001,
        d.z,
        0.06,
        r * (0.6 + i * 0.4),
        0.035,
        0.34 + i * 0.12,
        [3 - i, 0.5, 0.1],
        0.8,
        0,
        2.6,
        i * 0.06,
      );
    fx.shed(SHED.wax, 12, x, y, z, d.x, d.y + 0.6, d.z, 1, 2, 6, 0, true, 0.15 * r);
    p.tint(WAX_CRUMB);
    p.spray(P.chip, 14, x, y, z, d.x, d.y + 0.5, d.z, 1.1, 2, 6);
    p.tint(null);
    p.spray(P.ember, 8, x, y, z, d.x, d.y + 0.4, d.z, 1.2, 1, 4);
    p.spray(P.thread, 6, x, y, z, d.x, d.y + 0.3, d.z, 1, 1, 3);
    p.spray(P.dust, 6, x, y, z, d.x, d.y + 0.2, d.z, 1, 1, 3.4);
    fx.punch(x, y, z, r, 0.5, 0xff8a50);
  },

  /** A note glancing off something that does not care. */
  ping(fx, x, y, z, r, o) {
    const n = o.normal || o.dir || fx.toEye(x, y, z);
    fx.r.put(
      RING.ping,
      x + n.x * 0.06,
      y + n.y * 0.06,
      z + n.z * 0.06,
      n.x,
      n.y,
      n.z,
      0.02,
      r,
      0.012,
      0.26,
      glow(o.color || C.brass, 2.6),
      0.6,
      0,
      2.8,
    );
    fx.p.spray(P.splash, 4, x, y, z, n.x, n.y, n.z, 1.1, 3, 8);
    fx.p.spray(P.spark, 4, x, y, z, n.x, n.y + 0.3, n.z, 1, 1.5, 4.5);
  },

  /** A metronome disc breaking on something. */
  disc(fx, x, y, z, r, o) {
    const { p } = fx;
    const n = o.normal || o.dir || UP;
    p.spray(P.redspark, 9, x, y, z, n.x, n.y, n.z, 1.2, 2.5, 7);
    fx.r.put(RING.ping, x, y, z, n.x, n.y, n.z, 0.05, 0.45 * r, 0.018, 0.22, [3, 0.42, 0.08], 0.8, 0, 3);
    fx.shed(SHED.lacquer, 3, x, y, z, n.x, n.y, n.z, 0.9, 1.5, 4);
  },
};
const UP = { x: 0, y: 1, z: 0 };
const TOWARD = { x: 0, y: 0, z: 1 };
const CHAD = { ...SHED.chad, tint: [1, 1, 1], size: [0.04, 0.066] };
const PARTY = [
  [1, 0.9, 0.7],
  [1, 0.6, 0.18],
  [0.95, 0.3, 0.12],
  [0.35, 0.62, 0.5],
  [1, 0.9, 0.7],
  [0.2, 0.42, 0.36],
  [0.95, 0.75, 0.4],
];
/** Light and lint dragged into the middle of a mine. */
const PULLED = { ...P.seed, life: [0.15, 0.17], size: [0.012, 0.03], drag: 0, sway: 0, stretch: 0.03, fade: [0.3, 0.9], jit: 0.05 };

/** What combat calls a blast by the kind of shot that made it, and other names for the same thing. */
export const BURST_AS = {
  tone: 'blast',
  turret: 'blast',
  hush: 'tick_pop',
  tick: 'tick_pop',
  stopper: 'mine',
  verger: 'mortar',
  officer: 'mortar',
  metronome: 'disc',
  grand: 'mortar',
  key: 'key_hit',
  shield: 'shield_break',
  machine: 'machine_break',
  steam: 'steam_burst',
  landing: 'dust',
  seam: 'spawn_cut',
  string: 'string_snap',
};
/** How big a burst is when nobody says. */
export const BURST_R = {
  blast: 3,
  clapper: 4.5,
  bell: 2.6,
  mortar: 3.2,
  mine: 3.6,
  shield_break: 0.9,
  tick_pop: 1.4,
  suit_down: 1,
  machine_break: 1,
  dust: 0.8,
  felt: 1.4,
  flash: 2.4,
  dust_fall: 1.2,
  steam_burst: 1,
  paper: 1,
  glass: 0.8,
  confetti: 1,
  key_hit: 1,
  spawn_cut: 1.1,
  string_snap: 6,
  ring: 7,
  disc: 1,
  stamp: 2,
  wax: 1.2,
  ping: 0.3,
};

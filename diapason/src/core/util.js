// Small shared helpers: numbers, seeded randomness, events, async bits.

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a || 1e-9));
export const remap = (v, a, b, c, d) => lerp(c, d, invLerp(a, b, v));
export const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const smoothstep = (a, b, v) => smooth((v - a) / (b - a || 1e-9));
/** Frame-rate independent approach: moves a toward b, lambda = speed (1/s). */
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const wrapAngle = (a) => {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
};
export const angleDelta = (from, to) => wrapAngle(to - from);
export const dampAngle = (a, b, lambda, dt) => a + angleDelta(a, b) * (1 - Math.exp(-lambda * dt));
export const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

/** Seeded generator. Call it for 0..1, or use the helpers hung on it. */
export function makeRng(seed = 1) {
  let s = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0 || 1;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a, b) => a + (b - a) * r();
  r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.chance = (p) => r() < p;
  r.sign = () => (r() < 0.5 ? -1 : 1);
  r.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  return r;
}

export function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Smooth 1D noise in -1..1, for sway, flicker and drift. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x),
    f = x - i;
  const h = (n) => {
    let t = Math.imul((n + seed * 7919) | 0, 374761393);
    t = Math.imul(t ^ (t >>> 13), 1274126177);
    return ((t ^ (t >>> 16)) >>> 0) / 2147483648 - 1;
  };
  return lerp(h(i), h(i + 1), f * f * (3 - 2 * f));
}

export class Emitter {
  constructor() {
    this.map = new Map();
  }
  on(type, fn) {
    if (!this.map.has(type)) this.map.set(type, new Set());
    this.map.get(type).add(fn);
    return () => this.off(type, fn);
  }
  once(type, fn) {
    const off = this.on(type, (e) => {
      off();
      fn(e);
    });
    return off;
  }
  off(type, fn) {
    this.map.get(type)?.delete(fn);
  }
  emit(type, data) {
    const s = this.map.get(type);
    if (s) for (const fn of [...s]) fn(data);
  }
}

/** Spring value: x chases target with stiffness k and damping c. Used for recoil, sway, doors. */
export class Spring {
  constructor(k = 120, c = 14, x = 0) {
    this.k = k;
    this.c = c;
    this.x = x;
    this.v = 0;
    this.target = x;
  }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / (1 / 120))),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (this.k * (this.target - this.x) - this.c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v) {
    this.v += v;
  }
  set(x) {
    this.x = this.target = x;
    this.v = 0;
  }
}

export const nextFrame = () =>
  new Promise((r) => (typeof requestAnimationFrame === 'function' && !document.hidden ? requestAnimationFrame(() => r()) : setTimeout(r, 0)));

export const fmtTime = (s) => {
  s = Math.max(0, Math.round(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The middle of the screen: a crosshair for each gun, hit ticks, and arcs that point at whoever just hit you.
// One small canvas, redrawn only while something in it is moving. Every line has an ink edge so it reads on cream and on coal.
import { clamp, damp, Spring, wrapAngle } from '../core/util.js';
import { crispCanvas } from './dom.js';

const EDGE = 'rgba(23,19,15,0.85)';
const BONE = '#f3ead6';
const HOT = '#f08a68';
const TICKS = {
  // colour, seconds on screen, importance when two land together
  shield: { color: '#9fd8c2', life: 0.2, rank: 0 },
  hit: { color: BONE, life: 0.2, rank: 1 },
  head: { color: '#f0bd5c', life: 0.28, rank: 2 },
  down: { color: '#f08a68', life: 0.42, rank: 3 },
};
const ARC_LIFE = 1.15;
const ARC_R = 130;
const SIZE = 300; // CSS pixels at scale 1

// Each crosshair draws itself with r.seg / r.dot / r.arc around 0,0. `g` is half the opening in pixels.
const SHAPES = {
  dot(r) {
    r.dot(0, 0, 1.7);
  },
  /** Two short tines. */
  key(r) {
    r.seg(-9, -5, -9, 5, 1.8);
    r.seg(9, -5, 9, 5, 1.8);
    r.dot(0, 0, 1.4);
  },
  carbine(r, g) {
    r.seg(-g - 9, 0, -g, 0, 1.8);
    r.seg(g, 0, g + 9, 0, 1.8);
    r.seg(0, g, 0, g + 9, 1.8);
    r.dot(0, 0, 1.3);
  },
  /** Louvres either side: whatever is between the slats gets it. */
  shutter(r, g) {
    for (const s of [-1, 1])
      for (let i = -1; i <= 1; i++) {
        const x = s * (g + 4 - Math.abs(i) * 2.4);
        r.seg(x, i * 8 + 2.4, x + s * 8, i * 8 - 2.4, 2.2);
      }
    r.dot(0, 0, 1.3);
  },
  /** A bell on its rope: marks underneath for how far it drops. */
  bell(r, g) {
    r.arc(0, 2, g + 5, Math.PI * 1.1, Math.PI * 1.9, 2);
    r.seg(-g - 8, 5, -g - 1, 5, 1.8);
    r.seg(g + 1, 5, g + 8, 5, 1.8);
    r.seg(0, 9, 0, 40, 1.1);
    for (let i = 0; i < 3; i++) r.seg(-6 + i * 1.6, 17 + i * 10, 6 - i * 1.6, 17 + i * 10, 1.6);
    r.dot(0, 0, 1.4);
  },
  reed(r, g) {
    r.seg(-g - 26, 0, -g - 2, 0, 1.2);
    r.seg(g + 2, 0, g + 26, 0, 1.2);
    r.seg(0, g + 2, 0, g + 26, 1.2);
    r.seg(-g - 26, -3, -g - 26, 3, 1.6);
    r.seg(g + 26, -3, g + 26, 3, 1.6);
    r.dot(0, 0, 1.1);
  },
  /** Two ranks of pipes, tallest outside. */
  chorus(r, g) {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) r.seg(s * (g + 2 + i * 5), 5, s * (g + 2 + i * 5), -4 - i * 4.5, 2.2);
    r.dot(0, 0, 1.3);
  },
  turret(r, g) {
    for (let i = 0; i < 4; i++) r.arc(0, 0, 25 + g * 0.4, i * 1.5708 + 0.3, i * 1.5708 + 1.27, 2);
    for (const s of [-1, 1]) {
      r.seg(s * (34 + g * 0.4), 0, s * (56 + g * 0.4), 0, 1.8);
      r.seg(s * 78, -4, s * 78, 4, 1.8);
      r.seg(s * 98, -4, s * 98, 4, 1.8);
    }
    r.dot(0, 0, 1.8);
  },
  flight(r, g) {
    for (const s of [-1, 1]) {
      r.seg(s * (13 + g * 0.3), 0, s * (32 + g * 0.3), 0, 2);
      r.seg(s * (32 + g * 0.3), 0, s * (32 + g * 0.3), 6, 2);
      r.seg(s * 6, 9, 0, 3, 2);
    }
    r.dot(0, -2, 1.5);
  },
  none() {},
};

export class Reticle {
  constructor(G, root) {
    this.G = G;
    this.cv = crispCanvas(10, 10, 'h-ret');
    root.append(this.cv.c);
    this.gap = new Spring(420, 30, 6);
    this.arcs = [];
    this.force = null; // a mode's own crosshair
    this.pass = 0;
    this.scale(1);
    this.reset();
  }
  scale(k) {
    this.k = k;
    const s = Math.round(SIZE * k);
    this.cv.fit(s, s);
    this.dirty = true;
  }
  reset() {
    this.arcs.length = 0;
    this.tick = null;
    this.tickT = 0;
    this.show = 0;
    this.kind = 'dot';
    this.hot = 0;
    this.focus = false;
    this.dim = 1;
    this.dirty = true;
  }
  /** Ask for a particular crosshair: 'turret', 'flight', 'dot', 'none', or null for the gun in hand. */
  set(kind, o = {}) {
    this.force = kind ? { kind: SHAPES[kind] ? kind : 'dot', spread: 0, hot: null, ...o } : null;
    this.dirty = true;
  }
  /** A shot landed. Several pellets in one frame count as the best of them. */
  hit(kind) {
    const t = TICKS[kind] || TICKS.hit;
    if (this.tick && this.tick.rank > t.rank && this.tickT > this.tick.life * 0.5) return;
    this.tick = t;
    this.tickT = t.life;
    this.dirty = true;
  }
  /** angle: 0 ahead, positive to the left, as the player sees it at the moment of the hit. */
  hurt(angle, amount) {
    const P = this.G.player;
    const bearing = angle + P.yaw;
    const near = this.arcs.find((a) => Math.abs(wrapAngle(a.bearing - bearing)) < 0.35);
    const a = near || (this.arcs.length < 5 ? {} : this.arcs.shift());
    a.bearing = bearing;
    a.t = ARC_LIFE;
    a.amount = Math.max(near ? a.amount : 0, amount);
    if (!near) this.arcs.push(a);
    this.dirty = true;
  }

  /** gun: from readGun(). */
  update(dt, gun, focus, hot) {
    const { G } = this;
    const P = G.player;
    const f = this.force;
    const kind = f
      ? f.kind
      : gun.idle
        ? 'none'
        : gun.up && gun.name && !gun.scoped
          ? SHAPES[gun.name]
            ? gun.name
            : 'carbine'
          : gun.scoped
            ? 'none'
            : 'dot';
    if (kind !== this.kind) {
      this.kind = kind;
      this.show = 0;
    }
    this.show = Math.min(1, this.show + dt * 7);
    const spread = f ? f.spread : gun.spread;
    const px = (Math.tan(spread) / Math.tan((G.engine.camera.fov * Math.PI) / 360)) * (G.engine.cssH / 2);
    this.gap.target = clamp(4.5 + px / this.k, 4.5, 74);
    const x = this.gap.x;
    this.gap.step(dt);
    const hotNow = f && f.hot !== null ? f.hot : hot;
    const was = [this.hot, this.dim];
    this.hot = damp(this.hot, hotNow ? 1 : 0, 22, dt);
    // looking down the sights the gun does the pointing, so the marks step back
    this.dim = damp(this.dim, f || kind === 'dot' ? 1 : clamp(1 - gun.aiming * 0.75) * (gun.winding ? 0.45 : 1), 16, dt);
    if (this.focus !== focus) this.dirty = true;
    this.focus = focus;
    if (Math.abs(x - this.gap.x) > 0.04 || this.show < 1 || Math.abs(was[0] - this.hot) > 0.004 || Math.abs(was[1] - this.dim) > 0.004)
      this.dirty = true;
    if (this.tickT > 0) {
      this.tickT -= dt;
      this.dirty = true;
    }
    if (this.arcs.length) {
      for (const a of this.arcs) a.t -= dt;
      if (this.arcs.some((a) => a.t <= 0)) this.arcs = this.arcs.filter((a) => a.t > 0);
      this.dirty = true;
    }
    if (this._yaw !== P.yaw && this.arcs.length) this.dirty = true;
    this._yaw = P.yaw;
    if (this.dirty) this.draw();
  }

  // ---- drawing -----------------------------------------------------------------------------
  seg(x1, y1, x2, y2, w) {
    const { g } = this.cv;
    g.lineWidth = w + (this.pass ? 0 : 2.6);
    g.beginPath();
    if (this.pass) {
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
    } else {
      // carry the edge round the ends as well
      const l = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ex = ((x2 - x1) / l) * 1.3;
      const ey = ((y2 - y1) / l) * 1.3;
      g.moveTo(x1 - ex, y1 - ey);
      g.lineTo(x2 + ex, y2 + ey);
    }
    g.stroke();
  }
  dot(x, y, r) {
    const { g } = this.cv;
    g.beginPath();
    g.arc(x, y, r + (this.pass ? 0 : 1.3), 0, 7);
    g.fill();
  }
  arc(x, y, r, a0, a1, w) {
    const { g } = this.cv;
    const e = this.pass ? 0 : 1.3 / r;
    g.lineWidth = w + (this.pass ? 0 : 2.6);
    g.beginPath();
    g.arc(x, y, r, a0 - e, a1 + e);
    g.stroke();
  }
  draw() {
    this.dirty = false;
    const { g, w } = this.cv;
    this.cv.clear();
    g.translate(w / 2, w / 2);
    g.scale(this.k, this.k);
    const shape = SHAPES[this.kind];
    const hot = this.hot > 0.5;
    for (this.pass = 0; this.pass < 2; this.pass++) {
      g.strokeStyle = g.fillStyle = this.pass ? (hot ? HOT : BONE) : EDGE;
      g.globalAlpha = this.show * this.dim;
      shape(this, this.gap.x + (1 - this.show) * 9);
      if (this.focus) this._diamond(g);
    }
    if (this.tickT > 0) this._tick(g);
    for (const a of this.arcs) this._crescent(g, a);
    g.globalAlpha = 1;
  }
  /** Something here can be used. */
  _diamond(g) {
    const r = this.pass ? 3.6 : 5.4;
    g.save();
    g.globalAlpha = 1;
    if (this.pass) g.fillStyle = '#d9a441';
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r, 0);
    g.lineTo(0, r);
    g.lineTo(-r, 0);
    g.fill();
    g.restore();
  }
  _tick(g) {
    const t = this.tick;
    const k = clamp(this.tickT / t.life);
    const out = 1 - k * k; // flies out quickly, then rests
    const down = t.rank === 3;
    const r0 = 6 + out * (down ? 9 : 3);
    const r1 = r0 + (t.rank >= 2 ? 11 : 7.5);
    for (this.pass = 0; this.pass < 2; this.pass++) {
      g.strokeStyle = g.fillStyle = this.pass ? t.color : EDGE;
      g.globalAlpha = Math.min(1, k * 2.2);
      const d = 0.7071;
      const wide = down ? 3.2 : t.rank === 2 ? 2.6 : 2;
      if (t.rank === 0) {
        // stopped by a plate: brackets rather than ticks
        for (const s of [-1, 1]) {
          this.seg(s * (r0 + 3), -6, s * (r0 + 3), 6, 2);
          this.seg(s * (r0 - 1), -6, s * (r0 + 3), -6, 2);
          this.seg(s * (r0 - 1), 6, s * (r0 + 3), 6, 2);
        }
        continue;
      }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) this.seg(sx * r0 * d, sy * r0 * d, sx * r1 * d, sy * r1 * d, wide);
      if (t.rank === 2) this.dot(0, -r1 - 1, 2.4);
      if (down) this.arc(0, 0, r1 + 3, 0, 6.2832, 1.6);
    }
  }
  /** A slice of moon lying round the view, thickest where the knock came from. */
  _crescent(g, a) {
    const age = 1 - a.t / ARC_LIFE;
    const half = (0.5 + 0.14 * a.amount) * (1 - age * 0.25);
    const r = ARC_R + 9 * Math.exp(-age * 22); // knocked outwards, then settles
    const flat = r * (1 - Math.cos(half)); // any thicker than this and the inside would bulge like a leaf
    const thick = Math.min(9 + 9 * a.amount, flat * 0.8) * (1 - age * 0.5);
    // the inner edge is part of a wider circle through both tips; c is how far back its centre sits
    const m = r - thick;
    const c = (r * r - m * m) / (2 * (r * Math.cos(half) - m));
    const tip = Math.atan2(r * Math.sin(half), r * Math.cos(half) - c);
    // screen angle: straight ahead is up, and positive view angles are to the left
    const th = -Math.PI / 2 - wrapAngle(a.bearing - this.G.player.yaw);
    g.globalAlpha = clamp((1 - age) * 2.4);
    g.beginPath();
    g.arc(0, 0, r, th - half, th + half);
    g.arc(Math.cos(th) * c, Math.sin(th) * c, m - c, th + tip, th - tip, true);
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 3;
    g.strokeStyle = EDGE;
    g.stroke();
    g.fillStyle = a.amount > 0.7 ? '#e0613f' : '#e6cfa0';
    g.fill();
  }
}

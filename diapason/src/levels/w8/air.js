// What the lung does to everybody else in the room. It pushes on the way out and pulls a little on the way in. Anything heavy between
// you and it takes the wind out of it, and so does crouching. Shots bend, clappers sail, people who stand in the open lose their footing.
import { clamp, damp } from '../../core/util.js';
import { LUNG, P } from './map.js';

const OUT = 6.6; // metres a second at its side when it breathes out
const IN = 1.7;
const REACH = 25; // metres from its side where there is nothing left of it
const FALL = 9; // nobody falls faster than this in here: the air is thick

export class Air {
  constructor(S, L, lung) {
    this.G = S.G;
    this.L = L;
    this.lung = lung;
    this.k = 1; // how hard it blows
    this.lee = 1; // 1 in the open, next to nothing behind something heavy
    this.turn = 0;
    this.w = { x: 0, z: 0 };
    L.add(this);
  }
  /** The wind at a point, in metres a second, into out. */
  at(p, out = this.w) {
    const [cx, , cz] = LUNG.at;
    const x = p.x - cx;
    const z = p.z - cz;
    const d = Math.hypot(Math.max(0, Math.abs(x) - LUNG.w / 2), Math.max(0, Math.abs(z) - LUNG.d / 2));
    const r = Math.hypot(x, z) || 1;
    const f = this.lung.flow;
    const near = clamp(1 - d / REACH);
    const s = d < 0.05 ? 0 : (f > 0 ? -IN : OUT) * Math.abs(f) * near * this.k; // d = 0: on top of it
    out.x = (x / r) * s;
    out.z = (z / r) * s;
    return out;
  }
  /** 1 in the open; 0.1 with something solid within three metres on the lung's side. */
  shelter(p) {
    const x = LUNG.at[0] - p.x;
    const z = LUNG.at[2] - p.z;
    const r = Math.hypot(x, z) || 1;
    const max = Math.min(3, r - Math.max(LUNG.w, LUNG.d) / 2 - 2);
    if (max < 0.6) return 1;
    return this.L.phys.ray(p.x, p.y + 0.95, p.z, x / r, 0, z / r, max, 1) ? 0.1 : 1;
  }
  update(dt) {
    if (dt <= 0) return;
    const { G, L } = this;
    const Pl = G.player;
    this.L.breath = this.lung.b?.t ?? 0;
    this.turn += dt;
    if (this.turn > 0.12) {
      this.turn = 0;
      this.lee = this.shelter(Pl.pos) * (Pl.crouched ? 0.55 : 1);
      this.i = ((this.i || 0) + 1) % 3;
      L.actors.forEach((a, i) => i % 3 === this.i && (a.lee = this.shelter(a.pos)));
    }
    const inside = Pl.pos.y < P + LUNG.h + 8;
    const w = this.at(Pl.pos);
    Pl.wind.x = damp(Pl.wind.x, inside ? w.x * this.lee : 0, 7, dt);
    Pl.wind.z = damp(Pl.wind.z, inside ? w.z * this.lee : 0, 7, dt);
    if (inside && Pl.vel.y < -FALL) Pl.vel.y = -FALL;
    const gust = this.lung.flow < -0.8;
    if (gust && !this.gusting) this.hits = L.actors.slice();
    this.gusting = gust;
    for (const a of L.actors) {
      if (a.down || a.dead || a.who === 'fipple' || !a.vel) continue;
      const q = this.at(a.pos);
      const k = (a.lee ?? 1) * (a.spec?.boss || a.spec?.solid ? 0.35 : 1);
      a.vel.x += q.x * k * dt * 2.6;
      a.vel.z += q.z * k * dt * 2.6;
    }
    // whoever stands in the open at the height of it is off balance for a moment
    const a = this.hits?.pop();
    if (a && !a.down && !a.dead && a.stagger && a.lee === 1 && !a.spec?.solid && Math.hypot(this.at(a.pos).x, this.w.z) > 2.6) a.stagger(0.8);
    for (const s of G.combat.shots) {
      const q = this.at(s.pos);
      const k = s.gravity ? 2.4 : 1.1;
      s.vel.x += q.x * k * dt;
      s.vel.z += q.z * k * dt;
    }
  }
  dispose() {
    this.G.player.wind.set(0, 0, 0);
    this.L.breath = undefined;
  }
}

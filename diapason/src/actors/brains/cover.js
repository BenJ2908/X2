// Places to hide. The nav grid already knows which of its nodes have something solid beside them. This finds the one that
// hides you from a given pair of eyes and still lets you stand up, or lean out, and shoot.
import { HIT } from '../../world/physics.js';

const CELL = 4;
const LOW = 0.86; // a crouched head
const GUN = 1.42; // a rifle at the shoulder
const TRY = 6; // how many promising spots get checked with real sight lines
const cellKey = (x, z) => (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;

export class CoverMap {
  constructor(L) {
    this.nav = L.nav;
    this.phys = L.phys;
    this.cells = new Map();
    for (const c of L.nav?.cover || []) {
      const k = cellKey(c.x, c.z);
      const l = this.cells.get(k);
      if (l) l.push(c);
      else this.cells.set(k, [c]);
    }
    this.top = Array.from({ length: TRY }, () => ({ c: null, s: 0 }));
  }

  /**
   * Best hiding place from `eye` (a point). o: {
   *   from (centre of the search), reach, min, max, want (distances from the eye; a little beyond max will do if it is handy),
   *   within {x,z,r}, score(c) -> extra cost, blind (no view needed)
   * }
   * Returns a spot { c, x, y, z, step: where to lean out to or null, high, uses, bad } and does not reserve it.
   */
  pick(e, eye, o = {}) {
    if (!this.nav) return null;
    const from = o.from || e.pos;
    const reach = o.reach ?? 16;
    const min = o.min ?? 6;
    const max = o.max ?? 22;
    const want = o.want ?? (min + max) / 2;
    const me = this.nav.node(e.pos.x, e.pos.y, e.pos.z, 2);
    if (!me) return null;
    let n = 0;
    const top = this.top;
    for (const t of top) {
      t.c = null;
      t.s = 1e9;
    }
    const a0 = Math.floor((from.x - reach) / CELL);
    const a1 = Math.floor((from.x + reach) / CELL);
    const b0 = Math.floor((from.z - reach) / CELL);
    const b1 = Math.floor((from.z + reach) / CELL);
    for (let a = a0; a <= a1; a++)
      for (let b = b0; b <= b1; b++) {
        const l = this.cells.get((a + 512) * 1024 + b + 512);
        if (!l) continue;
        for (const c of l) {
          if (c.by && c.by !== e) continue;
          const tx = eye.x - c.x;
          const tz = eye.z - c.z;
          const td = Math.hypot(tx, tz);
          if (td < min || td > max + 12 || !shields(c, tx, tz)) continue;
          const d = Math.hypot(c.x - from.x, c.z - from.z);
          if (d > reach || this.nav.nodes[c.id].c !== me.c) continue;
          if (o.within && Math.hypot(c.x - o.within.x, c.z - o.within.z) > o.within.r) continue;
          // another floor means finding the stairs first
          const go = Math.hypot(c.x - e.pos.x, c.z - e.pos.z) + (Math.abs(c.y - e.pos.y) > 1.2 ? 9 : 0);
          let s = go + Math.abs(td - want) * 0.45 + Math.max(0, td - max) * 0.7;
          if (o.score) s += o.score(c);
          if (s >= top[TRY - 1].s) continue;
          let i = Math.min(n++, TRY - 1);
          while (i > 0 && top[i - 1].s > s) {
            top[i].c = top[i - 1].c;
            top[i].s = top[i - 1].s;
            i--;
          }
          top[i].c = c;
          top[i].s = s;
        }
      }
    for (const t of top) {
      if (!t.c) break;
      if (this.phys.sees(eye.x, eye.y, eye.z, t.c.x, t.c.y + LOW, t.c.z, HIT.SHOT)) continue;
      const step = this.lean(t.c, eye);
      if (step === undefined && !o.blind) continue;
      return { c: t.c, x: t.c.x, y: t.c.y, z: t.c.z, step: step || null, uses: 0, bad: false, blind: step === undefined };
    }
    return null;
  }

  /** How to shoot from here: null = just stand up, {x,y,z} = step out to there, undefined = no way. */
  lean(c, eye) {
    const see = (x, y, z) => this.phys.sees(x, y + GUN, z, eye.x, eye.y - 0.25, eye.z, HIT.SHOT);
    if (see(c.x, c.y, c.z)) return null;
    const tx = eye.x - c.x;
    const tz = eye.z - c.z;
    const l = Math.hypot(tx, tz) || 1;
    const nav = this.nav;
    for (const out of [0.5, 1, 1.5])
      for (const side of [1, -1]) {
        const ix = Math.round((c.x + (-tz / l) * out * side) / 0.5);
        const iz = Math.round((c.z + (tx / l) * out * side) / 0.5);
        const id = nav._at(ix, iz, c.y, 0.4);
        if (id < 0 || id === c.id) continue;
        const n = nav.nodes[id];
        if (see(n.x, n.y, n.z) && nav.straight(nav.nodes[c.id], n)) return { x: n.x, y: n.y, z: n.z };
      }
    return undefined;
  }
  /** Can those eyes see someone crouching here? */
  open(spot, eye) {
    return this.phys.sees(eye.x, eye.y, eye.z, spot.x, spot.y + LOW, spot.z, HIT.SHOT);
  }

  /** Somewhere within r of c that a person might hide and nobody is looking yet. Reserved for e: set .by = null afterwards. */
  nook(e, c, r) {
    if (!this.nav) return null;
    const me = this.nav.node(e.pos.x, e.pos.y, e.pos.z, 2);
    let best = null;
    let bs = 1e9;
    for (let a = Math.floor((c.x - r) / CELL); a <= Math.floor((c.x + r) / CELL); a++)
      for (let b = Math.floor((c.z - r) / CELL); b <= Math.floor((c.z + r) / CELL); b++)
        for (const k of this.cells.get((a + 512) * 1024 + b + 512) || []) {
          if (k.by || !me || this.nav.nodes[k.id].c !== me.c) continue;
          const d = Math.hypot(k.x - c.x, k.z - c.z) + Math.abs(k.y - c.y) * 2;
          const go = Math.hypot(k.x - e.pos.x, k.z - e.pos.z);
          if (d > r || go < 2) continue;
          const s = d * 0.4 + go * 0.25 + Math.random() * 6;
          if (s < bs) {
            bs = s;
            best = k;
          }
        }
    if (!best) return this.nav.random(c, r);
    best.by = e;
    return best;
  }

  /**
   * Somewhere to stand in the open: in view of `eye`, at a fair distance, away from friends. o: { r, min, max, side: -1|1, score(n) }
   */
  ground(e, eye, o = {}) {
    if (!this.nav) return null;
    const r = o.r ?? 5;
    const min = o.min ?? 6;
    const max = o.max ?? 16;
    const at = Math.atan2(e.pos.x - eye.x, e.pos.z - eye.z);
    const d0 = Math.min(max, Math.max(min, Math.hypot(e.pos.x - eye.x, e.pos.z - eye.z)));
    let best = null;
    let bs = 1e9;
    for (let i = 0; i < 7; i++) {
      const side = o.side || (i % 2 ? 1 : -1);
      const d = Math.min(max, Math.max(min, d0 + (Math.random() - 0.5) * 4));
      const a = at + (side * (0.35 + Math.random() * 0.65) * r) / d;
      const n = this.nav.node(eye.x + Math.sin(a) * d, e.pos.y, eye.z + Math.cos(a) * d, 1.2);
      if (!n) continue;
      if (o.within && Math.hypot(n.x - o.within.x, n.z - o.within.z) > o.within.r) continue;
      let s = Math.abs(Math.hypot(n.x - e.pos.x, n.z - e.pos.z) - r) + Math.abs(n.y - e.pos.y) * 2;
      if (o.score) s += o.score(n);
      if (s >= bs) continue;
      if (!this.phys.sees(n.x, n.y + GUN, n.z, eye.x, eye.y - 0.25, eye.z, HIT.SHOT)) continue;
      bs = s;
      best = n;
    }
    return best;
  }
}

/** Is there something solid on the side the danger comes from? Diagonals may use either neighbour. */
function shields(c, tx, tz) {
  const ax = Math.abs(tx);
  const az = Math.abs(tz);
  const bx = tx > 0 ? 1 : 2;
  const bz = tz > 0 ? 4 : 8;
  if (ax > az) return !!(c.lo & bx) || (az > ax * 0.6 && !!(c.lo & bz));
  return !!(c.lo & bz) || (ax > az * 0.6 && !!(c.lo & bx));
}

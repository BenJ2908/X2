// The puzzle inside a wind-chest: which fittings lie where, how they are turned, and where the wind has got to.
// Nothing here draws or makes a sound, so it can be tested by itself.
//
// x runs right, y runs up. Sides: 0 up, 1 right, 2 down, 3 left. A mask has bit (1 << side) set for every open end.
// A fitting turned r quarters clockwise has its ends at rotate(mask, r).
import { clamp, makeRng, approach } from '../../core/util.js';

export const DX = [0, 1, 0, -1];
export const DY = [1, 0, -1, 0];
export const opposite = (s) => (s + 2) % 4;
export const rotate = (mask, r) => ((mask << r) | (mask >> (4 - r))) & 15;

/** Fittings, lying as they were cast: straight up and down, elbow up and right, tee up right and down. */
export const SHAPES = { straight: 0b0101, elbow: 0b0011, tee: 0b0111, cross: 0b1111, blank: 0 };
/** Quarter turns after which a shape looks the same again. */
const REPEATS = { straight: 2, elbow: 4, tee: 4, cross: 1, blank: 1 };
const shapeOf = (mask) => {
  for (const k of ['straight', 'elbow', 'tee', 'cross']) for (let r = 0; r < 4; r++) if (rotate(SHAPES[k], r) === mask) return [k, r];
  return ['blank', 0];
};

/** Seconds the wind takes to cross one fitting. */
export const CROSSING = 0.2;

// ---- laying it out --------------------------------------------------------------------------------------------------
/**
 * o: { size:[w, h], seed, outlets, leaks, rust, oneway, cracked, blanks (0..1 share of spare places left empty) }
 * Every layout is made from its answer: a tree of pipe from the main to the outlets, then everything is turned out of true.
 */
export function layOut(o) {
  const [w, h] = o.size;
  const rng = makeRng(o.seed);
  let best = null;
  for (let i = 0; i < 60; i++) {
    const t = tryTree(w, h, o, rng);
    if (t && (!best || t.score < best.score)) best = t;
  }
  return furnish(best, w, h, o, rng);
}

function tryTree(w, h, o, rng) {
  const n = w * h;
  const at = (x, y) => y * w + x;
  const source = { cell: at(0, rng.int(0, Math.max(0, h - 2))), side: 3 };
  const cols = rng.shuffle([...Array(w).keys()]);
  const outs = [];
  for (const x of cols) {
    if (outs.length >= o.outlets) break;
    // gauges want elbow room, if there is any
    if (outs.some((q) => Math.abs(q.x - x) < (w >= o.outlets * 2 - 1 ? 2 : 1))) continue;
    outs.push({ x, cell: at(x, h - 1), side: 0 });
  }
  if (outs.length < o.outlets) return null;
  outs.sort((a, b) => a.x - b.x);
  // a wandering spanning tree: always grow from where we are, back up when stuck
  const parent = new Int16Array(n).fill(-1);
  const via = new Int8Array(n).fill(-1); // side of the parent through which it was reached
  const stack = [source.cell];
  parent[source.cell] = source.cell;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const x = c % w;
    const y = (c / w) | 0;
    const free = [];
    for (let s = 0; s < 4; s++) {
      const nx = x + DX[s];
      const ny = y + DY[s];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || parent[at(nx, ny)] >= 0) continue;
      free.push(s);
    }
    if (!free.length || (stack.length > 1 && rng() < 0.12)) {
      stack.pop();
      if (free.length) stack.unshift(c); // come back to it later
      continue;
    }
    const s = rng.pick(free);
    const k = at(x + DX[s], y + DY[s]);
    parent[k] = c;
    via[k] = s;
    stack.push(k);
  }
  const mask = new Uint8Array(n);
  const flow = new Int8Array(n).fill(-1); // side by which the wind comes in
  mask[source.cell] |= 1 << source.side;
  flow[source.cell] = source.side;
  for (const q of outs) {
    mask[q.cell] |= 1 << q.side;
    for (let c = q.cell; c !== source.cell; c = parent[c]) {
      mask[c] |= 1 << opposite(via[c]);
      flow[c] = opposite(via[c]);
      mask[parent[c]] |= 1 << via[c];
    }
  }
  let used = 0;
  let bends = 0;
  let crosses = 0;
  for (const m of mask) {
    if (m) used++;
    const k = shapeOf(m)[0];
    if (k === 'elbow') bends++;
    if (k === 'cross') crosses++;
  }
  const want = (o.cover ?? 0.66) * n;
  const score = Math.abs(used - want) * 2 + crosses * 1.5 + Math.abs(bends / used - 0.55) * 4 + rng() * 1.5;
  return { source, outs, mask, flow, used, score };
}

function furnish(t, w, h, o, rng) {
  const n = w * h;
  const cells = [];
  for (let i = 0; i < n; i++) {
    const [shape, want] = shapeOf(t.mask[i]);
    cells.push({ i, x: i % w, y: (i / w) | 0, shape, want, rot: want, on: t.mask[i] > 0, rust: false, way: false, crack: false, flow: t.flow[i] });
  }
  const on = cells.filter((c) => c.on);
  const spare = cells.filter((c) => !c.on);
  // one-way valves sit on straight runs and point the way the answer goes
  let ways = o.oneway || 0;
  for (const c of rng.shuffle(on.filter((c) => c.shape === 'straight' && c.i !== t.source.cell))) {
    if (!ways) break;
    ways--;
    c.way = true;
    c.want = c.rot = opposite(c.flow);
  }
  // spare places: something plausible that leads nowhere, or a blanking plate
  for (const c of spare) {
    if (rng() < (o.blanks ?? 0.2)) continue;
    c.shape = rng.pick(['straight', 'elbow', 'elbow', 'elbow', 'tee']);
    c.rot = c.want = rng.int(0, 3);
  }
  let cracks = o.cracked || 0;
  const beside = (c) => on.some((q) => Math.abs(q.x - c.x) + Math.abs(q.y - c.y) === 1);
  for (const c of rng.shuffle(spare.filter(beside))) {
    if (!cracks) break;
    cracks--;
    c.crack = true;
    if (c.shape === 'blank') c.shape = 'elbow';
  }
  // rust holds a piece of the answer where it belongs, which makes it a clue; now and then it holds a piece of nonsense
  let rust = o.rust || 0;
  const stiff = rng.shuffle(on.filter((c) => c.i !== t.source.cell && !t.outs.some((q) => q.cell === c.i)));
  const junk = rng.shuffle(spare.filter((c) => c.shape !== 'blank' && !c.crack));
  for (let k = 0; rust > 0 && (stiff.length || junk.length); k++, rust--) {
    const c = (k % 3 === 2 && junk.length) || !stiff.length ? junk.pop() : stiff.pop();
    c.rust = true;
    if (!c.on) c.rot = rng.int(0, 3);
  }
  // places where the wind must not go: ends of pipe that belong to somebody else
  const leaks = [];
  const spots = [];
  for (let y = 0; y < h; y++) spots.push({ cell: y * w + w - 1, side: 1 });
  for (let x = 1; x < w; x++) if (!t.outs.some((q) => q.cell === (h - 1) * w + x)) spots.push({ cell: (h - 1) * w + x, side: 0 });
  const near = (s) => (cells[s.cell].on ? 0 : 1) + (s.side === 0 ? 0.6 : 0) + rng();
  for (const s of spots.map((s) => [near(s), s]).sort((a, b) => a[0] - b[0])) {
    if (leaks.length >= (o.leaks || 0)) break;
    const q = s[1];
    // not two on neighbouring places: they need room for their labels
    if (leaks.some((l) => l.side === q.side && Math.abs(l.cell - q.cell) === (q.side === 1 ? w : 1) && spots.length > (o.leaks || 0) * 2)) continue;
    leaks.push(q);
  }
  // now turn it all out of true
  let par = 0;
  const loose = rng.shuffle(on.filter((c) => !c.rust && (c.way || REPEATS[c.shape] > 1)));
  const lucky = Math.floor(loose.length * 0.2); // a few lie right already, so that the wind gets a start
  loose.forEach((c, k) => {
    if (k >= loose.length - lucky) return;
    const r = c.way ? 4 : REPEATS[c.shape];
    const roll = rng();
    const off = r === 2 || roll < 0.5 ? 1 : roll < 0.82 ? 2 : 3;
    c.rot = (c.want + 4 - off) % 4;
    par += off;
  });
  return { w, h, cells, source: t.source, outs: t.outs.map(({ cell, side }) => ({ cell, side })), leaks, par };
}

// ---- the wind --------------------------------------------------------------------------------------------------------
/**
 * The board in play. Turn things with turn(); call update(dt) every frame. Per fitting:
 *   fill, tail   the lit stretch, 0..1 along the way the wind goes (fill is its front, tail its end once it is cut off)
 *   from         the side it came in by
 * Listen by setting on.fill(i), on.empty(i), on.outlet(k, fed), on.leak(k, fed), on.knock(i) (wrong way into a one-way valve).
 */
export class Board {
  constructor(o) {
    Object.assign(this, layOut(o));
    const n = this.w * this.h;
    this.n = n;
    this.fill = new Float32Array(n);
    this.tail = new Float32Array(n);
    this.cut = new Float32Array(n);
    this.from = new Int8Array(n).fill(-1);
    this.fed = new Uint8Array(n);
    this.turning = new Uint8Array(n); // held out of its seat: open to nothing
    this.queue = new Int16Array(n);
    this.entry = new Int8Array(n);
    this.on = {};
    this.main = false; // is the main cock open?
    this.turns = 0;
    /** Ends that blow into the room. Only the first `ends.n` are current. */
    this.ends = Object.assign(
      Array.from({ length: n * 3 }, () => ({ cell: 0, side: 0, key: 0 })),
      { n: 0 },
    );
    for (const q of [...this.outs, ...this.leaks]) Object.assign(q, { fed: false, level: 0 });
    this.pressure = 0;
    this.start = this.cells.map((c) => c.rot);
  }
  /** Ends of a fitting as it lies now. */
  mask(i) {
    const c = this.cells[i];
    return this.turning[i] ? 0 : rotate(SHAPES[c.shape], c.rot);
  }
  next(i, s) {
    const c = this.cells[i];
    const x = c.x + DX[s];
    const y = c.y + DY[s];
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x;
  }
  /** Would a one-way valve let wind in by this side? */
  passes(i, side) {
    const c = this.cells[i];
    return !c.way || c.rot === opposite(side);
  }
  canTurn(i) {
    const c = this.cells[i];
    return !c.rust && c.shape !== 'blank';
  }
  /** Lift a fitting and turn it d quarters clockwise. It joins up again when seat(i) is called. */
  turn(i, d = 1) {
    if (!this.canTurn(i)) return false;
    this.cells[i].rot = (this.cells[i].rot + d + 4) % 4;
    this.turning[i] = 1;
    this.turns++;
    return true;
  }
  seat(i) {
    this.turning[i] = 0;
  }
  /** Is this fitting doing its part of the answer? */
  right(i) {
    const c = this.cells[i];
    return !c.on || (c.way ? c.rot === c.want : rotate(SHAPES[c.shape], c.rot) === rotate(SHAPES[c.shape], c.want));
  }
  /** Quarter turns clockwise until it is. */
  off(i) {
    const c = this.cells[i];
    const r = c.way ? 4 : REPEATS[c.shape];
    return (c.want - c.rot + 8) % r;
  }

  /** Which fittings does the main reach just now? Wind only passes on through what is already full. */
  _supply() {
    const { fed, entry, queue, source } = this;
    fed.fill(0);
    if (!this.main || !(this.mask(source.cell) & (1 << source.side)) || !this.passes(source.cell, source.side)) return;
    let a = 0;
    let b = 0;
    fed[source.cell] = 1;
    entry[source.cell] = source.side;
    queue[b++] = source.cell;
    while (a < b) {
      const c = queue[a++];
      if (this.fill[c] < 1) continue;
      const m = this.mask(c);
      for (let s = 0; s < 4; s++) {
        if (!(m & (1 << s)) || (s === entry[c] && c !== source.cell) || (c === source.cell && s === source.side)) continue;
        const k = this.next(c, s);
        if (k < 0 || fed[k] || !(this.mask(k) & (1 << opposite(s))) || !this.passes(k, opposite(s))) continue;
        fed[k] = 1;
        entry[k] = opposite(s);
        queue[b++] = k;
      }
    }
  }
  /** Does the fitting still touch the one that filled it, and has that one anything left? */
  _held(i) {
    const s = this.from[i];
    if (s < 0) return false;
    if (i === this.source.cell && s === this.source.side) return this.main && !!(this.mask(i) & (1 << s));
    const k = this.next(i, s);
    return k >= 0 && !!(this.mask(i) & (1 << s)) && !!(this.mask(k) & (1 << opposite(s))) && this.fill[k] >= 1 && this.tail[k] < 1;
  }

  update(dt) {
    const { fill, tail, from, fed, cut } = this;
    this._supply();
    const v = dt / CROSSING;
    for (let i = 0; i < this.n; i++) {
      if (this.turning[i]) {
        // out of its seat: what was in it blows out
        if (fill[i]) {
          fill[i] = Math.max(0, fill[i] - v * 1.6);
          if (!fill[i]) this._empty(i);
        }
        continue;
      }
      if (fed[i]) {
        cut[i] = 0;
        if (from[i] !== this.entry[i] && !(fill[i] >= 1 && this._held(i))) {
          if (fill[i] < 1) fill[i] = 0;
          from[i] = this.entry[i];
        }
        if (tail[i]) tail[i] = Math.max(0, tail[i] - v * 2);
        if (fill[i] < 1) {
          fill[i] = Math.min(1, fill[i] + v);
          if (fill[i] === 1) this.on.fill?.(i);
        }
      } else if (fill[i]) {
        cut[i] += dt;
        if (this._held(i) && cut[i] < 1.2) continue;
        tail[i] += v * 1.3;
        if (tail[i] >= fill[i]) this._empty(i);
      }
    }
    this._blow();
    this._gauges(dt);
  }
  _empty(i) {
    this.fill[i] = this.tail[i] = this.cut[i] = 0;
    this.from[i] = -1;
    this.on.empty?.(i);
  }
  /** Find every end that opens on nothing, and see who is getting wind. */
  _blow() {
    let n = 0;
    for (const q of this.outs) q.now = false;
    for (const q of this.leaks) q.now = false;
    for (let i = 0; i < this.n; i++) {
      if (!this.fed[i] || this.fill[i] < 1 || this.turning[i]) continue;
      const m = this.mask(i);
      if (this.cells[i].crack) n = this._end(n, i, -1);
      for (let s = 0; s < 4; s++) {
        if (!(m & (1 << s)) || s === this.from[i]) continue;
        const k = this.next(i, s);
        if (k < 0) {
          const q = this._customer(i, s);
          if (q) q.now = true;
          else n = this._end(n, i, s);
        } else if (!(this.mask(k) & (1 << opposite(s)))) n = this._end(n, i, s);
        else if (!this.passes(k, opposite(s)) && this.from[k] !== opposite(s)) this._knock(k);
      }
    }
    this.ends.n = n;
    for (let k = 0; k < this.outs.length; k++) this._served(this.outs[k], k, 'outlet');
    for (let k = 0; k < this.leaks.length; k++) this._served(this.leaks[k], k, 'leak');
  }
  /** Whose pipe leaves the board here? */
  _customer(cell, side) {
    for (const q of this.outs) if (q.cell === cell && q.side === side) return q;
    for (const q of this.leaks) if (q.cell === cell && q.side === side) return q;
    return null;
  }
  _served(q, k, what) {
    if (q.now === q.fed) return;
    q.fed = q.now;
    this.on[what]?.(k, q.fed);
  }
  _end(n, cell, side) {
    const e = this.ends[n];
    e.cell = cell;
    e.side = side;
    e.key = cell * 5 + side + 1;
    return n + 1;
  }
  _knock(i) {
    this.knocked = i;
    this.on.knock?.(i);
  }
  /** Each open end and each wrong customer takes its share of the pressure. */
  _gauges(dt) {
    let lost = this.ends.n * 0.17;
    for (const q of this.leaks) if (q.fed) lost += 0.34;
    this.drop = lost;
    this.pressure = approach(this.pressure, this.main ? clamp(1 - lost, 0.12, 1) : 0, dt * 1.7);
    for (const q of this.outs) q.level = approach(q.level, q.fed ? 1 : 0, dt * (q.fed ? 2.6 : 1.8));
    for (const q of this.leaks) q.level = approach(q.level, q.fed ? 1 : 0, dt * 3);
  }
  /** Everybody who should have wind has it, at no less than `mark` of the full pressure. */
  solved(mark = 0.9) {
    if (!this.main || this.pressure < mark) return false;
    for (const q of this.outs) if (!q.fed || q.level < 1) return false;
    for (const q of this.leaks) if (q.fed) return false;
    return true;
  }
  /** Shut off and empty, with every fitting back where it was found (or, with keep, left as it lies). */
  reset(keep = false) {
    this.main = false;
    this.turning.fill(0);
    if (!keep) this.cells.forEach((c, i) => (c.rot = this.start[i]));
  }
}

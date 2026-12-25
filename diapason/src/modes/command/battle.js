// The battle itself: numbers and rules, no pictures and no page. The table draws it, tools/command-sim.mjs balances it.
//
//   const b = new Battle({ phases: ['lesson', 'two', 'let'], hard: 1, lesson: true, seed: 'x' });
//   b.start();  b.step(dt);  for (const e of b.take()) …          e = { what, … }, see words.js for the list
//   b.give('guns', 7)      move the wind; the others give way, the one you touched longest ago first
//   b.mark(contact)        one more battery on that one; b.order(battery, contact) chooses which
//   b.first(thing)         mend this battery or district first;  b.shut(side) close that side before the other
//   b.keep(district)       the answer when only one of two can be kept
//   b.retry()              the same phase again, kinder
import { BATTERIES, DISTRICTS, EDGE, LEFT, MEASURES, ORDER, PHASES, PIVOT, RIGHT, RIM, SHIFTS, SHIPS, START, TURN, USES, YOKE } from './plan.js';
import { clamp, makeRng, wrapAngle } from '../../core/util.js';

const RAD = Math.PI / 180;
const LAMPS = 3;
/** Everything that was tuned by playing hundreds of games (tools/command-sim.mjs can change these from the outside). */
export const RULES = {
  shot: 4.2, // seconds between shots for one measure of wind
  fly: 0.32, // seconds a shot is in the air
  mend: 24, // seconds a lamp takes with one measure
  pry: 45, // and a tender
  sip: 7, // seconds between the lamps a tender drinks
  swing: 0.0095, // radians a second she turns for each measure
  curve: 1.5, // wind likes to go one way: half of it does about a third of the work
  touch: 0.6, // but not for Trim, where a little goes a long way: two measures turn her at a third of full speed
};
/** What w measures are worth, still counted in twelfths. */
export const force = (w) => MEASURES * Math.pow(w / MEASURES, RULES.curve);
const CONE = 25 * RAD; // half of what the big one faces
export const FACE = { half: CONE, reach: 0.95 };
export const BREATH = 9; // seconds to choose

export class Battle {
  constructor(o = {}) {
    this.rng = makeRng(o.seed || 'table');
    this.hard = clamp(o.hard ?? 1, 0, 2);
    this.shift = SHIFTS[this.hard];
    this.phases = (o.phases || ORDER).map((p) => (typeof p === 'string' ? PHASES[p] : p)).filter(Boolean);
    this.lesson = !!o.lesson;
    this.index = 0;
    this.time = 0; // the whole battle, tries and all
    this.tries = 0; // failures so far
    this.ease = 0; // failures in this phase
    this.events = [];
    this.shots = [];
    this.contacts = [];
    this.serial = 0;
    this.over = null; // 'won' | 'failed'
    this.turn = { now: 0, want: 0, v: 0 };
    this.wind = [...START];
    this.touched = [0, 0, 0, 0];
    this.clock = 1;
    this.went = new Set(); // districts that have been dark at any time, by number
    this.batteries = BATTERIES.map((b, i) => ({
      ...b,
      i,
      type: 'battery',
      lamps: LAMPS,
      order: null,
      target: null,
      aim: b.dir,
      cool: 1,
      at: { x: 0, y: 0 },
      faced: false,
      look: 0,
    }));
    this.districts = DISTRICTS.map((d) => ({ ...d, type: 'district', lamps: LAMPS, tender: null, gone: false, at: { x: 0, y: 0 } }));
    this.yoke = { type: 'yoke', name: 'the Yoke', side: 0, ...YOKE, lamps: this.shift.yoke, max: this.shift.yoke, at: { x: 0, y: 0 } };
    this.shutters = { left: 0, right: 0, first: 0, auto: LEFT };
    this.mending = null; // what the gangs are working on
    this.work = 0;
    this.wanted = null; // what the player asked to have mended first
    this.focus = null; // the contact marked last: she turns to bring guns to bear on it
    this.choice = null;
    this.let = null; // the district that was let go
    this._pose();
  }
  emit(what, info) {
    this.events.push({ what, ...info });
  }
  /** Everything that has happened since you last asked. */
  take() {
    if (!this.events.length) return NONE;
    const e = this.events;
    this.events = [];
    return e;
  }

  // ---- phases ------------------------------------------------------------------------------------------
  start(i = 0) {
    this.index = i;
    this.ease = 0;
    this._save();
    this._open();
  }
  _save() {
    this.kept = { wind: [...this.wind], lamps: this.districts.map((d) => d.lamps), gone: this.districts.map((d) => d.gone), yoke: this.yoke.lamps };
  }
  _open() {
    const P = (this.phase = this.phases[this.index]);
    this.t = 0;
    this.over = null;
    this.done = false;
    this.waves = P.waves.map((w) => ({ ...w, sent: false }));
    this.queue = [];
    this.big = null;
    this.choice = null;
    this.counting = 0;
    this.contacts.length = 0;
    this.shots.length = 0;
    this.focus = null;
    this.left = P.waves.reduce((n, w) => n + w.ships.reduce((m, s) => m + SHIPS[s[1]].n, 0), 0);
    this.emit('phase', { index: this.index, of: this.phases.length, phase: P.name, title: P.title, again: this.ease });
  }
  /** The same phase from its beginning, with what it began with, and a little more slack every time. */
  retry() {
    this.ease++;
    this.wind = [...this.kept.wind];
    this.districts.forEach((d, i) => {
      d.lamps = this.kept.lamps[i];
      d.gone = this.kept.gone[i];
      d.tender = null;
    });
    // one dark district comes back for every failure
    for (let k = 0; k < this.ease; k++) {
      const d = this.districts.find((q) => !q.lamps && !q.gone);
      if (d) d.lamps = LAMPS;
    }
    for (const b of this.batteries) {
      b.lamps = LAMPS;
      b.order = b.target = null;
    }
    this.yoke.max = this.shift.yoke + this.ease;
    this.yoke.lamps = Math.min(this.yoke.max, Math.max(this.kept.yoke, this.shift.yoke - 1) + this.ease);
    this.turn.now = this.turn.want = 0;
    this.shutters.left = this.shutters.right = 0;
    this._open();
  }
  /** On to the next one, if there is one. */
  next() {
    if (this.index + 1 >= this.phases.length) return false;
    this.index++;
    this.ease = 0;
    for (const b of this.batteries) b.lamps = Math.max(b.lamps, 2);
    this.yoke.lamps = Math.min(this.yoke.max, this.yoke.lamps + 1);
    this._save();
    this._open();
    return true;
  }
  get lost() {
    return this.districts.filter((d) => !d.lamps).map((d) => d.name);
  }
  /** One to three. Three is everybody but the one you had to let go. */
  get stars() {
    const n = this.lost.length - (this.let ? 1 : 0);
    // nobody ever sat in the dark, but for the one that was let go, and the big one was stopped short of the Yoke
    if (!this.tries && !this.went.size && !this.struck) return 3;
    return n <= 2 && this.tries <= 1 ? 2 : 1;
  }

  // ---- what the player can do -----------------------------------------------------------------------------
  /** Set one use to n measures. Twelve is always twelve. Returns what actually moved. */
  give(use, n) {
    const k = typeof use === 'number' ? use : USES.indexOf(use);
    const w = this.wind;
    n = clamp(Math.round(n), 0, MEASURES);
    const was = w[k];
    this.touched[k] = ++this.clock;
    while (w[k] < n) {
      const from = this._other(k, 1);
      if (from < 0) break;
      w[from]--;
      w[k]++;
      if (!w[from] && w[k] <= n) this.emit('empty', { use: USES[from], to: USES[k] });
    }
    while (w[k] > n) {
      w[k]--;
      w[this._other(k, -1)]++;
    }
    return w[k] - was;
  }
  /** Who gives way: the one touched longest ago that has any. Who gets it back: the one touched last. */
  _other(k, dir) {
    let best = -1;
    for (let i = 0; i < 4; i++) {
      if (i === k || (dir > 0 && !this.wind[i])) continue;
      if (best < 0) best = i;
      else if (dir > 0) {
        const older = this.touched[i] - this.touched[best] || this.wind[best] - this.wind[i];
        if (older < 0) best = i;
      } else if (this.touched[i] > this.touched[best]) best = i;
    }
    return best;
  }
  /** Lay one more battery on a contact. Returns it, or null when none is left to add. */
  mark(c) {
    if (!c || c.state === 'gone') return null;
    this.focus = c;
    let best = null;
    let bs = 1e9;
    for (const b of this.batteries) {
      if (b.order === c || !b.lamps) continue;
      const off = this.off(b, c.x, c.y);
      const blind = this.closed(b.side) > 0.6 || b.faced;
      const s =
        Math.max(0, off.turn) * 3 + Math.max(0, off.far) * 4 + off.dist * 0.4 + (b.order ? 1.2 : 0) + (blind ? 2 : 0) + (b.target === c ? -0.6 : 0);
      if (s < bs) {
        bs = s;
        best = b;
      }
    }
    if (best) this.order(best, c);
    return best;
  }
  order(b, c) {
    if (c) this.focus = c;
    b.order = c || null;
    b.look = 0;
    this.emit(c ? 'aim' : 'free', { battery: b.n, word: b.word, kind: c?.kind, id: c?.id });
  }
  first(thing) {
    this.wanted = thing;
    this.mending = null;
  }
  shut(side) {
    this.shutters.first = this.shutters.first === side ? 0 : side;
  }
  keep(d) {
    if (this.choice && (d === this.choice.a || d === this.choice.b)) this.choice.kept = d;
  }

  // ---- where things are ------------------------------------------------------------------------------------
  /** Station space to chart. */
  out(x, y, o) {
    o.x = PIVOT[0] + x * this.cos - y * this.sin;
    o.y = PIVOT[1] + x * this.sin + y * this.cos;
    return o;
  }
  _pose() {
    this.cos = Math.cos(this.turn.now);
    this.sin = Math.sin(this.turn.now);
    for (const b of this.batteries) this.out(b.x, b.y, b.at);
    for (const d of this.districts) this.out(d.x + d.side * EDGE, d.y, d.at);
    this.out(this.yoke.x, this.yoke.y, this.yoke.at);
  }
  /** How far outside battery b's arc a point is: turn (radians) and far (metres), both negative inside. */
  off(b, x, y, turn = this.turn.now) {
    let ax = b.at.x;
    let ay = b.at.y;
    if (turn !== this.turn.now) {
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      ax = PIVOT[0] + b.x * c - b.y * s;
      ay = PIVOT[1] + b.x * s + b.y * c;
    }
    const dx = x - ax;
    const dy = y - ay;
    _off.dist = Math.hypot(dx, dy);
    _off.bearing = Math.atan2(-dx, dy);
    _off.turn = Math.abs(wrapAngle(_off.bearing - b.dir - turn)) - b.half;
    _off.far = _off.dist - b.reach;
    return _off;
  }
  bears(b, c, turn) {
    const o = this.off(b, c.x, c.y, turn);
    return o.turn <= 0 && o.far <= 0;
  }
  /** Is there nowhere along its lane that a battery can see, the way she points now? */
  unseen(c) {
    for (let s = 0; s < 0.97; s += 0.06) {
      const at = this.spot(c, s);
      if (this.batteries.some((q) => q.lamps && this.bears(q, at))) return false;
    }
    return true;
  }
  /** Shutters on that side, 0 open to 1 shut. The middle battery has none. */
  closed(side) {
    return side < 0 ? this.shutters.left : side > 0 ? this.shutters.right : 0;
  }
  /** Is this point in front of the big one's face? */
  facing(x, y) {
    const c = this.big;
    if (!c || c.state === 'gone' || c.opened > 6) return false;
    const dx = x - c.x;
    const dy = y - c.y;
    return Math.hypot(dx, dy) < FACE.reach && Math.abs(wrapAngle(Math.atan2(-dx, dy) - c.face)) < CONE;
  }
  /** A shot can get at it: not latched on, not shut up tight. */
  exposed(c) {
    return c.state === 'lane' ? c.kind !== 'big' : c.state === 'open';
  }

  // ---- time --------------------------------------------------------------------------------------------------
  step(dt) {
    if (this.over) return;
    if (this.choice) return this._breathe(dt);
    dt = Math.min(dt, 0.1);
    this.t += dt;
    this.time += dt;
    this._waves(dt);
    this._shut(dt);
    this._turn(dt);
    for (let i = this.contacts.length - 1; i >= 0; i--) {
      const c = this.contacts[i];
      this._move(c, dt);
      if (c.state === 'gone') this.contacts.splice(i, 1);
    }
    for (const b of this.batteries) this._fire(b, dt);
    this._land(dt);
    this._mend(dt);
    if (this.over) return;
    if (!this.done && !this.contacts.length && !this.queue.length && this.waves.every((w) => w.sent)) {
      this.done = true;
      this.emit('phase_won', { index: this.index, of: this.phases.length, lost: this.lost.length });
      if (this.index + 1 >= this.phases.length) {
        this.over = 'won';
        this.emit('won', { stars: this.stars, lost: this.lost, time: this.time });
      }
    }
  }
  _waves(dt) {
    const quiet = !this.contacts.length && !this.queue.length;
    for (const w of this.waves) {
      if (w.sent) continue;
      if (this.t < w.at && !(quiet && this.t > 3)) break;
      if (w.last && this.phase.stand && this.big && !this.let) break; // the last of them wait for it to feed
      w.sent = true;
      const kinds = w.ships.map((s) => s[1]);
      this.emit('wave', {
        count: kinds.reduce((n, k) => n + (k === 'big' ? 0 : SHIPS[k].n), 0),
        from: w.from,
        kinds,
        big: kinds.includes('big'),
        last: !!w.last,
        phase: this.phase.name,
      });
      for (const s of w.ships) this.queue.push({ in: s[0], s });
      break;
    }
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i];
      if ((q.in -= dt) > 0) continue;
      this.queue.splice(i, 1);
      this._spawn(...q.s.slice(1));
    }
  }
  _spawn(kind, bearing, target, bow = 0) {
    const S = SHIPS[kind];
    const kind_ = Math.pow(0.88, this.ease);
    const a = (bearing + this.rng.range(-3, 3)) * RAD;
    const c = {
      id: ++this.serial,
      kind,
      type: 'contact',
      n: S.n,
      max: S.n,
      each: S.hp * this.shift.hp * kind_,
      speed: S.speed * this.shift.speed * Math.pow(0.95, this.ease),
      x: 0,
      y: 0,
      ex: -Math.sin(a) * RIM,
      ey: Math.cos(a) * RIM,
      bow,
      s: 0,
      age: 0,
      state: 'lane',
      goal: null,
      face: Math.PI,
      sip: RULES.sip * this.shift.sip,
      cross: 0,
      hurt: 0,
      opened: 0,
    };
    c.hp = c.each * c.n;
    c.x = c.ex;
    c.y = c.ey;
    c.goal = this._goal(target);
    if (kind === 'big') this.big = c;
    this._measure(c);
    this.contacts.push(c);
    this.emit('contact', { id: c.id, kind, count: c.n, to: c.goal.name || c.goal.word || '', c });
  }
  _goal(target) {
    if (target === 'stand') return { type: 'stand', at: { x: 0, y: this.phase.stand.y } };
    if (target === 'let') return this._open_(this.let || this.districts[3]);
    const i = +target.slice(1);
    return target[0] === 'b' ? this.batteries[i - 1] : this._open_(this.districts[i]);
  }
  /** The district itself while it has a lamp lit. A dark one is a way through: whatever was making for it goes on to the Yoke. */
  _open_(d) {
    return d.lamps ? d : this.yoke;
  }
  /** Next lit street along the tine toward the Yoke, for a tender that has finished with one. */
  _along(d) {
    for (let k = d.k - 1; k >= 0; k--) {
      const q = this.districts[d.i - d.k + k];
      if (q.lamps && !q.tender) return q;
    }
    return this.yoke;
  }
  _measure(c) {
    const l = Math.hypot(c.goal.at.x - c.ex, c.goal.at.y - c.ey) || 1e-3;
    const q = c.bow / l;
    c.len = l * (1 + 2.6 * q * q);
  }
  /** Where a ship is when it is s (0 to 1) of the way along its lane. */
  spot(c, s, to = _spot) {
    const T = c.goal.at;
    const dx = T.x - c.ex;
    const dy = T.y - c.ey;
    const l = Math.hypot(dx, dy) || 1;
    const bx = c.ex + dx * 0.5 - (dy / l) * c.bow * 2;
    const by = c.ey + dy * 0.5 + (dx / l) * c.bow * 2;
    const a = 1 - s;
    to.x = a * a * c.ex + 2 * a * s * bx + s * s * T.x;
    to.y = a * a * c.ey + 2 * a * s * by + s * s * T.y;
    return to;
  }
  _place(c) {
    this.spot(c, c.s, c);
  }
  /** Set off for somewhere else from here. */
  _divert(c, goal, bow = 0) {
    c.ex = c.x;
    c.ey = c.y;
    c.s = 0;
    c.bow = bow;
    c.goal = goal;
    this._measure(c);
  }
  _move(c, dt) {
    c.age += dt;
    c.hurt = Math.max(0, c.hurt - dt);
    if (c.state === 'latched') return this._drink(c, dt);
    if (c.kind === 'big') this._big(c, dt);
    if (c.state !== 'lane') return;
    // what it was going for has gone dark on the way: it carries on to the next
    if (c.goal.type === 'district' && !c.goal.lamps) {
      const to = this._open_(c.goal);
      this.emit('through', { kind: c.kind, name: to.name, side: c.goal.side, yoke: to === this.yoke });
      this._divert(c, to, c.goal.side * -0.05);
    }
    c.s = Math.min(1, c.s + (c.speed * dt) / c.len);
    this._place(c);
    if (c.s >= 1) this._arrive(c);
  }
  _arrive(c) {
    const g = c.goal;
    if (g.type === 'round') {
      c.speed *= 1.4;
      return this._divert(c, this._open_(c.back), g.side * 0.1);
    }
    if (g === this.yoke) {
      const n = Math.ceil(c.n * (c.kind === 'big' ? 3 : c.kind === 'tender' ? 2 : 0.6));
      if (c.kind === 'big') this.struck = true;
      this._gone(c);
      return this._yoke(n);
    }
    if (c.kind === 'moths') {
      const n = Math.min(c.n, g.lamps);
      g.lamps -= n;
      this._gone(c);
      if (n) this.emit(g.lamps ? 'battery_hit' : 'battery_out', { battery: g.n, word: g.word, lamps: g.lamps, side: g.side });
    } else if (c.kind === 'bombers') {
      const open = LAMPS - Math.floor(this.closed(g.side) * LAMPS + 0.15);
      const n = Math.min(c.n, open, g.lamps);
      if (n) {
        this._gone(c);
        return this._dim(g, n, 'bombers');
      }
      this.emit('shrugged', { name: g.name, side: g.side, id: c.id, again: !c.back });
      if (c.back) return this._gone(c, true);
      // they still have what they came with: out to the rim, round, and in again
      c.back = g;
      this._divert(c, { type: 'round', side: g.side, at: this._round(c, g) }, g.side * 0.12);
    } else if (c.kind === 'tender') {
      if (g.tender) return this._divert(c, this._along(g));
      c.state = 'latched';
      g.tender = c;
      this._unlay(c);
      this.emit('latched', { name: g.name, side: g.side, id: c.id });
    }
  }
  /** Where bombers go about: near the rim, a little further along than they came in. */
  _round(c, g) {
    const a = Math.atan2(-g.at.x, g.at.y) + this.rng.range(-0.35, 0.35);
    return { x: -Math.sin(a) * RIM * 0.92, y: Math.cos(a) * RIM * 0.92 };
  }
  _drink(c, dt) {
    const g = c.goal;
    c.x = g.at.x;
    c.y = g.at.y;
    if ((c.sip -= dt) > 0) return;
    c.sip = RULES.sip * this.shift.sip;
    this._dim(g, 1, 'tender');
    if (g.lamps) return;
    g.tender = null;
    c.state = 'lane';
    this._divert(c, this._along(g), g.side * -0.08);
  }
  /** Put out lamps in a district. */
  _dim(d, n, by) {
    d.lamps = Math.max(0, d.lamps - n);
    if (d.lamps) return this.emit('district_hit', { name: d.name, side: d.side, lamps: d.lamps, by });
    this.went.add(d.i);
    this.emit('district_lost', { name: d.name, i: d.i, side: d.side, doors: d.doors, note: d.note, by, lost: this.lost.length });
  }
  _yoke(n) {
    this.yoke.lamps = Math.max(0, this.yoke.lamps - n);
    this.emit('yoke_hit', { lamps: this.yoke.lamps });
    if (this.yoke.lamps) return;
    this.over = 'failed';
    this.tries++;
    this.emit('failed', { tries: this.tries, ease: this.ease + 1, phase: this.phase.name });
  }
  /** Off the table. down: it was turned away, not spent. */
  _gone(c, down = false) {
    c.state = 'gone';
    c.down = down;
    this.left = Math.max(0, this.left - c.n);
    c.n = 0;
    this._unlay(c);
    this._count();
  }
  _unlay(c) {
    for (const b of this.batteries) {
      if (b.order === c) b.order = null;
      if (b.target === c) b.target = null;
    }
    if (this.focus === c) this.focus = null;
  }
  /** The last six are counted aloud. */
  _count() {
    const last = this.index + 1 >= this.phases.length && this.waves.every((w) => w.sent) && !this.queue.length;
    if (!last || this.left > 6 || this.left === this.counting || !this.left) return;
    this.counting = this.left;
    this.emit('last', { left: this.left });
  }

  // ---- guns ---------------------------------------------------------------------------------------------------
  /** Shots a second from this battery as things stand. */
  rate(b) {
    b.faced = this.facing(b.at.x, b.at.y);
    if (b.faced) return 0;
    return (force(this.wind[0]) / RULES.shot) * (b.lamps / LAMPS) * (1 - this.closed(b.side));
  }
  _fire(b, dt) {
    const r = (b.rate = this.rate(b));
    if ((b.look -= dt) <= 0 || (b.target && b.target.state === 'gone')) {
      b.look = 0.35;
      b.target = this._pick(b);
    }
    const c = b.target;
    const want = c ? this.off(b, c.x, c.y).bearing : b.dir + this.turn.now;
    b.aim += clamp(wrapAngle(want - b.aim), -2.6 * dt, 2.6 * dt);
    b.cool -= dt * r;
    if (b.cool > 0) return;
    if (!c || r < 0.02 || Math.abs(wrapAngle(want - b.aim)) > 0.12 || !this.bears(b, c)) {
      b.cool = 0;
      return;
    }
    b.cool += 1;
    this.shots.push({ b, c, t: RULES.fly });
    this.emit('shot', { b, c });
  }
  /** What this battery shoots at: its orders if they are in reach, else whatever will arrive first that nobody has. */
  _pick(b) {
    if (b.order && this.exposed(b.order) && this.bears(b, b.order)) return b.order;
    let best = null;
    let bs = 1e9;
    for (const c of this.contacts) {
      if (!this.exposed(c) || !this.bears(b, c)) continue;
      let s = c.kind === 'big' ? 30 : ((1 - c.s) * c.len) / c.speed;
      if (c === b.target) s -= 4;
      for (const q of this.batteries) if (q !== b && q.target === c && q.rate > 0.02) s += 14;
      if (s < bs) {
        bs = s;
        best = c;
      }
    }
    return best;
  }
  /** Batteries that are laid on it and can fire. Two or more count double. */
  guns(c) {
    let n = 0;
    for (const b of this.batteries) if (b.target === c && b.rate > 0.02) n++;
    return n;
  }
  _land(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      if ((s.t -= dt) > 0) continue;
      this.shots.splice(i, 1);
      const c = s.c;
      if (c.state === 'gone' || !this.exposed(c)) continue;
      const cross = this.guns(c) > 1;
      if (cross && !c.cross)
        this.emit('cross', { id: c.id, kind: c.kind, words: this.batteries.filter((b) => b.target === c && b.rate > 0.02).map((b) => b.word) });
      if (cross) c.cross++;
      c.hurt = 0.3;
      c.hp -= cross ? 2 : 1;
      const n = Math.max(0, Math.ceil(c.hp / c.each - 1e-6));
      this.emit('hit', { c, b: s.b, cross });
      if (n >= c.n) continue;
      this.left -= c.n - n;
      c.n = n;
      if (n) {
        this.emit('ship', { c, left: this.left });
        this._count();
        continue;
      }
      const big = c.kind === 'big';
      this._gone(c, true);
      this.emit(big ? 'big_down' : 'down', { id: c.id, kind: c.kind, left: this.left, cross });
    }
  }

  // ---- shutters, repair, trim -----------------------------------------------------------------------------------
  _shut(dt) {
    const S = this.shutters;
    let near = 1e9;
    let side = 0;
    for (const c of this.contacts) {
      if (c.kind !== 'bombers' || c.goal.side === undefined || !c.goal.side) continue;
      const eta = ((1 - c.s) * c.len) / c.speed;
      if (eta < near) {
        near = eta;
        side = c.goal.side;
      }
    }
    if (S.first) S.auto = S.first;
    else if (side && near < 16) S.auto = side;
    const w = this.wind[1];
    const a = clamp(w / 3);
    const b = clamp((w - 3) / 3);
    const L = S.auto === LEFT ? a : b;
    const R = S.auto === LEFT ? b : a;
    const go = (now, want) => now + clamp(want - now, -0.7 * dt, (0.16 + 0.05 * w) * dt);
    const was = [S.left, S.right];
    S.left = go(S.left, L);
    S.right = go(S.right, R);
    if (was[0] < 0.98 && S.left >= 0.98) this.emit('blind', { side: LEFT });
    if (was[1] < 0.98 && S.right >= 0.98) this.emit('blind', { side: RIGHT });
  }
  _mend(dt) {
    let m = this.mending;
    if (m && (m.type === 'yoke' || m.gone || (m.lamps >= LAMPS && !m.tender))) m = null;
    if (!m) {
      m = this.mending = this._worst();
      this.work = 0;
    }
    if (!m || !this.wind[2]) return;
    if (this.facing(m.at.x, m.at.y)) return;
    this.work += (dt * force(this.wind[2])) / (m.tender ? RULES.pry : RULES.mend);
    if (this.work < 1) return;
    this.work = 0;
    if (m.tender) {
      const c = m.tender;
      m.tender = null;
      this._gone(c, true);
      return this.emit('pried', { name: m.name, side: m.side, id: c.id, left: this.left });
    }
    const dark = !m.lamps;
    m.lamps++;
    if (m.type === 'battery') this.emit(m.lamps >= LAMPS ? 'battery_back' : 'lamp', { battery: m.n, word: m.word, thing: m, lamps: m.lamps });
    else this.emit(dark ? 'district_back' : 'lamp', { name: m.name, i: m.i, thing: m, lamps: m.lamps });
    if (m.lamps >= LAMPS) {
      if (this.wanted === m) this.wanted = null;
      this.mending = null;
    }
  }
  /** What needs a gang most: what you asked for, then anything with a tender on it, then guns, then streets nearly gone. */
  _worst() {
    const q = this.wanted;
    if (q && !q.gone && (q.lamps < LAMPS || q.tender)) return q;
    let best = null;
    let bs = 0;
    for (const d of this.districts) {
      const s = d.gone ? 0 : d.tender ? 9 + d.lamps : d.lamps < LAMPS ? (d.lamps ? 4 + d.lamps : 2) : 0;
      if (s > bs) [bs, best] = [s, d];
    }
    for (const b of this.batteries) {
      const s = b.lamps < LAMPS ? 5 + (LAMPS - b.lamps) : 0;
      if (s > bs) [bs, best] = [s, b];
    }
    return best;
  }
  _turn(dt) {
    const T = this.turn;
    if ((this._think = (this._think || 0) - dt) <= 0) {
      this._think = 0.5;
      T.want = this._heading();
    }
    const top = RULES.swing * MEASURES * Math.pow(this.wind[3] / MEASURES, RULES.touch);
    const v = clamp((T.want - T.now) * 1.6, -top, top);
    T.v += (v - T.v) * Math.min(1, dt * 2.2);
    T.now = clamp(T.now + T.v * dt, -TURN, TURN);
    this._pose();
  }
  /** Which way to turn: whatever brings most guns on to the ship you marked last, or gives every ship at least one. */
  _heading() {
    const T = this.turn;
    let best = T.now;
    let bs = -1e9;
    for (let i = -8; i <= 8; i++) {
      const a = (i / 8) * TURN;
      let s = -Math.abs(a - T.now) * 1.2 - Math.abs(a) * 0.15;
      for (const c of this.contacts) {
        if (c.state === 'latched' || c.state === 'gone') continue;
        let n = 0;
        for (const b of this.batteries) if (b.lamps && this.bears(b, c, a)) n++;
        s += c === this.focus ? Math.min(n, 3) * 2.4 : Math.min(n, 1) * 0.5;
      }
      if (s > bs) [bs, best] = [s, a];
    }
    return best;
  }

  // ---- the big one ----------------------------------------------------------------------------------------------
  _big(c, dt) {
    if (c.state === 'lane' && c.goal.type === 'stand') {
      // it looks from one side to the other as it comes, like somebody choosing
      c.face = Math.PI + Math.sin(c.age * 0.4) * 0.72;
      if (c.s >= 1 - 1e-6 || (c.speed * dt) / c.len + c.s >= 1) this._offer(c);
      return;
    }
    if (c.state !== 'open') return;
    c.opened += dt;
    const g = c.food;
    const want = Math.atan2(-(g.at.x - c.x), g.at.y - c.y);
    c.face += clamp(wrapAngle(want - c.face), -0.9 * dt, 0.9 * dt);
    if (c.opened < this.phase.stand.sec) return;
    if (c.goal !== this.yoke) {
      this.emit('big_moves', {});
      this._divert(c, this.yoke, 0);
    }
    c.s = Math.min(1, c.s + (c.speed * 3 * dt) / c.len);
    this._place(c);
    if (c.s >= 1) this._arrive(c);
  }
  /** It will have one of two. */
  _offer(c) {
    const pick = (side) => {
      const l = this.districts.filter((d) => d.side === side && d.lamps && !d.gone);
      return l[l.length - 1];
    };
    let a = pick(LEFT);
    let b = pick(RIGHT);
    const lit = this.districts.filter((d) => d.lamps && !d.gone);
    if (!a) a = lit.find((d) => d !== b);
    if (!b) b = lit.find((d) => d !== a);
    if (!a || !b) return this._feed(c, a || b);
    this.choice = { a, b, left: BREATH, kept: null, c };
    this.emit('choice', { names: [a.name, b.name], a: a.i, b: b.i, doors: [a.doors, b.doors], notes: [a.note, b.note] });
  }
  /** While it waits for an answer nothing else moves. */
  _breathe(dt) {
    const q = this.choice;
    q.left -= dt;
    this.time += dt;
    if (!q.kept && q.left > 0) return;
    const asked = !!q.kept;
    const keep = q.kept || (q.a.doors >= q.b.doors ? q.a : q.b);
    const go = keep === q.a ? q.b : q.a;
    this.choice = null;
    this.emit('kept', { name: keep.name, i: keep.i, asked });
    this._feed(q.c, go);
  }
  _feed(c, d) {
    c.state = 'open';
    c.opened = 0;
    c.food = d || this.yoke;
    c.hp = c.each * c.n;
    if (d) {
      this.let = d;
      if (d.tender) this._gone(d.tender, false);
      d.tender = null;
      d.lamps = 0;
      d.gone = true;
      this.emit('let_go', { name: d.name, i: d.i, side: d.side, doors: d.doors, note: d.note, lost: this.lost.length });
    }
    this.emit('open', {});
  }
}
const NONE = [];
const _off = { dist: 0, bearing: 0, turn: 0, far: 0 };
const _spot = { x: 0, y: 0 };

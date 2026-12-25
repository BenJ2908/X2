// What a place sounds like when nothing is happening. Every cell gets a mixture of long quiet loops (beds.js), chosen by the
// level, by the cell, or from the kind of room it is, and now and then something happens a long way off.
import { Bank } from './bank.js';
import { BEDS } from './beds.js';
import { quiet, hold } from './strips.js';
import { clamp, makeRng } from '../core/util.js';

/** Mixtures: { layer: level }. `far`: things that happen elsewhere, [name, loudness, rate], every `each` seconds or so. */
export const PLACES = {
  // by kind of room, when nobody has said anything else
  room: {
    hum: 0.8,
    vent: 0.8,
    far: [
      ['door', 0.35],
      ['locker', 0.4],
    ],
    each: 26,
  },
  hall: { hum: 1, vent: 0.6, works: 0.5, far: [['door_heavy', 0.3], ['valve', 0.4], ['metal_crash', 0.08]], each: 22 }, // prettier-ignore
  corridor: { hum: 0.9, vent: 1, pipes: 0.7, far: [['door', 0.4], ['step_metal', 0.6], ['valve', 0.4]], each: 20 }, // prettier-ignore
  hangar: {
    hum: 0.7,
    wind: 1,
    works: 0.9,
    far: [
      ['crane_run', 0.12],
      ['metal_crash', 0.12],
      ['clamp_release', 0.3],
      ['lever', 0.3],
    ],
    each: 15,
  },
  vast: { hum: 0.55, gap: 1, wind: 0.5, far: [['explosion_far', 0.1]], each: 60 },
  booth: { hum: 0.5, vent: 0.4 },
  cabin: { cabin: 1 },
  hull: { contact: 1, breath: 1 },
  echo: { blood: 1 },
  // by name
  concourse: {
    hum: 0.7,
    vent: 0.5,
    murmur: 1,
    far: [
      ['tram_bell', 0.2],
      ['coins', 0.3],
      ['cup', 0.6],
      ['flap', 0.4],
      ['tannoy_chime', 0.16],
    ],
    each: 13,
  },
  mess: {
    hum: 0.7,
    vent: 0.6,
    murmur: 0.4,
    far: [
      ['cup', 0.7],
      ['pour', 0.6],
      ['locker', 0.3],
      ['stove', 1, 1, 4],
      ['stove', 1, 0.9, 5],
    ],
    each: 10,
  },
  offices: {
    hum: 0.6,
    vent: 0.8,
    bridge: 0.3,
    far: [
      ['typewriter', 0.5],
      ['telephone', 0.18],
      ['paper', 0.5],
      ['stamp', 0.3],
      ['typewriter_return', 0.4],
    ],
    each: 9,
  },
  works: {
    hum: 1,
    works: 1,
    vent: 0.6,
    pipes: 0.4,
    far: [
      ['valve', 0.5],
      ['clamp_release', 0.35],
      ['metal_crash', 0.1],
      ['crank', 0.4],
    ],
    each: 12,
  },
  strings: { hum: 1, strings: 1, works: 0.6, far: [['string_pluck', 0.09, 0.5], ['crank', 0.3], ['door_heavy', 0.25]], each: 19 }, // prettier-ignore
  tram: {
    hum: 0.35,
    rails: 1,
    far: [
      ['strap', 1, 1, 2],
      ['strap', 0.8, 0.86, 3],
    ],
    each: 5,
  },
  bellows: { hum: 0.7, bellows: 1, pipes: 0.4 },
  choir: { hum: 0.5, choir: 1, gap: 0.4, far: [['organ_note', 0.12, 0.5], ['organ_note', 0.1, 0.75]], each: 24 }, // prettier-ignore
  bridge: { hum: 0.7, vent: 0.5, bridge: 1, far: [['paper', 0.4], ['switch', 0.4], ['telephone_up', 0.4]], each: 12 }, // prettier-ignore
  brig: { blood: 1 },
  title: { hum: 0.5, gap: 0.4, wires: 1, far: [['tram_far', 0.7, 0.9, 6]], each: 55 },
  silence: {},
};
/** These are inside the player's head or helmet: walls, dampers and hull do not touch them. */
const INNER = new Set(['blood', 'breath']);
const NONE = Object.freeze({});

export class Ambience {
  constructor(A) {
    this.A = A;
    this.bank = new Bank(BEDS);
    this.layers = new Map();
    this.forced = null;
    this.wait = 12;
    this.rng = makeRng('far away');
    this.slow = 1.2;
    this.mixture = NONE;
    this.tick = 0;
  }
  open(mix) {
    this.mix = mix;
    this.bank.hurry = true;
    this.bank.want('hum').catch(() => {});
  }
  /** what: name of a place, { layer: level, far, each }, or null to go back to what the rooms say. */
  override(what, sec = 2) {
    this.forced = what === null || what === undefined ? null : typeof what === 'string' ? PLACES[what] || NONE : what;
    this.slow = sec / 2.5;
  }
  /** What should this spot sound like? */
  _choose(L, cell) {
    if (this.forced) return this.forced;
    if (!L) return PLACES.title;
    const own = cell?.ambience;
    if (own) return typeof own === 'string' ? PLACES[own] || NONE : own;
    // a level's own mixture is for its ordinary rooms; the brig, the hull and a cockpit still sound like themselves
    const kind = cell?.reverb || 'room';
    const special = kind === 'echo' || kind === 'hull' || kind === 'cabin';
    const def = L.def?.ambience;
    if (def && !special) return typeof def === 'string' ? PLACES[def] || NONE : def;
    return PLACES[kind] || PLACES.room;
  }
  update(dt, L, cell, scene) {
    if (!this.mix) return;
    if (this.tick++ % 8 === 0) {
      const m = this._choose(L, cell);
      if (m !== this.mixture) this.mixture = m;
      this._levels(m, L, cell, scene);
    }
    for (const l of this.layers.values()) this._run(l, L);
    if (this.A.G?.state === 'play' || !L) this._elsewhere(dt);
  }
  _levels(m, L, cell, scene) {
    for (const k in m) if (BEDS[k] && !this.layers.has(k)) this.layers.set(k, { name: k, want: 0, now: -1, src: null, g: null, off: 0 });
    const red = L?.alert === 'red';
    const power = cell ? clamp(cell._p ?? 1, 0, 1) : 1;
    for (const l of this.layers.values()) {
      let v = +m[l.name] || 0;
      if (l.name === 'vent' || l.name === 'bridge') v *= power; // no lamps, no fans
      if (red && (l.name === 'murmur' || l.name === 'works')) v *= 0.12; // everybody has gone home
      if (scene === 'silence') v = 0;
      l.want = v;
    }
    if (scene === 'silence') this._layer('blood').want = 1.3;
  }
  _layer(k) {
    let l = this.layers.get(k);
    if (!l) this.layers.set(k, (l = { name: k, want: 0, now: -1, src: null, g: null, off: 0 }));
    return l;
  }
  _run(l, L) {
    const c = this.mix.ctx;
    const t = c.currentTime;
    if (l.want > 0 && !l.src) {
      const e = this.bank.entry(l.name);
      if (!e.takes.length) {
        if (!l.asked) ((l.asked = true), this.bank.want(l.name).catch(() => {}));
        return;
      }
      this._start(l, e.takes[0], L);
    }
    if (!l.src) return;
    if (Math.abs(l.want - l.now) > 0.01) {
      l.now = l.want;
      // the hum going is a thing you notice: it stops at the threshold, it does not wander off
      const sec = l.want < 0.02 && l.name === 'hum' && !this.forced ? 0.22 : INNER.has(l.name) ? 0.7 : this.slow;
      l.g.gain.setTargetAtTime(l.want, t, sec);
      l.off = l.want > 0 ? 0 : t + sec * 7;
    }
    if (l.off && t > l.off) this._halt(l, 0.02);
    else if (l.name === 'bellows') this._breathe(l, L);
  }
  _start(l, buf, L, sec = 0) {
    const c = this.mix.ctx;
    const s = c.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    const g = c.createGain();
    g.gain.value = 0;
    s.connect(g).connect(INNER.has(l.name) ? this.mix.inner : this.mix.bus.bed);
    const at = l.name === 'bellows' ? this._phase(L) : this.rng() * buf.duration;
    s.start(c.currentTime, at);
    if (sec) g.gain.setTargetAtTime(l.want, c.currentTime, sec);
    l.src = s;
    l.g = g;
    l.now = sec ? l.want : 0;
    l.from = c.currentTime - at;
  }
  _halt(l, sec) {
    const t = this.mix.ctx.currentTime;
    hold(l.g.gain, t);
    l.g.gain.linearRampToValueAtTime(0, t + sec);
    quiet(l.src, t + sec + 0.02);
    l.src = l.g = null;
    l.now = -1;
    l.off = 0;
  }
  /** Seconds into the Bellows' breath. A level with its own clock can say so in L.breath. */
  _phase(L) {
    return (((L?.breath ?? L?.time ?? 0) % 9) + 9) % 9;
  }
  /** Keep the sound in step with the thing itself, which stops when the game is paused. */
  _breathe(l, L) {
    if (this.tick % 30) return;
    const t = this.mix.ctx.currentTime;
    let off = ((t - l.from) % 9) - this._phase(L);
    if (off > 4.5) off -= 9;
    if (off < -4.5) off += 9;
    if (Math.abs(off) < 0.3 || this.A.G?.state !== 'play') return;
    const buf = l.src.buffer;
    this._halt(l, 0.5);
    this._start(l, buf, L, 0.16);
  }
  /** Something, somewhere. Behind a few walls, unless it says how many metres off it is. */
  _elsewhere(dt) {
    const m = this.mixture;
    if (!m.far || this.A.scene !== 'play' || (this.wait -= dt) > 0) return;
    this.wait = (m.each || 20) * (0.5 + this.rng());
    const [name, vol = 0.4, rate = 1, near = 0] = m.far[Math.floor(this.rng() * m.far.length)];
    const a = this.rng() * Math.PI * 2;
    const r = near ? near * (0.7 + this.rng() * 0.6) : 14 + this.rng() * 12;
    const p = this.A.ears.p;
    this.A.at(
      name,
      { x: p.x + Math.cos(a) * r, y: p.y + (this.rng() - 0.4) * (near ? 1 : 6), z: p.z + Math.sin(a) * r },
      { vol: vol * 1.15, rate: rate * (0.94 + this.rng() * 0.12), range: 60, ref: near ? 3 : 9, walls: 0, lid: near ? 0 : 850 },
    );
  }
}

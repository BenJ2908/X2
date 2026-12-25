// What happens when the station is played, stopped, or asked to listen: outside, in the room and in the ear, as one number goes 0 to 1.
import { clamp, damp, lerp, smooth } from '../../core/util.js';
import { makeRock } from '../../gfx/backdrop/rock.js';
import { Eyes } from './look.js';
import { Moon } from './outside.js';
import { Room } from './room.js';

const ramp = (t, a, b) => clamp((t - a) / (b - a));
const ease = (t, a, b) => smooth(ramp(t, a, b));
/** Up between a and b, down between c and d. */
const hump = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));

/** How long each was made to last. set(k) can be driven at any speed; the sounds expect this one. */
export const SECONDS = { proving: 40, strike: 42, mute: 17, turn: 36 };

const before = new WeakMap(); // backdrops a show has touched, and which districts were lit when it began
/** Put everything beyond the glass back as it was before the last show. What a show has not touched is left alone. */
export function outsideAsBefore(L) {
  const bd = L.backdrop;
  const lit = bd && before.get(bd);
  if (!lit) return;
  before.delete(bd);
  bd.strike(0);
  bd.listen?.(0);
  bd.setHammer?.(0);
  bd.tacetEnd?.(0);
  bd.rock?.crumble(0);
  bd.u?.uDistrict.value.splice(0, lit.length, ...lit);
  L.strikeDesk?.moon?.set({});
}

class Show {
  constructor(G, L, kind, o) {
    this.G = G;
    this.L = L;
    this.kind = kind;
    this.o = o;
    this.sec = SECONDS[kind];
    this.k = 0;
    this.cues = [];
    this.next = 0;
    this.loops = [];
    this.bd = L.backdrop?.strike ? L.backdrop : null;
    this.desk = L.strikeDesk || o.desk || null;
    this.room = new Room(G, L, this.desk);
    this.calm = !!G.settings.reduce;
    if (this.bd) {
      outsideAsBefore(L); // one at a time
      before.set(this.bd, this.bd.u.uDistrict.value.slice());
    }
    this[kind]();
    this.cues.sort((a, b) => a.t - b.t);
    if (o.eyes) this.eyes = o.eyes;
    else if (o.view ?? kind !== 'proving') this._eyes();
    // the level throws its things away when it starts again: this goes with them
    this.ticker = L.add({ update: (dt) => this._update(dt), dispose: () => this.dispose() });
    this.set(0);
  }
  at(t, fn) {
    this.cues.push({ t, fn });
  }
  say(t, name, vol, rate = 1, pan = 0) {
    this.at(t, () => this.o.sound !== false && this.G.audio?.play?.(name, { vol, rate, pan }));
  }
  /** A sound that goes on; level(t) gives { vol, rate }. */
  hum(t, name, level) {
    this.at(t, () => {
      if (this.o.sound === false) return;
      const l = level(t);
      const h = this.G.audio?.loop?.(`strike ${name}`, name, null, l);
      if (h) this.loops.push({ h, level });
    });
  }
  /** What the building itself sounds like from here on, and the score gets out of its way. */
  hush(t, what, sec) {
    this.at(t, () => {
      if (this.o.sound === false) return;
      this.G.audio?.ambience?.(what, sec);
      if (what === 'silence') this.G.music?.set?.('silence', { now: true });
      this.hushed = true;
    });
  }
  look(t, stand, sec) {
    this.at(t, () => this.eyes?.stand(stand, sec));
  }
  /** Take a hand away, or both. */
  let(t, side) {
    this.at(t, () => {
      const h = this.hands || this.o.hands;
      if (side !== 'left') h?.leave('right', 0.9);
      if (side !== 'right') h?.leave('left', 0.8);
    });
  }
  /** Take the picture over from wherever the hand on the lever left it. */
  _eyes() {
    const { G } = this;
    const last = this.desk?.last;
    if (!this.desk) return;
    if (last) {
      G.engine.camera.position.copy(last.p);
      G.engine.camera.quaternion.copy(last.q);
      G.engine.setFov(last.f);
    }
    this.eyes = this.own = new Eyes(G, this.desk);
    this.hands = last?.hands || null; // still holding on
    if (last) last.hands = null;
    if (last) this.own.now.f = last.f;
    G.hud.letterbox?.(true, false);
    this.wasActive = G.player.active;
    G.player.active = false;
    G.weapons?.holster?.(true);
    this.own.update(0);
  }
  _update(dt) {
    this.moon?.update(dt);
    if (this.own) {
      const I = this.G.input;
      if (Math.abs(I.look.x) + Math.abs(I.look.y) > 1e-5) this.own.turn(-I.look.x, -I.look.y);
      else if (this.own.still > 2.5) this.own.settle = true;
      this.own.update(dt);
    }
    this.hands?.update(dt);
  }
  set(k) {
    this.k = clamp(k);
    const t = this.k * this.sec;
    while (this.next < this.cues.length && this.cues[this.next].t <= t) this.cues[this.next++].fn();
    this.frame(t);
    for (const l of this.loops) l.h.set(l.level(t));
  }

  // ---- Watch Five: one sixteenth of full power ------------------------------------------------------------------------
  proving() {
    const { bd, G } = this;
    if (bd && !bd.rock) {
      this.rock = makeRock(G, { u: bd.u, at: [0, 0.6, -400] });
      bd.scene.add(this.rock.group);
    }
    const rock = bd?.rock || this.rock;
    this.say(3, 'proving_note', 1);
    this.say(1.4, 'hammer_swing', 0.55);
    // it climbs up through the floor until the glass sings
    this.hum(4, 'string_hum', (t) => ({ vol: 0.42 * hump(t, 4, 20, 28, 35), rate: 0.5 * Math.pow(2, 2.1 * ramp(t, 5, 25)) }));
    this.say(16.4, 'rock_break', 1);
    this.say(18.6, 'glass_answer', 0.6);
    this.say(22, 'glass_note', 0.2, 0.75, 0.5);
    this.say(24.6, 'glass_note', 0.3, 1, 0);
    this.let(4.4, 'left');
    this.look(5, 'tea', 2.6);
    this.look(12.2, 'window', 4.5);
    this.look(21, 'far', 9);
    this.look(35.2, 'window', 5);
    this.at(37.2, () => this.desk?.tea?.fall());
    this.frame = (t) => {
      const hit = 3;
      const n = t < hit ? 0.06 * ramp(t, 1.1, hit) : lerp(0.06, 1, Math.pow(ramp(t, hit, 32), 0.8));
      if (bd) {
        bd.strike(t > 35.4 ? 0 : n, 1 - 0.98 * ease(t, 30, 35));
        rock?.crumble(ramp(t, 16.5, 33.5));
      }
      const loud = hump(t, 3, 15, 29, 35.5);
      this.room.set({ dim: 0.55 * hump(t, 0, 5, 33, 39), hum: t > 36 ? 0 : loud, bend: 0.8 * hump(t, 15, 24, 28, 34), close: 0.45 * hump(t, 9, 22, 32, 38) });
    };
  }

  // ---- the ending in which somebody turns the key ------------------------------------------------------------------------
  strike() {
    const { bd } = this;
    if (bd) this.moon = this.desk?.moon || (this.mine = new Moon(this.G, this.L));
    this.say(1.9, 'strike_note', 1);
    this.say(0.3, 'hammer_swing', 1);
    this.hum(2.4, 'string_hum', (t) => ({ vol: 0.55 * hump(t, 2.4, 11, 20, 27), rate: 0.5 * Math.pow(2, 2.6 * ramp(t, 3, 19)) }));
    this.say(8.6, 'glass_answer', 1);
    this.say(21.2, 'moon_break', 1);
    // what is left when it has gone: the same hum as always
    this.hum(33, 'string_hum', (t) => ({ vol: 0.1 * ease(t, 33, 39), rate: 0.5 }));
    this.look(0.3, 'window', 3.4);
    this.look(6, 'moon', 8.5);
    this.look(33, 'whole', 9); // the desk, the window, and nothing in it
    this.let(12);
    this.frame = (t) => {
      const n = t < 1.9 ? 0.06 * ramp(t, 0.4, 1.9) : lerp(0.06, 1, Math.pow(ramp(t, 1.9, 17), 0.75));
      if (bd) {
        bd.strike(t > 29 ? 0 : n, 1 - 0.68 * ease(t, 9, 14.5) - 0.3 * ease(t, 20, 28.6)); // the dust thins, so that you can see
        // the light bends, and brings it a little nearer: near enough to see the streets, and not so near that the Gap cuts it off
        const lens = 1 + 0.12 * ease(t, 7, 16);
        bd.tacetEnd?.(t < 23.5 ? 0 : 0.3 + 0.7 * ramp(t, 23.5, 34));
        this.moon.set({
          lens,
          ext: bd.tacet.u.uExt.value,
          lit: ease(t, 6, 12),
          out: ramp(t, 14.5, 24),
          white: (this.calm ? 0.25 : 1) * hump(t, 23.6, 25.4, 26, 30),
        });
      }
      const loud = hump(t, 1.9, 9, 22, 28);
      this.room.set({ dim: 0.85 * hump(t, 0, 4, 32, 40), hum: loud, bend: hump(t, 6, 14, 22, 29), close: 0.8 * hump(t, 5, 14, 30, 41) });
    };
  }

  // ---- the ending in which it is stopped -------------------------------------------------------------------------------------
  mute() {
    const { bd } = this;
    this.say(0.4, 'fork_stop', 1);
    this.say(1, 'lamps_fail', 1.2);
    this.hush(0.4, 'silence', 0.6); // the station's own hum goes into fork_stop, and is stopped in it
    this.hush(14.6, { vent: 0.5, murmur: 0.3, wires: 0.4 }, 9); // everything comes back but that
    this.look(0.9, 'window', 2.6);
    this.look(8, 'whole', 7);
    this.let(1.3);
    this.at(0.05, () => {
      this.G.input.rumble?.(1, 0.6, 420);
      if (this.desk?.tea) this.desk.shake = 1;
    });
    this.at(13.2, () => this.desk?.tea?.fall());
    const lights = bd?.u.uDistrict.value;
    if (lights) this.lights = lights.slice();
    this.frame = (t) => {
      if (bd) {
        // both clappers fall, felt on brass, and stay there
        bd.strike(t < 3.4 ? 0.0601 + 0.05 * ramp(t, 0, 3.4) : 0, 0.55 * Math.exp(-t * 1.5));
        bd.setHammer(1 - 0.05 * Math.exp(-t * 3) * Math.cos(t * 17));
        // the lamps go, from here to the tips, and come back the other way
        const half = lights.length / 2;
        for (let i = 0; i < lights.length; i++) {
          const z = (i % half) / half;
          const dark = ease(t, 0.9 + z * 4.4, 1.25 + z * 4.4) * (1 - ease(t, 13 - z * 4.6, 13.9 - z * 4.6));
          lights[i] = this.lights[i] * (1 - 0.94 * dark);
        }
      }
      const thud = Math.exp(-t * 0.55);
      this.room.set({ dim: 0.9 * hump(t, 0.05, 0.9, 11.5, 15.5), hum: t < 12 ? thud : 0, bend: 0, close: 0.35 * hump(t, 0, 2, 10, 16) });
    };
  }

  // ---- the ending in which it listens ---------------------------------------------------------------------------------------
  turn() {
    const { bd } = this;
    if (bd) this.moon = this.desk?.moon || (this.mine = new Moon(this.G, this.L));
    this.say(0.3, 'tines_still', 0.9);
    this.hush(0.3, { gap: 0.4, wires: 0.3 }, 7);
    this.look(1.4, 'window', 4.5);
    this.let(1.6);
    this.look(11, 'moon', 9);
    this.look(26.5, 'whole', 9);
    this.say(20.4, 'glass_note', 0.07, 0.5, 0.15);
    this.frame = (t) => {
      if (bd) {
        bd.setHammer(-0.55 * ease(t, 0.6, 5)); // the clappers lean back out of the way
        bd.listen(ease(t, 0.8, 11) * (1 - 0.7 * ease(t, 16.5, 20.5) + 0.35 * ease(t, 27, 33))); // the dust makes way
        // a shutter somebody opens, and then it is simply there
        const w = ramp(t, 20, 21.6);
        this.moon.set({ lens: 1 + 0.12 * ease(t, 12, 20), win: w < 1 ? smooth(w) : 1 + 0.06 * Math.sin(t * 2.1) });
      }
      this.room.set({ dim: 0.5 * ease(t, 0.5, 9), hum: 0, bend: 0, close: 0.3 * ease(t, 8, 20) });
    };
  }

  dispose() {
    if (this.gone) return;
    this.gone = true;
    for (const l of this.loops) l.h.stop(0.6);
    this.L.remove(this.ticker);
    this.room.dispose();
    // what has been done stays done; only something broken off in the middle is put back
    if (this.k < 0.97) outsideAsBefore(this.L);
    if (this.k < 0.97 && this.hushed) this.G.audio?.ambience?.(null);
    if (this.rock) {
      this.bd.scene.remove(this.rock.group);
      this.rock.dispose?.();
    }
    this.mine?.dispose();
    this.hands?.dispose();
    if (this.own) {
      this.G.hud.letterbox?.(false);
      this.G.player.active = this.wasActive;
      this.G.weapons?.holster?.(false);
      this.G.snapCamera?.();
    }
  }
}

export const strikeShow = (G, L, kind, o = {}) => new Show(G, L, kind, o);

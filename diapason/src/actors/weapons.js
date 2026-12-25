// What the player carries, and what the hands do with it. The numbers are in weapons/data.js, how each gun goes off is in
// weapons/fire.js, and everything you can see is in viewmodel.js. This file decides who does what, and when.
import * as THREE from 'three';
import { approach, clamp, damp, lerp } from '../core/util.js';
import { ViewModel } from './viewmodel.js';
import { Pickups } from './pickups.js';
import { Assist } from './weapons/assist.js';
import { Clappers } from './weapons/clappers.js';
import { DEFS, ORDER, UPGRADES, bought, fitted } from './weapons/data.js';
import { FIRE } from './weapons/fire.js';
import { lunge, strike } from './weapons/melee.js';
import { Ring } from './weapons/ring.js';
import { Scope } from './weapons/scope.js';

export { UPGRADES };

const SLOTS = ['w1', 'w2', 'w3', 'w4', 'w5'];
const ALIAS = { clappers: 'clapper', grenade: 'clapper', bellcaster: 'bell', longreed: 'reed' };
const RELOADING = new Set(['reload', 'open', 'shell', 'close', 'vent']);
/** While the hands are at these the gun cannot be at your eye. */
const NO_AIM = new Set([...RELOADING, 'melee', 'swing0', 'swing1', 'ring', 'cook', 'toss', 'inspect']);
/** Seconds into each job after which the hands may go on to something else. A job that is not here has to finish. */
const FREE = { inspect: 0, melee: 0.4, swing0: 0.38, swing1: 0.38, ring: 0.5, toss: 0.3, pump: 0.32, bolt: 0.5, close: 0.1 };
/** ...and what each of them is dropped for at once. */
const DROPPED_FOR = {
  reload: ['melee', 'ring', 'cook', 'swap'],
  open: ['melee', 'ring', 'cook', 'swap'],
  shell: ['melee', 'ring', 'cook', 'swap'],
  close: ['melee', 'ring', 'cook', 'swap'],
  pump: ['melee', 'ring', 'cook', 'swap'],
  bolt: ['melee', 'ring', 'cook', 'swap'],
  vent: ['melee', 'ring', 'swap'],
};
/** One knock-out after another climbs a scale: semitones above the note. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
const NEVER = 99;

export class Weapons {
  constructor(G) {
    this.G = G;
    this.vm = new ViewModel(G);
    this.dir = new THREE.Vector3(0, 0, -1); // where a shot would go: the middle of the screen
    this.t = { down: false, hit: false }; // the trigger
    this.timers = [];
    this.view = { size: 1, shots: 0 }; // what the hands are told, see _tell()
    this.defs = {};
    this.fittedFor = -1;
    this.landed = 0; // everything of ours that has hit anybody
    this.shots = 0;
    this.streak = 0;
    this.streakT = 0;
    this.ringer = new Ring(this);
    this.clappers = new Clappers(this);
    this.scope = new Scope(this);
    this.assist = new Assist(G);
    this.pickups = new Pickups(G);
    this.restore(null);
    this._fresh();
    G.events.on('hit', () => this.landed++);
    G.events.on('down', (e) => this._felled(e));
    G.events.on('state', (e) => e.now === 'loading' && this._fresh());
  }

  // ---- questions other systems ask ---------------------------------------------------------------------
  /** Numbers for a gun, or for 'clapper', 'ring' or 'vest', with whatever has been bought for it. */
  def(name) {
    this._fit();
    return this.defs[name];
  }
  has(name) {
    name = ALIAS[name] || name;
    if (name === 'key') return true;
    if (name === 'ring') return this.hasRing;
    if (name === 'clapper') return this.hasClappers;
    return !!this.guns.has(name);
  }
  /** Is there anything to see? */
  get visible() {
    return !!this.vm.kind && this.vm.lift.x > 0.03;
  }
  /** Looking down the telescope, and how many degrees of the world it shows. */
  get scoped() {
    return this.scope.on;
  }
  get zoomFov() {
    return this.scope.on ? this.defs[this.cur].fov[this.scope.power] : this.G.engine.camera.fov;
  }
  get reloading() {
    return RELOADING.has(this.doing);
  }
  get ringReady() {
    return this.ringer.ready;
  }
  /** Can this be used without the whole deck hearing? */
  get quiet() {
    return this.cur === 'key';
  }

  // ---- having things ---------------------------------------------------------------------------------------
  /**
   * Hand something over: a gun (with `n` spare rounds), or for a gun already carried, `n` more rounds. Also 'clapper' and
   * 'ammo' (some for whatever is shortest). Returns how much was taken: 0 if there was no room.
   */
  give(name, n) {
    name = ALIAS[name] || name;
    if (name === 'key') return 1;
    if (name === 'ring') return (this.hasRing = true) && 1;
    if (name === 'clapper') return this._pouch(n ?? 1);
    if (name === 'ammo') return this.shortOf() ? this._load(this.shortOf(), n) : 0;
    if (!DEFS[name]) {
      console.warn(`Weapons: nothing called "${name}" to give`);
      return 0;
    }
    if (this.guns.has(name)) return this._load(name, n);
    const def = this.def(name);
    this.guns.add(name);
    if (def.mag) this.ammo[name] = { mag: def.mag, spare: Math.min(def.most, n ?? def.spare) };
    this._list();
    if (this.G.state !== 'loading') this.select(name, { show: true });
    else if (this.cur === 'key') this.cur = name;
    return 1;
  }
  /** Take a gun away again, or everything but the key: take('all'). */
  take(name) {
    if (name === 'all') {
      this.guns.clear();
      this.ammo = {};
      this.grenades = 0;
    } else {
      this.guns.delete(name);
      delete this.ammo[name];
    }
    this._list();
    if (!this.has(this.last)) this.last = null;
    if (!this.has(this.next || this.cur)) this.select(this.list[0]);
  }
  _pouch(n) {
    const was = this.grenades;
    this.hasClappers = true;
    this.grenades = Math.min(this.def('clapper').most, was + n);
    return this.grenades - was;
  }
  _load(name, n) {
    const a = this.ammo[name];
    if (!a) return 0;
    const def = this.def(name);
    const was = a.spare;
    a.spare = Math.min(def.most, was + (n ?? def.pick));
    return a.spare - was;
  }
  /** Which gun is hungriest? null if they are all full. */
  shortOf() {
    let best = null;
    let low = 1;
    for (const name of this.guns) {
      const a = this.ammo[name];
      const { most } = this.def(name);
      if (!a || a.spare >= most) continue;
      // the carbine looks after itself, so it is served last; what is in your hands, first
      const k = a.spare / most + (name === 'carbine' ? 0.3 : 0) - (name === this.cur ? 0.08 : 0);
      if (best && k >= low) continue;
      low = k;
      best = name;
    }
    return best;
  }
  _list() {
    const own = ORDER.filter((k) => this.guns.has(k));
    this.list = own.length ? own : ['key'];
    const { save, touring, side } = this.G;
    if (!touring && !side && save.data) save.data.weapons = ['key', ...own];
  }

  /** Everything carried, as plain data for the save file. */
  snapshot() {
    const ammo = {};
    for (const k of this.guns) if (this.ammo[k]) ammo[k] = { ...this.ammo[k] };
    const { grenades, hasClappers, hasRing } = this;
    return { cur: this.next || this.cur, last: this.last, list: [...this.guns], ammo, grenades, pouch: hasClappers, ring: hasRing };
  }
  /** What a shift hands out (`issue` in levels/index.js). fresh: it begins now, so everything on the list is loaded and the ordinary gun is in the hand. */
  draw(list, fresh) {
    for (const n of list) {
      if (!this.has(n)) this.give(n);
      const { mag, spare } = this.defs[n] || {};
      const a = this.ammo[n];
      if (fresh && mag && a) Object.assign(a, { mag, spare: Math.max(a.spare, spare) });
    }
    if (fresh && list.includes('carbine')) [this.cur, this.next, this.last] = ['carbine', null, null];
  }
  /** Put it all back. Whoever has just been knocked down gets a full gun and something to put in it. */
  restore(k) {
    k = k || {};
    this._fit();
    this.guns = new Set((Array.isArray(k.list) ? k.list : DEFS[k.cur] ? [k.cur] : []).filter((n) => ORDER.includes(n)));
    this.ammo = {};
    for (const n of this.guns) {
      const { mag, spare } = this.defs[n];
      if (!mag) continue;
      const a = k.ammo?.[n] || { mag, spare };
      const all = Math.max((+a.mag || 0) + (+a.spare || 0), n === 'carbine' ? mag * 2 : mag);
      this.ammo[n] = { mag: Math.min(mag, all), spare: Math.max(0, all - mag) };
    }
    this.grenades = +k.grenades || 0;
    this.hasClappers = !!k.pouch || this.grenades > 0;
    this.hasRing = k.ring !== false;
    this._list();
    this.next = null;
    this.cur = this.guns.has(k.cur) || k.cur === 'key' ? k.cur : this.list[0];
    this.last = this.has(k.last) ? k.last : null;
  }

  // ---- places --------------------------------------------------------------------------------------------------
  enter(L) {
    this.vm.buildAll();
    this.vm.take(this.cur, this._tell());
    this.clappers.enter(L);
    this.pickups.enter(L);
  }
  /** Start again with steady hands. */
  _fresh() {
    const P = this.G.player;
    FIRE[this.cur]?.rest(this);
    this.up = false;
    this.stowed = false;
    this.canRing = true;
    this.doing = this.want = null;
    this.wantT = this.cool = this.heat = this.chord = this.charge = 0;
    this.bloom = this.loose = this.spread = 0;
    this.sinceShot = NEVER;
    this.beat = this.side = 0;
    this.hollow = this.shell = false;
    this.timers.length = 0;
    if (this.next) this.cur = this.next;
    this.next = null;
    this.vm.stop(true);
    this.vm.settle();
    this.vm.lift.set(0);
    for (const q of [this.ringer, this.clappers, this.scope, this.assist]) q.reset();
    P.aiming = 0;
    P.lookK = 1;
  }
  /** Put your hands down (scenes, consoles, being knocked out), or bring them up again. */
  holster(on = true) {
    if (this.up === !on) return;
    this.up = !on;
    if (on) this._letGo();
  }
  /** Keep them down whatever scenes and consoles say, until stow(false) or the next start: for places with no fighting. */
  stow(on = true) {
    this.stowed = on;
    if (on) this._letGo();
  }

  // ---- what the hands are doing ------------------------------------------------------------------------------------
  /** Have the hands do something by name; see view/clips. onCue(name, value) hears its cues. */
  act(name, onCue = null, o = {}) {
    this.hollow = this.shell = false;
    const rate = o.rate || 1;
    const clip = this.vm.play(name, {
      rate,
      onCue: (cue, v) => {
        this._cue(cue, v, rate);
        onCue?.(cue, v);
      },
      onEnd: () => (this.doing = null),
    });
    this.doing = clip ? name : null;
    return !!clip;
  }
  _cue(cue, v, rate) {
    const { G, vm } = this;
    if (cue === 'snd') G.audio?.play?.(v, { rate: lerp(1, rate, 0.4) });
    else if (cue === 'kick') vm.kick(...v);
    else if (cue === 'cam') G.player.kick(v[0], v[1]);
    else if (cue === 'fill') this._fill(v);
    else if (cue === 'hollow') this.hollow = true;
    else if (cue === 'shell') this.shell = v;
    else if (cue === 'next' && v === 'shell') this._shell();
    else if (cue === 'vent') this._hiss();
  }
  /** Stop whatever the hands are in the middle of. */
  _letGo() {
    FIRE[this.cur]?.rest(this);
    this.clappers.drop();
    this.vm.stop();
    this.doing = this.want = null;
    this.hollow = this.shell = false;
  }
  _can(what) {
    const d = this.doing;
    return !d || this.vm.clipT >= (FREE[d] ?? NEVER) || !!DROPPED_FOR[d]?.includes(what);
  }
  /** Do something in a while, in game time. */
  after(sec, fn) {
    this.timers.push({ t: sec, fn });
  }
  /** Work the action once the kick has gone out of a shot, unless the gun is being put away or is busy with something else. */
  work(gun, clip, sec, o) {
    this.after(sec, () => this.cur === gun && !this.next && !this.doing && this.act(clip, null, o));
  }

  // ---- changing guns ------------------------------------------------------------------------------------------------
  /** Bring up another gun. o.show: turn it over first, as you would with something new. */
  select(name, o = {}) {
    if (!this.has(name) || !DEFS[name]) return false;
    if (name === (this.next || this.cur)) return true;
    this.next = name === this.cur ? null : name;
    this.greet = !!o.show;
    return true;
  }
  /** Down with one, up with the other. */
  _swap() {
    const { vm } = this;
    if (!this.next) {
      if (vm.kind !== this.cur) vm.take(this.cur, this._tell());
      return;
    }
    if (!this._can('swap')) return;
    if (!this.lowering) {
      this.lowering = true;
      this._letGo();
      if (this.up) this.G.audio?.play?.('swap');
    }
    if (vm.lift.x > 0.12) return;
    this.lowering = false;
    if (this.cur !== 'key' || this.guns.size < 1) this.last = this.cur;
    this.cur = this.next;
    this.next = null;
    this.bloom = this.chord = this.charge = 0;
    this.cool = 0.1;
    vm.take(this.cur, this._tell());
    if (this.greet) this.after(0.32, () => !this.doing && this.up && this.act('inspect'));
    this.greet = false;
  }
  _cycle(step, wheel) {
    if (this.scoped && wheel) return this.scope.step();
    const { list } = this;
    // Q goes back to the one before; the wheel and the buttons on a pad go round
    if (step < 0 && !wheel && this.G.input.device !== 'pad' && this.last) return this.select(this.last);
    const at = list.indexOf(this.next || this.cur);
    this.select(list[(at + step + list.length) % list.length]);
  }
  _slot(i) {
    const name = this.list[i];
    // the same number again puts it away and leaves you with the key
    if (name) this.select(name === (this.next || this.cur) ? 'key' : name);
  }

  // ---- each frame ------------------------------------------------------------------------------------------------------
  update(dt) {
    const { G } = this;
    const P = G.player;
    this._fit();
    this._clock(dt);
    const able = this.up && !this.stowed && P.active && !P.dead && !P.frozen;
    this._point(P);
    if (able && !G.talk?.choice) this._buttons(G.input);
    if (!this.vm.clip) this.doing = null; // hands that have been given something else are not busy any more
    this._swap();
    this._obey(dt, able);
    this._aim(dt, able, P);
    this._trigger(dt, able);
    this._settle(dt, P);
    this.clappers.update(dt);
    this.ringer.update(dt);
    this.scope.update(dt, able ? this.defs[this.cur] : null);
    this.assist.update(dt, able && this.cur !== 'key', this.dir);
    P.lookK = this.scope.lookK * this.assist.slow;
    this._mend(dt, P);
    this.vm.update(dt, this._tell());
    this.pickups.update(dt);
  }
  _clock(dt) {
    this.cool -= dt;
    this.sinceShot += dt;
    this.streakT -= dt;
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const w = this.timers[i];
      if ((w.t -= dt) > 0) continue;
      this.timers.splice(i, 1);
      w.fn();
    }
  }
  /** The middle of the screen, recoil and all. */
  _point(P) {
    const y = P.yaw + P.punch.y.x;
    const p = clamp(P.pitch + P.punch.x.x, -1.55, 1.55);
    this.dir.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
    if (this.assist.wanted) this.assist.bend(this.dir);
  }
  _buttons(I) {
    if (I.hit('reload')) this._ask('reload');
    if (I.hit('melee')) this._ask('melee');
    if (I.hit('ring')) this._ask('ring');
    if (I.hit('grenade')) this._ask('cook');
    const step = (I.hit('next') ? 1 : 0) - (I.hit('prev') ? 1 : 0);
    if (step) this._cycle(step, I.scroll);
    for (let i = 0; i < SLOTS.length; i++) if (I.hit(SLOTS[i])) this._slot(i);
  }
  /** Remember a button for a moment, in case the hands are nearly free. */
  _ask(what) {
    this.want = what;
    this.wantT = 0.35;
  }
  _obey(dt, able) {
    if (!this.want) return;
    this.wantT -= dt;
    if (!able || this.wantT < 0) return (this.want = null);
    if (this.next || this.vm.lift.x < 0.55 || !this._can(this.want)) return;
    const what = this.want;
    this.want = null;
    if (what === 'reload') this._reload();
    else if (what === 'melee') this._strike();
    else if (what === 'ring') this._ring();
    else this._cook();
  }
  _aim(dt, able, P) {
    const def = this.defs[this.cur];
    const free = able && !this.next && this.vm.lift.x > 0.6 && !NO_AIM.has(this.doing);
    const want = free && this.cur !== 'key' && this.G.input.down('aim') ? 1 : 0;
    if (want && !this.sighting) this.G.audio?.play?.('ads', { vol: 0.7 });
    this.sighting = !!want;
    P.aiming = approach(P.aiming, want, dt / (def.aimIn * (want ? 1 : 0.8)));
  }
  _trigger(dt, able) {
    const I = this.G.input;
    const { t, vm } = this;
    t.down = able && !this.G.talk?.choice && I.down('fire');
    t.hit = t.down && I.hit('fire');
    if (this.cur === 'key') {
      if (t.down && !this.next && vm.lift.x > 0.7 && this._can('melee')) this._strike();
      return;
    }
    if (t.down && this.doing && this._breakOff(t.hit)) this._letGo();
    const gun = FIRE[this.cur];
    // the barrel has to be up, and pointing the way you are looking
    if (able && !this.next && !this.doing && vm.lift.x > 0.78 && vm.run < 0.4) {
      gun.update(this, dt, t);
      this._topUp();
    } else gun.rest(this);
  }
  /** Is what the hands are doing worth dropping for a shot? */
  _breakOff(fresh) {
    const { doing } = this;
    if (this.vm.clipT >= (FREE[doing] ?? NEVER)) return true;
    return fresh && RELOADING.has(doing) && doing !== 'vent' && !this.hollow && this.ammo[this.cur]?.mag > 0;
  }

  // ---- rounds --------------------------------------------------------------------------------------------------------------
  /** Take one round out of the gun. If there is none: a click, and see to it. */
  spend() {
    if (!this.ready()) return false;
    this.ammo[this.cur].mag--;
    return true;
  }
  ready() {
    const a = this.ammo[this.cur];
    if (!a) return false; // the gun was taken away in the middle of a shot
    if (a.mag > 0) return true;
    this.cool = 0.32;
    if (a.spare > 0) this._reload();
    else this._dry();
    return false;
  }
  _dry() {
    this.G.audio?.play?.('dry');
    this.vm.kick(0.15, -0.35, 0, 0.3);
    // nobody should die looking for the button that changes guns
    const other = this.list.find((k) => k !== this.cur && (!this.ammo[k] || this.ammo[k].mag > 0));
    if (other) this.after(0.3, () => !this.next && !this.doing && this.ammo[this.cur]?.mag === 0 && this.select(other));
  }
  /** Reload without being asked once the last one has gone. */
  _topUp() {
    const a = this.ammo[this.cur];
    if (!a || a.mag > 0 || this.doing || this.cool > 0) return;
    if (a.spare >= (this.cur === 'carbine' ? 10 : 1)) this._reload();
  }
  _reload() {
    const { cur } = this;
    if (cur === 'key') return;
    if (cur === 'chorus') return this.heat > 0.1 && this.vent();
    const a = this.ammo[cur];
    const def = this.defs[cur];
    if (a.mag >= def.mag || a.spare < 1) return;
    FIRE[cur].rest(this);
    this.act(cur === 'shutter' ? 'open' : 'reload', null, { rate: def.reload });
  }
  /** Another shell, or enough? */
  _shell() {
    const a = this.ammo.shutter;
    const def = this.defs.shutter;
    this.act(a.mag < def.mag && a.spare > 0 ? 'shell' : 'close', null, { rate: def.reload });
  }
  _fill(n = NEVER) {
    const a = this.ammo[this.cur];
    if (!a) return;
    const k = Math.min(n, this.defs[this.cur].mag - a.mag, a.spare);
    a.mag += k;
    a.spare -= k;
    this.hollow = false;
  }
  /** The chorus has had enough: open the flaps and pump the heat out of it. */
  vent() {
    FIRE.chorus.rest(this);
    this.chord = 0;
    if (this.act('vent')) this.ventFrom = this.heat;
  }
  _hiss() {
    const { G, vm } = this;
    G.audio?.play?.('vent');
    const at = vm.toWorld(new THREE.Vector3(0, 0.1, -0.3));
    G.fx?.steam?.(at, { x: this.dir.x * 0.4, y: 1, z: this.dir.z * 0.4 }, { rate: 22, size: 0.5, sec: 1.3 });
  }

  // ---- the pitch key ------------------------------------------------------------------------------------------------------------
  _strike() {
    const { G } = this;
    const def = this.defs.key;
    const land = (cue) => cue === 'hit' && strike(G, def);
    FIRE[this.cur]?.rest(this);
    lunge(G);
    if (this.cur !== 'key') return this.act('melee', land);
    this.side = 1 - this.side;
    this.act(`swing${this.side}`, land);
  }
  _ring() {
    if (!this.hasRing) return;
    if (this.ringer.wait > 0) return this.ringer.refuse();
    FIRE[this.cur]?.rest(this);
    this.act('ring', (cue) => {
      if (cue === 'ring' && this.ringer.strike()) this.vm.rigs.key.live.ringing = 1;
    });
  }
  _cook() {
    if (this.grenades <= 0) return this.hasClappers && this.G.audio?.play?.('dry', { vol: 0.5 });
    FIRE[this.cur]?.rest(this);
    this.clappers.start();
  }

  // ---- things that settle -----------------------------------------------------------------------------------------------------------
  _settle(dt, P) {
    const def = this.defs[this.cur];
    const s = def.spread;
    const a = P.aiming;
    const pace = clamp((P.speed || 0) / 5);
    const base = def.cone ? lerp(def.cone[0], def.cone[1], a) : lerp(s.hip, s.aim, a) * (P.crouched ? 0.72 : 1);
    const want = base + s.move * pace * (1 - a * 0.85) + (P.grounded || this.cur === 'key' ? 0 : 0.03 * (1 - a * 0.6));
    this.loose = damp(this.loose, want, 12, dt);
    this.bloom *= Math.exp(-s.back * dt);
    this.spread = this.loose + this.bloom * (1 - a * 0.5);
    if (this.doing === 'vent') this.heat = Math.min(this.heat, this.ventFrom * (1 - this.vm.clipT / 1.9));
    else if (this.sinceShot > 0.5) this.heat -= dt * this.defs.chorus.cool;
    this.heat = clamp(this.heat);
    if (this.sinceShot > 0.05) this.chord = Math.max(0, this.chord - dt * 1.8);
    this._trickle(dt);
  }
  /** The carbine's cylinders draw breath by themselves, slowly, so there is always one more. */
  _trickle(dt) {
    const a = this.ammo.carbine;
    const { mag } = this.defs.carbine;
    if (!a || a.spare >= mag || (this.cur === 'carbine' && this.sinceShot < 1.2)) return;
    this.breath = (this.breath || 0) + dt * mag * 0.22;
    const n = Math.floor(this.breath);
    this.breath -= n;
    a.spare = Math.min(mag, a.spare + n);
  }
  /** Fit whatever Pell has sold you. Cheap when nothing has changed. */
  _fit() {
    const { up } = this.G.save.data;
    const n = bought(up);
    if (n === this.fittedFor) return;
    this.fittedFor = n;
    for (const id of [...ORDER, 'key', 'clapper', 'ring', 'vest']) this.defs[id] = fitted(id, up?.[id]);
    const P = this.G.player;
    const { shield, hp } = this.defs.vest;
    P.shield = Math.min(shield, P.shield + Math.max(0, shield - P.maxShield));
    P.hp = Math.min(hp, P.hp + Math.max(0, hp - P.maxHp));
    P.maxShield = shield;
    P.maxHp = hp;
  }
  /** A better vest starts to mend sooner than the plain one player.js knows about. */
  _mend(dt, P) {
    const { mend } = this.defs.vest;
    if (P.active && !P.dead && P._lastHurt > mend && P._lastHurt <= 4.5) P.shield = Math.min(P.maxShield, P.shield + dt * 16);
  }

  // ---- what comes back --------------------------------------------------------------------------------------------------------------------
  /** Somebody has gone down and it was our doing: a held breath, a nudge, and a note that climbs with every one. */
  _felled({ actor, hit }) {
    const { G } = this;
    if (hit?.by !== G.player || actor.team === 'crew') return;
    this.streak = this.streakT > 0 ? Math.min(this.streak + 1, SCALE.length - 1) : 0;
    this.streakT = 3.5;
    G.freeze?.(0.045);
    G.player.kick(0.22, (Math.random() - 0.5) * 0.2);
    G.audio?.play?.('knockout', { rate: 2 ** (SCALE[this.streak] / 12) });
  }
  /** Something of ours has gone off out there: feel it, and let anyone who can hear it hear it. */
  boom(pos, r) {
    const { G } = this;
    const k = clamp(1 - pos.distanceTo(G.player.eye) / (r * 5));
    if (k > 0) G.player.kick(0.6 * k, (Math.random() - 0.5) * 0.5 * k);
    G.level?.mind?.noise?.(pos, 34, G.player, 'shot');
  }

  /** What the hands need to know. One object, filled in afresh. */
  _tell() {
    const { view: s, scope, vm } = this;
    const def = this.defs[this.cur];
    const a = this.ammo[this.cur];
    const { player: P } = this.G;
    s.aim = P.aiming;
    s.up = this.up && !this.stowed && !this.lowering;
    s.scoped = scope.on;
    s.mag = a?.mag ?? 0;
    s.size = def.mag || 1;
    s.heat = this.heat;
    s.charge = this.charge;
    s.chord = this.chord;
    s.ring = this.ringer.ready;
    s.vent = this.doing === 'vent' ? clamp(vm.clipT / 2.1, 0.001, 1) : 0;
    s.trigger = this.t.down && !this.doing && !this.next;
    s.shots = this.shots;
    s.hollow = this.hollow;
    s.next = a ? Math.min(def.mag, a.mag + a.spare) : 0;
    s.shell = this.shell;
    s.swayX = scope.x;
    s.swayY = scope.y;
    s.breath = scope.breath;
    s.steady = scope.steady;
    s.busy = this.t.down || this.sinceShot < 0.35 || !!this.doing;
    return s;
  }
}

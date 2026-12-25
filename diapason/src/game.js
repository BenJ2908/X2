// The game itself: owns every system, runs the clock, moves between places.
import * as THREE from 'three';
import { Engine } from './core/engine.js';
import { Input } from './core/input.js';
import { Save } from './core/save.js';
import { Emitter, clamp, nextFrame } from './core/util.js';
import { makeStudioEnv } from './gfx/env.js';
import { FX } from './gfx/fx.js';
import { aheadLight, lightName } from './gfx/light.js';
import { Level } from './world/level.js';
import { hangDoors } from './world/doors.js';
import { Script } from './world/script.js';
import { Player } from './actors/player.js';
import { Combat } from './actors/combat.js';
import { Weapons } from './actors/weapons.js';
import { spawnEnemy, warmEnemies } from './actors/enemies.js';
import { spawnNPC, warmNPCs } from './actors/npc.js';
import { warmPeople } from './actors/body.js';
import { Audio } from './audio/audio.js';
import { Music } from './audio/music.js';
import { Hud } from './ui/hud.js';
import { Menus } from './ui/menus.js';
import { fetchFaces, warmPortraits } from './ui/portraits.js';
import { Talk } from './story/talk.js';
import { Brink, fell } from './core/brink.js';
import { restLooks } from './actors/looks.js';
import { Cine } from './story/cine.js';
import { LEVELS, MODES, WATCHES } from './levels/index.js';

export class Game {
  constructor(canvas, ui) {
    this.events = new Emitter();
    this.state = 'boot'; // boot | title | loading | play | pause | dead | slip
    this.save = new Save();
    this.settings = this.save.settings;
    fell(this.save);
    this.held = this._held();
    this.engine = new Engine(canvas, this.settings.quality, this.held);
    this.brink = new Brink(this);
    this.engine.onStrain = () => this._strained();
    this.events.on('state', (e) => this._eased(e.now));
    this.engine.mats.fallbackEnv = makeStudioEnv(this.engine.renderer, this.engine.tier.env);
    this.input = new Input(this, canvas);
    this.time = 0; // seconds of play, stops when paused
    this.real = 0; // seconds since boot
    this.speed = 1; // slow motion
    this.stop = 0; // freeze frames left, in seconds
    this.levels = LEVELS;
    this.level = null;
    this.mode = null; // turret, flight, command or a minigame
    this.cineCam = null;
    this.audio = new Audio(this);
    this.music = new Music(this);
    this.fx = new FX(this);
    this.player = new Player(this);
    this.combat = new Combat(this);
    this.weapons = new Weapons(this);
    this.hud = new Hud(this, ui);
    this.menus = new Menus(this, ui);
    this.talk = new Talk(this);
    this.cine = new Cine(this);
    this._job = 0;
    this.warmers = []; // fn(G, L) -> [Object3D]: samples of things that will appear later, so their shaders are ready
    this.warmers.push(warmEnemies);
    this.warmers.push(warmNPCs);
    this.warmers.push(warmPeople, warmPortraits);
    this.applySettings();
    this.events.on('died', (hit) => this._died(hit));
    addEventListener('resize', () => this.engine.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'play') this.pause();
    });
    // neither a pad nor listening counts as being there: without this a phone goes dark in the middle of a conversation
    this.events.on('state', async ({ now }) => {
      const was = this._lit;
      this._lit = now === 'play' ? navigator.wakeLock?.request('screen').catch(() => null) : null;
      (await was)?.release().catch(() => {});
    });
    // gone to the chat beside the game or to another window: the keys go there too. A finger needs no keyboard and plays on
    addEventListener('blur', () => {
      if (this.state === 'play' && !this.manual && this.input.device !== 'touch') this.pause();
    });
  }

  // ---- settings and state -----------------------------------------------------------------
  /** Even the softest picture has been coming too late. If the finish was left to us, start plainer next time, and say so. */
  _strained() {
    const next = { high: 'medium', medium: 'low' }[this.engine.tier.name];
    if (!next || this.settings.quality !== 'auto') return;
    this.settings.able = next;
    if (this.settings.climb === 'earned') this.settings.climb = '';
    this.save.write();
    this.hud.toast('This machine would like a plainer picture. It gets one the next time this page opens.', { icon: 'full', sec: 7 });
  }
  /** With 'auto': what this machine has turned out to need. One that has earned it may try the grander finish again, once. */
  _held() {
    const s = this.settings;
    if (s.quality !== 'auto' || !['medium', 'low'].includes(s.able)) return '';
    if (s.climb !== 'earned') return s.able;
    s.able = '';
    s.climb = 'spent';
    this.save.write();
    return '';
  }
  /** Held to a plainer finish, and yet a whole shift went by at full sharpness with every picture on time? Then it has earned it. */
  _eased(now) {
    const { pace } = this.engine;
    if (now === 'loading') pace.note();
    if (now !== 'slip' || !this.held || this.settings.climb || !pace.easy) return;
    this.settings.climb = 'earned';
    this.save.write();
  }
  applySettings() {
    const s = this.settings;
    if (s.quality !== 'auto') s.able = s.climb = ''; // chosen by hand; back on Auto we guess afresh
    this.engine.post.u.gam.value = 2 ** ((0.5 - s.bright) * 1.4);
    this.input.sens = s.sens;
    this.input.stay = s.aimhold === false;
    this.input.invert = s.invert;
    this.audio.applySettings?.(s);
    this.hud.applySettings?.(s);
    this.events.emit('settings', s);
  }
  setState(s) {
    if (this.state === s) return;
    const was = this.state;
    this.state = s;
    document.documentElement.dataset.state = s;
    this.events.emit('state', { now: s, was });
  }
  /** Should a click on the view grab the mouse? */
  wantsLock() {
    return this.state === 'play' && this.mode?.lock !== false;
  }
  onLockLost() {
    if (this.state === 'play' && this.wantsLock()) this.pause();
  }
  pause() {
    if (this.state !== 'play') return;
    this.setState('pause');
    this.input.release();
    this.audio.mix?.('pause');
    this.menus.pause();
  }
  /** Call from a click so the mouse can be grabbed again. */
  resume() {
    if (this.state !== 'pause') return;
    this.menus.close();
    this.audio.mix?.('play');
    this.setState('play');
    this.input.clear();
    if (this.wantsLock()) this.input.capture(); // a job that is done with the pointer needs it free
  }

  // ---- going places -------------------------------------------------------------------------
  /** Title screen, with the station turning behind it. */
  async title() {
    this._job++;
    this._leave();
    this.touring = false;
    this.side = null;
    this.setState('title');
    this.music.set?.('title');
    this.hud.show(false);
    this.menus.title();
    // while they read the poster, fetch the place the first button leads to
    const job = this._job;
    const at = this.save.data.at?.level;
    setTimeout(() => job === this._job && this._ahead(LEVELS[at] ? at : 'w1', this.save.data.at?.beat), 1500);
  }
  /** Start a campaign from the first Watch. */
  newGame(difficulty = 1) {
    this.save.reset();
    this.save.data.difficulty = difficulty;
    this.save.write();
    this.kit = null;
    this.weapons.restore(null); // a pitch key and nothing else
    return this.goto('w1');
  }
  /** Pick up where the save left off. */
  resumeSave() {
    const at = this.save.data.at;
    if (LEVELS[at?.level]) return this.goto(at.level, at.beat, { restore: true });
    return this.goto(this.save.data.chapter ? 'hub' : 'w1');
  }

  /** Wander a deck with no mission (the title screen's visitor's pass, and decks revisited from the hub). */
  tour(id, o = {}) {
    return this.goto(id, null, { ...o, tour: true });
  }
  /** A side job off the duty board: runs def.jobs[name](S, L) instead of the story. Nothing in it touches the campaign. */
  sideJob(id, name, args = {}) {
    return this.goto(id, null, { job: name, args });
  }

  /** Load a place and run its script. o: { restore, tour, job, args } */
  async goto(id, beat = null, o = {}) {
    const info = LEVELS[id];
    if (!info) throw new Error(`No level "${id}"`);
    const job = ++this._job;
    this.setState('loading');
    this.input.clear();
    this.hud.show(false);
    this.audio.ahead?.(id); // its sounds are made while it is being built
    this.menus.loading(info, o);
    await nextFrame();
    if (info.soon) {
      if (job !== this._job) return;
      this._leave();
      return this.menus.soon(id);
    }
    const part = info.part?.(beat, this) ?? null; // a Watch may be two buildings, and the Great is another one every morning
    if (this.level?.id !== id || (this.level.part ?? null) !== part) {
      this._leave(true);
      aheadLight(lightName(id, part, this.engine.tier)); // it can come down the wire while the walls go up
      let def;
      try {
        def = (await info.load()).default;
      } catch (e) {
        console.error('Could not fetch the deck', e);
        // browsers may remember that a file failed, so the second time round start the page afresh: the save knows where we were
        if (job === this._job) this.menus.failed?.(info, () => (o.again ? location.reload() : this.goto(id, beat, { ...o, again: true })));
        return;
      }
      if (job !== this._job) return;
      const L = new Level(this, { ...def, id });
      L.part = part;
      this.next = L;
      this.player.enter(L); // before anything is compiled for it: another lamp means other shaders
      await L.load((p, s) => job === this._job && this.menus.progress(p, s));
      if (job !== this._job) return L.dispose();
      this.level = L;
      this.engine.scene = L.scene;
      this.fx.enter(L);
      this.weapons.enter(L);
      this.engine.resize();
      await this._warm(L);
      if (job !== this._job) return;
    }
    // tours and side jobs lend you things; hand them back afterwards
    const aside = !!(o.tour || o.job);
    if (aside) this.kit ??= this.weapons.snapshot();
    else if (this.kit) {
      this.weapons.restore(this.kit);
      this.kit = null;
    }
    this.touring = !!o.tour;
    this.side = o.job || null;
    this.trip = o;
    if (o.restore && this.save.data.at?.kit) this.weapons.restore(this.save.data.at.kit);
    // chosen from the list without having come to the fork: take the first road
    if (!aside && info.watch > 6) this.save.data.path ??= 'dissent';
    if (!aside) this.weapons.draw(info.issue || [], !beat && !!info.watch);
    if (!aside && !(o.restore && this.save.data.shift?.level === id)) this._clockOn(id);
    await this._begin(beat, o, job);
  }

  /** Have every shader this place will need compiled while the loading card is still up and moving. */
  async _warm(L) {
    if (this.engine.blind) return;
    const g = new THREE.Group();
    for (const w of this.warmers) for (const o of w(this, L) || []) g.add(o);
    L.scene.add(g);
    this.engine.backdrop = L.backdrop || null;
    const all = this.engine.compile(this.engine.views());
    L.scene.remove(g);
    await all;
    g.traverse((o) => o.userData.throwaway && o.geometry?.dispose());
  }

  /** Put the level in its starting state and run the script from `beat`. */
  async _begin(beat, o = {}, job = this._job) {
    const L = this.level;
    const u = this.engine.post.u;
    this._quit();
    L.reset();
    this.combat.reset();
    this.fx.reset();
    this.hud.reset();
    this.talk.reset();
    this.cine.reset();
    this.player.active = true;
    this.player.frozen = false;
    this.player.gravity = 1;
    this.player.speedK = 1;
    this.player.god = false; // whoever was in the middle of a slow, safe moment when it began again is not any more
    this.speed = 1;
    this.engine.backdrop = L.backdrop || null;
    hangDoors(L);
    const S = (this.script = L.script = new Script(this, L));
    S.args = o.args || {};
    const start = L.marks.get(L.def.start || 'start');
    if (start) this.player.spawn(start);
    await L.def.setup?.(S, L);
    if (job !== this._job) return;
    u.fade.value = 1;
    u.fadeC.value.setRGB(0, 0, 0);
    this.weapons.holster(false);
    this.music.set?.(L.def.music || 'calm');
    this.setState('play');
    this.hud.show(true);
    this.tick(1 / 60);
    this.opening = true;
    await this.engine.compile(this.engine.views()); // what the first beat has brought in
    if (job !== this._job || this.engine.lost) return; // phones drop the picture when they run short, and that is now
    this.draw(); // and the rest while the loading card still covers the view
    await nextFrame();
    if (job !== this._job) return;
    this.opening = false;
    this._stock();
    this.menus.close();
    const D = L.def;
    const story = this.side ? D.jobs[this.side](S, L) : this.touring ? D.tour?.(S, L) : D.beats?.length ? S.run(D.beats, beat) : null;
    if (L.def.fadeIn !== false || !story) S.fade(0, 0.9);
    story?.catch((e) => {
      if (S.dead) return;
      console.error('Script stopped', e);
      this.events.emit('script-error', e);
    });
  }
  /** Once a place is up, fetch what comes next in the background, so that nothing later waits on the network. */
  _stock() {
    const n = Math.min(this.save.data.chapter, WATCHES.length - 1);
    if (this.level.id === 'hub') this._ahead(WATCHES[n]);
    else if (!LEVELS.hub.soon) LEVELS.hub.load().catch(() => {}); // which morning it will be is only known at the pay slip
    if (this.stocked) return;
    this.stocked = true;
    for (const get of Object.values(MODES)) get().catch(() => (this.stocked = false));
  }
  /** Fetch the files of a place, and its light, without going there. */
  _ahead(id, beat = null) {
    const to = LEVELS[id];
    if (!to || to.soon) return;
    to.load().catch(() => {});
    fetchFaces();
    aheadLight(lightName(id, to.part?.(beat, this), this.engine.tier));
  }
  _quit() {
    this.script?.stop();
    if (this.mode) this._endMode();
  }
  _leave() {
    this.opening = false;
    this._quit();
    this.talk?.reset();
    this.cine?.reset();
    this.fx.leave?.();
    this.audio.stopLoops?.();
    if (!this.engine.blind) for (const v of this.engine.views()) this.engine.keep(v?.[0]);
    this.level?.dispose();
    restLooks();
    this.level = null;
    this.engine.scene = new THREE.Scene();
    this.engine.backdrop = null;
  }

  // ---- progress ----------------------------------------------------------------------------------
  /** Start counting for this shift's pay slip. */
  _clockOn(level) {
    const { shots, hits, kills, deaths, time, breaks = 0 } = this.save.data.stats;
    this.save.data.shift = { level, shots, hits, kills, deaths, time, breaks };
  }
  /** What happened since the shift began: { time, shots, hits, kills, deaths, breaks, accuracy } */
  tally() {
    const a = this.save.data.stats;
    const b = this.save.data.shift || {};
    const t = {};
    for (const k of ['time', 'shots', 'hits', 'kills', 'deaths', 'breaks']) t[k] = (a[k] || 0) - (b[k] || 0);
    t.accuracy = t.shots ? Math.min(1, t.hits / t.shots) : 0;
    return t;
  }
  checkpoint(level, beat) {
    if (this.touring || this.side) return;
    const d = this.save.data;
    d.at = { level, beat, kit: this.weapons.snapshot() };
    if (this.player.hp > 0) this.player.hp = Math.max(this.player.hp, this.player.maxHp * 0.5);
    this.save.write();
    this.events.emit('checkpoint', d.at);
  }
  /** Back to the last checkpoint without reloading the building. */
  async restart() {
    const at = this.save.data.at || {};
    const job = ++this._job;
    this.setState('loading');
    this.menus.close();
    if (this.touring || this.side) return this._begin(null, this.trip, job);
    if (at.level !== this.level?.id) return this.goto(at.level || 'w1', at.beat, { restore: true });
    if (at.kit) this.weapons.restore(at.kit);
    await this._begin(at.beat, { args: this.script?.args }, job);
  }
  _died(hit) {
    this.save.data.stats.deaths++;
    this.setState('dead');
    this.weapons.holster(true);
    this.audio.mix?.('muffled');
    this.music.set?.('dead');
    this.deadT = 0;
    this.menus.dead(hit);
  }
  /**
   * End of a shift: pay, promotion, then on to the next place.
   * o: { next (level id, default hub, or 'title'), beat, rank (index in RANKS), notes:[[label, amount]], slip:false to go
   *      straight on, ending:'strike'|'mute'|'turn' (the campaign is over: `beat` is where Continue starts again) }
   */
  async endShift(o = {}) {
    const d = this.save.data;
    const id = this.level?.id;
    const was = d.rank;
    // an ending prints its rank and its pay but keeps neither: Continue goes back to the desk, where nothing is decided yet
    if (o.rank !== undefined && !o.ending) d.rank = Math.max(d.rank, o.rank);
    const rank = o.ending ? (o.rank ?? d.rank) : d.rank;
    const n = WATCHES.indexOf(id) + 1;
    if (n > 0) {
      d.chapter = Math.max(d.chapter, n); // Watches finished
      d.unlocked = Math.max(d.unlocked, Math.min(WATCHES.length, n + 1));
    }
    if (o.ending) {
      d.ending = o.ending;
      if (!d.seen.includes(o.ending)) d.seen.push(o.ending);
    }
    d.at = { level: o.ending || o.next === 'title' ? id : o.next || 'hub', beat: o.beat || null, kit: this.weapons.snapshot() };
    this.setState('slip');
    this.input.release();
    this.hud.show(false);
    let r = 'next';
    this._ahead(o.next || 'hub', o.beat);
    if (o.slip !== false) r = await this.menus.slip({ ...o, level: id, watch: n, tally: this.tally(), rank, promoted: rank > was });
    this.save.write();
    if (r === 'title' || o.next === 'title') return this.title();
    return this.goto(o.next || 'hub', o.beat || null);
  }

  /**
   * End of a side job: score card, scrip, back to the Great.
   * o: { key (for save.data.best), title, score, unit, low (true: smaller is better), pay, medal, lines:[[label, value]] }
   */
  async jobDone(o) {
    const d = this.save.data;
    const was = d.best[o.key];
    const record = was === undefined || (o.low ? o.score < was : o.score > was);
    if (record) d.best[o.key] = o.score;
    d.scrip += Math.round(o.pay || 0);
    this.save.write();
    this.setState('slip');
    this.input.release();
    this.hud.show(false);
    this._ahead('hub');
    const r = (await this.menus.card?.({ ...o, best: d.best[o.key], record })) || 'next';
    return r === 'again' ? this.restart() : this.goto('hub');
  }

  // ---- things in the world -------------------------------------------------------------------------
  spawnEnemy(kind, mark, o) {
    return spawnEnemy(this, kind, mark, o);
  }
  spawnNPC(who, mark, o) {
    return spawnNPC(this, who, mark, o);
  }
  snapCamera() {
    this.player._fov = undefined;
  }

  // ---- modes: turret, flight, command, minigames -------------------------------------------------------
  /** Hand over control. A mode module exports create(G, L, o) -> { done:Promise, update(dt), dispose(), lock, player:false } */
  async runMode(name, o = {}) {
    if (!MODES[name]) throw new Error(`No mode "${name}"`);
    const S = this.script;
    this.fetching = true; // the simulator waits for it
    let mod;
    try {
      mod = await MODES[name]();
    } finally {
      this.fetching = false;
    }
    if (S.dead) return S.later;
    // stays: more of the same follows at once, and the picture goes on until it is ready
    if (this.mode && !(this.mode.stays && this.mode.name === name)) this._endMode();
    const m = await mod.create(this, this.level, o);
    if (S.dead) {
      m.dispose?.(); // left, or begun again, while it was being built
      return S.later;
    }
    if (this.mode && this.mode !== m) this._endMode();
    m.name = name;
    this.mode = m;
    if (m.player !== true) {
      this.player.active = false;
      this.weapons.holster(true);
    }
    if (m.lock === false) this.input.release();
    this.events.emit('mode', name);
    const r = await m.done;
    if (S.dead) return S.later;
    if (this.mode === m && !m.stays) this._endMode();
    return r;
  }
  _endMode() {
    const m = this.mode;
    this.mode = null;
    m.dispose?.();
    this.player.active = true;
    this.weapons.holster(false);
    this.snapCamera();
    this.events.emit('mode', null);
  }

  // ---- the clock -----------------------------------------------------------------------------------------
  /** Freeze the picture for a moment (big hits). */
  freeze(sec) {
    if (!this.settings.reduce) this.stop = Math.max(this.stop, sec);
  }
  tick(dt) {
    this.real += dt;
    this.input.update(dt);
    const I = this.input;
    if (I.hit('pause')) this.state === 'play' ? this.pause() : this.state === 'pause' ? this.menus.back() : 0;
    if (this.state === 'play' || this.state === 'dead') {
      if (this.stop > 0) {
        this.stop -= dt;
        dt *= 0.05;
      }
      if (this.state === 'dead') {
        this.deadT += dt;
        dt *= clamp(1 - this.deadT * 0.4, 0.12, 1);
      }
      dt *= this.speed;
      this.time += dt;
      if (this.state === 'play') this.save.data.stats.time += dt;
      if (this.state === 'play') this.script?.update(dt); // nobody finishes a job lying on the floor
      this.mode?.update(dt);
      this.player.update(dt);
      this.weapons.update(dt);
      this.combat.update(dt);
      this.level?.update(dt);
      this.cine.update(dt);
      this.talk.update(dt);
      this.fx.update(dt);
      this.hud.update(dt);
      this.engine.mats.time.value += dt;
      this.engine.post.u.time.value = this.time % 97;
    }
    this.menus.update?.(dt);
    this.audio.update?.(dt);
    this.music.update?.(dt);
  }
  draw() {
    const L = this.level;
    if (L && (this.state === 'play' || this.state === 'dead' || this.state === 'pause' || this.state === 'slip')) {
      L.cull(this.engine.camera);
      this.hud.draw?.();
      this.mode?.draw?.();
      this.engine.vmVisible = !!this.mode?.vm || (!this.cineCam && !this.mode?.hideHands && this.weapons.visible);
      this.engine.render();
    } else if (this.state === 'title') this.menus.drawTitle?.();
  }
  /** Browser loop. */
  run() {
    let last = performance.now();
    const f = (now) => {
      requestAnimationFrame(f);
      const ms = Math.max(0, now - last); // on a busy machine the first frame is stamped before `last` was
      last = now;
      if (this.manual || this.opening) return; // nothing moves, and nothing is drawn, until the shaders are ready
      const dt = Math.min(0.1, ms / 1000);
      const n = dt > 0.04 ? 2 : 1;
      try {
        for (let i = 0; i < n; i++) this.tick(dt / n);
      } finally {
        // whatever has gone wrong in there is reported, and the picture goes on
        if (this.state === 'play') this.engine.adapt(ms); // before the picture: a new size wipes the canvas
        this.draw();
        this.brink.frame(ms);
      }
    };
    requestAnimationFrame(f);
  }
  /** Tests: run `sec` seconds without drawing. `each(dt)` runs before every step; stop early if it returns true. */
  async sim(sec, dt = 1 / 30, each = null) {
    this.manual = true;
    for (let t = 0; t < sec; t += dt) {
      if (each?.(dt)) break;
      this.tick(dt);
      for (let k = 0; k < 6; k++) await null;
      while (this.state === 'loading' || this.opening || this.fetching) await nextFrame();
    }
  }
}

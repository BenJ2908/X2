// On-screen information during play. This file owns the parts and hands each one what it needs;
// what they look like is in hud.css. See docs/ARCHITECTURE.md for the calls the rest of the game makes.
import { clamp, damp } from '../core/util.js';
import { el, setClass, setHidden, setHtml, setText, setVar } from './dom.js';
import { icon, mouseIcon } from './icons.js';
import { keycap } from './keys.js';
import { readGun } from './gunstate.js';
import { Dial } from './dial.js';
import { Rack } from './rack.js';
import { Reticle } from './reticle.js';
import { Compass } from './compass.js';
import { Markers } from './markers.js';
import { Captions } from './captions.js';
import { Bars, Boss, Duty, Gauges, Hint, Prompt, Timer, Toasts } from './notices.js';
import { Touch } from './touch.js';

export class Hud {
  constructor(G, ui) {
    this.G = G;
    this.scope = el('div', { class: 'h-scope', html: SCOPE, hidden: true }); // lies under the thumbs' buttons
    this.el = el('div', { class: 'hud' });
    ui.append(this.scope, this.el);
    this.power = this.scope.querySelector('text');
    this.figuresFirst = el('div', { class: 'h-under' });
    this.el.append(this.figuresFirst);
    this.compass = new Compass(G, this.el);
    this.marks = new Markers(G, this.figuresFirst, this.compass);
    this.ret = new Reticle(G, this.el);
    this.status = el('div', { class: 'h-status' });
    this.el.append(this.status);
    this.dial = new Dial(G, this.status);
    this.gauges = new Gauges(G, this.status);
    this.rack = new Rack(G, this.el);
    this.cols = el('div', { class: 'h-cols' }); // left and right; one above the other on an upright phone
    this.el.append(this.cols);
    this.left = el('div', { class: 'h-left' });
    this.cols.append(this.left);
    this.duty = new Duty(G, this.left);
    this.tip = new Hint(G, this.left);
    this.right = el('div', { class: 'h-right' });
    this.cols.append(this.right);
    this.clock = new Timer(G, this.right);
    this.chits = new Toasts(G, this.right);
    this.jamb = new Boss(G, this.compass.el);
    this.use = new Prompt(G, this.el);
    this.note = el('div', { class: 'h-note', hidden: true });
    this.bars = new Bars(G, this.el);
    this.caps = new Captions(G, this.el);
    this.lookAt = el('div', { class: 'h-look', hidden: true, html: `<span class="pl">${mouseIcon(0)}<b>Click to look around</b></span>` });
    this.el.append(this.lookAt);
    this.el.append(this.note);
    // held by G so modes and menus can ask for their own controls
    this.touch = G.touch = new Touch(G, ui);

    this.hurtV = 0;
    this.hot = null;
    this.hotT = 0;
    this.dryT = 0;
    this.heartT = 0;
    G.events.on('hit', (e) => this._landed(e));
    G.events.on('device', () => (this.relabel(), this.measure(), this.touch.refresh()));
    G.events.on('settings', () => this.relabel());
    G.events.on('state', (e) => this._state(e.now));
    G.events.on('checkpoint', () => this._kept());
    G.events.on('mode', (name) => {
      this.touch.mode(name);
      this.el.dataset.mode = name || '';
      if (!name) this.reticle(null); // whatever a mode asked for goes with it
    });
    addEventListener('resize', () => this.measure());
    this.measure();
    this.show(false);
  }

  // ---- size and settings ----------------------------------------------------------------------------
  /** One number, the size of the HUD's text, decides the size of everything. How many of them the window is wide and high
   *  decides where everything stands: see "where everything stands" in hud.css. */
  measure() {
    const W = innerWidth;
    const H = innerHeight;
    const touch = this.G.input.device === 'touch';
    // on a desk a window counts as 48 wide at least: dial, two gauges and rack then always stand side by side
    const fs = Math.round(clamp(Math.min(H * 0.0222, touch ? W * 0.0365 : W / 48), 13, 34) * 10) / 10;
    const wide = W / fs;
    const lay = touch && H > W ? 'tall' : touch || H / fs < (wide < 78 ? 38 : 30) ? 'low' : 'desk';
    this.fs = fs;
    document.documentElement.style.setProperty('--fs', `${fs}px`);
    this.el.dataset.lay = lay;
    setClass(this.el, 'slim', wide < (lay === 'low' ? 60 : 68));
    setClass(this.el, 'snug', wide < 78 || this.G.settings?.subtitles > 1);
    this.ret.scale(clamp(fs / 16, 0.86, 2));
    this.compass.scale(fs, { desk: 21, low: touch ? 13 : 12, tall: 19 }[lay]);
    this.touch.measure();
    this.marks.scale(fs, this._corners(lay, touch, W, H));
    this.caps.fit();
  }
  /** What stands in the corners already, for markers at the edge to go round: [left -1 or right 1, top -1 or bottom 1, w, h]. */
  _corners(lay, touch, W, H) {
    const em = this.fs;
    const thumb = clamp(Math.min(W, H) * 0.132, 48, 74); // one button, as in touch.css
    if (lay === 'tall')
      return [
        [-1, -1, W, H / 2 - em * 2.2],
        [-1, 1, W, H / 2 - em * 1.9],
      ];
    const papers = this.left.offsetTop + this.left.offsetHeight + em;
    if (lay === 'low')
      return [
        [-1, -1, W / 2 - em * 7.5, Math.max(papers, em * 8)],
        [1, -1, em * 20, em * 6],
        touch ? [1, 1, thumb * 4.2, thumb * 4.4] : [1, 1, 0, 0],
      ];
    return [
      [-1, -1, em * 23, papers],
      [1, -1, em * 19, em * 8],
      [-1, 1, em * 10.4, em * 10.4],
      [1, 1, em * 26, em * 7.6],
    ];
  }
  applySettings(s) {
    this.caps.settings(s);
    this.measure();
    document.documentElement.toggleAttribute('data-reduce', !!s.reduce);
  }
  relabel() {
    for (const p of [this.duty, this.tip]) p.render();
    for (const p of [this.use, this.rack, this.bars, this.caps]) p.relabel();
    this.noteKey = null;
    this.el.dataset.device = this.G.input.device;
  }

  // ---- the calls the game makes ------------------------------------------------------------------------
  show(on) {
    this.on = !!on;
    setHidden(this.el, !on);
    if (!on) setHidden(this.scope, true);
    else this.caps.fit();
    this.touch.refresh();
  }
  reset() {
    this.marks.reset();
    setClass(this.el, 'still', false);
    this.compass.reset();
    for (const p of [this.duty, this.tip, this.chits, this.clock, this.jamb, this.gauges, this.ret, this.dial, this.rack]) p.reset();
    this.gauge('', null);
    this.boss(null);
    this.prompt(null);
    this.letterbox(false);
    this.ret.set(null);
    this.hurtV = 0;
    this._hurtUniform(0);
    this.touch.release();
  }
  objective(text, note) {
    this.duty.set(text, note);
    this._papers();
  }
  /** The papers are longer or shorter now, and markers at the edge go round them. */
  _papers() {
    this.marks.corners = this._corners(this.el.dataset.lay, this.G.input.device === 'touch', innerWidth, innerHeight);
  }
  /** fn returns a point in the world. o: { icon, label, kind: goal|use|fight|item|ally|danger, compass } */
  marker(id, fn, o) {
    this.marks.set(id, fn, o);
  }
  prompt(text, progress = -1, locked = false) {
    this.using = !!text && !locked;
    this.use.set(this.G.input.device === 'touch' && this.G.touch?.name === 'none' ? null : text, progress, locked);
  }
  subtitle(s) {
    this.caps.subtitle(s);
  }
  choice(c) {
    setClass(this.el, 'asking', !!c); // it moves the slot, so before the words go in
    setClass(this.touch.el, 'asking', !!c);
    this.caps.choice(c);
  }
  toast(text, o) {
    this.chits.add(text, typeof o === 'string' ? { icon: o } : o);
  }
  hint(text, sec) {
    this.tip.set(text, sec);
    this._papers();
  }
  /** angle: radians, 0 ahead, positive to the left; null when it came from nowhere in particular. amt 0..1 */
  hurt(angle, amt = 1) {
    if (angle !== null && angle !== undefined) this.ret.hurt(angle, amt);
    this.hurtV = Math.min(1, this.hurtV + 0.22 + 0.4 * amt);
  }
  /** kind: 'hit' | 'head' | 'down' | 'shield' */
  hit(kind = 'hit') {
    this.ret.hit(kind);
  }
  boss(name, frac) {
    this.jamb.set(name, frac);
    setClass(this.el, 'bossed', !!name);
  }
  timer(label, sec) {
    this.clock.set(label, sec);
  }
  gauge(id, o) {
    this.gauges.set(id, o);
    setVar(this.el, '--gr', String(Math.ceil(this.gauges.map.size / 2))); // rows of two, on an upright telephone
  }
  letterbox(on, skippable = true) {
    this.bars.set(on, skippable);
    setClass(this.el, 'scene', !!on);
    this.caps.fit();
    this.touch.refresh();
  }
  /** A mode's own crosshair: 'turret', 'flight', 'dot', 'none', or null for the gun in hand. o: { spread, hot } */
  reticle(kind, o) {
    this.ret.set(kind, o);
  }
  /** Name a place under the compass, as when walking into a room. */
  place(text) {
    this.compass.announce(text);
  }

  // ---- every step -------------------------------------------------------------------------------------------
  update(dt) {
    const { G } = this;
    const P = G.player;
    const gun = readGun(G);
    this.scene = !!G.cineCam;
    // hands on something that is not a gun: no crosshair, and no dial unless the mode says it matters (mode.dial)
    const hands = !!G.mode && G.mode.player !== true;
    gun.idle = hands;
    setClass(this.el, 'hands', hands && !G.mode.dial);
    setHidden(this.scope, !gun.scoped);
    setClass(this.el, 'scoped', gun.scoped);
    if (gun.scoped) this._power(gun);
    this._aimedAt(dt, gun);
    this.ret.update(dt, gun, !!P.focus && this.using, this.hot);
    this.dial.update(dt);
    this.rack.update(dt, gun);
    this.compass.update(dt);
    this.marks.update(dt);
    this.caps.update(dt);
    for (const p of [this.duty, this.tip, this.chits]) p.update(dt);
    if (G.input.hit('map')) {
      this.duty.again();
      if (G.level?.here?.label) this.compass.announce(G.level.here.label);
    }
    this._wound(dt, P);
    this._note(dt, gun);
    if (this.bars.on) this.bars.progress(G.cine.run?.held || 0);
    const I = G.input;
    const free = I.device === 'mouse' && !I.locked && !I.lockRefused && !G.manual && G.wantsLock();
    setHidden(this.lookAt, !free);
    setClass(this.el, 'free', free); // the notice stands where the crosshair will be
    setClass(this.el, 'out', !P.active && !G.mode);
    setClass(this.el, 'plain', !!G.mode?.plain); // a mode with its own things to look at: no compass, no wind dial
    this.touch.update(dt, gun, this);
  }
  draw() {
    this.marks.draw();
    this.compass.draw();
  }

  /** Is the crosshair on someone who would object? Checked ten times a second. */
  _aimedAt(dt, gun) {
    this.hotT -= dt;
    if (this.hotT > 0) return;
    this.hotT = 0.1;
    const { G } = this;
    const P = G.player;
    const ready = gun.up && gun.uses !== 'none' && P.active && !P.dead && G.level;
    const h = ready ? G.combat.trace(P.eye, P.dir, { max: 90, team: 'player' }) : null;
    this.hot = !!h?.actor;
  }
  _landed(e) {
    if (!e.actor) return this.ret.hit(e.kill ? 'head' : 'hit');
    this.ret.hit(e.kill ? 'down' : e.part === 'shield' || !(e.dmg > 0) ? 'shield' : e.part === 'head' ? 'head' : 'hit');
  }
  /** Vignette: a knock fades, being nearly out stays and beats. */
  _wound(dt, P) {
    this.hurtV = damp(this.hurtV, 0, 2.6, dt);
    const low = P.dead ? 1 : clamp((0.34 - P.hp / P.maxHp) / 0.34);
    let v = this.hurtV;
    if (low > 0) {
      const t = (this.G.time * 1.15) % 1;
      const beat = this.G.settings.reduce ? 0.5 : Math.exp(-t * 7) + 0.6 * Math.exp(-Math.abs(t - 0.28) * 14);
      v = Math.max(v, 0.2 + low * 0.34) + beat * 0.16 * low;
      if (t < this.heartT && !P.dead) this.G.audio?.play?.('heartbeat', { vol: 0.3 + low * 0.5 });
      this.heartT = t;
    }
    this._hurtUniform(Math.min(1, v));
  }
  _hurtUniform(v) {
    const u = this.G.engine?.post?.u.hurt;
    if (u) u.value = v < 0.004 ? 0 : v;
  }
  /** One line under the crosshair when the gun needs something. */
  _note(dt, gun) {
    const dry = gun.uses === 'pins' && gun.up && gun.mag === 0 && !gun.winding;
    this.dryT = dry ? this.dryT + dt : 0;
    const key = this.dryT > 0.25 ? (gun.spare > 0 || gun.endless ? 'wind' : 'empty') : '';
    if (key !== this.noteKey) {
      this.noteKey = key;
      if (key) setHtml(this.note, key === 'wind' ? `${keycap(this.G, 'reload')}<b>Reload</b>` : '<b>Empty</b>');
    }
    setHidden(this.note, !key || !this.G.player.active);
  }
  /** The maker's plate under the telescope: which reed, and how much closer. */
  _power(gun) {
    const fov = this.G.weapons.zoomFov;
    if (fov === this.fov) return;
    this.fov = fov;
    const half = Math.PI / 360;
    const times = Math.tan((this.G.settings.fov || 78) * half) / Math.tan((fov || 78) * half);
    setText(this.power, `${gun.label.toUpperCase()}   x${times.toFixed(times < 10 ? 1 : 0)}`);
  }
  /** Say so when progress is saved, but not every other minute. */
  _kept() {
    const now = this.G.real;
    if (now - (this.keptAt ?? -99) < 45) return;
    this.keptAt = now;
    if (this.G.save.ok) this.toast('Progress kept', { icon: 'save', sec: 1.8, sound: 'save' });
    else this.toast('Progress kept, but only until this page closes', { icon: 'save', sec: 4 });
  }
  _state(s) {
    // the vignette belongs to play; do not let it stain the title or the pay slip
    if (s !== 'play' && s !== 'dead' && s !== 'pause') this._hurtUniform(0);
    this.touch.refresh();
  }
}

const SCOPE = `
  <i class="sc-mask"></i>
  <svg class="sc-glass" viewBox="-100 -100 200 200" aria-hidden="true">
    <circle class="sc-rim" r="98"/><circle class="sc-line" r="92.6"/>
    <path class="sc-hair" d="M-92 0H-7M7 0H92M0 7V92M0 -92V-40"/>
    <path class="sc-mark" d="M-24 -3.4V3.4M-48 -4.6V4.6M-72 -3.4V3.4M24 -3.4V3.4M48 -4.6V4.6M72 -3.4V3.4"/>
    <path class="sc-mark" d="M-6 18H6M-4.6 32H4.6M-3.4 48H3.4M-2.4 66H2.4"/>
    <circle class="sc-dot" r="1.1"/>
    <text x="0" y="106"></text>
  </svg>`;

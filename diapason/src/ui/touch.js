// Thumbs. Left: a stick that appears where you press. Right: drag to look, with buttons in an arc round the thumb.
// Everything goes through Input (press, vmove, addLook), so the rest of the game cannot tell it from a keyboard.
//
// Modes choose their controls with G.touch.layout(name, o):
//   'walk'    stick, look and every button the player has a use for
//   'turret'  look anywhere, fire under both thumbs
//   'flight'  stick, look, fire, aim, boost (sprint) and brake (crouch)
//   'glass'   look anywhere, and nothing else (the telescope in the Great)
//   'point'   fingers act as the mouse: G.input.pointer follows, and touching holds 'fire'
//   'none'    nothing but the pause button
// o: { buttons: ['fire', ...] to replace the set, labels: { sprint: 'Boost' } }
import { clamp } from '../core/util.js';
import { el, make, setClass, setHidden, setPlace, setText, setVar } from './dom.js';
import { icon } from './icons.js';

const BUTTONS = {
  // action: [picture, spoken name]
  fire: ['fire', 'Fire'],
  aim: ['aim', 'Aim'],
  reload: ['reload', 'Reload'],
  ring: ['ring', 'Ring the key'],
  grenade: ['clapper', 'Throw a clapper'],
  jump: ['jump', 'Jump'],
  crouch: ['crouch', 'Crouch'],
  melee: ['melee', 'Strike'],
  next: ['swap', 'Next gun'],
  use: ['use', 'Use'],
  sprint: ['sprint', 'Boost'],
  fire2: ['fire', 'Fire'],
};
const LAYOUTS = {
  walk: { stick: true, look: true, buttons: ['fire', 'aim', 'reload', 'ring', 'grenade', 'jump', 'crouch', 'melee', 'next', 'use'] },
  turret: { stick: false, look: true, buttons: ['fire', 'fire2', 'aim', 'use'] },
  flight: { stick: true, look: true, buttons: ['fire', 'aim', 'sprint', 'crouch', 'use'] },
  glass: { stick: false, look: true, buttons: [] },
  point: { stick: false, look: false, point: true, buttons: [] },
  none: { stick: false, look: false, buttons: [] },
};
const DEAD = 0.14;
const LOOK = 0.0052; // radians per CSS pixel before the player's own sensitivity

export class Touch {
  constructor(G, ui) {
    this.G = G;
    this.el = el('div', { class: 'touch', hidden: true });
    this.surface = el('div', { class: 't-surface' });
    this.stick = make('<div class="t-stick" hidden><i class="t-gate"></i><i class="t-knob"></i></div>');
    this.knob = this.stick.querySelector('.t-knob');
    this.btns = {};
    this.pads = el('div', { class: 't-btns' });
    for (const [a, [art, name]] of Object.entries(BUTTONS)) this.btns[a] = this._button(a, art, name);
    this.pauseBtn = el('button', { class: 'tb tb-pause', type: 'button', 'aria-label': 'Break', html: icon('pause') });
    // no click comes of a tap in here: see touchstart below
    this.pauseBtn.addEventListener('pointerdown', (e) => e.pointerType !== 'mouse' && G.pause());
    this.pauseBtn.addEventListener('click', () => G.pause());
    this.pads.append(...Object.values(this.btns).map((b) => b.e), this.pauseBtn);
    this.el.append(this.surface, this.stick, this.pads);
    ui.append(this.el);
    this.name = 'walk';
    this.map = LAYOUTS.walk;
    this.lookId = this.moveId = null;
    this.asked = false;
    this.aimOn = false;
    this._listen();
    this.layout('walk');
    this.asked = false;
  }

  // ---- what is offered ------------------------------------------------------------------------
  layout(name, o = {}) {
    const base = LAYOUTS[name] || LAYOUTS.walk;
    this.name = LAYOUTS[name] ? name : 'walk';
    this.map = { ...base, ...o, buttons: o.buttons || base.buttons };
    this.asked = true;
    this.release();
    this.el.dataset.layout = this.name;
    for (const [a, b] of Object.entries(this.btns)) {
      b.offered = this.map.buttons.includes(a);
      const word = o.labels?.[a.replace(/2$/, '')] || '';
      b.named = !!word; // a mode that has its own word for it wants it there all the time
      setHidden(b.e, !b.offered || (a === 'use' && !b.named));
      setText(b.word, word);
      b.e.setAttribute('aria-label', word || BUTTONS[a][1]);
    }
    this.refresh();
  }
  /** A mode has started, or ended (null). One that chose its own controls while it was being set up keeps them. */
  mode(name) {
    if (!name || !this.asked) {
      const own = LAYOUTS[name] ? name : this.G.mode?.lock === false ? 'point' : 'walk';
      this.layout(name ? own : 'walk');
    }
    this.asked = false;
  }
  /** Show or hide the lot, after a change of state or device. */
  refresh() {
    const { G } = this;
    // a mode may put the instruments away and still has to feel the fingers; under a sheet of paper it does not
    const felt = !!G.hud?.on || (!!G.mode && !G.menus?.top);
    const on = G.input?.device === 'touch' && G.state === 'play' && felt;
    if (on !== this.on) {
      this.on = on;
      setHidden(this.el, !on);
      if (!on) this.release();
    }
    setClass(this.el, 'scene', !!G.cineCam);
    // where a finger is the mouse, the prompt is only something to read: it must not catch the hand on its way to the wheel
    if (G.hud?.el) setClass(G.hud.el, 'pointing', !!this.map?.point);
  }
  measure() {
    this.W = innerWidth;
    this.H = innerHeight;
  }
  /** Let go of everything. */
  release() {
    const I = this.G.input;
    for (const a of Object.keys(this.btns || {})) {
      I.press(a === 'fire2' ? 'fire' : a, false, `t:${a}:`);
      setClass(this.btns[a].e, 'down', false);
    }
    I.press('sprint', false, 't:run:');
    I.press('fire', false, 't:point:');
    I.press('fire', false, 't:auto:');
    I.vmove.x = I.vmove.y = 0;
    this.aimOn = this.auto = false;
    setClass(this.btns?.aim?.e || this.el, 'latched', false);
    this.lookId = this.moveId = null;
    if (this.stick) setHidden(this.stick, true);
  }

  // ---- fingers ------------------------------------------------------------------------------------
  _listen() {
    const { G } = this;
    // a finger anywhere means this is a touch screen now, whatever it was a moment ago
    addEventListener('pointerdown', (e) => e.pointerType === 'touch' && G.input.setDevice('touch'), { capture: true, passive: true });
    // holding still is walking or firing here: Windows would open a menu for it
    for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    // An iPhone takes a tap followed by a hold for a wish to see the page under a magnifying glass. Held back like this a touch never
    // becomes a click: whatever is put in here has to answer pointerdown
    this.el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    const s = this.surface;
    s.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        // a mouse after all, beside a screen that was touched a moment ago: out of its way
        G.input.setDevice('mouse');
        if (G.wantsLock?.()) G.input.capture(true);
        return;
      }
      e.preventDefault();
      this._hold(s, e);
      if (this.map.point) return this._point(e, true);
      const left = e.clientX < this.W * 0.46 && e.clientY > this.H * 0.22;
      if (this.map.stick && left && this.moveId === null) this._stickAt(e);
      else if (this.map.look && this.lookId === null) this._lookFrom(e);
    });
    s.addEventListener('pointermove', (e) => {
      if (this.map.point) this._point(e, null);
      else if (e.pointerId === this.moveId) this._push(e);
      else if (e.pointerId === this.lookId) this._look(e);
    });
    const up = (e) => {
      if (this.map.point) this._point(e, false);
      if (e.pointerId === this.moveId) this._letGo();
      if (e.pointerId === this.lookId) this.lookId = null;
    };
    s.addEventListener('pointerup', up);
    s.addEventListener('pointercancel', up);
    s.addEventListener('lostpointercapture', up);
  }
  _hold(target, e) {
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      /* the finger has already gone */
    }
  }
  _stickAt(e) {
    this.moveId = e.pointerId;
    const r = (this.reach = this.stick.offsetWidth / 2 || clamp(Math.min(this.W, this.H) * 0.15, 52, 84));
    // keep the whole ring on the screen
    this.cx = clamp(e.clientX, r + 10, this.W - r - 10);
    this.cy = clamp(e.clientY, r + 10, this.H - r - 10);
    setPlace(this.stick, this.cx, this.cy);
    setHidden(this.stick, false);
    this.reach = this.stick.offsetWidth / 2 || r;
    this._push(e);
  }
  _push(e) {
    const I = this.G.input;
    const r = this.reach * 0.62;
    const x = (e.clientX - this.cx) / r;
    const y = (e.clientY - this.cy) / r;
    const l = Math.hypot(x, y);
    const k = l < DEAD ? 0 : Math.min(1, (l - DEAD) / (1 - DEAD)) / (l || 1);
    I.vmove.x = x * k;
    I.vmove.y = -y * k;
    // past the top of the ring is a run
    const run = -y > 1.28 && Math.abs(x) < -y * 0.8;
    if (run !== this.run) {
      this.run = run;
      I.press('sprint', run, 't:run:');
      setClass(this.stick, 'run', run);
    }
    const m = Math.min(1, l) / (l || 1);
    setPlace(this.knob, x * m * r, y * m * r);
  }
  _letGo() {
    const I = this.G.input;
    this.moveId = null;
    I.vmove.x = I.vmove.y = 0;
    this.run = false;
    I.press('sprint', false, 't:run:');
    setClass(this.stick, 'run', false);
    setHidden(this.stick, true);
  }
  _lookFrom(e) {
    this.lookId = e.pointerId;
    this.lx = e.clientX;
    this.ly = e.clientY;
    this.lt = e.timeStamp;
  }
  _look(e) {
    const dx = e.clientX - this.lx;
    const dy = e.clientY - this.ly;
    const ms = Math.max(4, e.timeStamp - this.lt);
    this.lx = e.clientX;
    this.ly = e.clientY;
    this.lt = e.timeStamp;
    // a flick turns further than a slow drag
    const k = LOOK * (1 + clamp((Math.hypot(dx, dy) / ms - 0.5) * 0.7, 0, 1.1));
    this.G.input.addLook(dx * k, dy * k * 0.85);
  }
  _point(e, down) {
    const p = this.G.input.pointer;
    p.x = e.clientX;
    p.y = e.clientY;
    if (down === null) return;
    p.down = down;
    this.G.input.press('fire', down, 't:point:');
  }

  // ---- buttons ---------------------------------------------------------------------------------------
  _button(a, art, name) {
    const e = make(
      `<button type="button" class="tb tb-${a}" aria-label="${name}" hidden><i class="tb-fill"></i>${icon(art)}<b></b><span></span></button>`,
    );
    const b = { e, n: e.querySelector('b'), word: e.querySelector('span'), fill: e.querySelector('.tb-fill'), id: null, offered: true };
    const I = this.G.input;
    const act = a === 'fire2' ? 'fire' : a;
    e.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      this._hold(e, ev);
      b.id = ev.pointerId;
      setClass(e, 'down', true);
      if (a === 'aim') return this._latch(!this.aimOn);
      I.press(act, true, `t:${a}:`);
      if (a === 'fire' || a === 'fire2') this._lookFrom2(b, ev);
    });
    // the thumb that fires can still turn you
    e.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== b.id || !b.drag) return;
      const [x, y] = b.drag;
      b.drag = [ev.clientX, ev.clientY];
      I.addLook((ev.clientX - x) * LOOK, (ev.clientY - y) * LOOK * 0.85);
    });
    const up = (ev) => {
      if (ev.pointerId !== b.id) return;
      b.id = b.drag = null;
      setClass(e, 'down', false);
      if (a !== 'aim') I.press(act, false, `t:${a}:`);
    };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, up);
    return b;
  }
  _lookFrom2(b, ev) {
    b.drag = this.map.look ? [ev.clientX, ev.clientY] : null;
  }
  /** Aiming stays on until it is touched again. */
  _latch(on) {
    this.aimOn = on;
    this.G.input.press('aim', on, 't:aim:');
    setClass(this.btns.aim.e, 'latched', on);
  }

  /** Offer only what would do something. gun: from readGun(). */
  update(dt, gun, hud) {
    if (!this.on) return;
    if (this.H > this.W && !this.said && this.G.time > 4 && !this.G.cineCam) {
      this.said = true;
      hud.toast('There is more to see sideways', { icon: 'turn', sec: 4.5 });
    }
    const b = this.btns;
    const armed = gun.up && gun.uses !== 'none';
    const walk = this.name === 'walk';
    const show = (a, on) => b[a].offered && setHidden(b[a].e, !on);
    show('use', hud.using || b.use.named);
    if (walk) {
      show('fire', gun.up);
      show('aim', armed);
      show('reload', armed && gun.uses === 'pins' && gun.mag < gun.size && (gun.spare > 0 || gun.endless));
      show('next', gun.list.length > 1);
      show('ring', gun.hasRing && gun.up);
      show('melee', gun.hasRing && gun.up && gun.name !== 'key');
      show('grenade', gun.hasClappers && gun.clappers > 0);
      setText(b.grenade.n, String(gun.clappers));
      setVar(b.ring.fill, '--v', String(Math.round(gun.ring * 20) / 20));
      if (this.aimOn && !armed) this._latch(false);
    }
    setClass(b.crouch.e, 'latched', !!this.G.player.crouched);
    const auto = this.G.settings.autofire && hud.hot && armed && !this.G.player.frozen;
    if (auto !== this.auto) this.G.input.press('fire', (this.auto = auto), 't:auto:');
    setClass(this.el, 'scene', !!this.G.cineCam || !!this.G.talk?.choice);
  }
}

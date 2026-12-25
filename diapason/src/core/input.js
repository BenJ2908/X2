// One action map fed by keyboard + mouse, touch and gamepad.
import { clamp } from './util.js';

export const ACTIONS = [
  'fire',
  'aim',
  'reload',
  'use',
  'ring',
  'grenade',
  'melee',
  'jump',
  'crouch',
  'sprint',
  'next',
  'prev',
  'w1',
  'w2',
  'w3',
  'w4',
  'w5',
  'map',
  'pause',
  'skip',
  'lamp',
  'up',
  'down',
  'left',
  'right',
];
export const DEFAULT_KEYS = {
  KeyW: 'fwd',
  KeyS: 'back',
  KeyA: 'sl',
  KeyD: 'sr',
  ArrowUp: 'fwd',
  ArrowDown: 'back',
  ArrowLeft: 'sl',
  ArrowRight: 'sr',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  KeyC: 'crouch',
  Space: 'jump',
  KeyR: 'reload',
  KeyE: 'use',
  KeyF: 'ring',
  KeyG: 'grenade',
  KeyV: 'melee',
  KeyQ: 'prev',
  KeyL: 'lamp',
  Digit1: 'w1',
  Digit2: 'w2',
  Digit3: 'w3',
  Digit4: 'w4',
  Digit5: 'w5',
  Tab: 'map',
  KeyM: 'map',
  KeyP: 'pause',
  Escape: 'pause',
  Enter: 'skip',
  Mouse0: 'fire',
  Mouse2: 'aim',
  Mouse1: 'melee',
};
const PAD = {
  0: 'jump',
  1: 'crouch',
  2: 'reload',
  3: 'next',
  4: 'ring',
  5: 'grenade',
  6: 'aim',
  7: 'fire',
  8: 'map',
  9: 'pause',
  10: 'sprint',
  11: 'melee',
  12: 'up',
  13: 'lamp',
  14: 'prev',
  15: 'next',
};

/**
 * Now and then a browser reports one great leap of the mouse that nobody made, and often the same one back. A real flick builds up,
 * so what is believed in one direction grows with what came before it (was, in pixels).
 */
const believed = (v, was) => clamp(v || 0, Math.min(0, was) - 180, Math.max(0, was) + 180);

export class Input {
  constructor(G, el) {
    this.G = G;
    this.el = el;
    this.keys = { ...DEFAULT_KEYS };
    this.held = new Map();
    this.now = new Set();
    this.was = new Set();
    this.taps = new Set();
    this.move = { x: 0, y: 0 };
    this.look = { x: 0, y: 0 };
    this._lx = 0;
    this._ly = 0;
    this.vmove = { x: 0, y: 0 };
    this.pointer = { x: 0, y: 0, down: false, out: true }; // out: nobody has moved it yet, so it is not resting on an edge
    this.device = matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'mouse';
    this.locked = false;
    this.lockRefused = false;
    this.sens = 1;
    this.invert = false;
    this.stay = false; // aiming stays on until it is pressed again
    this.sighted = false; // ... and is on just now
    this.wasAim = false;
    this.enabled = true;
    this.wheel = 0; // steps still to be handed on
    this.scroll = 0;
    this._turned = -1e9;
    this._pour = 0;
    this._need = 0;
    this._drag = null;
    this._swung = this._taken = -1e9; // when the mouse last moved the view, and when the browser gave it to us
    this._sx = this._sy = 0; // that last movement
    this._fresh = false;
    addEventListener('keydown', (e) => {
      if (e.target?.closest?.('input,textarea,select')) return;
      const a = this.keys[e.code];
      if (!a) return;
      if (G.state === 'play' || G.state === 'mini' || ['Tab'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.setDevice('mouse');
      this._set('k' + e.code, a, true);
    });
    addEventListener('keyup', (e) => {
      // a Mac says nothing of keys that are let go while Command is down, so after it none of them can be trusted
      if (/^(Meta|OS)/.test(e.code)) for (const src of this.held.keys()) if (src[0] === 'k') this.held.delete(src);
      const a = this.keys[e.code];
      if (a) this._set('k' + e.code, a, false);
    });
    addEventListener('blur', () => this.clear());
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // the thumb buttons of a mouse mean back and forward to a browser, and would leave the game
    for (const t of ['mousedown', 'mouseup', 'auxclick']) addEventListener(t, (e) => e.button > 2 && e.preventDefault());
    el.addEventListener('mousedown', (e) => {
      if (e.sourceCapabilities?.firesTouchEvents) return;
      if (e.button === 1) e.preventDefault(); // or a page around the game starts scrolling by itself
      this.setDevice('mouse');
      this.pointer.down = true;
      if (G.state === 'play' && G.wantsLock?.() && !this.locked) {
        this.capture(true);
        if (!this.lockRefused) return;
        this._drag = [e.clientX, e.clientY];
      }
      const a = this.keys['Mouse' + e.button];
      if (a) this._set('m' + e.button, a, true);
    });
    addEventListener('mouseup', (e) => {
      this.pointer.down = false;
      this._drag = null;
      const a = this.keys['Mouse' + e.button];
      if (a) this._set('m' + e.button, a, false);
    });
    document.documentElement.addEventListener('mouseleave', () => (this.pointer.out = true));
    addEventListener('mousemove', (e) => {
      this.pointer.out = false;
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      if (this.locked || (this.lockRefused && G.state === 'play' && G.wantsLock?.())) {
        // the jump some browsers make as they take the mouse: the first movement, however late it comes, and what follows at once
        if (this._fresh || e.timeStamp - this._taken < 80) return void (this._fresh = false);
        const more = e.timeStamp - this._swung < 120 ? 2 : 0;
        this._sx = believed(e.movementX, this._sx * more);
        this._sy = believed(e.movementY, this._sy * more);
        this._swung = e.timeStamp;
        this.addLook(this._sx * 0.0022, this._sy * 0.0022);
      }
    });
    el.addEventListener(
      'wheel',
      (e) => {
        if (G.state === 'play' || G.state === 'mini') e.preventDefault();
        this._notch(e);
      },
      { passive: false },
    );
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === el;
      if (this.locked) this.lockRefused = false;
      if (this.locked) [this._fresh, this._taken] = [true, performance.now()];
      if (this.locked && G.state === 'pause') return this.release(); // granted too late: a menu needs the mouse free
      if (was && !this.locked) {
        this._freed = performance.now();
        this.clear();
        G.onLockLost?.();
      }
    });
    document.addEventListener('pointerlockerror', () => this._refused());
  }
  /**
   * Browsers turn down a grab for about a second after Esc, and later still if no click stands behind it (a break that was ended
   * with Esc). Only outside of that is it a real "no".
   */
  _refused() {
    if (this._meant && performance.now() - (this._freed ?? -1e9) > 2500) this.lockRefused = true;
  }
  setDevice(d) {
    if (this.device !== d) {
      this.device = d;
      this.G.events.emit('device', d);
    }
  }
  /** Call from a click (click: it was one, on the view). Falls back to plain mouse movement when the frame refuses pointer lock. */
  capture(click = false) {
    if (this.device === 'touch' || this.locked) return;
    if (!this.el.requestPointerLock) {
      this.lockRefused = true;
      return;
    }
    this._meant = click || !!navigator.userActivation?.isActive;
    try {
      this.el.requestPointerLock()?.catch?.(() => this._refused());
    } catch {
      this._refused();
    }
  }
  release() {
    if (document.pointerLockElement) document.exitPointerLock?.();
  }
  _set(src, a, on) {
    if (on) {
      this.held.set(src, a);
      this.taps.add(a);
    } else this.held.delete(src);
  }
  /** Touch buttons and test bots press through here. */
  press(a, on, src = 'v') {
    this._set(src + a, a, on);
  }
  tap(a) {
    this.taps.add(a);
  }
  addLook(dx, dy) {
    this._lx += dx * this.sens;
    this._ly += dy * this.sens * (this.invert ? -1 : 1);
  }
  /**
   * A wheel clicks. A trackpad pours, once a picture, and goes on for a second after the fingers have left it. Both come out as
   * steps: one for each click; one as a swipe gets going, and another for every hand's breadth of a long one.
   */
  _notch(e) {
    const d = e.deltaY || (e.shiftKey ? e.deltaX : 0); // Shift, which is also how one runs, turns a wheel sideways
    const way = Math.sign(d);
    if (!way) return;
    const gap = e.timeStamp - this._turned;
    this._turned = e.timeStamp;
    if (gap > 180 || way !== Math.sign(this._pour)) {
      this._pour = 0;
      this._need = 30;
    }
    this._pour += d;
    // counted in lines, or in whole clicks of 120, or (a slow wheel on a Mac) small and far from the one before
    const click = e.deltaMode || (e.wheelDelta && e.wheelDelta % 120 === 0) || (gap > 70 && Math.abs(d) >= 4);
    if (!click && Math.abs(this._pour) < this._need) return;
    this._pour = way * 1e-6;
    this._need = 400;
    this.wheel += way;
  }
  clear() {
    this.held.clear();
    this.sighted = this.wasAim = false;
    this.vmove.x = this.vmove.y = 0;
    this.pointer.out = true; // until it moves it is resting on a menu, not pushing against an edge
  }
  down(a) {
    return this.now.has(a);
  }
  hit(a) {
    return this.now.has(a) && !this.was.has(a);
  }
  up(a) {
    return !this.now.has(a) && this.was.has(a);
  }
  /** Where the frame refuses to hold the pointer it runs out of room: resting near an edge keeps you turning that way. */
  _edges(dt) {
    const p = this.pointer;
    if (!this.lockRefused || this.locked || p.out || this.device !== 'mouse' || this.G.state !== 'play' || !this.G.wantsLock?.()) return;
    const push = (v, size, band) => (v < band ? v / band - 1 : v > size - band ? 1 - (size - v) / band : 0);
    this.addLook(push(p.x, innerWidth, innerWidth * 0.12) * 2.6 * dt, push(p.y, innerHeight, innerHeight * 0.1) * 1.1 * dt);
  }
  /** For hands that cannot hold one button and press another, and for trackpads, which cannot either. Running puts the gun down. */
  _keepAim() {
    const on = this.now.has('aim');
    if (on && !this.wasAim) this.sighted = !this.sighted;
    this.wasAim = on;
    if (this.now.has('sprint')) this.sighted = false;
    if (this.sighted) this.now.add('aim');
    else this.now.delete('aim');
  }
  /** Once per simulated frame, before anything reads it. */
  update(dt) {
    this._edges(dt);
    [this.was, this.now] = [this.now, this.was];
    this.now.clear();
    if (this.enabled) {
      for (const a of this.held.values()) this.now.add(a);
      for (const a of this.taps) this.now.add(a);
    }
    this.taps.clear();
    let x = (this.now.has('sr') ? 1 : 0) - (this.now.has('sl') ? 1 : 0) + this.vmove.x,
      y = (this.now.has('fwd') ? 1 : 0) - (this.now.has('back') ? 1 : 0) + this.vmove.y;
    if (this.enabled) {
      const g = this._pad(dt);
      if (g) {
        x += g[0];
        y += g[1];
      }
    }
    if (this.stay && this.device !== 'touch') this._keepAim(); // the button on the glass stays on by itself
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    this.move.x = x;
    this.move.y = y;
    this.look.x = this._lx;
    this.look.y = this._ly;
    this._lx = this._ly = 0;
    // one step at a time and a tick of rest between them, or hit() would take two for one
    this.scroll = this.scroll ? 0 : Math.sign(this.wheel);
    this.wheel = clamp(this.wheel - this.scroll, -3, 3);
    if (this.scroll) this.now.add(this.scroll > 0 ? 'next' : 'prev');
  }
  /** The pad in use: of several, the one a button was last pressed on. */
  _gamepad() {
    let pad = null;
    try {
      for (const g of navigator.getGamepads?.() || []) {
        if (!g?.connected || g.mapping !== 'standard') continue;
        if (g.buttons.some((b) => b.pressed)) this._padNo = g.index;
        if (!pad || g.index === this._padNo) pad = g;
      }
    } catch {
      this._gamepad = () => null; // a page may forbid its frame the very question
    }
    return pad;
  }
  _pad(dt) {
    const p = this._gamepad();
    if (!p) return null;
    const dz = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84),
      a = p.axes.map(dz);
    // an old stick never quite comes to rest: only a button or a real push says that this is what is being played on
    let any = p.axes.some((v, i) => i < 4 && Math.abs(v) > 0.5);
    p.buttons.forEach((b, i) => {
      if (b.pressed || b.value > 0.4) {
        any = true;
        // the cross moves through answers; the bottom button is only 'skip' while it is not needed for jumping
        if (PAD[i]) this.now.add(i === 13 && this.G.talk?.choice ? 'down' : PAD[i]);
        if (i === 2) this.now.add('use');
        if (i === 0 && (this.G.player?.frozen || !this.G.player?.active)) this.now.add('skip');
      }
    });
    if (any) this.setDevice('pad');
    if (this.device !== 'pad') return null;
    const k = 2.9 * dt * (this.now.has('aim') ? 0.55 : 1);
    this.addLook(a[2] * Math.abs(a[2]) * k, a[3] * Math.abs(a[3]) * k * 0.8);
    return [a[0], -a[1]];
  }
  /**
   * Let the hands feel it: 0..1 heavy, 0..1 light, for so many milliseconds. A pad shakes, a phone buzzes, a mouse does
   * nothing. Quiet when camera shake is turned down.
   */
  rumble(heavy, light = heavy, ms = 120) {
    const st = this.G.settings;
    const k = st.reduce ? 0 : (st.shake ?? 1);
    const now = performance.now();
    const v = Math.max(heavy, light) * k;
    if (v < 0.04 || (now < (this._rumbled || 0) && v < this._rumbleV)) return;
    this._rumbled = now + ms * 0.6;
    this._rumbleV = v;
    try {
      if (this.device === 'pad') {
        this._gamepad()
          ?.vibrationActuator?.playEffect?.('dual-rumble', {
            duration: ms,
            strongMagnitude: clamp(heavy * k),
            weakMagnitude: clamp(light * k),
          })
          ?.catch?.(() => {});
      } else if (this.device === 'touch' && v > 0.25) navigator.vibrate?.(Math.round(ms * 0.35));
    } catch {
      /* a pad that will not shake is still a pad */
    }
  }
  /** Label for prompts on the current device. */
  label(a) {
    if (this.device === 'pad')
      return (
        {
          use: 'X',
          fire: 'RT',
          aim: 'LT',
          ring: 'LB',
          grenade: 'RB',
          jump: 'A',
          crouch: 'B',
          reload: 'X',
          skip: 'A',
          map: 'View',
          lamp: 'D-pad down',
        }[a] || a
      );
    if (this.device === 'touch') return { use: 'Use' }[a] || '';
    const k = Object.keys(this.keys).find((c) => this.keys[c] === a) || a;
    return k
      .replace(/^Key|^Digit/, '')
      .replace('Mouse0', 'Click')
      .replace('Mouse2', 'Right click')
      .replace('ShiftLeft', 'Shift')
      .replace('Escape', 'Esc');
  }
}

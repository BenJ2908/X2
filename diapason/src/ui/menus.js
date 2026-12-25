// Every screen that is not the game: title, forms, loading, pay day. This file keeps the pile of open screens and
// passes on keys, pads and pointers; the screens themselves are in ui/menu/. The game calls the methods marked below.
//
// A screen is { name, el, first(), enter(), update(dt), onBack(), onClose(), press(), turn(sign), scroller, hold }.
// Only the top one listens. `hold` is how long it ignores presses after it appears, so mashing fire skips nothing.
import { el, make, motion, setClass, setHidden } from './dom.js';
import { PadNav } from './pad.js';
import { DIRS, adjust, along, items, neighbour } from './menu/nav.js';
import { titleScreen } from './menu/title.js';
import { passScreen } from './menu/pass.js';
import { rosterScreen } from './menu/roster.js';
import { settingsScreen } from './menu/settings.js';
import { lostScreen, suspendedScreen, ticketScreen } from './menu/ticket.js';
import { deadScreen, pauseScreen } from './menu/breaks.js';
import { reckon, scoreScreen, slipScreen } from './menu/slip.js';
import { creditsScreen } from './menu/credits.js';
import { soonScreen } from './menu/soon.js';

const FORMS = { settings: settingsScreen, pass: passScreen, roster: rosterScreen, credits: creditsScreen };
const COVERS = new Set(['settings', 'pass', 'roster', 'credits']); // nothing behind these can be seen
const LISTS = '.jp-rows, .ps-list, .ro-list, .se-pane, .ct-body';
const BAND =
  '<div class="band"><h1 class="wordmark">Diapason</h1><p class="band-say">You got the job.<br>Nobody said what the station does.</p></div>';

export class Menus {
  constructor(G, ui) {
    this.G = G;
    this.el = el('div', { class: 'menu', hidden: true });
    ui.append(this.el);
    this.stack = [];
    this.padNav = new PadNav();
    this.age = 0; // seconds the top screen has been up
    this.real = 0;
    this.look = 0;
    this.catcher = null;
    this.visiting = false; // on a visitor's pass from the title, rather than from the Great
    this.scene = null;
    // the loading page's poster and name carry over, so they are drawn once and never jump
    this.poster = document.getElementById('poster')?.cloneNode(true) || null;
    this.poster?.removeAttribute('id');
    this.band = document.querySelector('#boot .band')?.cloneNode(true) || make(BAND);
    this._listen();
  }

  // ---- the pile --------------------------------------------------------------------------------------
  get top() {
    return this.stack[this.stack.length - 1] || null;
  }
  /** Put everything away and show this one. */
  show(screen) {
    if (this.top?.name === 'lost') return screen; // without a picture nothing else is any use: not a pause, not a death
    this._drop(0);
    this._add(screen);
    return screen;
  }
  /** Lay another on top. */
  push(screen) {
    const under = this.top;
    if (under) {
      under.focus = document.activeElement;
      under.el.inert = true;
      if (COVERS.has(screen.name)) under.el.style.visibility = 'hidden';
    }
    this._add(screen);
    return screen;
  }
  open(name) {
    this.G.audio.play?.('paper', { vol: 0.7 });
    return this.push(FORMS[name](this));
  }
  pop() {
    if (this.stack.length < 2) return;
    this._drop(this.stack.length - 1);
    const s = this.top;
    s.el.inert = false;
    s.el.style.visibility = '';
    this.age = 1;
    this.G.audio.play?.('page', { vol: 0.6 });
    this.focus(s.focus?.isConnected ? s.focus : s.first?.(), true);
  }
  _add(screen) {
    setHidden(this.el, false);
    this.stack.push(screen);
    this.el.append(screen.el);
    this.age = 0;
    this.look = 11; // look for lists that go on at the first chance
    this.padNav.swallow();
    const sheet = screen.el.matches('.desk') && screen.el.querySelector('.sheet');
    if (sheet)
      motion(
        this.G,
        sheet,
        [
          { transform: 'translateY(2.4em) rotate(.8deg)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 260,
          easing: 'cubic-bezier(.2,1,.3,1)',
        },
      );
    screen.enter?.();
    if (!screen.hold) this.focus(screen.first?.(), true);
  }
  _drop(n) {
    for (const s of this.stack.splice(n)) {
      s.onClose?.();
      s.el.remove();
    }
    this.catcher = null;
  }
  focus(e, quiet = false) {
    if (!e) return;
    this.hush = quiet;
    e.focus({ preventScroll: true });
    this.hush = false;
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // ---- called by the game -------------------------------------------------------------------------------
  title() {
    this.visiting = false;
    this.show(titleScreen(this));
    this._raiseCurtain();
  }
  /** info: from LEVELS. trip: what G.goto was asked for ({ tour, job, ... }) */
  loading(info, trip) {
    this._strike();
    this.info = info;
    this.show(ticketScreen(this, info, trip || (this.visiting ? { tour: true } : {})));
  }
  progress(p, text) {
    this.top?.progress?.(p, text);
  }
  failed(info, retry) {
    this.G.input.release();
    this.show(suspendedScreen(this, info, retry));
  }
  /** That deck is not built yet (id: from LEVELS). */
  soon(id) {
    this.G.input.release();
    this.show(soonScreen(this, id));
  }
  lost() {
    this.G.input.release();
    this.show(lostScreen());
    if (this.G.state === 'play') this.G.setState('pause'); // nobody should be shot at in the dark
  }
  pause() {
    this.show(pauseScreen(this));
  }
  dead(hit) {
    this.G.input.release();
    this.show(deadScreen(this, hit));
  }
  /** Pay for a shift. Paid in and written down before the slip is even printed. Resolves 'next' or 'title'. */
  async slip(o) {
    const { save } = this.G;
    const pay = reckon(this.G, o);
    if (!o.ending) {
      // an ending is shown and not kept: the player may go back to the desk and choose again
      const { accuracy, kills, deaths, time } = pay.tally;
      save.data.scrip += pay.total;
      save.data.slips[o.level] = { total: Math.max(pay.earned, save.data.slips[o.level]?.total || 0), accuracy, kills, deaths, time };
      save.write();
    }
    const r = await new Promise((ok) => this.show(slipScreen(this, o, pay, ok)));
    if (r !== 'title') this.G.input.capture();
    if (!o.ending && !o.credits) return r;
    await this.credits(o);
    return 'title';
  }
  /** Score for a side job. Resolves 'next' or 'again'. */
  async card(o) {
    const r = await new Promise((ok) => this.show(scoreScreen(this, o, ok)));
    this.G.input.capture();
    return r;
  }
  /** The programme after the last Watch. o: { ending } */
  credits(o = {}) {
    const ending = o.ending || this.G.save.data.ending;
    return new Promise((ok) => this.show(creditsScreen(this, { ending }, ok)));
  }
  close() {
    this._strike();
    const s = this.top;
    if (!s || s.name === 'lost') return; // whatever has finished loading meanwhile
    if (!s.leave) {
      this._drop(0);
      setHidden(this.el, true);
      return;
    }
    // a ticket takes a moment to drop out of the way; it must not swallow clicks meanwhile
    this.stack.length = 0;
    s.el.classList.add('leaving');
    s.leave(() => {
      s.el.remove();
      if (!this.stack.length) setHidden(this.el, true);
    });
  }
  /** One step back. In a break the game calls this when Esc is pressed. */
  back() {
    const s = this.top;
    if (!s || this.age < 0.15) return;
    if (this.catcher) return this._caught(null);
    if (this.stack.length > 1) {
      if (s.onBack) s.onBack();
      else this.pop();
    } else s.onBack?.();
  }

  // ---- used by the screens ----------------------------------------------------------------------------------
  /** Leave the menus for the game. Called from a press, so the mouse may be taken now. */
  start(fn, o = {}) {
    if (!o.keep) this.visiting = !!o.visiting;
    this.G.input.capture();
    Promise.resolve(fn()).catch((e) => {
      console.error(e);
      this.failed(this.info, null);
    });
  }
  /** Hand the next key or mouse button to fn(code), or null when Esc is pressed. */
  catchKey(fn) {
    this.catcher = fn;
  }
  _caught(code) {
    const fn = this.catcher;
    this.catcher = null;
    this.G.audio.play?.(code ? 'click' : 'page');
    fn(code);
  }
  fullScreen(on) {
    if (!on) return document.exitFullscreen?.().catch(() => {});
    const r = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
    // a phone held sideways is the wider window; not every phone will turn for us
    r?.then(() => screen.orientation?.lock?.('landscape')?.catch?.(() => {})).catch(() => {});
    return r;
  }

  // ---- the view behind the title -------------------------------------------------------------------------------
  async _raiseCurtain() {
    try {
      const { TitleScene } = await import('./titlescene.js');
      if (this.G.state !== 'title' || this.scene) return;
      this.scene = new TitleScene(this.G);
    } catch (e) {
      console.warn('The title will do without its view:', e);
    }
  }
  _strike() {
    this.band.parentNode?.classList.remove('live');
    try {
      this.scene?.dispose?.();
    } catch (e) {
      console.warn(e);
    }
    this.scene = null;
  }
  drawTitle() {
    const covered = this.stack.length > 1 && COVERS.has(this.top.name);
    if (!this.scene || covered) return;
    const { render } = this.G.engine.renderer.info;
    const was = render.frame;
    try {
      this.scene.draw();
      // the poster stays up until something has really been drawn behind it
      if (render.frame !== was) this.stack[0].el.classList.add('live');
    } catch (e) {
      console.error('Title view stopped', e);
      this._strike();
    }
  }
  /** Called every step, in every state. Menus keep real time: slow motion does not reach the paperwork. */
  update() {
    const dt = Math.min(0.1, Math.max(0, this.G.real - this.real)); // the very first frame can be stamped before the clock was set
    this.real = this.G.real;
    const s = this.top;
    if (this.scene) this.scene.update?.(dt);
    if (!s) return;
    const was = this.age;
    this.age += dt;
    if (s.hold && was < s.hold && this.age >= s.hold) {
      this.padNav.swallow();
      if (!s.el.contains(document.activeElement)) this.focus(s.first?.(), true);
    }
    s.update?.(dt);
    if ((this.look = (this.look + 1) % 12) === 0) this._more(s.el);
    for (const c of this.padNav.poll(dt)) this._pad(c);
    if (this.padNav.scroll && this.top) this._scroll(this.padNav.scroll * dt * 900);
  }

  /** A list that goes on below its edge says so, on a small tab that hangs from it and covers none of it. */
  _more(el) {
    const s = [...el.querySelectorAll(LISTS)].find((l) => l.scrollHeight - l.clientHeight - l.scrollTop > 8);
    if (!s) return void this.tab?.remove();
    const tab = (this.tab ||= make('<span class="more-tab" aria-hidden="true">More below</span>'));
    if (tab.parentElement !== s.offsetParent) s.offsetParent.append(tab);
    const at = `translate(${s.offsetLeft + s.offsetWidth - tab.offsetWidth}px, ${s.offsetTop + s.offsetHeight}px)`;
    if (at !== this.tabAt) tab.style.transform = this.tabAt = at;
  }

  // ---- presses ------------------------------------------------------------------------------------------------------
  get awake() {
    return !!this.top && !this.top.el.classList.contains('leaving') && this.age >= (this.top.hold || 0);
  }
  _pad(c) {
    this.G.input.setDevice('pad');
    this.G.audio.unlock?.(); // a pad's button counts as a press to Chrome, but no event tells of it
    if (!this.awake || !this.top) return;
    if (this.catcher) return c === 'back' ? this._caught(null) : undefined;
    if (c === 'ok') return this._press();
    // the pad's own pause button already reaches back() through the game while on a break
    if (c === 'back' || (c === 'start' && this.G.state !== 'pause')) return c === 'back' ? this.back() : undefined;
    if (c === 'prev' || c === 'next') return this.top.turn?.(c === 'next' ? 1 : -1);
    if (DIRS_BY_NAME.has(c)) this._move(c);
  }
  _press() {
    if (this.top.press?.()) return;
    const e = document.activeElement;
    if (e && this.top.el.contains(e)) e.click();
    else this.focus(items(this.top.el)[0]);
  }
  _move(dir) {
    const root = this.top.el;
    const at = document.activeElement;
    if ((dir === 'left' || dir === 'right') && root.contains(at) && adjust(at, dir)) return;
    const e = neighbour(root, dir);
    if (e && e !== at) this.focus(e);
    else if (this.top.scroller) this._scroll(dir === 'down' ? 90 : dir === 'up' ? -90 : 0);
  }
  _scroll(by) {
    const s = this.top?.scroller || this.top?.el.querySelector('.scroll');
    if (!s) return;
    s.scrollTop += by;
    this.top.onScroll?.();
  }
  _listen() {
    // keys being re-assigned are taken before anyone else sees them
    addEventListener(
      'keydown',
      (e) => {
        if (!this.catcher) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) this._caught(e.code === 'Escape' ? null : e.code);
      },
      true,
    );
    this.el.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.catcher || e.pointerType !== 'mouse') return;
        e.preventDefault();
        e.stopPropagation();
        this.eat = !e.button; // only the left one is followed by a click
        this._caught(`Mouse${e.button}`);
      },
      true,
    );
    addEventListener('keydown', (e) => this._key(e));
    const { el: root } = this;
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && (e.movementX || e.movementY) && this._hover(e));
    root.addEventListener('focusin', () => !this.hush && this.age > 0.2 && this.G.audio.play?.('tick', { vol: 0.6 }));
    root.addEventListener(
      'click',
      (e) => {
        // the click that ends a caught mouse button, or lands on a screen still settling, does nothing
        if (this.eat || !this.awake || this.top.press?.()) {
          this.eat = false;
          e.stopPropagation();
          return;
        }
        const b = e.target.closest('button');
        if (b) this.G.audio.play?.(b.matches('.stop') ? 'stop' : 'click', { vol: 0.8 });
      },
      true,
    );
    addEventListener('unhandledrejection', (e) => {
      if (this.G.state !== 'loading') return;
      console.error('Loading stopped', e.reason);
      this.failed(this.info, null);
    });
  }
  _hover(e) {
    const b = e.target.closest('button:not([disabled]), input');
    if (b && b.tabIndex >= 0 && b !== document.activeElement && this.top?.el.contains(b)) {
      b.focus({ preventScroll: true });
    }
  }
  _key(e) {
    if (!this.top || e.ctrlKey || e.metaKey || e.altKey) return;
    const { state } = this.G;
    if (e.code === 'Escape') {
      // on a break the game passes Esc on itself, through back()
      if (state !== 'pause' && state !== 'play' && this.awake) this.back();
      return;
    }
    const dir = DIRS[e.code];
    if (!dir && !['Enter', 'NumpadEnter', 'Space', 'Tab'].includes(e.code)) return;
    if (!this.awake) return e.preventDefault();
    if (e.code === 'Tab') {
      e.preventDefault();
      return this.focus(along(this.top.el, e.shiftKey ? -1 : 1));
    }
    if (dir) {
      e.preventDefault();
      return this._move(dir);
    }
    if (e.repeat || this.top.press?.()) return e.preventDefault();
    // Enter and Space work buttons by themselves; if focus has wandered off, bring it back
    if (!this.top.el.contains(document.activeElement)) {
      e.preventDefault();
      this.focus(this.top.first?.() || items(this.top.el)[0]);
    }
  }
}
const DIRS_BY_NAME = new Set(['up', 'down', 'left', 'right']);

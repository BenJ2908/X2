// Paperwork that comes and goes during a shift: the duty ticket, the use prompt, notices, chits, the countdown board,
// the boss's stop-jamb, small gauges and the scene bars. Each writes to the page only when what it says changes.
import { clamp } from '../core/util.js';
import { el, esc, make, setClass, setHidden, setHtml, setText, setVar, motion } from './dom.js';
import { hasIcon, icon } from './icons.js';
import { keycap, rich } from './keys.js';

const SPRING = 'cubic-bezier(.2,1.35,.35,1)';

/** Top left: what you are supposed to be doing. */
export class Duty {
  constructor(G, root) {
    this.G = G;
    this.el = make(`
      <div class="h-duty" hidden role="status">
        <div class="pl duty"><i class="duty-box"></i>
          <div class="duty-in"><b class="duty-t">Duty</b><p class="duty-p"></p><p class="duty-n"></p></div>
        </div>
      </div>`);
    root.append(this.el);
    this.card = this.el.firstElementChild;
    this.p = this.el.querySelector('.duty-p');
    this.n = this.el.querySelector('.duty-n');
    this.out = 0;
  }
  reset() {
    this.text = null;
    this.out = 0;
    setHidden(this.el, true);
  }
  set(text, note = '') {
    if (!text) {
      if (this.text && !this.out) {
        // punched and handed in
        this.out = 0.75;
        setClass(this.card, 'done', true);
        this.G.audio?.play?.('goal_done', { vol: 0.7 });
      }
      return;
    }
    if (text === this.text && note === this.note && !this.out) return;
    this.text = text;
    this.note = note;
    this.out = 0;
    setClass(this.card, 'done', false);
    this.render();
    setHidden(this.el, false);
    this.arrive();
  }
  render() {
    if (!this.text) return;
    setHtml(this.p, rich(this.G, this.text));
    setHtml(this.n, this.note ? rich(this.G, this.note) : '');
    setHidden(this.n, !this.note);
  }
  /** Fed out of the machine in two short pushes. */
  arrive() {
    const frames = [
      { transform: 'translateX(-106%)', easing: 'cubic-bezier(.3,0,.2,1)' },
      { transform: 'translateX(-52%)', offset: 0.36 },
      { transform: 'translateX(-52%)', offset: 0.5, easing: 'cubic-bezier(.2,0,.1,1)' },
      { transform: 'none' },
    ];
    motion(this.G, this.card, frames, { duration: 560 });
  }
  /** Asked for again (Tab): give the same ticket a second showing. */
  again() {
    if (!this.text || this.out) return;
    setClass(this.card, 'shown', true);
    this.lit = 1.6;
    this.arrive();
  }
  update(dt) {
    if (this.lit > 0 && (this.lit -= dt) <= 0) setClass(this.card, 'shown', false);
    if (!this.out) return;
    this.out -= dt;
    if (this.out > 0) return;
    this.out = 0;
    this.text = null;
    const a = motion(this.G, this.card, [{ transform: 'none' }, { transform: 'translateX(-108%)' }], {
      duration: 260,
      easing: 'cubic-bezier(.6,0,.9,.4)',
    });
    const gone = () => !this.text && setHidden(this.el, true);
    if (a) a.onfinish = gone;
    else gone();
  }
}

/** Below the crosshair: the key to press, what it does, and a ring that fills while you hold it. */
export class Prompt {
  constructor(G, root) {
    this.G = G;
    this.el = make(`
      <div class="h-prompt" hidden>
        <span class="pr-key"><svg class="pr-ring" viewBox="0 0 44 44" aria-hidden="true">
          <circle class="pr-track" cx="22" cy="22" r="19"/><circle class="pr-fill" cx="22" cy="22" r="19" pathLength="100"/>
        </svg><span class="pr-cap"></span></span>
        <span class="pl pr-text"><i></i><b></b></span>
      </div>`);
    root.append(this.el);
    const q = (s) => this.el.querySelector(s);
    this.cap = q('.pr-cap');
    this.fill = q('.pr-fill');
    this.text = q('.pr-text b');
    this.word = q('.pr-text i');
    // on a touch screen the notice is also the button
    const press = (on) => (e) => {
      e.preventDefault();
      G.input.press('use', on, 'prompt');
    };
    this.el.addEventListener('pointerdown', press(true));
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) this.el.addEventListener(t, press(false));
    this.k = -2;
  }
  set(text, k = -1, locked = false) {
    if (!text) return setHidden(this.el, true);
    locked = !!locked;
    if (this.el._hidden !== false) {
      setHidden(this.el, false);
      motion(
        this.G,
        this.el,
        [
          { transform: 'translate(-50%,.4em)', opacity: 0 },
          { transform: 'translate(-50%,0)', opacity: 1 },
        ],
        {
          duration: 130,
          easing: 'ease-out',
        },
      );
    }
    const mode = locked ? 'lock' : k >= 0 ? 'hold' : 'press';
    if (mode !== this.mode || text !== this.said) {
      this.mode = mode;
      this.said = text;
      setClass(this.el, 'locked', locked);
      setClass(this.el, 'hold', mode === 'hold');
      setText(this.word, mode === 'hold' ? 'Hold' : '');
      setHtml(this.text, rich(this.G, text));
      this.relabel();
    }
    if (locked && this.G.input.hit('use'))
      motion(
        this.G,
        this.el,
        [0, -6, 5, -3, 0].map((x) => ({ transform: `translate(calc(-50% + ${x}px),0)` })),
        { duration: 220 },
      );
    const v = k < 0 ? 0 : Math.round(clamp(k) * 100);
    if (v !== this.k) setVar(this.fill, 'stroke-dashoffset', String(100 - (this.k = v)));
  }
  relabel() {
    setHtml(this.cap, this.mode === 'lock' ? `<kbd class="k k-lock">${icon('lock')}</kbd>` : keycap(this.G, 'use'));
    if (this.said) setHtml(this.text, rich(this.G, this.said));
  }
}

/** A printed card on the left with an instruction on it. {action} tokens become drawn keys. */
export class Hint {
  constructor(G, root) {
    this.G = G;
    this.el = make('<div class="h-hint" hidden role="status"><div class="card"><b class="card-t">Notice</b><p></p></div></div>');
    root.append(this.el);
    this.p = this.el.querySelector('p');
    this.t = 0;
  }
  set(text, sec = 6) {
    this.text = text;
    this.t = text ? sec : 0;
    if (!text) return this._leave();
    this.render();
    setHidden(this.el, false);
    this.G.audio?.play?.('hint', { vol: 0.5 });
    motion(
      this.G,
      this.el.firstElementChild,
      [
        { transform: 'translateX(-1.4em) rotate(-2.2deg)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 300, easing: SPRING },
    );
  }
  render() {
    if (this.text) setHtml(this.p, rich(this.G, this.text));
  }
  _leave() {
    if (this.el._hidden) return;
    const a = motion(this.G, this.el.firstElementChild, [{ opacity: 1 }, { opacity: 0, transform: 'translateX(-.8em)' }], { duration: 200 });
    const gone = () => this.t <= 0 && setHidden(this.el, true);
    if (a) a.onfinish = gone;
    else gone();
  }
  update(dt) {
    if (this.t > 0 && (this.t -= dt) <= 0) this._leave();
  }
  reset() {
    this.t = 0;
    this.text = null;
    setHidden(this.el, true);
  }
}

/** Top right: chits for things found, earned and fitted. */
export class Toasts {
  constructor(G, root) {
    this.G = G;
    this.el = el('div', { class: 'h-toasts', role: 'status' });
    root.append(this.el);
    this.list = [];
  }
  add(text, o = {}) {
    if (!text) return;
    const same = this.list.find((t) => t.text === text);
    if (same) {
      same.t = Math.max(same.t, o.sec || 3);
      return;
    }
    const art = o.icon && (hasIcon(o.icon) ? icon(o.icon) : `<b>${esc(String(o.icon).slice(0, 2))}</b>`);
    const e = make(`<div class="pl chit ${art ? '' : 'plain'}">${art ? `<i class="chit-i">${art}</i>` : ''}<span></span></div>`);
    e.querySelector('span').innerHTML = rich(this.G, text);
    this.el.append(e);
    this.list.push({ text, e, t: o.sec || 3.4 });
    if (this.list.length > 4) this._drop(this.list[0]);
    if (o.sound !== false) this.G.audio?.play?.(o.sound || 'toast', { vol: 0.6 });
    motion(this.G, e, [{ transform: 'translateX(110%)' }, { transform: 'none' }], { duration: 320, easing: SPRING });
  }
  _drop(t) {
    this.list.splice(this.list.indexOf(t), 1);
    const a = motion(this.G, t.e, [{ opacity: 1 }, { opacity: 0, transform: 'translateX(1.5em)' }], { duration: 200 });
    if (a) a.onfinish = () => t.e.remove();
    else t.e.remove();
  }
  update(dt) {
    for (const t of [...this.list]) if ((t.t -= dt) <= 0) this._drop(t);
  }
  reset() {
    this.list.length = 0;
    this.el.replaceChildren();
  }
}

/** A row of ivory stops, all drawn. They go in one at a time as the thing loses heart. */
export class Boss {
  constructor(G, root, stops = 16) {
    this.G = G;
    this.el = make(`<div class="h-boss" hidden role="meter" aria-valuemin="0" aria-valuemax="100">
      <b class="boss-n"></b><div class="pl jamb">${'<i><u></u></i>'.repeat(stops)}</div></div>`);
    root.append(this.el);
    this.name = this.el.querySelector('.boss-n');
    this.jamb = this.el.querySelector('.jamb');
    this.stops = [...this.jamb.children];
    this.n = -1;
  }
  set(name, frac = 1) {
    if (!name) {
      setHidden(this.el, true);
      this.n = -1;
      return;
    }
    if (this.el._hidden !== false) {
      setHidden(this.el, false);
      motion(
        this.G,
        this.el,
        [
          { transform: 'translate(-50%,-1em)', opacity: 0 },
          { transform: 'translate(-50%,0)', opacity: 1 },
        ],
        { duration: 420, easing: SPRING },
      );
      this.stops.forEach((s, i) => setVar(s, '--d', `${i * 34}ms`));
    }
    setText(this.name, name);
    const left = clamp(frac) * this.stops.length;
    const n = Math.ceil(left - 0.001);
    if (n !== this.n) {
      if (this.n > n) {
        this.stops.forEach((s) => setVar(s, '--d', '0ms'));
        this.G.audio?.play?.('stop_push', { vol: 0.6 });
        motion(
          this.G,
          this.jamb,
          [0, -4, 3, -2, 0].map((y) => ({ transform: `translateY(${y}px)` })),
          { duration: 200 },
        );
      }
      this.stops.forEach((s, i) => setClass(s, 'in', i >= n));
      this.n = n;
      this.el.setAttribute('aria-valuenow', Math.round(clamp(frac) * 100));
      this.el.setAttribute('aria-label', name);
    }
    // the last drawn stop slides in as its share runs out
    if (n > 0) setVar(this.stops[n - 1].firstElementChild, '--part', (Math.round((left - n + 1) * 20) / 20).toString());
  }
  reset() {
    this.set(null);
  }
}

/** The departure board's cousin: a label and four flaps. */
export class Timer {
  constructor(G, root) {
    this.G = G;
    this.el = make('<div class="h-timer" hidden role="timer"><span class="tm-l"></span><span class="tm-d"></span></div>');
    root.append(this.el);
    this.label = this.el.querySelector('.tm-l');
    this.digits = this.el.querySelector('.tm-d');
    this.text = '';
  }
  set(label, sec = 0) {
    setHidden(this.el, !label);
    if (!label) {
      this.text = '';
      return;
    }
    setText(this.label, label);
    const s = Math.max(0, Math.ceil(sec - 0.001));
    const h = Math.floor(s / 3600);
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const t = `${h ? `${h}:` : ''}${mm}:${String(s % 60).padStart(2, '0')}`;
    if (t === this.text) return;
    const was = this.text;
    this.text = t;
    if (was.length !== t.length)
      this.digits.innerHTML = [...t].map((c) => (c === ':' ? '<i class="tm-c">:</i>' : `<i class="flap">${c}</i>`)).join('');
    else
      [...t].forEach((c, i) => {
        if (c === was[i]) return;
        const f = this.digits.children[i];
        f.textContent = c;
        motion(this.G, f, [{ transform: 'scaleY(.12)' }, { transform: 'scaleY(1)' }], { duration: 130, easing: 'ease-out' });
      });
    const late = s <= 10;
    setClass(this.el, 'late', late);
    if (late && was) this.G.audio?.play?.('timer', { vol: 0.5, rate: s === 0 ? 0.7 : 1 });
  }
  reset() {
    this.set(null);
  }
}

const GAUGE_ART = { air: 'air', heat: 'heat', noise: 'ear', tine: 'fork', integrity: 'fork', wind: 'air' };
/** Small brass scales beside the dial: air, heat, noise, tine integrity. */
export class Gauges {
  constructor(G, root) {
    this.G = G;
    this.el = el('div', { class: 'h-gauges' });
    root.append(this.el);
    this.map = new Map();
  }
  /** o: { label, value 0..1, warn (needs attention), icon, text (replaces the percentage) } or null */
  set(id, o) {
    let g = this.map.get(id);
    if (!o) {
      g?.e.remove();
      this.map.delete(id);
      return;
    }
    if (!g) {
      const e = make(`<div class="gauge pl g-${id}" role="meter" aria-valuemin="0" aria-valuemax="100">
        <i class="ga-i">${icon(o.icon || GAUGE_ART[id] || 'clock')}</i><span class="ga-l"></span><span class="ga-v"></span>
        <span class="ga-s"><u></u></span></div>`);
      this.el.append(e);
      g = { e, l: e.querySelector('.ga-l'), v: e.querySelector('.ga-v'), s: e.querySelector('.ga-s') };
      this.map.set(id, g);
      motion(
        this.G,
        e,
        [
          { transform: 'translateX(-1em)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 240, easing: SPRING },
      );
    }
    const v = Math.round(clamp(o.value ?? 0) * 100);
    setText(g.l, o.label || id);
    setText(g.v, o.text ?? String(v));
    setVar(g.s, '--v', String(v / 100));
    setClass(g.e, 'warn', !!o.warn);
    setClass(g.e, 'long', String(o.text ?? '').length > 4);
    if (g.n !== v) g.e.setAttribute('aria-valuenow', (g.n = v));
  }
  reset() {
    this.map.clear();
    this.el.replaceChildren();
  }
}

/** Bars for a scene, and how to get out of it. */
export class Bars {
  constructor(G, root) {
    this.G = G;
    this.el = make(`<div class="h-bars" aria-hidden="true"><i class="bar"></i><i class="bar"></i>
      <button type="button" class="bar-skip" tabindex="-1"><svg viewBox="0 0 44 44"><circle class="pr-track" cx="22" cy="22" r="19"/>
      <circle class="pr-fill" cx="22" cy="22" r="19" pathLength="100"/></svg><span></span></button></div>`);
    root.append(this.el);
    this.skip = this.el.querySelector('.bar-skip');
    this.fill = this.el.querySelector('.pr-fill');
    this.say = this.el.querySelector('.bar-skip span');
    const press = (on) => (e) => {
      e.preventDefault();
      G.input.press('skip', on, 'bars');
    };
    this.skip.addEventListener('pointerdown', press(true));
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) this.skip.addEventListener(t, press(false));
  }
  set(on, skippable) {
    this.on = !!on;
    setClass(this.el, 'on', on);
    setHidden(this.skip, !on || !skippable);
    if (!on) this.G.input.press('skip', false, 'bars');
    this.relabel();
    this.progress(0);
  }
  relabel() {
    setHtml(this.say, this.G.input.device === 'touch' ? 'Hold to skip' : `Hold ${keycap(this.G, 'skip')} to skip`);
  }
  progress(k) {
    setVar(this.fill, 'stroke-dashoffset', String(100 - Math.round(clamp(k) * 100)));
  }
}

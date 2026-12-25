// What people say: subtitles with a face and a name, and the answers you can give.
import { el, esc, make, setClass, setText, setVar, motion } from './dom.js';
import { icon } from './icons.js';
import { keycap } from './keys.js';
import { portrait } from './portraits.js';

const HORNS = new Set(['tannoy']); // speakers rather than people
const LEAST = 0.8; // speech is never set smaller than this, whatever the slot
const LEAST_ASK = 0.86; // nor answers, which have to be read and hit

export class Captions {
  constructor(G, root) {
    this.G = G;
    this.el = el('div', { class: 'h-talk' });
    this.ask = el('div', { class: 'h-choice', role: 'group', 'aria-label': 'Your answer', hidden: true });
    this.cap = make(`
      <div class="cap pl" hidden>
        <div class="cap-face"><canvas></canvas><span class="cap-sign"></span></div>
        <div class="cap-body"><div class="cap-top"><b class="cap-who"></b><span class="cap-via">by wireless</span></div><p class="cap-line"></p></div>
      </div>`);
    const q = (s) => this.cap.querySelector(s);
    this.face = q('canvas');
    this.sign = q('.cap-sign');
    this.who = q('.cap-who');
    this.line = q('.cap-line');
    this.el.append(this.ask, this.cap);
    root.append(this.el);
    this.size = 1;
    this.held = 0;
  }
  settings(s) {
    this.size = s.subtitles;
    this.el.style.setProperty('--sub', s.subtitles || 1);
    if (!s.subtitles) this.cap.hidden = true;
  }
  /** s: { who, name, color, text, radio, bark } or null */
  subtitle(s) {
    this.now = s;
    if (!s || !this.size) {
      this.cap.hidden = true;
      return;
    }
    this.cap.hidden = false;
    this.cap.style.setProperty('--who', s.color || '#f3ead6');
    setText(this.who, s.name || '');
    // whistles and noises arrive in square brackets and are set apart from words
    this.line.innerHTML = esc(s.text).replace(/\[([^\]]*)\]/g, '<em>$1</em>');
    setClass(this.cap, 'radio', s.radio);
    setClass(this.cap, 'bark', s.bark);
    setClass(this.cap, 'quietly', s.who === 'caesura' || s.who === 'quiet');
    if (!s.bark) this._face(s);
    this.fit();
    const rise = [
      { transform: 'translateY(.35em)', opacity: 0.4 },
      { transform: 'none', opacity: 1 },
    ];
    motion(this.G, this.cap, rise, { duration: 130, easing: 'ease-out' });
  }
  /** Speech has a slot of fixed height. What is too long for it is set smaller, and then without its picture, so that it
   *  never grows over the hint. */
  fit() {
    const room = this.el.clientHeight;
    if (!room || (this.cap.hidden && this.ask.hidden)) return;
    const least = Math.min(1, LEAST / (this.size || 1));
    setClass(this.cap, 'faceless', false);
    if (this._shrink(room, Math.max(least, 0.85))) return;
    setClass(this.cap, 'faceless', true);
    this._shrink(room, least);
  }
  _shrink(room, least) {
    for (let k = 1; ; k = Math.max(least, k - 0.05)) {
      setVar(this.cap, '--fit', k.toFixed(2));
      setVar(this.ask, '--fit', Math.max(LEAST_ASK, k).toFixed(2));
      if (this._height() <= room) return true;
      if (k <= least) return false;
    }
  }
  _height() {
    const both = !this.ask.hidden && !this.cap.hidden;
    return this.ask.offsetHeight + this.cap.offsetHeight + (both ? 0.8 * parseFloat(getComputedStyle(this.el).fontSize) : 0);
  }
  _face(s) {
    if (this.faceOf === s.who) return;
    this.faceOf = s.who;
    let art = null;
    try {
      art = portrait(this.G, s.who);
    } catch (e) {
      console.warn('No portrait for', s.who, e);
    }
    this.face.hidden = !art;
    this.sign.hidden = !!art;
    if (art) {
      const k = 168;
      this.face.width = this.face.height = k;
      const g = this.face.getContext('2d');
      // keep the face's proportions whatever size the painter chose
      const m = Math.min(art.width, art.height);
      g.drawImage(art, (art.width - m) / 2, 0, m, m, 0, 0, k, k);
    } else this.sign.innerHTML = HORNS.has(s.who) ? icon('horn') : esc((s.name || '?').replace(/^The /, '')[0]);
  }

  // ---- answers --------------------------------------------------------------------------------------
  /** c: { prompt, options: [{ id, text }], index } or null. Called again whenever the index moves. */
  choice(c) {
    if (!c) {
      this.asked = null;
      this.ask.hidden = true;
      this.fit();
      return;
    }
    if (this.asked !== c) this._lay(c);
    this.rows.forEach((r, i) => {
      setClass(r, 'on', i === c.index);
      r.setAttribute('aria-pressed', i === c.index);
    });
  }
  _lay(c) {
    this.asked = c;
    this.ask.hidden = false;
    this.ask.replaceChildren(
      el('p', { class: 'ask-prompt', text: c.prompt || '' }),
      ...c.options.map((o, i) =>
        el(
          'button',
          {
            class: 'ask-row pl',
            type: 'button',
            tabindex: '-1',
            // pointerdown, so a tap answers at once and never turns into a look or a shot
            on: { pointerdown: (e) => (e.preventDefault(), this._pick(c, i)), pointerenter: (e) => e.pointerType === 'mouse' && this._point(c, i) },
          },
          el('i', { class: 'ask-n', text: String(i + 1) }),
          el('span', { text: o.text }),
        ),
      ),
      el('p', { class: 'ask-how', html: this._how() }),
    );
    this.rows = [...this.ask.querySelectorAll('.ask-row')];
    this.fit();
    const rise = [
      { transform: 'translateY(.8em)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ];
    motion(this.G, this.ask, rise, { duration: 180, easing: 'ease-out' });
  }
  _how() {
    const d = this.G.input.device;
    if (d === 'touch') return 'Touch an answer.';
    if (d === 'pad') return `${keycap(this.G, 'up')} ${keycap(this.G, 'down')} to choose, ${keycap(this.G, 'skip')} to say it.`;
    return `Press its number, or use the wheel and ${keycap(this.G, 'use')}.`;
  }
  relabel() {
    const how = this.ask.querySelector('.ask-how');
    if (how) how.innerHTML = this._how();
  }
  _pick(c, i) {
    if (this.G.talk.choice === c && this.G.state === 'play') this.G.talk.pick(i);
  }
  _point(c, i) {
    if (c.index === i || this.G.talk.choice !== c) return;
    c.index = i;
    this.choice(c);
  }
  /** Dialogue itself listens to keys, numbers and the wheel. Sticks are read here. */
  update(dt) {
    const c = this.asked;
    if (!c || this.G.input.device !== 'pad') return;
    const y = this.G.input.move.y;
    if (Math.abs(y) < 0.55) this.held = 0;
    else if ((this.held -= dt) <= 0) {
      this.held = 0.28;
      const n = c.options.length;
      this._point(c, (c.index + (y < 0 ? 1 : -1) + n) % n);
      this.G.audio?.play?.('tick');
    }
  }
}

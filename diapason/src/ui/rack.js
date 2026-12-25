// Bottom right: what is in your hands. Rounds stand on a brass rail as pins and drop off it as you fire.
// Beside them the pitch key's fork, which fills as it settles, and the clapper pouch.
import { clamp } from '../core/util.js';
import { el, make, setClass, setText, setHtml, setVar, motion } from './dom.js';
import { icon } from './icons.js';
import { keycap } from './keys.js';
import { gunLabel } from './gunstate.js';

const PIPES = 18; // the chorus has no rounds: its rank of pipes fills with heat instead
const FORK = 'M20 6v27a14 14 0 0 0 28 0V6h-7v27a7 7 0 0 1-14 0V6z M30.6 46.4h6.8V62h-6.8z M34 60.6a5.4 5.4 0 1 1 0 10.8 5.4 5.4 0 0 1 0-10.8z';

export class Rack {
  constructor(G, root) {
    this.G = G;
    this.el = el('div', { class: 'h-rack' });
    this.fork = make(`
      <div class="r-disc r-fork">
        <svg viewBox="0 0 68 78" aria-hidden="true">
          <defs><clipPath id="r-fill"><rect class="r-level" x="0" y="0" width="68" height="78"/></clipPath></defs>
          <path class="r-empty" d="${FORK}"/><path class="r-full" d="${FORK}" clip-path="url(#r-fill)"/>
        </svg><i class="r-key"></i>
      </div>`);
    this.pouch = make(`<div class="r-disc r-pouch">${icon('clapper')}<b></b><i class="r-key"></i></div>`);
    this.plate = make(`
      <div class="pl r-plate">
        <div class="r-pins"></div>
        <div class="r-rail"></div>
        <div class="r-foot"><span class="r-name"></span><span class="r-slots"></span></div>
        <div class="r-count"><b></b><span></span></div>
      </div>`);
    this.el.append(this.pouch, this.fork, this.plate);
    root.append(this.el);
    const q = (s) => this.el.querySelector(s);
    this.pins = q('.r-pins');
    this.name = q('.r-name');
    this.slots = q('.r-slots');
    this.count = q('.r-count b');
    this.spare = q('.r-count span');
    this.level = q('.r-level');
    this.forkArt = q('.r-fork svg');
    this.bells = q('.r-pouch b');
    this.keyFork = q('.r-fork .r-key');
    this.keyPouch = q('.r-pouch .r-key');
    this.reset();
  }
  reset() {
    this.gun = undefined;
    this.shown = -1;
    this.ready = true;
    this.n = -1;
    this.relabel();
  }
  relabel() {
    setHtml(this.keyFork, keycap(this.G, 'ring'));
    setHtml(this.keyPouch, keycap(this.G, 'grenade'));
  }
  /** Set out one pin per round for a new gun. */
  _lay(gun) {
    this.gun = gun.name;
    this.size = gun.size;
    this.shown = gun.mag;
    this.warm = -1;
    const n = gun.uses === 'pins' ? Math.min(gun.size, 60) : gun.uses === 'heat' ? PIPES : 0;
    this.per = n ? gun.size / n : 1; // rounds per pin when there are too many to draw
    this.pins.className = `r-pins p-${gun.name}`;
    setVar(this.pins, '--n', n);
    this.pins.replaceChildren(
      ...Array.from({ length: n }, (_, i) => {
        // the chorus carries its rounds as a rank of pipes, tall at the ends
        const u = n > 1 ? Math.abs((i / (n - 1)) * 2 - 1) : 0;
        return el('i', { style: { '--u': u.toFixed(2), '--i': i } });
      }),
    );
    this.list = [...this.pins.children];
    if (gun.uses === 'pins') this.list.forEach((e, i) => setClass(e, 'gone', i >= Math.ceil(gun.mag / this.per)));
    setText(this.name, gun.label);
    setClass(this.plate, 'bare', gun.uses === 'none');
    motion(this.G, this.plate, [{ transform: 'translateY(.5em)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,1.5,.4,1)' });
  }
  update(dt, gun) {
    setClass(this.el, 'away', !gun.up || !gun.name);
    if (gun.name !== this.gun || gun.size !== this.size) this._lay(gun);
    if (gun.uses === 'pins' && gun.mag !== this.shown) this._pins(gun);
    if (gun.uses === 'pins') {
      setText(this.count, String(gun.mag));
      setText(this.spare, gun.endless ? '' : String(gun.spare));
      setClass(this.plate, 'dry', gun.mag === 0);
      setClass(this.plate, 'thin', gun.mag > 0 && gun.mag <= gun.size * 0.25);
    } else {
      setText(this.count, '');
      setText(this.spare, gun.uses === 'heat' ? this._heat(gun) : '');
      setClass(this.plate, 'dry', gun.uses === 'heat' && gun.heat > 0.72);
      setClass(this.plate, 'thin', false);
    }
    this._slots(gun);
    this._fork(gun);
    this.el.hidden || setText(this.bells, String(gun.clappers));
    setClass(this.pouch, 'none', gun.clappers <= 0);
    setClass(this.pouch, 'off', !gun.hasClappers);
  }
  _pins(gun) {
    const was = Math.ceil(this.shown / this.per);
    const now = Math.ceil(gun.mag / this.per);
    const filling = now > was;
    this.shown = gun.mag;
    for (let i = Math.min(was, now); i < Math.max(was, now); i++) {
      const e = this.list[i];
      if (!e) continue;
      // a reload runs along the rail, a shot drops one
      setVar(e, '--d', filling ? `${((i - was) * 260) / Math.max(1, now - was)}ms` : '0ms');
      setClass(e, 'gone', !filling);
    }
  }
  /** Fill the pipes as far as the thing is hot, and say so in a word. */
  _heat(gun) {
    const n = Math.round(gun.heat * PIPES);
    if (n !== this.warm) {
      this.warm = n;
      this.list.forEach((e, i) => setClass(e, 'lit', i < n));
    }
    return gun.winding ? 'Venting' : gun.heat > 0.72 ? 'Hot' : gun.heat > 0.3 ? 'Warm' : 'Cool';
  }
  _slots(gun) {
    const key = gun.list.join() + gun.name;
    if (key === this.slotKey) return;
    this.slotKey = key;
    setHtml(this.slots, gun.list.length > 1 ? gun.list.map((n, i) => `<i class="${n === gun.name ? 'on' : ''}">${i + 1}</i>`).join('') : '');
    this.slots.setAttribute('aria-label', gun.list.map((n) => gunLabel(this.G, n)).join(', '));
  }
  _fork(gun) {
    setClass(this.fork, 'off', !gun.hasRing);
    const v = Math.round(clamp(gun.ring) * 60) / 60;
    if (v !== this.n) {
      this.n = v;
      this.level.setAttribute('y', (74 - 70 * v).toFixed(1));
    }
    const ready = v >= 1;
    setClass(this.fork, 'ready', ready);
    if (ready && !this.ready) {
      this.G.audio?.play?.('ring_ready', { vol: 0.5 });
      motion(
        this.G,
        this.forkArt,
        [0, -2.5, 2.2, -1.6, 1.2, -0.7, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 380, easing: 'linear' },
      );
    }
    this.ready = ready;
  }
}

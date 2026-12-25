// Top centre: a strip of the station's own bearings (deck names, not north and south), the objective's mark on it,
// and the name of a room as you walk into it.
import { wrapAngle } from '../core/util.js';
import { crispCanvas, el, setClass, setText, motion } from './dom.js';
import { bearings } from './station.js';

const VIEW = 1.02; // radians either side of centre on a tape 21 ems long
const BONE = '#f3ead6';
const DIM = '#b8a883';
const BRASS = '#d9a441';
const DEG = Math.PI / 180;

export class Compass {
  constructor(G, root) {
    this.G = G;
    this.el = el('div', { class: 'h-compass' });
    this.strip = el('div', { class: 'pl c-strip' });
    this.cv = crispCanvas(10, 10, 'c-tape');
    this.strip.append(el('i', { class: 'c-lamp' }), this.cv.c, el('i', { class: 'c-lamp' }), el('i', { class: 'c-hand' }));
    this.place = el('div', { class: 'c-place', 'aria-live': 'polite' });
    this.el.append(this.strip, this.place);
    root.append(this.el);
    this.names = [];
    this.marks = []; // [{ yaw, kind }] this frame, filled by the markers
    this.sig = '';
    this.fs = 16;
    G.events.on('alert', (a) => this.alert(a));
  }
  /** wide: length of the tape in ems. A shorter one shows less of the horizon at the same scale. */
  scale(fs, wide = 21) {
    this.fs = fs;
    this.view = (VIEW * wide) / 21;
    this.cv.fit(Math.round(fs * wide), Math.round(fs * 2.1));
    this.sig = '';
  }
  reset() {
    const L = this.G.level;
    this.names = L ? bearings(L.id, L.def.compass) : [];
    this.room = null;
    this.placeT = 0;
    this.marks.length = 0;
    this.sig = '';
    setClass(this.place, 'on', false);
    this.alert('green');
  }
  /** The lamps at either end follow the deck's alert. */
  alert(a) {
    this.el.dataset.alert = a;
  }
  /** Announce a room by name. */
  announce(text) {
    if (!text) return;
    setText(this.place, text);
    setClass(this.place, 'on', true);
    this.placeT = 3.4;
    motion(this.G, this.place, [{ letterSpacing: '.5em' }, { letterSpacing: '.12em' }], { duration: 700, easing: 'cubic-bezier(.1,.8,.2,1)' });
  }
  update(dt) {
    const here = this.G.level?.here;
    if (here && here !== this.room) {
      const label = here.label;
      if (label && label !== this.room?.label) this.announce(label);
      this.room = here;
    }
    if (this.placeT > 0 && (this.placeT -= dt) <= 0) setClass(this.place, 'on', false);
  }
  /** Called when the picture is drawn, once the markers know where they are. */
  draw() {
    const yaw = this.G.player.yaw;
    let sig = `${Math.round(yaw * 500)}`;
    for (const m of this.marks) sig += `,${Math.round(m.yaw * 200)}${m.kind}`;
    if (sig === this.sig) return;
    this.sig = sig;
    const { g, w, h } = this.cv;
    const fs = this.fs;
    const x = (a) => w / 2 - (a / this.view) * (w / 2); // left of you is left on the strip
    this.cv.clear();
    g.fillStyle = DIM;
    const step = 7.5 * DEG;
    const first = Math.ceil((yaw - this.view) / step);
    for (let i = first; i * step < yaw + this.view; i++) {
      const big = i % 6 === 0;
      const mid = i % 2 === 0;
      g.fillRect(Math.round(x(i * step - yaw)), h - (big ? 0.56 : mid ? 0.4 : 0.24) * fs, big ? 2 : 1, h);
    }
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = BONE;
    g.font = `700 ${fs * 0.78}px "Sofia Sans Semi Condensed","Arial Narrow",sans-serif`;
    if ('letterSpacing' in g) g.letterSpacing = `${fs * 0.07}px`;
    for (const n of this.names) {
      const px = x(wrapAngle(n.yaw - yaw));
      const half = g.measureText(n.text).width / 2;
      const room = Math.min(px, w - px) - half; // whole names only: they fade in as they clear the end of the tape
      if (room < fs * 0.2) continue;
      g.globalAlpha = Math.min(1, room / fs);
      g.fillText(n.text, px, h - fs * 1.14);
    }
    g.globalAlpha = 1;
    for (const m of this.marks) this._mark(g, w, h, fs, wrapAngle(m.yaw - yaw), x, m.kind);
  }
  _mark(g, w, h, fs, a, x, kind) {
    const goal = kind === 'goal';
    const r = fs * (goal ? 0.4 : 0.22);
    const out = Math.abs(a) > this.view * 0.95;
    const px = out ? (a > 0 ? r * 1.3 : w - r * 1.3) : x(a);
    const y = h - fs * 0.52;
    g.beginPath();
    if (out) {
      const s = a > 0 ? -1 : 1;
      g.moveTo(px + s * r, y);
      g.lineTo(px - s * r * 0.5, y - r);
      g.lineTo(px - s * r * 0.5, y + r);
    } else if (goal) {
      g.moveTo(px, y - r);
      g.lineTo(px + r, y);
      g.lineTo(px, y + r);
      g.lineTo(px - r, y);
    } else g.arc(px, y, r, 0, 7);
    g.closePath();
    g.lineWidth = fs * 0.22;
    g.strokeStyle = '#17130f';
    g.stroke();
    g.fillStyle = goal ? BRASS : BONE;
    g.fill();
  }
}

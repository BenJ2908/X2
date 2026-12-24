// Health and vest as a wind gauge: the needle is how much wind is left in you, the ring of studs round it is the vest.
import { clamp, damp, Spring } from '../core/util.js';
import { make, setAttr, setClass, setText, motion } from './dom.js';

const FROM = -126; // degrees from straight up at zero
const TO = 126;
const STUDS = 10;
const at = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return `${(60 + r * Math.sin(a)).toFixed(2)} ${(60 - r * Math.cos(a)).toFixed(2)}`;
};
const arc = (r, a, b) => `M${at(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${at(r, b)}`;
const turn = (v) => FROM + (TO - FROM) * clamp(v);

function markup() {
  let ticks = '';
  let bold = '';
  for (let i = 0; i <= 20; i++) {
    const a = turn(i / 20);
    if (i % 5 === 0) bold += `M${at(38.4, a)}L${at(31, a)}`;
    else ticks += `M${at(38.4, a)}L${at(35, a)}`;
  }
  let studs = '';
  const span = (TO - FROM) / STUDS;
  for (let i = 0; i < STUDS; i++) studs += `<path class="d-stud" d="${arc(49.4, FROM + span * i + 1.7, FROM + span * (i + 1) - 1.7)}"/>`;
  return `
    <svg class="h-dial" viewBox="0 0 120 120" role="img" aria-label="Wind and vest">
      <circle class="d-rim" cx="60" cy="60" r="58"/>
      <circle class="d-well" cx="60" cy="60" r="55.4"/>
      <g class="d-studs">${studs}</g>
      <circle class="d-face" cx="60" cy="60" r="43"/>
      <path class="d-low" d="${arc(36.4, FROM, turn(0.25))}"/>
      <path class="d-tick" d="${ticks}"/><path class="d-bold" d="${bold}"/>
      <text class="d-word" x="60" y="46">WIND</text>
      <path class="d-ghost" d="M58.9 60 60 27.5 61.1 60z"/>
      <path class="d-needle" d="M57.7 60 59.5 25.6h1L62.3 60 63 71h-6z"/>
      <circle class="d-hub" cx="60" cy="60" r="5"/><circle class="d-pin" cx="60" cy="60" r="2.1"/>
      <path class="d-window" d="M43.4 74.6h33.2v17.8H43.4z"/>
      <text class="d-num" x="60" y="88.9"></text>
      <path class="d-screw" d="M57.6 108.6h4.8M60 106.2v4.8"/>
    </svg>`;
}

export class Dial {
  constructor(G, root) {
    this.G = G;
    this.el = make(markup());
    root.append(this.el);
    const q = (s) => this.el.querySelector(s);
    this.needle = q('.d-needle');
    this.ghost = q('.d-ghost');
    this.num = q('.d-num');
    this.studs = [...this.el.querySelectorAll('.d-stud')];
    this.spring = new Spring(150, 11, 1);
    this.reset();
  }
  reset() {
    this.lag = 1;
    this.hold = 0;
    this.last = 1;
    this.vest = -1;
    this.spring.set(1);
  }
  /** Knock the instrument itself. */
  jolt(k) {
    motion(
      this.G,
      this.el,
      [
        { transform: 'translate(0,0) rotate(0)' },
        { transform: `translate(${-5 * k}px,${3 * k}px) rotate(${-4 * k}deg)` },
        { transform: `translate(${3 * k}px,${-2 * k}px) rotate(${2.4 * k}deg)` },
        { transform: 'translate(0,0) rotate(0)' },
      ],
      { duration: 260, easing: 'ease-out' },
    );
  }
  update(dt) {
    const P = this.G.player;
    const hp = clamp(P.hp / P.maxHp);
    if (hp < this.last - 0.004) {
      this.hold = 0.55;
      this.jolt(clamp((this.last - hp) * 5, 0.4, 1.4));
    }
    this.last = hp;
    // the thin red hand stays where you were, then follows
    this.hold -= dt;
    if (this.hold <= 0) this.lag = hp > this.lag ? hp : damp(this.lag, hp, 6, dt);
    const s = this.spring;
    s.target = hp;
    s.step(dt);
    const low = hp < 0.3 && hp > 0;
    const shiver = low && !this.G.settings.reduce ? Math.sin(this.G.time * 31) * 0.006 + Math.sin(this.G.time * 47) * 0.004 : 0;
    this._aim(this.needle, s.x + shiver);
    this._aim(this.ghost, Math.max(this.lag, hp));
    setClass(this.ghost, 'on', this.lag > hp + 0.012);
    setText(this.num, String(Math.ceil(P.hp)));
    setClass(this.el, 'low', low);
    const vest = P.maxShield > 0 ? clamp(P.shield / P.maxShield) : 0;
    const n = Math.ceil(vest * STUDS - 0.001);
    if (n !== this.vest) {
      this.studs.forEach((e, i) => setClass(e, 'on', i < n));
      setClass(this.el, 'bare', n === 0);
      this.vest = n;
    }
  }
  _aim(e, v) {
    const deg = Math.round(turn(clamp(v, -0.02, 1.02)) * 5) / 5;
    setAttr(e, 'transform', `rotate(${deg} 60 60)`);
  }
}

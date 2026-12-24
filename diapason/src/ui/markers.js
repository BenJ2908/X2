// Things in the world with a label on the glass: the objective, points of interest, people heard through walls,
// and whoever is starting to wonder about you. Placed when the picture is drawn, after the camera has settled.
import * as THREE from 'three';
import { clamp, damp } from '../core/util.js';
import { crispCanvas, el, make, setClass, setHidden, setHtml, setPlace, setText, setVar } from './dom.js';
import { hasIcon, icon } from './icons.js';

const v = new THREE.Vector3();
const spot = { x: 0, y: 0, off: false, ang: 0, dist: 0, front: true };
const MAX_EARS = 6;
const TEAM_INK = { quiet: '#aebbff', verger: '#ff9f7f', crew: '#f3ead6', player: '#f3ead6' };
const STAMPS = { goal: 'goal', reach: 'goal', use: 'use', fight: 'fork', item: 'card', ally: 'note', danger: 'warn', key: 'key' };

export class Markers {
  constructor(G, root, compass) {
    this.G = G;
    this.compass = compass;
    this.el = el('div', { class: 'h-marks', 'aria-hidden': 'true' });
    root.append(this.el);
    this.map = new Map(); // id -> { fn, o, e: element, ... }
    this.figures = crispCanvas(10, 10, 'h-figures');
    this.figures.c.hidden = true;
    root.append(this.figures.c);
    this.ears = Array.from({ length: MAX_EARS }, () => this._ear());
    this.wary = new Map(); // actor -> { t, spotted }
    this.fs = 16;
    G.events.on('noticed', (e) => this._wary(e, false));
    G.events.on('spotted', (e) => this._wary(e, true));
  }
  scale(fs) {
    this.fs = fs;
  }
  reset() {
    for (const m of this.map.values()) m.e.remove();
    this.map.clear();
    this.wary.clear();
    for (const e of this.ears) setHidden(e, true);
    this.compass.marks.length = 0;
    this.figures.c.hidden = true;
  }
  /** fn returns a point in the world (or null for "not now"). o: { icon, label, kind, compass (default true) } */
  set(id, fn, o = {}) {
    const old = this.map.get(id);
    if (!fn) {
      if (!old) return;
      old.e.remove();
      this.map.delete(id);
      return;
    }
    const kind = o.kind || (id === 'goal' ? 'goal' : 'item');
    if (old) {
      old.fn = fn;
      if (old.kind === kind && old.icon === o.icon && old.label === o.label) return;
      old.e.remove();
    }
    const art = hasIcon(o.icon) ? o.icon : STAMPS[kind] || 'goal';
    const e = make(`
      <div class="mk mk-${kind}">
        <i class="mk-ptr"></i><i class="mk-knob">${icon(art)}</i><b class="mk-d"></b><span class="mk-l"></span>
      </div>`);
    e.querySelector('.mk-l').textContent = o.label || '';
    this.el.append(e);
    this.map.set(id, {
      fn,
      kind,
      icon: o.icon,
      label: o.label,
      onTape: o.compass !== false,
      e,
      ptr: e.querySelector('.mk-ptr'),
      d: e.querySelector('.mk-d'),
      fade: 0,
    });
  }

  /** Where a point falls on the glass. Points off it are held at the edge, in the direction to turn. */
  project(p) {
    const cam = this.G.engine.camera;
    const { cssW: W, cssH: H } = this.G.engine;
    v.set(p.x, p.y, p.z).applyMatrix4(cam.matrixWorldInverse);
    spot.dist = v.length();
    const f = 1 / Math.tan((cam.fov * Math.PI) / 360);
    const front = v.z < -0.05;
    const z = Math.max(0.05, Math.abs(v.z));
    let nx = ((v.x / z) * f) / cam.aspect;
    let ny = (v.y / z) * f;
    if (!front) {
      // behind you: go to the side you would turn to, whatever the height
      nx = (v.x < 0 ? -1 : 1) * 9;
      ny = clamp(ny, -0.5, 0.3) * 9;
    }
    const mx = 1 - (this.fs * 4.2) / W;
    const up = 1 - (this.fs * 9) / H;
    const down = 1 - (this.fs * 11.5) / H;
    const my = ny > 0 ? up : down;
    const s = Math.min(1, mx / Math.max(1e-6, Math.abs(nx)), my / Math.max(1e-6, Math.abs(ny)));
    spot.off = s < 1;
    spot.ang = Math.atan2(nx * W, ny * H); // clockwise from up
    spot.front = front;
    spot.x = (nx * s * 0.5 + 0.5) * W;
    spot.y = (0.5 - ny * s * 0.5) * H;
    return spot;
  }

  draw() {
    const { G } = this;
    const L = G.level;
    const P = G.player;
    if (!L) return;
    const tape = this.compass.marks;
    tape.length = 0;
    for (const [id, m] of this.map) {
      const p = m.fn();
      setHidden(m.e, !p);
      if (!p) continue;
      const s = this.project(p);
      setPlace(m.e, s.x, s.y);
      setClass(m.e, 'off', s.off);
      if (s.off) setVar(m.ptr, '--a', `${Math.round((s.ang * 180) / Math.PI)}deg`);
      const metres = Math.round(s.dist);
      setText(m.d, metres > 2 ? `${metres} m` : '');
      // step out of the way of whatever is being aimed at
      const close = Math.hypot(s.x - G.engine.cssW / 2, s.y - G.engine.cssH / 2) < this.fs * 4.5;
      setClass(m.e, 'shy', close);
      if (m.onTape) tape.push({ yaw: Math.atan2(-(p.x - P.pos.x), -(p.z - P.pos.z)), kind: id === 'goal' ? 'goal' : 'other' });
    }
    this._figures(L);
    this._ears();
  }

  // ---- heard through walls ----------------------------------------------------------------------
  _figures(L) {
    let any = false;
    for (const a of L.actors) if (a.revealed > 0 && !a.down && !a.dead) any = true;
    const c = this.figures;
    if (c.c.hidden === any) c.c.hidden = !any;
    if (!any) return;
    c.fit(this.G.engine.cssW, this.G.engine.cssH);
    c.clear();
    for (const a of L.actors) {
      if (!(a.revealed > 0) || a.down || a.dead) continue;
      const s = this.project({ x: a.pos.x, y: a.pos.y + a.height, z: a.pos.z });
      if (!s.front || s.dist < 0.8) continue;
      const cam = this.G.engine.camera;
      const tall = ((a.height / Math.max(0.4, s.dist)) * this.G.engine.cssH) / (2 * Math.tan((cam.fov * Math.PI) / 360));
      if (s.off && tall < 60) continue;
      drawFigure(c.g, s.x, s.y, Math.max(16, tall), a, Math.min(1, a.revealed / 0.7));
    }
  }

  // ---- wondering about you --------------------------------------------------------------------------
  _ear() {
    const e = make(`<div class="ear" hidden><i class="ear-ptr"></i><i class="ear-art">${icon('ear')}</i><i class="ear-art ear-hot">${icon('ear')}</i></div>`);
    this.el.append(e);
    return e;
  }
  _wary(e, spotted) {
    const a = e?.actor || e;
    if (!a?.pos) return;
    const w = this.wary.get(a) || {};
    w.t = spotted ? 2.4 : 3;
    w.fresh = !w.spotted && spotted;
    w.spotted = spotted;
    this.wary.set(a, w);
    this.G.audio?.play?.(spotted ? 'spotted' : 'noticed', { vol: 0.7 });
  }
  /** How sure someone is, 0..1. */
  _sure(a, w) {
    const k = a.suspicion ?? a.sus;
    return w.spotted ? 1 : typeof k === 'number' ? clamp(k) : 0.5;
  }
  update(dt) {
    for (const [a, w] of this.wary) {
      const k = a.suspicion ?? a.sus;
      w.t -= dt;
      if (a.down || a.dead || (w.t <= 0 && !(k > 0.02 && !w.spotted))) this.wary.delete(a);
      else w.k = damp(w.k ?? 0, this._sure(a, w), 9, dt);
    }
  }
  _ears() {
    let i = 0;
    for (const [a, w] of this.wary) {
      if (i >= MAX_EARS) break;
      const e = this.ears[i++];
      const s = this.project({ x: a.pos.x, y: a.pos.y + a.height + 0.34, z: a.pos.z });
      setHidden(e, false);
      setPlace(e, s.x, s.y);
      setClass(e, 'off', s.off);
      setClass(e, 'sure', w.spotted);
      setVar(e, '--k', (Math.round((w.k || 0) * 20) / 20).toString());
      if (s.off) setVar(e, '--a', `${Math.round((s.ang * 180) / Math.PI)}deg`);
    }
    for (; i < MAX_EARS; i++) setHidden(this.ears[i], true);
  }
}

// ---- figures -----------------------------------------------------------------------------------------
/** A standing person as a printer would cut one: outline and ruled lines, so it never passes for the real thing. */
function drawFigure(g, x, y, h, a, alpha) {
  const ink = TEAM_INK[a.team] || TEAM_INK.crew;
  const low = a.height < 1 || a.fly; // small machines
  const p = new Path2D();
  const X = (u) => x + u * h;
  const Y = (t) => y + t * h;
  if (low) p.ellipse(x, y + h * 0.5, h * 0.55, h * 0.42, 0, 0, 7);
  else {
    const quiet = a.team === 'quiet';
    const skirt = a.team === 'verger' ? 0.17 : 0.11;
    const neck = quiet ? 0.085 : 0.05;
    const r = quiet ? 0.085 : 0.068;
    p.moveTo(X(-neck), Y(0.15));
    p.arc(X(0), Y(0.085), h * r, Math.PI * 0.78, Math.PI * 0.22 + Math.PI * 2);
    p.lineTo(X(neck), Y(0.17));
    p.quadraticCurveTo(X(0.16), Y(0.19), X(0.165), Y(0.27));
    p.lineTo(X(0.15), Y(0.52));
    p.lineTo(X(skirt), Y(0.56));
    p.lineTo(X(a.team === 'verger' ? 0.18 : 0.1), Y(a.team === 'verger' ? 0.76 : 0.98));
    p.lineTo(X(0.02), Y(a.team === 'verger' ? 0.76 : 0.98));
    p.lineTo(X(0), Y(0.6));
    p.lineTo(X(-0.02), Y(a.team === 'verger' ? 0.76 : 0.98));
    p.lineTo(X(a.team === 'verger' ? -0.18 : -0.1), Y(a.team === 'verger' ? 0.76 : 0.98));
    p.lineTo(X(-skirt), Y(0.56));
    p.lineTo(X(-0.15), Y(0.52));
    p.lineTo(X(-0.165), Y(0.27));
    p.quadraticCurveTo(X(-0.16), Y(0.19), X(-neck), Y(0.17));
    p.closePath();
  }
  g.save();
  g.globalAlpha = alpha * 0.55;
  g.lineJoin = 'round';
  g.lineWidth = 4;
  g.strokeStyle = '#17130f';
  g.stroke(p);
  g.globalAlpha = alpha;
  g.lineWidth = 1.6;
  g.strokeStyle = ink;
  g.stroke(p);
  if (a.team === 'verger' && !low) for (const u of [-0.028, 0, 0.028]) strokeLine(g, X(u), Y(0.012), X(u), Y(u ? -0.03 : -0.05), Math.max(1.4, h * 0.012));
  g.clip(p);
  g.lineWidth = 1;
  g.beginPath();
  const gap = clamp(h / 34, 3, 7);
  for (let k = Math.ceil((y - h * 0.1) / gap) * gap; k < y + h; k += gap) {
    g.moveTo(x - h, k);
    g.lineTo(x + h, k);
  }
  g.stroke();
  g.restore();
}
function strokeLine(g, x1, y1, x2, y2, w) {
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}

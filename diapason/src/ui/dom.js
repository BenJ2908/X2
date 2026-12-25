// Small helpers for building the interface out of plain elements, and for touching them only when something changed.
import { esc } from '../core/util.js';

export { esc };

/** el('div', { class, text, html, style:{'--x':1}, on:{click}, ...attributes }, ...children) */
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'on') for (const [type, fn] of Object.entries(v)) e.addEventListener(type, fn);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
  return e;
}

/** First element of a piece of markup we wrote ourselves. Text that comes from elsewhere goes through esc() first. */
export function make(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

// ---- writers that remember what they wrote ------------------------------------------------------
export function setText(e, v) {
  if (e._text !== v) e.textContent = e._text = v;
}
export function setHtml(e, v) {
  if (e._html !== v) e.innerHTML = e._html = v;
}
export function setClass(e, name, on) {
  const m = e._class || (e._class = {});
  on = !!on;
  if (m[name] === on) return;
  m[name] = on;
  e.classList.toggle(name, on);
}
export function setVar(e, name, v) {
  const m = e._vars || (e._vars = {});
  if (m[name] === v) return;
  m[name] = v;
  e.style.setProperty(name, v);
}
export function setAttr(e, name, v) {
  const m = e._attrs || (e._attrs = {});
  if (m[name] === v) return;
  m[name] = v;
  e.setAttribute(name, v);
}
export function setHidden(e, on) {
  on = !!on;
  if (e._hidden === on) return;
  e._hidden = on;
  e.hidden = on;
}
/** Position by transform, in whole tenths of a pixel so a still camera writes nothing. */
export function setPlace(e, x, y, extra = '') {
  const t = `translate(${Math.round(x * 10) / 10}px, ${Math.round(y * 10) / 10}px)${extra}`;
  if (e._place === t) return;
  e._place = t;
  e.style.transform = t;
}

/** Play a one-off movement. Skipped entirely under reduced motion. */
export function motion(G, e, frames, o) {
  // an element animated before it is on the page can be left stuck on the first frame
  if (G.settings.reduce || !e.animate || !e.isConnected) return null;
  return e.animate(frames, o);
}

/** Canvas that stays sharp on dense screens. Returns { c, g, w, h, k } and re-sizes itself through fit(w, h). */
export function crispCanvas(w, h, cls = '') {
  const c = document.createElement('canvas');
  if (cls) c.className = cls;
  c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d');
  const o = {
    c,
    g,
    w: 0,
    h: 0,
    k: 1,
    fit(W, H) {
      const k = Math.min(2.5, Math.max(1, devicePixelRatio || 1));
      if (W === o.w && H === o.h && k === o.k) return false;
      Object.assign(o, { w: W, h: H, k });
      c.width = Math.max(1, Math.round(W * k));
      c.height = Math.max(1, Math.round(H * k));
      c.style.width = `${W}px`;
      c.style.height = `${H}px`;
      return true;
    },
    clear() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.setTransform(o.k, 0, 0, o.k, 0, 0);
    },
  };
  o.fit(w, h);
  return o;
}

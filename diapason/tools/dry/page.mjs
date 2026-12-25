// As much of a browser as the game needs to run its rules: elements that remember what is written on them, and nothing to look at.
// For tools/dry.mjs.
export function anything() {
  const f = function () {};
  const p = new Proxy(f, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === 'then') return undefined;
      if (k === Symbol.iterator) return function* () {};
      if (k === 'width' || k === 'height' || k === 'length') return t[k] || 0;
      if (k === 'data') return (t.data ||= new Uint8ClampedArray(4));
      return k in t && k !== 'prototype' && k !== 'name' && k !== 'arguments' && k !== 'caller' ? t[k] : p;
    },
    set(t, k, v) { try { t[k] = v; } catch {} return true; },
    apply: () => p, construct: () => p,
  });
  return p;
}
class Ctx {
  constructor(c) { this.canvas = c; return new Proxy(this, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) : /^create|^get(ImageData|Transform)/.test(String(k)) ? (a, b, w, h) => (k === 'getImageData' ? { data: new Uint8ClampedArray((w || 1) * (h || 1) * 4), width: w, height: h } : k === 'createImageData' ? { data: new Uint8ClampedArray((a || 1) * (b || 1) * 4), width: a, height: b } : { addColorStop() {}, setTransform() {}, a: 1, d: 1 }) : () => undefined), set: (t, k, v) => ((t[k] = v), true) }); }
}
class List extends Set {
  toggle(k, on = !this.has(k)) { on ? this.add(k) : this.delete(k); return on; }
  add(...k) { k.forEach((x) => super.add(x)); return this; }
  remove(...k) { k.forEach((x) => super.delete(x)); }
  contains(k) { return this.has(k); }
}
const styles = () => new Proxy({ setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; }, getPropertyValue(k) { return this[k] || ''; } }, { get: (t, k) => (k in t ? t[k] : ''), set: (t, k, v) => ((t[k] = v), true) });
const VOID = new Set(['br', 'img', 'input', 'hr', 'path', 'circle', 'ellipse', 'line', 'rect', 'use', 'stop', 'polyline', 'polygon', 'meta', 'link']);
/** Enough HTML for what the game writes: tags, attributes, text. */
function parse(html, into) {
  const re = /<!--[^]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
  let at = into;
  for (let m; (m = re.exec(html)); ) {
    if (m[1]) {
      let e = at;
      while (e && e !== into && e.tagName !== m[1].toUpperCase()) e = e.parentNode;
      if (e && e !== into) at = e.parentNode;
    } else if (m[2]) {
      const e = new El(m[2]);
      for (const a of m[3].matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        const v = a[2] ?? a[3] ?? a[4] ?? '';
        if (a[1] === 'class') e.className = v;
        else if (a[1] === 'id') e.id = v;
        else if (a[1] === 'hidden') e.hidden = true;
        else if (a[1].startsWith('data-')) e.dataset[a[1].slice(5).replace(/-(.)/g, (q, c) => c.toUpperCase())] = v;
        e.attrs[a[1]] = v;
      }
      at.append(e);
      if (!m[4] && !VOID.has(m[2])) at = e;
    } else if (m[5]?.trim()) at.words = (at.words || '') + m[5];
  }
}
/** One part of a selector ('.a.b', 'button[x="y"]', '#id'), without spaces in it. */
function fits(e, part) {
  const m = /^([a-zA-Z*][\w-]*)?(.*)$/.exec(part);
  if (m[1] && m[1] !== '*' && e.tagName !== m[1].toUpperCase()) return false;
  for (const q of m[2].match(/[.#][\w-]+|\[[^\]]+\]|:[\w-]+(\([^)]*\))?/g) || []) {
    if (q[0] === '.' && !e.classList.has(q.slice(1))) return false;
    if (q[0] === '#' && e.id !== q.slice(1)) return false;
    if (q[0] === '[') {
      const [k, v] = q.slice(1, -1).split('=');
      if (!(k in e.attrs) || (v !== undefined && e.attrs[k] !== v.replace(/^["']|["']$/g, ''))) return false;
    }
    if (q.startsWith(':not(') && fits(e, q.slice(5, -1))) return false;
  }
  return true;
}
const inside = (root, out = []) => {
  for (const c of root.children) if (c instanceof El) (out.push(c), inside(c, out));
  return out;
};
const find = (root, sel) =>
  inside(root).filter((e) =>
    sel.split(',').some((one) => {
      const parts = one.trim().split(/\s*>\s*|\s+/);
      if (!fits(e, parts.pop())) return false;
      let up = e.parentNode;
      while (parts.length) {
        const want = parts.pop();
        while (up && !fits(up, want)) up = up.parentNode;
        if (!up) return false;
        up = up.parentNode;
      }
      return true;
    }),
  );
export class El extends EventTarget {
  constructor(tag = 'div') {
    super();
    Object.assign(this, { tagName: tag.toUpperCase(), nodeName: tag.toUpperCase(), children: [], attrs: {}, dataset: {}, parentNode: null, textContent: '', hidden: false, value: '', id: '', clientWidth: 960, clientHeight: 540, offsetWidth: 100, offsetHeight: 40, scrollTop: 0, scrollHeight: 100, width: 300, height: 150, isConnected: true });
    if (tag === 'template') {
      const me = this;
      this.content = {
        get firstElementChild() {
          return me.children[0] || (me.made ||= new El('div'));
        },
        get children() {
          return me.children;
        },
        querySelector: (q) => me.querySelector(q),
        querySelectorAll: (q) => me.querySelectorAll(q),
        cloneNode: () => me.cloneNode().content,
      };
    }
    this.classList = new List(); this.style = styles(); this.q = new Map();
  }
  get innerHTML() { return this.html || ''; }
  set innerHTML(h) { this.html = String(h); this.children = []; this.q?.clear(); this.words = ''; parse(this.html, this); }
  get className() { return [...this.classList].join(' '); } set className(s) { this.classList.clear(); String(s).split(/\s+/).filter(Boolean).forEach((k) => this.classList.add(k)); }
  get childNodes() { return this.children; } get firstChild() { return this.children[0] || null; } get lastChild() { return this.children.at(-1) || null; } get firstElementChild() { if (!this.children.length && !this.lazy) { this.lazy = true; this.append(new El('div')); } return this.firstChild; } get lastElementChild() { return this.lastChild; } get childElementCount() { return this.children.length; }
  get parentElement() { return this.parentNode; } get nextSibling() { return null; } get nextElementSibling() { return null; } get previousElementSibling() { return null; }
  append(...a) { for (const c of a) { if (c instanceof El) { c.remove(); c.parentNode = this; } this.children.push(c); } }
  prepend(...a) { for (const c of a) if (c instanceof El) { c.remove(); c.parentNode = this; } this.children.unshift(...a); }
  appendChild(c) { this.append(c); return c; } insertBefore(c) { this.append(c); return c; } insertAdjacentHTML() {} insertAdjacentElement(w, c) { this.append(c); return c; }
  remove() { const p = this.parentNode; if (p) p.children = p.children.filter((c) => c !== this); this.parentNode = null; }
  removeChild(c) { c.remove?.(); return c; } replaceChildren(...a) { this.children = []; this.append(...a); } replaceWith() {} contains() { return false; }
  querySelector(s) { let e = find(this, s)[0] || this.q.get(s); if (!e) { e = new El('div'); e.parentNode = this; this.q.set(s, e); } return e; }
  querySelectorAll(s) { return find(this, s); } getAnimations() { return []; } getElementsByClassName() { return []; } getElementsByTagName() { return []; } closest() { return this; } matches() { return false; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; } toggleAttribute() {}
  getBoundingClientRect() { return { x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 40, width: 100, height: 40 }; }
  getContext(k) { return k === '2d' ? (this.ctx ||= new Ctx(this)) : anything(); }
  animate() { return { finished: Promise.resolve(), cancel() {}, play() {}, pause() {}, finish() {}, onfinish: null, addEventListener() {} }; }
  getTotalLength() { return 100; } getPointAtLength() { return { x: 0, y: 0 }; } getBBox() { return { x: 0, y: 0, width: 10, height: 10 }; }
  focus() {} blur() {} click() {} scrollIntoView() {} scrollTo() {} requestPointerLock() { return Promise.resolve(); } setPointerCapture() {} releasePointerCapture() {} cloneNode() { const e = new El(this.tagName.toLowerCase()); if (this.html) e.innerHTML = this.html; e.className = this.className; return e; } toDataURL() { return ''; } toBlob(f) { f(null); }
  transferControlToOffscreen() { return this; }
}
const store = new Map();
const g = globalThis;
g.window = g; g.self = g;
g.document = Object.assign(new El('document'), { createElement: (t) => new El(t), createElementNS: (n, t) => new El(t), createTextNode: (t) => { const e = new El('#text'); e.textContent = t; return e; }, createDocumentFragment: () => new El('fragment'), getElementById: (id) => document.querySelector('#' + id), body: new El('body'), head: new El('head'), documentElement: new El('html'), hidden: false, visibilityState: 'visible', fonts: { load: async () => [], ready: Promise.resolve(), add() {}, check: () => true }, pointerLockElement: null, exitPointerLock() {}, activeElement: null, hasFocus: () => true });
const win = new EventTarget();
g.addEventListener = win.addEventListener.bind(win); g.removeEventListener = win.removeEventListener.bind(win); g.dispatchEvent = win.dispatchEvent.bind(win);
g.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear(), key: () => null, length: 0 };
g.sessionStorage = g.localStorage;
g.location = new URL('http://dry.run/index.html');
Object.defineProperty(g, 'navigator', { value: { userAgent: 'dry', language: 'en', languages: ['en'], hardwareConcurrency: 1, maxTouchPoints: 0, getGamepads: () => [], deviceMemory: 8, platform: 'x', mediaDevices: null, vibrate() {} }, configurable: true, writable: true });
g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
g.innerWidth = 960; g.innerHeight = 540; g.devicePixelRatio = 1; g.screen = { width: 960, height: 540, orientation: {} };
g.requestAnimationFrame = (f) => setImmediate(() => f(performance.now())); g.cancelAnimationFrame = (h) => clearImmediate(h);
g.requestIdleCallback = (f) => setImmediate(() => f({ timeRemaining: () => 5, didTimeout: false }));
g.HTMLElement = El; g.HTMLCanvasElement = El; g.Element = El; g.Node = El; g.Image = class extends El { constructor() { super('img'); this.complete = true; } decode() { return Promise.resolve(); } };
g.OffscreenCanvas = class extends El { constructor(w, h) { super('canvas'); this.width = w; this.height = h; } convertToBlob() { return Promise.resolve(null); } transferToImageBitmap() { return {}; } };
g.ImageData ||= class { constructor(a, b, c) { if (typeof a === 'number') { this.width = a; this.height = b; this.data = new Uint8ClampedArray(a * b * 4); } else { this.data = a; this.width = b; this.height = c; } } };
g.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
g.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; g.IntersectionObserver = g.ResizeObserver; g.MutationObserver = g.ResizeObserver;
g.getComputedStyle = () => styles(); g.alert = g.confirm = g.prompt = () => {}; g.scrollTo = () => {};
g.speechSynthesis = { getVoices: () => [], speak() {}, cancel() {}, addEventListener() {} };
for (const k of ['PointerEvent', 'KeyboardEvent', 'MouseEvent', 'TouchEvent', 'WheelEvent']) g[k] ||= class extends Event {};

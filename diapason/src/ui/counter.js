// A sheet of paper held up in front of you while the world goes on behind it: Pell's counter, the duty board, the notices.
//
//   await atCounter(S, { screen: (M, done) => sheet({ ... }), view: { eye: [x, y, z], at: [x, y, z], fov } })
//
// The mouse is free, the game is not on a break, and Esc puts the paper down instead of pausing. Resolves with whatever the
// screen gave to done(), or null. It is an ordinary mode (see Game.runMode), so nobody walks off or shoots meanwhile.
import * as THREE from 'three';
import { MODES } from '../levels/index.js';
import { clamp, smooth } from '../core/util.js';
import { el, esc, make } from './dom.js';

const EASE = 0.45; // seconds for the look towards the counter, and back

/** A look from where you are standing to somewhere else, and back again. view: { eye, at, fov } or null for none at all. */
export class Glide {
  constructor(G, view) {
    const cam = (this.cam = G.engine.camera);
    this.still = !!G.settings.reduce;
    this.from = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov };
    this.to = view && aim(view);
    this.k = 0;
    this.dir = 1;
  }
  back() {
    this.dir = -1;
    if (!this.to || this.still) this.k = 0; // the game puts the camera back on your shoulders by itself
  }
  update(dt) {
    const { cam, from, to } = this;
    if (!to) return;
    this.k = clamp(this.k + (this.dir * dt) / EASE);
    const t = this.still ? (this.dir > 0 ? 1 : 0) : smooth(this.k);
    cam.position.lerpVectors(from.p, to.p, t);
    cam.quaternion.slerpQuaternions(from.q, to.q, t);
    cam.fov = from.fov + (to.fov - from.fov) * t;
    cam.updateProjectionMatrix();
  }
}

const mode = {
  create(G, L, o) {
    const M = G.menus;
    let ok;
    const done = new Promise((r) => (ok = r));
    const look = new Glide(G, o.view);
    let out = null; // { v } once the paper is down
    let over = false;
    const end = (v) => {
      if (over) return;
      over = true;
      ok(v);
    };
    const finish = (v = null) => {
      if (out) return;
      out = { v };
      M.close();
      G.input.capture();
      look.back();
      if (look.k === 0) end(v);
    };
    const s = o.screen(M, finish);
    const close = s.onClose;
    s.onBack ||= () => finish(null);
    // the pause form throws the paper away: then there is nothing to come back to
    s.onClose = () => {
      close?.();
      if (!out) end(null);
    };
    const esc_ = (e) => {
      if (e.code !== 'Escape' || G.state !== 'play' || M.top !== s) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) M.back();
    };
    addEventListener('keydown', esc_, true);
    M.show(s);
    G.input.clear();
    G.hud.show(false); // the paper is in front of it
    return {
      done,
      lock: false,
      hideHands: true,
      screen: s,
      finish,
      update(dt) {
        look.update(dt);
        if (out && look.k === 0) end(out.v);
      },
      /** The robot reads for a moment and puts it down. */
      auto(dt) {
        this.t = (this.t || 0) + dt;
        if (this.t > 1) finish(null);
      },
      dispose() {
        removeEventListener('keydown', esc_, true);
        if (M.top === s) M.close();
        G.hud.show(true);
        end(null);
      },
    };
  },
};
/** Not in the list of modes the levels know: it belongs to the interface, and there is nothing to fetch. */
MODES.counter = () => Promise.resolve(mode);

export const atCounter = (S, o) => S.mode('counter', o);

function aim(v) {
  const c = new THREE.PerspectiveCamera();
  c.position.fromArray(v.eye);
  c.lookAt(...v.at);
  return { p: c.position.clone(), q: c.quaternion.clone(), fov: v.fov || 55 };
}

// ---- the paper -------------------------------------------------------------------------------------------------------
/**
 * One sheet. o: { name, title, sub, side: 'right' | 'middle', cls, body: element, foot: [button], note }
 * Returns a screen for Menus.show().
 */
export function sheet(o) {
  style();
  const page = make(`
    <div class="ct ${o.side === 'middle' ? 'mid' : 'right'}">
      <section class="ct-sheet ${o.cls || ''}" role="dialog" aria-label="${esc(o.title)}">
        <header class="ct-head"><h2>${esc(o.title)}</h2>${o.sub ? `<p>${esc(o.sub)}</p>` : ''}</header>
        <div class="ct-body scroll"></div>
        <footer class="ct-foot"></footer>
      </section>
    </div>`);
  page.querySelector('.ct-body').append(...[o.body].flat().filter(Boolean));
  page.querySelector('.ct-foot').append(...(o.foot || []).filter(Boolean), ...(o.note ? [el('p', { class: 'ct-note', text: o.note })] : []));
  return {
    name: o.name || 'counter',
    el: page,
    scroller: page.querySelector('.ct-body'),
    first: o.first || (() => page.querySelector('button:not([disabled])')),
  };
}
/**
 * A line of help along the bottom while your hands are busy, with a way out of it. Returns the element.
 * `words`: one list for each way of playing, { mouse, touch, pad }. `also`: { text, go }, one more button, for fingers.
 */
export function strip(G, words, way, go, also) {
  style();
  const { device } = G.input;
  const says = (words[device] || words.mouse).map((w) => el('span', { text: w }));
  const e = el('div', { class: 'ct-strip' }, ...says, ...(also && device === 'touch' ? [leave(also.text, also.go)] : []), leave(way, go));
  document.body.append(e);
  return e;
}
/** A plain button for the foot of a sheet. */
export const leave = (text, go) => el('button', { type: 'button', class: 'ct-leave', text, on: { click: go } });

let sheeted = false;
function style() {
  if (sheeted) return;
  sheeted = true;
  document.head.append(el('style', { text: CSS }));
}
const CSS = `
.ct { position: absolute; inset: 0; display: flex; align-items: stretch; pointer-events: none;
  padding: calc(1.1em + var(--st, 0px)) calc(1.2em + var(--sr, 0px)) calc(1.1em + var(--sb, 0px)) calc(1.2em + var(--sl, 0px)); }
.ct.right { justify-content: flex-end; background: linear-gradient(90deg, transparent 34%, rgb(23 19 15 / .5) 74%); }
.ct.mid { justify-content: center; align-items: center; background: rgb(23 19 15 / .46); }
.ct-sheet { pointer-events: auto; display: flex; flex-direction: column; min-height: 0; max-height: 100%; width: min(38em, 60vw);
  background: var(--bone); color: var(--ink); border: 1px solid var(--ink); outline: 3px solid var(--bone); box-shadow: 0 .5em 2em rgb(0 0 0 / .45); }
.ct.mid .ct-sheet { width: min(52em, 100%); }
.ct-head { padding: .85em 1.2em .55em; border-bottom: 3px double var(--ink); 
  display: grid; grid-template-columns: 1fr auto; gap: 0 1em; align-items: end; }
.ct-head h2 { font-size: 2.05em; text-wrap: balance; }
.ct-head p { font-weight: 600; color: var(--dim-p); padding-bottom: .2em; text-align: right; }
.ct-body { flex: 1 1 auto; min-height: 0; padding: .25em 1.2em .5em; }
.ct-foot { display: flex; align-items: center; gap: 1em; padding: .55em 1.2em .75em; border-top: 1px solid var(--line-p); }
.ct-note { color: var(--dim-p); font-size: .86em; line-height: 1.25; margin-left: auto; text-align: right; text-wrap: balance; }
.ct button { font: inherit; color: inherit; background: none; border: 0; text-align: left; cursor: pointer; border-radius: 0; }
.ct-leave { min-height: 44px; padding: .3em 1.1em !important; border: 2px solid var(--ink) !important;
  font: 400 1.12em/1.1 var(--title) !important; white-space: nowrap; }
.ct-leave:focus-visible, .menu .ct-leave:focus { background: var(--ink) !important; color: var(--bone) !important; }
/* Pell's list */
.ct-say { min-height: 3.3em; display: flex; align-items: center; gap: .8em; font-size: 1.08em; line-height: 1.3; font-weight: 600; text-wrap: pretty;
  border-bottom: 1px solid var(--line-p); padding: .4em 0; }
.ct-say::before { content: ''; flex: none; width: .5em; align-self: stretch; background: var(--oxide); }
.ct-row { width: 100%; display: grid !important; grid-template-columns: 1fr auto auto; gap: 0 1em; align-items: center; min-height: max(3.15em, 46px);
  padding: .36em .6em !important; border-bottom: 1px solid var(--line-p) !important; }
.ct-row b { display: block; font: 400 1.2em/1.12 var(--title); }
.ct-row small { display: block; font-size: .92em; line-height: 1.24; color: var(--dim-p); text-wrap: pretty; }
.ct-row:focus { background: var(--ink); color: var(--bone); }
.ct-row:focus small { color: var(--dim); }
.ct-row[disabled] { cursor: default; opacity: .62; }
.ct-pips { display: flex; gap: .28em; }
.ct-pips i { width: .74em; height: .74em; border: 2px solid currentColor; border-radius: 50%; }
.ct-pips i.on { background: var(--brass); }
.ct-price { min-width: 4.6em; text-align: right; font: 400 1.42em/1 var(--title); }
.ct-price small { font: 600 .56em/1 var(--text); color: inherit; }
.ct-row.poor .ct-price { color: var(--oxide-p); }
.ct-row.poor:focus .ct-price { color: var(--oxide-ink); }
.ct-row.just { animation: ct-just .5s; }
@keyframes ct-just { 30% { background: var(--brass); color: var(--ink); } }
/* cards on a board */
.ct-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(19em, 100%), 1fr)); gap: .8em; padding: .6em 0; }
.ct-card { display: flex !important; flex-direction: column; gap: .3em; min-height: 9.4em; 
  padding: .8em 1em !important; border: 2px solid var(--ink) !important; }
.ct-card b { font: 400 1.5em/1.05 var(--title); display: flex; justify-content: space-between; align-items: center; gap: .6em; }
.ct-card b .ct-pips { font-size: .62em; flex: none; }
.ct-card[disabled] .ct-pips { opacity: .35; }
.ct-card span { font-weight: 600; line-height: 1.26; }
.ct-card small { color: var(--dim-p); line-height: 1.26; text-wrap: pretty; }
.ct-card em { margin-top: auto; padding-top: .4em; font-style: normal; font-weight: 700; display: flex; justify-content: space-between; gap: 1em; }
.ct-card:focus { background: var(--ink); color: var(--bone); }
.ct-card:focus small { color: var(--dim); }
.ct-card[disabled] { cursor: default; border-style: dashed !important; border-color: var(--line-p) !important; color: var(--dim-p); }
.ct-card[disabled] b { color: var(--ink); }
/* something to read */
.ct-paper { max-width: 34em; margin: 0 auto; padding: .7em 0 1em; font-size: 1.16em; line-height: 1.5; }
.ct-paper h3 { font: 400 1.7em/1.1 var(--title); margin-bottom: .45em; text-wrap: balance; }
.ct-paper p { margin-bottom: .6em; text-wrap: pretty; }
.ct-paper dl { display: grid; grid-template-columns: 1fr auto; gap: .25em 1em; }
.ct-paper dt { border-bottom: 1px dotted var(--line-p); }
.ct-paper dd { font-weight: 700; text-align: right; border-bottom: 1px dotted var(--line-p); }
.ct-turn { display: flex; align-items: center; gap: .7em; }
.ct-turn span { min-width: 5.4em; text-align: center; font-weight: 600; }
.ct-strip { position: fixed; left: 50%; bottom: calc(1.1em + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); z-index: 6;
  display: flex; align-items: center;  gap: 0 1.3em; width: max-content; max-width: calc(100% - 2em); padding: .3em .35em .3em 1.1em;
  background: var(--ink); color: var(--bone); border: 1px solid var(--brass);
  font: 500 clamp(14px, min(2vh, 1.5vw), 21px)/1.25 var(--text); }
.ct-strip span + span { border-left: 1px solid var(--line); padding-left: 1.3em; }
.ct-strip button { background: var(--brass); color: var(--ink); cursor: pointer; border-color: var(--brass) !important; }
.ct-strip button:focus { background: var(--bone) !important; color: var(--ink) !important; }
@media (max-width: 760px) { .ct.right .ct-sheet { width: min(38em, 78vw); } }
@media (max-width: 620px) { .ct.right { align-items: flex-end; } .ct.right .ct-sheet { width: 100%; max-height: 72%; } }
@media (max-width: 480px) {
  .ct-foot { flex-wrap: wrap; gap: .5em 1em; }
  .ct-turn { flex: 1 0 100%; order: -1; justify-content: space-between; }
  .ct-row { grid-template-columns: 1fr auto; }
  .ct-row > span:first-child { grid-row: 1 / 3; }
  .ct-row .ct-pips { grid-area: 1 / 2; place-self: end; }
  .ct-row .ct-price { grid-area: 2 / 2; align-self: start; }
}
@media (prefers-reduced-motion: reduce) { .ct-row.just { animation: none; } }
`;

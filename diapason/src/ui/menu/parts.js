// The furniture every menu is made of: drawstops on a jamb, paper forms on the desk, stubs to tear off.
import { el, esc, make } from '../dom.js';
import { emblem } from '../icons.js';

/** A drawstop: ivory knob on a brass rod, a name, and one line about it. o: { pitch, label, line, go, quiet } */
export function stop(o) {
  const e = make(`
    <button type="button" class="stop ${o.quiet ? 'quiet' : ''}">
      <i class="st-art" aria-hidden="true"><i class="st-rod"></i><i class="st-knob">${esc(o.pitch)}</i></i>
      <span class="st-say"><b>${esc(o.label)}</b>${o.line ? `<small>${esc(o.line)}</small>` : ''}</span>
    </button>`);
  e.addEventListener('click', o.go);
  return e;
}

const screws = '<i class="scr"></i>'.repeat(4);
/** A panel of drawstops. o: { title, say, rows: [stop options], foot } */
export function jamb(o) {
  const e = make(`
    <div class="pl jamb-panel">${screws}
      <header class="jp-head">${emblem()}<div><h2>${esc(o.title)}</h2>${o.say ? `<p>${esc(o.say)}</p>` : ''}</div></header>
      <div class="jp-rows"></div>
    </div>`);
  e.querySelector('.jp-rows').append(...o.rows.filter(Boolean).map(stop));
  if (o.foot) e.append(el('p', { class: 'jp-foot', text: o.foot }));
  return e;
}

/**
 * A stub at the foot of a form. The first one on a form is the thing you came to do.
 * o: { label, line, go, main }
 */
export function stub(o) {
  const e = make(
    `<button type="button" class="stub ${o.main ? 'main' : ''}"><b>${esc(o.label)}</b>${o.line ? `<small>${esc(o.line)}</small>` : ''}</button>`,
  );
  e.addEventListener('click', o.go);
  return e;
}

/** Letterhead. o: { form, title, sub } */
export const letterhead = (o) => `
  <header class="sh-head">${emblem()}
    <div class="sh-name"><p class="sh-org">The Unison. Yoke Station, Ottava</p><h2>${esc(o.title)}</h2></div>
    <p class="sh-form"><b>Form ${esc(o.form)}</b>${o.sub ? `<span>${esc(o.sub)}</span>` : ''}</p>
  </header>`;

/**
 * A form lying on the desk. o: { form, title, sub, cls, body: element or markup, stubs: [stub options], note: small print }
 * Returns the whole screen; the body is at .sh-body.
 */
export function form(o) {
  const e = make(`
    <div class="desk"><i class="dk-line"></i>
      <section class="sheet ${o.cls || ''}" role="dialog" aria-label="${esc(o.title)}">${letterhead(o)}<div class="sh-body"></div></section>
    </div>`);
  const body = e.querySelector('.sh-body');
  if (typeof o.body === 'string') body.innerHTML = o.body;
  else if (o.body) body.append(o.body);
  if (o.stubs?.length) e.querySelector('.sheet').append(stubs(o.stubs, o.note));
  return e;
}
export const stubs = (list, note) =>
  el('footer', { class: 'stubs' }, ...list.filter(Boolean).map(stub), note ? el('p', { class: 'stub-note', text: note }) : null);

/** One line of a ledger: a label, dots, a figure. */
export const entry = (label, value, cls = '') =>
  `<div class="entry ${cls}"><dt>${esc(label)}</dt><i aria-hidden="true"></i><dd>${esc(value)}</dd></div>`;

export const clock = (sec) => {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const two = (v) => String(v).padStart(2, '0');
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
};
export const percent = (v) => `${Math.round(v * 100)}%`;
/** Scrip as Accounts writes it. */
export const scrip = (v) => (Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(2));

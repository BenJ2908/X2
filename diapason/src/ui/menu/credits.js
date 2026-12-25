// The programme. It rolls by itself; a wheel, a thumb or the arrow keys take over for a while.
import { el, esc, make } from '../dom.js';
import { emblem } from '../icons.js';
import { CREDITS, LAST_LINES, LAST_WORDS } from '../words.js';
import { stub } from './parts.js';
import { vignetteSvg } from './vignettes.js';

const PICTURES = ['w5', 'hub', 'w1', 'w7', 'w6'];
const PACE = 2.1; // ems a second

function section(c, i) {
  const pairs = (c.pairs || []).map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
  return `
    <section>${c.h ? `<h3>${esc(c.h)}</h3>` : ''}
      ${pairs ? `<dl class="cr-cast">${pairs}</dl>` : ''}
      ${(c.lines || []).map((l) => `<p>${esc(l)}</p>`).join('')}
    </section>
    ${PICTURES[i + 1] && c.h ? vignetteSvg(PICTURES[i + 1], 'cr-art') : ''}`;
}

/** o: { ending } after the last Watch; done() when it is over or has been put down. */
export function creditsScreen(M, o = {}, done = null) {
  const last = LAST_WORDS[o.ending];
  const strike = o.ending === 'strike';
  const foot = { lines: LAST_LINES[o.ending] || LAST_LINES[''] };
  const paper = make(`
    <div class="cr-paper">
      ${last ? `<p class="cr-last">${esc(last)}</p>` : ''}
      <div class="cr-cover">${emblem()}<p>The Unison presents</p><h2 class="wordmark">Diapason</h2><p>for one player and a tuning fork sixty kilometres long</p></div>
      ${vignetteSvg(PICTURES[0], 'cr-art')}
      ${[...CREDITS.slice(1), foot].map(section).join('')}
      <div class="cr-end">${emblem()}</div>
    </div>`);
  const roll = el('div', { class: 'cr-roll scroll' }, paper);
  const leave = () => (done ? done() : M.back());
  const button = stub({ label: done ? 'Carry on' : 'Back', go: leave });
  const page = el('div', { class: 'credits', role: 'dialog', 'aria-label': 'Credits' }, roll, el('footer', { class: 'stubs' }, button));
  let pos = 0;
  let held = 1.6;
  const take = () => {
    held = 3;
    pos = roll.scrollTop;
  };
  for (const t of ['wheel', 'pointerdown', 'touchmove']) roll.addEventListener(t, take, { passive: true });
  return {
    name: 'credits',
    el: page,
    enter() {
      if (!o.ending) return;
      M.G.music.set?.(strike ? 'silence' : 'end');
      if (strike) M.G.audio.ambience?.({ hum: 1.3 }, 4); // nothing over a strike but the station itself
    },
    onClose: () => strike && M.G.audio.ambience?.(null),
    first: () => button,
    onBack: done ? leave : null,
    scroller: roll,
    onScroll: take,
    update(dt) {
      if (held > 0) {
        held -= dt;
        pos = roll.scrollTop;
        return;
      }
      if (M.G.settings.reduce && !done) return;
      pos += dt * PACE * parseFloat(getComputedStyle(paper).fontSize);
      const end = roll.scrollHeight - roll.clientHeight;
      roll.scrollTop = pos;
      if (pos > end + 60 && done) done();
      pos = Math.min(pos, end + 80);
    },
  };
}

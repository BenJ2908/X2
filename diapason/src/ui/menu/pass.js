// The visitor's pass: the station cut in half, with every deck numbered and open.
import { LEVELS } from '../../levels/index.js';
import { el, esc, make, setClass } from '../dom.js';
import { emblem } from '../icons.js';
import { DECKS, TOUR_ORDER } from '../station.js';
import { form } from './parts.js';
import { sectionSvg } from './section.js';

export function passScreen(M) {
  const { G } = M;
  const go = (id) => M.start(() => G.tour(id), { visiting: true });
  const drawing = make(`<div class="ps-plan">${sectionSvg()}</div>`);
  const list = el('div', { class: 'ps-list' });
  const rows = new Map();
  const point = (id) => {
    for (const [k, r] of rows) setClass(r, 'on', k === id);
    for (const g of drawing.querySelectorAll('.sec-deck')) g.classList.toggle('on', g.dataset.id === id);
  };
  TOUR_ORDER.forEach((id, i) => {
    const d = DECKS[id];
    const open = LEVELS[id] && !LEVELS[id].soon;
    const r = make(`
      <button type="button" class="ps-row"><i>${i + 1}</i><span><b>${esc(d.name)}</b><small>${esc(open ? d.line : 'Still being built.')}</small></span></button>`);
    r.disabled = !open;
    r.addEventListener('click', () => go(id));
    r.addEventListener('focus', () => point(id));
    rows.set(id, r);
    list.append(r);
  });
  for (const g of drawing.querySelectorAll('.sec-deck')) {
    const { id } = g.dataset;
    g.addEventListener('click', () => rows.get(id).disabled || go(id));
    g.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && M.focus(rows.get(id)));
  }
  const body = el('div', { class: 'ps-body' }, el('div', { class: 'ps-left' }, drawing, admit()), list);
  const page = form({
    form: '3',
    sub: 'Not to be used as a bookmark',
    title: 'Visitor’s pass',
    cls: 'pass',
    body,
    stubs: [{ label: 'Back', go: () => M.back() }],
  });
  return { name: 'pass', el: page, first: () => rows.get('hub') };
}

/** The pass itself, stapled under the drawing. */
const admit = () =>
  make(`
    <div class="admit">${emblem()}
      <div><b>Admit one</b><p>Walk anywhere, no fighting. The doors, the toys and the small organ all work.
      Keep to the yellow line, or do not. Nobody will ask you to do anything.</p></div>
    </div>`);

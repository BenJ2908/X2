// The duty roster: Watches already worked, to be worked again, and the ones still to come.
import { LEVELS, WATCHES } from '../../levels/index.js';
import { el, esc, make } from '../dom.js';
import { SHIFTS } from '../words.js';
import { form, percent, scrip } from './parts.js';
import { pick } from './controls.js';

/** Watches Seven and Eight go two ways. The game asks once, in the Echo; the roster may be told otherwise. */
function echo(G) {
  const d = G.save.data;
  const road = pick({
    name: 'How the Echo ended',
    options: [
      ['dissent', 'Cell opened'],
      ['loyal', 'Stroud called'],
    ],
    value: d.path || 'dissent',
    set: (v) => {
      d.path = v;
      G.save.write();
    },
  });
  return el('div', { class: 'ro-shift' }, el('b', { text: 'The Echo' }), road);
}

/** The last Watch is never paid. It says instead how many of its three ways out have been taken. */
function ended(id, d) {
  const n = id === 'w8' ? ['strike', 'mute', 'turn'].filter((e) => d.seen?.includes(e)).length : 0;
  return ['Not signed off', 'Ended one way of three', 'Ended two ways of three', 'Ended every way there is'][n];
}

export function rosterScreen(M) {
  const { G } = M;
  const d = G.save.data;
  const list = el('div', { class: 'ro-list' });
  WATCHES.forEach((id, i) => {
    const open = i < d.unlocked;
    const { title, sub, soon } = LEVELS[id];
    const where = soon ? 'Still being built.' : sub.split(' · ')[1];
    const slip = d.slips[id];
    const done = slip ? `Paid ${scrip(slip.total)}${slip.accuracy ? `, aim ${percent(slip.accuracy)}` : ''}` : open ? ended(id, d) : '';
    const r = make(`
      <button type="button" class="ro-row"><i>${i + 1}</i>
        <span><b>${open ? esc(title) : 'Not yet rostered'}</b><small>${esc(open ? where : 'Come back when you have done the others.')}</small></span>
        <em>${esc(done)}</em>
      </button>`);
    r.disabled = !open || !!soon;
    r.addEventListener('click', () => M.start(() => G.goto(id)));
    list.append(r);
  });
  const shift = pick({
    name: 'Shift',
    options: SHIFTS.map((s, i) => [i, s.name]),
    value: d.difficulty,
    set: (v) => {
      d.difficulty = v;
      G.save.write();
    },
  });
  const body = el(
    'div',
    { class: 'ro-body' },
    el('p', { class: 'lead', text: 'Repeating a Watch moves your place to it. Anything you had already finished stays finished.' }),
    list,
    el('div', { class: 'ro-picks' }, el('div', { class: 'ro-shift' }, el('b', { text: 'Shift' }), shift), d.unlocked > 6 && echo(G)),
  );
  const page = form({
    form: '19',
    sub: 'In ink, please',
    title: 'Duty roster',
    cls: 'roster',
    body,
    stubs: [{ label: 'Back', go: () => M.back() }],
    note: 'Swaps are to be arranged between yourselves.',
  });
  return { name: 'roster', el: page, first: () => [...list.querySelectorAll('.ro-row:not([disabled])')].pop() };
}

// The other papers of the Great: the duty board, the decks a lift will take you to, and whatever is worth reading.
//
//   await dutyBoard(S)                    -> 'sim' | 'battery' | 'strings' | 'picket' | null
//   await decks(S)                        -> 'w3' | ... | null
//   await read(S, { title, sheets: [{ head, text: [paragraphs], rows: [[label, figure]], foot }] })
import { DUTY } from '../story/notices.js';
import { LEVELS, WATCHES } from '../levels/index.js';
import { atCounter, leave, sheet } from './counter.js';
import { el, esc, make } from './dom.js';
import { clock, percent, scrip } from './menu/parts.js';

/**
 * Which Watch each job comes from, where it is played, and what its score counts. after: Watches that must be finished.
 * medals: what bronze, silver and gold take. The jobs give them out; this is so the card can show the one you have, and the next.
 */
export const JOBS = {
  sim: { level: 'sim', job: 'drill', after: 1, best: ['drill', 'sim'], unit: 'waves', medals: [5, 10, 20] },
  strings: { level: 'w1', job: 'strings', after: 1, best: ['strings'], unit: 'strings', medals: [4, 7, 10] },
  battery: { level: 'w3', job: 'survival', after: 3, best: ['survival', 'battery'], unit: 'raiders', medals: [20, 55, 100] },
  picket: { level: 'w7', job: 'picket', after: 7, best: ['picket'], unit: 'points', medals: [200, 600, 1500] },
};
const MEDAL = ['Bronze', 'Silver', 'Gold'];
const ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'];

export function dutyBoard(S, o = {}) {
  return atCounter(S, {
    view: o.view,
    screen: (M, done) => {
      const d = M.G.save.data;
      const cards = el('div', { class: 'ct-cards' });
      for (const [id, c] of Object.entries(DUTY)) {
        const J = JOBS[id];
        const shut = LEVELS[J.level].soon;
        const locked = o.visitor || d.chapter < J.after;
        const best = J.best.map((k) => d.best[k]).find((v) => v !== undefined);
        const won = J.medals.filter((k) => best >= k).length;
        const pips = J.medals.map((_, i) => `<i class="${i < won ? 'on' : ''}"></i>`).join('');
        const foot = locked ? `After the ${ORD[J.after]} Watch` : shut ? 'The room is being painted' : record(J, best, won);
        const b = make(`
          <button type="button" class="ct-card"><b>${esc(c.title)}<span class="ct-pips" aria-hidden="true">${pips}</span></b>
            <span>${esc(c.line)}</span><small>${esc(c.small)}</small><em><i></i><span></span></em></button>`);
        b.querySelector('em i').textContent = foot;
        b.querySelector('em span').textContent = locked || shut ? '' : 'Take it';
        b.disabled = locked || !!shut;
        b.addEventListener('click', () => done(id));
        cards.append(b);
      }
      const s = sheet({
        name: 'duty',
        title: 'Duty board',
        sub: 'Nobody is making you',
        side: 'middle',
        body: cards,
        foot: [leave('Put it back', () => done(null))],
        note: 'Paid in scrip, on the day, if you come back.',
      });
      s.first = () => cards.querySelector('button:not([disabled])') || s.el.querySelector('.ct-leave');
      return s;
    },
  });
}

/** The foot of a card: what you did, and what the next medal takes. */
function record(J, best, won) {
  const next = won < 3 ? `${MEDAL[won]} at ${J.medals[won]}` : MEDAL[2];
  return best === undefined ? `${next} ${J.unit}` : `Best: ${best}. ${next}`;
}

/** Everywhere you have worked, to be walked round with your hands in your pockets. */
export function decks(S, o = {}) {
  return atCounter(S, {
    screen: (M, done) => {
      const d = M.G.save.data;
      const list = el('div');
      WATCHES.forEach((id, i) => {
        const I = LEVELS[id];
        const open = i < d.chapter && !I.soon;
        const b = make(`
          <button type="button" class="ct-row">
            <span><b>${esc(open ? I.title : 'Not yet')}</b><small></small></span><span></span><span class="ct-price"></span></button>`);
        b.querySelector('small').textContent = open ? I.sub.split(' · ')[1] : o.locked?.[i % o.locked.length] || '';
        b.querySelector('.ct-price').innerHTML = open ? '<small>Go up</small>' : '';
        b.disabled = !open;
        b.addEventListener('click', () => done(id));
        if (open || i <= d.chapter) list.append(b);
      });
      const s = sheet({
        name: 'decks',
        title: 'Other decks',
        sub: 'Off shift',
        side: 'middle',
        body: list,
        foot: [leave('Stay here', () => done(null))],
        note: 'Look, by all means. Nothing you do there counts. The lift will wait.',
      });
      s.first = () => list.querySelector('button:not([disabled])') || s.el.querySelector('.ct-leave');
      return s;
    },
  });
}

/** Paper, to be read and put back. Left and right turn it over. */
export function read(S, o) {
  return atCounter(S, {
    view: o.view,
    screen: (M, done) => {
      let i = o.at || 0;
      const n = o.sheets.length;
      const page = el('div', { class: 'ct-paper' });
      const count = el('span');
      const show = () => {
        const q = o.sheets[i];
        page.replaceChildren(
          ...(q.head ? [el('h3', { text: q.head })] : []),
          ...(q.text || []).map((t) => el('p', { text: t })),
          ...(q.rows ? [el('dl', {}, ...q.rows.flatMap(([a, b]) => [el('dt', { text: a }), el('dd', { text: b })]))] : []),
          ...(q.foot ? [el('p', { text: q.foot })] : []),
        );
        count.textContent = `${i + 1} of ${n}`;
        s.scroller.scrollTop = 0;
        o.on?.(i);
      };
      const turn = (k) => {
        if (n < 2) return;
        i = (i + k + n) % n;
        M.G.audio.play('page', { vol: 0.7 });
        show();
      };
      const s = sheet({
        name: 'read',
        title: o.title,
        sub: o.sub,
        side: 'middle',
        body: page,
        note: o.note,
        foot: [
          leave(o.back || 'Put it back', () => done(null)),
          n > 1 &&
            el(
              'div',
              { class: 'ct-turn' },
              leave('Back', () => turn(-1)),
              count,
              leave('Next', () => turn(1)),
            ),
        ],
      });
      s.first = () => (n > 1 ? [...s.el.querySelectorAll('.ct-turn .ct-leave')].pop() : s.el.querySelector('.ct-leave'));
      s.turn = turn;
      s.enter = () => {
        M.G.audio.play('paper', { vol: 0.8 });
        show();
      };
      return s;
    },
  });
}

/** 'HEAD|body' as the notices are written, or 'HEAD|a,b|c,d' for a ruled one. */
export function asSheet(text) {
  const [head, ...rest] = String(text).split('|');
  const ruled = rest.length > 1 && rest.every((r) => r.includes(','));
  return ruled ? { head, rows: rest.map((r) => r.split(',')) } : { head, text: rest };
}

/** Old pay slips, the ones you kept. */
export function slips(G) {
  const d = G.save.data;
  return WATCHES.filter((id) => d.slips[id]).map((id) => {
    const q = d.slips[id];
    return {
      head: LEVELS[id].sub.split(' · ')[0],
      text: [LEVELS[id].title],
      rows: [
        ['Paid, in scrip', scrip(q.total)],
        q.kills ? ['Assisted to the floor', String(q.kills)] : null,
        q.accuracy ? ['Aim', percent(q.accuracy)] : null,
        ['Carried back', String(q.deaths || 0)],
        q.time ? ['Time on shift', clock(q.time)] : null,
      ].filter(Boolean),
      foot: 'Accounts has the other copy. Accounts has all the copies.',
    };
  });
}

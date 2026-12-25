// Mother Pell's other counter. If anybody asks, you are looking at the buns.
//
//   await shop(S, { pell, view, visitor })
//
// Seven things, three of each, bought in order (UPGRADES in actors/weapons/data.js). Buying raises save.data.up[id] and takes the
// scrip; whatever it does, it does from then on. Pell has an opinion about every one of them.
import T from '../story/lines/hub.js';
import { UPGRADES } from '../actors/weapons.js';
import { LEVELS, WATCHES } from '../levels/index.js';
import { atCounter, leave, sheet } from './counter.js';
import { el, esc, make } from './dom.js';
import { scrip } from './menu/parts.js';

const ORDER = ['carbine', 'shutter', 'bell', 'reed', 'ring', 'vest', 'clapper'];
/** What you have been issued, or will be before the next Watch starts. The Ring and the vest came with the job. */
export function issued(G) {
  const d = G.save.data;
  const next = LEVELS[WATCHES[Math.min(d.chapter, WATCHES.length - 1)]];
  const kit = G.weapons.snapshot();
  return new Set(['ring', 'vest', ...(next.issue || []), ...kit.list, kit.pouch && 'clapper']);
}

export function shop(S, o = {}) {
  return atCounter(S, { view: o.view, screen: (M, done) => shopScreen(S, M, done, o) });
}

function shopScreen(S, M, done, o) {
  const { G } = M;
  const d = G.save.data;
  const have = issued(G);
  const say = el('p', { class: 'ct-say', 'aria-live': 'polite' });
  const purse = el('p');
  const list = el('div');
  const deck = {}; // each list of hers is gone through in turn, so that nothing is said twice running
  const next = (k) => {
    const L = T[k];
    deck[k] = ((deck[k] ?? Math.floor(G.time * 7) % L.length) + 1) % L.length;
    return L[deck[k]][1];
  };
  let voice = null;
  const speak = (text) => {
    say.textContent = text;
    voice?.stop?.();
    const a = o.pell;
    voice = G.audio.voice?.('pell', text, { at: a, bark: true });
    if (!a) return;
    a.talking = true;
    talkT = Math.max(1.2, voice?.dur || text.length * 0.05);
  };
  let talkT = 0;
  let idle = 0;
  let on = null; // the row under your finger, and how long it has been there
  let onT = 0;

  const rows = ORDER.map((id) => {
    const U = UPGRADES[id];
    const e = make(`
      <button type="button" class="ct-row"><span><b>${esc(U.name)}</b><small></small></span>
        <span class="ct-pips" role="img">${'<i></i>'.repeat(3)}</span><span class="ct-price"></span></button>`);
    const show = () => {
      const n = Math.min(3, d.up[id] | 0);
      const t = U.tiers[n];
      const yes = have.has(id);
      e.querySelector('small').textContent = !yes
        ? 'You have not been given one of these yet.'
        : t
          ? `${t.name}. ${t.line}`
          : 'All there is. You have it.';
      const pips = e.querySelector('.ct-pips');
      pips.setAttribute('aria-label', `${n} of 3 fitted`);
      [...pips.children].forEach((p, i) => p.classList.toggle('on', i < n));
      e.querySelector('.ct-price').innerHTML = yes && t ? `${t.price} <small>scrip</small>` : '';
      e.classList.toggle('poor', yes && !!t && t.price > d.scrip);
      e.disabled = !yes;
    };
    e.addEventListener('click', () => {
      const n = d.up[id] | 0;
      const t = U.tiers[n];
      idle = 0;
      if (!t) return speak(next('shop_sold'));
      if (o.visitor || t.price > d.scrip) {
        G.audio.play('denied');
        return speak(next('shop_poor'));
      }
      d.scrip = Math.round((d.scrip - t.price) * 100) / 100;
      d.up[id] = n + 1;
      (d.flags.bag ||= []).push(id); // the workbench will want to see it
      G.save.write();
      G.audio.play('buy');
      speak(next('shop_buy'));
      e.classList.remove('just');
      void e.offsetWidth;
      e.classList.add('just');
      all();
      on = null;
      o.bought?.(id, n + 1);
    });
    e.addEventListener('focus', () => {
      on = id;
      onT = 0;
    });
    list.append(e);
    return show;
  });
  const all = () => {
    rows.forEach((f) => f());
    purse.innerHTML = `You have <b>${esc(scrip(d.scrip))}</b> scrip`;
  };
  const s = sheet({
    name: 'shop',
    title: 'Buns, and so on',
    cls: 'shop',
    body: [say, list],
    foot: [leave('Just the bun, thanks', () => done('left'))],
    note: 'No receipts. No refunds. No shop.',
  });
  s.el.querySelector('.ct-head').append(purse);
  s.first = () => list.querySelector('button:not([disabled])');
  s.enter = () => {
    all();
    speak(next('shop_greet'));
    G.audio.play('paper', { vol: 0.6 });
  };
  s.update = (dt) => {
    if (talkT > 0 && (talkT -= dt) <= 0 && o.pell) o.pell.talking = false;
    if (talkT > 0) return;
    idle += dt;
    if (on && (onT += dt) > 0.35) {
      const n = d.up[on] | 0;
      const line = T[`shop_${on}`]?.[n]?.[1];
      if (line) speak(line);
      on = null;
      idle = 0;
    } else if (idle > 22) {
      idle = 0;
      speak(next('shop_idle'));
    }
  };
  s.onClose = () => {
    voice?.stop?.();
    if (o.pell) o.pell.talking = false;
  };
  return s;
}

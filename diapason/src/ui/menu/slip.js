// Pay day. A slip feeds up out of the Paymaster's machine a line at a time, is torn off, and may be stamped.
import { LEVELS, RANKS } from '../../levels/index.js';
import { slipFor } from '../../story/slips.js';
import { el, esc, make, motion } from '../dom.js';
import { emblem, icon } from '../icons.js';
import { clock, entry, form, percent, scrip, stub } from './parts.js';

const PLAIN = { form: '7-A', base: 12, hazard: 0.5, extras: [], deductions: [], remark: { fair: 'Noted.' } };

/** A row's label and amount may be functions of the shift. An amount may be words; words cost nothing. */
function fill(rows, tally, sign = 1) {
  const of = (v) => (typeof v === 'function' ? v(tally) : v);
  return (rows || [])
    .map(([label, amount]) => ({ label: of(label), v: of(amount) }))
    .filter((r) => r.label && r.v !== 0 && r.v !== null && r.v !== undefined && r.v !== false)
    .map((r) => (typeof r.v === 'number' ? { ...r, v: sign * Math.abs(r.v) } : r));
}
const sum = (rows) => rows.reduce((n, r) => n + (typeof r.v === 'number' ? Math.round(r.v * 100) : 0), 0) / 100;

/** Work out the pay. Returns { slip, tally, rows, less, earned, total, remark }; total is what is still owed. */
export function reckon(G, o) {
  const d = G.save.data;
  const slip = slipFor(o, d) || PLAIN;
  const tally = o.tally || G.tally();
  const rows = [];
  if (slip.base) rows.push({ label: 'Shift worked', v: slip.base });
  if (slip.hazard && tally.kills)
    rows.push({ label: `${slip.head || 'Boarders assisted to the floor'}, ${tally.kills}`, v: slip.hazard * tally.kills });
  rows.push(...fill(slip.extras, tally), ...fill(o.notes, tally));
  const less = fill(slip.deductions, tally, -1);
  const earned = Math.max(0, sum(rows) + sum(less));
  // a Watch worked again pays only what it earns beyond the last time
  const before = o.ending ? 0 : Math.min(earned, d.slips[o.level]?.total || 0); // an ending is never paid, only printed
  if (before) less.push({ label: 'Paid on a previous slip', v: -before });
  const remark = slip.remark?.[grade(tally)] || slip.remark?.fair || '';
  return { slip, tally, rows, less, earned, total: Math.round((earned - before) * 100) / 100, remark };
}
function grade(t) {
  const aim = t.shots ? t.accuracy : 0.5;
  if (t.deaths >= 4 || aim < 0.16) return 'poor';
  return t.deaths <= 1 && aim >= 0.38 ? 'good' : 'fair';
}

// ---- the paper ---------------------------------------------------------------------------------------------
const money = (v) => v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const SIGNATURE = `<svg viewBox="0 0 150 34" aria-hidden="true"><path d="M4 25C12 6 20 2 21 10c1 9-9 18-12 17-4-2 9-9 17-11 5-1 4 7 8 6 5-1 4-8
  9-7 3 1 0 7 4 7 6 0 8-16 13-19 4-2 4 5-1 13-3 6-5 9-1 8 6-1 9-10 14-10 4 0 0 8 5 8 6-1 7-8 13-8 4 0 1 7 6 7 13-1 25-8 48-10"/></svg>`;

/** What the machine prints, in order: { html, wait (seconds before the next), mute, total } */
function lines(o, pay) {
  const { slip, tally: t } = pay;
  const info = LEVELS[o.level] || {};
  const rank = RANKS[o.promoted ? Math.max(0, o.rank - 1) : o.rank] || RANKS[0];
  const rule = (cls = '') => ({ html: `<i class="sl-rule ${cls}"></i>`, wait: 0.07, mute: true });
  const say = (html, wait = 0.15, cls = '') => ({ html: `<p class="${cls}">${html}</p>`, wait });
  const row = (r) => ({ html: entry(r.label, typeof r.v === 'number' ? money(r.v) : r.v, typeof r.v === 'number' ? '' : 'words'), wait: 0.21 });
  const pair = (...facts) => ({ html: `<div class="sl-facts">${facts.map(([l, v]) => entry(l, v)).join('')}</div>`, wait: 0.16 });
  return [
    { html: `<div class="sl-top">${emblem()}<p><b>The Unison</b>Office of the Paymaster, Yoke Station</p></div>`, wait: 0.3 },
    rule('double'),
    { html: `<div class="sl-two"><b>Pay slip</b><span>Form ${esc(slip.form)}</span></div>`, wait: 0.2 },
    say('Forty, badge 40-117'),
    say(esc(rank)),
    say(esc((info.sub || info.title || '').replace(' · ', ', ')), 0.2),
    rule(),
    pair(['Time on shift', clock(t.time)], ['Aim', t.shots ? percent(t.accuracy) : 'untested']),
    pair(['Put on the floor', String(t.kills)], ['Found on it', String(t.deaths)]),
    rule(),
    ...pay.rows.map(row),
    pay.less.length ? say('Less', 0.1, 'sl-less') : null,
    ...pay.less.map(row),
    rule('double'),
    { html: `<div class="sl-total"><b>Total</b><span>${money(pay.total)}</span></div>`, wait: 0.6, total: true },
    pay.remark ? say(`<b>Remarks.</b> ${esc(pay.remark)}`, 0.35, 'sl-remark') : null,
    o.promoted ? { html: '<div class="sl-office"><span>For office use</span></div>', wait: 0.25 } : null,
    {
      html: `<div class="sl-sign">${SIGNATURE}<span>${o.ending === 'mute' ? 'For the Stringworks' : 'For the Paymaster'}</span></div>`,
      wait: 0.35,
      mute: true,
    },
  ].filter(Boolean);
}

/** The whole business. done('next' | 'title') is called once. */
export function slipScreen(M, o, pay, done) {
  const { G } = M;
  const page = make(`
    <div class="payday">
      <div class="sl-well scroll"><div class="sl-paper"></div></div>
      <div class="till">
        <i class="till-slot"></i>
        <div class="till-held"><span>Scrip held</span><b></b></div>
        <div class="till-keys"></div>
      </div>
    </div>`);
  const paper = page.querySelector('.sl-paper');
  const well = page.querySelector('.sl-well');
  const held = page.querySelector('.till-held b');
  const keys = page.querySelector('.till-keys');
  if (o.ending) page.querySelector('.till-held').remove(); // nothing changes hands, so there is nothing to count
  const had = G.save.data.scrip - pay.total;
  const queue = lines(o, pay);
  let t = 0.55;
  let over = false;
  const flaps = (v, roll) => {
    held.innerHTML = [...money(v)].map((c) => (/\d/.test(c) ? `<i class="flap">${c}</i>` : `<i class="tm-c">${c}</i>`)).join('');
    if (roll)
      [...held.children].forEach((f, i) =>
        motion(G, f, [{ transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }], { duration: 120, delay: i * 45, fill: 'backwards', iterations: 2 }),
      );
  };
  flaps(had);

  /** One line comes up out of the slot, carrying the rest of the slip with it. */
  const print = (l, quick) => {
    const e = make(`<div class="sl-line">${l.html}</div>`);
    paper.append(e);
    well.scrollTop = 1e6;
    if (quick) return;
    if (l.total) G.audio.play?.('slip_total');
    else if (!l.mute) G.audio.play?.('slip_print', { vol: 0.8 });
    motion(G, paper, [{ transform: `translateY(${e.offsetHeight}px)` }, { transform: 'none' }], { duration: 110, easing: 'steps(4, end)' });
  };
  const finish = () => {
    over = true;
    page.classList.add('torn');
    flaps(had + pay.total, pay.total > 0);
    motion(G, paper, [{ transform: 'none' }, { transform: 'translateY(-1.5em) rotate(-1.6deg)', offset: 0.5 }, { transform: 'none' }], {
      duration: 380,
      easing: 'cubic-bezier(.3,0,.3,1)',
    });
    if (o.promoted) stampIt();
    const end = (r) => () => done(r);
    keys.append(stub({ label: 'Carry on', main: true, go: end('next') }));
    if (!o.ending) keys.append(stub({ label: 'Leave', line: 'To the title. Your place is kept.', go: end('title') }));
    motion(G, keys, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.2,.4,1)' });
    M.focus(keys.firstElementChild, true);
  };
  const stampIt = () => {
    const s = make(`<div class="sl-stamp"><span>Promoted</span><b>${esc(RANKS[o.rank] || '')}</b></div>`);
    paper.querySelector('.sl-office').append(s);
    const at = 'translate(-50%,-50%) rotate(-5deg)';
    motion(
      G,
      s,
      [{ transform: `${at} scale(2.4)`, opacity: 0 }, { transform: `${at} scale(.96)`, opacity: 1, offset: 0.7 }, { transform: `${at} scale(1)` }],
      {
        duration: 260,
        delay: 420,
        fill: 'backwards',
        easing: 'cubic-bezier(.5,0,1,.6)',
      },
    );
    G.audio.play?.('stamp');
    G.audio.play?.('promote', { vol: 0.9 });
  };
  return {
    name: 'slip',
    el: page,
    hold: 0.25,
    quiet: true,
    onBack: () => {},
    scroller: well,
    /** Any press while it is printing runs it out in one go. */
    press() {
      if (over) return false;
      while (queue.length) print(queue.shift(), true);
      G.audio.play?.('slip_total');
      finish();
      return true;
    },
    update(dt) {
      if (over) return;
      t -= dt;
      while (t <= 0 && queue.length) {
        const l = queue.shift();
        print(l);
        t += l.wait * (G.settings.reduce ? 0.4 : 1);
      }
      if (t <= 0 && !queue.length) finish();
    },
  };
}

// ---- side jobs ----------------------------------------------------------------------------------------------
/** The duty board's return. o: see G.jobDone. done('next' | 'again') */
export function scoreScreen(M, o, done) {
  const { G } = M;
  const score = typeof o.score === 'number' ? o.score.toLocaleString('en-GB', { maximumFractionDigits: 2 }) : String(o.score ?? '');
  const best = typeof o.best === 'number' ? o.best.toLocaleString('en-GB', { maximumFractionDigits: 2 }) : String(o.best ?? '');
  const body = el('div', { class: 'sc-body' });
  body.innerHTML = `
    <div class="sc-score"><b>${esc(score)}</b><span>${esc(o.unit || '')}</span></div>
    ${o.medal ? `<p class="sc-medal m-${esc(String(o.medal).toLowerCase())}">${icon('medal')}<b>${esc(o.medal)}</b></p>` : ''}
    <dl>${(o.lines || []).map(([l, v]) => entry(l, String(v))).join('')}
      ${entry('Best on the board', `${best}${o.unit ? ` ${o.unit}` : ''}`)}${entry('Paid', scrip(Math.round(o.pay || 0)))}</dl>
    ${o.record ? '<p class="in-stamp rec" aria-hidden="true">Best on the board</p>' : ''}`;
  const page = form({
    form: '23',
    sub: 'Duty board return',
    title: o.title || 'Side job',
    cls: 'score',
    body,
    stubs: [
      { label: 'Carry on', line: 'Back to the Great.', main: true, go: () => done('next') },
      { label: 'Go again', go: () => done('again') },
    ],
  });
  if (o.record) G.audio.play?.('medal');
  return { name: 'score', el: page, hold: 0.3, first: () => page.querySelector('.stub'), onBack: () => done('next') };
}

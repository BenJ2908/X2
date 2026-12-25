// Form 12: everything a person may ask to have changed. Changes apply as they are made.
import { el, esc, make, motion, setClass } from '../dom.js';
import { SETTINGS_FORM, SHIFTS } from '../words.js';
import { BINDABLE, WHEEL, actionLabel, capFor, codesFor, keyName, padCap, rebind, resetBindings, wheelCap } from '../keys.js';
import { form, stubs } from './parts.js';
import { box, pick, slide } from './controls.js';

const NOT_KEYS = /^(F\d+|Meta.*|ContextMenu|NumLock|ScrollLock|Pause|PrintScreen)$/;

export function settingsScreen(M) {
  const { G } = M;
  const tabs = el('div', { class: 'se-tabs', role: 'tablist', 'aria-label': 'Sections' });
  const pane = el('div', { class: 'se-pane scroll' });
  let at = 0;
  const show = (i) => {
    at = (i + SETTINGS_FORM.length) % SETTINGS_FORM.length;
    const part = SETTINGS_FORM[at];
    M.catchKey(null);
    [...tabs.children].forEach((t, j) => {
      t.setAttribute('aria-selected', j === at);
      setClass(t, 'on', j === at);
    });
    pane.replaceChildren(part.keys ? keysPane(M) : rowsPane(M, part));
    pane.scrollTop = 0;
    motion(
      G,
      pane,
      [
        { transform: 'translateX(.6em)', opacity: 0.3 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 140, easing: 'ease-out' },
    );
  };
  SETTINGS_FORM.forEach((s, i) =>
    tabs.append(el('button', { type: 'button', role: 'tab', class: 'se-tab', text: s.name, on: { click: () => show(i) } })),
  );
  const page = form({
    form: '12',
    sub: 'Request for alteration',
    title: 'Settings',
    cls: 'settings',
    body: el('div', { class: 'se-body' }, tabs, pane),
    stubs: [{ label: 'Done', go: () => M.back() }],
    note: 'Changes are made as you make them. No signature required.',
  });
  show(0);
  const screen = { name: 'settings', el: page, first: () => tabs.children[at], onClose: () => M.catchKey(null) };
  /** Shoulder buttons on a pad go from one section to the next. */
  screen.turn = (sign) => {
    show(at + sign);
    M.focus(tabs.children[at]);
  };
  return screen;
}

// ---- ordinary rows ----------------------------------------------------------------------------------
function rowsPane(M, part) {
  const pane = el('div', { class: 'se-rows' });
  for (const spec of part.rows) pane.append(row(M, spec));
  if (part.id === 'handling' && M.G.save.exists) pane.append(shiftRow(M));
  if (part.rows.some((r) => r.sample)) pane.append(sample(M));
  return pane;
}
const line = (name, text, control, extra = null) =>
  el(
    'div',
    { class: 'se-row' },
    el('div', { class: 'se-say' }, el('b', { text: name }), text ? el('small', { text }) : null, extra),
    el('div', { class: 'se-ask' }, control),
  );

function row(M, spec) {
  const { G } = M;
  if (spec.special === 'full') return fullRow(M, spec);
  const value = G.settings[spec.key];
  const put = (v) => {
    G.settings[spec.key] = v;
    G.applySettings();
    G.save.write();
  };
  if (spec.toggle) return line(spec.name, spec.line, box({ name: spec.name, value, set: put }));
  if (spec.range) {
    const show = (v) => (spec.pct ? `${Math.round(v * 100)}` : spec.times ? `${v.toFixed(2)}` : `${Math.round(v)}${spec.unit || ''}`);
    return line(spec.name, spec.line, slide({ name: spec.name, range: spec.range, value, show, set: put }));
  }
  let later = null;
  if (spec.restart) {
    later = make('<button type="button" class="se-now" hidden>Restart the page now</button>');
    later.addEventListener('click', () => location.reload());
  }
  const set = (v) => {
    const was = G.settings[spec.key];
    put(v);
    if (later && was !== v) later.hidden = false;
    if (spec.sample) M.el.querySelector('.sample')?.style.setProperty('--sub', v || 1);
    if (spec.sample) M.el.querySelector('.sample')?.toggleAttribute('data-off', !v);
  };
  // Auto says what it has chosen
  const chosen = spec.key === 'quality' && value === 'auto' && G.engine.auto && spec.pick.find(([v]) => v === G.engine.tier.name);
  const options = chosen ? spec.pick.map(([v, text]) => [v, v === 'auto' ? `${text} (${chosen[1]})` : text]) : spec.pick;
  return line(spec.name, spec.line, pick({ name: spec.name, options, value, set }), later);
}

function fullRow(M, spec) {
  const b = box({
    name: spec.name,
    value: !!document.fullscreenElement,
    set: (on) => {
      if (!document.fullscreenEnabled) return false;
      M.fullScreen(on);
    },
  });
  b.disabled = !document.fullscreenEnabled;
  const follow = () => (b.isConnected ? b.show(!!document.fullscreenElement) : document.removeEventListener('fullscreenchange', follow));
  document.addEventListener('fullscreenchange', follow);
  return line(spec.name, document.fullscreenEnabled ? spec.line : 'This window is not allowed to fill the screen.', b);
}

function shiftRow(M) {
  const d = M.G.save.data;
  const note = el('small', { text: SHIFTS[d.difficulty].line });
  const control = pick({
    name: 'Shift',
    options: SHIFTS.map((s, i) => [i, s.name]),
    value: d.difficulty,
    set: (v) => {
      d.difficulty = v;
      M.G.save.write();
      note.textContent = SHIFTS[v].line;
    },
  });
  return el('div', { class: 'se-row' }, el('div', { class: 'se-say' }, el('b', { text: 'Shift' }), note), el('div', { class: 'se-ask' }, control));
}

/** What the chosen size looks like, printed the way it will be. */
function sample(M) {
  const size = M.G.settings.subtitles;
  const e = make(`
    <div class="sample" style="--sub:${size || 1};--who:#e0b36a" ${size ? '' : 'data-off'}>
      <div class="cap pl"><div class="cap-face"><span class="cap-sign">D</span></div>
        <div class="cap-body"><div class="cap-top"><b class="cap-who">Dunnock</b></div>
        <p class="cap-line">Mind the ninth step. It has never been right.</p></div></div>
      <p class="sample-off">Nothing will be printed. You will have to go by the tune.</p>
    </div>`);
  return e;
}

// ---- keys -----------------------------------------------------------------------------------------------
function keysPane(M) {
  const { G } = M;
  const pane = el('div', { class: 'ky' });
  const say = el('p', {
    class: 'ky-say',
    role: 'status',
    text: 'Choose a line, then press the key you would rather use. Esc is always the way out.',
  });
  const rows = new Map();
  const draw = (a) => {
    const codes = codesFor(G.input.keys, a);
    const wheel = WHEEL.has(a) ? wheelCap() : '';
    rows.get(a).querySelector('.ky-caps').innerHTML = codes.map((c) => capFor(c)).join('') + wheel || capFor('');
  };
  const ask = (a) => {
    const r = rows.get(a);
    r.classList.add('ask');
    r.querySelector('.ky-caps').innerHTML = '<em>Press a key</em>';
    M.catchKey((code) => {
      r.classList.remove('ask');
      if (code && NOT_KEYS.test(code)) say.textContent = 'That key belongs to the browser. Choose another.';
      else if (code) {
        const loser = rebind(G, a, code);
        G.save.write();
        G.hud.relabel?.();
        say.textContent = loser
          ? `${keyName(code)} was ${actionLabel(loser)}. ${codesFor(G.input.keys, loser).length ? 'That still has another key.' : 'That has no key now.'}`
          : `${actionLabel(a)} is ${keyName(code)}.`;
        if (/^Control/.test(code)) say.textContent += ' On most computers Ctrl and W together close the page, and no game can stop that.';
      }
      for (const k of rows.keys()) draw(k);
    });
  };
  pane.append(say);
  const cols = el('div', { class: 'ky-cols' });
  for (const [name, list] of BINDABLE) {
    const part = el('section', {}, el('h3', { text: name }));
    for (const [a, label] of list) {
      const r = make(`<button type="button" class="ky-row"><span>${esc(label)}</span><span class="ky-caps"></span></button>`);
      r.addEventListener('click', () => ask(a));
      rows.set(a, r);
      part.append(r);
    }
    cols.append(part);
  }
  cols.append(padChart());
  pane.append(
    cols,
    stubs([
      {
        label: 'Put them all back',
        go: () => {
          resetBindings(G);
          G.save.write();
          G.hud.relabel?.();
          for (const k of rows.keys()) draw(k);
          say.textContent = 'All keys are as they were issued.';
        },
      },
    ]),
  );
  for (const k of rows.keys()) draw(k);
  return pane;
}
const ON_PAD = [
  ['move', 'Walk'],
  ['look', 'Look'],
  ['fire', 'Fire'],
  ['aim', 'Aim'],
  ['ring', 'Ring the key'],
  ['grenade', 'Clapper'],
  ['jump', 'Jump, skip'],
  ['crouch', 'Crouch'],
  ['reload', 'Use, reload'],
  ['next', 'Next gun'],
  ['sprint', 'Run'],
  ['melee', 'Strike'],
];
const padChart = () =>
  el(
    'section',
    { class: 'ky-pad' },
    el('h3', { text: 'On a pad' }),
    ...ON_PAD.map(([a, label]) => make(`<p class="ky-row"><span>${esc(label)}</span><span class="ky-caps">${padCap(a)}</span></p>`)),
  );

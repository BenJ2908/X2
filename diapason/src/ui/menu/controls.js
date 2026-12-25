// The four things a form can ask of you: a rule to slide along, a box to tick, a word to put a ring round, a key to press.
import { el, esc, make } from '../dom.js';

/** A brass slider on a printed rule. o: { name, value, range: [min, max, step], show(v), set(v) } */
export function slide(o) {
  const [min, max, step] = o.range;
  const e = make(`
    <span class="c-slide"><span class="c-rule"><input type="range" min="${min}" max="${max}" step="${step}" aria-label="${esc(o.name)}"></span>
      <output></output></span>`);
  const input = e.querySelector('input');
  const out = e.querySelector('output');
  const say = () => {
    out.textContent = o.show(+input.value);
    input.setAttribute('aria-valuetext', out.textContent);
    e.style.setProperty('--v', (input.value - min) / (max - min));
  };
  input.value = o.value;
  say();
  input.addEventListener('input', () => {
    say();
    o.set(+input.value);
  });
  return e;
}

/** A box to tick. o: { name, value, set(on) } set may return false to refuse. */
export function box(o) {
  const e = make(`
    <button type="button" class="c-box" role="switch" aria-label="${esc(o.name)}"><i><svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3.6 13.2c2.4 1.6 4 3.6 5.2 6.4C11.6 12 15.4 7 21.6 2.6"/></svg></i><span></span></button>`);
  const say = (on) => {
    e.setAttribute('aria-checked', on);
    e.querySelector('span').textContent = on ? 'Yes' : 'No';
  };
  say(!!o.value);
  e.addEventListener('click', () => {
    const on = e.getAttribute('aria-checked') !== 'true';
    say(on);
    if (o.set(on) === false) say(!on);
  });
  e.show = say;
  return e;
}

/** Words in a row; the chosen one gets a ring of red ink. o: { name, options: [[value, text]], value, set(v) } */
export function pick(o) {
  const e = el('span', { class: 'c-pick', role: 'radiogroup', 'aria-label': o.name });
  const show = (v) =>
    [...e.children].forEach((b, i) => {
      const on = o.options[i][0] === v;
      b.setAttribute('aria-checked', on);
      b.tabIndex = on ? 0 : -1;
    });
  for (const [v, text] of o.options) {
    const b = make(`
      <button type="button" role="radio">${esc(text)}<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M70 4.6C46-.6 8 3 4 18c-4 16 34 19.6 54 18 26-2 40-10 37-20C91 3.6 52 1.4 26 7"/></svg></button>`);
    b.addEventListener('click', () => {
      show(v);
      o.set(v);
    });
    e.append(b);
  }
  const known = o.options.some(([v]) => v === o.value);
  show(known ? o.value : o.options[0][0]);
  return e;
}

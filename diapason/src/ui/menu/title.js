// The title page: the poster's frame and name stay exactly where the loading page had them, the picture becomes the
// station itself, and a jamb of drawstops slides in on the left.
import { LEVELS, RANKS } from '../../levels/index.js';
import { el, make, motion } from '../dom.js';
import { icon } from '../icons.js';
import { SHIFTS } from '../words.js';
import { jamb } from './parts.js';

export function titleScreen(M) {
  const { G } = M;
  const page = el('div', { class: 'title-page' });
  const view = el('div', { class: 'tp-view' });
  const slot = el('div', { class: 'tp-slot' });
  if (M.poster) view.append(M.poster);
  view.append(slot);
  page.append(view, M.band);
  if (document.fullscreenEnabled) view.append(fullButton(M));
  const screen = { name: 'title', el: page };
  let last = null; // the stop that led to the second page

  /** Swap what is on the jamb. */
  const turn = (panel, focus = 0) => {
    slot.replaceChildren(panel);
    motion(
      G,
      panel,
      [
        { transform: 'translateX(-1.6em)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 240, easing: 'cubic-bezier(.2,1,.3,1)' },
    );
    M.focus(panel.querySelectorAll('.stop')[focus]);
  };
  const main = (focus = 0) => {
    screen.onBack = null;
    turn(
      mainJamb(M, () => shift()),
      focus,
    );
  };
  const shift = () => {
    last = [...slot.querySelectorAll('.stop')].indexOf(document.activeElement);
    const back = () => main(Math.max(0, last));
    screen.onBack = back;
    turn(shiftJamb(M, back), 1);
  };
  screen.enter = () => {
    main();
    // the picture moves over to make room for the jamb
    requestAnimationFrame(() => page.classList.add('open'));
  };
  screen.first = () => slot.querySelector('.stop');
  return screen;
}

function mainJamb(M, chooseShift) {
  const { G } = M;
  const d = G.save.data;
  const at = G.save.exists ? LEVELS[d.at.level] : null;
  const rows = [
    at && { label: 'Continue', line: `${at.title}. ${at.sub.replace(' · ', ', ')}`, go: () => M.start(() => G.resumeSave()) },
    { label: 'New shift', line: at ? 'From the first Watch, with a clean record.' : 'Start from the first Watch.', go: chooseShift },
    d.unlocked > 1 && { label: 'Watches', line: 'Repeat a shift you have been paid for.', go: () => M.open('roster') },
    { label: 'Visitor’s pass', line: 'Walk anywhere, no fighting.', go: () => M.open('pass') },
    { label: 'Settings', line: 'Picture, sound, keys.', go: () => M.open('settings') },
    { label: 'Credits', line: 'Who to blame.', go: () => M.open('credits') },
  ].filter(Boolean);
  const pitches = ['16', '8', '4', '2', 'II', 'III'];
  rows.forEach((r, i) => (r.pitch = pitches[i]));
  return jamb({
    title: at ? RANKS[d.rank] || RANKS[0] : 'Please state your business',
    say: !at ? '' : G.refit ? 'The station was refitted while you were aboard. Continue takes you back to where you were.' : 'Badge 40-117. You are expected.',
    rows,
    foot: G.save.ok ? '' : 'This browser will not keep your progress. Private windows often refuse.',
  });
}

function shiftJamb(M, back) {
  const { G } = M;
  return jamb({
    title: 'Which shift?',
    say: G.save.exists ? 'Starting again clears the record you have. Your best scores are kept.' : 'You may change your mind later, in Settings.',
    rows: [
      ...SHIFTS.map((s, i) => ({ pitch: s.pitch, label: s.name, line: s.line, go: () => M.start(() => G.newGame(i)) })),
      { pitch: '', label: 'Back', line: '', quiet: true, go: back },
    ],
  });
}

function fullButton(M) {
  const b = make(`<button type="button" class="tp-full" tabindex="-1" aria-label="Full screen">${icon('full')}</button>`);
  b.addEventListener('click', () => M.fullScreen(!document.fullscreenElement));
  return b;
}

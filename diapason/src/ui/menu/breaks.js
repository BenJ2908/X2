// Stopping: a break, asked for, and an incident, not.
import { LEVELS } from '../../levels/index.js';
import { el, esc, make, motion } from '../dom.js';
import { emblem } from '../icons.js';
import { rich } from '../keys.js';
import { FOUND, INCIDENTS, SHIFTS, pickLine } from '../words.js';
import { clock, entry, form, jamb, percent, scrip } from './parts.js';

export function pauseScreen(M) {
  const { G } = M;
  const visiting = G.touring;
  const leave = () => (M.visiting || !(visiting || G.side) ? G.title() : G.goto('hub'));
  const out = visiting
    ? M.visiting
      ? { label: 'Hand back the pass', line: 'To the title.' }
      : { label: 'Leave this deck', line: 'Back to the Great.' }
    : G.side
      ? { label: 'Give it up', line: 'Back to the Great. No scrip for half a job.' }
      : { label: 'Leave', line: 'To the title. The last checkpoint is kept.' };
  const again = visiting ? 'Back to the door you came in by.' : G.side ? 'From the top.' : 'Everything since then is forgotten.';
  const panel = jamb({
    title: 'On break',
    say: 'Clocks have been stopped.',
    rows: [
      { pitch: '8', label: 'Resume', line: 'Back to it.', go: () => G.resume() },
      {
        pitch: '4',
        label: visiting ? 'Start the visit again' : G.side ? 'Start the job again' : 'Restart from checkpoint',
        line: again,
        go: () => M.start(() => G.restart()),
      },
      { pitch: '2', label: 'Settings', line: 'Picture, sound, keys.', go: () => M.open('settings') },
      { pitch: 'II', ...out, go: leave },
    ],
  });
  const card = dutyCard(G);
  const page = el('div', { class: 'halt pause' }, panel, card);
  const come = (e, from, duration) =>
    motion(
      G,
      e,
      [
        { transform: from, opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration, easing: 'cubic-bezier(.2,1,.3,1)' },
    );
  return {
    name: 'pause',
    el: page,
    enter() {
      come(panel, 'translateX(-2em)', 200);
      come(card, 'translateY(1.4em)', 260);
    },
    first: () => panel.querySelector('.stop'),
    onBack: () => G.resume(),
  };
}

/** What you were in the middle of, in case it has been a while. */
function dutyCard(G) {
  const info = LEVELS[G.level?.id] || {};
  const duty = G.hud.duty;
  const t = G.tally();
  const d = G.save.data;
  const help = G.mode?.help;
  const card = make(`
    <section class="sheet duty-card" aria-label="Your duty">
      <p class="dc-where">${emblem()}<span><b>${esc(info.title || G.level?.def?.title || '')}</b>${esc((info.sub || '').replace(' · ', ', '))}</span></p>
      <h3>Duty</h3>
      <p class="dc-duty">${duty?.text ? rich(G, duty.text) : G.touring ? 'None. You are visiting.' : 'Nothing at the moment. Look busy.'}</p>
      ${duty?.text && duty.note ? `<p class="dc-note">${rich(G, duty.note)}</p>` : ''}
      ${help ? `<p class="dc-help">${rich(G, help)}</p>` : ''}
      <dl></dl>
    </section>`);
  const list = card.querySelector('dl');
  if (G.touring || G.side) list.innerHTML = entry('Scrip', scrip(d.scrip));
  else
    list.innerHTML = [
      entry('This shift', clock(t.time)),
      entry('Put on the floor', String(t.kills)),
      t.shots ? entry('Aim', percent(t.accuracy)) : '',
      entry('Out cold', t.deaths ? `${t.deaths} time${t.deaths > 1 ? 's' : ''}` : 'Not yet'),
      entry('Tone cards', `${d.tones.length} of 8`),
      entry('Scrip', scrip(d.scrip)),
      entry('Shift', SHIFTS[d.difficulty]?.name || ''),
    ].join('');
  return card;
}

// ---- out cold ------------------------------------------------------------------------------------------
export function deadScreen(M, hit = {}) {
  const { G } = M;
  const d = G.save.data;
  const n = d.stats.deaths;
  const t = G.tally();
  const line = pickLine(INCIDENTS[hit?.kind] || INCIDENTS[hit?.by?.kind] || INCIDENTS[''], n);
  const ease = !G.touring && !G.side && d.difficulty > 0 && t.deaths >= 4;
  const go = () => M.start(() => G.restart(), { keep: true });
  const page = form({
    form: '9',
    sub: `Incident ${String(n).padStart(3, '0')}`,
    title: 'Out cold',
    cls: 'incident',
    body: `
      <p class="in-line">${esc(line)}</p>
      <dl>${entry('Name', 'Forty, badge 40-117')}${entry('Found by', pickLine(FOUND, n * 7 + 3))}${entry('Time lost', 'One hour')}${entry('Lasting harm', 'A headache')}</dl>
      <p class="in-stamp" aria-hidden="true">No further action</p>`,
    stubs: [
      { label: 'Try again', line: G.touring ? 'From the door.' : 'From the last checkpoint.', main: true, go },
      ease && {
        label: d.difficulty > 1 ? 'Ask for the swing shift' : 'Ask for the day shift',
        line: 'Lighter knocks, from here on.',
        go: () => {
          d.difficulty--;
          G.save.write();
          go();
        },
      },
      { label: 'Leave', line: 'To the title.', go: () => G.title() },
    ],
  });
  page.className = 'halt dead waiting';
  const sheet = page.querySelector('.sheet');
  let t0 = 0;
  const wait = G.settings.reduce ? 0.5 : 1.15;
  return {
    name: 'dead',
    el: page,
    hold: wait + 0.15,
    first: () => page.querySelector('.stub'),
    onBack: () => {},
    update(dt) {
      if (t0 >= wait) return;
      t0 += dt;
      if (t0 < wait) return;
      page.classList.remove('waiting');
      G.audio.play?.('paper');
      motion(
        G,
        sheet,
        [{ transform: 'translateY(70vh) rotate(6deg)' }, { transform: 'translateY(-.6em) rotate(-1.4deg)', offset: 0.8 }, { transform: 'none' }],
        { duration: 460, easing: 'cubic-bezier(.2,.9,.3,1)' },
      );
      M.focus(page.querySelector('.stub'), true);
    },
  };
}

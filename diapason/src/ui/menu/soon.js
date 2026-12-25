// A deck that is on the roster and not built yet. Only early copies of the game have any: see `soon` in levels/index.js.
import { LEVELS, WATCHES } from '../../levels/index.js';
import { esc, make } from '../dom.js';
import { emblem } from '../icons.js';
import { stubs } from './parts.js';
import { vignetteSvg } from './vignettes.js';

export function soonScreen(M, id) {
  const { G } = M;
  const d = G.save.data;
  const info = LEVELS[id];
  const at = WATCHES.indexOf(id);
  // the next Watch that is built, if any
  const next = at < 0 || M.visiting || LEVELS.hub.soon ? -1 : WATCHES.findIndex((w, i) => i > at && !LEVELS[w].soon);
  const whole = WATCHES.slice(0, Math.max(0, at)).every((w) => !LEVELS[w].soon);
  const page = make(`
    <div class="load">
      <div class="ticket off" role="alertdialog" aria-label="Not open yet">
        <div class="tk-stub"><b>${info.watch || emblem()}</b><span>${info.watch ? 'Watch' : 'Notice'}</span></div>
        <div class="tk-main">
          <p class="tk-org">The Unison. Station tramway</p>
          <h2>${esc(info.title)}</h2>
          <p class="tk-sub">This part of the station is still being built. It will open at this same address, and your place is kept until it does.</p>
          <p class="tk-say">${next > 0 ? 'You need not wait for it. Once it opens, it is on your duty roster.' : whole ? 'Everything before it is open.' : ''}</p>
        </div>
        <div class="tk-art">${vignetteSvg(id)}</div>
      </div>
    </div>`);
  /** Past what is not built, to the evening before the next Watch that is. */
  const skip = () => {
    d.chapter = Math.max(d.chapter, next);
    d.unlocked = Math.max(d.unlocked, next + 1);
    if (next >= 6) d.path ??= 'dissent';
    d.at = { level: 'hub', beat: null, kit: d.at?.kit || null };
    G.save.write();
    M.start(() => G.goto('hub'));
  };
  const home = id !== 'hub' && !LEVELS.hub.soon && d.chapter > 0;
  const foot = stubs([
    next > 0 && { label: `Skip to the ${LEVELS[WATCHES[next]].sub.split(' · ')[0]}`, line: `${LEVELS[WATCHES[next]].title}, after an evening off.`, main: true, go: skip },
    home && { label: 'Back to the Great', main: next < 0, go: () => M.start(() => G.goto('hub')) },
    { label: 'Leave', line: 'To the title.', main: next < 0 && !home, go: () => G.title() },
  ]);
  page.querySelector('.tk-main').append(foot);
  return { name: 'soon', el: page, first: () => foot.firstElementChild, onBack: () => G.title() };
}

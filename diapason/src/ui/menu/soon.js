// A deck that is on the roster and not built yet. Only early copies of the game have any: see `soon` in levels/index.js.
import { LEVELS } from '../../levels/index.js';
import { esc, make } from '../dom.js';
import { emblem } from '../icons.js';
import { stubs } from './parts.js';
import { vignetteSvg } from './vignettes.js';

export function soonScreen(M, id) {
  const { G } = M;
  const info = LEVELS[id];
  const page = make(`
    <div class="load">
      <div class="ticket off" role="alertdialog" aria-label="Not open yet">
        <div class="tk-stub"><b>${info.watch || emblem()}</b><span>${info.watch ? 'Watch' : 'Notice'}</span></div>
        <div class="tk-main">
          <p class="tk-org">The Unison. Station tramway</p>
          <h2>${esc(info.title)}</h2>
          <p class="tk-sub">This part of the station is still being built. It will open at this same address, and your place is kept until it does.</p>
          <p class="tk-say">Everything before it is open.</p>
        </div>
        <div class="tk-art">${vignetteSvg(id)}</div>
      </div>
    </div>`);
  const home = id !== 'hub' && !LEVELS.hub.soon && G.save.data.chapter > 0;
  const foot = stubs([
    home && { label: 'Back to the Great', main: true, go: () => M.start(() => G.goto('hub')) },
    { label: 'Leave', line: 'To the title.', main: !home, go: () => G.title() },
  ]);
  page.querySelector('.tk-main').append(foot);
  return { name: 'soon', el: page, first: () => foot.firstElementChild, onBack: () => G.title() };
}

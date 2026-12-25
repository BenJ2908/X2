// The loading card is a tram ticket, punched along the bottom as the deck is made ready. When the tram does not come,
// the same ticket says so.
import { LEVELS } from '../../levels/index.js';
import { esc, make, motion, setClass, setText } from '../dom.js';
import { emblem } from '../icons.js';
import { rich } from '../keys.js';
import TIPS, { VISITORS } from '../../story/tips.js';
import { vignetteSvg } from './vignettes.js';
import { stubs } from './parts.js';

const HOLES = 32;
const idOf = (info) => Object.keys(LEVELS).find((k) => LEVELS[k] === info);
let told = Math.floor(Math.random() * 100);

function notice(G, id, visiting) {
  const done = G.save.data.chapter;
  const list = (visiting ? VISITORS : TIPS).filter((t) => (!t.for || t.for.includes(id)) && (t.after || 0) <= done);
  // notices about this very deck come round twice as often
  const near = list.filter((t) => t.for);
  told++;
  const t = near.length && told % 2 ? near[(told >> 1) % near.length] : list[told % list.length];
  return rich(G, t.text);
}

/** info: from LEVELS. trip: what G.goto was asked for, so visitors and side jobs get their own wording. */
export function ticketScreen(M, info, trip = {}) {
  const { G } = M;
  const id = idOf(info);
  const visiting = !!trip.tour;
  const kind = visiting ? 'Visitor' : trip.job ? 'Side job' : info.watch ? 'Watch' : 'Off shift';
  const page = make(`
    <div class="load" role="status">
      <div class="ticket">
        <div class="tk-stub"><b>${info.watch && !visiting && !trip.job ? info.watch : emblem()}</b><span>${kind}</span></div>
        <div class="tk-main">
          <p class="tk-org">The Unison. Station tramway</p>
          <h2>${esc(info.title)}</h2>
          <p class="tk-sub">${esc((info.sub || '').replace(' · ', ', '))}</p>
          <p class="tk-say"></p>
          <div class="tk-holes" aria-hidden="true">${'<i></i>'.repeat(HOLES)}</div>
        </div>
        <div class="tk-art">${vignetteSvg(id)}</div>
      </div>
      <p class="load-tip">${notice(G, id, visiting)}</p>
    </div>`);
  const holes = [...page.querySelector('.tk-holes').children];
  const say = page.querySelector('.tk-say');
  let n = 0;
  return {
    name: 'loading',
    el: page,
    enter: () =>
      motion(
        G,
        page.firstElementChild,
        [
          { transform: 'translateY(2em)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 260,
          easing: 'cubic-bezier(.2,1,.3,1)',
        },
      ),
    progress(p, text) {
      if (text) setText(say, `${text}.`);
      const k = Math.min(HOLES, Math.round(p * HOLES));
      for (; n < k; n++) setClass(holes[n], 'out', true);
    },
    /** Handed in: it drops out of sight while the lights come up. */
    leave(gone) {
      // an animation only ends on a drawn frame, and the first frames of a deck are the slowest there are: do not wait for them
      setTimeout(gone, G.settings.reduce ? 0 : 600);
      motion(G, page.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(110vh) rotate(5deg)' }], {
        duration: 420,
        easing: 'cubic-bezier(.6,0,1,.6)',
        fill: 'forwards',
      });
      motion(G, page, [{ backgroundColor: '#17130f' }, { backgroundColor: 'rgba(23,19,15,0)' }], { duration: 380, fill: 'forwards' });
    },
  };
}

/** The deck could not be fetched or would not go together. */
export function suspendedScreen(M, info, retry) {
  const { G } = M;
  const page = make(`
    <div class="load">
      <div class="ticket off" role="alertdialog" aria-label="Service suspended">
        <div class="tk-stub"><b>${emblem()}</b><span>Notice</span></div>
        <div class="tk-main">
          <p class="tk-org">The Unison. Station tramway</p>
          <h2>Service suspended</h2>
          <p class="tk-sub">${esc(info?.title || 'That deck')} did not arrive. This is usually the connection and rarely anything you did.</p>
          <p class="tk-say">Your last checkpoint is safe.</p>
        </div>
        <div class="tk-art">${vignetteSvg(idOf(info))}</div>
      </div>
    </div>`);
  const foot = stubs([retry && { label: 'Try again', main: true, go: retry }, { label: 'Leave', line: 'To the title.', go: () => G.title() }]);
  page.querySelector('.tk-main').append(foot);
  return { name: 'suspended', el: page, first: () => foot.firstElementChild, onBack: () => G.title() };
}

/** The graphics card let go of the page. Only a reload brings everything back. */
export function lostScreen() {
  const page = make(`
    <div class="load"><div class="ticket off" role="alertdialog" aria-label="The lights went out">
      <div class="tk-stub"><b>${emblem()}</b><span>Notice</span></div>
      <div class="tk-main"><p class="tk-org">The Unison. Electrical</p><h2>The lights went out</h2>
        <p class="tk-sub">This computer’s graphics driver has dropped the picture. Starting the page again puts it back.</p>
        <p class="tk-say">Your last checkpoint is safe.</p></div>
      <div class="tk-art">${vignetteSvg('w6')}</div></div></div>`);
  const foot = stubs([{ label: 'Start the page again', main: true, go: () => location.reload() }]);
  page.querySelector('.tk-main').append(foot);
  return { name: 'lost', el: page, first: () => foot.firstElementChild, onBack: () => {} };
}

// The hall and the four small rooms off it. Built afresh each time the player comes home, for the morning it is.
import { Plan } from '../../gfx/kit.js';
import { concourse, drape, polished } from '../../gfx/decks/front.js';
import { DRAWINGS, DUTY, LOST, MENU, PAPERS, POSTERS, SHOPS, forWatch } from '../../story/notices.js';
import { bunkRoom, dryStore, practiceRoom, rangeRoom } from './rooms.js';
import { tables } from './tables.js';
import { tonight } from './tonight.js';

const HALF = Math.PI / 2;
const KINDS = { HONE: 'barber', BOOTS: 'boots', 'FORKS & UMBRELLAS': 'umbrellas', POST: 'post', HATS: 'hats', BUNS: 'buns' };
/** How bright the lamps are, by Watches finished. The admin office is saving something, and will not say what for. */
const DIM = [1, 1, 1, 0.94, 0.86, 0.92, 0.6, 0.5];
const FLAGS = [0, 0, 0, 1, 2, 5, 6, 6];

/** Everything pinned up so far, the newest first. */
function upTo(list, n, path) {
  const out = [];
  for (let i = n; i >= 0; i--) out.push(...((path && list[`${i}_${path}`]) || list[i] || []));
  return out;
}

export function place(b, L) {
  const T = (L.tonight = tonight(L.G));
  const { n, path } = T;
  // from the fourth morning the window is being cleaned, from the inside, by a curtain
  const curtain = n >= 4;
  const shops = {};
  for (const s of SHOPS) if (KINDS[s.sign] && s.closed !== undefined && n >= s.closed) shops[KINDS[s.sign]] = { closed: true, chalk: s.chalk };
  const p = new Plan(b, L);
  const F = concourse(p, {
    live: true,
    cards: Object.values(DUTY),
    menu: forWatch(MENU, n, path),
    posters: upTo(POSTERS, n, path),
    papers: upTo(PAPERS, n, path).slice(0, 7),
    drawing: forWatch(DRAWINGS, n, path),
    lost: upTo(LOST, n, path).slice(0, 9),
    dim: DIM[n],
    window: curtain ? 0 : 1,
    bunting: FLAGS[n],
    shops,
    room: { ambience: 'concourse', sky: !curtain || n === 7 },
  });
  bunkRoom(p, F, T);
  dryStore(p, F, T);
  practiceRoom(p, F, T);
  rangeRoom(p, F, T);
  p.build();
  b.inCell('hall', () => {
    tables(b, L, F, T);
    if (curtain) polished(b, () => cleaning(b, n));
  });
  // on your feet beside the bed, facing the door
  L.mark('start', 12.6, 0, -35.5, HALF);
  L.F = F;
  L.window = !curtain || n === 7;
  return F;
}

/** The curtain over the promenade window. On the last morning somebody has pulled one end of it back. */
function cleaning(b, n) {
  const w = 4.1;
  for (let i = -2; i <= 2; i++) {
    if (n === 7 && i > 0) continue;
    drape(b, { at: [i * 4, 0, -95.2], w, h: 11.4 - Math.abs(i) * 1.1, folds: 7, tie: false, tint: 'oxblood' });
  }
  if (n === 7) for (const s of [0, 1]) drape(b, { at: [9.3 - s * 0.5, 0, -95.1 + s * 0.2], w: 1.1, h: 9.2, folds: 6, tie: false, tint: 'oxblood' });
  b.light({ at: [0, 4.4, -92.5], color: 0xffd2a0, power: 5, range: 12, size: 0.4, clear: 0.5 });
}
